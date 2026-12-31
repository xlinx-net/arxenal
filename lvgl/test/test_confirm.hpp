#pragma once

// What can't be undone. Included by test_arx.cpp after test_fourth.hpp

static void holding_by_hand()
{
    Screen screen;
    int done = 0;
    const auto one = hold_to_confirm(screen.column(), {.label = "Erase", .ms = 1000, .on_confirm = [&] { done++; }});
    const lv_point_t at = middle(*one);
    sim::press(at.x, at.y);
    sim::run(400);
    CHECK(one->share() > 0.3f && one->share() < 0.8f && done == 0);
    sim::release();
    CHECK(done == 0 && one->share() == 0 && one->refused().id == "hold_longer");
    sim::press(at.x, at.y);
    CHECK(!one->refused());
    sim::run(3000);
    CHECK(done == 1 && one->share() == 1);
    sim::release();
    CHECK(done == 1 && one->share() == 0 && !one->refused());
    // A finger that leaves it, or a page that is scrolled, ends it
    sim::press(at.x, at.y);
    sim::run(300);
    sim::finger = {at.x, at.y + 150};
    sim::run(3000);
    CHECK(done == 1 && one->share() == 0);
    sim::release();
    // It is gone while it is held
    screen.stage->turn_to(one.get(), 0);
    screen.stage->press_down();
    one->remove();
    sim::run(3000);
    screen.stage->press_up();
    CHECK(done == 1);
}

static void holding_ends_with_what_it_is_on()
{
    Screen screen;
    int done = 0;
    const auto one = hold_to_confirm(screen.column(), {.label = "Erase", .ms = 500, .on_confirm = [&] { done++; }});
    screen.stage->turn_to(one.get(), 0);
    for (const bool hides : {false, true}) {
        screen.stage->press_down();
        sim::run(100);
        const auto over = hides ? Ref<Dialog>() : dialog(*screen.stage, {.title = "Wait", .buttons = {{.label = "Ok"}}});
        one->set_hidden(hides);
        sim::run(2000);
        CHECK(done == 0);
        screen.stage->press_up();
        one->set_hidden(false);
        if (over) {
            over->close();
        }
        sim::run(100);
    }
    // One that is gone after it was confirmed
    const auto last = hold_to_confirm(screen.root, {.label = "Last", .ms = 100});
    const auto other = hold_to_confirm(screen.root, {.label = "Other", .ms = 100, .on_confirm = [&] { last->remove(), done = 9; }});
    screen.stage->turn_to(other.get(), 0);
    screen.stage->press_down();
    sim::run(500);
    CHECK(done == 9 && !last);
}

static void sliding_by_hand()
{
    Screen screen;
    int done = 0;
    const auto one = slide_to_confirm(screen.column(), {.label = "Power off", .on_confirm = [&] { done++; }});
    const lv_point_t at = middle(*one);
    const int left = at.x - 150;
    sim::drag(left, at.y, 200, 0);
    CHECK(done == 0 && one->refused().id == "slide_further" && one->at() == 0);
    sim::drag(left, at.y, 300, 0);
    CHECK(done == 1 && !one->refused() && one->at() == 0);
    sim::tap(at.x, at.y);
    CHECK(done == 1 && one->refused().id == "slide_further");
    // Its end is the yes, and the rest of the same drag is none
    sim::press(left, at.y);
    for (const int x : {100, 200, 300, 200, 60}) {
        sim::finger = {left + x, at.y};
        sim::run(40);
    }
    CHECK(done == 2);
    sim::release();
    CHECK(done == 2 && !one->refused() && one->at() == 0);
    sim::press(left, at.y);                     // Nearly, and back
    for (const int x : {100, 200, 60}) {
        sim::finger = {left + x, at.y};
        sim::run(40);
    }
    sim::release();
    CHECK(done == 2 && one->refused().id == "slide_further");
    // It is all there is for the dial: the same turning doesn't do it twice, but turning back and on does
    screen.stage->turn(9);
    CHECK(done == 2);
    for (int i = 0; i < 40; i++) {
        screen.stage->turn(1);
    }
    CHECK(done == 3 && one->at() == 0);
    screen.stage->turn(-1), screen.stage->turn(10);
    CHECK(done == 4);
    done = 1;
    one->set_enabled(false);
    sim::drag(left, at.y, 300, 0);
    CHECK(done == 1 && screen.registry().operate("power-off", {.op = Op::Confirm, .key = screen.registry().key()}) == Result::NoEffect);
}

static void reading_by_hand()
{
    Screen screen;
    int done = 0;
    std::string text;
    for (int i = 0; i < 40; i++) {
        text += "Line number " + std::to_string(i) + " of these terms. ";
    }
    const auto one = read_first(screen.column(), {.title = "Terms", .text = text, .button = "I agree", .on_confirm = [&] { done++; }});
    CHECK(!one->is_read() && screen.find("terms").read_first.find("Terms. Line number 0") == 0);
    tap(*one, 1);
    CHECK(done == 0 && one->refused().id == "read_it_first");
    const lv_point_t at = middle(*one, 0);
    for (int i = 0; i < 40 && !one->is_read(); i++) {
        sim::drag(at.x, at.y + 40, 0, -80, 100);
    }
    CHECK(one->is_read() && !one->refused());
    tap(*one, 1);
    CHECK(done == 1);
    const std::string key = screen.registry().key();
    one->set_text("Terms", text);
    CHECK(one->is_read() && screen.registry().key() == key);        // The same says nothing new
    one->set_text("Terms", text + "More.");
    CHECK(!one->is_read() && screen.registry().key() != key);
    CHECK(read_first(screen.root, {.text = "Short.", .button = "Ok"})->is_read());
}

static void confirming_everywhere()
{
    everywhere([](lv_obj_t *in) {
        hold_to_confirm(in, {.label = "Delete the log", .icon = &icons::trash});
        slide_to_confirm(in, {.label = "Power off", .icon = &icons::power});
        read_first(in, {.title = "Before you sail", .text = "Bring it back with a full tank. Whoever scratches it tells the harbour master. Dogs are welcome, but not at the wheel.", .button = "I agree"});
        hold_to_confirm(in, {.label = "Erase", .width = NATURAL, .disabled = true});
    });
}
