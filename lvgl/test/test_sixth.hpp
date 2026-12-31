#pragma once

// What the sixth round mended, and what a panel needs: included by test_arx.cpp, after test_fifth.hpp

static uint32_t pixel(int x, int y)
{
    return sim::rgb(sim::pixels[static_cast<size_t>(y * sim::width + x)]);
}

static bool alike(uint32_t a, uint32_t b)
{
    for (const int shift : {16, 8, 0}) {
        if (std::abs(static_cast<int>(a >> shift & 255) - static_cast<int>(b >> shift & 255)) > 10) {
            return false;
        }
    }
    return true;
}

// Rolled to the right, the right end of the horizon goes up: with what is written here by hand, and not with what the kit works out
static void horizon_is_drawn_right()
{
    struct Seen {
        float pitch, roll;
        float x, y;             // In shares of the radius, to the right and down
        bool sky;
    };
    const Seen all[] = {
        {0, 14, 0.8f, -0.05f, false}, {0, 14, 0.8f, -0.35f, true}, {0, 14, -0.8f, 0.05f, true}, {0, 14, -0.8f, 0.35f, false},          // The right end is higher
        {0, -14, 0.8f, 0.05f, true}, {0, -14, -0.8f, -0.05f, false}, {0, -14, -0.8f, -0.35f, true},                                   // And here the left one
        {20, 0, 0.3f, 0.4f, true}, {20, 0, 0.3f, 0.6f, false}, {-20, 0, 0.3f, -0.4f, false}, {-20, 0, 0.3f, -0.6f, true},              // Its front up: more sky
        {8, 14, 0.8f, 0.15f, false}, {8, 14, -0.8f, 0.3f, true}, {8, 14, -0.8f, 0.5f, false},                                         // As in the picture
        {0, 90, 0.4f, 0.4f, false}, {0, 90, -0.4f, 0.4f, true}, {0, -90, 0.4f, 0.4f, true}, {0, -90, -0.4f, -0.4f, false},             // On its side: the ground is where its lower side is
        {0, 180, 0.2f, 0.4f, true}, {0, 180, 0.2f, -0.4f, false}, {20, 180, 0.2f, -0.4f, true}, {20, 180, 0.2f, -0.6f, false},         // On its back
    };
    for (int i = 0; i < Skins::COUNT; i++) {
        for (const Seen &one : all) {
            Screen screen(Skins::at(i));
            const auto face = attitude(screen.root, {.pitch = one.pitch, .roll = one.roll, .size = 300});
            lv_obj_set_pos(face->obj(), 80, 40);
            sim::run(700);
            const HorizonColors colors = horizon_colors(screen.stage->theme(), screen.stage->theme().colors().background.color);
            lv_area_t area;
            lv_obj_get_coords(face->obj(), &area);
            const int x = (area.x1 + area.x2 + 1) / 2 + static_cast<int>(one.x * 149), y = area.y1 + 150 + static_cast<int>(one.y * 149);
            const uint32_t is = pixel(x, y);
            CHECK(alike(is, one.sky ? colors.sky : colors.ground));
            const motion::Horizon horizon(one.pitch, one.roll);
            CHECK((horizon.below(one.x, one.y) < 0) == one.sky);
        }
    }
    // Everywhere: what is drawn is what Horizon says, but for the lines, the wings and what is next to the edge
    for (const auto &[pitch, roll] : std::vector<std::pair<float, float>>{{8, 14}, {-25, -50}, {3, 100}, {70, 30}, {-90, 45}, {10, -170}}) {
        Screen screen;
        const auto face = attitude(screen.root, {.pitch = pitch, .roll = roll, .size = 300});
        lv_obj_set_pos(face->obj(), 80, 40);
        sim::run(700);
        const HorizonColors colors = horizon_colors(screen.stage->theme(), screen.stage->theme().colors().background.color);
        lv_area_t area;
        lv_obj_get_coords(face->obj(), &area);
        const motion::Horizon horizon(pitch, roll);
        int wrong = 0, seen = 0;
        for (int dy = -135; dy <= 135; dy += 3) {
            for (int dx = -135; dx <= 135; dx += 3) {
                const float x = static_cast<float>(dx) / 149, y = static_cast<float>(dy) / 149, below = horizon.below(x, y);
                const uint32_t is = pixel((area.x1 + area.x2 + 1) / 2 + dx, area.y1 + 150 + dy);
                if (x * x + y * y > 0.75f || fabsf(below) < 0.03f || (!alike(is, colors.sky) && !alike(is, colors.ground))) {
                    continue;
                }
                seen++;
                wrong += alike(is, below > 0 ? colors.ground : colors.sky) ? 0 : 1;
            }
        }
        CHECK(wrong == 0 && seen > 2000);
    }
    // The lines are parallel to the edge
    const motion::Horizon horizon(8, 14);
    const auto left = horizon.on_line(10, -0.3f), right = horizon.on_line(10, 0.3f), a = horizon.on_line(0, -0.3f), b = horizon.on_line(0, 0.3f);
    CHECK(horizon.higher_end() == 1 && right.y < left.y && fabsf((right.y - left.y) - (b.y - a.y)) < 1e-5f && fabsf(horizon.below(a.x, a.y)) < 1e-6f && fabsf(*horizon.crosses() - 0.2f / cosf(14 / 57.29578f)) < 1e-5f);
    CHECK(motion::Horizon(5, 0).higher_end() == 0 && motion::Horizon(5, 180).higher_end() == 0 && !motion::Horizon(5, 90).crosses() && motion::Horizon(5, -20).higher_end() == -1 && motion::Horizon(5, 120).higher_end() == -1);
}

static void how_numbers_are_written()
{
    // One rule for the space: none before %, a degree and the two primes, and one before all else
    CHECK(number_text(38, 1, "\xC2\xB5T") == "38 \xC2\xB5T" && number_text(15, 1, "\xC2\xB5g/m\xC2\xB3") == "15 \xC2\xB5g/m\xC2\xB3" && number_text(21.5f, 0.5f, "\xC2\xB0" "C") == "21.5\xC2\xB0" "C" && number_text(90, 1, "\xC2\xB0/s") == "90\xC2\xB0/s");
    CHECK(number_text(6, 1, "\xE2\x80\xB2") == "6\xE2\x80\xB2" && number_text(6, 1, "\xE2\x80\xB3") == "6\xE2\x80\xB3" && number_text(50, 1, "%") == "50%" && number_text(5, 1, "min") == "5 min" && number_text(5, 1) == "5" && number_text(5, 1, "\xE2\x82\xAC") == "5 \xE2\x82\xAC");
    // From the middle away from 0, whatever a float makes of it
    CHECK(number_text(0.25f, 0.1f) == "0.3" && number_text(-0.25f, 0.1f) == "-0.3" && number_text(2.5f, 1) == "3" && number_text(1.005f, 0.01f) == "1.01" && number_text(-0.04f, 0.1f) == "0.0");
    CHECK(number_text(0.003f, 0.001f) == "0.003" && number_text(0.0005f, 0.0005f) == "0.0005" && number_text(1.0f / 3, 1.0f / 3) == "0.333");
    Screen screen;
    lv_obj_t *in = screen.column();
    CHECK(axes(in, {.kind = AxesKind::Magnetism, .x = 38, .y = 0, .z = 0})->reads() == "x 38 \xC2\xB5T, y 0 \xC2\xB5T, z 0 \xC2\xB5T, in all 38 \xC2\xB5T");
    CHECK(thermometer(in, {.value = 0, .unit = TemperatureUnit::K})->reads() == "273.2 K" && donut(in, {.shares = {{"Sun", 42}, {"Wind", 27}, {"Bought", 11}}})->reads() == "Sun 42, 53%, Wind 27, 34%, Bought 11, 14%");
    // A small change of the pressure, in each unit
    const auto air = [&](PressureUnit unit, float by) { return barometer(in, {.value = 1000, .unit = unit, .samples = {{0, 1000 - by}, {10800, 1000}}})->reads(); };
    CHECK(air(PressureUnit::Inhg, 0.1f) == "29.53 inHg, rising slowly, 0.003 inHg in 3 hours" && air(PressureUnit::Inhg, -2.2f) == "29.53 inHg, falling, 0.065 inHg in 3 hours" && air(PressureUnit::Kpa, 1) == "100.0 kPa, rising slowly, 0.10 kPa in 3 hours" && air(PressureUnit::Hpa, 0.1f) == "1000 hPa, rising slowly, 0.1 hPa in 3 hours");
    // What a stepper tells comes back as it was set
    float told = 0;
    const auto sea = stepper(in, {.label = "Sea", .value = 1000, .min = 870, .max = 1085, .units = {measures::unit_named(Quantity::Pressure, "inhg")}, .on_change = [&](float value, const std::string &) { told = value; }});
    for (int i = 2570; i <= 3200; i++) {
        const float wanted = static_cast<float>(i) / 100;
        screen.registry().operate("sea", {.op = Op::Set, .value = wanted});
        char text[32];
        snprintf(text, sizeof(text), "%.9g", static_cast<double>(told));       // What an app keeps, as text
        sea->set_value(strtof(text, nullptr));
        CHECK(fabsf(screen.find("sea").value - wanted) < 1e-5f && number_text(screen.find("sea").value, 0.01f) == number_text(wanted, 0.01f));
    }
}

static void zones_in_the_shown_unit()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const std::vector<Zone> zones = {{-40, 20, "good"}, {20, 60, "poor"}};
    const auto reads = [&](float value, TemperatureUnit unit, float step = 0) { return thermometer(in, {.value = value, .unit = unit, .step = step, .zones = zones})->reads(); };
    // What is written is what counts: 19.96 °C is 20.0 there, and 67.9 in °F
    CHECK(reads(19.96f, TemperatureUnit::C) == "20.0\xC2\xB0" "C, poor" && reads(19.96f, TemperatureUnit::F) == "67.9\xC2\xB0" "F, good" && reads(19.96f, TemperatureUnit::F, 1) == "68\xC2\xB0" "F, poor");
    CHECK(reads(20, TemperatureUnit::F) == "68.0\xC2\xB0" "F, poor" && reads(20, TemperatureUnit::K) == "293.2 K, poor" && reads(19.94f, TemperatureUnit::C) == "19.9\xC2\xB0" "C, good" && reads(90, TemperatureUnit::F) == "194.0\xC2\xB0" "F, poor");
    // Two notes that don't fit beside each other stand below each other, and it is as much higher
    const auto one = thermometer(in, {.label = "Attic", .value = 31, .zones = {{0, 50, "Too warm for the wine"}}, .feels = 38}), other = thermometer(in, {.label = "Attic", .value = 31, .zones = {{0, 50, "Warm"}}, .feels = 38});
    one->set_width(220), other->set_width(354);
    lv_obj_update_layout(screen.root);
    CHECK(lv_obj_get_height(one->obj()) == lv_obj_get_height(other->obj()) + fonts->small.cap + screen.stage->theme().px(12));
}

static void toasts_that_stay_the_same()
{
    Screen screen;
    Stage &stage = *screen.stage;
    std::string done;
    const auto say = [&](const char *id, const char *text, const char *action) { return toast(stage, {.text = text, .id = id, .action = action, .on_action = [&done, action = std::string(action)] { done += action + "."; }, .ms = 1000}); };
    const auto one = say("sync", "Deleted", "Undo");
    CHECK(one->id() == "sync" && say("sync", "Moved", "Look").get() == one.get() && screen.find("sync").label == "Look");
    CHECK(screen.registry().operate("sync", {}) == Result::Done && done == "Look." && !one);
    // Without one it goes by set(), as with all else: the id stays as it was made
    const auto other = say("", "Deleted", "Undo");
    other->set({.text = "Deleted", .action = "Keep", .on_action = [&] { done += "Keep."; }, .ms = 1000});
    CHECK(other->id() == "undo" && screen.find("undo").label == "Keep");
    sim::run(600), other->set({.text = "Deleted two", .ms = 1000}), sim::run(700);
    CHECK(other && other->stops() == 0);            // Its time began again
    sim::run(600);
    CHECK(!other);
    // One that waits is changed where it waits
    const auto first = say("a", "One", "Undo");
    stage.focus(first.get());
    const auto next = say("b", "Two", "Open");
    CHECK(say("b", "Three", "Shut").get() == next.get() && screen.find("b").id.empty() && first);
    first->activate(0);
    CHECK(screen.find("b").label == "Shut" && done == "Look.Undo.");
}

static void whole_dates_and_peaks()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::string told;
    const auto one = date_picker(in, {.label = "Day", .value = "2026-02-28", .first = "2026-01-15", .on_change = [&](const std::string &date) { told = date; }, .changed = true, .now = "1 May"});
    CHECK(screen.registry().list()[0].id == "day" && screen.find("day").label == "Day: 2026-02-28" && screen.find("day").changed && screen.find("day").now == "1 May" && !screen.find("day-day").changed && screen.find("day-year").now.empty());
    CHECK(screen.registry().operate("day", {.op = Op::Set, .option = "2026-12-31"}) == Result::Done && told == "2026-12-31" && one->value() == told && screen.find("day-month").items[11].chosen);
    CHECK(screen.registry().operate("day", {.option = "2026-01-14"}) == Result::BadArguments && screen.registry().operate("day", {.option = "someday"}) == Result::BadArguments && screen.registry().operate("day", {.op = Op::Nudge, .delta = 1}) == Result::Unsupported);
    CHECK(screen.registry().operate("day", {}) == Result::Done && screen.stage->focused() && screen.stage->focused()->id() == "day-day");
    // A peak that nobody says isn't drawn and isn't read, also on a scale that ends at 0
    const auto meter = level_meter(in, {.label = "Left", .value = -12, .min = -60, .max = 0, .unit = "dB"});
    CHECK(meter->reads() == "Left: -12 dB");
    meter->set(-12, -3);
    CHECK(meter->reads() == "Left: -12 dB, peak -3 dB");
    meter->set(-12);
    CHECK(meter->reads() == "Left: -12 dB");
}

// --- What a panel needs ---------------------------------------------------------------------------------------------

static void marks_on_a_dial()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::vector<float> told;
    const auto pan = slider(in, {.label = "Pan", .value = -2, .min = -50, .max = 50, .on_change = [&](float value) { told.push_back(value); }, .marks = {{0, "Middle"}, {50}}});
    button(in, {.label = "Next"});
    Stage &stage = *screen.stage;
    const auto turn = [&](int steps) { sim::run(200), stage.turn(steps); };       // Slowly, as fast goes further
    stage.focus(pan.get(), 0, true);
    turn(1), turn(1), turn(1), turn(1);
    CHECK((told == std::vector<float>{-1, 0, 1}) && pan->value() == 1);            // The third only leaves the mark
    turn(-1), turn(-1), turn(-1), turn(1), turn(-1), turn(1);
    CHECK((told == std::vector<float>{-1, 0, 1, 0, -1, 0, -1, 0}) && pan->value() == 0);       // From above as well, and back needs none
    // Taken anew it isn't on its way from anywhere, and what the app says isn't either
    stage.let_go(), stage.focus(pan.get(), 0, true), turn(1);
    CHECK(pan->value() == 1);
    pan->set_value(-1), turn(1), pan->set_value(-1), pan->set_value(0), turn(1);
    CHECK(pan->value() == 1);
    // Others go as far as they say, and hear when it is on one
    pan->set_value(-3);
    const Answer over = screen.registry().operate("pan", {.op = Op::Nudge, .delta = 5}), on = screen.registry().operate("pan", {.op = Op::Nudge, .delta = -2});
    CHECK(over == Result::Done && !over.mark && !over.at && on == Result::Done && on.mark && on.mark->word == "Middle" && *on.mark->value == 0 && pan->value() == 0);
    CHECK(screen.registry().operate("pan", {.op = Op::Set, .value = 50}).mark && screen.registry().operate("pan", {.op = Op::Nudge, .delta = 1}) == Result::NoEffect && screen.registry().operate("pan", {.op = Op::Nudge, .delta = 1}).mark == std::nullopt);
    CHECK(screen.find("pan").marks.size() == 2 && screen.find("pan").marks[0].word == "Middle" && screen.find("pan").steps == 0);
    // A callback may delete it, and all else
    Ref<Slider> gone;
    gone = slider(in, {.label = "Gone", .value = 4, .on_change = [&](float) { gone->remove(); }, .marks = {{5}}});
    CHECK(screen.registry().operate("gone", {.op = Op::Nudge, .delta = 1}).result == Result::Done && !gone);
    const auto last = slider(in, {.label = "All", .value = 4, .on_change = [&](float) { lv_obj_delete(screen.root), screen.root = nullptr; }, .marks = {{5}}});
    lv_obj_t *next = lv_obj_create(nullptr);
    lv_screen_load(next);
    CHECK(screen.registry().operate("all", {.op = Op::Nudge, .delta = 1}) == Result::Done && !last && !screen.stage);
}

static void scales_by_hand()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto cutoff = slider(in, {.label = "Cutoff", .value = 1000, .min = 20, .max = 20000, .unit = "Hz", .scale = ScaleKind::Log});
    // Its value is taken as it is, and the step is the nearest one
    const Affordance is = screen.find("cutoff");
    CHECK(is.steps == 200 && is.at == 113 && cutoff->at() == 113 && is.min == 20 && is.max == 20000 && is.value == 1000 && cutoff->text() == "1000 Hz" && cutoff->shown() == 1000);
    const auto send = [&](Operation operation) { return screen.registry().operate("cutoff", operation); };
    const Answer set = send({.op = Op::Set, .value = 441.3f});
    CHECK(set == Result::Done && set.at && *set.at == 90 && cutoff->at() == 90 && cutoff->value() == 441.3f && cutoff->text() == "441 Hz");
    CHECK(send({.op = Op::Nudge, .delta = 1}) == Result::Done && cutoff->at() == 91 && cutoff->value() == scales::value_at(is.scale, 200, 91));
    CHECK(*send({.op = Op::Set, .at = 100}).at == 100 && *send({.op = Op::Nudge, .delta = -3}).at == 97 && *send({.op = Op::Set, .at = 9999}).at == 200 && send({.op = Op::Nudge, .delta = 1}) == Result::NoEffect && cutoff->value() == 20000);
    // Both, neither, half a step, and a step where there are none
    slider(in, {.label = "Plain"});
    CHECK(send({.op = Op::Set, .value = 100, .at = 5}) == Result::BadArguments && send({.op = Op::Set}) == Result::BadArguments && send({.op = Op::Set, .at = 1.5}) == Result::BadArguments && screen.registry().operate("plain", {.op = Op::Set, .at = 5}) == Result::BadArguments && cutoff->at() == 200);
    const std::string document = to_json(screen.registry(), {.app = "x"});
    CHECK(document.find("\"steps\":200,\"at\":200") != std::string::npos && document.find("\"step\":1") != std::string::npos);
    cutoff->set_at(50);
    CHECK(cutoff->at() == 50 && cutoff->value() == scales::value_at(is.scale, 200, 50));
    // What it is put back to
    float told = 0;
    const auto gain = slider(in, {.label = "Gain", .value = 3, .on_change = [&](float value) { told = value; }, .scale = {{0, -60}, {0.8, 0}, {1, 6}}, .steps = 10, .default_value = 0});
    CHECK(gain->at() == 9 && gain->value() == 3 && to_json(screen.registry(), {.app = "x"}).find("\"default\":0,\"default_at\":8") != std::string::npos);
    gain->reset();
    CHECK(gain->at() == 8 && fabsf(told) < 1e-5f && gain->min() == -60 && gain->max() == 6);
    gain->remove();
    // A finger in the middle of it is at the middle of the way, which is 632 Hz and not 10010
    const lv_point_t at = middle(*cutoff);
    lv_area_t area;
    lv_obj_get_coords(cutoff->obj(), &area);
    sim::tap(at.x, area.y2 - 20);
    CHECK(cutoff->value() > 590 && cutoff->value() < 680);
    // Words in place of the number, for everybody
    const auto shape = dial(in, {.label = "Shape", .value = 1, .max = 2, .size = 200, .says = {{0, "Sine"}, {1, "Saw"}}});
    CHECK(screen.find("shape").says == "Saw" && to_json(screen.registry(), {.app = "x"}).find("\"says\":\"Saw\"") != std::string::npos);
    shape->set_value(2);
    CHECK(screen.find("shape").says.value_or("").empty());
    shape->set_says([](float value) { return "No. " + std::to_string(static_cast<int>(value)); });
    CHECK(screen.find("shape").says == "No. 2");
    shape->set_marks({{1, "One"}}), shape->set_range(0, 5, 1);
    CHECK(screen.find("shape").marks.size() == 1 && screen.find("shape").max == 5);
}

static void faders()
{
    Screen screen;
    float told = NAN;
    const auto one = fader(screen.root, {.label = "Volume", .value = -60, .min = -60, .max = 6, .unit = "dB", .length = 200, .ruler = true, .on_change = [&](float value) { told = value; }, .marks = {{0, "0 dB"}}, .scale = {{0, -60}, {0.8, 0}, {1, 6}}});
    lv_obj_center(one->obj());
    sim::run(300);
    lv_area_t area;
    lv_obj_get_coords(one->obj(), &area);
    const Box way = one->stop_box(0);
    const int x = area.x1 + way.cx(), top = area.y1 + way.y + (way.h - 200) / 2, bottom = top + 200;
    const uint32_t lit = screen.stage->theme().colors().primary.color;
    // Silence isn't lit at all, and it is lit from below up to the cap
    CHECK(!alike(pixel(x, bottom - 30), lit) && !alike(pixel(x, top + 10), lit));
    sim::tap(x, bottom - 100);
    CHECK(told > -28 && told < -18 && one->value() == told);
    sim::run(500);
    CHECK(alike(pixel(x, bottom - 30), lit) && alike(pixel(x, bottom - 70), lit) && !alike(pixel(x, top + 30), lit));
    // A finger drags it up, also to a mark, and an upright drag beside it is for the page
    sim::drag(x, bottom - 100, 0, -60);
    CHECK(told == 0);
    sim::drag(x, bottom - 160, 0, -70);
    CHECK(told == 6);
    told = NAN, screen.stage->let_go();
    sim::drag(area.x2 - 5, bottom - 100, 0, 60);
    CHECK(std::isnan(told) && one->value() == 6);
    // Where its light begins, and none at all
    for (const auto &[fill, from, low, high] : std::vector<std::tuple<FillFrom, Maybe, bool, bool>>{{FillFrom::Start, {}, true, false}, {FillFrom::Start, 0.0f, false, true}, {FillFrom::None, {}, false, false}, {FillFrom::Zero, {}, false, true}}) {
        Screen other;
        const auto two = fader(other.root, {.value = -20, .min = -60, .max = 60, .length = 240, .fill = fill, .fill_from = from});
        lv_obj_center(two->obj());
        sim::run(300);
        lv_obj_get_coords(two->obj(), &area);
        const Box all = two->stop_box(0);
        const int cx = area.x1 + all.cx(), low_end = area.y1 + all.bottom() - (all.h - 240) / 2;
        CHECK(alike(pixel(cx, low_end - 30), lit) == low && alike(pixel(cx, low_end - 108), lit) == high && !alike(pixel(cx, low_end - 200), lit));
    }
}

static void knobs_that_never_end()
{
    Screen screen;
    float told = NAN;
    const auto one = dial(screen.root, {.label = "Drive", .value = 20, .size = 240, .endless = true, .on_change = [&](float value) { told = value; }});
    lv_obj_center(one->obj());
    button(screen.root, {.label = "Next"});
    sim::run(300);
    const auto turned = [&] { return one->place(); };
    screen.stage->focus(one.get(), 0, true);
    screen.stage->turn(10);
    CHECK(one->value() == 30 && fabsf(turned() - 27) < 0.01f);
    // The app says another value: the ring follows, the knob stays
    one->set_value(80);
    sim::run(500);
    CHECK(fabsf(turned() - 27) < 0.01f && one->value() == 80);
    sim::run(200), screen.stage->turn(-1);
    CHECK(one->value() == 79 && fabsf(turned() - 24.3f) < 0.01f);
    // At its end the knob goes on, and back it counts at once
    one->set_value(100), sim::run(200), screen.stage->turn(3), sim::run(200), screen.stage->turn(-1);
    CHECK(one->value() == 99 && fabsf(turned() - 29.7f) < 0.01f);
    // A finger that is put on it changes nothing by that. It turns from the value that is there: a quarter around the knob is a third of the way
    one->set_value(10);
    screen.stage->let_go(), told = NAN;
    sim::tap(233 + 80, 233);
    CHECK(std::isnan(told) && one->value() == 10);
    const float before = turned();
    sim::press(233 + 80, 233);
    for (int i = 1; i <= 30; i++) {
        const float angle = static_cast<float>(i) * 3 / 57.29578f;
        sim::finger = {233 + static_cast<int>(lroundf(80 * cosf(angle))), 233 + static_cast<int>(lroundf(80 * sinf(angle)))};
        sim::run(35);
        if (i == 15) {
            one->set_value(50);                         // Meanwhile somebody else. The finger has it, and says more after that
        }
    }
    sim::release();
    CHECK(fabsf(one->value() - (10 + 90 / 2.7f)) <= 1.5f && fabsf(motion::turn(before, turned()) - 90) < 2);
}

static void lit_pads()
{
    Screen screen;
    std::string heard;
    const auto one = cell(screen.root, {.label = "Cutoff", .amount = 0.4f, .on_change = [&](bool on) { heard += on ? "on " : "off "; }, .on_amount = [&](float amount) { heard += number_text(amount * 100, 1, "% "); }, .on_hold = [&](bool held) { heard += held ? "held " : "free "; }});
    lv_obj_center(one->obj());
    button(screen.root, {.label = "Next"});
    sim::run(100);
    const auto said = [&] { return std::exchange(heard, {}); };
    CHECK(one->reads() == "Cutoff: off, 40% kept" && !one->on());
    tap(*one);
    CHECK(said() == "held free on " && one->on() && one->amount() == 0.4f && one->reads() == "Cutoff: on, 40%");
    tap(*one);
    CHECK(said() == "held free off " && one->amount() == 0.4f);
    // Held by a finger, the dial is for it, wherever its focus is. How long that takes doesn't matter
    const lv_point_t at = middle(*one);
    screen.stage->turn(1), screen.stage->turn(1);
    const Component *elsewhere = screen.stage->focused();
    sim::press(at.x, at.y);
    CHECK(said() == "held " && screen.find("cutoff").held && one->reads() == "Cutoff: off, 40% kept, held");
    screen.stage->turn(2), sim::run(20000), screen.stage->turn(1);
    CHECK(said() == "50% 55% " && screen.stage->focused() == elsewhere && one->is_held());
    sim::release();
    CHECK(said() == "free " && !one->on() && !screen.find("cutoff").held);       // It was for the amount, and doesn't switch it
    // The same by the dial's own press
    screen.stage->focus(one.get());
    screen.stage->press_down(), screen.stage->turn(-1), screen.stage->press_up();
    CHECK(said() == "held 50% free " && !one->on());
    screen.stage->press_down(), sim::run(20000), screen.stage->press_up();
    CHECK(said() == "held free on ");
    screen.stage->press();                              // Who hears only one end of a press switches it
    CHECK(said() == "held free off ");
    // A finger that slides off it for the page switches nothing, and neither does one that goes when it can't be used any more
    screen.stage->press_down(), one->set_enabled(false), screen.stage->press_up();
    CHECK(said() == "held free " && !one->on() && !one->is_held());
    one->set_enabled(true);
    // A dial of its own, and somebody else who keeps it
    one->nudge(-100), one->set_held(true);
    CHECK(said() == "0% " && one->is_held() && one->reads() == "Cutoff: off, held");
    CHECK(screen.registry().operate("cutoff-amount", {.op = Op::Nudge, .delta = -1}) == Result::NoEffect && screen.registry().operate("cutoff-amount", {.op = Op::Set, .value = 9}) == Result::Done && one->amount() == 1);
    CHECK(screen.registry().operate("cutoff", {}) == Result::Unsupported && screen.registry().operate("cutoff", {.op = Op::Flip}) == Result::BadArguments && screen.registry().operate("cutoff", {.op = Op::Flip, .on = false}) == Result::Done);
    // On, off with an amount and off without look different, in each skin
    for (int i = 0; i < Skins::COUNT; i++) {
        Screen other(Skins::at(i));
        std::vector<std::vector<uint32_t>> looks;
        for (const auto &[on, amount] : std::vector<std::pair<bool, float>>{{true, 0.5f}, {false, 0.5f}, {false, 0}, {true, 0}, {true, 1}, {true, -0.5f}, {false, -0.5f}}) {
            lv_obj_clean(other.root);
            const auto each = cell(other.root, {.on = on, .amount = amount, .two_sided = true});
            lv_obj_set_pos(each->obj(), 100, 100);
            sim::run(100);
            std::vector<uint32_t> look;
            for (int y = 100; y < 184; y += 1) {
                for (int x = 100; x < 184; x += 3) {
                    look.push_back(pixel(x, y));
                }
            }
            CHECK(std::find(looks.begin(), looks.end(), look) == looks.end());
            looks.push_back(std::move(look));
        }
    }
}

static void grids_of_pads()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::string heard;
    const auto one = cell_grid(in, {.label = "Matrix", .rows = {{"", "LFO"}, {"", "Env"}}, .columns = {{"", "Pitch"}, {"", "Cut"}, {"", "Pan"}}, .cells = {{"env", "cut", false, -0.3f}, {"nobody", "cut", true}}, .two_sided = true,
                                    .on_change = [&](const std::string &row, const std::string &column, bool on) { heard += row + "/" + column + (on ? " on " : " off "); }, .on_amount = [&](const std::string &row, const std::string &column, float amount) { heard += row + "/" + column + " " + number_text(amount * 100, 1, "% "); }});
    const auto said = [&] { return std::exchange(heard, {}); };
    CHECK(one->stops() == 6 && one->cells().size() == 1 && one->reads() == "Matrix: Env, Cut: off, -30% kept" && screen.registry().list().size() == 12);
    CHECK(screen.find("matrix-env-cut").label == "Env, Cut" && screen.find("matrix-env-cut-amount").value == -0.3f && screen.find("matrix-env-cut-amount").label == "Env, Cut, amount" && screen.find("matrix-env-cut-amount").min == -1);
    tap(*one, 4);
    CHECK(said() == "env/cut on " && screen.find("matrix-env-cut").on);
    screen.stage->press_down(), screen.stage->turn(2), screen.stage->press_up();
    CHECK(said() == "env/cut -25% env/cut -20% " || one->cells()[0].amount == -0.2f);
    said();
    screen.stage->turn(-1), screen.stage->press();
    CHECK(said() == "env/pitch on " && screen.stage->focused_stop() == 3);
    // Other rows: each cell stays what it is, and the dial on its own
    const std::string key = screen.registry().key();
    one->set_names({{"", "Wheel"}, {"", "Env"}}, {{"", "Pan"}, {"", "Pitch"}, {"", "Cut"}});
    CHECK(screen.stage->focused_stop() == 4 && screen.registry().key() == key && screen.find("matrix-env-pitch").on && screen.find("matrix-env-cut-amount").value == -0.2f && one->cells().size() == 2);
    one->set_names({{"", "Wheel"}}, {{"", "Pan"}, {"", "Pitch"}});
    CHECK(screen.stage->focused_stop() == 1 && screen.registry().key() != key && one->cells().empty() && one->reads() == "Matrix: all off");
    // One that is held and goes isn't held any more
    screen.stage->press_down(), one->set_names({}, {}), screen.stage->turn(1), screen.stage->press_up();
    CHECK(said().empty() && one->stops() == 0 && one->held_by_hand() == -1);
    // Ids that would be the same
    const auto odd = cell_grid(in, {.id = "odd", .rows = {{"a"}, {"a-b"}}, .columns = {{"b-c"}, {"c"}, {"c-amount"}}});
    std::vector<std::string> ids;
    for (const Affordance &each : screen.registry().list()) {
        CHECK(std::find(ids.begin(), ids.end(), each.id) == ids.end());
        ids.push_back(each.id);
    }
    CHECK(ids.size() == 12 && odd->stops() == 6 && button(in, {.id = "odd-a-c"})->id() == "odd-a-c-2");
}

static void one_that_isnt_ours()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::string heard;
    const auto one = pattern(in, {.label = "Kick", .count = 4, .on = {1}, .on_change = [&](int step, bool on) { heard += std::to_string(step) + (on ? "+" : "-"); }});
    button(in, {.label = "Next"});
    // The dial goes through it and beyond, a press and a finger use it, and others have it
    screen.stage->turn(1), screen.stage->turn(1), screen.stage->press();
    CHECK(heard == "2+" && screen.stage->focused() == one.get() && screen.stage->focused_stop() == 1);
    tap(*one, 3);
    CHECK(heard == "2+4+" && screen.find("kick-4").on && screen.find("kick-4").label == "Kick 4");
    CHECK(screen.registry().operate("kick-1", {.op = Op::Flip, .on = false}) == Result::Done && screen.registry().operate("kick-1", {.op = Op::Flip}) == Result::BadArguments && screen.registry().operate("kick-1", {}) == Result::Unsupported && heard == "2+4+1-");
    const std::string document = to_json(screen.registry(), {.app = "x"});
    CHECK(document.find("\"id\":\"kick-2\",\"kind\":\"toggle\"") != std::string::npos);
    one->set_enabled(false, "Playing");
    CHECK(!screen.find("kick-2").enabled && screen.registry().operate("kick-2", {.op = Op::Flip, .on = false}) == Result::NoEffect);
    screen.stage->turn(1);
    CHECK(screen.stage->focused()->id() == "next");
    CHECK(pattern(in, {.label = "Kick"})->id() == "kick-2" && pattern(in, {.label = "Off", .hidden = true})->id() == "off");
    everywhere([](lv_obj_t *in) { pattern(in, {.label = "Kick", .on = {1, 5}}), pattern(in, {.label = "Snare", .count = 16, .disabled = true}); });
}

static void panels_everywhere()
{
    everywhere([](lv_obj_t *in) {
        slider(in, {.label = "Pan", .min = -50, .max = 50, .marks = {{-50, "Left"}, {-49, "Just beside it"}, {0, "Middle"}, {50, "Right"}}});
        slider(in, {.label = "Cutoff", .value = 5, .min = 1, .max = 1e6f, .marks = {{1000}}, .scale = ScaleKind::Log, .default_value = 5, .says = [](float) { return std::string("A very long way to say what it is in words"); }});
        number(in, {.label = "Tune", .value = 0, .min = -12, .max = 12, .marks = {{0, "Exactly in tune"}}, .says = {{0, "None"}}});
        fader(in, {.label = "Volume", .value = -12, .min = -60, .max = 6, .unit = "dB", .length = 30, .ruler = true, .marks = {{0, "0 dB"}, {1, "Beside it"}}, .scale = {{0, -60}, {0.5, -10}, {1, 6}}});
        fader(in, {.shows_value = false, .width = FILL});
        fader(in, {.min = 5, .max = 5, .length = 3});
        dial(in, {.label = "Shape", .max = 4, .size = 60, .marks = {{0, "Sine"}, {4, "Noise"}}, .says = {{0, "Sine"}}});
        dial(in, {.label = "Endless", .value = 40, .size = 60, .endless = true, .marks = {{50, "Half"}}});
        dial(in, {.label = "Tiny", .icon = &icons::flame, .size = 20, .endless = true, .fill = FillFrom::None});
    });
    everywhere([](lv_obj_t *in) {
        cell(in, {.label = "Kick", .on = true, .amount = 1});
        cell(in, {.label = "Something that is much too long", .amount = 5, .step = 0, .color = 0, .held = true, .size = 14});
        cell_grid(in, {.label = "Matrix", .rows = {{"", "Low frequency oscillator"}, {"", "", &icons::flame}}, .columns = {{"", "Pitch"}, {"", "Something long"}, {"", ""}}, .cells = {{"low-frequency-oscillator", "pitch", true, 0.4f, {}, true}}});
        cell_grid(in, {.rows = {{"a"}}, .columns = std::vector<Choice>(40)});
        cell_grid(in, {.label = "Nothing"});
    });
}
