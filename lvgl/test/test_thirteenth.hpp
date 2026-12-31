#pragma once

// An app's own words for each part, parts that are dim, a device without a dial, and a finger that is ahead of the app: included by test_arx.cpp, after test_eleventh.hpp. What the catalogue has as a case isn't here again

static void words_and_none()
{
    // No words, words but none for this value, and an empty list are three things
    const Says none, some = {{0.445f, "120 ms"}, {200, "far"}, {NAN, "never"}}, empty = std::vector<Said>(), by = [](float value) { return value > 1 ? std::string("much") : std::string(); };
    CHECK(!none.given() && !none.own(1) && some.given() && some.own(0.445f) == "120 ms" && some.own(0.45f) == "" && some.own(NAN) == "" && empty.given() && empty.own(0) == "" && by.own(2) == "much" && by.own(0) == "");
    CHECK(some.own(100, [](float one) { return LV_MIN(one, 100.0f); }) == "far");       // A text for what is beyond the end is that of the end
    // Equal is within a millionth, which is about eight of the smallest steps that a float has near 1
    const float next = std::nextafterf(0.3f, 1);
    CHECK(same_value(0.3f, next) && same_value(0.1f + 0.2f, 0.3f) && !same_value(0.3f, 0.30001f) && same_value(8148, 8148.004f) && !same_value(8148, 8148.02f) && !same_value(0, 0.0001f) && same_value(0, 1e-7f));
    // A thousandth step of 10000 is told apart, where a dial's own words are not so exact
    const Says steps = {{0.0889f, "a"}, {0.089f, "b"}};
    CHECK(steps.own(0.0889f) == "a" && steps.own(0.089f) == "b" && steps.own(0.0891f) == "");
    // In the document they differ, too
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto band = range_slider(in, {.label = "Band", .low_says = std::vector<Said>()});
    const auto shape = dial(in, {.label = "Shape", .value = 2, .size = 100, .says = {{1, "Saw"}}});
    std::string all = to_json(screen.registry(), {.app = "x"});
    CHECK(screen.find("band-low").says == "" && !screen.find("band-high").says && !screen.find("shape").says && all.find("\"says\":\"\"") != std::string::npos && all.find("\"says\":\"\"") == all.rfind("\"says\""));
    CHECK(band->words() == "to 75" && shape->text() == "2" && shape->reads().empty());
    band->set_high_says({{75, "3 kHz"}}); CHECK(band->words() == "to 3 kHz");
    band->set_low_says({{25, "80 Hz"}}); CHECK(band->words() == "80 Hz - 3 kHz");
    band->set_high_says({}); CHECK(band->words() == "80 Hz - 75");
    shape->set_says({{1, "Saw"}}, true);
    CHECK(shape->text().empty() && shape->reads() == "Shape: not known" && screen.find("shape").says == "");
    shape->set_value(1); CHECK(shape->text() == "Saw" && shape->reads().empty());
    // A picture without words keeps its place: nothing moves when they come
    const auto cups = number(in, {.label = "Cups", .value = 3, .says = {{4, "Four"}}, .only_says = true});
    const Extent size = cups->size();
    cups->set_value(4); CHECK(cups->text() == "Four" && cups->size().w == size.w);
}

static void readings_say_what_they_tell()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    for (const auto &[value, step, wanted] : std::vector<std::tuple<float, float, const char *>>{{21.3f, 0.5f, "21.5"}, {21.2f, 0.5f, "21.0"}, {1013, 5, "1015"}, {-0.2f, 0.5f, "0.0"}, {7, 1, "7"}, {0.26f, 0.25f, "0.25"}}) {
        const auto one = reading(in, {.id = "r", .value = value, .step = step});
        CHECK(one->text() == wanted && fabsf(strtof(wanted, nullptr) - screen.find(one->id()).value) < 1e-4f);
        one->remove();
    }
}

// --- A finger that is ahead of the app ----------------------------------------------------------------------------

// What others see of it, as a text
static std::string state_of(const Component &one)
{
    std::vector<Affordance> all;
    one.describe(all);
    std::string text;
    for (const Affordance &each : all) {
        text += each.kind == Kind::Range ? each.unknown ? "?" : number_text(each.value, 0.001f) : each.kind == Kind::List ? all.size() == 1 ? std::to_string(each.focused) : std::string() : each.on ? "on" : "";
        for (const Item &item : each.items) {
            text += "," + item.id + (item.chosen ? "*" : "");
        }
        text += each.kind == Kind::List || each.kind == Kind::Range ? "|" : "";
    }
    return text;
}

struct Dragged13 {
    const char *name;
    std::function<Component *(lv_obj_t *in, std::function<void()> told)> make;
    std::function<lv_point_t(const Component &)> from;          // In the component
    int dx, dy;
    std::function<void(Component &)> say;       // The app says again what it was at the start
    bool at_the_end = false;                    // The app hears of it only once the finger is up
};

static std::vector<Dragged13> all_that_is_dragged()
{
    const auto stop = [](int stop) { return [stop](const Component &one) { const Box box = one.stop_box(stop); return lv_point_t{box.cx(), box.cy()}; }; };
    const auto at = [](int x, int y) { return [x, y](const Component &) { return lv_point_t{x, y}; }; };
    const auto low = [](int x) { return [x](const Component &one) { return lv_point_t{x, one.size().h - 24}; }; };
#define DRAGS(type, ...) [](lv_obj_t *in, std::function<void()> told) -> Component * { (void)told; return type(in, __VA_ARGS__).get(); }
    static const std::vector<RollNote> notes = {{"a", 50, 1, 1}, {"b", 55, 3, 1}};
    return {
        {"slider", DRAGS(slider, {.label = "A", .value = 20, .on_change = [told](float) { told(); }}), low(90), 120, 0, [](Component &one) { static_cast<Slider &>(one).set_value(20); }},
        {"fader", DRAGS(fader, {.label = "A", .value = 20, .on_change = [told](float) { told(); }}), stop(0), 0, -60, [](Component &one) { static_cast<Fader &>(one).set_value(20); }},
        {"dial", DRAGS(dial, {.label = "A", .value = 50, .size = 200, .on_change = [told](float) { told(); }}), at(100, 14), 60, 40, [](Component &one) { static_cast<Dial &>(one).set_value(50); }},
        {"knob", DRAGS(dial, {.label = "A", .value = 50, .size = 200, .endless = true, .on_change = [told](float) { told(); }}), at(100, 40), 60, 60, [](Component &one) { static_cast<Dial &>(one).set_value(50); }},
        {"range_slider", DRAGS(range_slider, {.label = "A", .on_change = [told](float, float) { told(); }}), low(100), 60, 0, [](Component &one) { static_cast<RangeSlider &>(one).set(25, 75); }},
        {"pad", DRAGS(pad, {.label = "A", .size = 200, .on_change = [told](float, float) { told(); }}), stop(0), 40, 40, [](Component &one) { static_cast<Pad &>(one).set(0, 0); }},
        {"xy_field", DRAGS(xy_field, {.targets = {{.id = "a", .value = 50}, {.id = "b", .value = 50}}, .can_choose = false, .size = 200, .on_change = [told](const std::string &, float) { told(); }}), stop(0), 40, 40, [](Component &one) { static_cast<XyField &>(one).set("a", 50), static_cast<XyField &>(one).set("b", 50); }},
        {"xy_field, all of it", DRAGS(xy_field, {.targets = {{.id = "a", .value = 50}, {.id = "b", .value = 50}}, .can_choose = false, .size = 200, .on_change = [told](const std::string &, float) { told(); }}), stop(0), 40, 40, [](Component &one) { static_cast<XyField &>(one).set_targets({{.id = "a", .value = 50}, {.id = "b", .value = 50}}); }},
        {"envelope", DRAGS(envelope, {.label = "A", .on_change = [told](const std::string &, const std::string &, float) { told(); }}), stop(1), 30, 30, [](Component &one) { static_cast<Envelope &>(one).set("decay", 200, {}), static_cast<Envelope &>(one).set("sustain", {}, 0.7f); }},
        {"envelope, all of it", DRAGS(envelope, {.label = "A", .stages = {{.id = "attack", .level = 0.8f, .place = 0.5f}, {.id = "release", .time = 100, .level = 0}}, .on_change = [told](const std::string &, const std::string &, float) { told(); }}), stop(0), 30, 30, [](Component &one) { static_cast<Envelope &>(one).set_stages({{.id = "attack", .level = 0.8f, .place = 0.5f}, {.id = "release", .time = 100, .level = 0}}); }},
        {"waveform", DRAGS(waveform, {.label = "A", .shape = WaveShape::Sine, .start = 20, .on_change = [told](const std::string &, float) { told(); }}), stop(0), 90, 0, [](Component &one) { static_cast<Waveform &>(one).set_mark("start", 20); }},
        {"xyz_surface", DRAGS(xyz_surface, {.mode = SurfaceMode::Faders, .faders = {{.id = "a", .value = 0.5f}, {.id = "b"}}, .height = 200, .on_fader = [told](const std::string &, float) { told(); }}), stop(0), 0, 50, [](Component &one) { static_cast<XyzSurface &>(one).set_fader("a", 0.5f); }},
        {"alpha_slider", DRAGS(alpha_slider, {.label = "A", .value = 40, .on_change = [told](int) { told(); }}), low(140), 100, 0, [](Component &one) { static_cast<AlphaSlider &>(one).set_value(40); }},
        {"channels", DRAGS(channels, {.label = "A", .value = "#406080", .on_change = [told](const std::string &, uint32_t) { told(); }}), stop(1), 60, 0, [](Component &one) { static_cast<Channels &>(one).set_value("#406080"); }},
        {"channels by hue", DRAGS(channels, {.label = "A", .value = "#406080", .space = ColorSpace::Hsl, .on_change = [told](const std::string &, uint32_t) { told(); }}), stop(2), 60, 0, [](Component &one) { static_cast<Channels &>(one).set_value("#406080"); }},
        {"color_picker", DRAGS(color_picker, {.hue = 0, .size = 300, .on_change = [told](const PickedColor &) { told(); }}), at(150, 32), 70, 30, [](Component &one) { static_cast<ColorPicker &>(one).set(0, 50); }},
        {"color_picker, a square", DRAGS(color_picker, {.hue = 200, .size = 300, .on_change = [told](const PickedColor &) { told(); }, .saturation = 60, .layout = ColorLayout::Square}), at(130, 100), 40, 30, [](Component &one) { static_cast<ColorPicker &>(one).set_rgba(0x3399CCFF); }},
        {"time_picker", DRAGS(time_picker, {.hour = 7, .minute = 30, .on_change = [told](int, int) { told(); }}), at(30, 90), 0, -80, [](Component &one) { static_cast<TimePicker &>(one).set(7, 30); }, true},
        {"wheel", DRAGS(wheel, {.label = "A", .items = {"a", "b", "c", "d", "e"}, .chosen = 1, .on_change = [told](int) { told(); }}), stop(0), 0, -80, [](Component &one) { static_cast<Wheel &>(one).choose(1); }, true},
        {"gradient_field", DRAGS(gradient_field, {.label = "A", .value = "#000000 20%, #ffffff 90%", .on_change = [told](const std::string &) { told(); }}), stop(0), 80, 0, [](Component &one) { static_cast<GradientField &>(one).set_value("#000000 20%, #ffffff 90%"); }},
        {"reorder_list", DRAGS(reorder_list, {.items = {{"a", "A"}, {"b", "B"}, {"c", "C"}}, .on_change = [told](const std::vector<std::string> &) { told(); }}), [](const Component &one) { const Box box = one.stop_box(0); return lv_point_t{box.right() - 20, box.cy()}; }, 0, 100, [](Component &one) { static_cast<ReorderList &>(one).set_items({{"a", "A"}, {"b", "B"}, {"c", "C"}}); }},
        {"piano_roll", DRAGS(piano_roll, {.label = "A", .notes = notes, .on_change = [told](const std::vector<RollNote> &) { told(); }}), stop(0), 90, 0, [](Component &one) { static_cast<PianoRoll &>(one).set_notes(notes); }},
        {"line_chart", DRAGS(line_chart, {.label = "A", .points = {{"a", 1}, {"b", 3}, {"c", 2}, {"d", 5}}, .on_change = [told](int) { told(); }}), at(320, 80), -200, 0, [](Component &one) { static_cast<LineChart &>(one).show(3); }},
    };
#undef DRAGS
}

static void a_finger_ahead_of_everything()
{
    for (const Dragged13 &each : all_that_is_dragged()) {
        for (const bool goes_on : {false, true}) {
            Screen screen;
            int told = 0;
            Component *one = each.make(screen.column(), [&] { told++; });
            sim::run(600);
            const std::string before = state_of(*one);
            lv_area_t area;
            lv_obj_update_layout(screen.root), lv_obj_get_coords(one->obj(), &area);
            const lv_point_t from = each.from(*one);
            const int x = area.x1 + from.x, y = area.y1 + from.y;
            sim::press(x, y);
            const auto go = [&](int share) {
                for (int i = 1; i <= 5; i++) {
                    const int now = share - 50 + 10 * i;
                    sim::finger = {x + each.dx * now / 100, y + each.dy * now / 100}, sim::run(35);
                }
            };
            go(50), go(100);
            const std::string dragged = state_of(*one);
            const auto check = [&](bool so, const char *what) {
                if (!so) {
                    printf("%s, %s: %s, then %s, and now %s\n", each.name, what, before.c_str(), dragged.c_str(), state_of(*one).c_str());
                }
                CHECK(so);
            };
            check(each.at_the_end ? !told && dragged == before : told && dragged != before, "a finger moves it");
            each.say(*one), sim::run(200);
            check(state_of(*one) == dragged, "the app is late");
            const int heard = told;
            if (goes_on) {                              // It says more after that, so what the app said is old
                sim::finger = {x + each.dx * 130 / 100, y + each.dy * 130 / 100}, sim::run(70);
            }
            sim::release(), sim::run(700);
            const std::string after = state_of(*one);
            if (each.at_the_end || (goes_on && told != heard)) {
                check(after != before, "what the finger said last is so");
            } else {
                check(after == before, "what the app said counts once the finger is up");
            }
            each.say(*one), sim::run(700);
            check(state_of(*one) == before, "and it is the app's again");
        }
    }
}

// What a song does meanwhile doesn't pull back who seeks in it
static void a_finger_in_a_song()
{
    Screen screen;
    float told = -1;
    const auto one = now_playing(screen.root, {.title = "One", .seconds = 200, .at = 50, .on_seek = [&](float at) { told = at; }});
    sim::run(100);
    const Box box = one->stop_box(0);
    (void)box;
    sim::press(233 + 219, 233);                         // On the ring, at a quarter
    for (int i = 1; i <= 10; i++) {
        const float angle = static_cast<float>(i) * 4 / 57.29578f;
        sim::finger = {233 + static_cast<int>(219 * cosf(angle)), 233 + static_cast<int>(219 * sinf(angle))}, sim::run(35);
        one->set_at(50 + static_cast<float>(i));
    }
    CHECK(told > 60 && screen.find("player-position").value == told);
    sim::release();
    CHECK(fabsf(screen.find("player-position").value - told) < 1 || screen.find("player-position").value == 60);
    one->set_at(61); CHECK(fabsf(screen.find("player-position").value - 61) < 0.01f);
}

// A pad that is held, and its amount turned by a dial: the hand has it, whatever that is
static void an_amount_in_the_hand()
{
    Screen screen;
    Ref<Cell> one;
    int told = 0;
    one = cell(screen.column(), {.label = "Echo", .amount = 0.2f, .on_amount = [&](float) { told++; }});
    screen.stage->press(), screen.stage->press_down();
    for (int i = 0; i < 5; i++) {
        screen.stage->turn(1), one->set(false, 0.2f);
    }
    CHECK(told == 5 && fabsf(one->amount() - 0.45f) < 1e-4f);
    screen.stage->press_up();
    CHECK(fabsf(one->amount() - 0.2f) < 1e-4f);         // The last that the app said, after it had heard of all
    const auto grid = cell_grid(screen.column(), {.rows = {{"a", "A"}}, .columns = {{"1", "1"}, {"2", "2"}}, .cells = {{"a", "1", true, 0.5f}}});
    screen.stage->turn_to(grid.get(), 0), screen.stage->press_down(), screen.stage->turn(2);
    grid->set_cells({{"a", "1", false, 0.5f}, {"a", "2", true, 1}});
    CHECK(fabsf(screen.find("grid-a-1-amount").value - 0.6f) < 1e-4f && !screen.find("grid-a-1").on && screen.find("grid-a-2").on);
    screen.stage->press_up();
    CHECK(fabsf(screen.find("grid-a-1-amount").value - 0.5f) < 1e-4f);
}

// What goes while a finger has it takes what waits along
static void what_waits_goes_along()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto one = slider(in, {.label = "Heat", .value = 20});
    lv_area_t area;
    lv_obj_update_layout(screen.root), lv_obj_get_coords(one->obj(), &area);
    sim::press(area.x1 + 90, area.y2 - 24);
    sim::finger.x += 80, sim::run(70);
    one->set_value(3);
    one->remove();
    CHECK(!one);
    sim::release();
    // Hidden, it is the app's at once
    const auto other = slider(in, {.label = "Cold", .value = 20});
    lv_obj_update_layout(screen.root), lv_obj_get_coords(other->obj(), &area);
    sim::press(area.x1 + 90, area.y2 - 24);
    sim::finger.x += 80, sim::run(70);
    const float dragged = other->value();
    other->set_value(3); CHECK(other->value() == dragged && dragged > 20);
    other->set_hidden(true); CHECK(other->value() == 3);
    sim::release();
    CHECK(other->value() == 3);
}

// --- Parts that are dim -------------------------------------------------------------------------------------------

static void dim_parts_under_a_finger()
{
    const auto drag = [](const Component &one, lv_point_t from, int dx, int dy) {
        lv_area_t area;
        lv_obj_update_layout(one.obj()), lv_obj_get_coords(one.obj(), &area);
        sim::drag(area.x1 + from.x, area.y1 + from.y, dx, dy);
    };
    int told = 0;
    {
        Screen screen;
        lv_obj_t *in = screen.column();
        const auto band = range_slider(in, {.label = "Band", .on_change = [&](float, float) { told++; }, .disabled_parts = {{"low"}}});
        drag(*band, {95, band->size().h - 24}, 60, 0);
        CHECK(band->low() == 25 && band->high() < 75 && told);      // There is only one that it can be for
        const auto lamp = channels(in, {.label = "Lamp", .value = "#808080", .on_change = [&](const std::string &, uint32_t) { told++; }, .disabled_parts = {{"green"}}});
        const Box row = lamp->stop_box(1);
        drag(*lamp, {row.cx(), row.cy()}, 50, 0), tap(*lamp, 1);
        CHECK(lamp->value() == "#808080");
        const Box red = lamp->stop_box(0);
        drag(*lamp, {red.cx(), red.cy()}, 50, 0);
        CHECK(lamp->value() != "#808080" && lamp->value().substr(3) == "8080");
        band->set_disabled_parts({{"low"}, {"high"}});
        CHECK(!screen.find("band-high").enabled && !band->can_use(0));
        screen.stage->focus(band.get(), 0, true);
        CHECK(!screen.stage->held());
    }
    for (const bool x : {true, false}) {                // Of two ways only one goes
        Screen screen;
        lv_obj_t *in = screen.column();
        const auto head = pad(in, {.label = "Head", .size = 150, .on_change = [&](float, float) { told++; }, .disabled_parts = {{x ? "x" : "y"}}});
        const Box box = head->stop_box(0);
        drag(*head, {box.cx(), box.cy()}, 40, -30);
        CHECK(x ? head->x() == 0 && head->y() > 10 : head->x() > 10 && head->y() == 0);
        const auto field = xy_field(in, {.targets = {{.id = "a", .value = 50}, {.id = "b", .value = 50}}, .can_choose = false, .size = 120, .disabled_parts = {{x ? "a" : "b"}}});
        const Box all = field->stop_box(0);
        drag(*field, {all.cx(), all.cy()}, 30, -30);
        CHECK(*field->value(x ? "a" : "b") == 50 && *field->value(x ? "b" : "a") > 55);
    }
    {
        Screen screen;
        const auto one = color_picker(screen.root, {.hue = 200, .size = 300, .on_change = [&](const PickedColor &) { told++; }, .saturation = 60, .layout = ColorLayout::Square, .disabled_parts = {{"saturation"}, {"hue"}}});
        const float before = screen.find("color-saturation").value, value = screen.find("color-value").value;
        drag(*one, {130, 100}, 30, 40);
        CHECK(screen.find("color-saturation").value == before && screen.find("color-value").value != value && screen.find("color-hue").value == 200 && screen.stage->held());
        const auto clock = time_picker(screen.root, {.hour = 7, .minute = 30, .disabled_parts = {{"hour"}}});
        lv_obj_center(clock->obj());
        lv_obj_move_foreground(clock->obj());
        drag(*clock, {30, 90}, 0, -80); CHECK(clock->hour() == 7);
        drag(*clock, {clock->size().w - 30, 90}, 0, -80); CHECK(clock->hour() == 7 && clock->minute() != 30);
    }
    {
        Screen screen;
        const auto one = envelope(screen.column(), {.label = "Amp", .stages = {{.id = "rise", .time = 100, .level = 0.5f}, {.id = "fall", .time = 100, .level = 0}}, .disabled_parts = {{"rise"}}});
        const Box box = one->stop_box(0);
        drag(*one, {box.cx(), box.cy()}, 30, -30);
        CHECK(*one->stages()[0].time == 100 && *one->stages()[0].level > 0.55f);
        screen.stage->let_go(), one->set_disabled_parts({{"rise-level", "Fixed"}});
        const float level = *one->stages()[0].level;
        const Box now = one->stop_box(0);
        drag(*one, {now.cx(), now.cy()}, 30, 30);
        CHECK(*one->stages()[0].time > 100 && *one->stages()[0].level == level && screen.find("amp-rise-level").why_disabled == "Fixed");
    }
}

static void dim_parts_look_so()
{
    for (int i = 0; i < Skins::COUNT; i++) {
        Screen screen(Skins::at(i));
        const auto one = range_slider(screen.column(), {.label = "Band"});
        sim::run(300);
        const std::vector<uint16_t> before = sim::pixels;
        one->set_disabled_parts({{"low"}}), sim::run(300);
        const std::vector<uint16_t> dim = sim::pixels;
        int left = 0, right = 0;
        for (int y = 0; y < 466; y++) {
            for (int x = 0; x < 466; x++) {
                const bool other = before[static_cast<size_t>(y * 466 + x)] != dim[static_cast<size_t>(y * 466 + x)];
                (x < 233 ? left : right) += other;
            }
        }
        CHECK(left > 30 && right == 0);                 // Only that one
        one->set_enabled(false), one->set_disabled_parts({}), sim::run(300);
        const std::vector<uint16_t> all = sim::pixels;
        one->set_disabled_parts({{"low"}}), sim::run(300);
        CHECK(sim::pixels == all);                      // Not dim twice
    }
}

// --- Without a dial, at an edge, and by a mouse -------------------------------------------------------------------

static void nothing_shows_without_a_dial()
{
    const std::vector<std::pair<const char *, std::function<Component *(lv_obj_t *)>>> all = {
        {"slider", [](lv_obj_t *in) { return slider(in, {.label = "A", .value = 40}).get(); }},
        {"dial", [](lv_obj_t *in) { return dial(in, {.label = "A", .value = 40, .size = 200}).get(); }},
        {"fader", [](lv_obj_t *in) { return fader(in, {.label = "A", .value = 40}).get(); }},
        {"range_slider", [](lv_obj_t *in) { return range_slider(in, {.label = "A"}).get(); }},
        {"number", [](lv_obj_t *in) { return number(in, {.label = "A", .value = 40}).get(); }},
        {"rating", [](lv_obj_t *in) { return rating(in, {.label = "A", .value = 2}).get(); }},
        {"pad", [](lv_obj_t *in) { return pad(in, {.label = "A"}).get(); }},
        {"xy_field", [](lv_obj_t *in) { return xy_field(in, {.targets = {{.id = "a"}, {.id = "b"}}, .can_choose = false}).get(); }},
        {"envelope", [](lv_obj_t *in) { return envelope(in, {.label = "A"}).get(); }},
        {"color_picker", [](lv_obj_t *in) { return color_picker(in, {.size = 300}).get(); }},
        {"channels", [](lv_obj_t *in) { return channels(in, {.label = "A"}).get(); }},
        {"time_picker", [](lv_obj_t *in) { return time_picker(in, {}).get(); }},
        {"stepper", [](lv_obj_t *in) { return stepper(in, {.label = "A"}).get(); }},
        {"transport", [](lv_obj_t *in) { return transport(in, {.tempo = 120, .on_tempo = [](float) {}}).get(); }},
        {"button", [](lv_obj_t *in) { return button(in, {.label = "A"}).get(); }},
        {"card_hand", [](lv_obj_t *in) { return card_hand(in, {.cards = {{"", "7H"}, {"", "8H"}}, .on_play = [](const std::string &) {}}).get(); }},
        {"cell_grid", [](lv_obj_t *in) { return cell_grid(in, {.rows = {{"a", "A"}}, .columns = {{"1", "1"}, {"2", "2"}}}).get(); }},
        {"reorder_list", [](lv_obj_t *in) { return reorder_list(in, {.items = {{"a", "A"}, {"b", "B"}}}).get(); }},
        {"line_chart", [](lv_obj_t *in) { return line_chart(in, {.points = {{"a", 1}, {"b", 3}}}).get(); }},
    };
    for (const auto &[name, make] : all) {
        Screen screen;
        Theme theme = screen.stage->theme();
        theme.metrics = theme.metrics.without_dial();
        screen.stage->set_theme(theme);
        Component *one = make(screen.column());
        button(screen.root, {.label = "Else"});         // Or the only one there is would be held at once
        sim::run(300);
        tap(*one), sim::run(700);
        const std::vector<uint16_t> touched = sim::pixels;
        CHECK(screen.stage->focused() == one && !screen.stage->marks());
        // It looks as one that has the focus nowhere, whatever it is set to now
        Component *other = nullptr;
        for (uint32_t i = 0; i < lv_obj_get_child_count(screen.root); i++) {
            Component *found = Component::of(lv_obj_get_child(screen.root, static_cast<int32_t>(i)));
            other = found ? found : other;
        }
        const bool held = screen.stage->held();
        screen.stage->let_go(), screen.stage->focus(other, 0), sim::run(700);
        if (sim::pixels != touched) {
            printf("%s shows that it was touched\n", name);
        }
        CHECK(sim::pixels == touched);
        // A key shows it, and the next touch doesn't
        screen.stage->focus(one, 0, held), screen.stage->press(), sim::run(700);
        CHECK(screen.stage->marks() && sim::pixels != touched);
    }
    // A tiny one is touched then, and there is no dial that could only be turned
    const Metrics tiny = Metrics::of(128, 64, false), touched = tiny.without_dial();
    CHECK(tiny.input == Input::DialOnly && touched.input == Input::TouchAndDial && touched.tiny && touched.no_dial && !touched.dial_turns_only);
}

// All four sides of the mark, also around what is as wide as the stage
static void marks_at_an_edge()
{
    for (const bool in_page : {false, true}) {
        for (const int skin : {0, 1, 3}) {              // Those with a ring
            Screen screen(Skins::at(skin), 466, 466, false);
            const auto one = in_page ? Ref<Slider>() : slider(screen.root, {.label = "Heat", .value = 40});
            const Ref<Page> all = in_page ? page(screen.root) : Ref<Page>();
            const auto its = in_page ? slider(all->content(), {.label = "Heat", .value = 40}) : one;
            const auto other = button(in_page ? all->content() : screen.root, {.label = "Else"});
            in_page ? void() : lv_obj_align(other->obj(), LV_ALIGN_BOTTOM_MID, 0, -20);
            for (const bool held : {false, true}) {
                screen.stage->let_go(), screen.stage->turn_to(its.get(), 0);
                if (held) {
                    screen.stage->press();
                }
                sim::run(400);
                lv_area_t area;
                lv_obj_get_coords(its->obj(), &area);
                const uint32_t focus = sim::rgb(lv_color_to_u16(lv_color_hex(Skins::at(skin).colors.focus)));
                const int wide = screen.stage->theme().px(held ? 6 : 3), y = (area.y1 + area.y2) / 2, x = 233;
                const auto run = [&](int from_x, int from_y, int dx, int dy) {          // From the edge of the stage inwards: how thick the line is
                    int thick = 0;
                    for (int i = 0; i < 60; i++) {
                        const int px = from_x + i * dx, py = from_y + i * dy;
                        const bool is = px >= 0 && px < 466 && py >= 0 && py < 466 && sim::rgb(sim::pixels[static_cast<size_t>(py * 466 + px)]) == focus;
                        if (!is && thick) {
                            break;
                        }
                        thick += is;
                    }
                    return thick;
                };
                CHECK(run(LV_MAX(0, area.x1 - 20), y, 1, 0) == wide && run(LV_MIN(465, area.x2 + 20), y, -1, 0) == wide);
                CHECK(run(x, LV_MAX(0, area.y1 - 20), 0, 1) == wide);
            }
        }
    }
}

static void a_mouse_needs_no_mark()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto one = slider(in, {.label = "Heat", .value = 40});
    button(in, {.label = "Else"});
    screen.stage->mouse(lv_indev_get_next(nullptr));
    lv_area_t area;
    lv_obj_update_layout(screen.root), lv_obj_get_coords(one->obj(), &area);
    sim::drag(area.x1 + 90, area.y2 - 24, 80, 0);
    CHECK(screen.stage->held() && screen.stage->shows_focus() && !screen.stage->marks());       // What it says is as with a finger
    const float value = one->value();
    screen.stage->turn(1);
    CHECK(screen.stage->marks() && one->value() == value + 1);  // And a dial goes on from there
    sim::drag(area.x1 + 90, area.y2 - 24, 80, 0); CHECK(!screen.stage->marks());
    tap(*one); CHECK(screen.stage->marks());            // A click chose what the dial is for
    screen.stage->mouse(nullptr), sim::drag(area.x1 + 90, area.y2 - 24, 80, 0); CHECK(screen.stage->marks());
}

// One control in a page of something else: as large as it would be on all of the screen, and never tiny
static void a_part_of_a_page()
{
    const Metrics phone = Metrics::of(390, 844, false), strip = phone.part(390, 80), low = Metrics::of(390, 80, false);
    CHECK(low.tiny && !strip.tiny && strip.scale == phone.scale && strip.control[1] == phone.control[1] && strip.width == 390 && strip.height == 80 && strip.column() == phone.column());
    CHECK(Metrics::of(128, 64, false).part(64, 32).tiny && !Metrics::of(466, 466, true).part(200, 80).round);
    sim::start(390, 80, nullptr);
    const Fonts own(sim::font(17), sim::font(22), sim::font(28), sim::font(54));
    for (int i = 0; i < Skins::COUNT; i++) {
        for (const bool days : {false, true}) {
            lv_obj_t *old = lv_screen_active(), *root = lv_obj_create(nullptr);
            lv_screen_load(root), lv_obj_delete(old);
            const Ref<Stage> stage = Stage::create(root, {Skins::at(i), strip, own, {}});
            Component *one = days ? static_cast<Component *>(weekdays(root, {.days = {"monday"}, .width = strip.column()}).get()) : range_slider(root, {.label = "Band", .width = strip.column()}).get();
            lv_obj_center(one->obj());
            sim::run(200);
            CHECK(one->size().h <= 80 && one->size().h > 30);
        }
    }
    sim::start(466, 466, nullptr);
}

static void cards_that_nobody_was_told()
{
    CHECK(card_words("", false) == "a card, face down" && card_words("", true) == "no card" && card_words("ZZ", false) == "no card" && card_words("7H", false) == "a card, face down");
    for (int i = 0; i < Skins::COUNT; i++) {
        Screen screen(Skins::at(i));
        const auto one = playing_card(screen.column(), {.face_up = false});
        sim::run(100);
        const std::vector<uint16_t> unknown = sim::pixels;
        one->set_card("7H", false), sim::run(100);
        CHECK(sim::pixels == unknown && one->reads() == "a card, face down");       // It looks the same, whether the app gave a code or not
        one->set_card("", true), sim::run(100);
        CHECK(sim::pixels != unknown);
        one->remove();
        const auto pile = card_pile(screen.column(), {.count = 0});
        sim::run(100);
        const std::vector<uint16_t> empty = sim::pixels;
        pile->set(1, "", false), sim::run(100);
        CHECK(sim::pixels != empty);                    // An empty pile is a place, and none that lies face down
    }
}

// Their pages are whole on a small round screen, and on a tiny one
static void small_and_tiny(const std::string &names)
{
    sim::start(240, 240, nullptr);
    const Fonts small(sim::font(10), sim::font(13), sim::font(18), sim::font(33));
    for (const Specimen &one : specimens()) {
        for (int i = 0; names.find(" " + std::string(one.name) + " ") != std::string::npos && i < Skins::COUNT; i++) {
            lv_obj_t *old = lv_screen_active(), *root = lv_obj_create(nullptr);
            lv_screen_load(root), lv_obj_delete(old);
            const Ref<Stage> stage = Stage::create(root, {Skins::at(i), Metrics::of(240, 240, true), small, {}});
            const Ref<Page> all = page(root);
            one.fill(all->content(), *stage);
            sim::run(300);
            for (uint32_t n = 0; n < lv_obj_get_child_count(all->content()); n++) {
                const lv_obj_t *child = lv_obj_get_child(all->content(), static_cast<int32_t>(n));
                CHECK(lv_obj_get_width(child) <= 240 * 76 / 100 + 1);
            }
        }
    }
    sim::start(128, 64, nullptr);
    const Fonts pixels(&lv_font_unscii_8, &lv_font_unscii_8, &lv_font_unscii_8, &lv_font_unscii_8);
    for (const Specimen &one : specimens()) {
        if (names.find(" " + std::string(one.name) + " ") != std::string::npos) {
            lv_obj_t *old = lv_screen_active(), *root = lv_obj_create(nullptr);
            lv_screen_load(root), lv_obj_delete(old);
            const Ref<Stage> stage = Stage::create(root, {ink(), Metrics::of(128, 64, false), pixels, {}});
            const Ref<Page> all = page(root);
            one.fill(all->content(), *stage);
            sim::run(300);
            for (int turns = 0; turns < 12; turns++) {
                stage->turn(1), sim::run(60);
            }
        }
    }
    sim::start(466, 466, nullptr);
}
static void thirteenth_small_and_tiny() { small_and_tiny(" places places_of_a_strip one_part_dim dim_day dim_in_a_picture dim_channel dim_beside_each_other dim_way face_down "); }

static void a_gradient_that_nothing_has()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    button(in, {.label = "Else"});
    const auto sky = gradient_field(in, {.label = "Sky"});
    CHECK(!screen.stage->focused());
    tap(*sky, 1);                                       // The first tap anywhere: it was for nobody
    CHECK(screen.stage->focused() == sky.get() && screen.stage->focused_stop() == 1 && screen.stage->held());
}
