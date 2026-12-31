// Writes the catalogue's cases for colours: run.sh colour_cases
#include <cmath>
#include "cases.hpp"

static std::string hex_of(uint32_t rgb)
{
    return json_text(colour::rgb_text(rgb));
}

static std::string number_of(float value)
{
    char text[24];
    snprintf(text, sizeof(text), "%.3f", static_cast<double>(value));
    std::string out = text;
    out.erase(out.find_last_not_of('0') + 1);
    return out.back() == '.' ? out + "0" : out;
}

// The arithmetic. Three digits after the point, so two that compute with other precision agree to within 0.001
static void arithmetic()
{
    static const std::pair<const char *, colour::Form> forms[] = {{"rgb", colour::Form::Rgb}, {"rgba", colour::Form::Rgba}, {"rrggbb", colour::Form::RrGgBb}, {"rrggbbaa", colour::Form::RrGgBbAa}};
    Texts texts, wrong, invalid = {"", "#", "#f", "#ff", "#fffff", "#fffffff", "#fffffffff", "##fff", "fff#", "#ggg", " #fff", "#fff ", "#ff f", "0xffffff", "red", "#-12", "rgb(0,0,0)"};
    for (const char *text : {"#fa0", "#fa08", "#ffaa00", "#ffaa0088", "FFAA00", "#AbC", "0000", "#000000ff", "#12345678", "#3d9bff"}) {
        uint32_t rgba = 0;
        colour::Form form{};
        if (!colour::parse(text, rgba, &form)) {
            exit(1);
        }
        std::string written, name;
        for (const auto &[called, one] : forms) {
            written += (written.empty() ? "" : ", ") + json_text(called) + ": " + json_text(colour::text(rgba, one));
            name = one == form ? called : name;
        }
        texts.push_back("{\"text\": " + json_text(text) + ", \"form\": " + json_text(name) + ", \"rgb\": " + hex_of(colour::rgb_of(rgba)) + ", \"alpha\": " + std::to_string(colour::alpha_of(rgba)) + ", \"written\": {" + written + "}}");
    }
    for (const std::string &text : invalid) {
        uint32_t rgba = 0;
        if (colour::parse(text, rgba)) {
            exit(1);
        }
        wrong.push_back(wrong_text(text, why_not_color(text, true)));
    }
    Texts spaces, from, over, ink, percents;
    for (const uint32_t rgb : {0x000000u, 0xFFFFFFu, 0x808080u, 0x010101u, 0xFF0000u, 0xFFFF00u, 0x00FF00u, 0x00FFFFu, 0x0000FFu, 0xFF00FFu, 0x3D9BFFu, 0x336699u, 0x800000u, 0xFF8080u, 0x123456u, 0xFEDCBAu, 0x010002u, 0xFFFEFFu}) {
        const colour::Hsv v = colour::to_hsv(rgb);
        const colour::Hsl l = colour::to_hsl(rgb);
        if (colour::from_hsv(v) != rgb || colour::from_hsl(l) != rgb) {
            exit(1);
        }
        spaces.push_back("{\"rgb\": " + hex_of(rgb) + ", \"hsv\": " + list_of({number_of(v.h), number_of(v.s), number_of(v.v)}, false) + ", \"hsl\": " + list_of({number_of(l.h), number_of(l.s), number_of(l.l)}, false) + "}");
        ink.push_back("{\"rgb\": " + hex_of(rgb) + ", \"ink\": " + hex_of(colour::ink_on(rgb)) + "}");
    }
    for (const auto &one : std::vector<std::array<float, 3>>{{0, 0, 0}, {0, 0, 1}, {30, 1, 1}, {200, 0.7f, 0.4f}, {359, 0.21f, 0.93f}, {360, 1, 1}, {-60, 1, 1}, {480, 1, 1}, {90, 0.33f, 0.66f}}) {
        from.push_back("{\"parts\": " + list_of({number_of(one[0]), number_of(one[1]), number_of(one[2])}, false) + ", \"hsv\": " + hex_of(colour::from_hsv({one[0], one[1], one[2]})) + ", \"hsl\": " + hex_of(colour::from_hsl({one[0], one[1], one[2]})) + "}");
    }
    for (const auto &[rgba, ground] : std::vector<std::pair<uint32_t, uint32_t>>{{0xFF000000, 0x123456}, {0xFF0000FF, 0x123456}, {0xFFFFFF80, 0x000000}, {0x00000080, 0xFFFFFF}, {0xFF000080, 0x0000FF}, {0x3D9BFFCC, 0xEFEBDE}, {0x12345601, 0xFFFFFF}}) {
        over.push_back("{\"color\": " + json_text(colour::rgba_text(rgba)) + ", \"ground\": " + hex_of(ground) + ", \"seen\": " + hex_of(colour::over(rgba, ground)) + "}");
    }
    for (const int percent : {0, 1, 10, 25, 40, 50, 75, 80, 99, 100}) {
        percents.push_back("{\"percent\": " + std::to_string(percent) + ", \"alpha\": " + std::to_string(colour::alpha_at(percent)) + "}");
    }
    std::ofstream(out + "/colour.json") << "{\"about\": \"arx::colour\", \"valid\": " << list_of(texts, false) << ", \"invalid\": " << list_of(wrong, false) << ", \"spaces\": " << list_of(spaces, false) << ", \"from\": " << list_of(from, false)
                                        << ", \"over\": " << list_of(over, false) << ", \"ink_on\": " << list_of(ink, false) << ", \"percent\": " << list_of(percents, false) << "}\n";
}

static void field()
{
    const auto way = [](const char *options, ColorFieldOptions given) {
        return Way<ColorField>{options, [given](lv_obj_t *in) { return color_field(in, given); }, [](ColorField &one, const std::string &text) { return one.set_value(text); }, [](ColorField &one) { return one.value(); }, [](ColorField &one) { return one.value(); }};
    };
    write("color_field", cases_of(way("", {}), {"#fa0", "fa0", "#FFAA00", "123456"}, {"", "#", "#ff", "#fffff", "#fa08", "#ffaa00ff", "red", "#gggggg", " #fff"}, {"#FA0", "3D9BFF"},
                                  {{"#000000", {PRESS, 1}}, {"#ffffff", {PRESS, 1}}, {"#000000", {5, PRESS, -1}}, {"#3d9bff", {2, PRESS, 3, PRESS, 1, PRESS, -2}}, {"#123456", {PRESS, 16}}, {"#123456", {PRESS, 35, PRESS}}, {"#123456", {6, PRESS, 1}}}) +
                                  typing_of(way("", {}), {{"#000000", 0, {{Key::Type, "#3D9bff"}}}, {"#000000", 0, {{Key::Type, "3d9bff"}}}, {"#000000", 0, {{Key::Type, "fa0"}}}, {"#000000", 2, {{Key::Type, "#f"}}}, {"#000000", 5, {{Key::Type, "12"}}}, {"#123456", 2, {{Key::Backspace, "", 1}}}, {"#123456", 2, {{Key::Backspace, "", 2}}}, {"#123456", 2, {{Key::Backspace, "", 3}}}, {"#123456", 0, {{Key::Type, "fx9"}}}, {"#000000", 3, {{Key::Paste, " #FA0 "}}}, {"#000000", 0, {{Key::Paste, "xyz"}}}, {"#123456", 0, {{Key::Paste, "red"}}}, {"#123456", 0, {{Key::Paste, "#12345680"}}}}) + holds_of(way("", {}), "#123456", {"#fa0", "#fa08", "red"}) + asides_of(way("", {}), {{"#123456"}, {"#123456", 0}, {"#123456", 3}, {"#123456", 5}}),
          {"{" + cases_of(way("{\"alpha\": true}", {.alpha = true}), {"#fa0", "#fa08", "#ffaa00", "#FFAA0080"}, {"", "#fffffff"}, {"#fa0", "#fa08"}, {{"#00000000", {7, PRESS, -1}}, {"#fff", {6, PRESS, 1}}}) + asides_of(way("", {.alpha = true}), {{"#3d9bffcc"}, {"#3d9bff"}, {"#3d9bffcc", 7}, {"#3d9bffcc", 4}}) + "}"});
}

static std::string shown_parts(const Channels &one)
{
    Texts numbers;
    for (int i = 0; i < one.stops(); i++) {
        numbers.push_back(std::to_string(one.channel(i)));
    }
    return "\"channels\": " + list_of(numbers, false);
}

static void parts()
{
    const auto way = [](const char *options, ChannelsOptions given) {
        return Way<Channels>{options, [given](lv_obj_t *in) { return channels(in, given); }, [](Channels &one, const std::string &text) { return one.set_value(text); }, [](Channels &one) { return one.value(); }, [](Channels &one) { return one.value(); }};
    };
    const std::vector<Dialled> dial = {{"#3d9bff", {PRESS, 1}}, {"#3d9bff", {PRESS, -100}}, {"#3d9bff", {1, PRESS, 2, PRESS, 1, PRESS, -5}}, {"#3d9bff", {2, PRESS, 1}}};
    const auto all = [&](const char *options, ChannelsOptions given, const Texts &valid = {}, const Texts &invalid = {}) {
        const Way<Channels> one = way(options, given);
        Texts says;
        for (const char *text : {"#000000", "#ffffff", "#3d9bff", "#123456"}) {
            says.push_back(said<Channels>(one, text, [](Channels &with) { return shown_parts(with); }));
        }
        return cases_of(one, valid, invalid, {}, dial) + ", \"says\": " + list_of(says, false);
    };
    write("channels", all("", {}, {"#fa0", "123456"}, {"", "#fa08", "red"}),
          {"{" + all("{\"space\": \"hsv\"}", {.space = ColorSpace::Hsv}) + "}", "{" + all("{\"space\": \"hsl\"}", {.space = ColorSpace::Hsl}) + "}",
           "{" + all("{\"space\": \"hsv\", \"alpha\": true, \"step\": 1}", {.space = ColorSpace::Hsv, .alpha = true, .step = 1}) + "}"});
}

static void tint()
{
    const Way<AlphaSlider> way = {"", [](lv_obj_t *in) { return alpha_slider(in, {}); },
                                  [](AlphaSlider &one, const std::string &text) { return one.stage()->registry().operate("alpha", {.op = Op::Set, .option = text}) == Result::Done; }, [](AlphaSlider &one) { return std::to_string(one.value()); },
                                  [](AlphaSlider &one) { return std::to_string(one.value()) + "%"; }};
    write("alpha_slider", cases_of(way, {"0", "40", "40%", "100%"}, {"%", "101", "-1", "1.5", "4 0", "x"}, {"40"}, {{"40", {PRESS, 3}}, {"40", {PRESS, -30}}, {"99", {PRESS, 1}}, {"7", {PRESS, 1, PRESS}}}));
}

// What the dial makes of a picker, through all that it sets
static void picker()
{
    const auto way = [](const std::string &options, ColorOptions given) {
        return Way<ColorPicker>{options, [given](lv_obj_t *in) { return color_picker(in, given); },
                                [](ColorPicker &one, const std::string &text) {
                                    uint32_t rgba = 0;
                                    const bool fine = colour::parse(text, rgba);
                                    if (fine) {
                                        one.set_rgba(rgba);
                                    }
                                    return fine;
                                },
                                [](ColorPicker &one) { return colour::rgba_text(one.rgba()); }, [](ColorPicker &one) { return colour::rgba_text(one.rgba()); }};
    };
    const std::vector<Dialled> dial = {{"#3d9bff80", {PRESS, 1}}, {"#3d9bff80", {PRESS, 1, PRESS, -2, PRESS, -3, PRESS, 4, PRESS}}, {"#000000ff", {PRESS, PRESS, PRESS, 5}}, {"#ff0000ff", {PRESS, -1}}};
    Texts with_options;
    for (const auto &[name, layout] : std::vector<std::pair<std::string, ColorLayout>>{{"ring", ColorLayout::Ring}, {"square", ColorLayout::Square}, {"sliders", ColorLayout::Sliders}}) {
        const Way<ColorPicker> one = way("{\"saturation\": 100, \"alpha\": 100, \"layout\": \"" + name + "\"}", {.saturation = 100, .alpha = 100, .layout = layout});
        Texts says;
        for (const char *text : {"#3d9bff80", "#123456ff", "#808080ff"}) {
            says.push_back(said<ColorPicker>(one, text, [](ColorPicker &with) {
                Texts ranges;
                for (const Affordance &range : with.stage()->registry().list()) {
                    if (range.kind == Kind::Range) {
                        ranges.push_back("{\"id\": " + json_text(range.id) + ", \"value\": " + std::to_string(static_cast<int>(range.value)) + ", \"max\": " + std::to_string(static_cast<int>(range.max)) + "}");
                    }
                }
                return "\"ranges\": " + list_of(ranges, false);
            }));
        }
        with_options.push_back("{" + cases_of(one, {}, {}, {}, dial) + ", \"says\": " + list_of(says, false) + "}");
    }
    const std::string lamp = cases_of(way("", {}), {}, {}, {"#00ff0080"}, {{"#ff0000", {PRESS, 1}}, {"#ff0000", {PRESS, 1, PRESS, 5, PRESS}}, {"#ff0000", {PRESS, 1, PRESS, PRESS, PRESS, 1}}});
    write("color_picker", lamp.substr(lamp.find("\"shown\"")), with_options);
}

static void some()
{
    const auto way = [](const char *options, SwatchesOptions given) {
        return Way<Swatches>{options, [given](lv_obj_t *in) { return swatches(in, given); }, [](Swatches &one, const std::string &text) { return one.choose(text); }, [](Swatches &one) { return one.value(); }, [](Swatches &one) { return one.value(); }};
    };
    const std::string given = "{\"colors\": [{\"color\": \"#ff6f73\"}, {\"color\": \"#fc3\"}, {\"color\": \"#ffcc33\"}, {\"color\": \"no\"}, {\"color\": \"#3d9bff80\"}], \"remember\": 2}";
    const SwatchesOptions options = {.colors = {{"#ff6f73"}, {"#fc3"}, {"#ffcc33"}, {"no"}, {"#3d9bff80"}}, .remember = 2};
    const Way<Swatches> one = way(given.c_str(), options);
    Texts says;
    with(one, [&](Swatches &swatches, Stage &) {
        for (const char *text : {"#112233", "#445566", "#fc3", "#778899", "#112233"}) {
            swatches.use(text);
            says.push_back("{\"use\": " + json_text(text) + ", \"value\": " + json_text(swatches.value()) + ", \"remembered\": " + list_of(swatches.remembered()) + "}");
        }
    });
    write("swatches", cases_of(one, {"", "#ff6f73", "FFCC33", "#fc3", "#3d9bff80"}, {"no", "#000000", "#3d9bff"}, {"#fc3"}, {{"", {PRESS}}, {"", {1, PRESS}}, {"#fc3", {2, PRESS, PRESS}}, {"", {9, PRESS}}}), {}, says);
}

static void well()
{
    const auto way = [](const char *options, ColorWellOptions given) {
        return Way<ColorWell>{options, [given](lv_obj_t *in) { return color_well(in, given); }, [](ColorWell &one, const std::string &text) { return one.set_value(text); }, [](ColorWell &one) { return one.value(); }, [](ColorWell &one) { return one.value(); }};
    };
    write("color_well", cases_of(way("", {}), {"#fa0", "123456"}, {"", "red", "#fa08"}, {"#FA0"}, {{"#ff0000", {PRESS, 1}}, {"#ff0000", {PRESS, 1, PRESS, -10, PRESS, -5, PRESS, 1, PRESS}}}),
          {"{" + cases_of(way("{\"alpha\": true}", {.alpha = true}), {"#fa0", "#fa08"}, {"#12345"}, {"#fa0"}, {{"#ff0000", {PRESS, PRESS, PRESS, PRESS, -25}}}) + "}"});
}

int main(int, char **arguments)
{
    start_cases(arguments);
    arithmetic();
    field();
    parts();
    tint();
    picker();
    some();
    well();
    return 0;
}
