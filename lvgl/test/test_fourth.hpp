#pragma once

// What the catalogue's fourth round mended: ../../docs/catalogue-round-2.md, "For a fourth round". Included by test_arx.cpp, after its
// Screen, tap() and CHECK.

static void what_has_no_name_gets_one()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    rating(in, {});
    const auto notice = alert(in, {.text = "The disk is full.", .can_close = true});
    CHECK(screen.find("rating").label == "Rating");
    CHECK(screen.find("close").label == "Close");           // Not "Close "
    notice->set("Disk full", "");
    CHECK(screen.find("close").label == "Close Disk full");
    rating(in, {.label = "Your rating"});
    CHECK(screen.find("your-rating").label == "Your rating");
}

static void nothing_to_move_through()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    wheel(in, {.label = "Wheel"});
    radial(in, {.label = "Radial", .size = 200});
    list(screen.root, {.title = "List", .id = "list"});
    segmented(in, {.label = "Segmented"});
    for (const char *id : {"wheel", "radial", "list"}) {
        CHECK(screen.registry().operate(id, {.op = Op::Move, .delta = 1}) == Result::NoEffect);
        CHECK(screen.registry().operate(id, {.op = Op::Select}) == Result::NoEffect);
        CHECK(screen.registry().operate(id, {.op = Op::Select, .option = "x"}) == Result::NoEffect);
        CHECK(screen.registry().operate(id, {.op = Op::Focus, .index = 0}) == Result::BadArguments);
    }
    CHECK(screen.registry().operate("segmented", {.op = Op::Move, .delta = 1}) == Result::NoEffect);
}

static void read_out_words()
{
    CHECK(joined({"Outside", "", "7 C", "+2"}) == "Outside, 7 C, +2");
    CHECK(joined({}).empty() && joined({"", "One"}) == "One");
    CHECK(sentences({"Rain at noon", "Take a coat."}) == "Rain at noon. Take a coat.");
    CHECK(sentences({"Delete it?", "It is gone."}) == "Delete it? It is gone.");
    CHECK(word("addresses", {{"n", "2^64"}}) == "2^64 addresses" && word("addresses", {{"n", "1"}}) == "1 address");
    static std::vector<std::string> counts;
    set_words([](const std::string &id, const std::string &count) -> std::string {
        counts.push_back(count);
        return id == "joined" ? "{after} / {before}" : "";
    });
    CHECK(joined({"a", "b", "c"}) == "c / b / a");
    counts.clear();
    word("addresses", {{"n", "2^64"}}), word("hosts", {{"n", "254"}}), word("back");
    CHECK((counts == std::vector<std::string>{FOR_MANY, "254", ""}));
    set_words(nullptr);
    for (const char *id : {"is_open", "is_closed"}) {
        CHECK(!word(id).empty());
    }
}

// Another font can be made as large as the one that tiny screens are laid out for. Its capitals are a pixel above its baseline, which
// components count with them: they add tiny::TEXT, and what one sees is a pixel less
static void capitals_of_the_tiny_font()
{
    CHECK(Face(&lv_font_unscii_8).cap == tiny::TEXT);
    lv_font_glyph_dsc_t glyph = {};
    CHECK(lv_font_get_glyph_dsc(&lv_font_unscii_8, &glyph, 'H', 0) && glyph.box_h == tiny::CAPITALS);
}

// What is in skins.json is what is drawn
static void derived_colours_are_drawn()
{
    for (int i = 0; i < Skins::COUNT; i++) {
        const Skin skin = Skins::at(i);
        const Theme theme = {skin, Metrics::of(466, 466, true), *fonts, {}};
        CHECK((glow_of(skin, true).percent > 0) == (skin.states.focus == FocusMark::Glow));
        CHECK((thumb_shade(skin).percent > 0) == (skin.thumb == Thumb::Round));
        CHECK(contrast(wheel_window_look(theme, skin.colors.background.color).ink, wheel_window_look(theme, skin.colors.background.color).fill) >= 4.5f);
        CHECK(wheel_strength(theme, 0) == 100 && wheel_strength(theme, 1) == (skin.one_bit() ? 100 : WHEEL_FARTHEST));
        Screen screen(skin);
        const auto one = wheel(screen.column(), {.items = {"HHHHHHHH", "IIIIIIII", "HHHHHHHH"}, .chosen = 1, .width = 300});
        sim::run(500);
        // The strongest colour in the row below the middle is that of the catalogue
        lv_area_t area;
        lv_obj_get_coords(one->obj(), &area);
        const uint32_t wanted = wheel_row(theme, skin.colors.background.color, 1 / 1.5f);
        const int each = wheel_pitch(theme), y = (area.y1 + area.y2) / 2 + each;
        bool found = false;
        for (int x = area.x1; x <= area.x2; x++) {
            const uint32_t there = sim::rgb(sim::pixels[static_cast<size_t>(y * sim::width + x)]);
            const auto near = [&](int shift) { return LV_ABS(static_cast<int>(there >> shift & 255) - static_cast<int>(wanted >> shift & 255)) <= 9; };
            found = found || (near(16) && near(8) && near(0));
        }
        CHECK(found);
    }
}

// Each of these on a round, a wide and a tiny screen, in every skin, plain and held. Nothing may be wider than its place, and something
// has to be there. The sanitizers look for the rest
template <class Fill> static void everywhere(const Fill &fill)
{
    static const Fonts small(&lv_font_unscii_8, &lv_font_unscii_8, &lv_font_unscii_8, &lv_font_unscii_8);
    struct Shape {
        int width, height;
        bool round;
    };
    for (const Shape &shape : {Shape{466, 466, true}, Shape{320, 240, false}, Shape{128, 64, false}}) {
        sim::start(shape.width, shape.height, nullptr);
        for (int i = 0; i < Skins::COUNT; i++) {
            lv_obj_t *old = lv_screen_active();
            lv_obj_t *root = lv_obj_create(nullptr);
            lv_screen_load(root);
            lv_obj_delete(old);
            const bool tiny = shape.width < 200;
            const Ref<Stage> stage = Stage::create(root, {Skins::at(i), Metrics::of(shape.width, shape.height, shape.round), tiny ? small : *fonts, {}});
            sim::run(100);
            const std::vector<uint16_t> bare = sim::pixels;
            const Ref<Page> on = page(root);
            fill(on->content());
            sim::run(400);
            CHECK(sim::pixels != bare);
            for (uint32_t n = 0; n < lv_obj_get_child_count(on->content()); n++) {
                const lv_obj_t *child = lv_obj_get_child(on->content(), static_cast<int32_t>(n));
                CHECK(lv_obj_get_width(child) <= lv_obj_get_width(on->content()) + 2 && lv_obj_get_height(child) > 0);
            }
            for (int step = 0; step < 12; step++) {
                stage->turn(1);
                stage->press();
                sim::run(30);
                stage->turn(2);
                stage->turn(-1);
                sim::run(30);
                stage->back();
            }
            CHECK(!to_json(stage->registry(), {.app = "x", .chosen = true, .more = true}).empty());
        }
    }
    sim::start(466, 466, nullptr);
}
