#pragma once

// The cases of the catalogue's eighteenth round: included by stage_cases.cpp

static void where_the_dial_stays(Json &all)
{
    {
        Case c(all, "nobody_is_taken_to_none", {291, 310}, "The dial comes to the place for none, and to the eye of a secret, only by somebody who goes there. With fewer letters it is on the last part that there is, and with more it stays on its letter. Who is on the place for none stays on it, wherever that is by then, so the press that they came for does what they saw");
        c.r.page({}, [&] {
            c.r.add(TextFieldOptions{.label = "Name", .value = "Ada", .allow_empty = true, .on_change = c.hear("name", "on_change"), .on_done = c.hear("name", "on_done")});
            c.r.add(SecretFieldOptions{.label = "Password", .value = "horse", .on_change = c.hear("password", "on_change")}), next_button(c);
        });
        c.own_values();
        c.start();
        const auto say = [&](const char *id, const char *text) { c.set(id, "value", Json::quoted(text), [&, id, text] { c.r.get<Field>(id).hold_value(text); }); };
        c.turn(1), c.turn(3), say("name", "Al"), say("name", "A"), say("name", "Alexandra"), c.turn(9), say("name", "Alexandria"), say("name", "Al"), c.press();
        c.turn(1), c.turn(5), say("password", "mule"), say("password", "ox"), c.turn(1), say("password", "horse"), c.press();
    }
    {
        Case c(all, "none_goes_and_comes_back", {281, 291, 310}, "The place for none goes when the app says that there is none, and when it says that there has to be something. The dial is on the last part then, and nothing is held. When it is there again nobody is on it");
        c.r.page({}, [&] { c.r.add(Ipv4Options{.label = "Gateway", .value = "10.0.0.1", .allow_empty = true, .on_change = c.hear("gateway", "on_change")}), next_button(c); });
        c.own_values();
        c.start();
        const auto say = [&](const char *json, const std::function<void()> &how) { c.set("gateway", "value", json, how); };
        const auto allow = [&](bool on) { c.set("gateway", "allow_empty", on ? "true" : "false", [&, on] { c.r.get<Field>("gateway").set_allow_empty(on); }); };
        c.turn(1), c.turn(4), say("\"\"", [&] { c.r.get<Field>("gateway").hold_value(""); }), say("\"10.0.0.2\"", [&] { c.r.get<Field>("gateway").hold_value("10.0.0.2"); }), c.turn(1), allow(false), allow(true), c.turn(1);
        say("null", [&] { c.r.get<Field>("gateway").set_unknown(); }), say("\"10.0.0.3\"", [&] { c.r.get<Field>("gateway").hold_value("10.0.0.3"); }), c.press();
    }
}

static void what_the_ports_asked(Json &all)
{
    {
        Case c(all, "tags_and_a_gradient_are_known", {294, 312}, "No option says of tags or of a gradient that nobody knows them, so no method does it either: set_unknown() changes nothing. clear() takes all tags away, and leaves a gradient, which always has two colours");
        c.r.page({}, [&] { c.r.add(TagFieldOptions{.label = "Genres", .tags = {"Jazz", "Dub"}, .on_change = c.hear("genres", "on_change")}), c.r.add(GradientFieldOptions{.label = "Sky", .value = "#f00 0%, #00f 100%", .on_change = c.hear("sky", "on_change"), .required = true}); });
        c.own_values();
        c.start();
        for (const char *id : {"genres", "sky"}) {
            c.call(id, "set_unknown", "", [&, id] { c.r.get<Field>(id).set_unknown(); }), c.call(id, "clear", "", [&, id] { c.r.get<Field>(id).clear(); });
        }
        c.operate("genres-add", {.option = "Ska"});
    }
    {
        Case c(all, "a_part_said_into_an_empty_date", {133, 293, 314}, "Who says a part says what it is to be, also where there is no date yet: the 7th is the 7th. The other parts are those of today. A nudge is one more than today's. The 31st in a month without one is its last day, and comes back in a longer one");
        c.r.page({}, [&] {
            c.r.add(DateFieldOptions{.label = "Booked", .value = "", .today = "2027-01-05", .allow_empty = true, .on_change = c.hear("booked", "on_change"), .on_done = c.hear("booked", "on_done")});
            c.r.add(DateFieldOptions{.label = "Paid", .value = std::nullopt, .today = "2027-02-05", .on_change = c.hear("paid", "on_change")}), c.r.add(DateRangeOptions{.label = "Away", .value = "", .today = "2027-01-05", .allow_empty = true, .on_change = c.hear("away", "on_change")});
        });
        c.own_values();
        c.start();
        const auto none = [&](const char *id) { c.set(id, "value", "\"\"", [&, id] { c.r.get<Field>(id).hold_value(""); }); };
        c.operate("booked-day", {.op = Op::Set, .value = 7}), none("booked"), c.operate("booked-month", {.op = Op::Set, .value = 3}), none("booked"), c.operate("booked-year", {.op = Op::Set, .value = 2030}), none("booked"), c.operate("booked-day", {.op = Op::Nudge, .delta = 1});
        c.operate("paid-day", {.op = Op::Set, .value = 31}), c.operate("paid-month", {.op = Op::Set, .value = 3}), c.operate("away-until-day", {.op = Op::Set, .value = 9});
    }
    {
        Case c(all, "a_code_that_can_be_none", {290, 316}, "`valid` says whether what is there will do: a whole code, and none where there may be none. Half a code won't. Where there has to be one, none won't do either");
        c.r.page({}, [&] {
            c.r.add(CodeFieldOptions{.label = "Pairing", .value = "47", .allow_empty = true, .digits = 2, .on_change = c.hear("pairing", "on_change"), .on_done = c.hear("pairing", "on_done")});
            c.r.add(CodeFieldOptions{.label = "Gate", .value = "4", .allow_empty = false, .digits = 1, .on_change = c.hear("gate", "on_change"), .on_done = c.hear("gate", "on_done")}), next_button(c);
        });
        c.own_values();
        c.start();
        const auto erase = [&](const char *id) { c.key(id, "backspace", "1", [&, id] { c.r.get<Field>(id).erase(); }); };
        c.turn(1), c.turn(1), c.press(), erase("pairing"), erase("pairing"), erase("pairing"), type(c, "pairing", {"5", "6"}), c.operate("pairing", {.op = Op::Set, .none = true}), c.press(), erase("gate"), type(c, "gate", {"7"});
    }
}

static void pickers(Json &all)
{
    {
        Case c(all, "a_well_without_a_color", {290, 291, 319, 320}, "A well that may be empty has a place for none at its end, as long as there is a colour. A press there says so at once, and the dial is on the well. Its picker begins with black where there is none, and tells nothing before somebody sets something in it");
        c.r.page({}, [&] { c.r.add(ColorWellOptions{.label = "Lamp", .value = "#ff0000", .allow_empty = true, .on_change = c.hear("lamp", "on_change"), .on_done = c.hear("lamp", "on_done")}), c.r.add(ColorWellOptions{.label = "Wall", .value = "#00ff00", .on_change = c.hear("wall", "on_change")}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.turn(1), c.press(), c.turn(1), c.turn(-1), c.press(), c.back(), c.back(), c.press(), c.turn(5), c.back(), c.back();
        c.finger("lamp", 1, true), c.finger("lamp", 1, false), c.operate("lamp", {.op = Op::Set, .option = "#336699"}), c.operate("lamp", {.op = Op::Set, .none = true}), c.operate("lamp", {.op = Op::Set, .none = true}), c.operate("wall", {.op = Op::Set, .none = true});
    }
    {
        Case c(all, "a_day_on_wheels_that_can_be_none", {291, 319, 320}, "Below the wheels is a place that says that there is none, as long as there is a date. The wheels show two hyphens then, and nothing of theirs is chosen. A hand begins with today: one step of the day is tomorrow. What others choose on one of them is that, with the rest of today");
        c.r.page({}, [&] { c.r.add(DatePickerOptions{.label = "Day", .value = "2027-03-31", .allow_empty = true, .first = "2027-01-01", .last = "2028-12-31", .today = "2027-01-05", .on_change = c.hear("day", "on_change"), .on_done = c.hear("day", "on_done")}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.turn(3), c.press(), c.press(), c.turn(1), c.press(), c.turn(4), c.operate("day", {.op = Op::Set, .none = true}), c.operate("day-month", {.op = Op::Choose, .option = "1"}), c.operate("day", {.op = Op::Set, .none = true}), c.operate("day-day", {.op = Op::Move, .delta = 2});
        c.set("day", "value", "\"\"", [&] { c.r.get<DatePicker>("day").clear(); }), c.set("day", "value", "\"2027-02-28\"", [&] { c.r.get<DatePicker>("day").set_value("2027-02-28"); });
    }
    {
        Case c(all, "a_month_without_a_day", {291, 319, 320}, "The same for a calendar, whose place for none is in the last row, where no day ever is. While there is none it shows the month of today, and no day in it is chosen. Others say none with the empty text, as to a field, though it is a list to them");
        c.r.page({}, [&] { c.r.add(CalendarOptions{.label = "Day", .date = {2027, 3, 31}, .allow_empty = true, .today = "2027-02-05", .on_change = c.hear("day", "on_change"), .on_done = c.hear("day", "on_done")}), next_button(c); });
        c.own_values(), c.says_chosen();
        c.start();
        c.turn(1), c.turn(1), c.press(), c.press(), c.turn(1), c.press(), c.operate("day", {.op = Op::Set, .none = true}), c.operate("day", {.op = Op::Select, .option = "2027-02-05"}), c.operate("day", {.op = Op::Set, .none = true}), c.operate("day", {.op = Op::Move, .delta = -1}), c.operate("day", {.op = Op::Set, .option = "2027-02-09"});
    }
    {
        Case c(all, "pickers_that_nobody_knows", {133, 294, 319, 320}, "A null is no none, in a picker either. A step does nothing, as nobody knows what one more would be, and nobody is told that anybody is done. Who says which one it is sets it: others, a colour set in the picker of a well, a day of a calendar");
        c.r.page({}, [&] {
            c.r.add(ColorWellOptions{.label = "Lamp", .value = std::nullopt, .on_change = c.hear("lamp", "on_change"), .on_done = c.hear("lamp", "on_done")});
            c.r.add(DatePickerOptions{.label = "Day", .value = std::nullopt, .first = "2027-01-01", .last = "2028-12-31", .today = "2027-01-05", .on_change = c.hear("day", "on_change"), .on_done = c.hear("day", "on_done")});
            c.r.add(CalendarOptions{.label = "Trip", .date = std::nullopt, .today = "2027-02-05", .on_change = c.hear("trip", "on_change"), .on_done = c.hear("trip", "on_done")}), next_button(c);
        });
        c.own_values(), c.says_chosen();
        c.start();
        c.turn(1), c.turn(1), c.press(), c.turn(1), c.press(), c.turn(3), c.press(), c.turn(1), c.press(), c.turn(1), c.operate("lamp", {.op = Op::Set, .none = true}), c.operate("day-day", {.op = Op::Move, .delta = 1}), c.operate("trip", {.op = Op::Move, .delta = 1});
        c.turn(-5), c.press(), c.turn(5), c.back(), c.back(), c.operate("day-day", {.op = Op::Choose, .option = "5"}), c.operate("trip", {.op = Op::Focus, .index = 4});
        c.set("lamp", "value", "null", [&] { c.r.get<ColorWell>("lamp").set_unknown(); }), c.set("day", "value", "null", [&] { c.r.get<DatePicker>("day").set_unknown(); }), c.set("trip", "date", "null", [&] { c.r.get<Calendar>("trip").set_unknown(); });
    }
    {
        Case c(all, "a_calendar_with_a_first_and_a_last_day", {55, 322}, "A hand goes from the first to the last day that will do and stays there, however far it is turned and by the month as well. Others get only the days that will do, and any other is none of these. What the app says beyond an end changes nothing");
        c.r.page({}, [&] { c.r.add(CalendarOptions{.label = "Day", .date = {2027, 1, 29}, .first = "2027-01-28", .last = "2027-03-02", .on_change = c.hear("day", "on_change")}), next_button(c); });
        c.own_values(), c.says_chosen();
        c.start();
        c.turn(1), c.press(), c.turn(-3), c.turn(-1), c.turn(40), c.turn(1), c.press(), c.operate("day", {.op = Op::Move, .delta = -100}), c.operate("day", {.op = Op::Select, .option = "2027-01-27"}), c.operate("day", {.op = Op::Focus, .index = 2}), c.operate("day", {.op = Op::Focus, .index = 4});
        c.set("day", "date", "\"2027-02-11\"", [&] { c.r.get<Calendar>("day").set({2027, 2, 11}); }), c.call("day", "set", "\"2027-05-05\"", [&] { c.r.get<Calendar>("day").set({2027, 5, 5}); });
    }
}

static void steps_and_done(Json &all)
{
    {
        Case c(all, "a_length_of_time_in_steps", {265, 323}, "Every five minutes: there is no part for seconds, and the minutes go from 55 to 0. A length between two steps is shown and won't do, as somebody may be on the way, and from there a turn goes to the next step. Others get the step with the range, and are refused between two");
        c.r.page({}, [&] { c.r.add(DurationFieldOptions{.label = "Nap", .value = 3300, .step = 300, .on_change = c.hear("nap", "on_change"), .on_done = c.hear("nap", "on_done")}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.turn(1), c.press(), c.turn(1), c.turn(-1), type(c, "nap", {"0", "7"}), c.enter(), c.turn(1), type(c, "nap", {"0", "8"}), c.turn(-1), c.press(), c.turn(1);
        c.operate("nap-minutes", {.op = Op::Set, .value = 20}), c.operate("nap-minutes", {.op = Op::Set, .value = 21}), c.operate("nap-minutes", {.op = Op::Nudge, .delta = 2}), c.operate("nap", {.op = Op::Set, .option = "0:21"}), c.operate("nap", {.op = Op::Set, .option = "2:35"});
        c.set("nap", "value", "420", [&] { c.r.get<Field>("nap").hold_value("420"); });
    }
    {
        Case c(all, "done_with_all_that_have_a_type", {274, 275, 328}, "The same for a prefix, a mask, bytes, a range of dates, a note and a scale: once the focus goes elsewhere and something is another, by Enter, and by who gives all of it at once");
        c.r.page({}, [&] {
            c.r.add(PrefixOptions{.label = "Prefix", .on_change = c.hear("prefix", "on_change"), .on_done = c.hear("prefix", "on_done")}), c.r.add(MaskOptions{.label = "Mask", .on_change = c.hear("mask", "on_change"), .on_done = c.hear("mask", "on_done")});
            c.r.add(HexFieldOptions{.label = "Key", .bytes = 2, .value = "c0de", .on_change = c.hear("key", "on_change"), .on_done = c.hear("key", "on_done")}), c.r.add(DateRangeOptions{.label = "Away", .value = "2026-12-24/2026-12-31", .on_change = c.hear("away", "on_change"), .on_done = c.hear("away", "on_done")});
            c.r.add(NoteFieldOptions{.label = "Root", .on_change = c.hear("root", "on_change"), .on_done = c.hear("root", "on_done")}), c.r.add(ScaleChooserOptions{.label = "Scale", .on_change = c.hear("scale", "on_change"), .on_done = c.hear("scale", "on_done")}), next_button(c);
        });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.press(), c.turn(1), c.press(), c.turn(1), c.enter(), c.turn(2), c.press(), c.turn(1), c.press(), c.press(), c.turn(7), c.press(), c.turn(1), c.enter(), c.turn(1), c.press(), c.turn(1), c.press(), c.turn(1), c.press(), c.turn(1), c.press(), c.turn(2);
        c.operate("prefix", {.op = Op::Set, .value = 16}), c.operate("mask", {.op = Op::Set, .option = "255.0.0.0"}), c.operate("key", {.op = Op::Set, .option = "beef"}), c.operate("away", {.op = Op::Set, .option = "2027-01-01/2027-01-02"}), c.operate("root", {.op = Op::Set, .option = "C#3"}), c.operate("scale", {.op = Op::Set, .option = "D minor"}), c.operate("scale", {.op = Op::Set, .option = "D minor"});
    }
    {
        Case c(all, "half_a_value_isnt_done_with", {228, 274, 328}, "What is typed is seen before it is a value: a mask, and a year of two digits. Enter gives nobody the value from before in its place. It says that something is missing, and the part stays held. Who goes elsewhere has changed nothing");
        c.r.page({}, [&] { c.r.add(MaskOptions{.label = "Mask", .on_change = c.hear("mask", "on_change"), .on_done = c.hear("mask", "on_done")}), c.r.add(DateFieldOptions{.label = "Day", .value = "2026-12-28", .on_change = c.hear("day", "on_change"), .on_done = c.hear("day", "on_done")}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), type(c, "mask", {"2", "5", "5", "."}), c.enter(), type(c, "mask", {"0", ".", "0", ".", "0"}), c.enter(), c.turn(3), c.press(), type(c, "day", {"2", "0"}), c.enter(), type(c, "day", {"2", "7"}), c.enter(), c.press(), type(c, "day", {"1", "9"}), c.tab();
    }
}

static void eighteenth_round(Json &all) { where_the_dial_stays(all), what_the_ports_asked(all), pickers(all), steps_and_done(all); }
