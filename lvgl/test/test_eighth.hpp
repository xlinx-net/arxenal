#pragma once

// What the second review found: docs/review/lvgl-review-2.md. Each was seen failing before it was mended. Included by test_arx.cpp after
// test_seventh.hpp. The numbers are the review's

// --- 1 to 5: what a callback may do -------------------------------------------------------------------------------

// 1: what lets go opens something, and the dial was on its way elsewhere
static void letting_go_opens_something()
{
    for (const bool by_finger : {false, true}) {
        Screen screen;
        lv_obj_t *in = screen.column();
        int pressed = 0;
        const auto spring = fader(in, {.label = "Bend", .min = -100, .max = 100, .length = 120, .sprung = true, .on_change = [&](float value) {
            if (value == 0) {
                dialog(*screen.stage, {.title = "Back", .buttons = {{.label = "Ok"}}});
            }
        }});
        const auto other = button(in, {.label = "Other", .on_press = [&] { pressed++; }});
        screen.stage->focus(spring.get(), 0, true), screen.stage->turn(3);
        if (by_finger) {
            tap(*other);
        } else {
            screen.stage->focus(other.get());
        }
        // The tap was for the button before anything covered it. By now something does, and it stays as it is
        CHECK(spring->value() == 0 && screen.stage->focused() && screen.stage->focused()->id() == "ok" && pressed == 0);
        CHECK(screen.stage->back() && !screen.stage->back());
    }
}

// 2: what lets go deletes the whole screen, on every way there
static void letting_go_deletes_the_screen()
{
    for (int way = 0; way < 9; way++) {
        Screen screen;
        lv_obj_t *in = screen.column();
        int told = 0;
        const auto spring = fader(in, {.label = "Bend", .min = -100, .max = 100, .length = 120, .sprung = true, .on_change = [&](float value) {
            if (value == 0) {
                told++;
                lv_obj_t *next = lv_obj_create(nullptr);
                lv_screen_load(next);
                lv_obj_delete(screen.root);
                screen.root = next;
            }
        }});
        const auto other = button(in, {.label = "Other"});
        const Ref<Stage> stage = screen.stage;
        stage->focus(spring.get(), 0, true), stage->turn(3);
        switch (way) {
        case 0: stage->let_go(); break;
        case 1: stage->focus(other.get()); break;
        case 2: stage->press(); break;
        case 3: stage->back(); break;
        case 4: spring->set_enabled(false, "It is over"); break;
        case 5: spring->set_hidden(true); break;
        case 6: stage->new_page(); break;
        case 7: stage->tapped_beside(); break;
        default: dialog(*stage, {.title = "Over it"}); break;
        }
        CHECK(told == 1 && !stage && !spring && !other);
        sim::run(100);
    }
}

// The same after 8 seconds, by the timer. A list has something to say there, too
static void time_deletes_the_screen()
{
    class Leaving final : public Component {
    public:
        Leaving(lv_obj_t *parent, std::function<void()> told) : Component(parent, "leaving", {}), _told(std::move(told)) {}
        int stops() const override { return 1; }
        bool holds() const override { return true; }
        void let_go() override { call(_told); }

    protected:
        Extent measure(int) override { return {100, 40}; }

    private:
        std::function<void()> _told;
    };
    Screen screen;
    int told = 0;
    lv_obj_t *in = screen.column();
    const auto one = make<Leaving>(in, [&] {
        told++;
        lv_obj_t *next = lv_obj_create(nullptr);
        lv_screen_load(next);
        lv_obj_delete(screen.root);
        screen.root = next;
    });
    button(in, {.label = "Other"});
    screen.stage->focus(one.get(), 0, true);
    sim::run(9000);
    CHECK(told == 1 && !screen.stage && !one);
}

// 3: what is tapped or dragged is gone once the one before it let go
static void what_is_touched_goes()
{
    using Make = std::function<Component *(lv_obj_t *)>;
    const std::vector<std::pair<const char *, Make>> all = {
        {"slider", [](lv_obj_t *in) { return slider(in, {.label = "Volume", .value = 20}).get(); }},
        {"fader", [](lv_obj_t *in) { return fader(in, {.label = "Level", .length = 120}).get(); }},
        {"dial", [](lv_obj_t *in) { return dial(in, {.label = "Heat", .size = 150}).get(); }},
        {"knob", [](lv_obj_t *in) { return dial(in, {.label = "Heat", .size = 150, .endless = true}).get(); }},
        {"number", [](lv_obj_t *in) { return number(in, {.value = 3}).get(); }},
        {"rating", [](lv_obj_t *in) { return rating(in, {.value = 3}).get(); }},
        {"range_slider", [](lv_obj_t *in) { return range_slider(in, {.label = "Between"}).get(); }},
        {"pad", [](lv_obj_t *in) { return pad(in, {.label = "Place"}).get(); }},
        {"wheel", [](lv_obj_t *in) { return wheel(in, {.label = "Letter", .items = {"a", "b", "c", "d"}}).get(); }},
        {"time_picker", [](lv_obj_t *in) { return time_picker(in, {.hour = 7}).get(); }},
        {"color_picker", [](lv_obj_t *in) { return color_picker(in, {.size = 200}).get(); }},
        {"square", [](lv_obj_t *in) { return color_picker(in, {.size = 200, .saturation = 50, .layout = ColorLayout::Square}).get(); }},
        {"channels", [](lv_obj_t *in) { return channels(in, {.label = "Colour"}).get(); }},
        {"alpha_slider", [](lv_obj_t *in) { return alpha_slider(in, {.label = "Alpha"}).get(); }},
        {"piano_roll", [](lv_obj_t *in) { return piano_roll(in, {.label = "Bass", .notes = {{"a", 60, 0, 2}}}).get(); }},
        {"line_chart", [](lv_obj_t *in) { return line_chart(in, {.label = "Heat", .points = {{"a", 1}, {"b", 2}, {"c", 3}}}).get(); }},
        {"gradient_field", [](lv_obj_t *in) { return gradient_field(in, {.label = "Sky"}).get(); }},
        {"envelope", [](lv_obj_t *in) { return envelope(in, {.label = "Filter"}).get(); }},
        {"waveform", [](lv_obj_t *in) { return waveform(in, {.label = "Take", .samples = {0, 1, 0, -1}, .start = 20, .end = 80}).get(); }},
        {"now_playing", [](lv_obj_t *in) { return now_playing(in, {.title = "Song", .seconds = 200, .at = 50}).get(); }},
        {"transport", [](lv_obj_t *in) { return transport(in, {.tempo = 120, .on_tempo = [](float) {}}).get(); }},
        {"keys", [](lv_obj_t *in) { return keys(in, {.label = "Keys"}).get(); }},
        {"cell", [](lv_obj_t *in) { return cell(in, {.label = "Kick"}).get(); }},
        {"stepper", [](lv_obj_t *in) { return stepper(in, {.label = "Weight"}).get(); }},
        {"calendar", [](lv_obj_t *in) { return calendar(in, {.date = {2026, 12, 24}}).get(); }},
        {"pager", [](lv_obj_t *in) { return pager(in, {.page = 4, .count = 9}).get(); }},
        {"reorder_list", [](lv_obj_t *in) { return reorder_list(in, {.items = {{"a", "A"}, {"b", "B"}, {"c", "C"}}}).get(); }},
        {"tree", [](lv_obj_t *in) { return tree(in, {.nodes = {{.id = "a", .label = "A"}, {.id = "b", .label = "B", .parent = "a"}}}).get(); }},
        {"tag_field", [](lv_obj_t *in) { return tag_field(in, {.label = "Tags", .tags = {"one", "two"}}).get(); }},
        {"text_field", [](lv_obj_t *in) { return text_field(in, {.label = "Name", .value = "Anna"}).get(); }},
        {"ipv4_field", [](lv_obj_t *in) { return ipv4_field(in, {.label = "Address"}).get(); }},
        {"slide_to_confirm", [](lv_obj_t *in) { return slide_to_confirm(in, {.label = "Off"}).get(); }},
        {"hold_to_confirm", [](lv_obj_t *in) { return hold_to_confirm(in, {.label = "Erase"}).get(); }},
        {"read_first", [](lv_obj_t *in) { return read_first(in, {.title = "Terms", .text = "One. Two.", .button = "Yes"}).get(); }},
        {"tabs", [](lv_obj_t *in) { return tabs(in, {.choices = {{"a", "A"}, {"b", "B"}}}).get(); }},
        {"select", [](lv_obj_t *in) { return select(in, {.label = "Sort", .choices = {{"a", "A"}, {"b", "B"}}}).get(); }},
    };
    for (const auto &[name, make_one] : all) {
        for (const bool deletes_all : {false, true}) {
            for (int way = 0; way < 3; way++) {
                Screen screen;
                lv_obj_t *in = screen.column();
                int told = 0;
                const auto spring = fader(in, {.label = "Bend", .min = -100, .max = 100, .length = 40, .shows_value = false, .shows_label = false, .sprung = true, .on_change = [&](float value) {
                    if (value == 0) {
                        told++;
                        if (deletes_all) {
                            lv_obj_t *next = lv_obj_create(nullptr);
                            lv_screen_load(next);
                            lv_obj_delete(screen.root);
                            screen.root = next;
                        } else {
                            lv_obj_clean(screen.root);
                        }
                    }
                }});
                Component *one = make_one(in);
                const lv_point_t at = middle(*one, LV_MAX(0, LV_MIN(one->stops() - 1, 1)));
                screen.stage->focus(spring.get(), 0, true), screen.stage->turn(3);
                if (way == 0) {
                    sim::tap(at.x, at.y);
                } else {
                    sim::drag(at.x, at.y, way == 1 ? 60 : 3, way == 1 ? 3 : 60, 100);
                }
                CHECK(told <= 1);
                (void)name;
            }
        }
    }
}

// 4: a callback puts another in its place
static void callbacks_replace_themselves()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::string heard;
    Ref<Slider> one;
    const std::string words = "a text that is longer than what a string keeps in itself";
    one = slider(in, {.label = "Volume", .value = 20, .on_change = [&, words](float) {
        one->on_change([&](float) { heard += "second "; });
        heard += words.substr(0, 6) + " ";
    }});
    one->nudge(1), one->nudge(1);
    CHECK(heard == "a text second ");
    heard.clear();
    const auto go = button(in, {.label = "Go"});
    go->on_press([&, words] { go->on_press({}), heard += words.substr(0, 1); });
    tap(*go), tap(*go);
    CHECK(heard == "a");
    // A toast whose action shows a toast that is the same one
    Ref<Toast> notice;
    notice = toast(*screen.stage, {.text = "Deleted", .id = "notice", .action = "Undo", .on_action = [&, words] {
        toast(*screen.stage, {.text = "It is back", .id = "notice", .ms = 5000});
        heard = words;
    }});
    tap(*notice);
    sim::run(300);
    CHECK(heard == words && notice);            // What it says now has been there for no time at all
    sim::run(6000);
    CHECK(!notice);
}

// 5: what slides in is deleted on its way
static void pages_of_sheets_go()
{
    Screen screen;
    const auto one = sheet(*screen.stage, {.title = "More"});
    sim::run(20);
    lv_obj_delete(lv_obj_get_parent(one->content()));
    sim::run(1000);
    CHECK(one && screen.stage->back());
    sim::run(100);
    const auto small = popover(*button(screen.column(), {.label = "Go"}));
    lv_obj_delete(lv_obj_get_parent(small->content()));
    sim::run(1000);
    CHECK(screen.stage->back());
    const auto last = dialog(*screen.stage, {.title = "Sure?", .buttons = {{.label = "Ok"}}});
    lv_obj_clean(last->obj());
    sim::run(1000);
    CHECK(last && screen.stage->back());
}

// --- 5b, 5c -------------------------------------------------------------------------------------------------------

static void secrets_keep_quiet()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::string typed;
    const auto one = secret_field(in, {.label = "Password", .on_change = [&](const std::string &text) { typed = text; }, .now = "hunter2"});
    button(in, {.label = "Next"});
    int told = 0;
    screen.registry().on_change([&] { told++; });
    // The first letter says that there is something now, and the next ones nothing at all
    one->enter("a");
    sim::run(100);
    screen.stage->focus(one.get(), 1);
    sim::run(100);
    const uint32_t seq = screen.registry().seq();
    told = 0;
    for (const char *letter : {"b", "c", "d", "delete", "e"}) {
        one->enter(letter);
        sim::run(100);
    }
    CHECK(typed == "abce" && one->value() == "abce" && screen.registry().seq() == seq && told == 0);
    one->paste("xyz");
    sim::run(100);
    CHECK(one->value() == "abcexyz" && screen.registry().seq() == seq && told == 0);
    // With the keys on the screen as well
    one->type();
    sim::run(600);
    const uint32_t open = screen.registry().seq();
    Keyboard *keys = nullptr;
    const std::function<void(lv_obj_t *)> look = [&](lv_obj_t *in) {
        for (uint32_t i = 0; i < lv_obj_get_child_count(in); i++) {
            lv_obj_t *child = lv_obj_get_child(in, static_cast<int32_t>(i));
            Component *found = Component::of(child);
            keys = found && found->id() == "password-keyboard" ? static_cast<Keyboard *>(found) : keys;
            look(child);
        }
    };
    look(screen.root);
    CHECK(keys);
    for (int i = 0; i < 3 && keys; i++) {
        keys->activate(i);
        sim::run(100);
    }
    CHECK(letters::count(one->value()) == 10 && screen.registry().seq() == open);
    screen.stage->back();
    sim::run(100);
    // What it is elsewhere is as secret, and is never written
    CHECK(one->aside_words().find("hunter2") == std::string::npos && !one->aside_words().empty());
    // To show it is for this value, and for as long as somebody is there
    one->show(true);
    CHECK(one->shows());
    one->set_value("another");
    CHECK(!one->shows());
    one->show(true), one->hold_value("a third");
    CHECK(!one->shows());
    screen.stage->focus(one.get(), 0);
    one->show(true), screen.stage->turn(-1), screen.stage->turn(40);
    CHECK(screen.stage->focused() != one.get() && !one->shows());
    screen.stage->focus(one.get(), 0), one->type();
    sim::run(600);
    one->show(true), screen.stage->back();
    sim::run(100);
    CHECK(!one->shows());
}

// --- 6 to 10: what nobody asked for -------------------------------------------------------------------------------

// 6: under a finger as with the dial
static void a_finger_that_holds_something_covered()
{
    for (const int what : {0, 1, 2, 3}) {
        Screen screen;
        int done = 0;
        lv_obj_t *in = screen.column();
        const auto one = hold_to_confirm(in, {.label = "Erase", .ms = 600, .on_confirm = [&] { done++; }});
        const lv_point_t at = middle(*one);
        sim::press(at.x, at.y);
        sim::run(100);
        CHECK(one->share() > 0);
        Ref<Dialog> over;
        switch (what) {
        case 0: over = dialog(*screen.stage, {.title = "Wait", .buttons = {{.label = "Ok"}}}); break;
        case 1: one->set_hidden(true); break;
        case 2: lv_obj_add_flag(in, LV_OBJ_FLAG_HIDDEN); break;         // What it is in, and nobody says so
        default: one->set_enabled(false); break;
        }
        sim::run(3000);
        CHECK(done == 0);
        // And it isn't as if it had begun again once it is there again
        over ? over->close() : void();
        one->set_hidden(false), one->set_enabled(true), lv_obj_remove_flag(in, LV_OBJ_FLAG_HIDDEN);
        sim::run(3000);
        CHECK(done == 0 && one->share() == 0);
        sim::release();
        CHECK(done == 0);
        sim::press(at.x, at.y), sim::run(800), sim::release();
        CHECK(done == 1);
    }
}

// 7: how long something was held is a matter of when it began and when it ended, and not of when the loop came round
static void a_short_tap_and_a_busy_loop()
{
    Screen screen;
    int done = 0;
    const auto one = hold_to_confirm(screen.column(), {.label = "Erase", .ms = 1000, .on_confirm = [&] { done++; }});
    const lv_point_t at = middle(*one);
    // A finger, and a driver that only says what is so when it is asked
    sim::finger = at, sim::down = true, sim::run(60);
    sim::down = false, sim::now += 2000;                        // Nothing ran meanwhile
    sim::run(200);
    CHECK(done == 0 && one->share() == 0 && one->refused().id == "hold_longer");
    // The dial
    screen.stage->focus(one.get(), 0);
    screen.stage->press_down(), sim::run(60);
    sim::now += 2000;
    lv_timer_handler();
    CHECK(done == 0);
    screen.stage->press_up();
    CHECK(one->share() == 0);
}

// 8: a drag under a dialog
static void a_drag_that_is_covered()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    Ref<Dialog> over;
    const auto one = slider(in, {.label = "Volume", .value = 0, .on_change = [&](float value) {
        if (value > 30 && !over) {
            over = dialog(*screen.stage, {.title = "Too loud", .buttons = {{.label = "Ok"}}});
        }
    }});
    lv_area_t area;
    lv_obj_update_layout(screen.root), lv_obj_get_coords(one->obj(), &area);
    const int y = area.y2 - 20;
    sim::press(area.x1 + 20, y);
    for (int x = area.x1 + 20; x < area.x2 - 20; x += 15) {
        sim::finger = {x, y};
        sim::run(35);
    }
    CHECK(over && one->value() > 30 && one->value() < 45 && screen.stage->focused() && screen.stage->focused()->id() == "ok" && !screen.stage->held());
    const float then = one->value();
    screen.stage->turn(3);
    CHECK(one->value() == then);
    sim::release();
    CHECK(one->value() == then && over->is_open());
    over->close();
    sim::run(100);
    CHECK(screen.stage->focused() != one.get() || !screen.stage->held());
}

// 9: a slide that something ended begins again from the start
static void a_slide_that_was_interrupted()
{
    for (const int what : {0, 1, 2}) {
        Screen screen;
        int done = 0;
        const auto one = slide_to_confirm(screen.column(), {.label = "Power off", .on_confirm = [&] { done++; }});
        const lv_point_t at = middle(*one);
        const int left = at.x - 150;
        sim::press(left, at.y);
        for (int x = 0; x <= 200; x += 20) {
            sim::finger = {left + x, at.y}, sim::run(35);
        }
        CHECK(one->at() > 0.5f);
        Ref<Dialog> over;
        what == 0 ? one->set_enabled(false) : what == 1 ? one->set_hidden(true) : void(over = dialog(*screen.stage, {.title = "Wait"}));
        CHECK(one->at() == 0);
        sim::run(100);
        one->set_enabled(true), one->set_hidden(false);
        if (over) {
            over->close();
        }
        sim::finger = {left + 300, at.y}, sim::run(100);
        CHECK(done == 0 && one->at() == 0);
        sim::release();
        // What was done before doesn't count
        sim::drag(left, at.y, 120, 0);
        CHECK(done == 0);
        sim::drag(left, at.y, 300, 0);
        CHECK(done == 1);
    }
}

// 10: what can't be used has nothing open
static void what_is_disabled_closes()
{
    for (const int how : {0, 1, 2}) {
        const auto end = [&](const Ref<Component> &one) {
            Registry &all = one->stage()->registry();
            CHECK(all.contexts().size() == 2);
            how == 0 ? one->set_enabled(false) : how == 1 ? one->set_hidden(true) : lv_obj_add_flag(lv_obj_get_parent(one->obj()), LV_OBJ_FLAG_HIDDEN);
            CHECK(how == 2 || all.contexts().size() == 1);          // At once, if the kit was told
        };
        {
            Screen screen;
            int picked = 0;
            const auto one = select(screen.column(), {.label = "Sort", .choices = {{"a", "A"}, {"b", "B"}}, .on_change = [&](int) { picked++; }});
            one->open();
            sim::run(500);
            end(one);
            screen.stage->turn(1), screen.stage->press();
            sim::run(500);
            CHECK(picked == 0 && one->chosen() == 0 && !screen.stage->back());
        }
        {
            Screen screen;
            int pressed = 0;
            const auto one = menu(screen.column(), {.label = "File", .items = {{.label = "Erase", .on_press = [&] { pressed++; }}}});
            one->open();
            sim::run(500);
            end(one);
            screen.stage->press();
            sim::run(500);
            CHECK(pressed == 0 && !screen.stage->back());
        }
        {
            Screen screen;
            const auto one = text_field(screen.column(), {.label = "Name"});
            one->type();
            sim::run(500);
            end(one);
            screen.stage->press(), screen.stage->turn(1), screen.stage->press();
            sim::run(500);
            CHECK(one->value().empty() && !one->typing() && !screen.stage->back());
        }
        {
            Screen screen;
            const auto one = color_well(screen.column(), {.label = "Lamp", .value = "#336699"});
            one->open();
            sim::run(500);
            end(one);
            screen.stage->turn(5);
            sim::run(500);
            CHECK(one->value() == "#336699" && !screen.stage->back());
        }
    }
}

// --- 11, 12, 16 ---------------------------------------------------------------------------------------------------

static void ids_that_were_cut()
{
    Screen screen;
    const std::string label = "Pictures from all of our holidays";
    std::vector<std::string> open;
    const auto one = tree(screen.column(), {.label = label, .nodes = {{.label = "Holidays by the sea in the year 2023"}, {.label = "A", .parent = "holidays-by-the-sea-in-the-year-2023"}, {.label = "Holidays by the sea in the year 2024"}, {.label = "B", .parent = "holidays-by-the-sea-in-the-year-2024"}},
                                           .on_open = [&](const std::string &id, bool) { open.push_back(id); }});
    std::vector<std::string> ids;
    for (const Affordance &affordance : screen.registry().list()) {
        CHECK(affordance.id.size() <= 64 && std::find(ids.begin(), ids.end(), affordance.id) == ids.end());
        ids.push_back(affordance.id);
    }
    CHECK(ids.size() == 3 && screen.registry().operate(ids.back(), {.op = Op::Flip, .on = true}) == Result::Done);
    CHECK(open.size() == 1 && open[0] == "holidays-by-the-sea-in-the-year-2024" && one->is_open(open[0]) && !one->is_open("holidays-by-the-sea-in-the-year-2023"));
}

static void what_isnt_a_number()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    float told = -1;
    const auto heat = slider(in, {.label = "Heating", .value = 20, .min = 5, .max = 30, .on_change = [&](float value) { told = value; }});
    for (const float no : {NAN, INFINITY, -INFINITY}) {
        heat->set_value(no);
        CHECK(heat->value() == 20 && told == -1);
    }
    const auto dialed = dial(in, {.label = "Dial", .value = NAN, .min = 5, .max = 30, .size = 100});
    CHECK(std::isfinite(dialed->value()) && dialed->value() == 5);
    const auto spark = sparkline(in, {.values = {1, NAN, 3, INFINITY, 2}});
    const auto bars = sparkline(in, {.values = {NAN, NAN}, .bars = true});
    const auto both = range_slider(in, {.label = "Between"});
    both->set(NAN, 60);
    CHECK(both->low() == 25 && both->high() == 60);
    const auto place = pad(in, {.label = "Place", .x = 10, .y = 20});
    place->set(NAN, 30);
    CHECK(place->x() == 10 && place->y() == 30);
    const auto count = stepper(in, {.label = "Weight", .value = 4});
    count->set_value(NAN);
    CHECK(count->value() == 4);
    const auto how_far = progress(in, {.label = "Copying", .value = 0.4f});
    how_far->set(NAN);
    const auto round = progress_ring(in, {.value = NAN, .size = 60});
    const auto needle = gauge(in, {.value = NAN, .size = 100});
    const auto level = level_meter(in, {.label = "Loud", .value = NAN});
    const auto range = range_bar(in, {.label = "Tyre", .value = NAN});
    level->set(NAN, NAN), range->set(NAN), needle->set(NAN);
    donut(in, {.label = "Disk", .shares = {{"A", NAN}, {"B", 3}}, .total = NAN});
    screen.registry().operate("heating", {.op = Op::Set, .value = NAN});
    CHECK(heat->value() == 20);
    sim::run(1000);
}

// All of them, with nothing that is a number in any place for one. They are made, drawn and used, and the sanitizers see what becomes of it
static void no_number_anywhere()
{
    for (const float no : {NAN, INFINITY, -INFINITY}) {
        const std::vector<std::function<void(lv_obj_t *)>> all = {
            [&](lv_obj_t *in) { slider(in, {.label = "a", .value = no, .min = no, .max = no, .step = no, .fill_from = no, .marks = {{no, "x"}}, .default_value = no})->set_range(no, no, no); },
            [&](lv_obj_t *in) { slider(in, {.label = "a", .value = no, .marks = {{no, "x"}}, .scale = {{0, static_cast<double>(no)}, {1, 5}}}); },
            [&](lv_obj_t *in) { fader(in, {.label = "b", .value = no, .min = 1, .max = no, .length = 90, .ruler = true, .scale = ScaleKind::Log}); },
            [&](lv_obj_t *in) { fader(in, {.label = "b", .value = 3, .length = 90, .sprung = true, .pickup = no, .default_value = no})->control_at(no); },
            [&](lv_obj_t *in) { dial(in, {.label = "c", .value = no, .min = no, .step = no, .size = 120, .endless = true}); },
            [&](lv_obj_t *in) { number(in, {.value = no, .max = no, .step = no}); },
            [&](lv_obj_t *in) { range_slider(in, {.label = "d", .low = no, .high = no, .min = no, .max = no, .step = no}); },
            [&](lv_obj_t *in) { pad(in, {.label = "e", .x = no, .y = no, .min_x = no, .max_y = no, .step = no}); },
            [&](lv_obj_t *in) { stepper(in, {.label = "f", .value = no, .min = no, .max = no, .step = no, .units = {{"x", "", no, no, no}, {"y"}}}); },
            [&](lv_obj_t *in) { cell(in, {.label = "g", .amount = no, .step = no}); },
            [&](lv_obj_t *in) { step_sequencer(in, {.on = {{"", 1, true, no}}, .amounts = true}); },
            [&](lv_obj_t *in) { piano_roll(in, {.notes = {{"", 60, no, no}}, .length = no, .snap = no, .playhead = no}); },
            [&](lv_obj_t *in) { envelope(in, {.stages = {{.id = "a", .time = no, .level = no, .curve = no}, {.id = "b", .level = no}}, .shortest = no, .longest = no, .curves = true}); },
            [&](lv_obj_t *in) { waveform(in, {.label = "h", .samples = {no, 1, no}, .length = no, .start = no, .end = no, .playhead = no, .zoom = no, .view = no})->set_view(no, no); },
            [&](lv_obj_t *in) { scope(in, {.label = "i", .samples = {no, no}, .trigger = no}); },
            [&](lv_obj_t *in) { spectrum(in, {.label = "j", .levels = {no, no}, .peaks = {no}, .low = no, .high = no}); },
            [&](lv_obj_t *in) { mixer_strip(in, {.label = "k", .level = no, .min = no, .pan = no, .left = no, .on_pan = [](float) {}})->set_level(no); },
            [&](lv_obj_t *in) { stereo_meter(in, {.label = "l", .left = no, .right = no, .min = no, .max = no, .correlation = no}); },
            [&](lv_obj_t *in) { transport(in, {.tempo = no, .on_tempo = [](float) {}})->set_tempo(no); },
            [&](lv_obj_t *in) { now_playing(in, {.title = "m", .seconds = no, .at = no})->set_track("m", "n", no, nullptr); },
            [&](lv_obj_t *in) { now_playing(in, {.title = "m", .seconds = 100, .at = 5, .on_seek = [](float) {}})->set_at(no); },
            [&](lv_obj_t *in) { line_chart(in, {.label = "o", .points = {{"a", no}, {"b", 2}, {"c", no}}, .min = no, .max = no, .step = no}); },
            [&](lv_obj_t *in) { bar_chart(in, {.label = "p", .points = {{"a", no}, {"b", no}}}); },
            [&](lv_obj_t *in) { sparkline(in, {.values = {no, 3, no}, .step = no}), sparkline(in, {.values = {no, no}, .bars = true}); },
            [&](lv_obj_t *in) { progress(in, {.label = "q", .value = no})->set(no), progress_ring(in, {.value = no, .size = 50})->set(no); },
            [&](lv_obj_t *in) { gauge(in, {.label = "r", .value = no, .min = no, .max = no, .step = no, .bands = {{no, Tone::Danger}}, .size = 120})->set(no); },
            [&](lv_obj_t *in) { level_meter(in, {.label = "s", .value = no, .peak = no, .min = no, .bands = {{no, Tone::Danger}}})->set(no, no), range_bar(in, {.label = "t", .value = no, .low = no, .high = no})->set(no); },
            [&](lv_obj_t *in) { step_progress(in, {.steps = {"a", "b"}, .value = no})->set(1, no); },
            [&](lv_obj_t *in) { donut(in, {.label = "u", .shares = {{"A", no}, {"B", 1}}, .total = no, .step = no}), usage_bar(in, {.label = "v", .shares = {{"A", no}}, .total = no}); },
            [&](lv_obj_t *in) { thermometer(in, {.label = "w", .value = no, .min = no, .max = no, .step = no, .zones = {{no, no, "x"}}}); },
            [&](lv_obj_t *in) { position(in, {.label = "x", .fix = Fix::Three, .latitude = static_cast<double>(no), .longitude = static_cast<double>(no), .speed = no, .course = no}); },
            [&](lv_obj_t *in) { compass(in, {.label = "y", .heading = no, .target = no, .size = 120}), wind(in, {.label = "z", .speed = no, .from = no, .gust = no, .size = 120}); },
            [&](lv_obj_t *in) { level(in, {.label = "aa", .x = no, .y = no, .two_axes = true, .size = 100}), axes(in, {.label = "ab", .x = no, .y = no, .z = no}); },
            [&](lv_obj_t *in) { tank(in, {.label = "ac", .level = no}), distance(in, {.label = "ad", .value = no, .min = no, .near_at = no}); },
        };
        for (const auto &make_one : all) {
            Screen screen;
            make_one(screen.column());
            for (const Affordance &one : screen.registry().list()) {
                const bool fine = one.kind != Kind::Range || (std::isfinite(one.value) && std::isfinite(one.min) && std::isfinite(one.max) && std::isfinite(one.step));
                if (!fine) {
                    printf("%s: %g from %g to %g by %g\n", one.id.c_str(), static_cast<double>(one.value), static_cast<double>(one.min), static_cast<double>(one.max), static_cast<double>(one.step));
                }
                CHECK(fine);
                CHECK(screen.registry().operate(one.id, {.op = Op::Set, .value = no}) != Result::Done);
            }
            sim::run(300);
            screen.stage->turn(1), screen.stage->press(), screen.stage->turn(2), screen.stage->turn(-1), screen.stage->press();
            sim::drag(233, 233, 60, 5, 100), sim::drag(233, 233, 3, 60, 100);
            sim::run(300);
        }
    }
}

// --- 13, 14 -------------------------------------------------------------------------------------------------------

// With the times handed in, by who saw it
static void moments_that_are_told()
{
    struct One {
        uint32_t down, up;                      // When it was
        uint32_t busy;                          // How long nothing ran in between
        bool confirms;
    };
    for (const One &one : std::vector<One>{{0, 60, 2000, false}, {0, 1600, 0, true}, {0, 1600, 2000, true}, {0, 999, 5000, false}, {0, 1000, 5, true}, {500, 60, 2000, false}}) {
        for (const bool runs : {false, true}) {         // Whether LVGL comes round once more before it is told
            Screen screen;
            int done = 0;
            const auto erase = hold_to_confirm(screen.column(), {.label = "Erase", .ms = 1000, .on_confirm = [&] { done++; }});
            screen.stage->focus(erase.get(), 0);
            const uint32_t then = sim::now;
            screen.stage->press_down(then + one.down);
            sim::now += one.busy;
            if (runs) {
                lv_timer_handler();
            }
            CHECK(done == 0);
            screen.stage->press_up(then + one.up);
            CHECK(done == (one.confirms ? 1 : 0) && erase->share() == 0 && static_cast<bool>(erase->refused()) == !one.confirms);
        }
    }
    // A driver of a finger that keeps what happened, and says when
    static std::vector<std::pair<uint32_t, bool>> kept;
    for (const auto &[held, confirms] : std::vector<std::pair<uint32_t, bool>>{{60, false}, {1400, true}}) {
        Screen screen;
        int done = 0;
        const auto erase = hold_to_confirm(screen.column(), {.label = "Erase", .ms = 1000, .on_confirm = [&] { done++; }});
        const lv_point_t at = middle(*erase);
        sim::finger = at, sim::run(100);
        lv_indev_t *finger = lv_indev_get_next(nullptr);
        const lv_indev_read_cb_t before = lv_indev_get_read_cb(finger);
        kept = {{sim::now + 5, true}, {sim::now + 5 + held, false}};
        lv_indev_set_read_cb(finger, [](lv_indev_t *, lv_indev_data_t *data) {
            data->point = sim::finger;
            data->state = !kept.empty() && kept[0].second ? LV_INDEV_STATE_PRESSED : LV_INDEV_STATE_RELEASED;
            if (!kept.empty()) {
                data->timestamp = kept[0].first;
                kept.erase(kept.begin());
                data->continue_reading = !kept.empty();
            }
        });
        sim::now += 3000;
        sim::run(100);
        CHECK(kept.empty() && done == (confirms ? 1 : 0) && static_cast<bool>(erase->refused()) == !confirms);
        lv_indev_set_read_cb(finger, before);
        sim::run(100);
    }
}

// The same drag gives the same value, whether the finger rested before it lifted or not
static void drags_dont_go_by_time()
{
    const auto dragged = [](Component &one, int dy, int rests) {
        const lv_point_t at = middle(one);
        sim::press(at.x, at.y);
        for (int i = 1; i <= 10; i++) {
            sim::finger = {at.x, at.y + dy * i / 10};
            sim::run(35);
        }
        sim::run(static_cast<uint32_t>(rests));
        sim::down = false;
        sim::run(1000);
    };
    for (const int dy : {-60, -130, 100}) {
        std::vector<int> times, wheels, lists, dates, scales;
        for (const int rests : {0, 1000}) {
            {
                Screen screen;
                const auto one = time_picker(screen.column(), {.hour = 7, .minute = 0});
                dragged(*one, dy, rests), times.push_back(one->hour() * 60 + one->minute());
            }
            {
                Screen screen;
                const auto one = wheel(screen.column(), {.label = "Number", .count = 60, .item = [](int i) { return std::to_string(i); }, .chosen = 20});
                dragged(*one, dy, rests), wheels.push_back(one->chosen());
            }
            {
                Screen screen;
                const auto one = list(screen.root, {.title = "All", .count = 60, .item = [](int i) { return ListItem{.label = std::to_string(i)}; }, .focused = 20});
                dragged(*one, dy, rests), lists.push_back(one->now());
            }
            {
                Screen screen;
                const auto one = date_picker(screen.column(), {.value = "2026-06-15"});
                dragged(*Component::of(lv_obj_get_child(one->obj(), 0)), dy, rests), dates.push_back(std::stoi(one->value().substr(8)));
            }
            {
                Screen screen;
                const auto one = scale_chooser(screen.column(), {.label = "Scale", .root = 5});
                dragged(*Component::of(lv_obj_get_child(one->obj(), 0)), dy, rests), scales.push_back(one->root());
            }
        }
        for (const auto &both : {times, wheels, lists, dates, scales}) {
            CHECK(both[0] == both[1]);
        }
        CHECK(wheels[0] != 20 && lists[0] != 20);
    }
}

// What the README says goes by time is all that does
static void what_goes_by_time()
{
    // The old ones, by the names of their examples
    const std::vector<std::string> old = {"slider", "range_slider", "lets_through", "marked_part", "ring_and_its_name", "dial", "number", "rating", "wheel", "carousel", "time_picker", "calendar", "calendar_first_and_last", "calendar_not_known", "now_playing", "color_picker", "marks", "learning", "form", "dial_endless", "dial_marks", "card", "sheet", "popover", "pickup", "unknown", "not_known", "places", "one_part_dim", "dim_beside_each_other", "time_with_seconds"};
    for (const Specimen &one : specimens()) {
        Screen screen;
        one.show(screen.root, *screen.stage);
        const std::function<void(lv_obj_t *)> look = [&](lv_obj_t *in) {
            for (uint32_t i = 0; i < lv_obj_get_child_count(in); i++) {
                lv_obj_t *child = lv_obj_get_child(in, static_cast<int32_t>(i));
                const Component *found = Component::of(child);
                if (found && found->stops() && found->holds() && found->lets_go_by_itself() && std::find(old.begin(), old.end(), one.name) == old.end()) {
                    printf("%s in %s lets go by itself\n", found->id().c_str(), one.name);
                    CHECK(false);
                }
                look(child);
            }
        };
        look(screen.root);
    }
    // And not faster when it is turned fast
    Screen screen;
    const auto one = fader(screen.column(), {.label = "Level", .max = 1000});
    screen.stage->focus(one.get(), 0, true);
    for (int i = 0; i < 10; i++) {
        sim::run(10), screen.stage->turn(1);
    }
    CHECK(one->value() == 10);
}

static void values_land_on_their_steps()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    for (const auto &[min, max, step] : std::vector<std::array<float, 3>>{{-2, 2, 0.1f}, {-1, 1, 0.05f}, {-3, 3, 0.3f}, {0, 1, 0.01f}, {-24, 24, 0.1f}, {0.1f, 0.7f, 0.1f}, {-0.7f, 2, 0.1f}}) {
        const auto one = fader(in, {.label = "Bend", .min = min, .max = max, .step = step, .length = 60, .sprung = min < 0});
        const int count = static_cast<int>(lroundf((max - min) / step));
        for (int i = 0; i <= count; i++) {
            // The number that somebody would write for this step, whatever the compiler does with a multiply and an add
            const float wanted = strtof(number_text(static_cast<float>(static_cast<double>(lroundf(min * 100)) / 100 + i * static_cast<double>(lroundf(step * 100)) / 100), step).c_str(), nullptr);
            screen.registry().operate(one->id(), {.op = Op::Set, .value = wanted});
            CHECK(one->value() == wanted);
        }
        if (min < 0) {
            screen.stage->focus(one.get(), 0, true), screen.stage->turn(1), screen.stage->turn(-7), screen.stage->let_go();
            CHECK(one->value() == 0 && !std::signbit(one->value()));
        }
        one->remove();
    }
}

// --- 15, 17 -------------------------------------------------------------------------------------------------------

static void a_dialog_from_a_dialog()
{
    Screen screen;
    button(screen.column(), {.label = "Go"});
    std::vector<std::vector<std::string>> all;
    const auto ids = [&] {
        std::vector<std::string> found;
        for (const Affordance &one : screen.registry().list()) {
            found.push_back(one.id);
        }
        all.push_back(found);
    };
    const auto second = [&] { dialog(*screen.stage, {.title = "Really?", .buttons = {{.label = "Cancel"}, {.label = "Ok"}}}), ids(); };
    second();
    screen.stage->back(), sim::run(200);
    dialog(*screen.stage, {.title = "Sure?", .buttons = {{.label = "Cancel"}, {.label = "Ok", .on_press = second}}});
    screen.registry().operate("ok", {});
    CHECK(all.size() == 2 && all[0] == all[1]);
    sim::run(200), ids();
    CHECK(all[2] == all[0]);
}

static void a_finger_on_a_toast()
{
    Screen screen;
    int undone = 0;
    const auto one = toast(*screen.stage, {.text = "Deleted", .action = "Undo", .on_action = [&] { undone++; }, .ms = 1000});
    sim::run(600);
    const lv_point_t at = middle(*one);
    sim::press(at.x, at.y);
    sim::run(3000);
    CHECK(one);
    sim::release();
    sim::run(500);
    CHECK(undone == 1 && !one);
    // One that comes meanwhile waits until the finger is gone
    const auto two = toast(*screen.stage, {.text = "Deleted", .action = "Undo", .on_action = [&] { undone++; }, .ms = 1000});
    sim::run(600), sim::press(at.x, at.y);
    const auto three = toast(*screen.stage, {.text = "Saved"});
    sim::run(5000);
    CHECK(two && three && !three->offered());
    sim::release(), sim::run(500);
    CHECK(undone == 2 && !two && three && three->offered());
}
