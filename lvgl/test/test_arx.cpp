// What the kit does, on a pretend device: run.sh
#include <algorithm>
#include <cmath>
#include <fstream>
#include <map>
#include <random>
#include "arxenal/arxenal.hpp"
#include "sim.hpp"

using namespace arx;

static int failures, checks;
static const char *part = "";
static const Fonts *fonts;

#define CHECK(what)                                                                                                    \
    do {                                                                                                               \
        checks++;                                                                                                      \
        if (!(what)) {                                                                                                 \
            failures++;                                                                                                \
            printf("%s, line %d: %s\n", part, __LINE__, #what);                                                        \
        }                                                                                                              \
    } while (0)

// A screen with a stage, gone at the end of the test
struct Screen {
    lv_obj_t *root;
    Ref<Stage> stage;
    explicit Screen(const Skin &skin = graphite(), int width = 466, int height = 466, bool round = true)
    {
        lv_obj_t *old = lv_screen_active();
        root = lv_obj_create(nullptr);
        lv_screen_load(root);
        lv_obj_delete(old);
        stage = Stage::create(root, {skin, Metrics::of(width, height, round), *fonts, {}});
    }
    lv_obj_t *column()
    {
        lv_obj_t *in = in_a_column(root);
        lv_obj_set_width(in, 354);
        lv_obj_center(in);
        return in;
    }
    Registry &registry() { return stage->registry(); }
    Affordance find(const std::string &id)
    {
        for (const Affordance &one : registry().list()) {
            if (one.id == id) {
                return one;
            }
        }
        return {};
    }
};

static lv_point_t middle(const Component &one, int stop = 0)
{
    lv_obj_update_layout(one.obj());
    lv_area_t area;
    lv_obj_get_coords(one.obj(), &area);
    const Box box = one.stop_box(stop);
    return {area.x1 + box.cx(), area.y1 + box.cy()};
}

static void tap(const Component &one, int stop = 0)
{
    const lv_point_t at = middle(one, stop);
    sim::tap(at.x, at.y);
}

static void skins()
{
    for (int i = 0; i < Skins::COUNT; i++) {
        const char *hard = hard_to_read(Skins::at(i));
        if (hard) {
            printf("%s: %s\n", Skins::at(i).name, hard);
        }
        CHECK(!hard);
    }
}

// The mark used to vanish when only the part of it beyond the component was drawn again
static void focus_mark_survives_partial_drawing()
{
    Screen screen;
    const auto one = button(screen.column(), {.label = "Start", .width = FILL});
    screen.stage->turn_to(one.get(), 0);
    sim::run(200);
    const std::vector<uint16_t> whole = sim::pixels;
    lv_area_t area;
    lv_obj_get_coords(one->obj(), &area);
    for (const int low : {-8, -4, -1, 6}) {
        area = {200, area.y1 - 20, 260, area.y1 + low};
        lv_obj_invalidate_area(screen.root, &area);
        sim::run(50);
        CHECK(sim::pixels == whole);
        lv_obj_get_coords(one->obj(), &area);
    }
}

static void text()
{
    const Face &face = fonts->text;
    CHECK(text_width(face, "Volume") > 40);
    CHECK(fit_text(face, "Volume", 1000) == "Volume");
    const std::string cut = fit_text(face, "A label that is much too long", 120);
    CHECK(cut.size() < 29 && text_width(face, cut) <= 120);
    const auto lines = wrap_text(face, "One two three four five six seven eight nine ten", 160, 2);
    CHECK(lines.size() == 2);
    for (const std::string &line : lines) {
        CHECK(text_width(face, line) <= 160);
    }
    size_t at = 0;
    CHECK(next_letter("\xC3\xA9", 2, at) == 0xE9 && at == 2);
    at = 0;
    CHECK(next_letter("\xC3", 1, at) == 0xFFFD && at == 1);
    CHECK(number_text(21.5f, 0.5f, "\xC2\xB0") == "21.5\xC2\xB0");
    CHECK(number_text(21, 1) == "21");
    CHECK(make_id("Living room") == "living-room");
    CHECK(make_id("\xC3\xA9") == "");
}

static void touch_and_dial()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int presses = 0;
    bool lit = false;
    float volume = 0;
    int day = -1;
    const auto go = button(in, {.label = "Go", .on_press = [&] { presses++; }});
    const auto light = toggle(in, {.label = "Light", .on_change = [&](bool on) { lit = on; }});
    const auto loud = slider(in, {.label = "Volume", .value = 40, .on_change = [&](float value) { volume = value; }});
    const auto days = segmented(in, {.label = "Period", .choices = {{"", "Day"}, {"", "Week"}, {"", "Month"}}, .on_change = [&](int i) { day = i; }});
    Stage &stage = *screen.stage;

    tap(*go);
    CHECK(presses == 1 && stage.focused() == go.get() && !stage.shows_focus());
    tap(*light);
    CHECK(lit && light->on());
    sim::tap(233, 20);          // Beside everything, and no mark to be seen: nothing
    CHECK(lit);
    stage.turn(1);
    CHECK(stage.focused() == loud.get() && !stage.held() && stage.shows_focus());
    sim::tap(233, 20);          // Nor now, unless the dial can't be pressed
    CHECK(!stage.held());
    Theme turns_only = stage.theme();
    turns_only.metrics.dial_turns_only = true;
    stage.set_theme(turns_only);
    sim::tap(233, 20);          // Then the mark says what a tap is for
    CHECK(stage.held());
    stage.turn(3);
    CHECK(volume == 43);
    sim::tap(233, 20);
    CHECK(!stage.held());
    stage.turn(1);
    CHECK(stage.focused() == days.get() && stage.focused_stop() == 0);
    stage.turn(2);
    stage.press();
    CHECK(day == 2 && days->chosen() == 2);
    stage.turn(5);              // The end
    CHECK(stage.focused_stop() == 2);
    tap(*days, 1);
    CHECK(day == 1);

    stage.focus(loud.get(), 0, true);
    CHECK(stage.back() && !stage.held());
    CHECK(!stage.back());
    stage.focus(loud.get(), 0, true);
    sim::run(7000);
    CHECK(stage.held());
    stage.turn(1);
    sim::run(7000);
    CHECK(stage.held());
    sim::run(1500);
    CHECK(!stage.held());

    const lv_point_t at = middle(*loud);
    sim::drag(at.x, at.y + 15, 60, 0);
    CHECK(volume > 55 && volume < 80);
    const int before = presses;
    go->set_enabled(false);
    tap(*go);
    CHECK(presses == before);
    go->set_enabled(true);
    go->set_loading(true);
    tap(*go);
    CHECK(presses == before);
}

// However it is pressed, also when it already had the dial
static void loading_buttons()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int saved = 0, others = 0;
    const auto save = button(in, {.label = "Save", .on_press = [&] { saved++; }});
    const auto other = button(in, {.label = "Other", .on_press = [&] { others++; }});
    Stage &stage = *screen.stage;
    stage.turn_to(save.get(), 0);
    save->set_loading(true);
    stage.press();
    CHECK(saved == 0 && stage.focused() == save.get());     // Nor does the next press go to something else
    tap(*save);
    sim::tap(233, 20);              // Beside everything
    CHECK(saved == 0);
    save->activate(0);
    CHECK(saved == 0);
    CHECK(!screen.find("save").enabled && screen.registry().operate("save", {}) == Result::NoEffect && save->operate("save", {}) == Result::NoEffect && saved == 0);
    stage.turn_to(other.get(), 0);
    tap(*save);                     // It isn't beside all controls, so it is no press of the other one
    CHECK(saved == 0 && others == 0);
    save->set_loading(false);
    CHECK(screen.registry().operate("save", {}) == Result::Done && saved == 1);
    tap(*save);
    stage.press();
    CHECK(saved == 3 && others == 0);
}

static void one_value_needs_no_press()
{
    Screen screen;
    float value = 0;
    const auto heat = dial(screen.root, {.label = "Heat", .value = 20, .min = 5, .max = 30, .step = 0.5, .on_change = [&](float now) { value = now; }});
    screen.stage->turn(2);
    CHECK(value == 21);
    sim::run(9000);
    CHECK(screen.stage->held());
    CHECK(!screen.stage->back());       // There is nothing to let go for
    lv_obj_center(heat->obj());
    lv_obj_update_layout(screen.root);
    // Along the arc on the left
    sim::press(60, 233);
    for (int i = 0; i < 12; i++) {
        sim::finger = {circle_x(233, 180, 270 + static_cast<float>(i) * 5), circle_y(233, 180, 270 + static_cast<float>(i) * 5)};
        sim::run(20);
    }
    sim::release();
    CHECK(value > 13 && value < 17);
}

static void ranges()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    float low = 0, high = 0;
    const auto comfort = range_slider(in, {.label = "Comfort", .low = 19, .high = 23, .min = 10, .max = 30, .on_change = [&](float a, float b) { low = a, high = b; }});
    const auto count = number(in, {.label = "Servings", .value = 4, .min = 1, .max = 6});
    const auto stars = rating(in, {.label = "Stars", .value = 2});
    Stage &stage = *screen.stage;
    stage.press();
    CHECK(stage.focused() == comfort.get());
    stage.press();
    stage.turn(-2);
    CHECK(low == 17 && high == 23);
    stage.press();
    stage.turn(1);
    CHECK(low == 17 && high == 24);
    stage.press();
    CHECK(!stage.held());
    comfort->set(28, 12);
    CHECK(comfort->low() == 28 && comfort->high() == 28);

    lv_obj_update_layout(screen.root);
    lv_area_t area;
    lv_obj_get_coords(count->obj(), &area);
    sim::tap(area.x2 - 20, (area.y1 + area.y2) / 2);
    CHECK(count->value() == 5);
    count->nudge(9);
    CHECK(count->value() == 6);
    lv_obj_get_coords(stars->obj(), &area);
    sim::tap(area.x2 - 10, (area.y1 + area.y2) / 2);
    CHECK(stars->value() == 5);
}

static void semantics()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int presses = 0, told = 0;
    const auto go = button(in, {.label = "Go", .primary = true, .on_press = [&] { presses++; }});
    const auto light = toggle(in, {.label = "Light"});
    const auto loud = slider(in, {.label = "Volume", .value = 40, .step = 5, .unit = "%"});
    const auto days = segmented(in, {.label = "Period", .choices = {{"", "Day"}, {"", "Week"}}});
    const auto again = button(in, {.label = "Go"});
    screen.registry().on_change([&] { told++; });
    sim::run(20);
    CHECK(screen.registry().list().size() == 5);
    CHECK(again->id() == "go-2");
    CHECK(screen.find("go").primary && screen.find("go").kind == Kind::Action);
    const Affordance range = screen.find("volume");
    CHECK(range.kind == Kind::Range && range.value == 40 && range.step == 5 && range.unit == "%");
    Registry &all = screen.registry();
    CHECK(all.operate("go", {.op = Op::Invoke}) == Result::Done && presses == 1);
    CHECK(all.operate("go", {.op = Op::Set}) == Result::Unsupported);
    CHECK(all.operate("gone", {}) == Result::Unknown);
    told = 0;
    CHECK(all.operate("light", {.op = Op::Flip, .on = true}) == Result::Done && light->on());
    CHECK(all.operate("volume", {.op = Op::Nudge, .delta = 2}) == Result::Done && loud->value() == 50);
    CHECK(all.operate("volume", {.op = Op::Set, .value = 1e9}) == Result::Done && loud->value() == 100);
    CHECK(all.operate("volume", {.op = Op::Nudge, .delta = 1}) == Result::NoEffect);
    CHECK(all.operate("volume", {.op = Op::Set, .value = NAN}) == Result::BadArguments);
    sim::run(20);
    CHECK(told == 1);           // Once for all of them
    CHECK(all.operate("period", {.op = Op::Select, .option = "week"}) == Result::Done && days->chosen() == 1);
    CHECK(all.operate("period", {.op = Op::Select, .option = "year"}) == Result::UnknownOption);
    CHECK(all.operate("period", {.op = Op::Move, .delta = -1}) == Result::Done && days->chosen() == 1);
    CHECK(screen.find("period").focused == 0);
    go->set_enabled(false);
    CHECK(!screen.find("go").enabled && all.operate("go", {}) == Result::NoEffect);
    light->set_hidden(true);
    CHECK(screen.find("light").id.empty() && all.operate("light", {.op = Op::Flip, .on = true}) == Result::Unknown);
    loud->remove();
    CHECK(screen.find("volume").id.empty());
}

static void lifetimes()
{
    // A button that deletes itself, one that deletes everything, a slider deleted while it is dragged
    {
        Screen screen;
        lv_obj_t *in = screen.column();
        Ref<Button> self;
        self = button(in, {.label = "Me", .on_press = [&] { self->remove(); }});
        tap(*self);
        CHECK(!self);
        self = button(in, {.label = "Me", .on_press = [&] { self->remove(); }});
        screen.stage->press();
        screen.stage->press();
        CHECK(!self);
        self = button(in, {.label = "Me", .on_press = [&] { lv_obj_clean(screen.root); }});
        CHECK(screen.registry().operate("me", {}) == Result::Done);
        CHECK(!self && screen.stage);
        sim::run(100);
    }
    {
        Screen screen;
        lv_obj_t *in = screen.column();
        Ref<Slider> gone;
        gone = slider(in, {.label = "Gone", .on_change = [&](float) { if (gone) gone->remove(); }});
        const lv_point_t at = middle(*gone);
        sim::drag(at.x, at.y + 15, 80, 0);
        CHECK(!gone);
        gone = slider(in, {.label = "Gone"});
        screen.stage->focus(gone.get(), 0, true);
        lv_obj_delete(gone->obj());
        CHECK(!gone && !screen.stage->held());
        screen.stage->turn(1);
        screen.stage->press();
        sim::run(9000);
    }
    {
        Screen screen;
        const Ref<Stage> stage = screen.stage;
        const auto busy = button(screen.column(), {.label = "Busy", .on_press = [] {
            lv_obj_t *old = lv_screen_active();
            lv_screen_load(lv_obj_create(nullptr));
            lv_obj_delete(old);
        }});
        busy->set_loading(true);
        spinner(screen.root);
        busy->set_loading(false);
        stage->press();
        stage->press();
        CHECK(!stage && !busy);
        sim::run(300);
    }
}

static void skins_change_in_place()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto go = button(in, {.label = "Go"});
    const auto loud = slider(in, {.label = "Volume", .value = 40});
    dial(in, {.label = "Heat", .size = 200});
    screen.stage->focus(loud.get(), 0, true);
    for (int i = 0; i < 2 * Skins::COUNT; i++) {
        screen.stage->set_skin(Skins::at(i % Skins::COUNT));
        sim::run(60);
        CHECK(sim::pixels[233 * 466 + 3] == lv_color_to_u16(lv_color_hex(Skins::at(i % Skins::COUNT).colors.background.color)));
    }
    CHECK(go && loud && loud->value() == 40 && screen.stage->held());
}

static void choosing()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int tab = -1, page_now = -1, hour = -1;
    std::vector<Choice> many;
    for (const char *name : {"Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"}) {
        many.push_back({"", name});
    }
    const auto week = tabs(in, {.label = "Day", .choices = many, .on_change = [&](int i) { tab = i; }});
    const auto pages = carousel(in, {.label = "Rooms", .height = 100, .on_change = [&](int i) { page_now = i; }});
    for (const char *room : {"Kitchen", "Hall", "Attic"}) {
        text(pages->add_page(room), {.text = room});
    }
    const auto hours = wheel(in, {.label = "Hour", .count = 24, .item = [](int i) { return std::to_string(i); }, .loops = true, .on_change = [&](int i) { hour = i; }});
    Stage &stage = *screen.stage;
    stage.press();
    stage.turn(6);
    stage.press();
    CHECK(tab == 6 && week->chosen() == 6);
    sim::run(400);
    const lv_point_t last = middle(*week, 6);
    CHECK(last.x < 415);                    // It scrolled there
    for (int i = 0; i < 3; i++) {
        sim::drag(100, last.y, 300, 0);
    }
    CHECK(tab == 6 && middle(*week, 0).x > 50);

    stage.focus(pages.get(), 0, true);
    stage.turn(1);
    sim::run(400);
    CHECK(page_now == 1 && pages->now() == 1);
    const lv_point_t swipe = middle(*pages);
    sim::drag(swipe.x + 60, swipe.y, -160, 0, 900);
    CHECK(pages->now() == 2);
    stage.turn(4);
    CHECK(pages->now() == 2);

    stage.focus(hours.get(), 0, true);
    stage.turn(-1);
    CHECK(hour == 23 && hours->chosen() == 23);
    sim::run(400);
    const lv_point_t row = middle(*hours);
    sim::drag(row.x, row.y, 0, -2 * wheel_pitch(stage.theme()));
    CHECK(hours->chosen() != 23);
    Registry &all = screen.registry();
    CHECK(all.operate("hour", {.op = Op::Select, .option = "7"}) != Result::Unknown);
    CHECK(all.operate("rooms", {.op = Op::Move, .delta = -1}) == Result::Done && pages->now() == 1);
    CHECK(screen.find("rooms").items.size() == 3);
}

static void long_list()
{
    Screen screen;
    int picked = -1, asked = 0;
    const auto songs = list(screen.root, {.title = "Songs", .id = "songs", .count = 5000,
                                          .item = [&](int i) { asked++; return ListItem{.id = "s" + std::to_string(i), .label = "Song " + std::to_string(i)}; },
                                          .on_pick = [&](int i) { picked = i; }});
    sim::run(100);
    CHECK(asked > 3 && asked < 400);
    Stage &stage = *screen.stage;
    stage.turn(3);
    CHECK(songs->now() == 3);
    stage.press();
    CHECK(picked == 3);
    stage.turn(-9);
    CHECK(songs->now() == 0);
    sim::run(400);
    sim::tap(233, 233);
    CHECK(picked == 0);
    sim::drag(233, 350, 0, -260, 900);
    CHECK(songs->now() > 2);
    picked = -1;
    songs->show(4999);
    const Affordance far = screen.find("songs");
    CHECK(far.total == 5000 && far.items.size() <= 101 && far.items_start + static_cast<int>(far.items.size()) == 5000);
    CHECK(screen.registry().operate("songs", {.op = Op::Select, .option = "s4990"}) == Result::Done && picked == 4990);
    CHECK(screen.registry().operate("songs", {.op = Op::Select, .option = "nothing"}) == Result::UnknownOption);
    songs->set_count(0);
    stage.turn(1);
    stage.press();
    sim::run(100);
    CHECK(screen.find("songs").total == 0);
}

static void choosers()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int theme = 0, done = 0;
    const auto look = select(in, {.label = "Theme", .choices = {{"", "Slate"}, {"", "Sand"}, {"", "Moss"}}, .chosen = 0, .on_change = [&](int i) { theme = i; }});
    const auto more = menu(in, {.label = "More", .items = {{.label = "Share", .icon = &icons::share, .on_press = [&] { done = 1; }},
                                                         {.label = "Delete", .icon = &icons::trash, .on_press = [&] { done = 2; }}}, .radial = true});
    Stage &stage = *screen.stage;
    Registry &all = screen.registry();
    const Affordance one = screen.find("theme");
    CHECK(one.kind == Kind::Action && one.choose_from == "theme-options" && one.label == "Theme: Slate");
    CHECK(screen.find("theme-options").items.size() == 3 && screen.find("theme-options").items[0].chosen);
    CHECK(all.operate("theme", {.op = Op::Invoke, .option = "moss"}) == Result::Done && theme == 2 && look->chosen() == 2);
    CHECK(screen.find("theme").label == "Theme: Moss");
    CHECK(all.operate("theme", {.op = Op::Invoke, .option = "neon"}) == Result::UnknownOption && theme == 2);

    // By hand: opens, the dial goes through it, a press picks and closes. Others see the same as before
    tap(*look);
    sim::run(400);
    CHECK(all.contexts().size() == 2 && all.contexts()[1].owner == "theme" && all.entered().empty());
    CHECK(screen.find("theme").id == "theme" && screen.find("more").id == "more");
    stage.turn(-1);
    stage.press();
    sim::run(400);
    CHECK(theme == 1 && all.contexts().size() == 1 && all.entered().empty());
    CHECK(stage.focused() == look.get());
    tap(*look);
    CHECK(stage.back() && theme == 1);
    sim::run(400);
    CHECK(all.contexts().size() == 1 && !stage.back());

    tap(*more);
    sim::run(400);
    stage.turn(1);
    stage.press();
    sim::run(400);
    CHECK(done != 0 && all.contexts().size() == 1);
    // From afar, while it is open here
    CHECK(all.operate("theme", {.op = Op::Focus}) == Result::Done && all.entered() == "theme");
    CHECK(all.operate("theme", {.op = Op::Blur}) == Result::Done && all.entered().empty());
    // What opened it goes away
    tap(*look);
    look->remove();
    sim::run(400);
    stage.turn(1);
    stage.press();
    stage.back();
    sim::run(400);
    CHECK(theme == 1);
}

static void overlays()
{
    Screen screen;
    Registry &all = screen.registry();
    Stage &stage = *screen.stage;
    int deleted = 0, closed = 0, undone = 0, behind = 0;
    const auto under = button(screen.column(), {.label = "Under", .on_press = [&] { behind++; }});
    const auto ask = [&] {
        const auto one = dialog(stage, {.title = "Delete it?", .text = "It is gone from everywhere.", .icon = &icons::trash,
                                        .buttons = {{.label = "Keep"}, {.label = "Delete", .tone = Tone::Danger, .on_press = [&] { deleted++; }}}});
        one->on_closed([&] { closed++; });
        return one;
    };
    stage.focus(under.get());
    Ref<Dialog> open = ask();
    sim::run(400);
    CHECK(all.contexts().size() == 2 && all.contexts()[1].id == "dialog" && all.contexts()[1].owner.empty());
    CHECK(screen.find("under").id.empty() && screen.find("keep").id == "keep");
    CHECK(all.operate("under", {}) == Result::Unknown);
    stage.press();              // Danger isn't what a press does at first
    sim::run(400);
    CHECK(deleted == 0 && closed == 1 && !open && behind == 0);
    CHECK(stage.focused() == under.get());
    open = ask();
    sim::run(400);
    CHECK(all.operate("delete", {}) == Result::Done && deleted == 1);
    sim::run(400);
    CHECK(!open && all.contexts().size() == 1);
    open = ask();
    sim::run(400);
    sim::tap(233, 233);         // On it
    CHECK(open);
    sim::tap(66, 62);           // Beside it
    sim::run(400);
    CHECK(!open);
    open = ask();
    sim::run(400);
    CHECK(all.operate("back", {}) == Result::Done);
    sim::run(400);
    CHECK(!open);
    open = ask();
    lv_obj_delete(open->obj());         // LVGL was faster
    sim::run(400);
    CHECK(!open && all.contexts().size() == 1);
    stage.press();
    stage.press();
    CHECK(behind > 0);

    const auto low = sheet(stage, {.title = "Lamp"});
    const auto bright = slider(low->content(), {.label = "Bright", .value = 10});
    sim::run(400);
    stage.focus(bright.get(), 0, true);
    stage.turn(2);
    CHECK(bright->value() == 12);
    open = ask();               // Over the sheet
    sim::run(400);
    CHECK(all.contexts().size() == 3 && screen.find("bright").id.empty());
    CHECK(stage.back());
    sim::run(400);
    CHECK(low && screen.find("bright").id == "bright");
    CHECK(stage.back());        // The dialog made it let go of the slider
    sim::run(400);
    CHECK(!low && !stage.back());

    const auto near = popover(*under);
    toggle(near->content(), {.label = "Inside"});
    sim::run(400);
    CHECK(screen.find("inside").id == "inside");
    near->close();
    near->close();
    sim::run(400);
    CHECK(!near);

    const auto said = toast(stage, {.text = "Deleted", .action = "Undo", .on_action = [&] { undone++; }, .ms = 1000});
    sim::run(200);
    CHECK(screen.find("undo").kind == Kind::Action && screen.find("under").id == "under");
    const auto again = toast(stage, {.text = "Deleted two", .action = "Undo", .on_action = [&] { undone++; }, .ms = 1000});
    sim::run(400);
    CHECK(!said && again);
    CHECK(all.operate(screen.find("undo").id.empty() ? "undo-2" : "undo", {}) == Result::Done && undone == 1);
    sim::run(500);
    CHECK(!again);
    const auto brief = toast(stage, {.text = "Saved", .ms = 500});
    const auto why = hint(*under, "Does nothing", 500);
    sim::run(300);
    CHECK(brief && why);
    sim::run(900);
    CHECK(!brief && !why);
    // The screen goes with everything open
    ask();
    sheet(stage);
    toast(stage, {.text = "Bye"});
    hint(*under, "Bye");
    sim::run(30);
}

static void dialogs_that_stay()
{
    Screen screen;
    Registry &all = screen.registry();
    Stage &stage = *screen.stage;
    int agreed = 0;
    const auto low = sheet(stage, {.title = "Setup"});
    CHECK(screen.find("back").id == "back");
    const auto must = dialog(stage, {.title = "Terms", .buttons = {{.label = "Agree", .on_press = [&] { agreed++; }}}, .can_leave = false});
    sim::run(400);
    CHECK(screen.find("back").id.empty() && screen.find("agree").id == "agree");
    CHECK(all.operate("back", {}) == Result::Unknown && must);
    CHECK(to_json(all, {.app = "arx-test"}).find("\"id\":\"back\"") == std::string::npos);
    sim::tap(66, 62);               // Beside it
    CHECK(stage.back() && must);    // The device's own key is used up, or it would leave the app
    // What is opened over it can be left
    const auto over = sheet(stage);
    CHECK(screen.find("back").id == "back" && all.operate("back", {}) == Result::Done);
    sim::run(400);
    CHECK(!over && must && screen.find("back").id.empty());
    CHECK(all.operate("agree", {}) == Result::Done && agreed == 1);
    sim::run(400);
    CHECK(!must && screen.find("back").id == "back" && all.operate("back", {}) == Result::Done);
    sim::run(400);
    CHECK(!low && all.contexts().size() == 1);
}

static void opening_and_closing()
{
    Screen screen;
    const Ref<Page> all = page(screen.root, {.title = "Help"});
    const auto first = accordion(all->content(), {.label = "First", .text = "One line."});
    const auto second = accordion(all->content(), {.label = "Second", .text = "Two lines\nof text."});
    const auto inside = button(second->content(), {.label = "Inside"});
    row(all->content(), {.label = "A row", .trailing = Trailing::Switch});
    sim::run(100);
    CHECK(screen.find("first").kind == Kind::Toggle && !screen.find("first").on);
    CHECK(screen.find("inside").id.empty());
    CHECK(screen.registry().operate("second", {.op = Op::Flip, .on = true}) == Result::Done);
    sim::run(500);
    CHECK(screen.find("second").on && screen.find("inside").id == "inside");
    tap(*first);
    sim::run(500);
    CHECK(screen.find("first").on && !screen.find("second").on);
    for (int i = 0; i < 6; i++) {
        screen.stage->turn(1);
        sim::run(20);
    }
    CHECK(screen.stage->focused_stop() == 0 && screen.stage->focused());
    CHECK(inside && screen.find("a-row").kind == Kind::Toggle);
}

static void codes_and_times()
{
    {
        Screen screen;
        std::string code;
        const auto pin = keypad(screen.root, {.label = "Code", .on_done = [&](const std::string &all) { code = all; }});
        lv_obj_center(pin->obj());
        tap(*pin, 0);
        tap(*pin, 4);
        tap(*pin, 10);          // Delete
        CHECK(pin->entered() == "1");
        CHECK(screen.registry().operate("code", {.op = Op::Select, .option = "0"}) == Result::Done);
        const Affordance keys = screen.find("code");
        CHECK(keys.items.size() == 11 && keys.label == "Code");
        for (const Item &key : keys.items) {
            CHECK(!key.chosen);
        }
        tap(*pin, 8);
        tap(*pin, 8);
        CHECK(code == "1099" && pin->entered().empty());
        pin->wrong();
        sim::run(1000);
        CHECK(screen.registry().operate("code", {.op = Op::Select, .option = "done"}) == Result::UnknownOption);
    }
    {
        Screen screen;
        const auto pin = keypad(screen.root, {.digits = 0, .on_done = [&](const std::string &) { lv_obj_clean(screen.root); }});
        CHECK(pin->stops() == 12);
        pin->activate(1);
        pin->activate(9);       // Done: deletes it
        CHECK(!pin);
    }
    {
        Screen screen;
        int at = 0;
        const auto wake = time_picker(screen.root, {.label = "Wake", .hour = 23, .minute = 55, .step = 5, .on_change = [&](int h, int m) { at = h * 60 + m; }});
        lv_obj_center(wake->obj());
        Stage &stage = *screen.stage;
        CHECK(screen.find("wake-hour").value == 23 && screen.find("wake-minute").max == 55);
        stage.focus(wake.get(), 0, true);
        stage.turn(1);
        CHECK(at == 55);
        stage.press();
        CHECK(stage.held());
        stage.turn(1);
        CHECK(at == 0 && wake->hour() == 0 && wake->minute() == 0);
        CHECK(screen.registry().operate("wake-hour", {.op = Op::Set, .value = 24}) == Result::BadArguments);
        CHECK(screen.registry().operate("wake-minute", {.op = Op::Set, .value = 32}) == Result::Done && wake->minute() == 30);
        CHECK(screen.registry().operate("wake-hour", {.op = Op::Nudge, .delta = -1}) == Result::Done && wake->hour() == 23);
        const lv_point_t on = middle(*wake);
        sim::drag(on.x - 60, on.y, 0, wheel_pitch(stage.theme()));
        CHECK(wake->hour() != 23 && wake->minute() == 30);
    }
}

static void colors_and_days()
{
    {
        CHECK(ColorPicker::color_of(0, 50) == 0xFF0000 && ColorPicker::color_of(120, 50) == 0x00FF00 && ColorPicker::color_of(240, 50) == 0x0000FF);
        CHECK(ColorPicker::color_of(60, 50) == 0xFFFF00 && ColorPicker::color_of(77, 0) == 0 && ColorPicker::color_of(77, 100) == 0xFFFFFF);
        Screen screen;
        uint32_t now = 0;
        const auto lamp = color_picker(screen.root, {.label = "Lamp", .on_change = [&](uint32_t rgb) { now = rgb; }});
        lv_obj_center(lamp->obj());
        lv_obj_update_layout(screen.root);
        const int away = lv_obj_get_width(lamp->obj()) / 2 - 18;
        sim::tap(233 + away, 233);
        CHECK(LV_ABS(lamp->hue() - 90) < 2 && now == lamp->color());
        sim::drag(233 + away, 233, -away, away);
        CHECK(LV_ABS(lamp->hue() - 180) < 3 && lamp->light() == 50);
        sim::tap(233, 233);     // The middle isn't for taking hold of
        CHECK(LV_ABS(lamp->hue() - 180) < 3);
        CHECK(screen.registry().operate("lamp-light", {.op = Op::Set, .value = 100}) == Result::Done && now == 0xFFFFFF);
    }
    CHECK(weekday_of({2026, 12, 22}) == 2 && weekday_of({2000, 2, 29}) == 2 && weekday_of({1999, 12, 31}) == 5);
    CHECK((days_after({2024, 2, 28}, 1) == Date{2024, 2, 29}) && (days_after({2026, 12, 31}, 1) == Date{2027, 1, 1}) && (days_after({2026, 1, 1}, -1) == Date{2025, 12, 31}));
    CHECK((days_after({2026, 1, 1}, 365) == Date{2027, 1, 1}));
    Screen screen;
    Date day;
    const auto month = calendar(screen.root, {.date = {2026, 1, 31}, .on_change = [&](const Date &date) { day = date; }});
    lv_obj_center(month->obj());
    Stage &stage = *screen.stage;
    stage.turn(1);
    CHECK((day == Date{2026, 2, 1}));
    CHECK(screen.find("calendar").total == 28);
    CHECK(screen.registry().operate("calendar", {.op = Op::Select, .option = "2026-02-14"}) == Result::Done && day.day == 14);
    CHECK(screen.registry().operate("calendar", {.op = Op::Select, .option = "2026-02-30"}) == Result::UnknownOption);
    const lv_point_t on = middle(*month);
    sim::drag(on.x + 60, on.y, -120, 0);
    CHECK((month->date() == Date{2026, 3, 14}));
    sim::drag(on.x - 60, on.y, 120, 0);
    CHECK(month->date().month == 2);
    sim::tap(on.x, on.y);
    CHECK(month->date().month == 2 && day == month->date());
}

static void music()
{
    Screen screen;
    float at = -1;
    int next = 0;
    bool playing = true;
    const auto now = now_playing(screen.root, {.title = "Night Drive", .artist = "The Lanterns", .seconds = 200, .at = 50, .on_seek = [&](float to) { at = to; },
                                               .transport = {.playing = true, .on_next = [&] { next++; }, .on_play = [&](bool on) { playing = on; }}});
    sim::run(100);
    CHECK(screen.find("player-play").primary && screen.find("player-play").on && screen.find("player-previous").id.empty());
    CHECK(screen.registry().operate("player-play", {.op = Op::Flip, .on = false}) == Result::Done && !playing && !screen.find("player-play").on);
    CHECK(screen.registry().operate("player-next", {}) == Result::Done && next == 1);
    CHECK(screen.find("player-position").value == 50);
    sim::tap(233, 440);         // Halfway around the edge
    CHECK(at > 95 && at < 105);
    screen.stage->turn(2);
    CHECK(at > 105 && at < 115);
    sim::tap(233, 120);         // On the picture: lets go
    CHECK(!screen.stage->held() && at < 115);
    now->set_at(500);
    CHECK(screen.find("player-position").value == 200);
    now->set_track("Else", "Other", 0);
    CHECK(screen.find("player-position").id.empty() && now->stops() == 0);
    CHECK(clock_text(65) == "1:05");
}

// run.sh checks these against xlinx's schema when it is told where that is
static const char *documents;
static std::string document(Screen &screen, const char *name, bool chosen = false)
{
    const std::string all = to_json(screen.registry(), {.app = "arx-test", .version = 3, .title = "Arx \"test\"", .boot = "b1", .chosen = chosen});
    if (documents) {
        std::ofstream(std::string(documents) + "/" + name + ".json") << all;
    }
    return all;
}

static void json()
{
    const auto has = [](const std::string &all, const char *what) { return all.find(what) != std::string::npos; };
    Screen screen;
    CHECK(has(document(screen, "empty"), "\"affordances\":[]"));
    lv_obj_t *in = screen.column();
    button(in, {.label = "Say \"hi\"\n", .id = "hi", .primary = true});
    const auto off = toggle(in, {.label = "Light", .on = true});
    slider(in, {.label = "Heat", .value = 20.5f, .min = 5, .max = 30, .step = 0.5f, .unit = "\xC2\xB0"});
    segmented(in, {.label = "Period", .choices = {{"", "Day"}, {"", "Week"}}, .chosen = 1});
    const auto look = select(in, {.label = "Theme", .choices = {{"", "Slate"}, {"", "Sand"}}});
    std::string all = document(screen, "controls");
    CHECK(all.starts_with("{\"v\":1,\"seq\":"));
    CHECK(has(all, "\"source\":{\"kind\":\"app\",\"id\":\"arx-test\",\"version\":3}"));
    CHECK(has(all, "\"contexts\":[{\"id\":\"main\",\"key\":\"main#b1.0\",\"primary\":\"hi\",\"focused\":null}]"));
    CHECK(has(all, "\"label\":\"Say \\\"hi\\\"\\u000a\""));
    CHECK(has(all, "\"state\":{\"value\":20.5,\"min\":5,\"max\":30,\"step\":0.5,\"unit\":\"\xC2\xB0\"}"));
    CHECK(has(all, "{\"id\":\"light\",\"kind\":\"toggle\",\"context\":\"main\",\"label\":\"Light\",\"state\":{\"on\":true}}"));
    CHECK(has(all, "\"kind\":\"choice\"") && has(all, "\"options\":[{\"id\":\"day\",\"label\":\"Day\"},{\"id\":\"week\",\"label\":\"Week\"}],\"selected\":\"week\""));
    // What can be chosen is only sent while someone chooses
    CHECK(has(all, "\"choose_from\":\"theme-options\"") && !has(all, "\"id\":\"slate\"") && has(all, "\"total\":2,\"more\":true"));
    screen.registry().operate("theme", {.op = Op::Focus});
    CHECK(has(document(screen, "entered"), "\"id\":\"slate\"") && has(document(screen, "entered"), "\"focused\":\"theme\""));
    screen.registry().operate("theme", {.op = Op::Blur});
    off->set_enabled(false);
    CHECK(has(document(screen, "disabled"), "\"state\":{\"on\":true,\"enabled\":false}"));
    tap(*look);
    sim::run(300);
    all = document(screen, "choosing");
    CHECK(has(all, "\"owner\":\"theme\"") && has(all, "\"context\":\"main\"") && has(all, "\"id\":\"hi\""));
    screen.stage->back();
    dialog(*screen.stage, {.title = "Sure?", .buttons = {{.label = "No"}, {.label = "Yes"}}});
    all = document(screen, "dialog");
    CHECK(has(all, "\"context\":\"dialog\"") && !has(all, "\"id\":\"hi\""));
    CHECK(has(all, "\"id\":\"back\""));
}

#include "test_network.hpp"
#include "test_colour.hpp"
#include "test_entry.hpp"
#include "test_rules.hpp"
#include "test_third.hpp"
#include "test_fourth.hpp"
#include "test_fifth.hpp"
#include "own_component.hpp"
#include "test_sixth.hpp"
#include "specimens.hpp"
#include "test_seventh.hpp"
#include "test_eighth.hpp"
#include "test_ninth.hpp"
#include "test_tenth.hpp"
#include "test_eleventh.hpp"
#include "test_thirteenth.hpp"
#include "test_fourteenth.hpp"
#include "test_fifteenth.hpp"
#include "test_sixteenth.hpp"
#include "test_seventeenth.hpp"
#include "test_eighteenth.hpp"
#include "test_confirm.hpp"
#include "test_paste.hpp"
#include "test_picking.hpp"
#include "test_showing.hpp"
#include "test_charts.hpp"
#include "test_when.hpp"

// A very small screen of black and white, with everything on it that has a tiny form
static void tiny_screen()
{
    sim::start(128, 64, nullptr);
    {
        const Fonts small(&lv_font_unscii_8, &lv_font_unscii_8, &lv_font_unscii_8, &lv_font_unscii_8);
        Screen screen(ink(), 128, 64, false);
        screen.stage->set_theme({ink(), Metrics::of(128, 64, false), small, {}});
        const Ref<Page> all = page(screen.root, {.title = "Lamp"});
        const auto on = toggle(all->content(), {.label = "On"});
        const auto loud = slider(all->content(), {.label = "Level", .value = 40});
        select(all->content(), {.label = "Mode", .choices = {{"", "Day"}, {"", "Night"}}});
        Stage &stage = *screen.stage;
        stage.press();
        stage.press();
        CHECK(on->on());
        stage.turn(1);
        stage.press();
        stage.turn(5);
        CHECK(loud->value() == 45);
        stage.press();
        stage.turn(1);
        stage.press();
        sim::run(100);
        CHECK(screen.registry().contexts().size() == 2);
        stage.turn(1);
        stage.press();
        sim::run(100);
        CHECK(screen.find("mode").label == "Mode: Night");
        int grey = 0;               // Only the edges of slanted lines
        for (const uint16_t pixel : sim::pixels) {
            grey += pixel != 0 && pixel != 0xFFFF;
        }
        CHECK(grey < 40);
        dialog(stage, {.title = "Sure?", .buttons = {{.label = "No"}, {.label = "Yes"}}});
        sim::run(100);
        stage.press();
        sim::run(100);
        tiny_fields(all->content(), stage);
        tiny_colors(all->content(), stage);
        tiny_entry(all->content(), stage);
    }
    sim::start(466, 466, nullptr);
}

int main(int count, char **arguments)
{
    sim::start(466, 466, arguments[1]);
    const Fonts all(sim::font(20), sim::font(26), sim::font(34), sim::font(64));
    fonts = &all;
    documents = count > 2 ? arguments[2] : nullptr;
    const std::pair<const char *, void (*)()> tests[] = {
        {"skins", skins},
        {"text", text},
        {"touch and dial", touch_and_dial},
        {"loading buttons", loading_buttons},
        {"one value", one_value_needs_no_press},
        {"ranges", ranges},
        {"semantics", semantics},
        {"lifetimes", lifetimes},
        {"skins in place", skins_change_in_place},
        {"a press shows first", a_press_shows_first},
        {"busy buttons", busy_buttons_stay},
        {"held things let go", held_things_let_go},
        {"ids", ids_are_unique},
        {"focused is there", focused_is_there},
        {"toasts and the dial", toasts_wait_for_the_dial},
        {"lists let go", lists_let_go},
        {"taps beside", taps_beside},
        {"pages have keys", pages_have_keys},
        {"what operate is given", what_operate_is_given},
        {"flips say which way", flips_say_which_way},
        {"back for others", back_for_others},
        {"toasts wait for each other", toasts_wait_for_each_other},
        {"what a picker tells", what_a_picker_tells},
        {"parts begin again", parts_begin_again},
        {"starting options", starting_options},
        {"what fields say", what_fields_say},
        {"play is a toggle", play_is_a_toggle},
        {"lists stay with their row", lists_stay_with_their_row},
        {"minutes nobody touched", minutes_nobody_touched},
        {"closed and back", closed_and_back},
        {"values stay in range", values_stay_in_range},
        {"pages grow", pages_grow},
        {"keys have to be said", keys_have_to_be_said},
        {"nudges without effect", nudges_without_effect},
        {"keys have their own ids", keys_have_their_own_ids},
        {"choosers name their list", choosers_name_their_list},
        {"fields hold what an app says", fields_hold_what_an_app_says},
        {"half a code", half_a_code},
        {"choices are data", choices_are_data},
        {"values know a form", values_know_a_form},
        {"typing into parts", typing_into_parts},
        {"pasting whole or not", pasting_whole_or_not},
        {"other words", other_words},
        {"focus mark", focus_mark_survives_partial_drawing},
        {"choosing", choosing},
        {"long list", long_list},
        {"choosers", choosers},
        {"overlays", overlays},
        {"dialogs that stay", dialogs_that_stay},
        {"opening and closing", opening_and_closing},
        {"codes and times", codes_and_times},
        {"colours and days", colors_and_days},
        {"music", music},
        {"json", json},
        {"ipv4 field", ipv4_fields},
        {"ipv6 field", ipv6_fields},
        {"prefix, mask and cidr", networks},
        {"port and mac", ports_and_macs},
        {"host field", host_fields},
        {"signal and network row", signals},
        {"nothing lets go by itself", fields_stay_held},
        {"fields in every skin", fields_in_every_skin},
        {"network json", network_json},
        {"colour field", color_fields},
        {"alpha and channels", color_tracks},
        {"lamp picker", lamp_picker_is_as_it_was},
        {"grown picker", grown_picker},
        {"swatches and wells", swatches_and_wells},
        {"colour json", color_json},
        {"colours in every skin", colors_in_every_skin},
        {"keyboard", keyboards},
        {"text field", text_fields},
        {"valid texts", valid_texts},
        {"gone in the middle", gone_in_the_middle},
        {"caret", carets},
        {"secret field", secrets},
        {"code field", codes},
        {"search field", searches},
        {"hex field", hex_fields},
        {"entry in every skin", entry_in_every_skin},
        {"entry json", entry_json},
        {"what has no name", what_has_no_name_gets_one},
        {"nothing to move through", nothing_to_move_through},
        {"words read out", read_out_words},
        {"capitals of the tiny font", capitals_of_the_tiny_font},
        {"derived colours", derived_colours_are_drawn},
        {"holding by hand", holding_by_hand},
        {"holding ends", holding_ends_with_what_it_is_on},
        {"sliding by hand", sliding_by_hand},
        {"reading by hand", reading_by_hand},
        {"confirming everywhere", confirming_everywhere},
        {"days in fields", days_in_fields},
        {"counting time", counting_time},
        {"time everywhere", time_everywhere},
        {"scales of charts", scales_of_charts},
        {"charts by hand", charts_by_hand},
        {"what meters say", what_meters_say},
        {"charts everywhere", charts_everywhere},
        {"lines arriving", lines_arriving},
        {"tables and codes", tables_and_codes},
        {"showing everywhere", showing_everywhere},
        {"trees", trees},
        {"tags and lists", tags_and_lists},
        {"opening twice", opening_twice},
        {"units of a stepper", units_of_a_stepper},
        {"codes to get in", codes_to_get_in},
        {"making gradients", making_gradients},
        {"picking everywhere", picking_everywhere},
        {"what isn't known", what_isnt_known},
        {"what sensors say", what_sensors_say},
        {"what a sensor can be told", what_a_sensor_can_be_told},
        {"height by pressure", height_by_pressure},
        {"sensors everywhere", sensors_everywhere},
        {"days and wheels", days_and_wheels},
        {"shares and moves", shares_and_moves},
        {"the rest everywhere", rest_everywhere},
        {"the horizon", horizon_is_drawn_right},
        {"how numbers are written", how_numbers_are_written},
        {"zones in the shown unit", zones_in_the_shown_unit},
        {"toasts that stay the same", toasts_that_stay_the_same},
        {"whole dates and peaks", whole_dates_and_peaks},
        {"marks on a dial", marks_on_a_dial},
        {"scales by hand", scales_by_hand},
        {"faders", faders},
        {"knobs that never end", knobs_that_never_end},
        {"lit pads", lit_pads},
        {"grids of pads", grids_of_pads},
        {"one that isn't ours", one_that_isnt_ours},
        {"panels everywhere", panels_everywhere},
        {"envelopes by hand", envelopes_by_hand},
        {"envelopes are drawn right", envelopes_are_drawn_right},
        {"waveforms by hand", waveforms_by_hand},
        {"what a signal looks like", what_a_signal_looks_like},
        {"keys are played", keys_are_played},
        {"steps of a pattern", steps_of_a_pattern},
        {"notes in a roll", notes_in_a_roll},
        {"clips are what the app says", clips_are_what_the_app_says},
        {"scales to choose", scales_to_choose},
        {"strips of a mixer", strips_of_a_mixer},
        {"meters hang and stand", meters_hang_and_stand},
        {"a sequencer has a transport", a_sequencer_has_a_transport},
        {"springs and pickups", springs_and_pickups},
        {"notes as a field", notes_as_a_field},
        {"waiting and belonging", waiting_and_belonging},
        {"a crown on a pad", a_crown_on_a_pad},
        {"sound everywhere", sound_everywhere},
        {"specimens on a round screen", specimens_on_a_round_screen},
        {"tiny screen", tiny_screen},
        {"letting go opens something", letting_go_opens_something},
        {"letting go deletes the screen", letting_go_deletes_the_screen},
        {"time deletes the screen", time_deletes_the_screen},
        {"what is touched goes", what_is_touched_goes},
        {"callbacks replace themselves", callbacks_replace_themselves},
        {"pages of sheets go", pages_of_sheets_go},
        {"secrets keep quiet", secrets_keep_quiet},
        {"a finger that holds something covered", a_finger_that_holds_something_covered},
        {"a short tap and a busy loop", a_short_tap_and_a_busy_loop},
        {"moments that are told", moments_that_are_told},
        {"a drag that is covered", a_drag_that_is_covered},
        {"a slide that was interrupted", a_slide_that_was_interrupted},
        {"what is disabled closes", what_is_disabled_closes},
        {"ids that were cut", ids_that_were_cut},
        {"what isn't a number", what_isnt_a_number},
        {"no number anywhere", no_number_anywhere},
        {"drags don't go by time", drags_dont_go_by_time},
        {"what goes by time", what_goes_by_time},
        {"values land on their steps", values_land_on_their_steps},
        {"a dialog from a dialog", a_dialog_from_a_dialog},
        {"a finger on a toast", a_finger_on_a_toast},
        {"lanes lie over their keys", lanes_lie_over_their_keys},
        {"lanes go by the time they are given", lanes_go_by_the_time_they_are_given},
        {"one finger of lvgl on a keybed", one_finger_of_lvgl_on_a_keybed},
        {"a keybed that goes away", a_keybed_that_goes_away},
        {"a puck under a finger", a_puck_under_a_finger},
        {"a surface in all its modes", a_surface_in_all_its_modes},
        {"notes under a finger", notes_under_a_finger},
        {"several under a finger", several_under_a_finger},
        {"what a roll shows", what_a_roll_shows},
        {"a roll whose app answers", a_roll_whose_app_answers},
        {"signs of every card", signs_of_every_card},
        {"corners that are turned", corners_that_are_turned},
        {"what lies face down", what_lies_face_down},
        {"a hand under a finger", a_hand_under_a_finger},
        {"owed ends", owed_ends},
        {"other sizes of pads", other_sizes_of_pads},
        {"sliding off", sliding_off},
        {"documents say more", documents_say_more},
        {"tiny surfaces and cards", tiny_surfaces_and_cards},
        {"a hand that is shuffled", a_hand_that_is_shuffled},
        {"what back answers", what_back_answers},
        {"notes shorter than the grid", notes_shorter_than_the_grid},
        {"choices of many", choices_of_many},
        {"what shows of a hand", what_shows_of_a_hand},
        {"a hand whose app answers", a_hand_whose_app_answers},
        {"sections of a document", sections_of_a_document},
        {"rows of steps apart", rows_of_steps_apart},
        {"tools say what they are", tools_say_what_they_are},
        {"no line through a hole", no_line_through_a_hole},
        {"what hardly changes looks so", what_hardly_changes_looks_so},
        {"several lines", several_lines},
        {"readings", readings},
        {"words that go by", words_that_go_by},
        {"what is in something disabled", what_is_in_something_disabled},
        {"nobody knows these", nobody_knows_these},
        {"a note that gets longer", a_note_that_gets_longer},
        {"eleventh everywhere", eleventh_everywhere},
        {"small and round", small_and_round},
        {"words and none", words_and_none},
        {"readings say what they tell", readings_say_what_they_tell},
        {"a finger ahead of everything", a_finger_ahead_of_everything},
        {"a finger in a song", a_finger_in_a_song},
        {"an amount in the hand", an_amount_in_the_hand},
        {"what waits goes along", what_waits_goes_along},
        {"dim parts under a finger", dim_parts_under_a_finger},
        {"dim parts look so", dim_parts_look_so},
        {"nothing shows without a dial", nothing_shows_without_a_dial},
        {"marks at an edge", marks_at_an_edge},
        {"a mouse needs no mark", a_mouse_needs_no_mark},
        {"a part of a page", a_part_of_a_page},
        {"cards that nobody was told", cards_that_nobody_was_told},
        {"thirteenth, small and tiny", thirteenth_small_and_tiny},
        {"what is behind gets it", what_is_behind_gets_it},
        {"marks that somebody else gives", marks_that_somebody_else_gives},
        {"with two colours", with_two_colours},
        {"a view and its finger", a_view_and_its_finger},
        {"a name in a ring", a_name_in_a_ring},
        {"fourteenth, small and tiny", fourteenth_small_and_tiny},
        {"parts as they are named", parts_as_they_are_named},
        {"wheels for seconds", wheels_for_seconds},
        {"done and gone", done_and_gone},
        {"fifteenth, small and tiny", fifteenth_small_and_tiny},
        {"whole on a round screen", whole_on_a_round_screen},
        {"sixteenth, small and tiny", sixteenth_small_and_tiny},
        {"large enough for a finger", large_enough_for_a_finger},
        {"beside a small switch", beside_a_small_switch},
        {"it fits as it is drawn", it_fits_as_it_is_drawn},
        {"names of fields", names_of_fields},
        {"an arrow that was lost", an_arrow_that_was_lost},
        {"none, and what nobody knows", none_and_what_nobody_knows},
        {"numbers that can be none", numbers_that_can_be_none},
        {"what is kept elsewhere", what_is_kept_elsewhere},
        {"times of a day", times_of_a_day},
        {"the line above the keys", the_line_above_the_keys},
        {"it fits without a stage", it_fits_without_a_stage},
        {"seventeenth, small and tiny", seventeenth_small_and_tiny},
        {"pickers that can have none", pickers_that_can_have_none},
        {"a day by a finger", a_day_by_a_finger},
        {"years of its own", years_of_its_own},
        {"steps of a length of time", steps_of_a_length_of_time},
        {"where the dial stays", where_the_dial_stays},
        {"done with bytes on the keyboard", done_with_bytes_on_the_keyboard},
        {"eighteenth, small and tiny", eighteenth_small_and_tiny},
        {"a gradient that nothing has", a_gradient_that_nothing_has},
        {"opens without motion", opens_without_motion},
        {"in the order of the page", in_the_order_of_the_page},
        {"what nobody asked for", what_nobody_asked_for},
        {"a fader measures once", a_fader_measures_once},
        {"parts of a screen", parts_of_a_screen},
    };
    const char *from = getenv("ARXENAL_FROM");              // The name of the first test to run, while working on the last ones
    const char *only = getenv("ARXENAL_ONLY");              // Or of the one to run
    bool runs = !from;
    for (const auto &[name, test] : tests) {
        runs = runs || std::string(from) == name;
        if (only ? std::string(only) != name : !runs) {
            continue;
        }
        part = name;
        test();
    }
    printf("%d checks, %d failed\n", checks, failures);
    return failures ? 1 : 0;
}
