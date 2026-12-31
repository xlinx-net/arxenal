#pragma once

// The cases of the catalogue's fifteenth round: included by stage_cases.cpp

static std::string json_of(const std::vector<PartName> &all)
{
    std::string json;
    for (const PartName &one : all) {
        json += (json.empty() ? "{\"part\":" : ",{\"part\":") + Json::quoted(one.part) + (one.name.empty() ? "" : ",\"name\":" + Json::quoted(one.name)) + (one.letter.empty() ? "" : ",\"letter\":" + Json::quoted(one.letter)) + "}";
    }
    return "[" + json + "]";
}

static void type(Case &c, const char *id, const std::vector<const char *> &letters)
{
    for (const char *letter : letters) {
        c.key(id, "type", Json::quoted(letter), [&] { c.r.get<Field>(id).enter(letter); });
    }
}

static void done_with_it(Json &all)
{
    {
        Case c(all, "done_with_an_address", {274, 275, 276}, "Each step is told as before. That a person is done is told once the focus goes elsewhere, and only if something is another than when it came. Not when a part lets go, as the next one may follow: 192.168.1.16 on the way to 192.168.2.16 is another device's address");
        c.r.page({}, [&] { c.r.add(Ipv4Options{.label = "Gateway", .value = "192.168.1.5", .on_change = c.hear("gateway", "on_change"), .on_done = c.hear("gateway", "on_done")}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.turn(3), c.press(), c.turn(11), c.press(), c.turn(-1), c.press(), c.turn(1), c.press(), c.turn(2);
        c.turn(-1), c.turn(1), c.turn(-1), c.press(), c.turn(1), c.turn(-1), c.press(), c.turn(1), c.turn(-1), c.press(), c.turn(1), c.finger("next", 0, true), c.finger("next", 0, false);
    }
    {
        Case c(all, "done_by_enter", {274, 276}, "Enter on a keyboard that is really there says it while a part is held, also where nothing is another: somebody means it. What won't do is told to nobody, and stays held. While nothing is held Enter is a press");
        c.r.page({}, [&] { c.r.add(Ipv4Options{.label = "Gateway", .value = "192.168.1.5", .kind = Ipv4Kind::Private, .on_change = c.hear("gateway", "on_change"), .on_done = c.hear("gateway", "on_done")}), next_button(c); });
        c.own_values();
        c.start();
        c.tab(), type(c, "gateway", {"1", "0", ".", "0", ".", "0", ".", "7"}), c.enter(), c.enter(), c.enter();
        c.turn(-3), type(c, "gateway", {"8"}), c.enter(), c.tab(), c.finger("next", 0, true), c.finger("next", 0, false);
    }
    {
        Case c(all, "done_while_it_goes_away", {235, 276}, "What is disabled under somebody isn't done with, and what is gone tells nobody anything");
        c.r.page({}, [&] { c.r.add(PortOptions{.label = "Port", .value = 8080, .on_change = c.hear("port", "on_change"), .on_done = c.hear("port", "on_done")}), c.r.add(DurationFieldOptions{.label = "Sleep", .value = 5400, .on_change = c.hear("sleep", "on_change"), .on_done = c.hear("sleep", "on_done")}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.turn(4), c.press(), c.turn(3);
        c.set("port", "disabled", "true", [&] { c.r.find("port")->set_enabled(false); });
        c.turn(1), c.press(), c.turn(1), c.remove("sleep"), c.turn(1);
    }
    {
        Case c(all, "done_said_by_others", {275}, "Who gives all of it at once has said it, also if it is so already. A part that is turned from outside says nothing of being done");
        c.r.page({}, [&] {
            c.r.add(Ipv4Options{.label = "Gateway", .value = "192.168.1.5", .on_change = c.hear("gateway", "on_change"), .on_done = c.hear("gateway", "on_done")}), c.r.add(PortOptions{.label = "Port", .on_change = c.hear("port", "on_change"), .on_done = c.hear("port", "on_done")});
            c.r.add(ColorWellOptions{.label = "Lamp", .on_change = c.hear("lamp", "on_change"), .on_done = c.hear("lamp", "on_done")}), c.r.add(DatePickerOptions{.label = "Day", .value = "2026-12-30", .on_change = c.hear("day", "on_change"), .on_done = c.hear("day", "on_done")});
        });
        c.own_values();
        c.start();
        c.operate("gateway", {.op = Op::Set, .option = "10.0.0.1"}), c.operate("gateway", {.op = Op::Set, .option = "10.0.0.1"}), c.operate("gateway", {.op = Op::Set, .option = "10.0.0"}), c.operate("gateway-part-4", {.op = Op::Nudge, .delta = 1});
        c.operate("port", {.op = Op::Set, .value = 443}), c.operate("port", {.op = Op::Nudge, .delta = 1}), c.operate("lamp", {.op = Op::Set, .option = "#ff8800"}), c.operate("day", {.op = Op::Set, .option = "2026-12-31"});
    }
    {
        Case c(all, "done_and_what_the_app_says", {275}, "An app that says back what it was told changes nothing about it. One that says another value has put that in place of what the person did, and there is nothing to be done with");
        c.r.page({}, [&] { c.r.add(DateFieldOptions{.label = "Day", .value = "2026-12-28", .on_change = c.hear("day", "on_change"), .on_done = c.hear("day", "on_done")}), next_button(c); });
        c.start();
        const auto say = [&](const char *text) { c.set("day", "value", Json::quoted(text), [&] { c.r.get<DateField>("day").hold_value(text); }); };
        c.turn(1), c.press(), c.turn(1), say("2026-12-29"), c.press(), c.turn(3), c.turn(-3), c.press(), c.turn(1), say("2027-01-01"), c.press(), c.turn(3);
    }
    {
        Case c(all, "done_with_what_opens", {274}, "A well is done with once its picker closes with another colour in it, however that is. Wheels are done with once the focus leaves all of them, and not on the way from one to the next");
        c.r.page({}, [&] {
            c.r.add(ColorWellOptions{.label = "Lamp", .value = "#ff0000", .on_change = c.hear("lamp", "on_change"), .on_done = c.hear("lamp", "on_done")}), c.r.add(DatePickerOptions{.label = "Day", .value = "2026-12-30", .on_change = c.hear("day", "on_change"), .on_done = c.hear("day", "on_done")}), next_button(c);
        });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.back(), c.back(), c.press(), c.turn(30), c.back(), c.back();
        c.turn(1), c.press(), c.turn(1), c.press(), c.turn(1), c.press(), c.turn(-1), c.press(), c.turn(2);
    }
    {
        Case c(all, "done_with_a_day", {274}, "A calendar as well: neither a tap nor a turn says it, as another may follow. A day that somebody else gives by its id is meant");
        c.r.page({}, [&] { c.r.add(CalendarOptions{.label = "Day", .date = {2026, 12, 28}, .on_change = c.hear("day", "on_change"), .on_done = c.hear("day", "on_done")}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(2), c.press(), c.turn(1), c.operate("day", {.op = Op::Select, .option = "2026-12-24"}), c.operate("day", {.op = Op::Move, .delta = 1});
    }
    {
        Case c(all, "done_with_letters", {274, 277}, "A host has the keyboard's own key for it, a press on the free place after the last letter, Enter wherever the caret is, and leaving. A field for any text has the first three: who only goes elsewhere has begun no search. A host that isn't one is told to nobody");
        c.r.page({}, [&] { c.r.add(HostOptions{.label = "Host", .value = "nas", .on_change = c.hear("host", "on_change"), .on_done = c.hear("host", "on_done")}), c.r.add(SearchFieldOptions{.label = "Find", .on_change = c.hear("find", "on_change"), .on_done = c.hear("find", "on_done")}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.turn(3), c.press(), c.press(), type(c, "host", {"-"}), c.enter(), type(c, "host", {"2"}), c.enter(), type(c, "host", {"0"}), c.turn(1), type(c, "find", {"a"}), c.turn(1), type(c, "find", {"b"}), c.enter();
        c.operate("host", {.op = Op::Set, .option = "nas.home"});
    }
}

static void what_is_given_twice(Json &all)
{
    {
        Case c(all, "one_that_is_said_twice", {158, 260}, "Of two records for one pad the first counts, as of two components in two places. What is said of it after that is nothing");
        c.r.page({}, [&] {
            c.r.add(CellGridOptions{.label = "Pads", .rows = {{"a", "A"}}, .columns = {{"1", "1"}, {"2", "2"}}, .cells = {{.row = "a", .column = "1", .on = true, .amount = 0.2f}, {.row = "a", .column = "1", .amount = 0.9f}}, .on_change = c.hear("pads", "on_change"), .on_amount = c.hear("pads", "on_amount")});
            c.r.add(StepSequencerOptions{.label = "Beat", .rows = {{"kick", "Kick"}}, .steps = 2, .on = {{"kick", 2, true, 0.4f}, {"kick", 2, false, 1}}, .on_change = c.hear("beat", "on_change"), .on_amount = c.hear("beat", "on_amount")});
        });
        c.own_values();
        c.start();
        c.set("pads", "cells", R"([{"row":"a","column":"2","amount":0.5},{"row":"a","column":"2","on":true}])", [&] { c.r.get<CellGrid>("pads").set_cells({{.row = "a", .column = "2", .amount = 0.5f}, {.row = "a", .column = "2", .on = true}}); });
    }
    {
        Case c(all, "set_as_it_is_made", {262}, "An envelope without stages has the four of an ordinary one, whether it is made like that or the app takes them away");
        c.r.page({}, [&] { c.r.add(EnvelopeOptions{.label = "Amp", .stages = {{.id = "rise", .time = 50, .level = 1, .fixed = true}}, .on_change = c.hear("amp", "on_change")}), c.r.add(EnvelopeOptions{.label = "Filter", .on_change = c.hear("filter", "on_change")}); });
        c.own_values();
        c.start();
        c.set("amp", "stages", "[]", [&] { c.r.get<Envelope>("amp").set_stages({}); });
    }
}

static void names_and_seconds(Json &all)
{
    {
        Case c(all, "parts_by_the_apps_names", {271, 272}, "What the app calls a part is what others hear, and ids stay. One that is left out isn't written, and others hear the kit's word. A part that isn't named has the kit's, and so has one again that is named no more");
        c.r.page({}, [&] {
            c.r.add(EnvelopeOptions{.label = "Amp", .stages = envelopes::adsr(), .on_change = c.hear("amp", "on_change"), .part_names = {{"attack", "Anschlag"}, {"sustain", ""}, {"nothing", "Nichts"}}});
            c.r.add(MixerStripOptions{.label = "Drums", .on_level = c.hear("drums", "on_level"), .on_mute = c.hear("drums", "on_mute"), .on_solo = c.hear("drums", "on_solo"), .part_names = {{"mute", "Stumm", "M"}, {"level", "Pegel"}}});
            c.r.add(XyFieldOptions{.label = "Filter", .targets = {{.id = "cutoff", .label = "Cutoff", .value = 40}, {.id = "peak", .value = 20}}, .can_choose = false, .on_change = c.hear("filter", "on_change"), .part_names = {{"cutoff", "Grenze"}}});
            c.r.add(WeekdaysOptions{.label = "Alarm", .days = {"monday"}, .on_change = c.hear("alarm", "on_change"), .part_names = {{"monday", "Montag"}}}), c.r.add(RangeSliderOptions{.label = "Band", .on_change = c.hear("band", "on_change"), .part_names = {{"low", "unten"}}});
        });
        c.own_values();
        c.start();
        const auto name = [&](const char *id, const std::vector<PartName> &names) { c.set(id, "part_names", json_of(names), [&] { c.r.find(id)->set_part_names(names); }); };
        name("amp", {{"release", "Ausklang"}}), name("drums", {}), name("filter", {{"peak", "Spitze"}});
        c.operate("amp-attack", {.op = Op::Nudge, .delta = 1});
    }
    {
        Case c(all, "a_time_with_seconds", {278}, "With a second there is a third wheel. on_change is told of hours and minutes as before, and on_time of all three. A time without seconds has neither wheel nor callback for them, and one that gets some has them from then on");
        c.r.page({}, [&] { c.r.add(TimeOptions{.label = "Wake", .hour = 6, .minute = 45, .second = 30, .on_change = c.hear("wake", "on_change"), .on_time = c.hear("wake", "on_time")}), c.r.add(TimeOptions{.label = "Sleep", .hour = 22, .on_change = c.hear("sleep", "on_change"), .on_time = c.hear("sleep", "on_time")}), next_button(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.press(), c.press(), c.turn(-31), c.press(), c.operate("wake-second", {.op = Op::Set, .value = 5}), c.operate("wake-second", {.op = Op::Set, .value = 60}), c.operate("sleep-minute", {.op = Op::Set, .value = 30}), c.operate("sleep-second", {.op = Op::Set, .value = 5});
        c.set("sleep", "second", "15", [&] { c.r.get<TimePicker>("sleep").set_second(15); }), c.operate("sleep-second", {.op = Op::Nudge, .delta = 1});
        c.set("wake", "second", "null", [&] { c.r.get<TimePicker>("wake").set_second({}); });
    }
}

static void fifteenth_round(Json &all) { done_with_it(all), what_is_given_twice(all), names_and_seconds(all); }
