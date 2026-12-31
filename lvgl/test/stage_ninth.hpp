#pragma once

// The cases of the catalogue's ninth round: included by stage_cases.cpp

static void left_open_by_the_eighth(Json &all)
{
    const auto next = [](Case &c) { c.r.add(ButtonOptions{.label = "Next", .on_press = c.hear("next", "on_press")}); };
    {
        Case c(all, "a_click_asks", {43, 117}, "`click` is what somebody has who has only that: a screen reader, a voice, a switch. It has no length, so it never confirms. It brings a second place, a button that says \"Confirm: Erase\" and has the focus, and a click or a press on that is the yes. No time takes it away, and others see nothing of it. A press that was too short doesn't ask");
        c.r.page({}, [&] { c.r.add(HoldToConfirmOptions{.label = "Erase", .ms = 5000, .on_confirm = c.hear("erase", "on_confirm")}), next(c); });
        c.start();
        c.remember("a"), c.click("erase", 0), c.wait(60000), c.click("erase", 1), c.click("erase", 0), c.press(), c.press(), c.click("erase", 0), c.operate("erase", {.op = Op::Confirm}, "a");
    }
    {
        Case c(all, "a_question_that_goes_away", {43, 102, 117}, "Going elsewhere takes it back, and so do beginning to hold it, something that opens over it, and disabling it. Then the next click asks again");
        c.r.page({}, [&] { c.r.add(HoldToConfirmOptions{.label = "Erase", .ms = 5000, .on_confirm = c.hear("erase", "on_confirm")}), next(c); });
        c.start();
        c.click("erase", 0), c.turn(1), c.click("erase", 0), c.finger("erase", 0, true), c.finger("erase", 0, false), c.click("erase", 0);
        c.add([&] { c.r.add(DialogOptions{.title = "Low battery", .buttons = {{.label = "Ok"}}}); });
        c.back(), c.press(), c.click("erase", 0);
        c.set("erase", "disabled", "true", [&] { c.r.find("erase")->set_enabled(false); });
        c.set("erase", "disabled", "false", [&] { c.r.find("erase")->set_enabled(true); });
        c.click("erase", 1), c.click("erase", 0), c.click("erase", 1);
    }
    {
        Case c(all, "a_click_on_a_slide", {62, 117}, "Who can't slide is asked, too. All else is used by a click as by a tap");
        c.r.page({}, [&] { c.r.add(SlideToConfirmOptions{.label = "Power off", .on_confirm = c.hear("power-off", "on_confirm")}), next(c); });
        c.start();
        c.click("next", 0), c.click("power-off", 0), c.click("power-off", 1), c.click("power-off", 0), c.turn(-1), c.press(), c.turn(10);
    }
    {
        Case c(all, "held_by_a_crown", {21, 43, 117}, "A dial that can't be pressed has a tap beside all controls, and that has no length for what the dial is on: it asks, and the next one is the yes", true);
        c.r.page({}, [&] { c.r.add(HoldToConfirmOptions{.label = "Erase", .ms = 5000, .on_confirm = c.hear("erase", "on_confirm")}), next(c); });
        c.start();
        c.turn(1), c.tap_beside(), c.tap_beside(), c.tap_beside(), c.turn(1);
    }
    {
        Case c(all, "keys_that_are_taken_away", {84, 101, 118}, "A note that sounds is owed its end, also when the keys are gone. That comes as soon as nothing is being deleted any more, with nothing of the keys in it. The same goes for a pad that was held");
        c.r.page({}, [&] {
            c.r.add(KeysOptions{.label = "Keys", .from = 60, .to = 64, .least_octave = 0, .most_octave = 0, .on_note = c.hear("keys", "on_note")});
            c.r.add(CellOptions{.label = "Kick", .momentary = true, .on_hold = c.hear("kick", "on_hold"), .on_press = c.hear("kick", "on_press")}), next(c);
        });
        c.start();
        c.turn(1), c.press_down(), c.remove("keys"), c.press_up(), c.finger("kick", 0, true), c.remove("kick"), c.finger("next", 0, false);
    }
    {
        Case c(all, "slid_off_a_button", {119}, "A finger that lifts beside what it came down on takes that back, as a mouse does. `slide_off` is one that goes 40 pixels above it");
        c.r.page({}, [&] { c.r.add(TextOptions{.text = "Not saved"}), c.r.add(ButtonOptions{.label = "Erase", .on_press = c.hear("erase", "on_press")}), c.r.add(SwitchOptions{.label = "Fan", .on_change = c.hear("fan", "on_change")}); });
        c.start();
        c.slide_off("erase", 0), c.slide_off("fan", 0), c.finger("erase", 0, true), c.finger("erase", 0, false);
    }
    {
        Case c(all, "what_it_is_put_back_to", {120}, "`reset_to` of a toggle and of a choice is what `default_value` is of a range. Others get it as `default`. reset() does it as a person would, and tells nobody if it is so already. What is of the moment says `passing`, and so does a spring: who keeps how a page is leaves that out");
        c.r.page({}, [&] {
            c.r.add(SwitchOptions{.label = "Fan", .on = true, .on_change = c.hear("fan", "on_change"), .reset_to = false});
            c.r.add(SegmentedOptions{.label = "Wave", .choices = {{"", "Sine"}, {"", "Saw"}}, .chosen = 1, .on_change = c.hear("wave", "on_change"), .reset_to = "sine"});
            c.r.add(WheelOptions{.label = "Letter", .items = {"a", "b", "c"}, .on_change = c.hear("letter", "on_change"), .reset_to = "c"});
            c.r.add(ChipOptions{.label = "Sounding", .on_change = NOTHING, .passing = true}), c.r.add(SliderOptions{.label = "Place", .on_change = NOTHING, .passing = true});
            c.r.add(FaderOptions{.label = "Bend", .min = -10, .max = 10, .sprung = true, .on_change = NOTHING});
        });
        c.own_values();
        c.start();
        const auto reset = [&](const char *id, const std::function<void()> &how) { c.call(id, "reset", "", how); };
        reset("fan", [&] { c.r.get<Switch>("fan").reset(); }), reset("fan", [&] { c.r.get<Switch>("fan").reset(); });
        reset("wave", [&] { c.r.get<Segmented>("wave").reset(); }), reset("letter", [&] { c.r.get<Wheel>("letter").reset(); });
    }
    {
        Case c(all, "choosing_from_a_choice", {28, 32, 121}, "Where one of several is what is set, others see a choice: `selected` is its id. `choose` sets one and has to say which. All that a list takes it takes as well. What is only gone through stays a list, and has no `choose`");
        c.r.page({}, [&] { c.r.add(SegmentedOptions{.label = "Wave", .choices = {{"", "Sine"}, {"", "Saw"}}, .on_change = c.hear("wave", "on_change")}); c.r.breadcrumb("Where", {{"", "Home"}, {"", "Hall"}, {"", "Lamp"}}, c.hear("where", "on_change")); });
        c.own_values();
        c.start();
        c.operate("wave", {.op = Op::Choose, .option = "saw"}), c.operate("wave", {.op = Op::Choose}), c.operate("wave", {.op = Op::Choose, .option = "noise"}), c.operate("wave", {.op = Op::Select, .option = "sine"}), c.operate("where", {.op = Op::Choose, .option = "home"}), c.operate("where", {.op = Op::Select, .option = "home"});
        c.set("wave", "choices", "[]", [&] { c.r.get<Segmented>("wave").set_choices({}); });
    }
    {
        Case c(all, "a_value_and_where_the_hand_is", {8, 95, 122}, "Other values were recalled, and with one of them where the control in the hand stands. Said at once, the value is what the app says, and the control begins there: it didn't go past the value on its way. Only one that stands on it has it");
        c.r.page({}, [&] { c.r.add(FaderOptions{.label = "Volume", .value = 70, .pickup = 20, .on_change = c.hear("volume", "on_change")}), next(c); });
        c.own_values();
        c.start();
        const auto both = [&](float value, float at) { c.set_both("volume", "value", number_text(value, 1), "{\"pickup\":" + number_text(at, 1) + "}", [&] { c.r.get<Fader>("volume").set_value(value, at); }); };
        const auto at = [&](float to) { c.set("volume", "pickup", number_text(to, 1), [&, to] { c.r.get<Fader>("volume").control_at(to); }); };
        both(40, 60), at(50), at(39), both(80, 80), at(75);
    }
    {
        Case c(all, "a_finger_with_a_hollow_cap", {95, 122}, "While the control in the hand is another thing than the value, a finger that drags the fader takes that: the value follows from where it is reached. One that lets go before that tells where it left the cap");
        c.r.page({}, [&] { c.r.add(FaderOptions{.label = "Volume", .value = 70, .pickup = 20, .on_change = c.hear("volume", "on_change"), .on_control = c.hear("volume", "on_control")}), next(c); });
        c.own_values();
        c.start();
        c.finger_on_way("volume", 0.2f, 0.4f), c.finger_on_way("volume", 0.9f, 0.8f), c.finger_on_way("volume", 0.8f, 0.6f);
    }
    {
        Case c(all, "a_spring_between_two_steps", {94, 123}, "What it goes back to is exactly what was said, also where no step is, and 0 if nobody said it. A turn goes on from there to the nearest step on that side");
        c.r.page({}, [&] { c.r.add(FaderOptions{.label = "Bend", .value = 0, .min = -7, .max = 7, .step = 2, .sprung = true, .on_change = c.hear("bend", "on_change")}), next(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.turn(1), c.press(), c.press(), c.turn(-1), c.back();
    }
    {
        Case c(all, "a_pad_that_is_only_held", {76, 84, 124}, "It is lit while a hand has it, and others see that it is held. on_press comes when it is let go of, unless its hold was used for something else, which the app says with use_hold(). Others press it, and don't hold it");
        c.r.page({}, [&] { c.r.add(CellOptions{.label = "Verse", .momentary = true, .on_hold = c.hear("verse", "on_hold"), .on_press = c.hear("verse", "on_press")}), next(c); });
        c.start();
        c.finger("verse", 0, true), c.finger("verse", 0, false), c.finger("verse", 0, true);
        c.call("verse", "use_hold", "", [&] { c.r.get<Cell>("verse").use_hold(); });
        c.finger("verse", 0, false), c.press_down(), c.press_up(), c.turn(1), c.operate("verse", {}), c.operate("verse", {.op = Op::Flip, .on = true});
        c.set("verse", "held", "true", [&] { c.r.get<Cell>("verse").set_held(true); });
    }
    {
        Case c(all, "marks_of_an_amount", {71, 76, 124}, "A dial stops on them while it holds the pad. The ending of the amount's id is the app's");
        c.r.page({}, [&] { c.r.add(CellOptions{.label = "Pan", .amount = 0.1f, .two_sided = true, .step = 0.1f, .amount_marks = {{0, "Middle"}}, .amount_reset_to = 0, .amount_ending = "-depth", .on_change = c.hear("pan", "on_change"), .on_amount = c.hear("pan", "on_amount")}), next(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press_down(), c.turn(-3), c.turn(-1), c.press_up(), c.operate("pan-depth", {.op = Op::Nudge, .delta = 3});
        c.call("pan", "reset_amount", "", [&] { c.r.get<Cell>("pan").reset_amount(); });
    }
}

static void surfaces_and_notes(Json &all)
{
    const auto next = [](Case &c) { c.r.add(ButtonOptions{.label = "Next", .on_press = c.hear("next", "on_press")}); };
    {
        Case c(all, "fingers_on_a_keybed", {84, 101, 125}, "Each finger is a note of its own, with a channel of its own. It keeps the note that it began as: to the side it bends, in semitones, and up and down the key it slides. A pressure is there only if the hardware says one. Each ends once, with how fast the finger went up, or 64 where nobody says. What can't be used any more ends all of them. Others have only the octave");
        c.r.page({}, [&] { c.r.add(MpeKeysOptions{.label = "Keys", .from = 48, .to = 72, .on_start = c.hear("keys", "on_start"), .on_move = c.hear("keys", "on_move"), .on_end = c.hear("keys", "on_end"), .on_octave = c.hear("keys", "on_octave")}), next(c); });
        c.own_values();
        c.start();
        const musical::Board board(48, 72);
        const auto exact = [](float x) { return units::rounded(x, 0.0001f); };
        c.touch("keys", "down", {1, exact(board.middle(48)), 0.2f, 0.5f, 0.8f}), c.touch("keys", "down", {2, exact(board.middle(52)), 0.2f, {}, {}});
        c.touch("keys", "move", {1, exact(board.middle(49)), 0.5f, 0.9f}), c.touch("keys", "move", {2, exact(board.middle(60)), 0.2f});
        c.operate("keys-octave", {.op = Op::Nudge, .delta = 1}), c.touch("keys", "up", {.id = 1, .speed = 0.25f}), c.touch("keys", "move", {1, 0.5f, 0.5f}), c.touch("keys", "down", {3, exact(board.middle(48)), 0.1f});
        c.set("keys", "disabled", "true", [&] { c.r.get<MpeKeys>("keys").set_enabled(false); });
        c.touch("keys", "up", {.id = 2});
    }
    {
        Case c(all, "a_keybed_by_dial", {84, 125}, "As the keys of a piano: a key sounds as long as the dial is down on it. Turning meanwhile bends it, a tenth of a semitone with each step");
        c.r.page({}, [&] { c.r.add(MpeKeysOptions{.label = "Keys", .from = 60, .to = 64, .least_octave = 0, .most_octave = 0, .bend_range = 2, .on_start = c.hear("keys", "on_start"), .on_move = c.hear("keys", "on_move"), .on_end = c.hear("keys", "on_end")}), next(c); });
        c.start();
        c.turn(1), c.turn(1), c.press_down(), c.turn(3), c.turn(-1), c.turn(100), c.press_up(), c.turn(1), c.press();
    }
    {
        Case c(all, "what_an_axis_is_for", {8, 24, 126}, "The value is the truth. With another thing on an axis the puck goes to where that one is, and no value changes. Choosing for one axis what the other has swaps them, so that nothing is on both. A press holds x, the next one y. Others have a range for each, with the scale and the unit of what it is for");
        c.r.page({}, [&] { c.r.add(XyFieldOptions{.label = "Timbre", .targets = {{.label = "Cutoff", .value = 1000, .min = 20, .max = 20000, .unit = "Hz", .marks = {{1000, "1k"}}, .scale = ScaleKind::Log, .steps = 40}, {.label = "Drive", .value = 30}, {.label = "Pan", .value = -10, .min = -50, .max = 50}}, .on_change = c.hear("timbre", "on_change"), .on_choose = c.hear("timbre", "on_choose")}), next(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.press(), c.turn(2), c.press();
        c.operate("timbre-y-target", {.option = "pan"}), c.operate("timbre-y", {.op = Op::Set, .value = 20}), c.operate("timbre-x-target", {.option = "pan"}), c.operate("timbre-x-target", {.option = "drive"});
        c.call("timbre", "choose", "\"cutoff\",\"cutoff\"", [&] { c.r.get<XyField>("timbre").choose("cutoff", "cutoff"); });
        c.call("timbre", "nudge", "1,-1", [&] { c.r.get<XyField>("timbre").nudge(1, -1); });
    }
    {
        Case c(all, "a_puck_that_springs_back", {94, 126}, "Both values go back when a hand lets go: to the default, or else to 0");
        c.r.page({}, [&] { c.r.add(XyFieldOptions{.label = "Bend", .targets = {{.id = "pitch", .min = -100, .max = 100}, {.id = "wheel", .value = 20, .default_value = 20}}, .can_choose = false, .sprung = true, .on_change = c.hear("bend", "on_change")}), next(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(5), c.press(), c.turn(5), c.wait(20000), c.press(), c.operate("bend-x", {.op = Op::Set, .value = 30});
    }
    {
        Case c(all, "pads_that_know_how_hard", {84, 91, 127}, "A touch begins and ends once, and stays that of the pad on which it came down. It changes nothing about the pad: that is lit if the app says so. Others see which are lit, and can't press one. By dial a pad is touched as long as it is down, and nobody can say how hard");
        c.r.page({}, [&] { c.r.add(XyzSurfaceOptions{.label = "Kit", .pads = {{.label = "Kick", .note = 36}, {.label = "Snare"}}, .columns = 2, .rows = 1, .on_start = c.hear("kit", "on_start"), .on_move = c.hear("kit", "on_move"), .on_end = c.hear("kit", "on_end")}), next(c); });
        c.surface("kit");
        c.says_chosen();
        c.start();
        c.touch("kit", "down", {1, 0.25f, 0.5f, 0.3f, 0.6f}), c.touch("kit", "down", {2, 0.75f, 0.5f}), c.touch("kit", "move", {1, 0.75f, 0.5f, 1.0f}), c.touch("kit", "up", {.id = 1, .speed = 0.5f});
        c.call("kit", "light", "\"snare\",true", [&] { c.r.get<XyzSurface>("kit").light("snare", true); });
        c.add([&] { c.r.add(DialogOptions{.title = "Low battery", .buttons = {{.label = "Ok"}}}); });
        c.touch("kit", "down", {3, 0.25f, 0.5f}), c.back(), c.turn(1), c.press_down(), c.press_up(), c.operate("kit", {.op = Op::Select, .option = "snare"}), c.operate("kit", {.op = Op::Focus, .index = 1});
    }
    {
        Case c(all, "a_surface_and_its_modes", {28, 121, 127}, "What it is now is a choice to others, among those that the app allows. Another one ends all touches. Its faders are ranges, and a finger on one sets it. The app hears of the touch as well");
        c.r.page({}, [&] { c.r.add(XyzSurfaceOptions{.label = "Pad", .modes = {SurfaceMode::Pads, SurfaceMode::Faders, SurfaceMode::Free}, .columns = 2, .rows = 1, .faders = {{.label = "Hall", .value = 0.5f}, {.label = "Echo"}}, .on_end = c.hear("pad", "on_end"), .on_fader = c.hear("pad", "on_fader"), .on_mode = c.hear("pad", "on_mode")}), next(c); });
        c.surface("pad");
        c.own_values();
        c.start();
        c.turn(1), c.touch("pad", "down", {1, 0.25f, 0.5f}), c.operate("pad-mode", {.op = Op::Choose, .option = "faders"}), c.operate("pad-mode", {.op = Op::Choose, .option = "drums"});
        c.touch("pad", "down", {1, 0.75f, 0.25f}), c.touch("pad", "up", {.id = 1}), c.press(), c.turn(3), c.press(), c.operate("pad-hall", {.op = Op::Set, .value = 1}), c.operate("pad-hall", {.op = Op::Nudge, .delta = 1});
        c.operate("pad-mode", {.op = Op::Choose, .option = "free"}), c.turn(1);
    }
}

static void an_editor_of_notes(Json &all)
{
    const auto next = [](Case &c) { c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); };
    const std::vector<RollNote> some = {{"a", 60, 0, 1}, {"b", 62, 1, 1, 80}, {"c", 64, 2, 1}};
    {
        Case c(all, "several_notes_at_once", {23, 90, 128}, "With `tools` the buttons come after the place that adds a note. While several are selected a press selects a note or leaves it. After that a press takes one, and those that are selected go with it, as far as the first of them can. on_change tells each step of that, and on_edit all of it once, when it is let go of: what was before, and what is after, by the ids");
        c.r.page({}, [&] { c.r.add(PianoRollOptions{.label = "Lead", .notes = some, .length = 4, .snap = 0.5f, .velocities = true, .tools = true, .on_change = c.hear("lead", "on_change"), .on_edit = c.hear("lead", "on_edit"), .on_select = c.hear("lead", "on_select")}), next(c); });
        c.own_values();
        c.says_chosen();
        c.start();
        c.turn(1), c.turn(4), c.press(), c.turn(-4), c.press(), c.turn(1), c.press(), c.turn(3), c.press(), c.turn(-3), c.press(), c.turn(3), c.press(), c.turn(2), c.press(), c.press(), c.turn(-10), c.press();
        c.turn(3), c.press(), c.turn(-3), c.turn(1), c.press(), c.back(), c.turn(3), c.turn(1), c.press(), c.turn(2);
    }
    {
        Case c(all, "notes_by_their_ids", {23, 48, 61, 128}, "Others name the notes that they mean, any number of them, and all of it is done or nothing. With a sign it is so much more or less. A note that is gone by now is an unknown option. Each is one edit");
        c.r.page({}, [&] { c.r.add(PianoRollOptions{.label = "Lead", .notes = some, .length = 4, .snap = 0.5f, .tools = true, .on_change = c.hear("lead", "on_change"), .on_edit = c.hear("lead", "on_edit")}), next(c); });
        c.own_values();
        c.start();
        const auto say = [&](const char *what, const char *option) { c.operate(std::string("lead-") + what, {.option = option}); };
        say("change", "a b: at +0.5, note -2"), say("change", "c: note C#3, velocity 90"), say("change", "a b: at 1"), say("change", "a nobody: at +1"), say("change", "a b: length 0.5"), say("change", "a:"), say("split", "c"), say("split", "c at 3.5"), say("remove", "a c"), say("remove", "a b"), say("add", "D3 1 1 70"), say("change", "b: at -99");
    }
    {
        Case c(all, "how_close_a_roll_is", {27, 128}, "How close it is in time and in pitch are two buttons to hold and turn, and ranges to others, of the moment. The dial brings the note that it goes to into view, and tells the app what shows by then");
        c.r.page({}, [&] { c.r.add(PianoRollOptions{.label = "Lead", .notes = {{"a", 50, 0, 1}, {"b", 70, 14, 1}}, .length = 16, .snap = 1, .tools = true, .on_change = c.hear("lead", "on_change"), .on_view = c.hear("lead", "on_view")}), next(c); });
        c.own_values();
        c.start();
        c.operate("lead-zoom", {.op = Op::Set, .value = 4}), c.operate("lead-zoom-notes", {.op = Op::Nudge, .delta = 2}), c.turn(1), c.turn(1), c.turn(5), c.press(), c.turn(-8);
        c.call("lead", "set_view", "2,4,1,48", [&] { c.r.get<PianoRoll>("lead").set_view(2, 4, 1, 48); });
    }
}

static void cards_in_a_hand(Json &all)
{
    const auto next = [](Case &c) { c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); };
    {
        Case c(all, "a_hand_to_play_from", {23, 91, 129}, "The dial goes from card to card, and a press plays one: the app hears its id, and takes it out of the hand itself. The dial stays on its card. One that somebody plays when it is gone by now is an unknown option, and never the one that is in its place. Which card lies face down nobody hears");
        c.r.page({}, [&] { c.r.add(CardHandOptions{.label = "Hand", .cards = {{"k1", "QH"}, {"k2", "9S"}, {"k3", "6D", false}}, .on_play = c.hear("hand", "on_play")}), next(c); });
        c.start();
        c.turn(1), c.turn(1), c.press();
        c.set("hand", "cards", R"([{"id":"k1","card":"QH"},{"id":"k3","card":"6D","face_up":false}])", [&] { c.r.get<CardHand>("hand").set_cards({{"k1", "QH"}, {"k3", "6D", false}}); });
        c.operate("hand", {.op = Op::Select, .option = "k2"}), c.operate("hand", {.op = Op::Select, .option = "k1"}), c.turn(-1);
        c.set("hand", "cards", R"([{"id":"k9","card":"JOKER"},{"id":"k1","card":"QH"}])", [&] { c.r.get<CardHand>("hand").set_cards({{"k9", "JOKER"}, {"k1", "QH"}}); });
        c.operate("hand", {.op = Op::Move, .delta = -1}), c.press();
    }
    {
        Case c(all, "cards_that_are_picked", {16, 23, 49, 129}, "With `picks` a press picks a card or puts it back. Others say which of the two they mean: selecting one that is picked already leaves it so. No more than `most` can be picked");
        c.r.page({}, [&] { c.r.add(CardHandOptions{.label = "Hand", .cards = {{"", "2S"}, {"", "3S"}, {"", "4S"}}, .fan = false, .picks = true, .most = 2, .on_pick = c.hear("hand", "on_pick")}), next(c); });
        c.own_values();
        c.says_chosen();
        c.start();
        c.turn(1), c.press(), c.turn(2), c.press(), c.turn(-1), c.press(), c.operate("hand", {.op = Op::Select, .option = "card-1"}), c.operate("hand", {.op = Op::Select, .option = "card-2"}), c.operate("hand-put-back", {.option = "card-1"}), c.operate("hand-put-back", {.option = "card-1"}), c.press(), c.operate("hand-put-back", {});
    }
    {
        Case c(all, "a_hand_without_ids", {23, 61, 129}, "Cards that the app gives no ids get some that say nothing about them. The others keep theirs when one is played, so what was meant for one never reaches the next");
        c.r.page({}, [&] { c.r.add(CardHandOptions{.label = "Hand", .cards = {{"", "2S"}, {"", "3S"}, {"", "4S"}}, .on_play = c.hear("hand", "on_play")}), next(c); });
        c.start();
        c.turn(1), c.turn(2), c.operate("hand", {.op = Op::Select, .option = "card-2"});
        c.set("hand", "cards", R"([{"card":"2S"},{"card":"4S"},{"card":"KH"}])", [&] { c.r.get<CardHand>("hand").set_cards({{"", "2S"}, {"", "4S"}, {"", "KH"}}); });
        c.operate("hand", {.op = Op::Select, .option = "card-2"}), c.operate("hand", {.op = Op::Select, .option = "card-3"}), c.press();
    }
    {
        Case c(all, "a_pile_and_a_card", {129}, "What is on top of a pile that lies face down nobody hears. An empty one is a place that can be pressed, too");
        c.r.page({}, [&] { c.r.add(CardPileOptions{.label = "Stock", .count = 2, .top = "AS", .on_press = c.hear("stock", "on_press")}), c.r.add(PlayingCardOptions{.card = "KD", .label = "Trump", .on_press = c.hear("trump", "on_press")}); });
        c.start();
        c.turn(1), c.press();
        c.call("stock", "set", "1,\"AS\",true", [&] { c.r.get<CardPile>("stock").set(1, "AS", true); });
        c.call("stock", "set", "0,\"\",false", [&] { c.r.get<CardPile>("stock").set(0, "", false); });
        c.press(), c.operate("trump", {});
        c.call("trump", "set_card", "\"KD\",false", [&] { c.r.get<PlayingCard>("trump").set_card("KD", false); });
    }
}

static void ninth_round(Json &all)
{
    left_open_by_the_eighth(all);
    surfaces_and_notes(all);
    an_editor_of_notes(all);
    cards_in_a_hand(all);
}
