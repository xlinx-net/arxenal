#pragma once

// Fingers beside what is drawn, a mark that somebody else gives, two colours, and a view that a finger has: included by test_arx.cpp, after test_thirteenth.hpp. What the catalogue has as a case isn't here again

// What lies behind a dial or a hand gets the fingers that aren't for them
static void what_is_behind_gets_it()
{
    for (const bool lets : {false, true}) {
        Screen screen;
        const auto behind = [&](const Component &one, float x, float y) {
            lv_obj_update_layout(one.obj());
            lv_area_t area;
            lv_obj_get_coords(one.obj(), &area);
            sim::tap(area.x1 + static_cast<int>(x * static_cast<float>(lv_area_get_width(&area))), area.y1 + static_cast<int>(y * static_cast<float>(lv_area_get_height(&area))));
            sim::run(700);
        };
        int scene = 0, picked = 0, played = 0;
        lv_obj_t *under = plain(screen.root);
        lv_obj_set_size(under, 466, 466), lv_obj_add_flag(under, LV_OBJ_FLAG_CLICKABLE);
        lv_obj_add_event_cb(under, [](lv_event_t *e) { ++*static_cast<int *>(lv_event_get_user_data(e)); }, LV_EVENT_CLICKED, &scene);
        const auto one = dial(screen.root, {.label = "Mix", .size = 200, .lets_through = lets});
        lv_obj_align(one->obj(), LV_ALIGN_TOP_MID, 0, 10);
        behind(*one, 0.5f, 0.5f), behind(*one, 0.02f, 0.02f);
        CHECK(scene == (lets ? 2 : 0) && screen.stage->held() == !lets);
        behind(*one, 0.5f, 0.04f);
        CHECK(scene == (lets ? 2 : 0) && one->value() == 50 && screen.stage->held());
        CHECK(one->takes(100, 100) == !lets && one->takes(100, 6) && one->takes(100, 194) && one->takes(30, 30) && one->takes(26, 26) == !lets);        // Also where the ring is open, and no further than its edge
        one->remove();
        const auto knob = dial(screen.root, {.label = "Mix", .size = 200, .endless = true, .lets_through = lets});
        CHECK(knob->takes(100, 100) && knob->takes(1, 100) && knob->takes(3, 3) == !lets);          // All of a knob is there
        knob->remove(), scene = 0;
        const auto ring = radial(screen.root, {.label = "Tools", .items = {{.label = "One"}, {.label = "Two"}, {.label = "Three"}, {.label = "Four"}}, .size = 260, .lets_through = lets, .on_pick = [&](int) { picked++; }});
        lv_obj_center(ring->obj());
        behind(*ring, 0.5f, 0.5f), behind(*ring, 0.03f, 0.03f);
        CHECK(scene == (lets ? 2 : 0) && picked == 0);
        tap(*ring, 1);
        CHECK(picked == 1 && scene == (lets ? 2 : 0));
        ring->remove(), scene = 0;
        const auto hand = card_hand(screen.root, {.label = "Hand", .cards = {{"", "7H"}, {"", "QS"}}, .size = 80, .width = 354, .lets_through = lets, .on_play = [&](const std::string &) { played++; }});
        lv_obj_center(hand->obj());
        behind(*hand, 0.03f, 0.6f);
        CHECK(scene == (lets ? 1 : 0) && played == 0);
        tap(*hand, 0);
        CHECK(played == 1 && scene == (lets ? 1 : 0));
    }
}

// It is seen on a stage without a dial, in every skin, stronger while it is held, and is all gone afterwards. One place of the dial with two parts has two marks
static void marks_that_somebody_else_gives()
{
    const auto two = [](const std::function<Component *(lv_obj_t *)> &make, const char *first, const char *second) {
        for (int i = 0; i < Skins::COUNT; i++) {
            Screen screen(Skins::at(i));
            Theme quiet = screen.stage->theme();
            quiet.metrics = quiet.metrics.without_dial();
            screen.stage->set_theme(quiet);
            Component *one = make(screen.column());
            const uint32_t seq = (sim::run(700), screen.registry().seq());
            const std::vector<uint16_t> none = sim::pixels;
            const auto looks = [&](const char *part, bool held) { return one->set_marked_part(part, held), sim::run(100), sim::pixels; };
            const std::vector<uint16_t> a = looks(first, false), b = looks(second, false), held = looks(first, true), other = looks("nothing", true);
            CHECK(a != none && b != none && a != b && held != a && other == none && looks("", false) == none);
            CHECK(!screen.stage->focused() && !screen.stage->held() && screen.registry().seq() == seq);
        }
    };
    const auto nothing = [](auto &&...) {};
    two([](lv_obj_t *in) { return pad(in, {.label = "Head", .x = 20, .size = 200}).get(); }, "x", "y");
    two([](lv_obj_t *in) { return xy_field(in, {.label = "Head", .targets = {{.id = "x", .value = 30}, {.id = "y", .value = 60}}, .can_choose = false, .size = 200}).get(); }, "x", "y");
    two([](lv_obj_t *in) { return cell(in, {.label = "Echo", .amount = 0.4f}).get(); }, "on", "amount");
    two([](lv_obj_t *in) { return cell(in, {.label = "Echo", .on = true, .amount = 0.4f}).get(); }, "on", "amount");
    two([](lv_obj_t *in) { return envelope(in, {.label = "Amp"}).get(); }, "attack", "release");
    two([](lv_obj_t *in) { return range_slider(in, {.label = "Band", .low = 20, .high = 70}).get(); }, "low", "high");
    two([&](lv_obj_t *in) { return mixer_strip(in, {.label = "Drums", .length = 110, .on_level = nothing, .on_pan = nothing, .on_mute = nothing}).get(); }, "pan", "mute");
    two([&](lv_obj_t *in) { return transport(in, {.tempo = 100, .on_tempo = nothing, .loop_from = 0, .loop_to = 3840, .on_loop_ends = nothing}).get(); }, "tempo", "loop-from");
    two([](lv_obj_t *in) { return time_picker(in, {.hour = 7}).get(); }, "hour", "minute");
    two([](lv_obj_t *in) { return weekdays(in, {.label = "Days"}).get(); }, "sunday", "monday");
    two([](lv_obj_t *in) { return channels(in, {.label = "Lamp", .value = "#3D9BFF"}).get(); }, "red", "blue");
    for (const ColorLayout layout : {ColorLayout::Ring, ColorLayout::Square, ColorLayout::Sliders}) {
        const char *const third = layout == ColorLayout::Square ? "value" : "light";
        two([&](lv_obj_t *in) { return color_picker(in, {.label = "Wall", .hue = 200, .size = 300, .saturation = 80, .layout = layout}).get(); }, "saturation", third);
        two([&](lv_obj_t *in) { return color_picker(in, {.label = "Wall", .hue = 200, .size = 300, .saturation = 80, .alpha = 50, .layout = layout}).get(); }, "hue", "alpha");
    }
    // The kit's own mark goes while there is another one, and comes back
    Screen screen;
    const auto one = pad(screen.column(), {.label = "Head", .size = 200});
    screen.stage->focus(one.get(), 0, true), sim::run(700);
    const std::vector<uint16_t> own = sim::pixels;
    one->set_marked_part("y"), sim::run(100);
    CHECK(sim::pixels != own && screen.stage->held() && one->marked_part() == "y" && !one->marks_held());
    one->set_marked_part(""), sim::run(100);
    CHECK(sim::pixels == own);
    const auto plain_one = slider(screen.root, {.label = "Heat"});
    sim::run(100);
    const std::vector<uint16_t> before = sim::pixels;
    plain_one->set_marked_part("value", true), sim::run(100);       // It has no parts
    CHECK(sim::pixels == before);
}

// With two colours a thin line that is dim has gaps, wherever it lies, and a mark on an edge that is white is seen
static void with_two_colours()
{
    Screen screen(ink());
    const auto lit = [](int x, int y) { return sim::pixels[static_cast<size_t>(y * sim::width + x)] != 0; };
    for (int down = 0; down < 6; down++) {
        const auto one = pad(screen.root, {.label = "Head", .x = 40, .y = 30, .size = 200, .disabled_parts = {{"x"}, {"y"}}});
        lv_obj_set_pos(one->obj(), 130, 100 + down), sim::run(300);
        lv_area_t area;
        lv_obj_get_coords(one->obj(), &area);
        for (const char *part : {"x", "y"}) {
            const Box way = one->part_mark(part)->box;
            const bool across = way.w > way.h;
            int most = 0;
            for (int row = -1; row <= 1; row++) {       // The line is two wide, so one of these is on it
                int count = 0, changes = 0;
                for (int at = 8; at < 40; at++) {
                    const bool now = across ? lit(area.x1 + way.x + at, area.y1 + way.cy() + row) : lit(area.x1 + way.cx() + row, area.y1 + way.y + at);
                    const bool next = across ? lit(area.x1 + way.x + at + 1, area.y1 + way.cy() + row) : lit(area.x1 + way.cx() + row, area.y1 + way.y + at + 1);
                    count += now, changes += now != next;
                }
                most = count > 8 && count < 24 && changes > 8 ? LV_MAX(most, count) : most;
            }
            CHECK(most > 0);
        }
        one->remove();
    }
    const auto wide = [](lv_obj_t *in) { return slider(in, {.label = "Heat", .value = 40}); };
    const auto edge = wide(screen.root);
    lv_obj_set_pos(edge->obj(), 0, 200), edge->set_width(466), sim::run(300);
    const std::vector<uint16_t> before = sim::pixels;
    screen.stage->turn_to(edge.get(), 0), sim::run(300);
    CHECK(sim::pixels != before);
    const auto full = button(screen.root, {.label = "Go", .width = FILL});         // White from edge to edge
    lv_obj_set_pos(full->obj(), 0, 100), sim::run(300);
    lv_area_t area;
    lv_obj_get_coords(full->obj(), &area);
    CHECK(lit(8, area.y1 + 8));
    screen.stage->turn_to(full.get(), 0), sim::run(300);
    int dark = 0;
    for (int x = 1; x < 16; x++) {
        dark += !lit(x, area.y1 + 20);
    }
    CHECK(dark > 4 && lit(0, area.y1 + 20));
}

// What a finger moves of the view stays its own, and what it has begun with goes when its component does
static void a_view_and_its_finger()
{
    Screen screen;
    std::string heard;
    const auto one = piano_roll(screen.column(), {.label = "Lead", .from = 48, .to = 72, .length = 8, .zoom = 2, .view = 2, .tools = true, .on_view = [&](float, float view, float, int) { heard += number_text(view, 0.01f) + " "; }});
    sim::run(300);
    lv_area_t area;
    lv_obj_get_coords(one->obj(), &area);
    sim::press((area.x1 + area.x2) / 2, area.y1 + 100);
    one->set_view(2, 1, 1, 48);
    CHECK(one->view() == 1);                            // It has moved nothing yet
    for (int i = 0; i < 5; i++) {
        sim::finger.x -= 10, sim::run(35);
    }
    const float now = one->view();
    CHECK(now > 2 && !heard.empty());                   // From where it was when the finger came down
    one->set_view(2, 0, 1, 48);
    CHECK(one->view() == now);
    sim::release();
    CHECK(one->view() == 0);
}

// A name in the middle of a ring is there as a whole or not at all, at every size, and an empty middle has none
static void a_name_in_a_ring()
{
    for (const int saturation : {-1, 80}) {
        for (int size = 420; size >= 120; size -= 60) {
            const auto looks = [&](const std::string &label, bool empty = false) {
                Screen screen;
                const auto one = color_picker(screen.root, {.label = label, .hue = 30, .size = size, .saturation = saturation, .empty_middle = empty});
                lv_obj_center(one->obj()), sim::run(100);
                CHECK(one->label() == label);
                return sim::pixels;
            };
            const std::vector<uint16_t> none = looks("");
            CHECK(looks("Any", true) == none && looks("A name that has no room in any of these rings, however large") == none && looks("Donaudampfschifffahrtsgesellschaft") == none);
            CHECK(size <= 300 || (looks("Sofa") != none && looks("Sofa bed") != none));
        }
    }
}

// Their pages are whole on a small round screen, and on a tiny one
static void fourteenth_small_and_tiny() { small_and_tiny(" units_as_given lets_through marked_part marked_way marked_beside_each_other "); }
