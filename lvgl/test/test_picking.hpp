#pragma once

// More to choose with, and gradients. Included by test_arx.cpp

static void trees()
{
    Screen screen;
    std::string picked;
    const auto one = tree(screen.column(), {.label = "Folders", .nodes = {{"", "Music"}, {"", "Jazz", "music"}, {"", "Dub", "music"}, {"", "Films"}, {"", "Old", "films"}, {"", "Older", "old"}, {"", "Lost", "nowhere"}, {"a", "A", "b"}, {"b", "B", "a"}},
                                              .on_change = [&](const std::string &id) { picked = id; }});
    CHECK(one->stops() == 2);                   // Neither the one without a parent nor those that are in each other
    tap(*one, 0);
    CHECK(one->is_open("music") && one->stops() == 4 && picked.empty());
    tap(*one, 2);
    CHECK(picked == "dub" && one->chosen() == "dub");
    one->choose("older");
    CHECK(one->is_open("films") && one->is_open("old") && one->stops() == 6 && picked == "dub");
    one->choose("nothing"), one->set_open("nothing", true);
    CHECK(one->chosen() == "older");
    one->set_nodes({{"", "Music"}, {"", "Jazz", "music"}});
    CHECK(one->chosen().empty() && one->is_open("music") && one->stops() == 2);
    one->set_nodes({});
    CHECK(one->stops() == 0 && screen.registry().operate("folders", {.op = Op::Select}) == Result::NoEffect && screen.registry().operate("folders", {.op = Op::Move, .delta = 1}) == Result::NoEffect);
}

static void tags_and_lists()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int heard = 0;
    const auto tags = tag_field(in, {.label = "Genres", .tags = {"Jazz"}, .most = 3, .max_length = 6, .on_change = [&](const std::vector<std::string> &) { heard++; }});
    CHECK(tags->text() == "Jazz" && tags->why_not("a, b,").id == "not_text" && tags->why_not("a, b, c, d").id == "too_many" && tags->why_not("Too long a tag").id == "too_long" && tags->why_not("a, A").id == "already_there" && !tags->why_not(""));
    CHECK(!tags->set_tags({"a", "a"}) && tags->set_tags({"Dub", "Ska"}) && heard == 0);
    tap(*tags, 2);
    sim::run(600);
    Registry &registry = screen.registry();
    CHECK(registry.operate("genres-keyboard", {.op = Op::Select, .option = "x"}) == Result::Done && registry.operate("genres-keyboard", {.op = Op::Select, .option = "done"}) == Result::Done);
    sim::run(600);
    CHECK(tags->text() == "Dub, Ska, X" || tags->text() == "Dub, Ska, x");
    CHECK(heard == 1);
    tap(*tags, 3);
    CHECK(tags->refused().id == "too_many");
    tags->hold_value("a, a");
    CHECK(tags->why_not().id == "already_there");
    tags->set_required(true);
    tags->hold_value("");
    CHECK(tags->why_not().id == "required" && !tags->set_tags({}));

    const auto lists = transfer_list(in, {.items = {{"", "A"}, {"", "B"}, {"", "C"}}, .chosen = {"c", "c", "gone"}});
    CHECK((lists->chosen() == std::vector<std::string>{"c"}));
    lists->set_items({{"", "C"}, {"", "D"}});
    CHECK((lists->chosen() == std::vector<std::string>{"c"}) && lists->stops() == 2);
    lists->set_items({});
    CHECK(lists->chosen().empty() && registry.operate("transfer-chosen", {.op = Op::Select}) == Result::NoEffect);
}

static void opening_twice()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto one = select(in, {.label = "Theme", .choices = {{"", "Slate"}, {"", "Sand"}}});
    const auto two = combo_box(in, {.label = "Country", .choices = {{"", "Austria"}, {"", "Chile"}}});
    Registry &registry = screen.registry();
    for (const char *id : {"theme", "country"}) {
        const size_t before = registry.contexts().size();
        CHECK(registry.operate(id, {}) == Result::Done && registry.operate(id, {}) == Result::Done && registry.contexts().size() == before + 1);
        screen.stage->back();
        if (registry.contexts().size() > before) {      // The first back lets go of the list, as there is a field over it
            screen.stage->back();
        }
        CHECK(registry.contexts().size() == before);
        CHECK(registry.operate(id, {}) == Result::Done && registry.contexts().size() == before + 1);       // At once again
        registry.operate("back", {});
        screen.stage->back(), screen.stage->back();
        sim::run(600);
    }
    two->set_choices({{"", "Chile"}, {"", "Peru"}});
    two->choose(1);
    CHECK(two->chosen() == 1 && one->chosen() == 0);
}

static void units_of_a_stepper()
{
    Screen screen;
    float value = 0;
    const auto heat = stepper(screen.column(), {.label = "Heat", .value = 21.3f, .min = 5, .max = 30, .units = {{.label = "C"}, {.label = "F", .factor = 0.5555556f, .offset = -17.77778f, .step = 1}}, .on_change = [&](float to, const std::string &) { value = to; }});
    CHECK(heat->set_unit("f") && fabsf(heat->shown() - 70.34f) < 0.01f && heat->value() == 21.3f && !heat->set_unit("k"));
    CHECK(fabsf(screen.find("heat").max - 86) < 0.01f && fabsf(screen.find("heat").min - 41) < 0.01f && screen.find("heat").unit == "F");
    lv_obj_update_layout(heat->obj());
    lv_area_t area;
    lv_obj_get_coords(heat->obj(), &area);
    const int y = middle(*heat).y;
    sim::tap(area.x2 - 20, y);
    CHECK(fabsf(heat->shown() - 71) < 0.01f && value == heat->value());
    sim::tap(area.x1 + 20, y);
    CHECK(fabsf(heat->shown() - 70) < 0.01f);
    heat->set_value(400);
    CHECK(heat->value() == 30 && value != 30);
    CHECK(units::stepped(0.3f, 0.1f, 1) > 0.39f && units::stepped(0.3f, 0.1f, 1) < 0.41f && units::stepped(5, 0, 1) == 6);
}

static void codes_to_get_in()
{
    Screen screen;
    std::string code;
    int locked = 0;
    const auto one = pin_pad(screen.column(), {.digits = 2, .tries = 2, .on_done = [&](const std::string &all) { code = all; }, .on_locked = [&] { locked++; }});
    tap(*one, 3);
    for (const Affordance &each : screen.registry().list()) {
        CHECK(each.items.empty() && each.label == "PIN" && each.kind == Kind::Action);
    }
    CHECK(to_json(screen.registry(), {.app = "x", .chosen = true, .more = true}).find('4') == std::string::npos);
    tap(*one, 0);
    CHECK(code == "41" && one->tries_left() == 2);
    one->wrong();
    CHECK(one->tries_left() == 1 && !one->is_locked());
    one->right();
    CHECK(one->tries_left() == 2);
    one->wrong(), one->wrong(), one->wrong();
    CHECK(one->is_locked() && locked == 1 && !screen.find("pin").enabled && screen.find("pin").why_disabled == "Too many tries");
    code.clear();
    tap(*one, 0), tap(*one, 0);
    sim::run(600000);
    CHECK(code.empty() && one->is_locked());                // No time unlocks it
    one->unlock();
    tap(*one, 0), tap(*one, 0);
    CHECK(code == "11");
    CHECK(pin_pad(screen.root, {})->tries_left() == -1);
}

static void making_gradients()
{
    Screen screen;
    int heard = 0;
    const auto sky = gradient_field(screen.column(), {.label = "Sky", .value = "#ff0000 0%, #0000ff 100%", .on_change = [&](const std::string &) { heard++; }});
    refuses("gradient", sky, "#ff0000 0%", "not_a_gradient", [&] { return sky->value(); }, heard);
    refuses("gradient", sky, "#ff000080, #0000ff", "no_alpha_here", [&] { return sky->value(); }, heard);
    screen.stage->let_go();
    const lv_point_t first = middle(*sky, 0), last = middle(*sky, 1);
    sim::drag(first.x, first.y, (last.x - first.x) / 2, 0);
    CHECK(sky->colors()[0].at > 0.45f && sky->colors()[0].at < 0.55f && heard > 0);
    sim::drag(middle(*sky, 0).x, first.y, 200, 0);
    CHECK(sky->colors()[0].at == 1);
    CHECK(sky->set_value("#fff, #000"));
    // Its picker, and the button that takes it away
    tap(*sky, 2);
    CHECK(sky->colors().size() == 3 && screen.stage->focused_stop() == 1);
    tap(*sky, 1), tap(*sky, 1);
    sim::run(600);
    Registry &registry = screen.registry();
    CHECK(registry.operate("sky-picker-hue", {.op = Op::Set, .value = 120}) == Result::Done);
    sky->hold_value("#fff, #888, #000");
    CHECK(registry.operate("sky-take-away", {}) == Result::Done && sky->colors().size() == 2);
    sim::run(600);
    for (int i = 0; i < 6; i++) {
        CHECK(registry.operate("sky-add", {}) == Result::Done);
    }
    CHECK(registry.operate("sky-add", {}) == Result::Unknown && sky->stops() == gradient::MOST);
    for (size_t i = 1; i < sky->colors().size(); i++) {
        CHECK(sky->colors()[i - 1].at <= sky->colors()[i].at);
    }
}

static void picking_everywhere()
{
    everywhere([](lv_obj_t *in) {
        tree(in, {.label = "Folders", .nodes = {{"", "Music", "", &icons::music, "128"}, {"", "A label that is longer than there is room for", "music"}, {"", "Notes"}}, .open = {"music"}, .chosen = "notes"});
        transfer_list(in, {.label = "Playlist", .items = {{"", "Aurora"}, {"", "Borealis"}}, .chosen = {"borealis"}, .most = 1});
        tag_field(in, {.label = "Genres", .tags = {"Jazz", "Late night", "A tag that is as long as a tag can be, 40"}, .most = 6});
        combo_box(in, {.label = "Country", .choices = {{"", "Austria", &icons::home}, {"", "Chile"}}, .chosen = 0});
        stepper(in, {.label = "Heat", .value = 20, .units = {{.label = "\xC2\xB0" "C"}, {.label = "\xC2\xB0" "F", .factor = 0.5555556f, .offset = -17.77778f}}});
        stepper(in, {.value = 100, .width = NATURAL});
        pin_pad(in, {.label = "Door", .tries = 3})->wrong();
        gradient_field(in, {.label = "Sky", .value = "#17181e 0%, #ff6f73 60%, #ffc93c 100%"});
        gradient_field(in, {.value = "#3d9bffff, #3d9bff00", .alpha = true});
    });
}
