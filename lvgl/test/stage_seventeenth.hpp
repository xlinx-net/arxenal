#pragma once

// The cases of the catalogue's seventeenth round: included by stage_cases.cpp

static void none_and_not_known(Json &all)
{
    {
        Case c(all, "none_by_the_dial", {290, 291, 292}, "A field that may be empty has a place after its last part, as long as there is something in it. A press there says that there is none, at once: it holds nothing, the person is done with it, and the dial is on the first part. From none a turn begins as it always did, and the place is there again. One that may not be empty has no such place");
        c.r.page({}, [&] {
            c.r.add(DateFieldOptions{.label = "Booked", .value = "2026-12-28", .today = "2027-01-05", .allow_empty = true, .on_change = c.hear("booked", "on_change"), .on_done = c.hear("booked", "on_done")});
            c.r.add(PortOptions{.label = "Port", .value = 8080, .allow_empty = true, .on_change = c.hear("port", "on_change"), .on_done = c.hear("port", "on_done")});
            c.r.add(TextFieldOptions{.label = "Name", .value = "Ada", .allow_empty = true, .on_change = c.hear("name", "on_change"), .on_done = c.hear("name", "on_done")});
            c.r.add(PortOptions{.label = "Other", .value = 22, .on_change = c.hear("other", "on_change")}), next_button(c);
        });
        c.own_values();
        c.start();
        c.turn(1), c.turn(3), c.press(), c.turn(1), c.press(), c.turn(1), c.press();
        c.turn(7), c.press(), c.turn(5), c.turn(4), c.press(), c.turn(1), c.turn(5), c.turn(1);
    }
    {
        Case c(all, "none_by_a_finger", {291}, "A tap on that place does the same as the press, also in a field whose tap opens a keyboard elsewhere");
        c.r.page({}, [&] {
            c.r.add(DateFieldOptions{.label = "Booked", .value = "2026-12-28", .allow_empty = true, .on_change = c.hear("booked", "on_change"), .on_done = c.hear("booked", "on_done")});
            c.r.add(HostOptions{.label = "Host", .value = "nas", .allow_empty = true, .on_change = c.hear("host", "on_change"), .on_done = c.hear("host", "on_done")}), next_button(c);
        });
        c.own_values();
        c.start();
        c.finger("booked", 3, true), c.finger("booked", 3, false), c.finger("host", 4, true), c.finger("host", 4, false);
        for (const char *id : {"host"}) {
            c.set(id, "value", "\"ha\"", [&, id] { c.r.get<Field>(id).hold_value("ha"); }), c.turn(-1), c.turn(1), c.turn(3), c.finger(id, 3, true), c.finger(id, 3, false);
        }
    }
    {
        Case c(all, "none_said_by_others", {290, 293}, "Others say none with the empty text, also to one that has a number otherwise. An operation without any text says nothing, and is refused, and so is none where there may be none");
        c.r.page({}, [&] {
            c.r.add(Ipv4Options{.label = "Gateway", .value = "10.0.0.1", .allow_empty = true, .on_change = c.hear("gateway", "on_change"), .on_done = c.hear("gateway", "on_done")});
            c.r.add(PortOptions{.label = "Port", .value = 8080, .allow_empty = true, .on_change = c.hear("port", "on_change"), .on_done = c.hear("port", "on_done")}), c.r.add(PortOptions{.label = "Other", .value = 22, .on_change = c.hear("other", "on_change")});
            c.r.add(DateFieldOptions{.label = "Day", .value = "2026-12-28", .on_change = c.hear("day", "on_change")});
        });
        c.own_values();
        c.start();
        for (const char *id : {"gateway", "port", "other", "day"}) {
            c.operate(id, {.op = Op::Set, .none = true});
        }
        c.operate("gateway", {.op = Op::Set, .none = true}), c.operate("gateway", {.op = Op::Set, .option = "10.0.0.2"});
        c.operate("port", {.op = Op::Nudge, .delta = 1}), c.operate("port", {.op = Op::Set, .value = 443}), c.operate("port", {.op = Op::Nudge, .delta = 1});
    }
    {
        Case c(all, "a_field_that_nobody_knows", {133, 151, 290, 294}, "A null is no none. It shows as two hyphens, and isn't valid, so nobody is done with it by leaving it or by Enter, and nothing is sent in its place. A turn and a nudge do nothing, as nobody knows what one more would be. Who says what it is sets it: others, a keyboard, and the place for none where there may be none");
        c.r.page({}, [&] {
            c.r.add(Ipv4Options{.label = "Gateway", .value = std::nullopt, .allow_empty = true, .on_change = c.hear("gateway", "on_change"), .on_done = c.hear("gateway", "on_done")});
            c.r.add(PortOptions{.label = "Port", .value = std::nullopt, .on_change = c.hear("port", "on_change"), .on_done = c.hear("port", "on_done")});
            c.r.add(SecretFieldOptions{.label = "Password", .value = std::nullopt, .on_change = c.hear("password", "on_change")}), next_button(c);
        });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.enter(), c.press(), c.turn(2), c.operate("gateway-part-4", {.op = Op::Nudge, .delta = 1}), c.operate("port", {.op = Op::Nudge, .delta = 1});
        type(c, "port", {"2", "2"}), c.enter(), c.turn(-9), c.turn(1), c.press();
        c.set("port", "value", "null", [&] { c.r.get<Field>("port").set_unknown(); }), c.operate("port", {.op = Op::Set, .none = true}), c.operate("port", {.op = Op::Set, .value = 443});
        c.set("password", "value", "\"horse\"", [&] { c.r.get<Field>("password").hold_value("horse"); }), c.set("password", "value", "null", [&] { c.r.get<Field>("password").set_unknown(); });
    }
    {
        Case c(all, "an_app_that_wont_have_none", {281, 291}, "An app says no to none as to any other value: what it says is so, and the place for none is there again");
        c.r.page({}, [&] { c.r.add(DurationFieldOptions{.label = "Nap", .value = 5400, .allow_empty = true, .on_change = c.hear("nap", "on_change"), .on_done = c.hear("nap", "on_done")}), next_button(c); });
        c.own_values();
        c.start();
        const auto no = [&] { answer(c, "nap", "value", "5400", [&] { c.r.get<DurationField>("nap").set_value(5400); }); };
        c.turn(1), c.turn(3), no(), c.press(), no(), c.operate("nap", {.op = Op::Set, .none = true}), c.turn(4);
    }
}

static void a_time_of_a_day(Json &all)
{
    {
        Case c(all, "a_time_in_parts", {295, 296}, "Hours and minutes, each a part that goes around by itself. Whether it is too early or too late is said and nothing more, as somebody may be on the way: it isn't told as done. Others hear the time as it is written, and a range for each part");
        c.r.page({}, [&] { c.r.add(TimeFieldOptions{.label = "Wake", .value = "06:45", .first = "06:00", .last = "09:30", .on_change = c.hear("wake", "on_change"), .on_done = c.hear("wake", "on_done")}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(-1), c.press(), c.turn(2), c.turn(-2), c.press(), c.turn(3), c.press(), c.turn(1), c.press(), c.turn(-20), c.press(), c.turn(1);
        c.operate("wake", {.op = Op::Set, .option = "07:15"}), c.operate("wake", {.op = Op::Set, .option = "07:15:30"}), c.operate("wake", {.op = Op::Set, .option = "10:00"}), c.operate("wake-hour", {.op = Op::Nudge, .delta = 3}), c.operate("wake-second", {.op = Op::Set, .value = 5});
    }
    {
        Case c(all, "a_time_keeps_its_seconds", {264, 270, 295}, "A value with seconds has a part for them, whatever the step is, and one without has none: neither a hand nor a paste makes them come or go. The app can say one of the other kind. With step 1 a time without seconds isn't one, and what was there stays");
        c.r.page({}, [&] { c.r.add(TimeFieldOptions{.label = "Bell", .value = "12:00:30", .on_change = c.hear("bell", "on_change")}), c.r.add(TimeFieldOptions{.label = "Gong", .value = "12:00:30", .step = 1, .on_change = c.hear("gong", "on_change")}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), type(c, "bell", {"0", "7", "1", "5", "0", "9"}), c.key("bell", "paste", "\"08:15\"", [&] { c.r.get<Field>("bell").paste("08:15"); });
        for (const char *id : {"bell", "gong"}) {
            c.set(id, "value", "\"08:15\"", [&, id] { c.r.get<Field>(id).hold_value("08:15"); });
        }
        c.operate("bell", {.op = Op::Set, .option = "08:15:09"});
    }
    {
        Case c(all, "a_time_with_am_and_pm", {296}, "Which half of the day it is, is a part of its own after all others. An A or a P says it from any part. The hours that others get, and what the app is told, are those of all of the day");
        c.r.page({}, [&] { c.r.add(TimeFieldOptions{.label = "Wake", .value = "06:45", .twelve = true, .on_change = c.hear("wake", "on_change")}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.turn(2), c.press(), c.turn(1), c.press(), c.turn(-2), c.press(), type(c, "wake", {"1", "2", "3", "0", "a"}), c.operate("wake-hour", {.op = Op::Set, .value = 13});
    }
}

static void what_is_kept_elsewhere(Json &all)
{
    {
        Case c(all, "something_that_never_comes_here", {297, 298}, "It says that there is one, and nobody hears more. What is typed takes its place as a whole. on_done has it, with the mark of the one that was there when somebody began, and it stays until the app has it. With nothing typed there is nothing to give. Others can't set it");
        c.r.page({}, [&] { c.r.add(UnseenFieldOptions{.label = "Search", .entered = true, .mark = "m1", .on_change = c.hear("search", "on_change"), .on_done = c.hear("search", "on_done")}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.press(), c.press(), c.enter(), type(c, "search", {"b", "o"}), c.enter();
        c.call("search", "was_taken", "\"m2\"", [&] { c.r.get<UnseenField>("search").was_taken("m2"); }), c.turn(1), c.operate("search", {.op = Op::Set, .option = "cat"}), c.operate("search", {.op = Op::Set, .none = true}), c.operate("search", {});
    }
    {
        Case c(all, "another_one_by_now", {225, 226, 299}, "While somebody types, the one that is there becomes another: that is said, and what is typed stays. The first time it goes with the mark from when they began, so the app can refuse it. The same press after that means the one that they were told of. A mark that changes while nothing is typed says nothing");
        c.r.page({}, [&] { c.r.add(UnseenFieldOptions{.label = "Search", .entered = true, .mark = "m1", .on_done = c.hear("search", "on_done")}), next_button(c); });
        c.own_values();
        c.start();
        const auto mark = [&](const char *to) { c.set("search", "mark", Json::quoted(to), [&, to] { c.r.get<UnseenField>("search").set_mark(to); }); };
        mark("m2"), c.turn(1), type(c, "search", {"a"}), mark("m3"), c.enter(), c.press(), c.enter();
        c.call("search", "was_taken", "\"m4\"", [&] { c.r.get<UnseenField>("search").was_taken("m4"); });
        type(c, "search", {"b"}), c.press(), c.enter(), mark("m5"), c.press(), c.enter();
    }
    {
        Case c(all, "none_in_place_of_what_is_kept", {291, 297}, "Where there may be none the last place says so, with the same mark, and what was typed is gone as well. One that nobody knows of says that, and can be given one, or none");
        c.r.page({}, [&] {
            c.r.add(UnseenFieldOptions{.label = "Search", .entered = true, .mark = "m1", .allow_empty = true, .on_change = c.hear("search", "on_change"), .on_done = c.hear("search", "on_done")});
            c.r.add(UnseenFieldOptions{.label = "Greeting", .entered = std::nullopt, .allow_empty = true, .on_change = c.hear("greeting", "on_change"), .on_done = c.hear("greeting", "on_done")}), c.r.add(UnseenFieldOptions{.label = "Note", .on_done = c.hear("note", "on_done"), .required = true}), next_button(c);
        });
        c.own_values();
        c.start();
        c.turn(1), c.turn(1), c.press(), c.set("search", "entered", "true", [&] { c.r.get<UnseenField>("search").set_entered(true); }), type(c, "search", {"a"}), c.press(), c.turn(1), c.press();
        c.turn(1), c.enter(), type(c, "greeting", {"b"}), c.enter(), c.call("greeting", "was_taken", "\"g1\"", [&] { c.r.get<UnseenField>("greeting").was_taken("g1"); }), c.set("greeting", "entered", "null", [&] { c.r.get<UnseenField>("greeting").set_entered(std::nullopt); }), c.turn(1), c.press();
    }
}

static void from_the_ports(Json &all)
{
    {
        Case c(all, "taken_and_taken_back", {240, 281, 303}, "An app that takes a change, says so, and some time later says the old value: that is a value like any other, and nobody is told of it. With another step from there it is the next one after the old value");
        c.r.page({}, [&] {
            c.r.add(FaderOptions{.label = "Level", .value = 20, .on_change = c.hear("level", "on_change")}), c.r.add(SegmentedOptions{.label = "Wave", .choices = {{"sine", "Sine"}, {"saw", "Saw"}}, .chosen = 0, .on_change = c.hear("wave", "on_change")});
            c.r.add(SwitchOptions{.label = "Light", .on_change = c.hear("light", "on_change")}), c.r.add(DateFieldOptions{.label = "Day", .value = "2026-12-28", .on_change = c.hear("day", "on_change"), .on_done = c.hear("day", "on_done")}), next_button(c);
        });
        c.says_chosen();
        c.start();
        const auto level = [&](const char *to, float value) { c.set("level", "value", to, [&, value] { c.r.get<Fader>("level").set_value(value); }); };
        const auto wave = [&](int to) { c.set("wave", "chosen", std::to_string(to), [&, to] { c.r.get<Segmented>("wave").choose(to); }); };
        const auto light = [&](bool on) { c.set("light", "on", on ? "true" : "false", [&, on] { c.r.get<Switch>("light").set_on(on); }); };
        const auto day = [&](const char *to) { c.set("day", "value", Json::quoted(to), [&, to] { c.r.get<Field>("day").hold_value(to); }); };
        c.operate("level", {.op = Op::Set, .value = 40}), level("40", 40), c.wait(500), level("20", 20), c.operate("level", {.op = Op::Nudge, .delta = 1}), level("21", 21);
        c.operate("wave", {.op = Op::Choose, .option = "saw"}), wave(1), c.wait(500), wave(0), c.operate("light", {.op = Op::Flip, .on = true}), light(true), c.wait(500), light(false);
        c.operate("day", {.op = Op::Set, .option = "2026-12-29"}), day("2026-12-29"), c.wait(500), day("2026-12-28");
    }
    {
        Case c(all, "choices_that_come_back", {121, 304}, "An app says its choices as a list, and what is chosen goes by the id. If that one is taken away none is chosen, and none is when it is given back, until the app says which: nobody chose it anew. Any other that is taken away and given back changes nothing. An agent says the number with the list, so there that one is chosen");
        c.r.page({}, [&] {
            c.r.add(SegmentedOptions{.label = "Wave", .choices = {{"sine", "Sine"}, {"saw", "Saw"}, {"noise", "Noise"}}, .chosen = 1, .on_change = c.hear("wave", "on_change")});
            c.r.add(SelectOptions{.label = "Mode", .choices = {{"heat", "Heat"}, {"cool", "Cool"}}, .chosen = 1, .on_change = c.hear("mode", "on_change")});
        });
        c.own_values(), c.says_chosen();
        c.start();
        const auto waves = [&](const char *json, std::vector<Choice> all) { c.set("wave", "choices", json, [&] { c.r.get<Segmented>("wave").set_choices(all); }); };
        const auto modes = [&](const char *json, std::vector<Choice> all) { c.set("mode", "choices", json, [&] { c.r.get<Select>("mode").set_choices(all); }); };
        waves(R"([{"id":"sine","label":"Sine"},{"id":"saw","label":"Saw"}])", {{"sine", "Sine"}, {"saw", "Saw"}}), waves(R"([{"id":"noise","label":"Noise"},{"id":"sine","label":"Sine"},{"id":"saw","label":"Saw"}])", {{"noise", "Noise"}, {"sine", "Sine"}, {"saw", "Saw"}});
        waves(R"([{"id":"noise","label":"Noise"},{"id":"sine","label":"Sine"}])", {{"noise", "Noise"}, {"sine", "Sine"}}), waves(R"([{"id":"noise","label":"Noise"},{"id":"sine","label":"Sine"},{"id":"saw","label":"Saw"}])", {{"noise", "Noise"}, {"sine", "Sine"}, {"saw", "Saw"}});
        c.set("wave", "chosen", "2", [&] { c.r.get<Segmented>("wave").choose(2); }), waves("[]", {}), waves(R"([{"id":"saw","label":"Saw"}])", {{"saw", "Saw"}});
        modes("[]", {}), modes(R"([{"id":"heat","label":"Heat"},{"id":"cool","label":"Cool"}])", {{"heat", "Heat"}, {"cool", "Cool"}});
    }
    {
        Case c(all, "a_value_that_cant_be_shown", {262, 285, 305}, "What an app says to a field that this can't show at all changes nothing: a note that there isn't, a length of time below nothing, a text that is no address. What is only too high or too low is shown, and says so");
        c.r.page({}, [&] {
            c.r.add(NoteFieldOptions{.label = "Root", .value = 57, .max = 72, .on_change = c.hear("root", "on_change")}), c.r.add(DurationFieldOptions{.label = "Nap", .value = 5400, .max = 7200, .on_change = c.hear("nap", "on_change")});
            c.r.add(Ipv4Options{.label = "Gateway", .value = "10.0.0.1", .on_change = c.hear("gateway", "on_change")});
        });
        c.own_values();
        c.start();
        const auto say = [&](const char *id, const char *json, const char *text) { c.set(id, "value", json, [&, id, text] { c.r.get<Field>(id).hold_value(text); }); };
        say("root", "100000", "100000"), say("root", "100", "100"), say("nap", "-60", "-60"), say("nap", "9000", "9000"), say("gateway", "\"10.0.0\"", "10.0.0"), say("gateway", "\"10.0.0.2\"", "10.0.0.2");
    }
    {
        Case c(all, "the_line_above_the_keys", {114, 284, 306}, "The line above the kit's own keyboard is called what its field is called: by its label, or by the kit's word for its kind, and not \"Text\" for each");
        c.r.page({}, [&] { c.r.add(HostOptions{.id = "server", .value = "nas"}), c.r.add(CodeFieldOptions{.id = "pairing", .digits = 4}), c.r.add(SearchFieldOptions{.label = "Songs"}); });
        c.own_values();
        c.start();
        c.finger("server", 0, true), c.finger("server", 0, false), c.back(), c.finger("pairing", 0, true), c.finger("pairing", 0, false), c.back(), c.finger("songs", 0, true), c.finger("songs", 0, false);
    }
}

static void seventeenth_round(Json &all) { none_and_not_known(all), a_time_of_a_day(all), what_is_kept_elsewhere(all), from_the_ports(all); }
