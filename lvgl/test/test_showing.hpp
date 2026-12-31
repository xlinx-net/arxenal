#pragma once

// Codes, logs and tables. Included by test_arx.cpp

static void lines_arriving()
{
    Screen screen;
    const auto one = log_view(screen.column(), {.label = "Engine", .rows = 3, .most = 10});
    CHECK(one->follows() && one->count() == 0 && screen.find("engine").focused == -1 && screen.registry().operate("engine", {.op = Op::Select}) == Result::NoEffect);
    for (int i = 0; i < 25; i++) {
        one->add("Line " + std::to_string(i + 1));
    }
    CHECK(one->count() == 10 && screen.find("engine").items[0].id == "line-16" && screen.find("engine").focused == 9);
    const lv_point_t at = middle(*one);
    sim::drag(at.x, at.y - 20, 0, 60);
    CHECK(!one->follows() && one->unseen() == 0);
    const int before = screen.find("engine").focused;
    const std::string id = screen.find("engine").items[static_cast<size_t>(before)].id;
    one->add("New"), one->add("Newer");
    const Affordance now = screen.find("engine");
    CHECK(one->unseen() == 2 && now.label == "Engine: 2 new" && now.items[static_cast<size_t>(now.focused)].id == id);      // What is in view stays
    for (int i = 0; i < 40; i++) {
        one->add("More");
    }
    CHECK(!one->follows() && one->unseen() >= 10 - 3 && screen.find("engine").focused == 2);            // Until it is what goes
    sim::run(100);
    lv_area_t area;
    lv_obj_get_coords(one->obj(), &area);
    sim::tap(area.x2 - 40, area.y2 - 22);
    CHECK(one->follows() && one->unseen() == 0);
    one->clear();
    CHECK(one->count() == 0 && one->follows());
    one->add("After");
    CHECK(screen.find("engine").items[0].id == "line-68");
}

static void tables_and_codes()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto rows = key_values(in, {.rows = {{"Name", "Aurora"}, {"Name", "Old"}, {"", "x", "own"}}});
    CHECK(rows->set_value("name-2", "Older") && rows->set_value("own", "y") && !rows->set_value("nothing", "z"));
    CHECK(rows->reads() == "Name: Aurora. Name: Older. y");
    const auto code = qr_code(in, {.label = "Pair", .text = "hunter2"});
    CHECK(code->fits() && code->reads() == "Pair, QR code" && code->code().size == 21);
    CHECK(!code->set_text(std::string(272, 'x')) && !code->fits() && code->reads() == "Pair, Too long" && code->set_text("x"));
    const auto text = code_block(in, {.text = "one\ntwo\nthree", .rows = 2});
    CHECK(text->stops() == 1);
    screen.stage->focus(text.get(), 0, true);
    screen.stage->turn(99);
    text->set_text("");
    screen.stage->turn(-99);
    sim::run(100);
    const auto steps = step_progress(in, {.steps = {"One", "Two"}, .step = 9, .value = 3});
    CHECK(steps->step() == 2 && steps->reads() == "All done");
    steps->set(0, 0.25f);
    CHECK(steps->reads() == "Step 1 of 2, One, 25%");
    steps->set(-4, NAN);
    CHECK(steps->reads() == "Step 1 of 2, One");
    int added = 0;
    const auto none = empty(in, {.title = "No music", .action = "Add some", .on_action = [&] { added++; }});
    CHECK(screen.registry().operate("add-some", {}) == Result::Done && added == 1 && none->reads() == "No music");
    Screen other;
    tap(*empty(other.column(), {.title = "No music", .action = "Add some", .on_action = [&] { added++; }}));
    CHECK(added == 2 && empty(other.root, {.title = "Quiet"})->stops() == 0);
}

static void showing_everywhere()
{
    everywhere([](lv_obj_t *in) {
        qr_code(in, {.label = "Pair", .text = "https://arx.invalid/pair?code=1234"});
        qr_code(in, {.text = std::string(400, 'x'), .size = 60});
        const auto log = log_view(in, {.label = "Engine", .lines = {"A line that is much too long for any of these screens to have room for it", "b", "c", "d", "e", "f"}, .rows = 3});
        log->turned(-2);
        log->add("g");
        log_view(in, {});
        key_values(in, {.title = "Boat", .rows = {{"Name", "Aurora"}, {"Harbour", "Behind the old mill, second jetty on the left"}, {"", ""}}});
        code_block(in, {.label = "Key", .text = "8f14 e45f\n\ta\xC3\xA9\n\n", .numbers = true});
        code_block(in, {.text = std::string(300, 'm'), .rows = 3});
        badge_row(in, {.badges = {{.text = "New"}, {}, {.text = "A badge with far more text than anybody should put in one of these"}, {.text = "Last"}}, .align = Align::Right});
        badge_row(in, {});
        step_progress(in, {.steps = {"Account", "Address"}, .step = 1, .value = 0.4f});
        step_progress(in, {});
        empty(in, {.icon = &icons::bell, .title = "All quiet", .text = "Messages show up here.", .action = "Send one"});
    });
}
