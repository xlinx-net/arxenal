#pragma once

// How a control in the hand takes hold, sections of a page, and what the ninth round left open: included by test_arx.cpp, after test_ninth.hpp. The rule of taking hold by itself is in music/test_music.cpp and in ../../catalogue/cases/ranges.json,
// and what the catalogue has as a case isn't here again

// --- What was left open -------------------------------------------------------------------------------------------

static std::vector<std::string> ids_of(const std::vector<HandCard> &cards)
{
    std::vector<std::string> all;
    for (const HandCard &one : cards) {
        all.push_back(one.id);
    }
    return all;
}

static void a_hand_that_is_shuffled()
{
    using Ids = std::vector<std::string>;
    Screen screen;
    const auto hand = card_hand(screen.column(), {.cards = {{"", "QH"}, {"", "9S"}, {"", "6D"}}, .picks = true, .size = 80, .on_pick = [](const std::vector<std::string> &) {}});
    CHECK((ids_of(hand->cards()) == Ids{"card-1", "card-2", "card-3"}));
    // Turned over where they lie: whoever saw them knows which is which, and may
    hand->set_cards({{"", "QH", false}, {"", "9S", false}, {"", "6D", false}});
    CHECK((ids_of(hand->cards()) == Ids{"card-1", "card-2", "card-3"}));
    hand->pick({"card-1"});
    // Then shuffled: no id says any more where one went, and none of them is one from before
    hand->set_cards({{"", "6D", false}, {"", "QH", false}, {"", "9S", false}});
    CHECK((ids_of(hand->cards()) == Ids{"card-4", "card-5", "card-6"}) && hand->picked().empty());
    // One is played: those that are left lie as they lay, and keep theirs
    hand->set_cards({{"", "6D", false}, {"", "9S", false}});
    CHECK((ids_of(hand->cards()) == Ids{"card-4", "card-6"}));
    // Turned up after another shuffle, one doesn't say where it was
    hand->set_cards({{"", "9S"}, {"", "6D", false}});
    CHECK((ids_of(hand->cards()) == Ids{"card-7", "card-8"}));
    // Those that everybody sees keep theirs wherever they go, and don't take any from those that lie face down
    hand->set_cards({{"", "QH"}, {"", "9S"}, {"", "6D", false}, {"", "KD", false}});
    CHECK((ids_of(hand->cards()) == Ids{"card-9", "card-7", "card-8", "card-10"}));
    hand->set_cards({{"", "6D", false}, {"", "9S"}, {"", "KD", false}, {"", "QH"}});
    CHECK((ids_of(hand->cards()) == Ids{"card-8", "card-7", "card-10", "card-9"}));
}

static void what_back_answers()
{
    Screen screen;
    dialog(*screen.stage, {.title = "Low battery", .buttons = {{.label = "Ok"}}});
    const auto send = [&](const char *id, const Operation &operation) { return screen.registry().operate(id, operation).result; };
    const std::string ok = screen.registry().list()[0].id;
    // As every other action: what an operation can't do without comes first
    for (const Operation &one : {Operation{.op = Op::Choose}, {.op = Op::Choose, .option = "x"}, {.op = Op::Nudge, .delta = 0.5f}, {.op = Op::Move, .delta = NAN}, {.op = Op::Set, .value = NAN}, {.op = Op::Set, .at = 1}, {.op = Op::Set, .value = 1}, {.op = Op::Flip, .on = true}, {.op = Op::Nudge, .delta = 1}, {.op = Op::Confirm}, {.op = Op::Confirm, .key = screen.registry().key()}}) {
        CHECK(send("back", one) == send(ok.c_str(), one));
    }
    CHECK(send("back", {.op = Op::Choose}) == Result::BadArguments && send("back", {.op = Op::Choose, .option = "x"}) == Result::Unsupported);
    CHECK(send("back", {}) == Result::Done);
}

static void notes_shorter_than_the_grid()
{
    Screen screen;
    const std::vector<RollNote> some = {{"a", 60, 0, 0.25f}, {"b", 62, 1.25f, 0.5f}, {"c", 64, 3.75f, 0.25f}};
    const auto as_they_were = [&](const PianoRoll &roll) {
        return std::equal(some.begin(), some.end(), roll.notes().begin(), roll.notes().end(), [](const RollNote &a, const RollNote &b) { return a.id == b.id && a.note == b.note && a.at == b.at && a.length == b.length; });
    };
    const auto one = piano_roll(screen.column(), {.label = "Lead", .notes = some, .length = 4, .snap = 0.25f});
    one->set_snap(1);
    CHECK(as_they_were(*one));
    one->set_notes(std::vector<RollNote>(some));                    // The app says again what there is
    CHECK(as_they_were(*one));
    screen.stage->focus(one.get(), 0, true), screen.stage->let_go();        // And somebody only looked at one
    CHECK(as_they_were(*one));
    // What it is to others has to be within its own ends
    const Affordance at = screen.find("lead-c-at"), length = screen.find("lead-c-length");
    CHECK(at.value == 3.75f && at.max >= at.value && length.value == 0.25f && length.min <= 0.25f && length.max >= 0.25f);
    // From here on it goes by the new grid, as far as somebody changes it
    CHECK(screen.registry().operate("lead-a-length", {.op = Op::Nudge, .delta = 1}) == Result::Done && one->notes()[0].length == 1 && one->notes()[1].length == 0.5f);
    CHECK(screen.registry().operate("lead-b-pitch", {.op = Op::Nudge, .delta = 1}) == Result::Done && one->notes()[1].length == 0.5f && one->notes()[1].at == 1.25f);
    const auto other = piano_roll(screen.root, {.label = "Bass", .notes = some, .length = 4, .snap = 1});
    CHECK(as_they_were(*other));
    // One without a length gets a whole one, as before
    other->set_notes({{"x", 60, 0, 0}});
    CHECK(other->notes()[0].length == 1);
}

static void choices_of_many()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto many = [&](const char *id, int count) { return wheel(in, {.id = id, .count = count, .item = [](int i) { return std::to_string(i); }, .chosen = count / 2, .on_change = [](int) {}}); };
    const auto some = many("some", 102), most = many("most", 256), more = many("more", 257);
    for (const auto &[id, count] : {std::pair("some", 102), std::pair("most", 256)}) {
        const Affordance one = screen.find(id);
        CHECK(is_choice(one) && static_cast<int>(one.items.size()) == count && one.items_start == 0 && one.focused == count / 2 && one.items[static_cast<size_t>(count / 2)].chosen);
    }
    CHECK(!is_choice(screen.find("more")) && screen.find("more").items.size() == 101 && screen.find("more").items_start == 78);
    const std::string all = to_json(screen.registry(), {.app = "x"});
    CHECK(all.find("\"id\":\"some\",\"kind\":\"choice\"") != std::string::npos && all.find("\"selected\":\"128\"") != std::string::npos && all.find("{\"id\":\"item-256\"") == std::string::npos && all.find("{\"id\":\"255\",\"label\":\"255\"}") != std::string::npos);
    CHECK(screen.registry().operate("most", {.op = Op::Choose, .option = "255"}) == Result::Done && most->chosen() == 255);
    CHECK(screen.registry().operate("more", {.op = Op::Choose, .option = "255"}) == Result::Unsupported);
    // A list that is only gone through has a part of its rows, as before
    list(screen.root, {.id = "rows", .count = 200, .item = [](int i) { return ListItem{.label = std::to_string(i)}; }});
    CHECK(screen.find("rows").items.size() == 101 && !is_choice(screen.find("rows")));
}

// --- A control in the hand ----------------------------------------------------------------------------------------

static void what_shows_of_a_hand()
{
    Screen screen;
    std::string heard;
    lv_obj_t *in = in_a_row(screen.root, 20);
    lv_obj_center(in);
    const auto one = fader(in, {.label = "Volume", .value = 70, .length = 200, .pickup = 20, .on_change = [&](float value) { heard += number_text(value, 1) + " "; }});
    const auto knob = dial(in, {.label = "Mix", .value = 70, .size = 150, .pickup = 20});
    sim::run(400);
    const std::vector<uint16_t> hollow = sim::pixels;
    // The way there is only for a control that has to go it
    for (const TakesHold how : {TakesHold::Jump, TakesHold::Scaled}) {
        one->set_takes_hold(how), knob->set_takes_hold(how), sim::run(50);
        CHECK(sim::pixels != hollow && one->reads().empty() && knob->reads().empty() && !screen.find("volume").control && !screen.find("mix").control);
        const std::vector<uint16_t> bare = sim::pixels;
        one->control_at({}), knob->control_at({}), sim::run(50);
        CHECK(sim::pixels == bare);                             // As if there were none
        one->control_at(20), knob->control_at(20);
    }
    one->set_takes_hold(TakesHold::Pickup), knob->set_takes_hold(TakesHold::Pickup), sim::run(50);
    CHECK(sim::pixels == hollow && *screen.find("volume").control == 20 && heard.empty());
    // Nobody knows it: no cap, nothing lit, no number, and no way to it either
    one->set_unknown(), knob->set_unknown(), sim::run(50);
    const std::vector<uint16_t> nothing = sim::pixels;
    CHECK(one->text() == "--" && one->value() == 0 && !one->known() && one->reads() == "Volume: not known" && screen.find("volume").unknown && !screen.find("volume").control);
    one->set_value(0), knob->set_value(0), sim::run(400);
    CHECK(sim::pixels != nothing && one->text() == "0" && one->known());        // Which isn't 0
    const std::string all = to_json(screen.registry(), {.app = "x"});
    one->set_unknown();
    const std::string now = to_json(screen.registry(), {.app = "x"});
    CHECK(all.find("\"state\":{\"value\":0,\"min\":0") != std::string::npos && now.find("\"state\":{\"value\":null,\"min\":0") != std::string::npos);
    one->set_value(NAN);
    CHECK(!one->known() && heard.empty());                      // What isn't a number changes nothing
    // An endless one turns under a finger, and has nothing to turn from
    const auto endless = dial(screen.root, {.id = "endless", .value = {}, .size = 200, .endless = true, .on_change = [&](float) { heard += "endless "; }, .scale = ScaleKind::Even, .steps = 10});
    CHECK(to_json(screen.registry(), {.app = "x"}).find("\"value\":null,\"min\":0,\"max\":100,\"steps\":10,\"at\":null") != std::string::npos);
    screen.stage->focus(endless.get(), 0, true), screen.stage->turn(3);
    CHECK(heard.empty() && !endless->known());
    endless->set_at(5);
    CHECK(endless->value() == 50 && endless->known());
}

static void a_hand_whose_app_answers()
{
    // The callback says another value, that nobody knows it, or takes the fader away
    Screen screen;
    int told = 0;
    Ref<Fader> one;
    one = fader(screen.root, {.id = "a", .value = 40, .pickup = 10, .takes_hold = TakesHold::Jump, .on_change = [&](float value) { told++, one->set_value(value < 50 ? value : 50); }});
    one->control_at(30), one->control_at(70);
    CHECK(told == 2 && one->value() == 50 && !one->pickup().has_it());      // It said something else, so the control has to be moved again
    one->control_at(71);
    CHECK(told == 2);
    one->control_at(80);
    CHECK(told == 3 && one->value() == 50);
    one->on_change([&](float) { told++, one->set_unknown(); }), one->set_unknown(), one->control_at(20), one->control_at(20.2f), one->control_at(21);
    CHECK(told == 5 && !one->known() && one->pickup().has_it());
    one->on_change([&](float) { one->remove(); }), one->control_at(60);
    CHECK(!one);
    const auto strip = mixer_strip(screen.root, {.label = "Drums", .level = {}});
    CHECK(!strip->known() && strip->level() == -60 && strip->reads() == "Drums: not known" && screen.find("drums-level").unknown);
    strip->set_level(-3), strip->set_takes_hold(TakesHold::Scaled);
    CHECK(strip->known() && strip->reads() == "Drums: -3 dB" && strip->takes_hold() == TakesHold::Scaled);
    strip->set_unknown();
    CHECK(!strip->known() && !screen.find("drums-level").says);
}

// --- Sections -----------------------------------------------------------------------------------------------------

static void sections_of_a_document()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const std::string far(70, 'x');
    slider(in, {.label = "Filter, Cutoff", .id = "cutoff"}), slider(in, {.label = "Drive"}), slider(in, {.label = "Far", .id = far}), button(in, {.label = "Save"});
    const auto says = [&](std::vector<DocumentGroup> groups) { return to_json(screen.registry(), {.app = "x", .groups = std::move(groups)}); };
    const auto has = [](const std::string &all, const std::string &what) { return all.find(what) != std::string::npos; };
    const std::string plain = to_json(screen.registry(), {.app = "x"}), one = says({{"filter", "Filter \"A\"", {{"cutoff", "Cutoff"}, {"drive", ""}, {far, "Near"}}}, {"none", "None", {{"nobody", "Nobody"}}}});
    CHECK(!has(plain, "group") && says({}) == plain && says({{"none", "None", {{"nobody", "Nobody"}}}, {"empty", "Empty", {}}}) == plain);
    CHECK(has(one, "],\"groups\":[{\"id\":\"filter\",\"label\":\"Filter \\\"A\\\"\",\"context\":\"main\"}],\"affordances\""));
    CHECK(has(one, "\"label\":\"Cutoff\",\"group\":\"filter\"") && has(one, "\"label\":\"Drive\",\"group\":\"filter\"") && has(one, "\"id\":\"" + fitted_id(far) + "\",\"kind\":\"range\",\"context\":\"main\",\"label\":\"Near\",\"group\""));
    CHECK(has(one, "\"label\":\"Save\",\"state\"") && screen.find("cutoff").label == "Filter, Cutoff");        // In none, and in the registry nothing changes
    // One that two name is in the last, and one that is hidden takes its section with it
    const std::string two = says({{"a", "A", {{"drive", "D"}}}, {far, "", {{"drive", "E"}}}});
    CHECK(!has(two, "\"id\":\"a\"") && has(two, "\"label\":\"E\",\"group\":\"" + fitted_id(far)) && has(two, "\"id\":\"" + fitted_id(far) + "\",\"label\":\"" + fitted_id(far) + "\""));
    dialog(*screen.stage, {.title = "Wait", .buttons = {{.label = "Ok"}}});
    CHECK(!has(says({{"filter", "Filter", {{"cutoff", "Cutoff"}}}}), "group"));
}

// --- And the rest of what was left open ---------------------------------------------------------------------------

static void rows_of_steps_apart()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto make = [&](int gap, int row_gap) { return step_sequencer(in, {.rows = {{"", "A"}, {"", "B"}}, .steps = 4, .gap = gap, .row_gap = row_gap, .width = 300}); };
    const auto own = make(-1, -1), both = make(9, -1), rows = make(9, 20), beside = make(-1, 0);
    sim::run(50);
    const auto across = [](const StepSequencer &one) { return one.stop_box(1).x - one.stop_box(0).right(); };
    const auto down = [](const StepSequencer &one) { return one.stop_box(4).y - one.stop_box(0).bottom(); };
    CHECK(across(*own) == 5 && down(*own) == 5 && across(*both) == 9 && down(*both) == 9 && across(*rows) == 9 && down(*rows) == 20 && across(*beside) == 5 && down(*beside) == 0);
    CHECK(rows->stop_box(0).h == both->stop_box(0).h && rows->size().h == both->size().h + 22);
}

static void tools_say_what_they_are()
{
    // A picture alone doesn't: what stands across from the label is another thing for each of them, also on a tiny screen
    Screen screen;
    std::vector<std::string> asked;
    set_words([&](const std::string &id, const std::string &) { asked.push_back(id); return std::string(); });
    const auto one = piano_roll(screen.column(), {.label = "Lead", .notes = {{"a", 60, 0, 1}}, .tools = true});
    for (const auto &[tool, id] : std::vector<std::pair<int, const char *>>{{0, "roll_several"}, {1, "part_split"}, {2, "part_remove"}, {3, "part_zoom"}, {4, "part_zoom_notes"}}) {
        screen.stage->turn_to(one.get(), 2 + tool), sim::run(50);
        asked.clear(), lv_obj_invalidate(one->obj()), sim::run(50);
        CHECK(std::find(asked.begin(), asked.end(), id) != asked.end());
    }
    set_words(nullptr);
}
