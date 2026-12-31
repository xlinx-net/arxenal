#pragma once

// The cases of the catalogue's eleventh round: included by stage_cases.cpp

static void put_control(Case &c, const char *id, float to)
{
    c.set(id, "pickup", number_text(to, 0.1f), [&] { static_cast<Ranged *>(c.r.find(id))->control_at(to); });
}

static void what_a_chart_says(Json &all)
{
    const auto next = [](Case &c) { c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); };
    {
        Case c(all, "a_chart_with_holes", {28, 45, 140, 141}, "A value that is null is a hole: nobody knew it then. It is a point as any other: turning goes to it, and it says that it isn't known. What is said of all of them counts those that somebody knew, and beside that the others. If the last one is a hole then nobody knows how it is now. With only holes it isn't known, which is something else than that there is nothing yet");
        c.r.page({}, [&] { c.r.add(LineChartOptions{.label = "Heat", .points = {{"A", NAN}, {"B", 19}, {"C", NAN}, {"D", 21.5f}, {"E", 20}}, .step = 0.5f, .unit = "\xC2\xB0", .on_change = c.hear("heat", "on_change")}), next(c); });
        c.own_values();
        c.start();
        const auto points = [&](const char *json, std::vector<Point> to) { c.set("heat", "points", json, [&] { c.r.get<LineChart>("heat").set_points(to); }); };
        c.turn(1), c.press(), c.turn(-2), c.turn(-9), c.operate("heat", {.op = Op::Select, .option = "c"});
        points(R"([{"label":"B","value":19},{"label":"C","value":null},{"label":"D","value":21.5},{"label":"E","value":20},{"label":"F","value":null}])", {{"B", 19}, {"C", NAN}, {"D", 21.5f}, {"E", 20}, {"F", NAN}});
        points(R"([{"label":"E","value":null},{"label":"F","value":null}])", {{"E", NAN}, {"F", NAN}});
        points(R"([{"label":"F","value":null},{"label":"G","value":7}])", {{"F", NAN}, {"G", 7}});
        points("[]", {});
    }
    {
        Case c(all, "several_lines_in_a_chart", {28, 45, 142}, "Each of several lines has a name, and the points only say what they stand for. A point says the value of each. What a line has no value for is a hole, and there are as many points as the longest one has values. Others hear of one list of points, as with one line");
        c.r.page({}, [&] {
            c.r.add(LineChartOptions{.label = "Heat", .points = {{"Mon"}, {"Tue"}, {"Wed"}}, .series = {{.label = "Inside", .values = {20, 21, 21.5f}, .step = 0.5f}, {.label = "Outside", .values = {3, NAN}}, {.values = {40, 45, 50}, .unit = "%"}}, .unit = "\xC2\xB0", .on_change = c.hear("heat", "on_change")});
            c.r.add(LineChartOptions{.label = "Load", .series = {{.label = "One", .values = {1, 2}}, {.label = "Two", .values = {4, 3, 5}}}, .on_change = c.hear("load", "on_change")});
        });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(-1), c.operate("load", {.op = Op::Move, .delta = -1});
        c.set("load", "series", R"([{"label":"One","values":[1,2]},{"label":"Two","values":[]}])", [&] { c.r.get<LineChart>("load").set_series({{.label = "One", .values = {1, 2}}, {.label = "Two"}}); });
        c.set("load", "series", "[]", [&] { c.r.get<LineChart>("load").set_series({}); });
    }
    {
        Case c(all, "a_reading", {57, 143}, "Others get its value as a number, a text or null, and its unit, and can do nothing with it. The dial passes it by. Its past is only shown, and is in no document");
        c.r.page({}, [&] { c.r.add(ReadingOptions{.label = "Room", .value = 21.46f, .step = 0.5f, .unit = "\xC2\xB0" "C", .past = {19, NAN, 21.5f}}), c.r.add(ReadingOptions{.label = "Door", .text = "Open"}), c.r.add(ReadingOptions{}), next(c); });
        c.own_values();
        c.start();
        c.turn(1);
        const auto say = [&](const char *id, const char *option, const char *to, const std::function<void(Reading &)> &how) { c.set(id, option, to, [&] { how(c.r.get<Reading>(id)); }); };
        say("room", "value", "null", [](Reading &one) { one.set({}); }), say("room", "value", "0", [](Reading &one) { one.set(0); }), say("door", "text", "\"Closed\"", [](Reading &one) { one.set_text("Closed"); }), say("door", "text", "\"\"", [](Reading &one) { one.set_text(""); });
        for (const Operation &one : {Operation{.op = Op::Invoke}, {.op = Op::Set, .value = 3}, {.op = Op::Nudge, .delta = 1}, {.op = Op::Flip, .on = true}, {.op = Op::Select, .option = "x"}, {.op = Op::Choose}, {.op = Op::Focus, .index = 0}}) {
            c.operate("room", one);
        }
    }
}

static void what_the_tenth_left(Json &all)
{
    const auto next = [](Case &c) { c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); };
    {
        Case c(all, "a_finger_that_turns_back", {95, 133, 145}, "Nobody knows the value, so there is nothing for a control to reach, and a finger drags the value. It does until it lifts, though somebody knows the value after its first move and the control in the hand stands elsewhere. So turning back takes the value along. The next finger finds a hollow cap, and drags that");
        c.r.page({}, [&] { c.r.add(FaderOptions{.label = "Heater", .value = {}, .pickup = 20, .on_change = c.hear("heater", "on_change"), .on_control = c.hear("heater", "on_control")}), next(c); });
        c.own_values();
        c.start();
        c.finger_on_way("heater", 0.5f, 0.4f, {0.7f}), c.finger_on_way("heater", 0.2f, 0.3f);
    }
    {
        Case c(all, "a_control_that_comes_to_a_value_between_two_steps", {95, 112, 146}, "440 Hz lies between two steps, and `at` is the nearest one. A control that comes to that step has the value, and leaves it as it is: nothing is set, and nobody is called. On the next step it sets. The same without a scale, and whatever `takes_hold` says");
        c.r.page({}, [&] {
            c.r.add(FaderOptions{.label = "Cutoff", .value = 440, .min = 20, .max = 20000, .pickup = 100, .on_change = c.hear("cutoff", "on_change"), .scale = ScaleKind::Log});
            c.r.add(FaderOptions{.label = "Level", .value = 40.25f, .pickup = 80, .takes_hold = TakesHold::Jump, .on_change = c.hear("level", "on_change")});
        });
        c.own_values();
        c.start();
        put_control(c, "cutoff", 432.5f), put_control(c, "cutoff", 431), put_control(c, "cutoff", 447.7f), put_control(c, "cutoff", 432.5f);
        put_control(c, "level", 40.4f), put_control(c, "level", 39.6f), put_control(c, "level", 41);
    }
    {
        Case c(all, "a_first_value_that_is_no_number", {57, 107, 133, 147}, "What isn't a number from the start is a value that nobody knows, and not the lowest one. Later it changes nothing: what is known stays known");
        c.r.page({}, [&] { c.r.add(FaderOptions{.label = "Fader", .value = NAN}), c.r.add(DialOptions{.label = "Dial", .value = NAN, .min = 5, .size = 120}), c.r.add(SliderOptions{.label = "Slider", .value = NAN}), c.r.add(NumberOptions{.label = "Number", .value = NAN}), c.r.add(StepperOptions{.label = "Stepper", .value = NAN}); });
        c.own_values();
        c.start("\"nan\"");
        c.set("slider", "value", "3", [&] { c.r.get<Slider>("slider").set_value(3); }), c.set("slider", "value", "\"nan\"", [&] { c.r.get<Slider>("slider").set_value(NAN); });
        c.set("stepper", "value", "\"nan\"", [&] { c.r.get<Stepper>("stepper").set_value(NAN); });
    }
    {
        Case c(all, "a_card_that_is_disabled", {3, 131, 148}, "What is in something that is disabled is disabled with it, for the same reason if it has none of its own, and what is in something hidden is hidden. So nothing in there holds anything, and a control in the hand has to take hold again by its way. What was disabled by itself stays so when the card can be used again");
        c.r.page({}, [&] {
            c.r.add(CardOptions{.title = "Lamp"}, [&] {
                c.r.add(FaderOptions{.label = "Light", .value = 40, .length = 100, .pickup = 40, .takes_hold = TakesHold::Jump, .on_change = c.hear("light", "on_change")}), c.r.add(SwitchOptions{.label = "Fan", .on_change = c.hear("fan", "on_change"), .disabled = true, .why_disabled = "Broken"});
            });
            next(c);
        });
        c.own_values();
        c.start();
        const auto card = [&](const char *what, const char *to, const char *also, const std::function<void(Component &)> &how) { *also ? c.set_both("lamp", what, to, also, [&] { how(*c.r.find("lamp")); }) : c.set("lamp", what, to, [&] { how(*c.r.find("lamp")); }); };
        put_control(c, "light", 45), c.turn(1), c.press();
        card("disabled", "true", "{\"why_disabled\":\"The lid is open\"}", [](Component &one) { one.set_enabled(false, "The lid is open"); });
        put_control(c, "light", 80), c.operate("light", {.op = Op::Set, .value = 3}), c.turn(1);
        card("disabled", "false", "", [](Component &one) { one.set_enabled(true); });
        put_control(c, "light", 81), put_control(c, "light", 83);
        card("hidden", "true", "", [](Component &one) { one.set_hidden(true); });
        put_control(c, "light", 10);
        card("hidden", "false", "", [](Component &one) { one.set_hidden(false); });
        put_control(c, "light", 11), put_control(c, "light", 12);
    }
    {
        Case c(all, "a_control_and_what_is_covered", {95, 102, 131, 150}, "What is covered follows no control in the hand, as no finger gets there either: by a dialog, and by the list of a select as well. Where that is meanwhile is remembered. Once nothing is over it any more it takes hold again by its way: the one has to reach the value, and the other has to be moved from where it is by then. A control that stands where the value is has it at once");
        c.r.page({}, [&] { c.r.add(FaderOptions{.label = "Volume", .value = 40, .pickup = 40, .on_change = c.hear("volume", "on_change")}), c.r.add(FaderOptions{.label = "Echo", .value = 30, .pickup = 30, .takes_hold = TakesHold::Jump, .on_change = c.hear("echo", "on_change")}), c.r.add(SelectOptions{.label = "Scene", .choices = {{"", "One"}, {"", "Two"}}, .on_change = c.hear("scene", "on_change")}); });
        c.own_values();
        c.start();
        put_control(c, "volume", 45), put_control(c, "echo", 35);
        c.add([&] { c.r.add(DialogOptions{.title = "Save it?", .buttons = {{.label = "Yes"}, {.label = "No"}}}); });
        put_control(c, "volume", 60), put_control(c, "echo", 60);
        c.back();
        put_control(c, "volume", 62), put_control(c, "echo", 61), put_control(c, "volume", 44), put_control(c, "echo", 63);
        c.add([&] { c.r.add(DialogOptions{.title = "Save it?", .buttons = {{.label = "Yes"}, {.label = "No"}}}); });
        c.back();
        put_control(c, "volume", 46), c.turn(1), c.turn(2), c.press(), put_control(c, "volume", 70), c.back(), put_control(c, "volume", 71);
    }
    {
        Case c(all, "longer_at_the_end_of_a_roll", {90, 137, 149}, "Whoever makes a note longer says nothing about where it begins, so it stays where it is and gets as long as there is room for it. Without any more room nothing changes");
        c.r.page({}, [&] { c.r.add(PianoRollOptions{.label = "Lead", .notes = {{"a", 60, 3.75f, 0.25f}, {"b", 62, 2.5f, 0.5f}}, .length = 4, .on_change = c.hear("lead", "on_change")}), next(c); });
        c.own_values();
        c.start();
        c.call("lead", "set_snap", "1", [&] { c.r.get<PianoRoll>("lead").set_snap(1); });
        c.operate("lead-a-length", {.op = Op::Nudge, .delta = 1}), c.operate("lead-a-length", {.op = Op::Set, .value = 1}), c.operate("lead-b-length", {.op = Op::Set, .value = 4}), c.operate("lead-b-length", {.op = Op::Nudge, .delta = 1}), c.operate("lead-a-at", {.op = Op::Nudge, .delta = -1});
    }
    {
        Case c(all, "what_else_nobody_knows", {57, 133, 151}, "A slider, a number, a stepper and a toggle can be unknown, too. What says where to sets it: others, a finger on a slide, and reset(). What says only one step more, or the other way than it is, does nothing: a turn, a nudge, a plus, and a press on a toggle. The unit of a stepper can be another one all the same");
        c.r.page({}, [&] {
            c.r.add(SliderOptions{.label = "Heat", .value = {}, .min = 5, .on_change = c.hear("heat", "on_change"), .default_value = 20}), c.r.add(NumberOptions{.label = "Cups", .value = {}, .on_change = c.hear("cups", "on_change"), .default_value = 2});
            c.r.add(StepperOptions{.label = "Way", .value = {}, .units = {{.label = "m"}, {.label = "km", .factor = 1000}}, .on_change = c.hear("way", "on_change")}), c.r.add(SwitchOptions{.label = "Pump", .on = {}, .on_change = c.hear("pump", "on_change"), .reset_to = false});
        });
        c.own_values();
        c.start();
        c.turn(1);
        for (int i = 0; i < 3; i++) {
            c.press(), c.turn(1), c.press(), c.turn(1);
        }
        c.press(), c.turn(1), c.press(), c.click("pump", 0);
        for (const char *id : {"heat", "cups", "way"}) {
            c.operate(id, {.op = Op::Nudge, .delta = 1}), c.operate(id, {.op = Op::Set, .value = 5});
        }
        c.operate("pump", {.op = Op::Flip}), c.operate("pump", {.op = Op::Flip, .on = false}), c.press();
        c.set("heat", "value", "null", [&] { c.r.get<Slider>("heat").set_unknown(); }), c.set("cups", "value", "null", [&] { c.r.get<Number>("cups").set_unknown(); }), c.set("way", "value", "null", [&] { c.r.get<Stepper>("way").set_unknown(); }), c.set("pump", "on", "null", [&] { c.r.get<Switch>("pump").set_unknown(); });
        c.operate("way-unit", {.op = Op::Choose, .option = "m"}), c.operate("way-unit", {.op = Op::Choose, .option = "km"}), c.pull("heat", 1, true);
        c.call("cups", "reset", "", [&] { c.r.get<Number>("cups").reset(); }), c.call("pump", "reset", "", [&] { c.r.get<Switch>("pump").reset(); });
        c.set("way", "value", "0", [&] { c.r.get<Stepper>("way").set_value(0); });
    }
    {
        Case c(all, "what_has_to_be_reached", {95, 130, 152}, "`must_reach` says that a jump would do harm. Others get it as `takes_hold: pickup`, and the control in the hand has to reach the value as well, whatever `takes_hold` says. While nobody knows the value there is nothing to reach. An app can only ask to be more careful");
        c.r.page({}, [&] { c.r.add(FaderOptions{.label = "Heater", .value = 40, .pickup = 80, .takes_hold = TakesHold::Jump, .on_change = c.hear("heater", "on_change"), .must_reach = true}), c.r.add(StepperOptions{.label = "Oven", .value = 200, .max = 250, .on_change = NOTHING, .must_reach = true}); });
        c.own_values();
        c.start();
        const auto must = [&](bool on) { c.set("heater", "must_reach", on ? "true" : "false", [&] { c.r.get<Fader>("heater").set_must_reach(on); }); };
        put_control(c, "heater", 70), must(false), put_control(c, "heater", 71), put_control(c, "heater", 73), must(true);
        c.set("heater", "value", "20", [&] { c.r.get<Fader>("heater").set_value(20); });
        put_control(c, "heater", 60), c.set("heater", "value", "null", [&] { c.r.get<Fader>("heater").set_unknown(); }), put_control(c, "heater", 63);
    }
}

static void eleventh_round(Json &all)
{
    what_a_chart_says(all);
    what_the_tenth_left(all);
}
