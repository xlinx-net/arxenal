#pragma once

// Pickers that can have none, lengths of time in steps, and where the dial stays: included by test_arx.cpp, after test_seventeenth.hpp. What the catalogue has as a case isn't here again

// A value, none, and what nobody knows look different from each other in every skin, and nothing moves from one to the next
static void pickers_that_can_have_none()
{
    struct Picker {
        std::function<Component *(lv_obj_t *)> make;
        std::function<void(Component &)> value, none, lost;
    };
    const std::vector<Picker> all = {
        {[](lv_obj_t *in) { return color_well(in, {.label = "Lamp", .value = "#3d9bff", .allow_empty = true}).get(); }, [](Component &one) { static_cast<ColorWell &>(one).set_value("#3d9bff"); }, [](Component &one) { static_cast<ColorWell &>(one).clear(); }, [](Component &one) { static_cast<ColorWell &>(one).set_unknown(); }},
        {[](lv_obj_t *in) { return date_picker(in, {.label = "Day", .value = "2027-03-31", .allow_empty = true}).get(); }, [](Component &one) { static_cast<DatePicker &>(one).set_value("2027-03-31"); }, [](Component &one) { static_cast<DatePicker &>(one).clear(); }, [](Component &one) { static_cast<DatePicker &>(one).set_unknown(); }},
        {[](lv_obj_t *in) { return calendar(in, {.label = "Day", .date = {2027, 3, 31}, .allow_empty = true, .today = "2027-03-05"}).get(); }, [](Component &one) { static_cast<Calendar &>(one).set({2027, 3, 31}); }, [](Component &one) { static_cast<Calendar &>(one).clear(); }, [](Component &one) { static_cast<Calendar &>(one).set_unknown(); }},
    };
    for (int skin = 0; skin < Skins::COUNT; skin++) {
        for (const Picker &how : all) {
            Screen screen;
            screen.stage->set_skin(Skins::at(skin));
            Component *one = how.make(screen.column());
            const auto look = [&] { return sim::run(500), sim::pixels; };
            const Extent size = one->size();
            const auto full = look();
            how.none(*one);
            const auto none = look();
            CHECK(one->size().w == size.w && one->size().h == size.h);
            how.lost(*one);
            const auto lost = look();
            CHECK(one->size().w == size.w && one->size().h == size.h);
            CHECK(full != none && none != lost && full != lost);
            how.value(*one);
            CHECK(look() == full);
        }
    }
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto well = color_well(in, {.label = "Lamp"});
    CHECK(!well->set_value("") && well->value() == "#000000" && well->why_not("").id == "required" && well->stops() == 1);
    well->set_unknown();
    CHECK(!well->known() && !well->is_empty() && well->value().empty() && well->rgba() == 0);
    well->set_allow_empty(true);
    CHECK(!well->known() && !well->why_not("") && well->stops() == 2);
    // A place for none is as large as the smallest control
    CHECK(well->stop_box(1).w >= screen.stage->theme().control(Size::Small) && well->stop_box(1).right() <= well->size().w);
    // Without being allowed it is what it begins with, as one that is made so
    const auto day = date_picker(in, {.label = "Day", .allow_empty = true, .today = "2027-01-05"});
    CHECK(day->is_empty() && day->none_place() == nullptr);
    day->set_allow_empty(false);
    CHECK(day->value() == "2027-01-05" && !day->set_value("") && day->none_place() == nullptr);
    const auto month = calendar(in, {.label = "Trip", .date = FieldDate::none(), .today = "2027-02-05"});
    CHECK(month->value() == "2027-02-05" && !month->set(FieldDate::none()) && month->known());
    // Disabled, nobody takes it away
    month->set_allow_empty(true), month->set_enabled(false);
    CHECK(month->none_place() && !month->none_place()->enabled());
    // What the app puts back while it is told is what is there, and nobody is done with it
    int done = 0;
    Ref<ColorWell> no;
    no = color_well(in, {.label = "Wall", .value = "#ff0000", .allow_empty = true, .on_change = [&](const std::string &, uint32_t) { no->set_value("#ff0000"); }, .on_done = [&](const std::string &, uint32_t) { done++; }});
    screen.stage->turn_to(no.get(), 1), screen.stage->press();
    CHECK(no->value() == "#ff0000" && done == 0 && no->stops() == 2 && screen.stage->focused_stop() == 0);
}

// The days beyond an end are seen, and a finger does nothing there. Where nobody knows the day a finger on one says it
static void a_day_by_a_finger()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::vector<std::string> told;
    const auto one = calendar(in, {.label = "Day", .date = {2027, 3, 4}, .allow_empty = true, .first = "2027-03-03", .last = "2027-04-20", .on_change = [&](const FieldDate &day) { told.push_back(day.is_day() ? dates::text(day) : "none"); }});
    const auto on_day = [&](int day) {
        lv_obj_update_layout(screen.root);
        lv_area_t area;
        lv_obj_get_coords(one->obj(), &area);
        const Theme &t = screen.stage->theme();
        const int wide = one->size().w / 7, at = around(weekday_of({one->date().year, one->date().month, 1}) - 1, 7) + day - 1;
        sim::tap(area.x1 + at % 7 * wide + wide / 2, area.y1 + sizes::MONTH_HEAD.of(t) + sizes::WEEKDAYS.of(t) + at / 7 * sizes::DAY_HEIGHT.of(t) + sizes::DAY_HEIGHT.of(t) / 2);
    };
    const auto arrow = [&](bool on) {
        lv_obj_update_layout(screen.root);
        lv_area_t area;
        lv_obj_get_coords(one->obj(), &area);
        sim::tap(on ? area.x2 - 20 : area.x1 + 20, area.y1 + 15);
    };
    on_day(2);
    CHECK(told.empty() && one->value() == "2027-03-04");
    on_day(9), arrow(true), arrow(true), arrow(false);
    CHECK((told == std::vector<std::string>{"2027-03-09", "2027-04-09", "2027-04-20", "2027-03-20"}));      // By a month as far as there is one
    told.clear(), one->set_unknown();
    CHECK(one->date().month == 4 || one->date().month == 3);
    arrow(true);
    CHECK(told.empty() && !one->known());
    on_day(12);
    CHECK(one->known() && one->date().day == 12 && told.size() == 1);
    // And on the place for none
    lv_obj_update_layout(screen.root);
    lv_area_t area;
    lv_obj_get_coords(one->none_place()->obj(), &area);
    sim::tap((area.x1 + area.x2) / 2, (area.y1 + area.y2) / 2);
    CHECK(told.size() == 2 && told[1] == "none" && one->is_empty() && screen.stage->focused() == one.get());
}

// They go by the options, and never by the value
static void years_of_its_own()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto years = [&](DatePickerOptions options) {
        options.label = "Day";
        const auto one = date_picker(in, std::move(options));
        const Affordance year = screen.find((one->id() + "-year").c_str());
        const std::pair<std::string, int> all = {year.items.front().id, year.total};
        one->remove(), sim::run(30);
        return all;
    };
    CHECK(years({}) == std::pair(std::string("1900"), 200) && years({.value = "2090-01-01"}) == years({}) && years({.value = "1850-01-01"}) == years({}));
    CHECK(years({.first = "2150-06-01"}) == std::pair(std::string("2150"), 200) && years({.last = "1850-06-01"}) == std::pair(std::string("1651"), 200) && years({.first = "1800-01-01"}).second == 300);
    CHECK(years({.last = "0100-01-01"}) == std::pair(std::string("1"), 100) && years({.first = "9990-01-01"}).second == 10);
    CHECK(date_picker(in, {.value = "1850-01-01"})->value() == "1900-01-01" && !date_picker(in, {})->set_value("2100-01-01"));
}

static void steps_of_a_length_of_time()
{
    for (int step = -5; step <= 4000; step++) {
        const bool of_a_unit = step > 0 && (step < 60 ? 60 % step == 0 && step <= 30 : step % 60 == 0 && step < 3600 && 60 % (step / 60) == 0);
        CHECK(lengths::is_step(step) == of_a_unit);
    }
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto minutes = duration_field(in, {.label = "Nap", .value = 5400, .step = 900}), odd = duration_field(in, {.label = "Odd", .step = 7}), whole = duration_field(in, {.label = "Whole", .seconds = false, .step = 15});
    CHECK(minutes->parts() == 2 && odd->parts() == 3 && whole->parts() == 2 && !odd->why_not("0:00:08") && !whole->why_not("0:01"));
    CHECK(minutes->why_not("0:20").id == "between_steps" && !minutes->set_value(1200) && minutes->value() == 5400);
    const Affordance last = screen.find("nap-minutes");
    CHECK(last.step == 15 && last.max == 45 && last.value == 30);
    // One that lies beyond the last step is a value of its range all the same
    minutes->hold_value("3540");
    CHECK(screen.find("nap-minutes").max == 59 && screen.find("nap-minutes").value == 59 && minutes->aside_words() == "Between two steps");
    CHECK(screen.registry().operate("nap-minutes", {.op = Op::Nudge, .delta = 1}) == Result::Done && minutes->value() == 0);
}

// Whatever the app says while somebody is at a field, nobody is taken to its eye or to its place for none
static void where_the_dial_stays()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto name = text_field(in, {.label = "Name", .allow_empty = true}), code = text_field(in, {.label = "Code"});
    const auto password = secret_field(in, {.label = "Password", .allow_empty = true});
    const std::vector<std::string> all = {"", "a", "ab", "abc", "abcdef"};
    const auto letters_in = [](LetterField &one, bool eye) { return one.parts() - (eye ? 1 : 0); };
    for (LetterField *one : {static_cast<LetterField *>(name.get()), static_cast<LetterField *>(code.get()), static_cast<LetterField *>(password.get())}) {
        const bool eye = one == password.get();
        for (const std::string &before : all) {
            for (const std::string &after : all) {
                one->hold_value(before);
                const int own = letters_in(*one, eye), places = one->stops();
                for (int stop = 0; stop < places; stop++) {
                    one->hold_value(before), screen.stage->focus(one, stop), one->hold_value(after);
                    const int now = screen.stage->focused_stop(), letters = letters_in(*one, eye);
                    CHECK(now < one->stops());
                    CHECK(stop < own ? now == LV_MIN(stop, letters - 1) : eye && stop == own ? now == letters : now == (after.empty() ? letters - 1 : letters + (eye ? 1 : 0)));
                }
            }
        }
    }
    // Also under what is open over it
    name->hold_value("abcdef"), screen.stage->focus(name.get(), 5);
    const auto over = sheet(*screen.stage, {});
    name->hold_value("a"), over->close(), sim::run(500);
    CHECK(screen.stage->focused() == name.get() && screen.stage->focused_stop() == 1);
}

// The key for done of the keyboard on the screen is Enter for bytes, too
static void done_with_bytes_on_the_keyboard()
{
    Screen screen;
    std::vector<std::string> heard;
    const auto one = hex_field(screen.column(), {.label = "Key", .bytes = 1, .value = "c0", .on_change = [&](const std::string &text) { heard.push_back("changed " + text); }, .on_done = [&](const std::string &text) { heard.push_back("done " + text); }});
    tap(*one, 0);
    screen.registry().operate("key-keyboard", {.op = Op::Select, .option = "d"}), screen.registry().operate("key-keyboard", {.op = Op::Select, .option = "done"});
    CHECK((heard == std::vector<std::string>{"changed d0", "done d0"}) && one->value() == "d0");
}

static void eighteenth_small_and_tiny() { small_and_tiny(" wells_without_a_color date_picker_none date_picker_may_be_none calendar_first_and_last calendar_not_known "); }
