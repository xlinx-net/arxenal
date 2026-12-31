#pragma once

// The cases of the catalogue's fourteenth round: included by stage_cases.cpp

static void set_off(Case &c, const char *id, const std::vector<DisabledPart> &parts)
{
    c.set(id, "disabled_parts", json_of(parts), [&] { c.r.find(id)->set_disabled_parts(parts); });
}

static void a_finger_that_ends(Json &all)
{
    {
        Case c(all, "a_control_that_goes_under_a_finger", {118, 235}, "The app takes away what a finger is on, such as a fader that it puts a dial in place of. The finger is lost, and nothing is held. What is gone tells nobody anything: no other value, and not that a spring goes back. Only what began has its end, such as a hold. The finger does nothing more until it comes down anew");
        c.r.page({}, [&] {
            c.r.add(SliderOptions{.label = "Heat", .value = 10, .on_change = c.hear("heat", "on_change")}), c.r.add(DialOptions{.label = "Bend", .value = 0, .min = -60, .max = 60, .size = 200, .sprung = true, .on_change = c.hear("bend", "on_change")});
            c.r.add(CellOptions{.label = "Kick", .on_change = c.hear("kick", "on_change"), .on_hold = c.hear("kick", "on_hold")}), next_button(c);
        });
        c.own_values();
        c.start();
        c.pull("heat", 0.5f, false), c.set("heat", "value", "30", [&] { c.r.get<Slider>("heat").set_value(30); }), c.remove("heat"), c.lift();
        c.point("bend", {0.5f, 0.03f}, std::pair(0.97f, 0.5f), false), c.remove("bend"), c.lift();
        c.finger("kick", 0, true), c.remove("kick"), c.lift(), c.finger("next", 0, true), c.finger("next", 0, false);
    }
    {
        Case c(all, "a_finger_that_is_taken_away", {102, 203, 236}, "The system takes the finger, for a gesture of its own. It is as if something had covered the control: a value stays what it was then, what the app has said meanwhile counts, a spring goes back, and what is decided only at the end isn't done");
        c.r.page({}, [&] {
            c.r.add(SliderOptions{.label = "Heat", .value = 10, .on_change = c.hear("heat", "on_change")}), c.r.add(DialOptions{.label = "Bend", .value = 0, .min = -60, .max = 60, .size = 200, .sprung = true, .on_change = c.hear("bend", "on_change")});
            c.r.add(SlideToConfirmOptions{.label = "Erase", .on_confirm = c.hear("erase", "on_confirm")});
        });
        c.own_values(), c.slide("erase");
        c.start();
        c.pull("heat", 0.5f, false), c.lost(), c.pull("heat", 0.7f, false), c.set("heat", "value", "30", [&] { c.r.get<Slider>("heat").set_value(30); }), c.lost();
        c.point("bend", {0.5f, 0.03f}, std::pair(0.97f, 0.5f), false), c.lost();
        c.pull("erase", 0.6f, false), c.lost();
    }
    {
        Case c(all, "a_part_that_goes_dim_under_a_finger", {198, 203, 237}, "The finger hasn't that part any more, so what the app said of it is so at once. The finger doesn't take what is beside it instead: if it had nothing else it is lost, until it comes down anew. A finger that is for two values goes on with the other one, which is held then");
        c.r.page({}, [&] { c.r.add(RangeSliderOptions{.label = "Band", .low = 0, .high = 90, .on_change = c.hear("band", "on_change")}), c.r.add(PadOptions{.label = "Head", .x = 5, .y = 5, .min_x = 0, .max_x = 10, .min_y = 0, .max_y = 10, .on_change = c.hear("head", "on_change")}), next_button(c); });
        c.own_values();
        c.start();
        c.pull("band", 0.3f, false), c.call("band", "set", "10,80", [&] { c.r.get<RangeSlider>("band").set(10, 80); }), set_off(c, "band", {{"low", "Fixed"}}), c.pull("band", 0.6f, false), c.lift();
        c.point("head", {0.5f, 0.7f}, std::pair(1.0f, 1.0f), false), c.call("head", "set", "2,2", [&] { c.r.get<Pad>("head").set(2, 2); }), set_off(c, "head", {{"x", "Locked"}}), c.point("head", {1, 1}, std::pair(0.0f, 0.0f), true);
    }
    {
        Case c(all, "dragged_with_a_mouse", {211, 238}, "What a mouse drags is held, and has no mark of the dial: `marked` is false. The next turn goes on from there and shows it. A click leaves the mark, as it chose what the dial is for");
        c.r.page({}, [&] { c.r.add(DialOptions{.label = "Mix", .value = 20, .size = 200, .on_change = c.hear("mix", "on_change")}), next_button(c); });
        c.own_values(), c.marks();
        c.start();
        c.point("mix", {0.5f, 0.03f}, std::pair(0.97f, 0.5f), true, true), c.turn(1), c.point("mix", {0.5f, 0.03f}, std::pair(0.97f, 0.5f), true, true), c.point("next", {0.5f, 0.5f}, {}, true, true), c.point("mix", {0.5f, 0.03f}, std::pair(0.97f, 0.5f));
    }
    {
        Case c(all, "a_field_where_nothing_turns", {201, 239}, "On a stage without a dial what letters go into shows that it has the focus after a touch, as somebody who types has to see where. What else was touched doesn't", Case::NoDial);
        c.r.page({}, [&] { c.r.add(Ipv4Options{.label = "Address", .value = "192.168.1.5", .on_change = c.hear("address", "on_change")}), c.r.add(SliderOptions{.label = "Heat", .value = 20, .on_change = c.hear("heat", "on_change")}); });
        c.own_values();
        c.start();
        c.finger("address", 1, true), c.finger("address", 1, false), c.key("address", "type", "\"7\"", [&] { c.r.get<Ipv4Field>("address").enter("7"); }), c.pull("heat", 0.5f, true);
    }
}

static void what_a_hand_has(Json &all)
{
    {
        Case c(all, "an_amount_before_it_is_turned", {124, 203, 233}, "The amount of a pad goes by the hand from the first step that this turns, and not from the moment that it holds the pad: who has turned nothing has nothing. Until then the app's word is so at once");
        c.r.page({}, [&] { c.r.add(CellOptions{.label = "Echo", .amount = 0.5f, .on_change = c.hear("echo", "on_change"), .on_amount = c.hear("echo", "on_amount")}), next_button(c); });
        c.own_values();
        c.start();
        const auto say = [&](const char *with, float amount) { c.call("echo", "set", with, [&] { c.r.get<Cell>("echo").set(false, amount); }); };
        c.turn(1), c.press_down(), say("false,0.2", 0.2f), c.turn(1), say("false,0.8", 0.8f), c.press_up();
        c.press_down(), say("false,0.4", 0.4f), c.press_up();
    }
    {
        Case c(all, "an_order_in_a_hand", {203, 247}, "A list whose rows a finger moves waits as a whole, as its order is one thing: also for a row that the finger hasn't, and for one that is new. What the app says before it is told of an order is dropped with that, and what it says after counts once the finger is up");
        c.r.page({}, [&] { c.r.add(ReorderListOptions{.id = "queue", .items = {{"a", "One"}, {"b", "Two"}, {"c", "Three"}}, .on_change = c.hear("queue", "on_change")}), next_button(c); });
        c.own_values();
        c.start();
        const auto say = [&](const char *to, const std::vector<Choice> &items) { c.set("queue", "items", to, [&] { c.r.get<ReorderList>("queue").set_items(items); }); };
        const float first = 1.0f / 6;
        c.point("queue", {0.97f, first}, std::pair(0.97f, 0.5f), false), say(R"([{"id":"c","label":"Three"},{"id":"a","label":"One"}])", {{"c", "Three"}, {"a", "One"}}), c.point("queue", {0.97f, 0.5f}, std::pair(0.97f, 1 - first), false);
        say(R"([{"id":"d","label":"Four"},{"id":"a","label":"One"}])", {{"d", "Four"}, {"a", "One"}}), c.lift();
    }
    {
        Case c(all, "a_view_in_a_hand", {203, 250}, "A finger beside the notes of a roll with tools moves what is seen of it. That is a part of its own: what the app says of the view waits, such as one that follows what plays, and what it says of the notes is so at once");
        c.r.page({}, [&] { c.r.add(PianoRollOptions{.label = "Lead", .notes = {{"a", 72, 0, 1}}, .from = 48, .to = 72, .length = 8, .zoom = 2, .view = 2, .tools = true, .on_change = c.hear("lead", "on_change"), .on_view = c.hear("lead", "on_view")}), next_button(c); });
        c.own_values();
        c.start();
        c.point("lead", {0.6f, 0.5f}, std::pair(0.35f, 0.5f), false), c.call("lead", "set_view", "2,0,1,48", [&] { c.r.get<PianoRoll>("lead").set_view(2, 0, 1, 48); });
        c.set("lead", "notes", R"([{"id":"a","note":72,"at":1,"length":1}])", [&] { c.r.get<PianoRoll>("lead").set_notes({{"a", 72, 1, 1}}); }), c.point("lead", {0.35f, 0.5f}, std::pair(0.6f, 0.5f), false);
        c.call("lead", "set_view", "2,0,1,48", [&] { c.r.get<PianoRoll>("lead").set_view(2, 0, 1, 48); }), c.lift();
    }
    {
        Case c(all, "one_way_of_a_square", {199, 245}, "A finger on the square of a colour picker, of which one way is dim, has the other way, and the dial goes on with that. A press of the dial begins with the first part that can be changed, which is the hue");
        c.r.page({}, [&] { c.r.add(ColorOptions{.label = "Wall", .hue = 30, .light = 50, .on_change = c.hear("wall", "on_change"), .saturation = 80, .layout = ColorLayout::Square, .disabled_parts = {{"saturation", "Fixed"}}}); });
        c.own_values();
        c.start();
        c.finger("wall", 0, true), c.finger("wall", 0, false), c.turn(1), c.press(), c.press(), c.turn(1);
    }
    {
        Case c(all, "only_where_it_is_drawn", {254}, "With lets_through a finger beside the ring of a dial, however near to its edge, or beside the cards of a hand, isn't for them. Here nothing else is behind, so it is a tap beside all controls, which lets go of what is held. On the ring and on a card all is as ever, and so it is for the dial");
        c.r.page({}, [&] {
            c.r.add(SliderOptions{.label = "Heat", .value = 20, .on_change = c.hear("heat", "on_change")}), c.r.add(DialOptions{.label = "Mix", .value = 20, .size = 200, .lets_through = true, .on_change = c.hear("mix", "on_change")});
            c.r.add(CardHandOptions{.label = "Hand", .cards = {{"a", "7H"}, {"b", "QS"}}, .size = 60, .lets_through = true, .on_play = c.hear("hand", "on_play")});
        });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.point("mix", {0.5f, 0.5f}), c.press(), c.point("mix", {0.03f, 0.03f}), c.press(), c.point("mix", {0.13f, 0.13f}), c.point("mix", {0.5f, 0.5f}, std::pair(0.97f, 0.5f)), c.point("mix", {0.5f, 0.03f}), c.press(), c.turn(1), c.press(), c.turn(1), c.point("mix", {0.5f, 0.5f});
        c.point("hand", {0.03f, 0.6f}), c.finger("hand", 1, true), c.finger("hand", 1, false), c.press();
    }
}

static void what_a_transport_has(Json &all)
{
    {
        Case c(all, "parts_of_a_transport", {198, 231, 232}, "Its parts are called what their ids end with: `loop-from`, and not `loop_from`, which it hasn't. The button to tap the tempo has no name, as it is another way to set that: the dial passes it by while the tempo can't be changed");
        c.r.page({}, [&] { c.r.add(TransportOptions{.tempo = 100, .on_tempo = c.hear("player", "on_tempo"), .clock = [] { return static_cast<int64_t>(0); }, .loop_from = 0, .loop_to = 3840, .on_loop_ends = c.hear("player", "on_loop_ends"), .disabled_parts = {{"tempo", "Follows the clock"}, {"loop-from", "It begins with the song"}, {"loop_to"}}}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.turn(1), c.turn(1), c.turn(-1);
        c.operate("player-loop-from", {.op = Op::Nudge, .delta = 1}), c.operate("player-loop-to", {.op = Op::Nudge, .delta = 1});
        c.finger("player", 2, true), c.finger("player", 2, false);
        set_off(c, "player", {});
        c.turn(-1), c.turn(-1);
    }
    {
        Case c(all, "a_tempo_from_nothing", {195, 242}, "Quarters in a minute are 1 at least, whatever `slowest` says. With the app's words the number is its own and may be 0. If the words are taken away it is 1 again, and nobody is told");
        c.r.page({}, [&] { c.r.add(TransportOptions{.tempo = 0, .slowest = 0, .fastest = 200, .on_tempo = c.hear("player", "on_tempo")}), next_button(c); });
        c.own_values();
        c.start();
        const std::vector<Said> words = {{0, "20.0"}, {1, "20.1"}};
        c.set("player", "tempo_says", json_of(words), [&] { c.r.get<Transport>("player").set_tempo_says(words); }), c.operate("player-tempo", {.op = Op::Nudge, .delta = -1}), c.operate("player-tempo", {.op = Op::Nudge, .delta = -1});
        c.set("player", "tempo_says", "null", [&] { c.r.get<Transport>("player").set_tempo_says({}); });
    }
    {
        Case c(all, "words_beyond_an_end", {190, 241}, "A value beyond an end is that end, and so is that of a text: an app that says 120 with \"far\", where 100 is the end, has said one pair and gets both. Of two texts for one value the first counts");
        c.r.page({}, [&] { c.r.add(SliderOptions{.label = "Reach", .value = 120, .on_change = c.hear("reach", "on_change"), .says = {{120, "far"}, {100, "nearly"}, {-1, "none"}}, .only_says = true}), c.r.add(TransportOptions{.tempo = 400, .on_tempo = c.hear("player", "on_tempo"), .tempo_says = {{400, "as fast as it goes"}}}), next_button(c); });
        c.own_values();
        c.start();
        c.operate("reach", {.op = Op::Set, .value = 0}), c.operate("reach", {.op = Op::Set, .value = 50});
        c.set("reach", "value", "-40", [&] { c.r.get<Slider>("reach").set_value(-40); });
    }
    {
        Case c(all, "one_that_cant_be_pressed", {124, 198, 234}, "`on` of a pad is what a press is for. So one that is momentary, which has nothing else, can't be pressed or held while that is dim, by nobody. One that is held then lets go, and wasn't pressed");
        c.r.page({}, [&] { c.r.add(CellOptions{.label = "Kick", .momentary = true, .on_hold = c.hear("kick", "on_hold"), .on_press = c.hear("kick", "on_press"), .disabled_parts = {{"on", "No sound"}}}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.finger("kick", 0, true), c.finger("kick", 0, false), c.operate("kick", {});
        set_off(c, "kick", {}), c.turn(-1), c.press_down(), set_off(c, "kick", {{"on"}}), c.press_up(), set_off(c, "kick", {}), c.finger("kick", 0, true), set_off(c, "kick", {{"on"}}), c.finger("kick", 0, false);
    }
}

static void a_mark_from_elsewhere(Json &all)
{
    const auto mark = [](Case &c, const char *id, const char *part, bool held) {
        c.set_both(id, "marked_part", Json::quoted(part), held ? "{\"marked_part_held\":true}" : "{\"marked_part_held\":false}", [&] { c.r.find(id)->set_marked_part(part, held); });
    };
    {
        Case c(all, "a_part_that_somebody_else_marks", {256}, "Who has the dial itself says which part of a component it is on, and whether it is held. `marks` is what is drawn of that. The stage knows nothing of it: its focus and what it holds stay, nobody is told, no value is another, and others notice nothing. A part that isn't there has no mark, and an empty one takes it away", Case::NoDial);
        c.r.page({}, [&] {
            c.r.add(EnvelopeOptions{.label = "Amp", .stages = envelopes::adsr(), .on_change = c.hear("amp", "on_change"), .marked_part = "attack"}), c.r.add(PadOptions{.label = "Head", .on_change = c.hear("head", "on_change")});
            c.r.add(CellOptions{.label = "Echo", .on_change = c.hear("echo", "on_change"), .on_amount = c.hear("echo", "on_amount"), .on_hold = c.hear("echo", "on_hold")}), next_button(c);
        });
        c.own_values();
        c.start();
        c.quiet();
        mark(c, "amp", "sustain", true), mark(c, "amp", "", false), mark(c, "head", "y", false), mark(c, "head", "x", true), mark(c, "echo", "amount", true), mark(c, "echo", "on", false), mark(c, "head", "depth", true);
        c.finger("next", 0, true), c.finger("next", 0, false);
    }
    {
        Case c(all, "marked_and_turned", {256}, "On a stage that has a dial of its own that goes on as ever, and doesn't come to the part that is marked. A part that is dim can have the mark, too", Case::TurnsOnly);
        c.r.page({}, [&] { c.r.add(TransportOptions{.on_stop = c.hear("player", "on_stop"), .tempo = 100, .on_tempo = c.hear("player", "on_tempo"), .loop_from = 0, .loop_to = 3840, .on_loop_ends = c.hear("player", "on_loop_ends"), .disabled_parts = {{"tempo", "Follows the clock"}}, .marked_part = "tempo", .marked_part_held = true}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.turn(1), mark(c, "player", "loop-to", false), c.turn(1);
    }
}

static void fourteenth_round(Json &all)
{
    a_finger_that_ends(all);
    what_a_hand_has(all);
    what_a_transport_has(all);
    a_mark_from_elsewhere(all);
}
