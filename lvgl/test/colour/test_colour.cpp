// The arithmetic of colours, without LVGL: what colour_math.hpp and colour_math.cpp need is a C++17 standard library
#include <cmath>
#include <cstdio>
#include <vector>
#include "arxenal/colour_math.hpp"

using namespace arx;
using namespace arx::colour;

static int failures, checks;

#define CHECK(what)                                                                                                    \
    do {                                                                                                               \
        checks++;                                                                                                      \
        if (!(what)) {                                                                                                 \
            failures++;                                                                                                \
            printf("colour, line %d: %s\n", __LINE__, #what);                                                          \
        }                                                                                                              \
    } while (0)

static void texts()
{
    const struct {
        const char *text;
        uint32_t rgba;
        Form form;
        const char *written;
    } valid[] = {
        {"#fa0", 0xFFAA00FF, Form::Rgb, "#fa0"},          {"#fa08", 0xFFAA0088, Form::Rgba, "#fa08"},
        {"#ffaa00", 0xFFAA00FF, Form::RrGgBb, "#ffaa00"}, {"#ffaa0080", 0xFFAA0080, Form::RrGgBbAa, "#ffaa0080"},
        {"FFAA00", 0xFFAA00FF, Form::RrGgBb, "#ffaa00"},  {"#AbC", 0xAABBCCFF, Form::Rgb, "#abc"},
        {"0000", 0, Form::Rgba, "#0000"},                 {"#000000ff", 0x000000FF, Form::RrGgBbAa, "#000000ff"},
        {"#ffff", 0xFFFFFFFF, Form::Rgba, "#ffff"},       {"#12345678", 0x12345678, Form::RrGgBbAa, "#12345678"},
    };
    for (const auto &one : valid) {
        uint32_t rgba = 1;
        Form form = Form::Rgb;
        CHECK(parse(one.text, rgba, &form) && rgba == one.rgba && form == one.form);
        CHECK(text(rgba, form) == one.written);
        uint32_t again = 1;
        CHECK(parse(text(rgba, form), again) && again == rgba);
    }
    for (const char *wrong : {"", "#", "#f", "#ff", "#fffff", "#fffffff", "#fffffffff", "##fff", "fff#", "#ggg", " #fff", "#fff ", "#ff f", "0xffffff", "red", "#-12", "#+12", "rgb(0,0,0)", "\xC3\xA9\xC3\xA9"}) {
        uint32_t rgba = 7;
        Form form = Form::Rgba;
        CHECK(!parse(wrong, rgba, &form) && rgba == 7 && form == Form::Rgba);
    }
    // What a form has no room for gets a longer one
    CHECK(text(0xFFAA01FF, Form::Rgb) == "#ffaa01" && text(0xFFAA00FF, Form::Rgba) == "#fa0f" && text(0xFFAA0088, Form::Rgb) == "#fa08");
    CHECK(text(0xFFAA0081, Form::Rgb) == "#ffaa0081" && text(0x12345678, Form::RrGgBb) == "#12345678" && text(0x123456FF, Form::RrGgBb) == "#123456");
    int wrong = 0;
    for (uint32_t i = 0; i < 0x10000; i++) {        // Every short one, and as many long ones
        const uint32_t brief = (i & 0xF000) << 12 | (i & 0xF00) << 8 | (i & 0xF0) << 4 | (i & 0xF), rgba = i * 65537u ^ i * 40503u;
        for (const uint32_t one : {brief * 17, rgba}) {
            for (const Form form : {Form::Rgb, Form::Rgba, Form::RrGgBb, Form::RrGgBbAa}) {
                uint32_t to = ~one;
                wrong += !parse(text(one, form), to) || to != one;
            }
        }
    }
    CHECK(wrong == 0);
    wrong = 0;
    for (int percent = 0; percent <= 100; percent++) {
        wrong += percent_of(alpha_at(percent)) != percent;
    }
    CHECK(wrong == 0 && alpha_at(0) == 0 && alpha_at(100) == 255 && percent_of(254) == 100 && percent_of(1) == 0 && percent_of(-3) == 0 && alpha_at(101) == 255);
}

static bool near(float a, float b)
{
    return std::fabs(a - b) < 0.001f;
}

static bool comes_back(uint32_t rgb)
{
    const Hsv v = to_hsv(rgb);
    const Hsl l = to_hsl(rgb);
    const auto fine = [](float x) { return x >= 0 && x <= 1; };
    return from_hsv(v) == rgb && from_hsl(l) == rgb && v.h >= 0 && v.h < 360 && v.h == l.h && fine(v.s) && fine(v.v) && fine(l.s) && fine(l.l);
}

static void spaces()
{
    const struct {
        uint32_t rgb;
        float h, sv, v, sl, l;
    } known[] = {
        {0x000000, 0, 0, 0, 0, 0},          {0xFFFFFF, 0, 0, 1, 0, 1},         {0x808080, 0, 0, 0.50196f, 0, 0.50196f},
        {0xFF0000, 0, 1, 1, 1, 0.5f},       {0xFFFF00, 60, 1, 1, 1, 0.5f},     {0x00FF00, 120, 1, 1, 1, 0.5f},
        {0x00FFFF, 180, 1, 1, 1, 0.5f},     {0x0000FF, 240, 1, 1, 1, 0.5f},    {0xFF00FF, 300, 1, 1, 1, 0.5f},
        {0x800000, 0, 1, 0.50196f, 1, 0.25098f}, {0xFF8080, 0, 0.49804f, 1, 1, 0.75098f}, {0x3D9BFF, 210.928f, 0.76078f, 1, 1, 0.61961f},
        {0x336699, 210, 0.66667f, 0.6f, 0.5f, 0.4f},
    };
    for (const auto &one : known) {
        const Hsv v = to_hsv(one.rgb);
        const Hsl l = to_hsl(one.rgb);
        CHECK(near(v.h, one.h) && near(v.s, one.sv) && near(v.v, one.v) && near(l.h, one.h) && near(l.s, one.sl) && near(l.l, one.l));
        CHECK(comes_back(one.rgb));
    }
    int wrong = 0;
    for (uint32_t grey = 0; grey < 256; grey++) {
        wrong += !comes_back(grey * 0x10101);
        for (const uint32_t mask : {0xFF0000u, 0xFFFF00u, 0x00FF00u, 0x00FFFFu, 0x0000FFu, 0xFF00FFu}) {
            wrong += !comes_back(grey * 0x10101 & mask);            // The six primaries, from black
            wrong += !comes_back((grey * 0x10101) | mask);          // And to white
        }
    }
    CHECK(wrong == 0);
    for (uint32_t rgb = 0; rgb < 0x1000000; rgb += 61) {            // 275 000 of them, spread over all
        wrong += !comes_back(rgb);
    }
    CHECK(wrong == 0);
    // Around the circle, and nonsense
    CHECK(from_hsv({360, 1, 1}) == 0xFF0000 && from_hsv({-120, 1, 1}) == 0x0000FF && from_hsv({840, 1, 1}) == 0x00FF00 && from_hsl({359.99f, 1, 0.5f}) == 0xFF0000);
    CHECK(from_hsv({0, 7, 7}) == 0xFF0000 && from_hsv({0, -1, 1}) == 0xFFFFFF && from_hsl({0, 1, 2}) == 0xFFFFFF && from_hsv({NAN, NAN, NAN}) == 0 && from_hsl({INFINITY, 1, 0.5f}) == 0xFF0000);
}

static void grounds()
{
    CHECK(over(0xFF000000, 0x123456) == 0x123456 && over(0xFF0000FF, 0x123456) == 0xFF0000);
    CHECK(over(0xFFFFFF80, 0x000000) == 0x808080 && over(0x00000080, 0xFFFFFF) == 0x7F7F7F && over(0xFF000080, 0x0000FF) == 0x80007F);
    CHECK(rgb_of(0x12345678) == 0x123456 && alpha_of(0x12345678) == 0x78 && with_alpha(0x123456, 0x78) == 0x12345678);
    CHECK(ink_on(0x000000) == 0xFFFFFF && ink_on(0xFFFFFF) == 0x000000 && ink_on(0xFFFF00) == 0x000000 && ink_on(0x0000FF) == 0xFFFFFF && ink_on(0x00FF00) == 0x000000);
    CHECK(ink_on(0x707070) == 0xFFFFFF && ink_on(0x7F7F7F) == 0x000000 && ink_on(0xFF0000) == 0x000000 && ink_on(0xC00000) == 0xFFFFFF);
}

#ifdef LVGL_VERSION_MAJOR
#error "colour_math.hpp includes LVGL"
#endif

int main()
{
    texts();
    spaces();
    grounds();
    printf("%d checks of colours, %d failed\n", checks, failures);
    return failures ? 1 : 0;
}
