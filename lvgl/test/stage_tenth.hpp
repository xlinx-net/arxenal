#pragma once

// The cases of the catalogue's tenth round: included by stage_cases.cpp

static void a_hand_takes_hold(Json &all)
{
    const auto next = [](Case &c) { c.r.add(ButtonOptions{.label = "Next", .on_press = c.hear("next", "on_press")}); };
    const auto at = [](Case &c, const char *id, float to) { c.set(id, "pickup", number_text(to, 0.1f), [&] { static_cast<Ranged *>(c.r.find(id))->control_at(to); }); };
    const auto by = [](Case &c, const char *id, const char *how, TakesHold is) { c.set(id, "takes_hold", Json::quoted(how), [&] { static_cast<Ranged *>(c.r.find(id))->set_takes_hold(is); }); };
    {
        Case c(all, "a_fader_that_takes_hold_at_once", {95, 130, 131}, "With `takes_hold` as jump the value goes to where the control is as soon as a hand has moved that 0.02 of its way. The first place that anybody knows of may be what the hardware says by itself, and one at rest trembles: it is counted from where it was when it last held nothing. There is no hollow cap and no `control`, as it has to go nowhere");
        c.r.page({}, [&] { c.r.add(FaderOptions{.label = "Volume", .value = 40, .step = 0.5f, .pickup = 75, .takes_hold = TakesHold::Jump, .on_change = c.hear("volume", "on_change")}), next(c); });
        c.own_values();
        c.start();
        at(c, "volume", 76), at(c, "volume", 74), at(c, "volume", 78), at(c, "volume", 77);
        c.set("volume", "value", "20", [&] { c.r.get<Fader>("volume").set_value(20); });
        at(c, "volume", 78), at(c, "volume", 74.5f);
        c.operate("volume", {.op = Op::Set, .value = 90}), at(c, "volume", 75), at(c, "volume", 89), at(c, "volume", 80);
    }
    {
        Case c(all, "a_dial_that_goes_by_a_share", {95, 130, 132}, "With `takes_hold` as scaled the value doesn't jump: it goes by a share of the way that is left, on the side to which the control goes. The way has one bend, where a hand took it, so the same place gives the same value again. Once it was at an end the two are together. On a scale all of that is of the way, and not of the value");
        c.r.page({}, [&] { c.r.add(DialOptions{.label = "Mix", .value = 25, .step = 0.5f, .size = 150, .pickup = 50, .takes_hold = TakesHold::Scaled, .on_change = c.hear("mix", "on_change")}), c.r.add(DialOptions{.label = "Cutoff", .value = 200, .min = 20, .max = 20000, .size = 150, .pickup = 2000, .takes_hold = TakesHold::Scaled, .on_change = c.hear("cutoff", "on_change"), .scale = ScaleKind::Log, .steps = 300}); });
        c.own_values();
        c.start();
        at(c, "mix", 75), at(c, "mix", 25), at(c, "mix", 75), at(c, "mix", 100), at(c, "mix", 50);
        at(c, "cutoff", 20000 / 3.1622777f), at(c, "cutoff", 20), at(c, "cutoff", 200);
    }
    {
        Case c(all, "at_once_from_now_on", {95, 130, 131}, "While it has to reach the value a hand can move the control far and hold nothing. If it is to take hold at once from now on, that hand has to move it again: otherwise one that only trembles would set the value");
        c.r.page({}, [&] { c.r.add(FaderOptions{.label = "Volume", .value = 90, .step = 0.5f, .pickup = 20, .on_change = c.hear("volume", "on_change")}), next(c); });
        c.own_values();
        c.start();
        at(c, "volume", 50), at(c, "volume", 80), by(c, "volume", "jump", TakesHold::Jump), at(c, "volume", 80.5f), by(c, "volume", "scaled", TakesHold::Scaled), at(c, "volume", 81);
        by(c, "volume", "pickup", TakesHold::Pickup), at(c, "volume", 60), by(c, "volume", "jump", TakesHold::Jump), at(c, "volume", 60.5f), at(c, "volume", 65);
    }
    {
        Case c(all, "a_value_that_nobody_knows", {57, 95, 130, 133}, "`value` is null: nobody knows it. It stays a range that can be set, and neither a turn nor a nudge does anything, as nothing says what one step more would be. There is nothing to reach, so the control takes hold at once, whatever `takes_hold` says, and nothing shows it a way. What it sets is told also if it is the lowest value. That it is still unknown is no reason to let go");
        c.r.page({}, [&] { c.r.add(FaderOptions{.label = "Heater", .value = {}, .pickup = 0, .on_change = c.hear("heater", "on_change"), .default_value = 20}), next(c); });
        c.own_values();
        c.start();
        const auto forget = [&] { c.set("heater", "value", "null", [&] { c.r.get<Fader>("heater").set_unknown(); }); };
        c.turn(1), c.press(), c.turn(1), c.press(), c.operate("heater", {.op = Op::Nudge, .delta = 1});
        at(c, "heater", 0.5f), at(c, "heater", 50), forget(), at(c, "heater", 51), forget(), at(c, "heater", 0);
        c.set("heater", "value", "0", [&] { c.r.get<Fader>("heater").set_value(0); });
        at(c, "heater", 25), forget(), c.operate("heater", {.op = Op::Set, .value = 0}), forget();
        c.call("heater", "reset", "", [&] { c.r.get<Fader>("heater").reset(); });
    }
    {
        Case c(all, "a_finger_without_a_hollow_cap", {95, 122, 130}, "Where no hollow cap is to be seen a finger can't take it: it drags the value itself. The control in the hand has lost the value then, and begins from where it is");
        c.r.page({}, [&] { c.r.add(FaderOptions{.label = "Volume", .value = 70, .pickup = 20, .takes_hold = TakesHold::Jump, .on_change = c.hear("volume", "on_change"), .on_control = c.hear("volume", "on_control")}), next(c); });
        c.own_values();
        c.start();
        c.finger_on_way("volume", 0.7f, 0.5f), at(c, "volume", 21), at(c, "volume", 30);
    }
    {
        Case c(all, "a_control_that_moves_while_disabled", {95, 102, 131}, "What is disabled or hidden isn't changed by a control in the hand either. Where that is meanwhile is remembered, and it has to be moved again from there");
        c.r.page({}, [&] { c.r.add(FaderOptions{.label = "Volume", .value = 40, .pickup = 40, .takes_hold = TakesHold::Jump, .on_change = c.hear("volume", "on_change")}), next(c); });
        c.own_values();
        c.start();
        at(c, "volume", 45);
        c.set("volume", "disabled", "true", [&] { c.r.find("volume")->set_enabled(false); });
        at(c, "volume", 80);
        c.set("volume", "disabled", "false", [&] { c.r.find("volume")->set_enabled(true); });
        at(c, "volume", 81), at(c, "volume", 83);
        c.set("volume", "hidden", "true", [&] { c.r.find("volume")->set_hidden(true); });
        at(c, "volume", 10);
        c.set("volume", "hidden", "false", [&] { c.r.find("volume")->set_hidden(false); });
        at(c, "volume", 11), at(c, "volume", 12);
    }
    {
        Case c(all, "a_strip_that_takes_hold", {92, 130, 133}, "The level of a strip has the same, and is said to be unknown in the same way");
        c.r.page({}, [&] { c.r.add(MixerStripOptions{.label = "Drums", .level = {}, .takes_hold = TakesHold::Jump, .on_level = c.hear("drums", "on_level")}), next(c); });
        c.own_values();
        c.start();
        const auto put = [&](float level) { c.call("drums", "control_at", number_text(level, 0.1f), [&] { c.r.get<MixerStrip>("drums").control_at(level); }); };
        put(-60), put(-10);
        c.set("drums", "level", "0", [&] { c.r.get<MixerStrip>("drums").set_level(0); });
        put(-9.9f), put(-20);
        c.set("drums", "level", "0", [&] { c.r.get<MixerStrip>("drums").set_level(0); });
        c.set("drums", "takes_hold", "\"pickup\"", [&] { c.r.get<MixerStrip>("drums").set_takes_hold(TakesHold::Pickup); });
        put(-10), put(1);
    }
}

static void left_open_by_the_ninth(Json &all)
{
    const auto next = [](Case &c) { c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); };
    {
        Case c(all, "a_hand_that_is_shuffled", {23, 129, 135}, "Cards that the app gives no ids. Turned over where they lie they keep theirs, as whoever saw them knows which is which. Once those that lie face down are in another order all of them get new ones: an id that went along would say where each of them is now. What was picked among them isn't any more. One that is taken out doesn't change the others");
        c.r.page({}, [&] { c.r.add(CardHandOptions{.label = "Hand", .cards = {{"", "QH"}, {"", "9S"}, {"", "6D"}}, .picks = true, .on_pick = c.hear("hand", "on_pick")}), next(c); });
        c.own_values();
        c.says_chosen();
        c.start();
        const auto set = [&](const char *to, std::vector<HandCard> cards) { c.set("hand", "cards", to, [&] { c.r.get<CardHand>("hand").set_cards(cards); }); };
        c.turn(1), c.press();
        set(R"([{"card":"QH","face_up":false},{"card":"9S","face_up":false},{"card":"6D","face_up":false}])", {{"", "QH", false}, {"", "9S", false}, {"", "6D", false}});
        set(R"([{"card":"6D","face_up":false},{"card":"QH","face_up":false},{"card":"9S","face_up":false}])", {{"", "6D", false}, {"", "QH", false}, {"", "9S", false}});
        set(R"([{"card":"6D","face_up":false},{"card":"9S","face_up":false}])", {{"", "6D", false}, {"", "9S", false}});
        set(R"([{"card":"9S"},{"card":"6D","face_up":false}])", {{"", "9S"}, {"", "6D", false}});
        set(R"([{"card":"6D","face_up":false},{"card":"9S"}])", {{"", "6D", false}, {"", "9S"}});
    }
    {
        Case c(all, "what_back_answers", {33, 48, 121, 136}, "`back` answers as every other action does. What an operation can't do without comes first, and then whether this kind does that at all");
        c.r.page({}, [&] { next(c); });
        c.start();
        c.add([&] { c.r.add(DialogOptions{.title = "Low battery", .buttons = {{.label = "Ok", .on_press = c.hear("low-battery", "on_press")}}}); });
        for (const char *id : {"back", "ok"}) {
            c.operate(id, {.op = Op::Choose}), c.operate(id, {.op = Op::Choose, .option = "x"}), c.operate(id, {.op = Op::Confirm}), c.operate(id, {.op = Op::Flip, .on = true}), c.operate(id, {.op = Op::Set, .at = 1});
        }
        c.operate("back", {});
    }
    {
        Case c(all, "notes_shorter_than_the_grid", {90, 128, 137}, "`snap` is how far a hand goes, and says nothing about the notes that there are: one that is shorter, or begins between two, stays so until somebody changes that very thing");
        c.r.page({}, [&] { c.r.add(PianoRollOptions{.label = "Lead", .notes = {{"a", 60, 0, 0.25f}, {"b", 62, 1.25f, 0.5f}, {"c", 64, 3.75f, 0.25f}}, .length = 4, .on_change = c.hear("lead", "on_change")}), next(c); });
        c.own_values();
        c.start();
        c.call("lead", "set_snap", "1", [&] { c.r.get<PianoRoll>("lead").set_snap(1); });
        c.turn(1), c.press(), c.back(), c.operate("lead-b-pitch", {.op = Op::Nudge, .delta = 1}), c.operate("lead-a-length", {.op = Op::Nudge, .delta = 1}), c.operate("lead-b-at", {.op = Op::Nudge, .delta = 1});
    }
    {
        Case c(all, "a_choice_among_many", {28, 121, 138}, "Up to 256 are a choice, and others get all of them, and not only a part around the one that is set");
        std::vector<std::string> numbers;
        for (int i = 1; i <= 102; i++) {
            numbers.push_back(std::to_string(i));
        }
        c.r.page({}, [&] { c.r.add(WheelOptions{.label = "Number", .items = numbers, .chosen = 90, .on_change = c.hear("number", "on_change")}); });
        c.own_values();
        c.start();
        c.operate("number", {.op = Op::Choose, .option = "2"});
    }
}

static void tenth_round(Json &all)
{
    a_hand_takes_hold(all);
    left_open_by_the_ninth(all);
}
