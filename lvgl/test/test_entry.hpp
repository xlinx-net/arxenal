#pragma once

// The components for text and codes. Included by test_arx.cpp after test_colour.hpp, whose helpers it uses. letters/
// test_letters.cpp has what needs no screen.

#define E_TREMA "\xC3\xAB"
#define E_ACUTE "\xC3\xA9"
#define SMILE "\xF0\x9F\x99\x82"

static int key_at(const Screen &screen, const std::string &list, const std::string &id)
{
    const std::vector<Affordance> all = screen.stage->registry().list();
    for (const Affordance &one : all) {
        for (size_t i = 0; one.id == list && i < one.items.size(); i++) {
            if (one.items[i].id == id) {
                return static_cast<int>(i);
            }
        }
    }
    return -1;
}

static void keyboards()
{
    Screen screen;
    std::string typed;
    int done = 0;
    const auto keys = keyboard(screen.root, {.on_key = [&](const std::string &key) { typed += key; }, .on_done = [&] { done++; }});
    lv_obj_center(keys->obj());
    Stage &stage = *screen.stage;
    Registry &all = screen.registry();
    const auto at = [&](const char *id) { return key_at(screen, "keyboard", id); };
    // It fits the circle: every corner of every key
    lv_obj_update_layout(screen.root);
    lv_area_t area;
    lv_obj_get_coords(keys->obj(), &area);
    const auto in_circle = [&] {
        lv_obj_update_layout(screen.root);
        lv_obj_get_coords(keys->obj(), &area);
        for (int i = 0; i < keys->stops(); i++) {
            const Box box = keys->stop_box(i);
            for (const int x : {box.x, box.right()}) {
                for (const int y : {box.y, box.bottom()}) {
                    const int dx = area.x1 + x - 233, dy = area.y1 + y - 233;
                    CHECK(dx * dx + dy * dy < 233 * 233);
                }
            }
        }
    };
    in_circle();

    // The dial goes from key to key, and a press types
    stage.turn(1);
    CHECK(stage.focused_stop() == 0 && keys->stops() == 31);
    stage.press();
    stage.turn(2);
    stage.press();
    stage.press();
    CHECK(typed == "acc" && !stage.held());
    // By touch. Shift is for one letter, twice for all, and a third time for none. Time has no part in it
    typed.clear();
    tap(*keys, at("shift"));
    CHECK(keys->shifted() && !keys->caps() && at("A") == 0 && at("a") < 0);
    sim::run(60000);
    tap(*keys, 0);
    tap(*keys, 0);
    CHECK(typed == "Aa" && !keys->shifted());
    tap(*keys, at("shift"));
    sim::run(5000);
    tap(*keys, at("shift"));
    CHECK(keys->caps());
    tap(*keys, at("B"));
    tap(*keys, at("C"));
    CHECK(typed == "AaBC" && keys->caps());
    tap(*keys, at("shift"));
    CHECK(!keys->shifted());
    tap(*keys, at("space"));
    tap(*keys, at("delete"));
    tap(*keys, at("done"));
    CHECK(typed == "AaBC delete" && done == 1);
    // Pages, and the dial stays on the key that turns them
    typed.clear();
    for (const char *first : {"1", "#", "a"}) {
        tap(*keys, at("page"));
        CHECK(at(first) == 0 && stage.focused_stop() == at("page"));
        in_circle();
    }
    CHECK(typed.empty());
    // Others get the keys, and may ask for any letter
    CHECK(screen.find("keyboard").kind == Kind::List && screen.find("keyboard").total == 31 && screen.find("keyboard").items[static_cast<size_t>(at("page"))].label == "Numbers");
    CHECK(all.operate("keyboard", {.op = Op::Select, .option = "q"}) == Result::Done && all.operate("keyboard", {.op = Op::Select, .option = "~"}) == Result::Done && all.operate("keyboard", {.op = Op::Select, .option = "Q"}) == Result::Done && typed == "q~Q" && keys->page() == KeyPage::Letters);
    CHECK(all.operate("keyboard", {.op = Op::Select, .option = "qq"}) == Result::UnknownOption && all.operate("keyboard", {.op = Op::Select, .option = E_ACUTE}) == Result::UnknownOption && typed == "q~Q");
    CHECK(all.operate("keyboard", {.op = Op::Focus, .index = 3}) == Result::Done && stage.focused_stop() == 3 && all.operate("keyboard", {.op = Op::Move, .delta = 2147483647}) == Result::Done && stage.focused_stop() == 30 && all.operate("keyboard", {.op = Op::Focus, .index = 31}) == Result::BadArguments);
    CHECK(all.operate("keyboard", {.op = Op::Select}) == Result::Done && done == 2 && all.operate("keyboard", {.op = Op::Set}) == Result::Unsupported);
    keys->remove();
    for (const KeyLayout layout : {KeyLayout::Email, KeyLayout::Url, KeyLayout::Number, KeyLayout::Hex, KeyLayout::Digits}) {
        const auto other = keyboard(screen.root, {.id = "keyboard", .layout = layout});
        CHECK((at("space") < 0) && at("done") >= 0 && at("delete") >= 0 && (at("page") >= 0) == has_pages(layout));
        check_inside(*other);
        other->remove();
    }
    const auto quiet = keyboard(screen.root, {.secret = true});
    CHECK(all.list().empty() && quiet->stops() == 31);
    // A screen that isn't round has ten beside each other
    sim::start(800, 480, nullptr);
    {
        Screen wide(graphite(), 800, 480, false);
        const auto rows = keyboard(wide.root, {});
        CHECK(key_at(wide, "keyboard", "q") == 0 && key_at(wide, "keyboard", "p") == 9);
        check_inside(*rows);
        CHECK(lv_obj_get_width(rows->obj()) <= 800 && rows->stop_box(9).y == rows->stop_box(0).y && rows->stop_box(10).y > rows->stop_box(0).y);
    }
    sim::start(466, 466, nullptr);
}

// Types with a finger into the keyboard that is open
static void type_by_touch(Screen &screen, Component &keys, const std::string &list, const std::vector<const char *> &ids)
{
    for (const char *id : ids) {
        const int at = key_at(screen, list, id);
        CHECK(at >= 0);
        tap(keys, at);
    }
}

static Component *under(lv_obj_t *in, const std::string &id)
{
    for (uint32_t i = 0; i < lv_obj_get_child_count(in); i++) {
        lv_obj_t *child = lv_obj_get_child(in, static_cast<int32_t>(i));
        Component *one = Component::of(child);
        if (one && one->id() == id) {
            return one;
        }
        if (Component *deeper = under(child, id)) {
            return deeper;
        }
    }
    return nullptr;
}

static void text_fields()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::vector<std::string> changes, dones;
    const auto one = text_field(in, {.label = "Room", .value = "Zo" E_TREMA, .max_length = 6, .on_change = [&](const std::string &text) { changes.push_back(text); }, .on_done = [&](const std::string &text) { dones.push_back(text); }});
    button(in, {.label = "Next"});
    Stage &stage = *screen.stage;
    Registry &all = screen.registry();

    // The dial: each letter is a place, and so is the free one. A letter is a code point
    CHECK(one->stops() == 4);
    stage.turn(1);
    stage.turn(2);
    stage.press();
    CHECK(stage.held() && stage.focused_stop() == 2);
    stage.turn(1);                          // From one that the wheel doesn't have, to its first
    CHECK(one->value() == "Zoa" && changes.size() == 1);
    stage.turn(-1);                         // The last letter can also be nothing
    CHECK(one->value() == "Zo" && one->stops() == 3 && stage.held());
    stage.turn(1);
    stage.press();
    CHECK(one->value() == "Zoa" && !stage.held() && dones.empty());
    stage.turn(1);
    stage.press();
    stage.turn(-1);                         // The free place: before nothing is a space
    CHECK(one->value() == "Zoa " && stage.held());
    stage.turn(1);
    CHECK(one->value() == "Zoa" && stage.focused_stop() == 3);
    changes.clear();
    stage.press();                          // Held, and nothing in it: that is all
    CHECK(!stage.held() && changes.empty() && dones == std::vector<std::string>{"Zoa"});
    stays_held(stage, *one, 1);
    CHECK(one->set_value("sixsix") && one->stops() == 7 && !one->set_value("sevenxx") && one->value() == "sixsix");
    stage.focus(one.get(), 6, true);
    stage.turn(3);                          // Full
    CHECK(one->value() == "sixsix" && changes.empty());
    stage.press();
    CHECK(dones.size() == 2);

    // By touch: a tap opens the keyboard, with the caret where it was
    CHECK(one->set_value("Zo" E_TREMA SMILE));
    stage.back();
    sim::run(50);
    dones.clear();
    lv_point_t at = middle(*one, 0);
    sim::tap(at.x + 160, at.y);             // Behind the last letter
    sim::run(400);
    CHECK(one->typing() && all.contexts().size() == 2 && all.contexts()[1].id == "room-keys" && screen.find("room").id.empty());
    CHECK(screen.find("room-text").label == "Room: Zo" E_TREMA SMILE && screen.find("room-keyboard").kind == Kind::List);
    Component *keys = under(screen.root, "room-keyboard"), *line = under(screen.root, "room-text");
    CHECK(keys && line);
    type_by_touch(screen, *keys, "room-keyboard", {"delete"});          // All four bytes of it
    CHECK(one->value() == "Zo" E_TREMA && changes.back() == one->value());
    type_by_touch(screen, *keys, "room-keyboard", {"shift", "X", "y"});
    CHECK(one->value() == "Zo" E_TREMA "Xy" && changes.size() == 3);
    // The caret: by touch, and by dial
    at = corner_of(*line);
    const Box box = line->stop_box(0);
    sim::tap(at.x + box.x + 4, at.y + box.cy());
    type_by_touch(screen, *keys, "room-keyboard", {"a"});
    CHECK(one->value() == "aZo" E_TREMA "Xy");
    type_by_touch(screen, *keys, "room-keyboard", {"b"});               // Full
    CHECK(one->value() == "aZo" E_TREMA "Xy");
    stage.focus(line, 0, true);
    stage.turn(3);
    CHECK(stage.held());
    type_by_touch(screen, *keys, "room-keyboard", {"delete"});
    CHECK(one->value() == "aZoXy");
    stage.focus(line, 0, true);
    stage.turn(-100);
    type_by_touch(screen, *keys, "room-keyboard", {"delete", "page", "1"});
    CHECK(one->value() == "1aZoXy");
    CHECK(dones.empty());
    type_by_touch(screen, *keys, "room-keyboard", {"done"});
    sim::run(400);
    CHECK(!one->typing() && all.contexts().size() == 1 && dones == std::vector<std::string>{"1aZoXy"});

    // Others set all of it at once
    changes.clear();
    dones.clear();
    CHECK(screen.find("room").kind == Kind::Action && screen.find("room").label == "Room: 1aZoXy");
    CHECK(all.operate("room", {.op = Op::Set, .option = "Caf" E_ACUTE SMILE}) == Result::Done && changes == std::vector<std::string>{"Caf" E_ACUTE SMILE} && dones == changes);
    for (const char *wrong : {"sevenxx", "a\nb", "\xC3", "\xFF"}) {
        CHECK(all.operate("room", {.op = Op::Set, .option = wrong}) == Result::BadArguments && !one->set_value(wrong));
    }
    CHECK(one->value() == "Caf" E_ACUTE SMILE && changes.size() == 1);
    CHECK(all.operate("room", {}) == Result::Done && stage.focused() == one.get() && !stage.held() && all.contexts().size() == 1);
    CHECK(all.operate("room", {.op = Op::Set}) == Result::BadArguments && all.operate("room", {.op = Op::Set, .none = true}) == Result::Done && one->value().empty() && screen.find("room").label == "Room: not set");
    CHECK(text_field(in, {.value = "a\tb"})->value().empty() && text_field(in, {.id = "cut", .value = E_ACUTE E_ACUTE E_ACUTE, .max_length = 2})->value() == E_ACUTE E_ACUTE);
}

static void valid_texts()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::string told, done;
    const auto check = [](const std::string &text) { return Verdict{text.size() >= 3, text.empty() ? "" : "Too short"}; };
    const auto one = text_field(in, {.label = "Name", .value = "ab", .validate = check, .on_change = [&](const std::string &text) { told = text; }, .on_done = [&](const std::string &text) { done = text; }});
    Stage &stage = *screen.stage;
    Registry &all = screen.registry();
    CHECK(one->value() == "ab" && !one->is_valid());        // It begins with what it was given, and says so
    CHECK(!one->set_value("x") && one->value() == "ab" && one->set_value("abc") && one->is_valid());
    CHECK(all.operate("name", {.op = Op::Set, .option = "a"}) == Result::BadArguments && one->value() == "abc" && told.empty());
    one->type();
    sim::run(400);
    CHECK(all.operate("name-keyboard", {.op = Op::Select, .option = "delete"}) == Result::Done && told == "ab" && !one->is_valid());       // Told as it is typed
    CHECK(all.operate("name-keyboard", {.op = Op::Select, .option = "done"}) == Result::Done);
    sim::run(400);
    CHECK(done.empty() && all.contexts().size() == 2);      // Not with this one
    CHECK(all.operate("name-text", {.op = Op::Set, .option = "x"}) == Result::BadArguments && all.operate("name-text", {.op = Op::Set, .option = "abcd"}) == Result::Done && told == "abcd" && done.empty());
    CHECK(all.operate("name-text", {.op = Op::Nudge}) == Result::Unsupported);
    CHECK(all.operate("name-keyboard", {.op = Op::Select, .option = "e"}) == Result::Done && told == "abcde");        // After it
    CHECK(all.operate("name-keyboard", {.op = Op::Select, .option = "done"}) == Result::Done && done == "abcde");
    sim::run(400);
    CHECK(all.contexts().size() == 1);
    // back closes it. What was typed stays, but nobody said that it is done
    done.clear();
    one->type(1);
    sim::run(400);
    CHECK(all.operate("name-keyboard", {.op = Op::Select, .option = "z"}) == Result::Done && all.operate("back", {}) == Result::Done);
    sim::run(400);
    CHECK(one->value() == "azbcde" && done.empty() && all.contexts().size() == 1);
    // By dial an invalid one isn't done either
    all.operate("name", {.op = Op::Set, .option = "abc"});
    done.clear();
    stage.focus(one.get(), 2, true);
    stage.turn(-3);
    CHECK(told == "ab" && !one->is_valid());
    stage.press();
    CHECK(done.empty() && !stage.held());

    // It goes away while it is typed into, by its own callback and otherwise
    Ref<TextField> gone;
    gone = text_field(in, {.label = "Gone", .on_change = [&](const std::string &) { gone->remove(); }});
    gone->type();
    sim::run(400);
    CHECK(all.operate("gone-keyboard", {.op = Op::Select, .option = "x"}) == Result::Done && !gone);
    CHECK(screen.find("gone-text").id.empty() && all.operate("gone-keyboard", {.op = Op::Select, .option = "y"}) == Result::Done && all.operate("gone-keyboard", {.op = Op::Select, .option = "done"}) == Result::Done);
    sim::run(400);
    CHECK(all.contexts().size() == 1 && !stage.back());
    // And the whole screen with it
    const auto last = text_field(in, {.label = "Last", .on_done = [&](const std::string &) { lv_obj_clean(screen.root); }});
    last->type();
    sim::run(400);
    CHECK(all.operate("last-keyboard", {.op = Op::Select, .option = "done"}) == Result::Done && !last);
    sim::run(400);
    CHECK(all.list().empty());
}

// A callback may delete the whole screen, while the dial is in the middle of it
static void gone_in_the_middle()
{
    const auto check = [](const std::function<void(Screen &, std::function<void()>)> &build, const std::vector<int> &steps) {
        Screen screen;
        lv_obj_t *root = screen.root;
        int gone = 0;
        build(screen, [root, &gone] { gone++, lv_obj_delete(root); });
        button(root, {.label = "Next"});      // Or the dial would hold the only thing there is
        lv_obj_t *next = lv_obj_create(nullptr);
        lv_screen_load(next);
        const Ref<Stage> stage = screen.stage;
        stage->press();
        for (const int step : steps) {
            if (stage) {
                step ? stage->turn(step) : stage->press();
            }
        }
        CHECK(gone == 1 && !stage);
        sim::run(100);
    };
    using Delete = std::function<void()>;
    check([](Screen &screen, Delete now) { text_field(screen.column(), {.on_done = [now](const std::string &) { now(); }}); }, {0, 0});
    check([](Screen &screen, Delete now) { text_field(screen.column(), {.on_change = [now](const std::string &) { now(); }}); }, {0, 1});
    check([](Screen &screen, Delete now) { secret_field(screen.column(), {.on_done = [now](const std::string &) { now(); }}); }, {0, 0});
    check([](Screen &screen, Delete now) { code_field(screen.column(), {.digits = 2, .on_done = [now](const std::string &) { now(); }}); }, {0, 1, 0, 1, 0});
    check([](Screen &screen, Delete now) { hex_field(screen.column(), {.on_change = [now](const std::string &) { now(); }}); }, {0, 1});
    check([](Screen &screen, Delete now) { search_field(screen.column(), {.on_change = [now](const std::string &) { now(); }}); }, {0, 1});
    check([](Screen &screen, Delete now) { keyboard(screen.root, {.on_key = [now](const std::string &) { now(); }}); }, {0});
    check([](Screen &screen, Delete now) { color_field(screen.column(), {.on_change = [now](const std::string &, uint32_t) { now(); }}); }, {0, 1});
    check([](Screen &screen, Delete now) { channels(screen.column(), {.on_change = [now](const std::string &, uint32_t) { now(); }}); }, {0, 1});
    check([](Screen &screen, Delete now) { alpha_slider(screen.column(), {.on_change = [now](int) { now(); }}); }, {0, -1});
    check([](Screen &screen, Delete now) { swatches(screen.column(), {.colors = {{"#fff"}}, .on_change = [now](const std::string &, uint32_t) { now(); }}); }, {0});
    check([](Screen &screen, Delete now) { color_picker(screen.column(), {.on_change = [now](uint32_t) { now(); }, .layout = ColorLayout::Square, .on_rgba = [](uint32_t) { CHECK(false); }}); }, {0, 1});
    check([](Screen &screen, Delete now) { color_well(screen.column(), {.on_change = [now](const std::string &, uint32_t) { now(); }}); }, {0, 0, 0, 1});
}

// The caret blinks where things move, and only that. Where nothing moves it is always there
static void carets()
{
    for (const bool animate : {true, false}) {
        Screen screen;
        Theme theme = screen.stage->theme();
        theme.metrics.animate = animate;
        screen.stage->set_theme(theme);
        const auto one = text_field(screen.root, {.label = "Name", .value = "ab"});
        one->type();
        sim::run(1000);
        std::vector<std::vector<uint16_t>> drawn;
        for (int i = 0; i < 4; i++) {
            drawn.push_back(sim::pixels);
            sim::run(800);
        }
        CHECK((drawn[0] != drawn[1]) == animate && drawn[0] == drawn[2] && drawn[1] == drawn[3] && one->value() == "ab");
        // A long text moves along, so that the caret is in view
        CHECK(one->set_value(std::string(200, 'W')));
        Component *line = under(screen.root, "name-text");
        screen.stage->focus(line, 0, true);
        for (const int steps : {-300, 100, 50, 300}) {
            screen.stage->turn(steps);
            sim::run(50);
        }
    }
}

static void secrets()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::string told, done;
    const auto one = secret_field(in, {.label = "Password", .value = "hunter2", .on_change = [&](const std::string &text) { told = text; }, .on_done = [&](const std::string &text) { done = text; }});
    const auto next = button(in, {.label = "Next"});
    Stage &stage = *screen.stage;
    Registry &all = screen.registry();
    // Others hear that there is one, and nothing else: not in what is written for them, whatever is open or shown
    const auto quiet = [&](const char *name) {
        const std::string text = document(screen, name);
        CHECK(text.find("hunter") == std::string::npos && text.find("unter") == std::string::npos && text.find("\"7\"") == std::string::npos);
        for (const Affordance &affordance : all.list()) {
            CHECK(affordance.label.find(one->value()) == std::string::npos && affordance.items.empty());
        }
    };
    CHECK(screen.find("password").label == "Password: set" && all.list().size() == 2);
    quiet("secret");
    CHECK(all.operate("password", {.op = Op::Set, .option = "x"}) == Result::Unsupported && all.operate("password", {.op = Op::Invoke, .option = "x"}) == Result::Unsupported && all.operate("password", {.op = Op::Set}) == Result::Unsupported && one->value() == "hunter2" && told.empty());
    // The eye is a place of its own: a press shows what it is, and another one hides it
    CHECK(one->stops() == 9);
    const std::vector<bool> hidden = light_and_dark();
    stage.turn(1);
    stage.turn(8);
    CHECK(stage.focused() == one.get() && stage.focused_stop() == 8);
    stage.press();
    CHECK(one->shows() && !stage.held());
    quiet("secret-shown");
    CHECK(light_and_dark() != hidden);
    stage.press();
    CHECK(!one->shows());
    stage.turn(1);
    CHECK(stage.focused() == next.get());
    tap(*one, 8);
    CHECK(one->shows() && !one->typing());
    tap(*one, 8);
    CHECK(!one->shows());
    // The dial, and the wheel at its end
    stage.focus(one.get(), 6, true);
    stage.turn(1);
    CHECK(told == "hunter3" && one->stops() == 9);
    stage.press();
    stage.focus(one.get(), 7, true);
    stage.press();
    CHECK(done == "hunter3");
    CHECK(one->set_value("hunter2"));
    // Typed by touch. Its keys are nobody else's
    stage.let_go();
    sim::run(50);
    tap(*one, 6);
    sim::run(400);
    CHECK(one->typing() && all.list().size() == 1 && all.list()[0].id == "back");
    quiet("secret-typing");
    CHECK(all.operate("password-keyboard", {.op = Op::Select, .option = "a"}) == Result::Unknown && all.operate("password-text", {.op = Op::Set, .option = "a"}) == Result::Unknown && one->value() == "hunter2");
    Component *keys = under(screen.root, "password-keyboard"), *line = under(screen.root, "password-text");
    CHECK(keys && line && line->stops() == 2);
    tap(*keys, 0);
    CHECK(one->value().size() == 8 && one->value().find('a') != std::string::npos && told == one->value());
    tap(*line, 1);                          // The eye is here too
    CHECK(one->shows());
    quiet("secret-typing-shown");
    tap(*keys, 30);
    sim::run(400);
    CHECK(!one->typing() && done == one->value() && all.contexts().size() == 1);
    CHECK(one->set_value("") && screen.find("password").label == "Password: not set" && secret_field(in, {})->label().empty() && screen.find("password-2").label == "Password: not set");
}

static void codes()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::vector<std::string> done;
    const auto one = code_field(in, {.label = "Code", .digits = 4, .on_done = [&](const std::string &code) { done.push_back(code); }});
    Stage &stage = *screen.stage;
    Registry &all = screen.registry();
    CHECK(one->stops() == 4 && one->value().empty() && !one->is_full() && screen.find("code").label == "Code: not set");
    // The dial: a press goes on to the next box, and after the last one it is done
    stage.press();
    stage.press();
    CHECK(stage.held() && stage.focused_stop() == 0);
    stage.turn(1);
    CHECK(screen.find("code").label == "Code: 0---");
    stage.turn(-1);
    CHECK(screen.find("code").label == "Code: not set");
    stage.turn(-1);                         // Around: before nothing is 9
    for (const int turn : {3, 5, 8}) {
        stage.press();
        CHECK(stage.held() && done.empty());
        stage.turn(turn);
    }
    CHECK(stage.focused_stop() == 3 && one->value() == "9247" && done.empty());         // Passing over a digit doesn't send it
    stage.press();
    CHECK(!stage.held() && done == std::vector<std::string>{"9247"});
    one->wrong();
    CHECK(!one->is_valid() && !one->is_full() && one->value().empty());
    stage.focus(one.get(), 3, true);
    stage.turn(1);
    CHECK(one->why_not().id == "incomplete");       // Nothing is wrong any more, but it isn't a code yet
    stage.press();                          // Not full
    CHECK(done.size() == 1 && screen.find("code").label == "Code: ---0");
    stays_held(stage, *one, 2);
    // By touch: digits one after the other, and with the last one it is done
    CHECK(one->set_value(""));
    stage.let_go();
    sim::run(50);
    tap(*one, 2);
    sim::run(400);
    CHECK(all.contexts().size() == 2 && screen.find("code-text").label == "Code: ____");
    Component *keys = under(screen.root, "code-keyboard");
    CHECK(keys);
    type_by_touch(screen, *keys, "code-keyboard", {"4", "7", "delete", "1", "done", "1"});
    CHECK(all.contexts().size() == 2 && screen.find("code-text").label == "Code: 411_" && done.size() == 1);
    type_by_touch(screen, *keys, "code-keyboard", {"0"});
    sim::run(400);
    CHECK(all.contexts().size() == 1 && done.size() == 2 && done[1] == "4110" && one->value() == "4110");
    tap(*one, 1);                           // One that is full: that digit
    sim::run(400);
    CHECK(all.operate("code-keyboard", {.op = Op::Select, .option = "9"}) == Result::Done && one->value() == "4910" && done.size() == 2);
    CHECK(all.operate("code-keyboard", {.op = Op::Select, .option = "done"}) == Result::Done && done.size() == 3);
    sim::run(400);
    // Others
    CHECK(all.operate("code", {.op = Op::Set, .option = "0815"}) == Result::Done && done.back() == "0815");
    for (const char *wrong : {"", "081", "08155", "08a5", " 815"}) {
        CHECK(all.operate("code", {.op = Op::Set, .option = wrong}) == Result::BadArguments && one->value() == "0815");
    }
    CHECK(!one->set_value("12") && one->set_value("1234") && done.size() == 4);
    const auto seat = code_field(in, {.label = "Seat", .value = "b12c", .digits = 4, .letters = true});
    CHECK(seat->value() == "B12C" && !seat->set_value("B12-") && all.operate("seat", {.op = Op::Set, .option = "a1b2"}) == Result::Done && seat->value() == "A1B2");
    CHECK(code_field(in, {.digits = 40})->stops() == 12);
}

static void searches()
{
    Screen screen;
    int picked = -1, changes = 0;
    std::string done;
    static const char *const rooms[] = {"Living room", "Bathroom", "Kitchen", "Garden", ("Caf" E_ACUTE), "Bedroom"};
    const auto places = list(screen.root, {.title = "Rooms", .count = 6, .item = [](int i) { return ListItem{.label = rooms[i], .detail = i < 3 ? "Ground floor" : "Above"}; }, .on_pick = [&](int i) { picked = i; }});
    const auto one = search_field(screen.root, {.label = "Find", .list = places, .width = 300, .on_change = [&](const std::string &) { changes++; }, .on_done = [&](const std::string &text) { done = text; }});
    lv_obj_align(one->obj(), LV_ALIGN_TOP_MID, 0, 40);
    Stage &stage = *screen.stage;
    Registry &all = screen.registry();
    CHECK(places->count() == 6);
    one->type();
    sim::run(400);
    const auto type = [&](const char *key) { CHECK(all.operate("find-keyboard", {.op = Op::Select, .option = key}) == Result::Done); };
    type("R");
    type("o");
    type("o");
    CHECK(places->count() == 3 && changes == 3);                // Living room, Bathroom, Bedroom
    type("space");
    type("a");
    type("b");
    CHECK(places->count() == 1 && one->value() == "Roo ab");    // Each word, in the label or below it
    type("done");
    sim::run(400);
    CHECK(done == "Roo ab" && screen.find("rooms").total == 1 && screen.find("rooms").items[0].label == "Bedroom");
    CHECK(all.operate("rooms", {.op = Op::Select}) == Result::Done && picked == 5);        // Its own number
    CHECK(all.operate("find", {.op = Op::Set, .option = "caf" E_ACUTE}) == Result::Done && places->count() == 1 && all.operate("rooms", {.op = Op::Select, .option = "caf"}) == Result::Done && picked == 4);
    CHECK(all.operate("find", {.op = Op::Set, .option = "nothing"}) == Result::Done && places->count() == 0 && places->stops() == 0 && all.operate("rooms", {.op = Op::Select}) == Result::NoEffect);
    sim::run(50);
    CHECK(one->set_value("floor") && places->count() == 3);
    places->set_count(2);                   // What changed is sifted again
    CHECK(places->count() == 2);
    places->set_count(6);
    CHECK(one->set_value("") && places->count() == 6);
    // The dial narrows it too
    stage.focus(one.get(), 0, true);
    stage.turn(11);                         // k
    CHECK(one->value() == "k" && places->count() == 1 && places->now() == 0);
    stage.press();
    places->show(3);
    CHECK(places->now() == 0);
    places->remove();
    CHECK(one->set_value("x"));             // Without its list it is a text
    std::string heard;
    const auto alone = search_field(screen.root, {.on_change = [&](const std::string &text) { heard = text; }});
    CHECK(all.operate("search", {.op = Op::Set, .option = "abc"}) == Result::Done && heard == "abc" && alone->value() == "abc");
}

static void hex_fields()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::string told;
    int calls = 0;
    const auto one = hex_field(in, {.label = "Key", .bytes = 4, .value = "DE:AD:be:ef", .separator = ' ', .group = 2, .on_change = [&](const std::string &text) { told = text, calls++; }});
    Stage &stage = *screen.stage;
    Registry &all = screen.registry();
    CHECK(one->value() == "dead beef" && one->bytes() == octets::Bytes({0xDE, 0xAD, 0xBE, 0xEF}) && one->stops() == 4);
    // The dial: a digit, then the other, and then it lets go
    stage.focus(one.get(), 1, true);
    stage.turn(1);
    CHECK(told == "debd beef");
    stage.press();
    CHECK(stage.held());
    stage.turn(3);
    CHECK(told == "deb0 beef");
    stage.press();
    CHECK(!stage.held() && calls == 2);
    stays_held(stage, *one, 3);
    const auto whole = hex_field(in, {.label = "Whole", .bytes = 2, .value = "00ff", .by_digit = false, .on_change = [&](const std::string &text) { told = text, calls++; }});
    stage.focus(whole.get(), 1, true);
    stage.turn(1);
    CHECK(told == "0000");
    stage.press();
    CHECK(!stage.held());
    // By touch: the keyboard writes over it from the byte that was tapped, and nothing counts before all are there
    calls = 0;
    sim::run(50);
    tap(*one, 2);
    sim::run(400);
    CHECK(all.contexts().size() == 2 && screen.find("key-text").label == "Key: deb0beef");
    Component *keys = under(screen.root, "key-keyboard");
    CHECK(keys);
    type_by_touch(screen, *keys, "key-keyboard", {"0", "1"});
    CHECK(screen.find("key-text").label == "Key: deb001ef" && calls == 0 && one->value() == "deb0 beef");
    type_by_touch(screen, *keys, "key-keyboard", {"delete", "done"});       // One is missing
    sim::run(400);
    CHECK(all.contexts().size() == 2);
    type_by_touch(screen, *keys, "key-keyboard", {"a", "done"});
    sim::run(400);
    CHECK(all.contexts().size() == 1 && calls == 1 && told == "deb0 0aef");
    tap(*one, 0);
    sim::run(400);
    CHECK(all.operate("key-text", {.op = Op::Set, .option = "00:11:22:33"}) == Result::Done && all.operate("key-text", {.op = Op::Set, .option = "0011"}) == Result::BadArguments && one->value() == "deb0 0aef");
    CHECK(stage.back());                    // Not done: nothing of it counts
    sim::run(400);
    CHECK(one->value() == "deb0 0aef" && calls == 1);
    // Others
    CHECK(screen.find("key").kind == Kind::Action && screen.find("key").label == "Key: deb0 0aef");
    CHECK(all.operate("key", {.op = Op::Set, .option = "01-02-03-04"}) == Result::Done && told == "0102 0304" && calls == 2);
    for (const char *wrong : {"", "010203", "0102030405", "01020g04", "01:02-03:04"}) {
        CHECK(all.operate("key", {.op = Op::Set, .option = wrong}) == Result::BadArguments && !one->set_value(wrong) && one->value() == "0102 0304");
    }
    for (const int bytes : {1, 6, 16, 20, 32}) {
        const auto some = hex_field(in, {.id = "some", .bytes = bytes, .separator = bytes == 6 ? ':' : '\0'});
        CHECK(some->stops() == bytes);
        check_inside(*some);
        some->remove();
    }
}

static void entry_in_every_skin()
{
    for (int i = 0; i < Skins::COUNT; i++) {
        Screen screen(Skins::at(i));
        lv_obj_t *in = screen.column();
        const auto check = [](const std::string &text) { return Verdict{text.size() > 2, "Too short"}; };
        const auto text = text_field(in, {.label = "Name", .value = "Ada", .validate = check});
        check_states(screen, *text, {[&] { text->set_value("Ad" E_ACUTE); screen.registry().operate("name", {}); screen.stage->press(); screen.stage->turn(1); screen.stage->back(); }});
        check_inside(*text);
        text->remove();
        const auto wrong = text_field(in, {.label = "Name", .value = "A", .validate = check});
        const auto right = text_field(in, {.label = "Name", .value = "A"});
        sim::run(100);
        CHECK(!wrong->is_valid() && right->is_valid());
        wrong->remove();
        right->remove();
        const auto secret = secret_field(in, {.label = "Password", .value = "hunter2"});
        check_states(screen, *secret, {[&] { secret->show(true); }});
        check_inside(*secret);
        secret->remove();
        const auto code = code_field(in, {.label = "Code", .value = "123456"});
        check_states(screen, *code, {[&] { code->wrong(); }, [&] { code->set_value(""); }});
        check_inside(*code);
        code->remove();
        const auto bytes = hex_field(in, {.label = "Key", .bytes = 16, .separator = ' ', .group = 2});
        check_states(screen, *bytes);
        check_inside(*bytes);
        bytes->remove();
        const auto search = search_field(in, {.label = "Find"});
        check_states(screen, *search);
        search->remove();
        const auto keys = keyboard(screen.root, {});
        lv_obj_center(keys->obj());
        check_states(screen, *keys, {[&] { keys->set_shift(true); }, [&] { keys->activate(key_at(screen, "keyboard", "shift")); }});
        check_inside(*keys);
        keys->remove();
        const auto typing = text_field(in, {.label = "Name", .validate = check});
        typing->type();
        std::vector<std::vector<bool>> drawn = {light_and_dark()};
        screen.registry().operate("name-keyboard", {.op = Op::Select, .option = "done"});       // Refused, and it says so
        drawn.push_back(light_and_dark());
        CHECK(drawn[0] != drawn[1] && screen.registry().contexts().size() == 2);
    }
}

static void entry_json()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto name = text_field(in, {.label = "Name", .value = "Ada \"" E_ACUTE "\""});
    secret_field(in, {.label = "Password", .value = "hunter2"});
    code_field(in, {.label = "Code", .value = "123456"});
    search_field(in, {.label = "Find"});
    hex_field(in, {.label = "Key", .value = "00c0ffee"});
    keyboard(in, {});
    std::string all = document(screen, "entry");
    const auto has = [&](const char *what) { return all.find(what) != std::string::npos; };
    CHECK(has("\"label\":\"Name: Ada \\\"" E_ACUTE "\\\"\"") && has("\"label\":\"Password: set\"") && has("\"label\":\"Code: 123456\"") && has("\"label\":\"Find: not set\"") && has("\"label\":\"Key: 00c0ffee\"") && has("{\"id\":\"space\",\"label\":\"Space\"}"));
    CHECK(!has("hunter"));
    name->type();
    all = document(screen, "entry-typing");
    CHECK(has("\"context\":\"name-keys\"") && has("\"id\":\"name-text\"") && has("\"id\":\"name-keyboard\"") && !has("\"id\":\"password\""));
}

// On a screen of 128 x 64
static void tiny_entry(lv_obj_t *in, Stage &stage)
{
    const auto check = [&](Component &one) {
        check_inside(one);
        CHECK(lv_obj_get_width(one.obj()) <= 128);
        sim::run(20);
        one.remove();
    };
    check(*text_field(in, {.label = "Name", .value = "Zoe's attic room"}));
    check(*secret_field(in, {.label = "Key", .value = "hunter2"}));
    check(*code_field(in, {.label = "Code", .value = "123456"}));
    check(*search_field(in, {.label = "Find"}));
    check(*hex_field(in, {.label = "Hex", .bytes = 8}));
    for (const KeyLayout layout : {KeyLayout::Text, KeyLayout::Email, KeyLayout::Url, KeyLayout::Number, KeyLayout::Hex, KeyLayout::Digits}) {
        check(*keyboard(in, {.layout = layout}));
    }
    const auto name = text_field(in, {.label = "Name", .value = "Zoe"});
    name->type();
    sim::run(50);
    stage.press();                          // a
    stage.turn(2);
    stage.press();                          // c
    CHECK(name->value() == "Zoeac");
    CHECK(stage.back());
    sim::run(50);
    name->remove();
}
