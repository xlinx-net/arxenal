#pragma once

// Names of parts as they are drawn, wheels for the seconds, and when somebody is done: included by test_arx.cpp, after test_fourteenth.hpp. What the catalogue has as a case isn't here again

// What is written goes by the app's name, a letter by that or by its own, and what is left out isn't there. Afterwards all is as it was
static void parts_as_they_are_named()
{
    const auto looks = [](Component *one, const std::vector<PartName> &names) { return one->set_part_names(names), sim::run(100), sim::pixels; };
    const auto nothing = [](auto &&...) {};
    struct Way {
        const char *part;
        std::function<Component *(lv_obj_t *)> make;
        bool writes, letter;                    // The name in words, and a letter for it
    };
    const std::vector<Way> all = {
        {"sustain", [&](lv_obj_t *in) { return envelope(in, {.label = "Amp", .marked_part = "sustain"}).get(); }, true, false},
        {"mute", [&](lv_obj_t *in) { return mixer_strip(in, {.label = "Drums", .on_level = nothing, .on_mute = nothing}).get(); }, false, true},
        {"monday", [&](lv_obj_t *in) { return weekdays(in, {.label = "Alarm"}).get(); }, false, true},
        {"red", [&](lv_obj_t *in) { return channels(in, {.label = "Lamp"}).get(); }, false, true},
        {"hue", [&](lv_obj_t *in) { return color_picker(in, {.label = "Wall", .saturation = 80, .layout = ColorLayout::Sliders}).get(); }, false, true},
        {"tempo", [&](lv_obj_t *in) { return transport(in, {.tempo = 100, .on_tempo = nothing}).get(); }, false, false},
        {"x", [&](lv_obj_t *in) { return pad(in, {.label = "Head", .size = 150}).get(); }, false, false},
        {"low", [&](lv_obj_t *in) { return range_slider(in, {.label = "Band"}).get(); }, false, false},
        {"hour", [&](lv_obj_t *in) { return time_picker(in, {.label = "Wake"}).get(); }, false, false},
        {"amount", [&](lv_obj_t *in) { return cell(in, {.label = "Echo"}).get(); }, false, false},
    };
    for (const Way &way : all) {
        Screen screen;
        Component *one = way.make(screen.column());
        sim::run(700);
        const std::vector<uint16_t> kits = looks(one, {}), anna = looks(one, {{way.part, "Anna", ""}}), otto = looks(one, {{way.part, "Otto", ""}}), left_out = looks(one, {{way.part}});
        CHECK((anna != otto) == (way.writes || way.letter));
        CHECK((looks(one, {{way.part, "Otto", "A"}}) == anna) == !way.writes);          // Only the letter counts where there is no name
        CHECK((left_out != kits) == way.writes);        // A letter stays, as it says which one that is
        CHECK(looks(one, {}) == kits);
        bool heard = false;
        one->set_part_names({{way.part, "Anna"}});
        for (const Affordance &each : screen.registry().list()) {
            heard = heard || each.label.find("Anna") != std::string::npos;
        }
        CHECK(heard);
        for (const PartName &named : {PartName{way.part}, PartName{"nothing", "Anna"}}) {
            one->set_part_names({named});
            for (const Affordance &each : screen.registry().list()) {
                CHECK(!each.label.empty() && each.label.find("Anna") == std::string::npos && each.label.back() != ' ');
            }
        }
    }
    for (const ColorLayout layout : {ColorLayout::Ring, ColorLayout::Square}) {         // While the dial holds a part these write what it is called
        Screen screen;
        const auto one = color_picker(screen.root, {.label = "Wall", .size = 380, .saturation = 80, .layout = layout});
        lv_obj_center(one->obj());
        screen.stage->focus(one.get(), 0, true), sim::run(300);
        const std::vector<uint16_t> anna = looks(one.get(), {{"hue", "Anna"}}), none = looks(one.get(), {{"hue"}});
        CHECK(anna != looks(one.get(), {{"hue", "Otto"}}) && none != anna && none != looks(one.get(), {}));
    }
}

// Three wheels are whole on every screen, and those of a time without seconds are as they were
static void wheels_for_seconds()
{
    const Fonts small(sim::font(10), sim::font(13), sim::font(18), sim::font(33)), pixels(&lv_font_unscii_8, &lv_font_unscii_8, &lv_font_unscii_8, &lv_font_unscii_8);
    for (const auto &[width, height, round] : {std::tuple(466, 466, true), {240, 240, true}, {240, 135, false}, {172, 320, false}, {128, 64, false}, {72, 40, false}, {64, 32, false}}) {
        sim::start(width, height, nullptr);
        for (const bool twelve : {false, true}) {
            if (twelve && width < 100) {
                continue;                       // Two have no room there either, beside AM and PM
            }
            lv_obj_t *old = lv_screen_active(), *root = lv_obj_create(nullptr);
            lv_screen_load(root), lv_obj_delete(old);
            const Ref<Stage> stage = Stage::create(root, {graphite(), Metrics::of(width, height, round), width > 400 ? *fonts : width > 128 ? small : pixels, {}});
            const auto one = time_picker(root, {.hour = 22, .minute = 48, .twelve = twelve, .second = 58});
            const int with = one->size().w;
            CHECK(with <= width);
            int right = 0;
            for (const char *part : {"hour", "minute", "second"}) {
                const Box box = one->part_mark(part)->box;
                CHECK(box.x >= right && box.w > 0 && box.right() <= with);
                right = box.right();
            }
            one->set_second({});
            CHECK(!one->part_mark("second") && one->size().w < with && one->second() == std::nullopt);
        }
    }
    sim::start(466, 466, nullptr);
    Screen screen;
    int hours = 0, times = 0, second = -1;
    const auto one = time_picker(screen.column(), {.hour = 7, .minute = 59, .second = 59, .on_change = [&](int, int) { hours++; }, .on_time = [&](int, int, int to) { times++, second = to; }});
    sim::run(300);
    lv_area_t area;
    lv_obj_get_coords(one->obj(), &area);
    const Box box = one->part_mark("second")->box;
    sim::press(area.x1 + box.cx(), area.y1 + box.cy());
    for (int i = 0; i < 5; i++) {
        sim::finger.y -= 15, sim::run(35);
    }
    one->set_second(5);                                 // It waits for the finger
    CHECK(one->second() == 59);
    sim::release();
    CHECK(times == 1 && hours == 0 && second != 59 && one->second() == second && one->minute() == 59);
    screen.stage->let_go(), screen.stage->focus(one.get(), 0, true), screen.stage->press(), screen.stage->press();
    one->set_second({});                                // The wheel that is held goes away
    CHECK(!screen.stage->held());
    screen.stage->press(), screen.stage->turn(1);
    CHECK(one->hour() == 8 && hours == 1 && times == 1);
}

// Being done, where the callback takes away what it is of, or the focus is put somewhere else in it
static void done_and_gone()
{
    for (const int how : {0, 1, 2}) {
        Screen screen;
        lv_obj_t *in = screen.column();
        int done = 0;
        Ref<Ipv4Field> one;
        const auto next = button(in, {.label = "Next"});
        one = ipv4_field(in, {.label = "Gateway", .value = "10.0.0.1", .on_done = [&](const std::string &) {
            done++;
            how == 0 ? one->remove() : how == 1 ? void(screen.stage->focus(one.get(), 0, true)) : one->set_enabled(false);
        }});
        screen.stage->focus(one.get(), 3, true), one->enter("7");
        const bool there = screen.stage->focus(next.get(), 0);
        CHECK(done == 1 && there == (how != 1) && (how != 0 || !one));
        screen.stage->turn(1);
        CHECK(done == 1);
    }
    Screen screen;
    lv_obj_t *in = screen.column();
    int done = 0;
    const auto secret = secret_field(in, {.label = "Password", .on_done = [&](const std::string &) { done++; }});
    const auto range = gradient_field(in, {.label = "Sky"});             // It says nothing of being done with
    CHECK(!screen.stage->enter());                      // Nothing is there to be done with
    screen.stage->focus(secret.get(), 0), secret->enter("a");
    screen.stage->focus(range.get(), 0, true);
    CHECK(done == 0 && !screen.stage->enter() && screen.stage->held());
    screen.stage->focus(secret.get(), 0);
    CHECK(screen.stage->enter() && done == 1);
    screen.stage->focus(secret.get(), secret->stops() - 1);
    CHECK(!screen.stage->enter() && done == 1);         // On the eye it is a press
}

// Their pages are whole on a small round screen, and on a tiny one
static void fifteenth_small_and_tiny() { small_and_tiny(" time_with_seconds named_parts left_out "); }
