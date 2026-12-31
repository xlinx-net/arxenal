#pragma once

// The cases of the catalogue's sixteenth round: included by stage_cases.cpp

// The app answers inside of the callback: this option is so
static void answer(Case &c, const char *id, const char *option, const std::string &to, const std::function<void()> &how)
{
    c.inside("{\"set\":{\"id\":" + Json::quoted(id) + ",\"option\":" + Json::quoted(option) + ",\"to\":" + to + "}}", how);
}

static void who_says_no(Json &all)
{
    const std::vector<Choice> waves = {{"sine", "Sine"}, {"saw", "Saw"}, {"noise", "Noise"}};
    const auto choices = [&](Case &c) {
        c.r.page({}, [&] {
            c.r.add(SegmentedOptions{.label = "Wave", .choices = waves, .on_change = c.hear("wave", "on_change")}), c.r.add(RadioOptions{.label = "Shape", .choices = waves, .on_change = c.hear("shape", "on_change")});
            c.r.add(TabsOptions{.label = "View", .choices = waves, .on_change = c.hear("view", "on_change")}), c.r.add(WheelOptions{.label = "Size", .items = {"Small", "Large", "Huge"}, .on_change = c.hear("size", "on_change")});
            c.r.add(BottomBarOptions{.label = "Bar", .choices = waves, .on_change = c.hear("bar", "on_change")});
        });
        c.own_values(), c.says_chosen();
        c.start();
    };
    const auto choose = [](Case &c, const std::string &id, int to) {
        if (id == "size") {
            c.r.get<Wheel>(id).choose(to);
        } else {
            static_cast<Choosing *>(c.r.find(id))->choose(to);
        }
    };
    {
        Case c(all, "an_app_that_says_no", {279, 280, 281}, "A hand chooses, and the app says what was there before, inside of the callback. Then that is what is so, for others as well, and the app hears of none of what it said itself. Whoever asked from outside has `done`, as the app was told");
        choices(c);
        for (const char *id : {"wave", "shape", "view", "bar"}) {
            c.finger(id, 2, true), answer(c, id, "chosen", "0", [&, id] { choose(c, id, 0); }), c.finger(id, 2, false);
            answer(c, id, "chosen", "0", [&, id] { choose(c, id, 0); }), c.operate(id, {.op = Op::Choose, .option = "saw"});
        }
        answer(c, "size", "chosen", "0", [&] { choose(c, "size", 0); }), c.operate("size", {.op = Op::Choose, .option = "large"});
        c.finger("size", 0, true), c.finger("size", 0, false);
        answer(c, "size", "chosen", "0", [&] { choose(c, "size", 0); }), c.turn(1);
    }
    {
        Case c(all, "an_app_that_says_no_later", {280, 281}, "The same some time after the callback. Until then what the hand chose is so, and then what the app says. It may also be something that neither of them had said");
        choices(c);
        for (const char *id : {"wave", "shape", "view", "bar"}) {
            c.finger(id, 2, true), c.finger(id, 2, false), c.set(id, "chosen", "0", [&, id] { choose(c, id, 0); });
        }
        c.operate("size", {.op = Op::Choose, .option = "huge"}), c.set("size", "chosen", "1", [&] { choose(c, "size", 1); });
        answer(c, "wave", "chosen", "1", [&] { choose(c, "wave", 1); }), c.operate("wave", {.op = Op::Choose, .option = "noise"});
        answer(c, "wave", "chosen", "-1", [&] { choose(c, "wave", -1); }), c.operate("wave", {.op = Op::Choose, .option = "noise"});
    }
    {
        Case c(all, "no_while_a_finger_is_down", {203, 281}, "While the finger is down its value shows, also if the app has said no to it. Once it is up what the app said last counts, unless it was told of something newer since. A switch has no such time: there no is so at once");
        c.r.page({}, [&] { c.r.add(SliderOptions{.label = "Heat", .value = 10, .on_change = c.hear("heat", "on_change")}), c.r.add(SwitchOptions{.label = "Light", .on_change = c.hear("light", "on_change")}), next_button(c); });
        c.own_values();
        c.start();
        const auto say = [&](const char *to, float value) { c.set("heat", "value", to, [&, value] { c.r.get<Slider>("heat").set_value(value); }); };
        c.pull("heat", 0.4f, false), say("10", 10), c.pull("heat", 0.4f, true);
        c.pull("heat", 0.6f, false), say("10", 10), c.pull("heat", 0.7f, false), say("10", 10), c.pull("heat", 0.7f, true);
        c.pull("heat", 0.6f, false), say("10", 10), c.pull("heat", 0.7f, true);
        c.finger("light", 0, true), answer(c, "light", "on", "false", [&] { c.r.get<Switch>("light").set_on(false); }), c.finger("light", 0, false);
        answer(c, "light", "on", "false", [&] { c.r.get<Switch>("light").set_on(false); }), c.operate("light", {.op = Op::Flip, .on = true});
    }
    {
        Case c(all, "no_isnt_done_with", {275, 282}, "What the app put in place of what somebody entered is its own, so nobody is done with it: not by going elsewhere, and not where all of it was given at once. Enter is told, as whoever presses it means what is there");
        c.r.page({}, [&] { c.r.add(Ipv4Options{.label = "Gateway", .value = "10.0.0.1", .on_change = c.hear("gateway", "on_change"), .on_done = c.hear("gateway", "on_done")}), c.r.add(TextFieldOptions{.label = "Name", .value = "Zoe", .on_change = c.hear("name", "on_change"), .on_done = c.hear("name", "on_done")}), next_button(c); });
        c.own_values();
        c.start();
        const auto no = [&](const char *id, const char *text) { answer(c, id, "value", Json::quoted(text), [&, id, text] { c.r.get<Field>(id).hold_value(text); }); };
        c.turn(1), c.press(), no("gateway", "10.0.0.1"), c.turn(1), c.press(), c.turn(4);
        c.turn(-4), c.press(), no("gateway", "10.0.0.9"), c.turn(1), c.press(), c.turn(4);
        no("gateway", "10.0.0.1"), c.operate("gateway", {.op = Op::Set, .option = "192.168.0.1"}), no("name", "Zoe"), c.operate("name", {.op = Op::Set, .option = "Anna"}), c.operate("name", {.op = Op::Set, .option = "Anna"});
        c.turn(-1), no("gateway", "10.0.0.1"), type(c, "gateway", {"7"}), c.enter();
    }
    {
        Case c(all, "two_callbacks_and_a_no", {279, 282}, "A time with seconds tells of one turn twice. An app that says no in the first of them hears in the second what the hand had chosen, and not what it has just said itself");
        c.r.page({}, [&] { c.r.add(TimeOptions{.label = "Wake", .hour = 6, .minute = 45, .second = 30, .on_change = c.hear("wake", "on_change"), .on_time = c.hear("wake", "on_time")}), next_button(c); });
        c.own_values();
        c.start();
        answer(c, "wake", "hour", "6", [&] { c.r.get<TimePicker>("wake").set(6, 45); }), c.operate("wake-hour", {.op = Op::Nudge, .delta = 1});
    }
    {
        Case c(all, "a_color_that_was_taken_away", {279, 283}, "What comes back because the app says so is the one that it was, by its id");
        c.r.page({}, [&] { c.r.add(GradientFieldOptions{.label = "Evening", .value = "#FF0000 0%, #00FF00 50%, #0000FF 100%", .on_change = c.hear("evening", "on_change")}), next_button(c); });
        c.own_values();
        c.start();
        const std::string was = c.r.get<GradientField>("evening").value();
        const auto no = [&] { answer(c, "evening", "value", Json::quoted(was), [&] { c.r.get<GradientField>("evening").hold_value(was); }); };
        no(), c.operate("evening-remove", {.op = Op::Invoke, .option = "color-2"}), no(), c.operate("evening-add", {.op = Op::Invoke}), no(), c.operate("evening-color-2", {.op = Op::Nudge, .delta = 5});
    }
}

static void what_isnt_there(Json &all)
{
    {
        Case c(all, "a_choice_that_isnt_there", {262, 285}, "A number that no option has chooses none, whether it is made with that or told so later. A wheel always has something in its middle, so there it is the nearest end");
        c.r.page({}, [&] {
            c.r.add(SegmentedOptions{.label = "Wave", .choices = {{"sine", "Sine"}, {"saw", "Saw"}}, .chosen = 7, .on_change = c.hear("wave", "on_change")}), c.r.add(SelectOptions{.label = "Mode", .choices = {{"heat", "Heat"}, {"cool", "Cool"}}, .chosen = 1, .on_change = c.hear("mode", "on_change")});
            c.r.add(WheelOptions{.label = "Size", .items = {"Small", "Large", "Huge"}, .chosen = 7, .on_change = c.hear("size", "on_change")});
        });
        c.own_values(), c.says_chosen();
        c.start();
        const auto say = [&](const char *id, const char *to, const std::function<void()> &how) { c.set(id, "chosen", to, how); };
        say("wave", "1", [&] { c.r.get<Segmented>("wave").choose(1); }), say("wave", "7", [&] { c.r.get<Segmented>("wave").choose(7); }), say("mode", "7", [&] { c.r.get<Select>("mode").choose(7); });
        say("size", "0", [&] { c.r.get<Wheel>("size").choose(0); }), say("size", "7", [&] { c.r.get<Wheel>("size").choose(7); });
    }
    {
        Case c(all, "marks_said_in_any_order", {262, 285}, "Four marks that move up one after the other: none begins before the one that it comes after, and it doesn't matter which is said first. One that was pushed is where the app said it as soon as there is room");
        c.r.page({}, [&] { c.r.add(WaveformOptions{.label = "Sample", .shape = WaveShape::Sine, .length = 10, .step = 1, .start = 1, .end = 4, .loop_from = 2, .loop_to = 3, .on_change = c.hear("sample", "on_change")}); });
        c.own_values();
        c.start();
        const auto say = [&](const char *mark, const char *to, float value) { c.set("sample", mark, to, [&, mark, value] { c.r.get<Waveform>("sample").set_mark(mark, value); }); };
        say("start", "5", 5), say("loop_from", "6", 6), say("start", "1", 1), say("loop_to", "7", 7), say("end", "8", 8);
        c.operate("sample-start", {.op = Op::Set, .value = 3});
    }
    {
        Case c(all, "a_field_with_a_prompt_has_a_name", {114, 284}, "The name of a field is its label, and without one the kit's word for its kind. What it holds comes after that, and what it shows while there is nothing in it is no name and no value. A platform's own text field in it is called the same");
        c.r.page({}, [&] {
            c.r.add(TextFieldOptions{.label = "Room", .placeholder = "Where is it?"}), c.r.add(TextFieldOptions{.id = "text", .placeholder = "Where is it?"}), c.r.add(TextFieldOptions{.id = "filled", .value = "Attic", .placeholder = "Where is it?"});
            c.r.add(SecretFieldOptions{.label = "Password", .placeholder = "At least 8"}), c.r.add(SecretFieldOptions{.id = "secret", .value = "horse", .placeholder = "At least 8"});
            c.r.add(SearchFieldOptions{.label = "Songs", .placeholder = "Title or artist"}), c.r.add(SearchFieldOptions{.id = "search", .placeholder = "Title or artist"}), c.r.add(HostOptions{.id = "host"}), c.r.add(Ipv4Options{.id = "address", .allow_empty = true});
        });
        c.own_values();
        c.start();
    }
}

static void sixteenth_round(Json &all) { who_says_no(all), what_isnt_there(all); }
