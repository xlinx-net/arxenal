#pragma once

// The rules that hold on every platform: ../../docs/catalogue-round-2.md, "Decided". Included by test_arx.cpp, after its Screen,
// tap() and CHECK. stage_cases.cpp writes the same rules down for the others.

// A press with nothing in focus only shows where the dial is
static void a_press_shows_first()
{
    {
        Screen screen;
        float told = -1;
        const auto one = slider(screen.column(), {.label = "Volume", .value = 50, .on_change = [&](float value) { told = value; }});
        Stage &stage = *screen.stage;
        stage.press();
        CHECK(told == -1 && one->value() == 50 && stage.focused() == one.get() && stage.shows_focus() && !stage.held());
        stage.press();                  // Now it holds
        CHECK(stage.held() && one->value() == 50);
        stage.turn(1);
        CHECK(told == 51);
    }
    {
        Screen screen;
        int presses = 0;
        const auto one = button(screen.column(), {.label = "Go", .on_press = [&] { presses++; }});
        screen.stage->press();
        CHECK(presses == 0 && screen.stage->focused() == one.get());
        screen.stage->press();
        CHECK(presses == 1);
    }
    {
        Screen screen;                  // Nothing there, and nothing that can be used
        screen.stage->press();
        const auto one = slider(screen.column(), {.label = "Volume", .value = 50});
        one->set_enabled(false);
        screen.stage->press();
        CHECK(!screen.stage->focused() && one->value() == 50);
    }
    {
        Screen screen;
        int picked = -1;
        const auto songs = list(screen.root, "Songs", {{.label = "One"}, {.label = "Two"}}, [&](int i) { picked = i; });
        screen.stage->press();
        CHECK(songs->now() == 0 && picked == -1 && screen.stage->focused() == songs.get());
    }
}

// Busy, it stays where it is: a press does nothing, and the next turn goes on from there
static void busy_buttons_stay()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int saved = 0;
    float told = -1;
    const auto loud = slider(in, {.label = "Volume", .value = 50, .on_change = [&](float value) { told = value; }});
    const auto first = button(in, {.label = "First"});
    Ref<Button> save;
    save = button(in, {.label = "Save", .on_press = [&] { saved++, save->set_loading(true); }});
    const auto last = button(in, {.label = "Last"});
    Stage &stage = *screen.stage;
    stage.turn_to(save.get(), 0);
    stage.press();
    CHECK(saved == 1 && save->loading());
    stage.press();
    stage.press();
    CHECK(saved == 1 && told == -1 && stage.focused() == save.get() && !stage.held());
    stage.turn(1);
    CHECK(stage.focused() == last.get());
    stage.turn(-1);
    CHECK(stage.focused() == save.get());       // Still a stop
    stage.turn(-1);
    CHECK(stage.focused() == first.get());
    CHECK(save->stops() == 1 && !screen.find("save").enabled);
    // Held elsewhere, a tap on it lets go, as on any control. It does nothing else
    stage.focus(loud.get(), 0, true);
    tap(*save);
    CHECK(!stage.held() && saved == 1 && stage.focused() == save.get());
}

// What the dial holds lets go when it can't be used any more
static void held_things_let_go()
{
    const std::vector<std::pair<const char *, std::function<void(Slider &)>>> ways = {
        {"disabled", [](Slider &one) { one.set_enabled(false); }},
        {"hidden", [](Slider &one) { one.set_hidden(true); }},
        {"hidden with what it is in", [](Slider &one) { lv_obj_add_flag(lv_obj_get_parent(one.obj()), LV_OBJ_FLAG_HIDDEN); }},      // LVGL doesn't tell
    };
    for (const auto &[how, make_so] : ways) {
        for (const bool alone : {false, true}) {
            for (const bool press : {false, true}) {
                Screen screen;
                lv_obj_t *all = screen.column(), *in = in_a_column(all);
                float told = -1;
                const auto loud = slider(in, {.label = "Volume", .value = 50, .on_change = [&](float value) { told = value; }});
                const auto other = alone ? Ref<Button>() : button(all, {.label = "Ok"});
                Stage &stage = *screen.stage;
                stage.focus(loud.get(), 0, true);
                CHECK(stage.held());
                make_so(*loud);
                press ? stage.press() : stage.turn(1);
                CHECK(told == -1 && loud->value() == 50 && !stage.held());
                press ? stage.press() : stage.turn(1);
                CHECK(told == -1 && loud->value() == 50 && !stage.held());
                CHECK(alone ? stage.focused() != loud.get() || !stage.held() : stage.focused() == other.get());
                if (!alone) {
                    CHECK(!loud->offered() || !loud->enabled());
                }
            }
        }
    }
    {
        Screen screen;                  // At once, without waiting for the dial
        const auto loud = slider(screen.column(), {.label = "Volume", .value = 50});
        screen.stage->focus(loud.get(), 0, true);
        loud->set_enabled(false);
        CHECK(!screen.stage->held());
        loud->set_enabled(true);
        CHECK(!screen.stage->held());
        screen.stage->focus(loud.get(), 0, true);
        loud->set_hidden(true);
        CHECK(!screen.stage->held());
    }
    {
        Screen screen;                  // The next turn goes to what is beside it
        lv_obj_t *in = screen.column();
        const auto one = button(in, {.label = "One"}), two = button(in, {.label = "Two"}), three = button(in, {.label = "Three"}), four = button(in, {.label = "Four"});
        for (const bool hidden : {false, true}) {
            for (const int way : {1, -1}) {
                screen.stage->turn_to(three.get(), 0);
                hidden ? three->set_hidden(true) : three->set_enabled(false);
                screen.stage->turn(way);
                CHECK(screen.stage->focused() == (way > 0 ? four.get() : two.get()));
                hidden ? three->set_hidden(false) : three->set_enabled(true);
            }
        }
        screen.stage->turn_to(four.get(), 0);
        four->set_enabled(false);
        screen.stage->turn(1);          // There is none after it
        CHECK(screen.stage->focused() == three.get());
    }
}

static void ids_are_unique()
{
    {
        Screen screen;
        int pressed = 0, closed = 0;
        const auto one = dialog(*screen.stage, {.title = "Setup", .buttons = {{.label = "Back", .on_press = [&] { pressed++; }}, {.label = "Next"}}});
        one->on_closed([&] { closed++; });
        CHECK(screen.find("back-2").label == "Back" && screen.find("back").label == "Back");
        CHECK(screen.registry().operate("back", {}) == Result::Done && pressed == 0 && closed == 1);
        sim::run(400);
        const auto plain = button(screen.column(), {.label = "Back", .on_press = [&] { pressed++; }});
        CHECK(plain->id() == "back-2" && screen.registry().operate("back", {}) == Result::Unknown && pressed == 0);
        CHECK(screen.registry().operate("back-2", {}) == Result::Done && pressed == 1);
        CHECK(button(screen.column(), {.label = "Return", .id = "back"})->id() == "back-3");
    }
    {
        Screen screen;
        int picked = -1;
        const std::vector<ListItem> songs = {{.label = "Intro"}, {.label = "Verse"}, {.label = "Intro"}, {.label = "Intro 2"}, {.label = "\xC3\xA9"}, {.label = "Intro"}};
        list(screen.root, "Songs", songs, [&](int i) { picked = i; });
        const Affordance all = screen.find("songs");
        std::vector<std::string> ids;
        for (const Item &item : all.items) {
            CHECK(std::find(ids.begin(), ids.end(), item.id) == ids.end() && !item.id.empty());
            ids.push_back(item.id);
        }
        CHECK((ids == std::vector<std::string>{"intro", "verse", "intro-2", "intro-2-2", "item-5", "intro-3"}));
        for (size_t i = 0; i < ids.size(); i++) {
            CHECK(screen.registry().operate("songs", {.op = Op::Select, .option = ids[i]}) == Result::Done && picked == static_cast<int>(i));
        }
    }
    {
        Screen screen;
        lv_obj_t *in = screen.column();
        int one = -1;
        const std::vector<Choice> twice = {{"", "Same"}, {"", "Same"}, {"", "\xC3\xA9"}};
        const auto check = [&](const char *id, const char *list) {
            const Affordance all = screen.find(list);
            CHECK(all.items.size() == 3 && all.items[0].id == "same" && all.items[1].id == "same-2" && all.items[2].id == "item-3");
            one = -1;
            CHECK(screen.registry().operate(id, {.op = id == std::string(list) ? Op::Select : Op::Invoke, .option = "same-2"}) == Result::Done && one == 1);
        };
        const auto hear = [&](int i) { one = i; };
        segmented(in, {.label = "Bar", .choices = twice, .on_change = hear});
        radio(in, {.label = "Radio", .choices = twice, .on_change = hear});
        tabs(in, {.label = "Tabs", .choices = twice, .on_change = hear});
        breadcrumb(in, "Path", twice, hear);
        wheel(in, {.label = "Wheel", .items = {"Same", "Same", "\xC3\xA9"}, .on_change = hear});
        radial(in, {.label = "Ring", .items = {{.label = "Same"}, {.label = "Same"}, {.label = "\xC3\xA9"}}, .on_pick = hear});
        select(in, {.label = "Select", .choices = twice, .on_change = hear});
        menu(in, {.label = "Menu", .items = {{.label = "Same", .on_press = [&] { one = 0; }}, {.label = "Same", .on_press = [&] { one = 1; }}, {.label = "\xC3\xA9"}}});
        for (const char *id : {"bar", "radio", "tabs", "path", "wheel", "ring"}) {
            check(id, id);
        }
        check("select", "select-options");
        check("menu", "menu-options");
    }
    {
        Screen screen;                  // What a component adds to its id is taken as well
        lv_obj_t *in = screen.column();
        const auto parts = button(in, {.label = "Theme options"});
        const auto look = select(in, {.label = "Theme", .choices = {{"", "Slate"}}});
        range_slider(in, {.label = "Heat"});
        const auto low = button(in, {.label = "Heat low"});
        CHECK(look->id() == "theme-2" && parts->id() == "theme-options" && low->id() == "heat-low-2");
        std::vector<std::string> ids;
        for (const Affordance &one : screen.registry().list()) {
            CHECK(std::find(ids.begin(), ids.end(), one.id) == ids.end());
            ids.push_back(one.id);
        }
    }
}

// What is entered and isn't there any more isn't named
static void focused_is_there()
{
    const auto says = [](Screen &screen, const char *what) { return to_json(screen.registry(), {.app = "arx-test"}).find(what) != std::string::npos; };
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto add = [&] { return select(in, {.label = "Theme", .choices = {{"", "Slate"}, {"", "Sand"}}}); };
    Ref<Select> look = add();
    Registry &all = screen.registry();
    CHECK(all.operate("theme", {.op = Op::Focus}) == Result::Done && says(screen, "\"focused\":\"theme\""));
    look->set_hidden(true);
    CHECK(!says(screen, "\"focused\":\"theme\"") && says(screen, "\"focused\":null") && all.entered().empty());
    look->set_hidden(false);
    CHECK(says(screen, "\"focused\":\"theme\""));
    const auto over = dialog(*screen.stage, {.title = "Sure?", .buttons = {{.label = "Yes"}}});
    CHECK(!says(screen, "\"focused\":\"theme\""));
    over->close();
    sim::run(400);
    CHECK(says(screen, "\"focused\":\"theme\""));
    look->remove();
    CHECK(!says(screen, "\"focused\":\"theme\""));
    look = add();                       // Another one with that id wasn't entered
    CHECK(!says(screen, "\"focused\":\"theme\"") && all.entered().empty());
    look->set_enabled(false);
    CHECK(all.operate("theme", {.op = Op::Focus}) == Result::NoEffect && all.entered().empty());
}

// A toast with something to press doesn't go from under the dial
static void toasts_wait_for_the_dial()
{
    Screen screen;
    int undone = 0;
    const auto under = button(screen.column(), {.label = "Under"});
    Stage &stage = *screen.stage;
    auto one = toast(stage, {.text = "Deleted", .action = "Undo", .on_action = [&] { undone++; }, .ms = 1000});
    stage.turn_to(one.get(), 0);
    sim::run(5000);
    CHECK(one && stage.focused() == one.get());
    stage.turn_to(under.get(), 0);      // Its time was over long ago
    sim::run(50);
    CHECK(!one && stage.focused() == under.get());
    one = toast(stage, {.text = "Deleted", .action = "Undo", .on_action = [&] { undone++; }, .ms = 1000});
    stage.turn_to(one.get(), 0);
    sim::run(500);
    stage.turn_to(under.get(), 0);      // It still has some
    CHECK(one);
    sim::run(800);
    CHECK(!one);
    one = toast(stage, {.text = "Deleted", .action = "Undo", .on_action = [&] { undone++; }, .ms = 1000});
    stage.turn_to(one.get(), 0);
    sim::run(3000);
    stage.press();
    CHECK(undone == 1 && !one);
}

// A list is no trap: back() lets go of it, and then the dial goes to what is beside it
static void lists_let_go()
{
    Screen screen;
    int picked = -1;
    const auto songs = list(screen.root, {.title = "Songs", .count = 3, .item = [](int i) { return ListItem{.label = "Song " + std::to_string(i + 1)}; }, .on_pick = [&](int i) { picked = i; }});
    const auto find = search_field(screen.root, {.label = "Find", .list = songs});
    Stage &stage = *screen.stage;
    stage.focus(songs.get(), 0, true);
    stage.turn(1);
    CHECK(songs->now() == 1 && stage.held());
    sim::run(20000);
    CHECK(stage.held());                // Time doesn't let go of it
    stage.press();
    CHECK(picked == 1 && stage.held());
    CHECK(stage.back() && !stage.held() && stage.focused() == songs.get());
    stage.turn(1);
    CHECK(stage.focused() == find.get() && songs->now() == 1);
    stage.turn(-1);
    stage.press();                      // Takes it again
    stage.turn(1);
    CHECK(songs->now() == 2 && stage.held());
    find->remove();                     // Alone there is nothing to let go for
    CHECK(!stage.back() && stage.held());
}

// A tap beside all controls lets go, and presses only for a dial that can't be pressed
static void taps_beside()
{
    for (const bool turns_only : {false, true}) {
        Screen screen;
        Theme theme = screen.stage->theme();
        CHECK(!theme.metrics.dial_turns_only);
        theme.metrics.dial_turns_only = turns_only;
        screen.stage->set_theme(theme);
        lv_obj_t *in = screen.column();
        int presses = 0;
        const auto go = button(in, {.label = "Go", .on_press = [&] { presses++; }});
        const auto loud = slider(in, {.label = "Volume", .value = 50});
        Stage &stage = *screen.stage;
        stage.turn_to(go.get(), 0);
        sim::tap(233, 20);
        CHECK(presses == (turns_only ? 1 : 0) && stage.focused() == go.get());
        stage.turn_to(loud.get(), 0);
        sim::tap(233, 20);
        CHECK(stage.held() == turns_only);
        stage.focus(loud.get(), 0, true);
        sim::tap(233, 20);              // Letting go is as it was
        CHECK(!stage.held() && loud->value() == 50);
    }
}

static void pages_have_keys()
{
    const auto keyed = [](const Screen &screen) { return to_json(screen.stage->registry(), {.app = "arx-test"}); };
    {
        Screen screen;
        int deleted = 0;
        Registry &all = screen.registry();
        lv_obj_t *in = screen.column();
        button(in, {.label = "Delete", .on_press = [&] { deleted++; }});
        const std::string first = all.key();
        CHECK(first == "main#0" && keyed(screen).find("\"key\":\"main#0\"") != std::string::npos);
        CHECK(all.operate("delete", {.key = first}) == Result::Done && deleted == 1);
        lv_obj_clean(in);
        screen.stage->new_page();
        button(in, {.label = "Delete", .on_press = [&] { deleted += 10; }});
        const std::string second = all.key();
        CHECK(second != first && keyed(screen).find("\"key\":\"" + second + "\"") != std::string::npos);
        CHECK(all.operate("delete", {.key = first}) == Result::StaleContext && deleted == 1);
        CHECK(std::string(error_key(Result::StaleContext)) == "op.stale_context");
        CHECK(all.operate("delete", {.key = second}) == Result::Done && all.operate("delete", {}) == Result::Done && deleted == 21);
        CHECK(all.operate("gone", {.key = first}) == Result::StaleContext && all.operate("gone", {.key = second}) == Result::Unknown);
        // Something open has a key of its own, for as long as it is
        const auto ask = [&] { return dialog(*screen.stage, {.title = "Sure?", .buttons = {{.label = "Yes", .on_press = [&] { deleted += 100; }}}}); };
        const auto one = ask();
        const std::string open = all.key();
        CHECK(open.find("dialog#") == 0 && all.operate("yes", {.key = second}) == Result::StaleContext && one);
        CHECK(all.operate("back", {.key = second}) == Result::StaleContext && one);
        CHECK(all.operate("back", {.key = open}) == Result::Done);
        sim::run(400);
        CHECK(all.key() == second);
        ask();
        CHECK(all.key() != open && all.operate("yes", {.key = open}) == Result::StaleContext && deleted == 21);
        sim::run(100);
    }
    {
        Screen screen;                  // A value that is held isn't of the new page, and neither is what was entered
        const auto loud = slider(screen.column(), {.label = "Volume", .value = 50});
        select(screen.column(), {.label = "Theme", .choices = {{"", "Slate"}}});
        screen.stage->focus(loud.get(), 0, true);
        screen.registry().operate("theme", {.op = Op::Focus});
        screen.stage->new_page();
        CHECK(!screen.stage->held() && screen.registry().entered().empty() && screen.find("volume").id == "volume");
        CHECK(screen.registry().operate("volume", {.op = Op::Set, .value = 3, .key = screen.registry().key()}) == Result::Done && loud->value() == 3);
        screen.registry().set_boot("b1");
        CHECK(screen.registry().key().find("main#b1.") == 0 && keyed(screen).find(screen.registry().key()) != std::string::npos);
    }
    {
        Screen screen;                  // Never told: another key once nothing of the old page is left
        lv_obj_t *in = screen.column();
        const std::string first = screen.registry().key();
        const auto one = button(in, {.label = "One"}), two = button(in, {.label = "Two"});
        one->remove();
        button(in, {.label = "Three"});
        two->remove();
        CHECK(screen.registry().key() == first);
        const auto over = sheet(*screen.stage);
        button(over->content(), {.label = "In it"});
        over->close();
        sim::run(400);
        toast(*screen.stage, {.text = "Saved"});
        CHECK(screen.registry().key() == first);
        lv_obj_clean(in);
        CHECK(screen.registry().key() != first);        // The toast isn't of a page
        const std::string second = screen.registry().key();
        button(in, {.label = "One"});
        CHECK(screen.registry().key() == second);
    }
    {
        Screen screen;                  // Told once, it is only another one when it is told
        lv_obj_t *in = screen.column();
        screen.stage->new_page();
        const std::string first = screen.registry().key();
        button(in, {.label = "One"});
        lv_obj_clean(in);
        button(in, {.label = "One"});
        CHECK(screen.registry().key() == first);
    }
}

// Data from outside comes in here. What makes no sense is refused and changes nothing, wherever it is sent
static void what_operate_is_given()
{
    const std::vector<Operation> nonsense = {
        {.op = Op::Set, .value = NAN}, {.op = Op::Set, .value = INFINITY}, {.op = Op::Set, .value = -INFINITY}, {.op = Op::Set, .option = "nonsense"},
        {.op = Op::Nudge, .delta = NAN}, {.op = Op::Nudge, .delta = INFINITY}, {.op = Op::Nudge, .delta = 0.5}, {.op = Op::Nudge, .delta = 1e20},
        {.op = Op::Move, .delta = NAN}, {.op = Op::Move, .delta = -INFINITY}, {.op = Op::Focus, .index = NAN}, {.op = Op::Focus, .index = 1000}, {.op = Op::Focus, .index = -1},
        {.op = Op::Select, .option = "nonsense"}, {.op = Op::Invoke, .option = "nonsense"}, {.op = Op::Flip}, {.op = Op::Flip, .option = "false", .on = true},
        {.op = Op::Set, .value = 0.5f, .option = "false"},
    };
    int told = 0, sent = 0;
    const auto hear = [&](auto &&...) { told++; };
    const auto one_choice = [&](int) { told++; };
    const std::vector<Choice> two = {{"", "One"}, {"", "Two"}};
    const std::vector<std::function<void(Screen &, lv_obj_t *)>> all = {
        [&](Screen &, lv_obj_t *in) { button(in, {.label = "A", .on_press = hear}); toggle(in, {.label = "B", .on_change = hear}); checkbox(in, {.label = "C", .on_change = hear}); chip(in, {.label = "D", .on_change = hear}); },
        [&](Screen &, lv_obj_t *in) { segmented(in, {.label = "A", .choices = two, .on_change = hear}); radio(in, {.label = "B", .choices = two, .on_change = hear}); tabs(in, {.label = "C", .choices = two, .on_change = hear}); breadcrumb(in, "D", two, one_choice); },
        [&](Screen &, lv_obj_t *in) { slider(in, {.label = "A", .value = 5, .on_change = hear}); range_slider(in, {.label = "B", .on_change = hear}); dial(in, {.label = "C", .value = 5, .on_change = hear}); number(in, {.label = "D", .value = 5, .on_change = hear}); rating(in, {.label = "E", .value = 2, .on_change = hear}); },
        [&](Screen &, lv_obj_t *in) { card(in, {.title = "A", .on_press = hear}); row(in, {.label = "B", .on_press = hear}); row(in, {.label = "C", .trailing = Trailing::Switch, .on_change = hear}); alert(in, {.title = "D", .can_close = true, .on_close = hear}); accordion(in, {.label = "E", .on_change = hear}); },
        [&](Screen &, lv_obj_t *in) { const auto one = carousel(in, {.label = "A", .on_change = hear}); one->add_page("One"), one->add_page("Two"); wheel(in, {.label = "B", .items = {"One", "Two"}, .on_change = hear}); radial(in, {.label = "C", .items = {{.label = "One"}, {.label = "Two"}}, .on_pick = hear}); },
        [&](Screen &screen, lv_obj_t *) { list(screen.root, "A", {{.label = "One"}, {.label = "Two"}}, one_choice); },
        [&](Screen &, lv_obj_t *in) { select(in, {.label = "A", .choices = two, .on_change = hear}); menu(in, {.label = "B", .items = {{.label = "One", .on_press = hear}}}); },
        [&](Screen &screen, lv_obj_t *) { dialog(*screen.stage, {.title = "A", .buttons = {{.label = "B", .on_press = hear}}, .can_leave = false}); },
        [&](Screen &screen, lv_obj_t *) { toast(*screen.stage, {.text = "A", .action = "Undo", .on_action = hear}); },
        [&](Screen &, lv_obj_t *in) { keypad(in, {.label = "A", .digits = 1, .on_done = hear}); time_picker(in, {.label = "B", .on_change = hear}); calendar(in, {.date = {2026, 12, 28}, .on_change = hear}); },
        [&](Screen &, lv_obj_t *in) { color_picker(in, {.label = "A", .on_change = hear}); color_picker(in, {.label = "B", .on_change = hear, .saturation = 50, .alpha = 50}); color_field(in, {.label = "C", .on_change = hear}); channels(in, {.label = "D", .on_change = hear}); },
        [&](Screen &, lv_obj_t *in) { alpha_slider(in, {.label = "A", .on_change = hear}); swatches(in, {.label = "B", .colors = {{"#fff"}}, .on_change = hear}); color_well(in, {.label = "C", .on_change = hear}); },
        [&](Screen &screen, lv_obj_t *) { now_playing(screen.root, {.title = "A", .seconds = 100, .on_seek = hear, .transport = {.on_previous = hear, .on_next = hear, .on_play = hear}}); },
        [&](Screen &, lv_obj_t *in) { ipv4_field(in, {.label = "A", .on_change = hear}); ipv6_field(in, {.label = "B", .on_change = hear}); prefix_field(in, {.label = "C", .on_change = hear}); mask_field(in, {.label = "D", .on_change = hear}); cidr_field(in, {.label = "E", .on_change = hear}); },
        [&](Screen &, lv_obj_t *in) { port_field(in, {.label = "A", .on_change = hear}); mac_field(in, {.label = "B", .on_change = hear}); network_row(in, {.name = "C", .on_press = hear}); hex_field(in, {.label = "D", .on_change = hear}); code_field(in, {.label = "E", .on_done = hear}); },
        [&](Screen &, lv_obj_t *in) { keyboard(in, {.label = "A", .layout = KeyLayout::Digits, .on_key = hear, .on_done = hear}); secret_field(in, {.label = "B", .on_change = hear}); },
    };
    for (const auto &fill : all) {
        Screen screen;
        fill(screen, screen.column());
        std::string before = to_json(screen.registry(), {.app = "arx-test"});
        const std::vector<Affordance> offered = screen.registry().list();
        CHECK(!offered.empty());
        for (const Affordance &one : offered) {
            for (const Operation &operation : nonsense) {
                if (operation.op == Op::Focus && operation.index.is_one() && !one.choose_from.empty()) {
                    continue;           // Which goes by no index: someone starts choosing
                }
                const Result result = screen.registry().operate(one.id, operation);
                sent++;
                const std::string after = to_json(screen.registry(), {.app = "arx-test"});
                const auto without_seq = [](const std::string &all) { return all.substr(all.find("\"source\"")); };
                CHECK(result != Result::Done && result != Result::Unknown && told == 0 && without_seq(before) == without_seq(after));
                if (result == Result::Done || told || without_seq(before) != without_seq(after)) {
                    printf("  %s, op %d, option \"%s\", value %g\n", one.id.c_str(), static_cast<int>(operation.op), operation.option.c_str(), static_cast<double>(operation.value));
                    told = 0;
                }
                before = after;
            }
        }
    }
    CHECK(sent > 1000);
    CHECK(Whole(3.0).is_one() && Whole(3.0) == 3 && !Whole(NAN).is_one() && !Whole(3e9).is_one() && Whole(-2147483647.0).is_one());
    // As far as an int goes, nothing runs over
    Screen screen;
    lv_obj_t *in = screen.column();
    segmented(in, {.label = "A", .choices = two});
    wheel(in, {.label = "B", .items = {"One", "Two"}, .loops = true});
    time_picker(in, {.label = "C"});
    color_picker(in, {.label = "D"});
    calendar(in, {.label = "E", .date = {2026, 12, 28}});
    slider(in, {.label = "F"});
    for (const int far : {2147483647, -2147483647}) {
        for (const Affordance &one : screen.registry().list()) {
            screen.registry().operate(one.id, {.op = Op::Move, .delta = far});
            screen.registry().operate(one.id, {.op = Op::Nudge, .delta = far});
        }
    }
    CHECK(screen.find("e").items[0].id == "2026-12-01");
}

// Two of them on their way at once don't undo each other
static void flips_say_which_way()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int told = 0;
    const auto light = toggle(in, {.label = "Light", .on_change = [&](bool) { told++; }});
    const auto night = row(in, {.label = "Night", .trailing = Trailing::Switch, .on_change = [&](bool) { told++; }});
    Registry &all = screen.registry();
    for (const char *id : {"light", "night"}) {
        told = 0;
        CHECK(all.operate(id, {.op = Op::Flip, .on = true}) == Result::Done && screen.find(id).on && told == 1);
        CHECK(all.operate(id, {.op = Op::Flip, .on = true}) == Result::Done && screen.find(id).on && told == 1);
        CHECK(all.operate(id, {.op = Op::Flip}) == Result::BadArguments && screen.find(id).on && told == 1);
        CHECK(all.operate(id, {.op = Op::Flip, .on = false}) == Result::Done && !screen.find(id).on && told == 2);
        CHECK(all.operate(id, {.op = Op::Set, .value = 1}) == Result::Done && all.operate(id, {.op = Op::Set, .value = 2}) == Result::BadArguments && screen.find(id).on && told == 3);
    }
    CHECK(light->on() && night->on());
}

// Done means that something was left
static void back_for_others()
{
    Screen screen;
    Stage &stage = *screen.stage;
    Registry &all = screen.registry();
    const auto low = sheet(stage, {.title = "Lamp"});
    const auto bright = slider(low->content(), {.label = "Bright", .value = 10});
    button(low->content(), {.label = "Off"});
    stage.focus(bright.get(), 0, true);
    CHECK(stage.back() && !stage.held() && low);        // The dial's own lets go first
    stage.focus(bright.get(), 0, true);
    CHECK(all.operate("back", {}) == Result::Done);     // Who sends this can't see that something is held
    sim::run(400);
    CHECK(!low && all.operate("back", {}) == Result::Unknown);
    // One that opens another as it closes was left, and one that ends the whole screen, too
    const auto first = dialog(stage, {.title = "One", .buttons = {{.label = "Ok"}}});
    first->on_closed([&] { dialog(stage, {.title = "Two", .buttons = {{.label = "Ok"}}}); });
    CHECK(all.operate("back", {}) == Result::Done && all.contexts().size() == 2);
}

static void toasts_wait_for_each_other()
{
    Screen screen;
    int undone = 0;
    const auto under = button(screen.column(), {.label = "Under"});
    Stage &stage = *screen.stage;
    const auto say = [&](const char *text) { return toast(stage, {.text = text, .action = "Undo", .on_action = [&] { undone++; }, .ms = 1000}); };
    auto one = say("One");
    auto two = say("Two");              // The dial isn't on it, so its place is taken
    CHECK(!one && two);
    stage.turn_to(two.get(), 0);
    one = say("Three");
    CHECK(one && two && two->offered() && !one->offered() && screen.find("undo-2").id.empty() + screen.find("undo").id.empty() == 1);
    const auto last = say("Four");      // Of those that wait, only the last one
    CHECK(!one && last && two && !last->offered());
    sim::run(3000);
    CHECK(two && last);                 // And its time hasn't begun
    stage.press();
    CHECK(undone == 1 && !two && last->offered());
    sim::run(500);
    CHECK(last);
    sim::run(700);
    CHECK(!last);
    // Left instead of used
    one = say("One");
    stage.turn_to(one.get(), 0);
    two = say("Two");
    stage.turn_to(under.get(), 0);
    CHECK(!one && two && two->offered());
    // The screen goes while one waits
    stage.turn_to(two.get(), 0);
    say("Three");
}

static void what_a_picker_tells()
{
    Screen screen;
    PickedColor told = {};
    uint32_t plain = 0;
    const auto one = color_picker(screen.column(), {.label = "Accent", .hue = 200, .light = 40, .on_change = [&](const PickedColor &color) { told = color; }, .saturation = 70, .alpha = 80});
    const auto lamp = color_picker(screen.column(), {.label = "Lamp", .on_change = [&](uint32_t rgb) { plain = rgb; }});
    Registry &all = screen.registry();
    CHECK(all.operate("accent-saturation", {.op = Op::Set, .value = 60}) == Result::Done);
    CHECK(told.rgb == one->color() && told.hue == 200 && told.saturation == 60 && told.light == 40 && told.alpha == 80);
    CHECK(all.operate("accent-light", {.op = Op::Set, .option = "#3d9bff80"}) == Result::Done && told.rgb == 0x3D9BFF && told.hue == 211 && told.saturation == 100 && told.light == 62 && told.alpha == 50);
    CHECK(all.operate("lamp-hue", {.op = Op::Set, .value = 120}) == Result::Done && plain == 0x00FF00 && lamp->color() == plain);
}

// After back(), a press holds the first part again
static void parts_begin_again()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto heat = range_slider(in, {.label = "Heat", .low = 20, .high = 40});
    const auto wake = time_picker(in, {.label = "Wake", .hour = 6});
    const auto lamp = color_picker(in, {.label = "Lamp", .hue = 100});
    Stage &stage = *screen.stage;
    for (const Ref<Component> &one : std::vector<Ref<Component>>{heat, wake, lamp}) {
        stage.focus(one.get(), 0, true);
        stage.press();                  // The second part
        CHECK(stage.held() && stage.back() && !stage.held());
        stage.press();
        stage.turn(1);
        stage.back();
    }
    CHECK(heat->low() == 21 && heat->high() == 40 && wake->hour() == 7 && wake->minute() == 0 && lamp->hue() == 104 && lamp->light() == 50);
}

// What used to be only methods
static void starting_options()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    Registry &all = screen.registry();
    int calls = 0;
    const auto save = button(in, {.label = "Save", .on_press = [&] { calls++; }, .loading = true});
    CHECK(save->loading() && save->stops() == 1 && all.operate("save", {}) == Result::NoEffect);
    const auto scan = button(in, {.label = "Scan", .on_press = [&] { calls++; }, .disabled = true, .why_disabled = "The lid is open"});
    CHECK(!scan->enabled() && screen.find("scan").why_disabled == "The lid is open" && all.operate("scan", {}) == Result::NoEffect && calls == 0);
    CHECK(to_json(all, {.app = "arx-test", .more = true}).find("\"enabled\":false,\"why\":\"The lid is open\"") != std::string::npos);
    CHECK(to_json(all, {.app = "arx-test"}).find("\"why\"") == std::string::npos);
    scan->set_enabled(false, "It is warming up");
    CHECK(screen.find("scan").why_disabled == "It is warming up");
    scan->set_enabled(true);
    CHECK(screen.find("scan").why_disabled.empty() && scan->enabled());
    const auto gone = slider(in, {.label = "Gone", .hidden = true});
    CHECK(!gone->offered() && screen.find("gone").id.empty());
    gone->set_hidden(false);
    CHECK(screen.find("gone").id == "gone");
    const auto music = now_playing(in, {.title = "A", .seconds = 100, .on_seek = [](float) {}, .disabled = true, .why_disabled = "Offline"});
    CHECK(!screen.find("player-play").enabled && screen.find("player-play").why_disabled == "Offline" && !screen.find("player-position").enabled);
    music->remove();

    const auto rooms = carousel(in, {.label = "Rooms", .height = 100, .on_change = [&](int) { calls++; }, .chosen = 1});
    for (const char *room : {"Kitchen", "Hall", "Attic"}) {
        rooms->add_page(room);
    }
    sim::run(300);
    CHECK(rooms->now() == 1 && calls == 0 && lv_obj_get_scroll_x(rooms->obj()) == lv_obj_get_width(rooms->obj()));
    int stars = -1;
    const auto stay = rating(in, {.label = "Stay", .value = 2, .on_change = [&](int value) { stars = value; }});
    CHECK(all.operate("stay", {.op = Op::Nudge, .delta = 1}) == Result::Done && stars == 3 && stay->value() == 3);
    stay->on_change([&](int value) { stars = 10 * value; });
    stay->nudge(1);
    CHECK(stars == 40);

    int closed = 0;
    const auto hear = [&] { closed++; };
    for (const std::function<void()> &open : std::vector<std::function<void()>>{[&] { dialog(*screen.stage, {.title = "A", .on_closed = hear}); }, [&] { sheet(*screen.stage, {.on_closed = hear}); },
                                                                                [&] { popover(*save, 0, hear); }, [&] { chooser(*screen.stage, {.id = "c", .list = {.count = 1}, .on_closed = hear}); }}) {
        closed = 0;
        open();
        CHECK(closed == 0 && all.operate("back", {}) == Result::Done && closed == 1);
        sim::run(400);
        CHECK(closed == 1);
    }

    Screen other;                       // Where a list is, for an app that keeps it
    std::vector<int> moves;
    const auto songs = list(other.root, {.title = "Songs", .count = 5, .item = [](int i) { return ListItem{.label = "Song " + std::to_string(i)}; }, .focused = 1, .on_focus = [&](int i) { moves.push_back(i); }});
    other.stage->focus(songs.get(), 0, true);
    other.stage->turn(2);
    other.stage->turn(9);
    other.stage->turn(1);               // The end already
    songs->show(0);                     // Not by a person
    CHECK((moves == std::vector<int>{3, 4}));
    CHECK(other.registry().operate("songs", {.op = Op::Move, .delta = 1}) == Result::Done && other.registry().operate("songs", {.op = Op::Focus, .index = 3}) == Result::Done);
    CHECK((moves == std::vector<int>{3, 4, 1, 3}));
    sim::run(400);
    sim::drag(233, 350, 0, -80, 900);
    CHECK(moves.size() == 5 && moves.back() == 4 && songs->now() == 4);
}

// What a form needs from every field
static void what_fields_say()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    Registry &all = screen.registry();
    const auto address = ipv4_field(in, {.label = "Address", .kind = Ipv4Kind::Host, .prefix = 24, .required = true});
    CHECK(address->value().empty() && !address->is_valid() && address->why_not().id == "required" && screen.find("address").required && screen.find("address").why_not.id == "required");
    CHECK(address->why_not("192.168.1.0").id == "network_itself" && address->why_not("192.168.1.255").id == "broadcast" && address->why_not("224.0.0.1").id == "not_for_a_device" && address->why_not("1.2.3").id == "not_ipv4");
    CHECK(!address->why_not("192.168.1.5") && address->set_value("192.168.1.5") && address->is_valid() && screen.find("address").why_not.id.empty());
    CHECK(all.operate("address-part-4", {.op = Op::Set, .value = 255}) == Result::Done && address->why_not().words == "Broadcast");
    address->clear();
    CHECK(address->value().empty() && address->why_not().words == "Required");
    address->set_value("192.168.1.5");
    CHECK(!screen.find("address").changed && screen.find("address").now.empty());
    address->set_changed(true);
    address->set_now("192.168.1.9");
    CHECK(screen.find("address").changed && screen.find("address").now == "192.168.1.9" && address->value() == "192.168.1.5");
    CHECK(to_json(all, {.app = "arx-test", .more = true}).find("\"state\":{\"enabled\":true,\"now\":\"192.168.1.9\",\"required\":true,\"changed\":true}") != std::string::npos);
    sim::run(50);                       // It is drawn
    const auto name = text_field(in, {.label = "Name", .max_length = 5, .validate = [](const std::string &text) { return Verdict{text != "root", text == "root" ? "Taken" : "", "taken"}; }, .required = true, .now = "Ada"});
    CHECK(name->why_not().id == "required" && name->why_not("abcdef").id == "too_long" && name->why_not("a\n").id == "not_text" && !name->why_not("abc"));
    CHECK(name->why_not("root").id == "taken" && name->why_not("root").words == "Taken" && screen.find("name").now == "Ada");
    const auto secret = secret_field(in, {.label = "Key", .value = "x", .changed = true, .now = "hunter2"});
    CHECK(screen.find("key").changed && screen.find("key").now.empty() && to_json(all, {.app = "arx-test", .more = true}).find("hunter2") == std::string::npos);
    const auto port = port_field(in, {.label = "Port", .changed = true});
    CHECK(screen.find("port").changed && port->why_not("0").id == "not_a_port" && port->is_valid());
    CHECK(host_field(in, {.label = "Host"})->why_not().id == "required" && !host_field(in, {.label = "Host", .allow_empty = true})->why_not());
    const auto code = code_field(in, {.label = "Code", .digits = 3});
    CHECK(code->is_valid() && code->why_not("12").id == "incomplete" && code->why_not("12a").id == "not_a_code");
    CHECK(hex_field(in, {.label = "Bytes"})->why_not("dead").id == "wrong_length" && hex_field(in, {.label = "Bytes"})->why_not("de:ad-be:ef").id == "wrong_separators" && hex_field(in, {.label = "Bytes"})->why_not("xx").id == "not_hex");
    CHECK(color_field(in, {.label = "Color"})->why_not("#12345678").id == "no_alpha_here" && color_field(in, {.label = "Color"})->why_not("red").id == "not_a_color");
    // In another language, all of them or some
    set_reason_words([](const std::string &id) { return id == "required" ? "Fehlt" : id == "changed_elsewhere" ? "Ist jetzt {now}" : ""; });
    CHECK(because("required").words == "Fehlt" && because("too_long").words == "Too long");
    sim::run(50);
    set_reason_words({});
    std::vector<std::string> ids;
    for (const ReasonWords &one : all_reasons()) {
        CHECK(std::find(ids.begin(), ids.end(), one.id) == ids.end() && *one.words);
        ids.push_back(one.id);
    }
}

// A press that was meant to pause and comes late doesn't play
static void play_is_a_toggle()
{
    Screen screen;
    std::vector<bool> told;
    const auto one = transport(screen.column(), {.playing = true, .on_next = [] {}, .on_play = [&](bool on) { told.push_back(on); }});
    Registry &all = screen.registry();
    const Affordance play = screen.find("player-play");
    CHECK(play.kind == Kind::Toggle && play.label == "Play" && play.on && play.primary && screen.find("player-next").kind == Kind::Action);
    one->set_playing(false);            // The song ended
    CHECK(screen.find("player-play").label == "Play" && !screen.find("player-play").on);
    CHECK(all.operate("player-play", {.op = Op::Flip, .on = false}) == Result::Done && all.operate("player-play", {}) == Result::Unsupported && all.operate("player-play", {.op = Op::Flip}) == Result::BadArguments && told.empty());
    CHECK(all.operate("player-play", {.op = Op::Flip, .on = true}) == Result::Done && told == std::vector<bool>{true} && one->playing());
    CHECK(all.operate("player-play", {.op = Op::Set, .value = 0}) == Result::Done && told.size() == 2 && !one->playing());
    screen.stage->turn_to(one.get(), 0);
    screen.stage->press();              // Whoever sees the button gets what it shows
    CHECK(told.size() == 3 && one->playing());
}

static void lists_stay_with_their_row()
{
    for (const bool given : {true, false}) {
        Screen screen;
        std::vector<std::string> mail = {"a", "b", "c"};
        std::string picked;
        const auto all = list(screen.root, {.title = "Mail", .count = 3, .item = [&](int i) { return ListItem{.id = given ? mail[static_cast<size_t>(i)] : "", .label = mail[static_cast<size_t>(i)]}; },
                                            .on_pick = [&](int i) { picked = mail[static_cast<size_t>(i)]; }});
        Stage &stage = *screen.stage;
        const auto change = [&](std::vector<std::string> to) { mail = std::move(to), all->set_count(static_cast<int>(mail.size())); };
        stage.focus(all.get(), 0, true);
        stage.turn(1);
        const std::string key = screen.registry().key();
        change({"new", "a", "b", "c"});
        CHECK(all->now() == 2 && stage.held() && screen.find("mail").focused == 2 && screen.registry().key() == key);
        stage.press();
        CHECK(picked == "b");
        change({"b", "c"});
        CHECK(all->now() == 0 && screen.registry().key() == key);
        change({"x", "y", "b"});
        CHECK(all->now() == 2);
        // Its row is gone: the number stays, and what was meant for the row before doesn't reach the one there now
        picked.clear();
        change({"x", "y", "z", "b2"});
        CHECK(all->now() == 2 && stage.held() && screen.registry().key() != key);
        CHECK(screen.registry().operate("mail", {.op = Op::Select, .key = key}) == Result::StaleContext && picked.empty());
        CHECK(screen.registry().operate("mail", {.op = Op::Select, .key = screen.registry().key()}) == Result::Done && picked == "z");
        change({"x"});
        CHECK(all->now() == 0 && stage.held());
        change({});
        CHECK(!stage.held());
        change({"p", "q"});
        CHECK(all->now() == 0);
        sim::run(100);
    }
    {
        Screen screen;                  // Also one that is open over the page, which can be closed as before
        std::vector<std::string> rows = {"a", "b"};
        const auto over = chooser(*screen.stage, {.id = "pick", .list = {.id = "pick", .count = 2, .item = [&](int i) { return ListItem{.label = rows[static_cast<size_t>(i)]}; }}});
        const std::string key = screen.registry().key();
        auto &inside = static_cast<List &>(*screen.stage->focused());
        rows = {"c", "d"};
        inside.set_count(2);
        CHECK(screen.registry().key() != key && screen.registry().key().find("pick#") == 0);
        CHECK(screen.registry().operate("back", {.key = key}) == Result::StaleContext && screen.registry().operate("back", {}) == Result::Done);
        sim::run(400);
        CHECK(!over && screen.registry().contexts().size() == 1);
    }
    Screen screen;
    const auto rooms = carousel(screen.column(), {.label = "Rooms", .height = 100});
    for (const char *room : {"Kitchen", "Hall", "Hall", "\xC3\xA9"}) {
        rooms->add_page(room);
    }
    const Affordance pages = screen.find("rooms");
    CHECK(pages.items[0].id == "kitchen" && pages.items[1].id == "hall" && pages.items[2].id == "hall-2" && pages.items[3].id == "page-4");
    CHECK(screen.registry().operate("rooms", {.op = Op::Select, .option = "hall-2"}) == Result::Done && rooms->now() == 2 && screen.registry().operate("rooms", {.op = Op::Select, .option = "page-2"}) == Result::UnknownOption);
}

static void minutes_nobody_touched()
{
    Screen screen;
    int hour = -1, minute = -1;
    const auto wake = time_picker(screen.column(), {.label = "Wake", .hour = 7, .minute = 57, .step = 5, .on_change = [&](int h, int m) { hour = h, minute = m; }});
    Registry &all = screen.registry();
    CHECK(wake->minute() == 57 && screen.find("wake-minute").value == 57 && screen.find("wake-minute").value <= screen.find("wake-minute").max);
    CHECK(all.operate("wake-hour", {.op = Op::Nudge, .delta = 1}) == Result::Done && hour == 8 && minute == 57);
    CHECK(all.operate("wake-minute", {.op = Op::Nudge, .delta = -1}) == Result::Done && hour == 8 && minute == 55 && wake->minute() == 55);
    CHECK(all.operate("wake-minute", {.op = Op::Nudge, .delta = -1}) == Result::Done && minute == 50 && screen.find("wake-minute").max == 55);
    wake->set(8, 57);
    CHECK(wake->minute() == 57 && all.operate("wake-minute", {.op = Op::Nudge, .delta = 1}) == Result::Done && minute == 0 && hour == 8);
    wake->set(8, 57);
    screen.stage->focus(wake.get(), 0, true);
    screen.stage->turn(1);
    CHECK(hour == 9 && minute == 57);
    screen.stage->press();
    screen.stage->turn(-2);
    CHECK(hour == 9 && minute == 50);
}

static void closed_and_back()
{
    Screen screen;
    const auto one = alert(screen.column(), {.title = "No network", .can_close = true});
    Registry &all = screen.registry();
    CHECK(all.operate("close-no-network", {}) == Result::Done && !one->offered());
    one->set("No network", "");         // It said that already
    CHECK(!one->offered());
    one->set("Disk full", "");
    CHECK(one->offered() && screen.find("close-no-network").label == "Close Disk full");
    all.operate("close-no-network", {});
    one->set("Disk full", "Delete something.");
    CHECK(one->offered());
    one->set_hidden(true);              // That was the app, and not a person
    one->set("Else", "");
    CHECK(!one->offered());
    sim::run(50);
}

static void values_stay_in_range()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto within = [&](const char *id) {
        const Affordance one = screen.find(id);
        return !one.id.empty() && one.value >= one.min && one.value <= one.max;
    };
    now_playing(in, {.title = "A", .seconds = 215, .at = 215.4f, .on_seek = [](float) {}});
    range_slider(in, {.label = "Heat", .low = -10, .high = 400});
    slider(in, {.label = "Volume", .value = 400});
    rating(in, {.label = "Stars", .value = 9});
    alpha_slider(in, {.label = "Tint", .value = 140});
    color_picker(in, {.label = "Lamp", .hue = 400, .light = 140});
    color_picker(in, {.label = "Accent", .saturation = 300, .alpha = 120});
    for (const char *id : {"player-position", "heat-low", "heat-high", "volume", "stars", "tint", "lamp-hue", "lamp-light", "accent-saturation", "accent-alpha"}) {
        CHECK(within(id));
    }
    CHECK(screen.find("player-position").value == 215 && screen.find("heat-low").value == 0 && screen.find("heat-high").value == 100);
    CHECK(wheel(in, {.label = "Size", .items = {"S", "L"}, .chosen = 7})->chosen() == 1);
    CHECK(progress(in, {.value = 3})->value() == 1);
    const auto days = calendar(in, {.label = "Day", .date = {0, 0, 0}});
    CHECK(screen.find("day").total == 31 && days->date().month == 1 && days->date().day == 1);
    sim::run(100);
}

// What it draws over its ends is there as soon as there is more
static void pages_grow()
{
    Screen screen;
    const auto all = page(screen.root, {.title = "Help"});
    const auto first = accordion(all->content(), {.label = "First"});
    for (const char *name : {"One", "Two", "Three", "Four", "Five", "Six"}) {
        button(first->content(), {.label = name, .width = FILL});
    }
    sim::run(300);
    CHECK(lv_obj_get_scroll_bottom(all->obj()) <= 0);
    first->activate(0);
    sim::run(800);
    CHECK(lv_obj_get_scroll_bottom(all->obj()) > 0);
    const std::vector<uint16_t> seen = sim::pixels;
    lv_obj_invalidate(screen.root);
    sim::run(50);
    CHECK(seen == sim::pixels);
    for (int i = 0; i < 9; i++) {
        screen.stage->turn(1);
    }
    CHECK(screen.stage->focused() && screen.stage->focused()->label() == "Six");
    sim::run(500);
    first->activate(0);                 // And it doesn't stay beyond its end when it gets shorter
    sim::run(800);
    CHECK(lv_obj_get_scroll_bottom(all->obj()) >= 0 || lv_obj_get_scroll_y(all->obj()) == 0);
}
