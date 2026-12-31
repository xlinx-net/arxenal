#pragma once

// The cases of the catalogue's thirteenth round: included by stage_cases.cpp

static std::string json_of(const std::vector<Said> &all)
{
    Json out;
    out.open('{');
    Recorder::says(out, "says", all);
    return out.out.substr(8);                   // Without {"says":
}

static std::string json_of(const std::vector<EnvelopeStage> &all)
{
    Json out;
    out.open('[');
    for (const EnvelopeStage &one : all) {
        out.open('{');
        Recorder::write_stage(out, one);
        out.close('}');
    }
    out.close(']');
    return out.out;
}

static std::string json_of(const std::vector<DisabledPart> &all)
{
    Json out;
    Recorder::write_parts(out, all);
    return out.out;
}

static void next_button(Case &c)
{
    c.r.add(ButtonOptions{.label = "Next", .on_press = c.hear("next", "on_press")});
}

static void words_of_the_app(Json &all)
{
    {
        Case c(all, "stages_that_are_places", {189, 190, 191, 192}, "A stage can say how long it is as a share of its longest, with steps of its own, and then nobody hears of milliseconds. The app's words belong to the value that they name. After a turn there are none, and others hear that: \"\". They come back as soon as the app has some for where it is, and those of another value count for nothing");
        const auto stages = [](float place, std::vector<Said> says) {
            return std::vector<EnvelopeStage>{{.id = "attack", .level = 1, .fixed = true, .place = place, .steps = 100, .default_place = 0.2f, .time_says = std::move(says)}, {.id = "sustain", .level = 0.7f, .level_says = {{0.7f, "-3 dB"}}}, {.id = "release", .time = 300, .level = 0, .fixed = true}};
        };
        c.r.page({}, [&] { c.r.add(EnvelopeOptions{.label = "Amp", .stages = stages(0.5f, {{0.5f, "80 ms"}}), .on_change = c.hear("amp", "on_change")}), next_button(c); });
        c.own_values();
        c.start();
        const auto say = [&](const std::vector<EnvelopeStage> &to) { c.set("amp", "stages", json_of(to), [&] { c.r.get<Envelope>("amp").set_stages(to); }); };
        c.turn(1), c.press(), c.turn(1), say(stages(0.51f, {{0.5f, "80 ms"}})), say(stages(0.51f, {{0.51f, "86 ms"}})), c.turn(-1);
        c.operate("amp-attack", {.op = Op::Set, .at = 10}), c.operate("amp-sustain", {.op = Op::Nudge, .delta = -10});
        c.call("amp", "set", "\"attack\",0.5,0.7", [&] { c.r.get<Envelope>("amp").set("attack", 0.5f, 0.7f); });
        c.call("amp", "reset", "", [&] { c.r.get<Envelope>("amp").reset(); });
    }
    {
        Case c(all, "a_field_with_words_for_one_axis", {189, 190}, "Each axis has its own ends, steps, unit and words. The one without words keeps the kit's number, and moving one takes no words from the other");
        const auto targets = [](float cutoff, const char *words, float peak) {
            return std::vector<XyTarget>{{.id = "cutoff", .label = "Cutoff", .value = cutoff, .max = 1, .scale = ScaleKind::Even, .steps = 200, .says = {{cutoff, words}}}, {.id = "peak", .label = "Peak", .value = peak, .min = -20, .max = 20, .step = 5, .unit = "dB"}};
        };
        c.r.page({}, [&] { c.r.add(XyFieldOptions{.label = "Filter", .targets = targets(0.445f, "1.2 kHz", 10), .can_choose = false, .on_change = c.hear("filter", "on_change")}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.press(), c.turn(-1);
        c.set("filter", "targets", R"([{"id":"cutoff","label":"Cutoff","value":0.45,"max":1,"scale":"even","steps":200,"says":[{"value":0.45,"text":"1.3 kHz"}]},{"id":"peak","label":"Peak","value":5,"min":-20,"max":20,"step":5,"unit":"dB"}])", [&] { c.r.get<XyField>("filter").set_targets(targets(0.45f, "1.3 kHz", 5)); });
        c.press();
        c.call("filter", "nudge", "2,0", [&] { c.r.get<XyField>("filter").nudge(2, 0); });
    }
    {
        Case c(all, "two_ends_with_words", {189, 190}, "Words for each end. They stay with the end that wasn't moved");
        c.r.page({}, [&] { c.r.add(RangeSliderOptions{.label = "Band", .low = 40, .high = 150, .max = 200, .on_change = c.hear("band", "on_change"), .low_says = {{40, "80 Hz"}}, .high_says = {{150, "3.6 kHz"}}}), next_button(c); });
        c.own_values();
        c.start();
        c.operate("band-low", {.op = Op::Nudge, .delta = 1});
        c.set("band", "low_says", json_of(std::vector<Said>{{41, "82 Hz"}}), [&] { c.r.get<RangeSlider>("band").set_low_says({{41, "82 Hz"}}); });
        c.operate("band-high", {.op = Op::Set, .value = 160});
        c.set("band", "high_says", "[]", [&] { c.r.get<RangeSlider>("band").set_high_says(std::vector<Said>()); });
        c.set("band", "high_says", "null", [&] { c.r.get<RangeSlider>("band").set_high_says({}); });
    }
    {
        Case c(all, "a_strip_without_db", {189, 190, 193, 194}, "With level_steps the level is a place: no dB, no mark at 0 and nothing to put it back to. A pan has the app's ends, and its middle is where the app says");
        c.r.page({}, [&] { c.r.add(MixerStripOptions{.label = "Drums", .level = 0.82f, .min = 0, .max = 1, .level_steps = 200, .pan = 64, .pan_min = 0, .pan_max = 127, .pan_middle = 64, .on_level = c.hear("drums", "on_level"), .on_pan = c.hear("drums", "on_pan"), .level_says = {{0.82f, "-5.9 dB"}}}), next_button(c); });
        c.own_values();
        c.start();
        c.operate("drums-level", {.op = Op::Nudge, .delta = 1}), c.operate("drums-pan", {.op = Op::Nudge, .delta = -4});
        const auto say = [&](std::vector<Said> to) { c.set("drums", "pan_says", json_of(to), [&] { c.r.get<MixerStrip>("drums").set_pan_says(to); }); };
        say({{60, "6% left"}}), say({{61, "5% left"}});
        c.set("drums", "level_says", "null", [&] { c.r.get<MixerStrip>("drums").set_level_says({}); });
    }
    {
        Case c(all, "ends_of_a_pan", {193}, "-1 to 1 by hundredths, and 64 to the left and 63 to the right. It is written as exactly as its step is");
        c.r.page({}, [&] { c.r.add(MixerStripOptions{.label = "A", .pan = -0.3f, .pan_min = -1, .pan_max = 1, .pan_step = 0.01f, .on_pan = c.hear("a", "on_pan")}), c.r.add(MixerStripOptions{.label = "B", .pan = 63, .pan_min = -64, .pan_max = 63, .on_pan = c.hear("b", "on_pan")}), next_button(c); });
        c.own_values();
        c.start();
        c.operate("a-pan", {.op = Op::Set, .value = 0}), c.operate("b-pan", {.op = Op::Nudge, .delta = 1});
    }
    {
        Case c(all, "a_tempo_in_the_apps_words", {189, 190, 195}, "The number may be a place on a scale that only the app knows. So it has no unit, and how long it took to come here isn't worked out from it");
        c.r.page({}, [&] { c.r.add(TransportOptions{.tempo = 60, .slowest = 0, .fastest = 200, .on_tempo = c.hear("player", "on_tempo"), .tempo_says = {{60, "120.0"}}, .position = 1920}), next_button(c); });
        c.own_values();
        c.start();
        c.operate("player-tempo", {.op = Op::Nudge, .delta = 1});
        c.set("player", "tempo_says", json_of(std::vector<Said>{{61, "121.0"}}), [&] { c.r.get<Transport>("player").set_tempo_says({{61, "121.0"}}); });
    }
    {
        Case c(all, "one_control_that_is_a_place", {190, 196}, "`only_says` is the same rule for a control alone. Without it a value that has no words is written as a number. It doesn't matter whether the value or its words are said first. A text for a value a millionth beside it is for it, and one a hundredth beside it isn't");
        c.r.page({}, [&] {
            c.r.add(SliderOptions{.label = "Cutoff", .value = 89, .max = 200, .on_change = c.hear("cutoff", "on_change"), .says = {{89, "5 ms"}}, .only_says = true}), c.r.add(NumberOptions{.label = "Shape", .value = 1, .max = 3, .on_change = c.hear("shape", "on_change"), .says = {{1, "Saw"}}});
            c.r.add(DialOptions{.label = "Depth", .value = 0.3f, .max = 1, .step = 0.01f, .size = 120, .says = {{0.3000002f, "a third"}}, .only_says = true}), c.r.add(FaderOptions{.label = "Mix", .value = 0.3f, .max = 1, .step = 0.01f, .length = 80, .says = {{0.31f, "a third"}}, .only_says = true}), c.r.add(SliderOptions{.label = "None yet", .value = {}, .says = std::vector<Said>(), .only_says = true});
        });
        c.own_values();
        c.start();
        c.operate("cutoff", {.op = Op::Nudge, .delta = 1}), c.operate("shape", {.op = Op::Nudge, .delta = 1});
        c.set("cutoff", "says", json_of(std::vector<Said>{{91, "5.4 ms"}}), [&] { c.r.get<Slider>("cutoff").set_says({{91, "5.4 ms"}}); });
        c.set("cutoff", "value", "91", [&] { c.r.get<Slider>("cutoff").set_value(91); });
    }
    {
        Case c(all, "an_amount_in_the_apps_words", {189, 190, 197}, "The amount of a cell is drawn as a bar, and its words are for others and for who hears it");
        c.r.page({}, [&] { c.r.add(CellOptions{.label = "Echo", .on = true, .amount = 0.5f, .on_change = c.hear("echo", "on_change"), .on_amount = c.hear("echo", "on_amount"), .amount_says = {{0.5f, "-6 dB"}}}), next_button(c); });
        c.own_values();
        c.start();
        c.operate("echo-amount", {.op = Op::Nudge, .delta = 1});
        c.set("echo", "amount_says", json_of(std::vector<Said>{{0.55f, "-5 dB"}}), [&] { c.r.get<Cell>("echo").set_amount_says({{0.55f, "-5 dB"}}); });
    }
    {
        Case c(all, "a_level_with_its_own_steps", {192}, "The level of a stage goes by hundredths, or by as many whole steps as the app has. Then a step of the dial is one of the app's, and none is lost between the two");
        c.r.page({}, [&] { c.r.add(EnvelopeOptions{.label = "Amp", .stages = {{.id = "attack", .level = 1, .fixed = true, .place = 0.3f}, {.id = "sustain", .level = 0.5f, .level_steps = 10}}, .on_change = c.hear("amp", "on_change")}), next_button(c); });
        c.own_values();
        c.start();
        c.operate("amp-sustain", {.op = Op::Nudge, .delta = 1}), c.operate("amp-sustain", {.op = Op::Set, .at = 3}), c.operate("amp-attack", {.op = Op::Nudge, .delta = 1});
    }
}

static void parts_that_are_dim(Json &all)
{
    const auto off = [](Case &c, const char *id, std::vector<DisabledPart> parts) { c.set(id, "disabled_parts", json_of(parts), [&] { c.r.find(id)->set_disabled_parts(parts); }); };
    {
        Case c(all, "one_part_is_dim", {198, 199}, "A part that can't be changed now says so with its reason, and the others go on. The dial passes it by, and a press on a place with several goes to the first that can be changed. Others get no_effect, and the app can still say what it is");
        c.r.page({}, [&] {
            c.r.add(EnvelopeOptions{.label = "Amp", .stages = envelopes::adsr(), .on_change = c.hear("amp", "on_change"), .disabled_parts = {{"attack", "Set by the patch"}, {"nothing"}}});
            c.r.add(RangeSliderOptions{.label = "Band", .low = 20, .high = 60, .on_change = c.hear("band", "on_change"), .disabled_parts = {{"low", "Fixed"}}});
            c.r.add(TransportOptions{.on_stop = c.hear("player", "on_stop"), .tempo = 120, .on_tempo = c.hear("player", "on_tempo"), .disabled_parts = {{"tempo", "Follows the clock"}}});
        });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.press(), c.turn(3), c.press(), c.turn(1), c.press(), c.turn(3);
        c.operate("amp-attack", {.op = Op::Nudge, .delta = 1}), c.operate("band-low", {.op = Op::Set, .value = 30}), c.operate("player-tempo", {.op = Op::Set, .value = 90});
        c.call("player", "set_tempo", "125", [&] { c.r.get<Transport>("player").set_tempo(125); });
        off(c, "player", {});
        c.operate("player-tempo", {.op = Op::Nudge, .delta = 1});
        c.set_both("amp", "disabled", "true", "{\"why_disabled\":\"No sound\"}", [&] { c.r.find("amp")->set_enabled(false, "No sound"); });
        c.set("amp", "disabled", "false", [&] { c.r.find("amp")->set_enabled(true); });
    }
    {
        Case c(all, "a_part_that_is_dim_all_at_once", {198, 199}, "What is held and can't be changed any more lets go, and the dial stays on its component. With all of its parts dim there is nothing to stop at. A tap on a part that is dim does nothing");
        c.r.page({}, [&] { c.r.add(PadOptions{.label = "Head", .x = 10, .y = 20, .on_change = c.hear("head", "on_change")}), c.r.add(WeekdaysOptions{.label = "Alarm", .days = {"monday"}, .on_change = c.hear("alarm", "on_change"), .disabled_parts = {{"monday", "A holiday"}}}); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), off(c, "head", {{"x", "Locked"}}), c.press(), c.turn(1), c.press(), off(c, "head", {{"x", "Locked"}, {"y"}}), c.turn(1), c.press(), c.turn(-3);
        c.operate("alarm-monday", {.op = Op::Flip, .on = false}), c.finger("alarm", 0, true), c.finger("alarm", 0, false), c.finger("alarm", 1, true), c.finger("alarm", 1, false);
    }
    {
        Case c(all, "parts_of_all_the_others", {198, 199}, "The same for a strip, a cell, a time and a colour. A cell whose switch is dim still has its amount. A whole colour is refused if a part that is dim would be another by it");
        c.r.page({}, [&] {
            c.r.add(MixerStripOptions{.label = "Drums", .on_level = c.hear("drums", "on_level"), .on_pan = c.hear("drums", "on_pan"), .on_mute = c.hear("drums", "on_mute"), .disabled_parts = {{"pan", "Mono"}, {"mute"}}});
            c.r.add(CellOptions{.label = "Echo", .on_change = c.hear("echo", "on_change"), .on_amount = c.hear("echo", "on_amount"), .disabled_parts = {{"on", "Always on"}}});
            c.r.add(TimeOptions{.label = "Alarm", .hour = 7, .on_change = c.hear("alarm", "on_change"), .disabled_parts = {{"hour", "Only the minutes"}}});
            c.r.add(ChannelsOptions{.label = "Lamp", .value = "#FF8800", .on_change = c.hear("lamp", "on_change"), .disabled_parts = {{"green", "Broken"}}}), c.r.add(ColorOptions{.label = "Wall", .hue = 30, .on_change = c.hear("wall", "on_change"), .disabled_parts = {{"hue", "Warm only"}}});
        });
        c.own_values();
        c.start();
        c.turn(1), c.turn(1), c.press_down(), c.turn(2), c.press_up(), c.press(), c.turn(1), c.press(), c.turn(1), c.press();
        c.turn(1), c.turn(1), c.press(), c.turn(-1), c.press(), c.turn(1), c.press(), c.turn(1);
        c.operate("lamp-green", {.op = Op::Set, .value = 0}), c.operate("lamp-red", {.op = Op::Set, .option = "#FF0000"}), c.operate("lamp-red", {.op = Op::Set, .option = "#108810"}), c.operate("echo", {.op = Op::Flip, .on = true}), c.operate("drums-pan", {.op = Op::Nudge, .delta = 1});
    }
    {
        Case c(all, "a_reason_from_around_it", {148, 200}, "A control that is disabled by itself and says no reason has that of the card that it is in, if that is disabled for one. Its own goes first");
        c.r.page({}, [&] { c.r.add(CardOptions{.title = "Lamp", .disabled = true, .why_disabled = "The lid is open"}, [&] { c.r.add(SwitchOptions{.label = "Fan", .on_change = NOTHING, .disabled = true}), c.r.add(SwitchOptions{.label = "Light", .on_change = NOTHING, .disabled = true, .why_disabled = "Broken"}), c.r.add(SwitchOptions{.label = "Pump", .on_change = NOTHING}); }), next_button(c); });
        c.own_values();
        c.start();
        c.set("lamp", "disabled", "false", [&] { c.r.find("lamp")->set_enabled(true); });
    }
}

static void without_a_dial(Json &all)
{
    {
        Case c(all, "nothing_to_turn_here", {201, 202}, "A stage without a dial. What was touched last has the focus, and is held if it has a value, and no mark says so: `marked` is false. The first key goes on from there and shows it, and the next touch takes the mark away. `back` doesn't stop at letting go of what nobody sees", Case::NoDial);
        c.r.page({}, [&] { c.r.add(SliderOptions{.label = "Heat", .value = 20, .on_change = c.hear("heat", "on_change")}), c.r.add(ButtonOptions{.label = "Ask", .on_press = c.hear("ask", "on_press")}), c.r.add(SwitchOptions{.label = "Fan", .on_change = c.hear("fan", "on_change")}); });
        c.own_values();
        c.start();
        c.pull("heat", 0.5f, true), c.turn(1), c.press(), c.turn(1), c.finger("fan", 0, true), c.finger("fan", 0, false), c.turn(-1);
        c.finger("ask", 0, true), c.finger("ask", 0, false);
        c.add([&] { c.r.add(DialogOptions{.title = "Sure?", .id = "sure", .buttons = {{.label = "Yes"}}}); });
        c.back();
        c.pull("heat", 0.3f, true), c.back(), c.tap_beside();
    }
    {
        Case c(all, "keys_and_back", {201, 202}, "With keys `back` lets go first, as everywhere, and closes what is open after that", Case::NoDial);
        c.r.page({}, [&] { next_button(c); });
        c.own_values();
        c.start();
        c.add([&] { c.r.add(SheetOptions{.title = "Heat"}, [&] { c.r.add(SliderOptions{.label = "Level", .value = 20, .on_change = c.hear("level", "on_change")}), c.r.add(ButtonOptions{.label = "Done", .on_press = NOTHING}); }); });
        c.turn(1), c.press(), c.turn(1), c.back(), c.pull("level", 0.4f, true), c.back(), c.back();
    }
    {
        Case c(all, "a_colour_that_opens_at_once", {202}, "With a dial the first tap on a colour of a gradient takes it, to be moved, and the second opens it. Without one the first opens it", Case::NoDial);
        c.r.page({}, [&] { c.r.add(GradientFieldOptions{.label = "Sky", .value = "#000000 0%, #FFFFFF 100%", .on_change = c.hear("sky", "on_change")}); });
        c.own_values();
        c.start();
        c.finger("sky", 0, true), c.finger("sky", 0, false), c.back();
    }
}

static void a_hand_ahead_of_the_app(Json &all)
{
    {
        Case c(all, "an_app_that_answers_late", {203, 204}, "While a finger drags it a value goes by the finger, whatever the app says of it: what it says waits. Once the finger is up the last of that counts, unless the app was told of another value since. An app that was told and says nothing agrees, where a component keeps what a person changes");
        c.r.page({}, [&] { c.r.add(SliderOptions{.label = "Heat", .value = 10, .on_change = c.hear("heat", "on_change")}), next_button(c); });
        c.own_values();
        c.start();
        const auto say = [&](const char *to, Maybe value) { c.set("heat", "value", to, [&] { value ? c.r.get<Slider>("heat").set_value(*value) : c.r.get<Slider>("heat").set_unknown(); }); };
        c.pull("heat", 0.4f, false), say("20", 20), c.pull("heat", 0.6f, false), say("40", 40), say("50", 50), c.pull("heat", 0.6f, true);
        c.pull("heat", 0.3f, false), say("60", 60), c.pull("heat", 0.7f, true), say("30", 30);
        c.pull("heat", 0.8f, false), say("null", {}), c.pull("heat", 0.8f, true);
        c.pull("heat", 0.2f, false), say("5", 5);
        c.set("heat", "disabled", "true", [&] { c.r.find("heat")->set_enabled(false); });
        c.pull("heat", 0.9f, true);
    }
    {
        Case c(all, "the_other_end_goes_on", {203}, "Only the part that the finger has waits. What the app says of the other one is so at once");
        c.r.page({}, [&] { c.r.add(RangeSliderOptions{.label = "Band", .low = 0, .high = 90, .on_change = c.hear("band", "on_change")}), next_button(c); });
        c.own_values();
        c.start();
        c.pull("band", 0.3f, false);
        c.call("band", "set", "10,80", [&] { c.r.get<RangeSlider>("band").set(10, 80); });
        c.pull("band", 0.3f, true);
    }
    {
        Case c(all, "a_dial_isnt_ahead", {203}, "A dial says one step more, and not where it is. So what the app says of a value that a dial holds is so at once, and the next turn goes on from there.");
        c.r.page({}, [&] { c.r.add(SliderOptions{.label = "Heat", .value = 10, .on_change = c.hear("heat", "on_change")}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.set("heat", "value", "10", [&] { c.r.get<Slider>("heat").set_value(10); }), c.turn(1), c.back();
    }
}

static void left_from_before(Json &all)
{
    {
        Case c(all, "a_card_nobody_was_told", {180, 205}, "Whoever passes a hand on takes the code of a card that lies face down away (180). It is a card all the same, with a back, and called that. A code that nothing has is a place for a card");
        c.r.page({}, [&] { c.r.add(CardHandOptions{.label = "Hand", .cards = {{"a", "7H"}, {"b", "", false}}, .on_play = c.hear("hand", "on_play")}), c.r.add(PlayingCardOptions{.label = "Trump", .face_up = false, .on_press = NOTHING}), c.r.add(PlayingCardOptions{.label = "Discard", .on_press = NOTHING}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(2), c.press();
    }
    {
        Case c(all, "several_get_longer", {90, 149, 206}, "Several notes that are made longer at once get longer each by itself: as long as there is room for that one. None of them moves, and none keeps the others from it");
        c.r.page({}, [&] { c.r.add(PianoRollOptions{.label = "Lead", .notes = {{"a", 60, 3, 0.5f}, {"b", 62, 1, 0.5f}}, .length = 4, .selected = {"a", "b"}, .tools = true, .on_change = c.hear("lead", "on_change")}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.press(), c.press(), c.turn(4), c.turn(-1), c.press();
    }
}

static void thirteenth_round(Json &all)
{
    words_of_the_app(all);
    parts_that_are_dim(all);
    without_a_dial(all);
    a_hand_ahead_of_the_app(all);
    left_from_before(all);
}
