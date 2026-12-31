#pragma once

// Holes and several lines in a chart, readings, words that go by, and what the tenth round left open: included by test_arx.cpp, after test_tenth.hpp. What a stroke, a hole and a mark are without a screen is in ../../catalogue/cases/series.json and
// motion.json, and what the catalogue has as a case isn't here again

// --- Charts -------------------------------------------------------------------------------------------------------

// How many pixels of each column of a component aren't as it is behind it
static std::vector<int> drawn_in(const Component &one, int top, int bottom, uint32_t ground)
{
    std::vector<int> all;
    for (int x = 0; x < one.size().w; x++) {
        int count = 0;
        for (int y = top; y < bottom; y++) {
            count += pixel(one, x, y) == ground ? 0 : 1;
        }
        all.push_back(count);
    }
    return all;
}

// How many rows of it have something in them, from the first to the last
static int high_in(const Component &one, int left, int right, int top, int bottom, uint32_t ground)
{
    int first = -1, last = -2;
    for (int y = top; y < bottom; y++) {
        for (int x = left; x < right; x++) {
            if (pixel(one, x, y) != ground) {
                first = first < 0 ? y : first, last = y;
            }
        }
    }
    return last - first + 1;
}

static void no_line_through_a_hole()
{
    // Eleven points on a small line, and a mark that is out of the way
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto line = sparkline(in, {.values = {5, 5, 5, NAN, 5, NAN, NAN, 5, 5, 5, 5}, .marked = 0, .width = 320, .height = 60});
    sim::run(50);
    const uint32_t ground = pixel(*line, 319, 0);
    const std::vector<int> columns = drawn_in(*line, 0, 60, ground);
    const auto at = [&](float point) { return columns[static_cast<size_t>(8 + lroundf(304 * point / 10))]; };
    CHECK(at(1) && at(1.5f) && at(2) && !at(2.5f) && !at(3) && !at(3.6f) && at(4) && !at(4.4f) && !at(5) && !at(6) && !at(6.5f) && at(7) && at(8.5f) && at(10));
    // One alone is a dot, wherever it is, and all others are nothing
    for (const std::vector<float> &values : std::vector<std::vector<float>>{{NAN, 3, NAN}, {3}, {NAN, NAN, 3}}) {
        line->set(values), line->mark(0), sim::run(50);
        int some = 0;
        for (const int count : drawn_in(*line, 0, 60, ground)) {
            some += count ? 1 : 0;
        }
        CHECK(some > 2 && some < 20);
    }
    for (const std::vector<float> &values : std::vector<std::vector<float>>{{}, {NAN}, {NAN, NAN, NAN}}) {
        line->set(values), sim::run(50);
        for (const int count : drawn_in(*line, 0, 60, ground)) {
            CHECK(count == 0);
        }
        CHECK(line->reads() == (values.empty() ? "Nothing yet" : "not known"));
    }
    line->set({1, 2}), line->push(NAN);
    CHECK(line->reads() == "1 point, 2, 1 not known");
    // The scale of a chart is that of what is known, and a hole that somebody goes to is no value
    int told = -1;
    const auto chart = line_chart(in, {.label = "Heat", .points = {{"A", NAN}, {"B", 21}, {"C", NAN}}, .on_change = [&](int i) { told = i; }});
    screen.stage->focus(chart.get(), 0, true), screen.stage->turn(-1), sim::run(50);
    CHECK(told == 1 && screen.find("heat").items[1].label == "B: 21" && screen.find("heat").items[2].label == "C: not known");
    CHECK(to_json(screen.registry(), {.app = "x"}).find("nan") == std::string::npos);
}

static void what_hardly_changes_looks_so()
{
    // A room from 21.0 to 21.1, and one from 15 to 25, with the same step
    const std::vector<float> still = {21, 21.1f, 21, 21, 21.1f, 21.1f, 21}, wild = {15, 17, 25, 20, 16, 24, 20};
    const auto high = [](const std::vector<float> &values, Maybe step) {
        Screen screen;
        const auto line = sparkline(screen.column(), {.values = values, .least_step = step, .width = 320, .height = 100});
        sim::run(50);
        return high_in(*line, 0, 300, 0, 100, pixel(*line, 319, 0));
    };
    CHECK(high(still, 0.1f) < 20 && high(wild, 0.1f) > 80 && high(still, {}) > 80 && high(wild, {}) == high(wild, 0.1f));
    const auto chart_high = [](const std::vector<float> &values, Maybe step, bool several) {
        Screen screen;
        std::vector<Point> points;
        for (const float value : values) {
            points.push_back({"", value});
        }
        LineChartOptions options = {.points = several ? std::vector<Point>() : points, .point = 0, .step = 0.1f, .least_step = step};
        if (several) {
            options.series = {{.values = values}};
        }
        const auto chart = line_chart(screen.column(), std::move(options));
        sim::run(50);
        // Between two of the lines of its grid nothing but the line itself has its colour
        const uint32_t color = readable(screen.stage->theme().colors().primary.color, screen.stage->theme().colors().background.color, 3);
        int first = 1000, last = 0;
        for (int y = 42; y < 190; y++) {
            for (int x = 110; x < 330; x++) {
                if (alike(pixel(*chart, x, y), color)) {
                    first = LV_MIN(first, y), last = LV_MAX(last, y);
                }
            }
        }
        return last - first;
    };
    for (const bool several : {false, true}) {
        CHECK(chart_high(still, 0.1f, several) < 25 && chart_high(wild, 0.1f, several) > 80 && chart_high(still, {}, several) > 60);
    }
}

static void several_lines()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const std::vector<Point> days = {{"Mon"}, {"Tue"}, {"Wed"}};
    const auto one = line_chart(in, {.label = "Heat", .points = days, .series = {{.label = "In", .values = {20, 21, 22}}, {.label = "Out", .values = {3, NAN}}, {.values = {5, 6, 7}}, {.label = "Last", .values = {8, 8, 8}}}, .point = 0});
    const auto alone = line_chart(in, {.label = "Alone", .points = {{"Mon", 20}, {"Tue", 21}, {"Wed", 22}}});
    CHECK(one->size().h > alone->size().h && one->points().size() == 3 && one->point() == 0);
    CHECK(screen.find("heat").items[1].label == "Tue: In 21, Out not known, line 3 6, Last 8");
    one->set_series({{.label = "In", .values = {1, 2, 3, 4}}});
    CHECK(one->points().size() == 4 && one->points()[3].id == "item-4" && one->reads() == "Heat: In: 4 points, from 1 to 4, last 4");
    one->set_series({}, {{"Mon", 7}});
    CHECK(one->reads() == "Heat: 1 point, 7" && one->size().h == alone->size().h);
    // In one colour the lines still differ: one is whole, and each of the others has gaps of its own
    std::vector<int> lit;
    for (int i = 0; i < 4; i++) {
        Screen other;
        std::vector<ChartSeries> all(4);
        all[static_cast<size_t>(i)] = {.label = "x", .values = {5, 5, 5}, .tone = Tone::Primary};
        const auto chart = line_chart(other.column(), {.series = all, .point = 0, .min = 0, .max = 10, .width = 330});
        sim::run(50);
        const uint32_t color = readable(other.stage->theme().colors().primary.color, other.stage->theme().colors().background.color, 3);
        int most = 0;
        for (int y = 42; y < 190; y++) {
            int count = 0;
            for (int x = 120; x < 300; x++) {
                count += alike(pixel(*chart, x, y), color) ? 1 : 0;
            }
            most = LV_MAX(most, count);
        }
        lit.push_back(most);
    }
    CHECK(lit[0] == 180 && lit[1] > 80 && lit[1] < 150 && lit[2] > 10 && lit[2] < 80 && lit[3] > 80 && lit[3] < 150 && lit[1] != lit[3]);
    for (const bool own : {false, true}) {
        Screen other;
        const auto chart = line_chart(other.column(), {.series = {{.label = "a", .values = {0, 1}}, {.label = "b", .values = {90, 100}}}, .own_scales = own});
        CHECK(chart->reads() == "a: 2 points, from 0 to 1, last 1. b: 2 points, from 90 to 100, last 100");
        sim::run(50);
    }
}

// --- Readings -----------------------------------------------------------------------------------------------------

static void readings()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto room = reading(in, {.label = "Room", .value = 21.46f, .step = 0.5f, .unit = "\xC2\xB0" "C", .past = {19, NAN, 21.5f}});
    const auto door = reading(in, {.label = "Door", .text = "Open"}), bare = reading(in, {});
    const auto says = [&] { return to_json(screen.registry(), {.app = "x"}); };
    CHECK(says().find("{\"id\":\"room\",\"kind\":\"reading\",\"context\":\"main\",\"label\":\"Room\",\"state\":{\"value\":21.5,\"unit\":\"\xC2\xB0" "C\"}}") != std::string::npos);
    CHECK(says().find("\"label\":\"Door\",\"state\":{\"value\":\"Open\"}") != std::string::npos && says().find("\"id\":\"reading\",\"kind\":\"reading\",\"context\":\"main\",\"label\":\"Value\",\"state\":{\"value\":null}") != std::string::npos);
    CHECK(says().find("past") == std::string::npos && says().find("19") == std::string::npos);
    CHECK(room->reads() == "Room: 21.5\xC2\xB0" "C, lately from 19.0 to 21.5\xC2\xB0" "C" && door->reads() == "Door: Open" && bare->reads() == "not known" && bare->text() == "--");
    screen.stage->turn(1);
    CHECK(room->stops() == 0 && screen.stage->focused() == nullptr);
    const uint32_t before = screen.registry().seq();
    room->set(21.46f), room->set_past({19, 20});
    CHECK(screen.registry().seq() == before);                   // Others hear nothing of its past
    room->set(NAN);
    CHECK(!room->known() && room->reads() == "Room: not known, lately from 19.0 to 20.0\xC2\xB0" "C" && says().find("\"label\":\"Room\",\"state\":{\"value\":null") != std::string::npos);
    door->set(3);
    CHECK(door->text() == "3" && door->reads() == "Door: 3");
    // What has no room beside the words is below them
    const int high = door->size().h;
    door->set_past({1, 2, 3});
    CHECK(door->size().h == high);
    door->set_label("The door of the boathouse by the pier");
    CHECK(door->size().h == 2 * high);
    // The newest that fit: a line of 300 points looks as one of its last ones
    std::vector<float> many;
    for (int i = 0; i < 300; i++) {
        many.push_back(i < 200 ? 1000 : static_cast<float>(i % 9));
    }
    room->set_past(many), sim::run(50);
    const std::vector<uint16_t> all = sim::pixels;
    room->set_past(std::vector<float>(many.end() - 110 / 3, many.end())), sim::run(50);
    CHECK(sim::pixels == all);
}

// --- Words that go by ---------------------------------------------------------------------------------------------

static void words_that_go_by()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int64_t now = 0;
    const auto clock = [&] { return now; };
    const std::string far = "A sentence that is much too long for a place of three hundred pixels";
    const auto one = marquee(in, {.text = far, .clock = clock, .width = 300}), fits = marquee(in, {.text = "Short", .clock = clock, .width = 300});
    sim::run(100);
    CHECK(one->is_moving() && !fits->is_moving() && one->gone() == 0);
    const std::vector<uint16_t> first = sim::pixels;
    sim::run(5000);                                 // Only the clock that it was given counts
    CHECK(one->gone() == 0 && sim::pixels == first);
    now = 2000, sim::run(100);
    CHECK(one->gone() == 0);                        // It rests
    now = 3000, sim::run(100);
    CHECK(one->gone() == 60 && fits->gone() == 0 && sim::pixels != first);
    // Nothing is drawn beside its place, on either side
    lv_area_t area;
    lv_obj_get_coords(one->obj(), &area);
    const uint32_t ground = sim::rgb(sim::pixels[static_cast<size_t>(area.y1 * 466 + area.x1 - 9)]);
    for (int y = area.y1; y <= area.y2; y++) {
        for (const int x : {area.x1 - 1, area.x1 - 9, area.x2 + 1, area.x2 + 9}) {
            CHECK(sim::rgb(sim::pixels[static_cast<size_t>(y * 466 + x)]) == ground);
        }
    }
    const int words = text_width(fonts->text, far), way = words + 60;
    now = 2000 + way * 1000 / 60 + 1, sim::run(100);
    CHECK(one->gone() == 0 && sim::pixels == first);            // It is where it began, and rests
    now += 3000, sim::run(100);
    CHECK(one->gone() > 0 && one->reads() == far && screen.registry().list().empty());
    // Told to stand still, with less motion, and where it fits by now
    one->set_moves(false), sim::run(100);
    CHECK(!one->is_moving() && one->gone() == 0 && one->reads() == far && sim::pixels != first);        // Cut, with dots
    one->set_moves(true), now += 4000, sim::run(100), now += 4000, sim::run(100);
    CHECK(one->gone() > 0);
    Theme still = screen.stage->theme();
    still.metrics.animate = false;
    screen.stage->set_theme(still), sim::run(300);
    CHECK(!one->is_moving() && one->gone() == 0);
    still.metrics.animate = true, screen.stage->set_theme(still), screen.stage->set_skin(ink()), sim::run(300);
    CHECK(!one->is_moving());                       // This skin has no motion
    screen.stage->set_skin(graphite()), sim::run(300), now += 5000, sim::run(100);
    CHECK(one->gone() > 0);
    one->set_text("Short"), sim::run(100);
    CHECK(!one->is_moving() && one->gone() == 0);
}

// --- What can't be used -------------------------------------------------------------------------------------------

static void what_is_in_something_disabled()
{
    Screen screen;
    int told = 0;
    const auto outer = card(screen.column(), {.title = "Outer", .disabled = true, .why_disabled = "Locked"});
    const auto inner = card(outer->content(), {.title = "Inner"});          // Made while that is so
    const auto one = slider(inner->content(), {.label = "Heat", .on_change = [&](float) { told++; }}), own = slider(inner->content(), {.label = "Own", .disabled = true, .why_disabled = "Broken"});
    const auto strip = mixer_strip(inner->content(), {.label = "Drums", .on_mute = [](bool) {}});
    CHECK(!inner->enabled() && !one->enabled() && one->why_disabled() == "Locked" && own->why_disabled() == "Broken" && !screen.find("drums-level").enabled && screen.find("drums-mute").why_disabled == "Locked");
    screen.stage->turn(1);
    CHECK(!screen.stage->focused() && screen.registry().operate("heat", {.op = Op::Set, .value = 3}) == Result::NoEffect);
    outer->set_enabled(true);
    CHECK(inner->enabled() && one->enabled() && one->why_disabled().empty() && !own->enabled() && own->why_disabled() == "Broken" && screen.find("drums-level").enabled && screen.find("drums-mute").enabled);
    own->set_enabled(true), inner->set_enabled(false), outer->set_enabled(false, "Again"), outer->set_enabled(true);
    CHECK(!one->enabled() && one->why_disabled().empty() && !own->enabled());       // The inner one is still
    inner->set_enabled(true);
    CHECK(one->enabled() && own->enabled() && strip->enabled());
    // What a hand has in there lets go at once, and the spring that goes back then may take all of it away
    const auto spring = fader(inner->content(), {.label = "Bend", .value = 0, .min = -1, .max = 1, .step = 0.1f, .sprung = true, .on_change = [&](float value) { told++; value == 0 ? outer->remove() : void(); }});
    screen.stage->focus(spring.get(), 0, true), screen.stage->turn(3);
    CHECK(told == 1 && screen.stage->held());
    outer->set_enabled(false);
    CHECK(told == 2 && !outer && !inner && !one && !spring && !screen.stage->held());
    sim::run(200);
}

static void nobody_knows_these()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int told = 0;
    const auto heat = slider(in, {.label = "Heat", .value = {}, .min = 5, .on_change = [&](float) { told++; }}), bare = slider(in, {.id = "bare", .value = {}});
    const auto cups = number(in, {.label = "Cups", .value = {}, .on_change = [&](float) { told++; }});
    const auto way = stepper(in, {.label = "Way", .value = {}, .on_change = [&](float, const std::string &) { told++; }});
    const auto pump = toggle(in, {.label = "Pump", .on = {}, .on_change = [&](bool) { told++; }});
    sim::run(100);
    const std::vector<uint16_t> unknown = sim::pixels;
    CHECK(heat->reads() == "Heat: not known" && cups->text() == "--" && way->reads() == "Way: not known" && pump->reads() == "Pump: not known" && !pump->on() && bare->reads() == "not known");
    const std::string all = to_json(screen.registry(), {.app = "x"});
    CHECK(all.find("\"id\":\"pump\",\"kind\":\"toggle\",\"context\":\"main\",\"label\":\"Pump\",\"state\":{}") != std::string::npos && all.find("\"id\":\"way\",\"kind\":\"range\",\"context\":\"main\",\"label\":\"Way\",\"state\":{\"value\":null,") != std::string::npos);
    // A plus, a minus and a press say nothing that could be done
    lv_area_t area;
    for (const Ref<Component> &one : {Ref<Component>(cups), Ref<Component>(way)}) {
        lv_obj_get_coords(one->obj(), &area);
        for (const int x : {area.x2 - 20, area.x1 + 20}) {
            sim::tap(x, area.y2 - 20);
        }
    }
    lv_obj_get_coords(pump->obj(), &area), sim::tap((area.x1 + area.x2) / 2, (area.y1 + area.y2) / 2);
    pump->flip(), cups->nudge(3);
    CHECK(told == 0 && !cups->known() && !way->known() && !pump->known());
    screen.stage->let_go();
    // A finger on a slide says where to
    lv_obj_get_coords(heat->obj(), &area), sim::tap((area.x1 + area.x2) / 2, area.y2 - 15);
    CHECK(told == 1 && heat->known() && heat->value() > 40 && heat->value() < 65);
    screen.stage->let_go(), heat->set_unknown(), sim::run(500);
    pump->set_on(false), sim::run(300);
    CHECK(pump->known() && pump->reads().empty() && sim::pixels != unknown);        // Off is something else than not known
    pump->flip();
    CHECK(told == 2 && pump->on());
    way->set_must_reach(true), way->set_value(0);
    CHECK(way->known() && to_json(screen.registry(), {.app = "x"}).find("\"max\":100,\"step\":1,\"takes_hold\":\"pickup\"}") != std::string::npos);
}

static void a_note_that_gets_longer()
{
    // By others, for several at once, and by the dial: it gets as long as there is room, and begins where it did
    Screen screen;
    const auto one = piano_roll(screen.column(), {.label = "Lead", .notes = {{"a", 60, 3.75f, 0.25f}, {"b", 62, 3, 0.5f}}, .length = 4, .tools = true});
    one->set_snap(1);
    const auto change = [&](const char *what) { return screen.registry().operate("lead-change", {.option = what}); };
    const auto is = [&](size_t i, float at, float length) { return one->notes()[i].at == at && one->notes()[i].length == length; };
    CHECK(one->notes()[0].id == "b" && change("a: length +1") == Result::Done && is(1, 3.75f, 0.25f));
    CHECK(change("a b: length +1") == Result::Done && is(0, 3, 1) && is(1, 3.75f, 0.25f));
    CHECK(change("a: length 2") == Result::Done && is(1, 3.75f, 0.25f));
    CHECK(change("b: at 1, length 2") == Result::Done && is(0, 0, 2));
    screen.stage->focus(one.get(), 1, true), screen.stage->press(), screen.stage->press(), screen.stage->turn(3), screen.stage->let_go();
    CHECK(is(1, 3.75f, 0.25f));
}

// --- Everywhere ---------------------------------------------------------------------------------------------------

static void eleventh_everywhere()
{
    everywhere([](lv_obj_t *in) {
        std::vector<float> many;
        for (int i = 0; i < 400; i++) {
            many.push_back(i % 7 ? sinf(static_cast<float>(i) / 20) * 40 : NAN);
        }
        reading(in, {.label = "Room", .value = 21.5f, .step = 0.5f, .unit = "C", .past = many}), reading(in, {.label = "A name that is much too long for its place, and then some", .text = "A text that is as long"}), reading(in, {});
        marquee(in, {.text = "Words that are too long for their place, on every screen that there is", .title = true}), marquee(in, {}), marquee(in, {.text = "x", .width = NATURAL});
        line_chart(in, {.label = "Heat", .series = {{.label = "In", .values = many}, {.values = {1}}, {.label = "A name that is much too long for a legend", .values = {NAN, 3, NAN, 4, 4}}, {}, {.values = many, .tone = Tone::Danger}}, .own_scales = true});
        line_chart(in, {.points = {{"One", NAN}}}), line_chart(in, {.series = {{}, {}}}), bar_chart(in, {.points = {{"One", NAN}, {"Two", 2}}});
        slider(in, {.label = "Heat", .value = {}}), slider(in, {.id = "bare", .value = {}}), number(in, {.value = {}}), stepper(in, {.label = "Way", .value = {}}), toggle(in, {.on = {}});
    });
}

// Each of the new ones is whole on a round screen of 240 pixels as well
static void small_and_round()
{
    sim::start(240, 240, nullptr);
    const Fonts small(sim::font(10), sim::font(13), sim::font(18), sim::font(33));
    for (const Specimen &one : specimens()) {
        if (std::string(" reading marquee chart_with_holes several_lines not_known ").find(" " + std::string(one.name) + " ") == std::string::npos) {
            continue;
        }
        for (int i = 0; i < Skins::COUNT; i++) {
            lv_obj_t *old = lv_screen_active(), *root = lv_obj_create(nullptr);
            lv_screen_load(root), lv_obj_delete(old);
            const Ref<Stage> stage = Stage::create(root, {Skins::at(i), Metrics::of(240, 240, true), small, {}});
            lv_obj_t *column = in_a_column(root);
            lv_obj_set_width(column, stage->theme().metrics.column()), lv_obj_center(column);
            one.fill(column, *stage);
            sim::run(300);
            for (uint32_t n = 0; n < lv_obj_get_child_count(column); n++) {         // A page scrolls, so each of them can be in the middle
                const Extent size = Component::of(lv_obj_get_child(column, static_cast<int32_t>(n)))->size();
                const bool fits = size.w * size.w + size.h * size.h <= 250 * 250;
                if (!fits) {
                    printf("%s in %s: %d x %d\n", one.name, Skins::id(i), size.w, size.h);
                }
                CHECK(fits);
            }
        }
    }
    sim::start(466, 466, nullptr);
}

// Without motion a switch is where it goes at once. What is below an accordion then came by whether it was open before
static void opens_without_motion()
{
    Screen screen;
    Theme still = screen.stage->theme();
    still.metrics.animate = false;
    screen.stage->set_theme(still);
    const auto more = accordion(screen.column(), {.label = "More"});
    button(more->content(), {.label = "Inside"});
    sim::run(50);
    CHECK(screen.registry().list().size() == 1);
    more->set_on(true), sim::run(50);
    CHECK(screen.registry().list().size() == 2);
    more->set_on(false), sim::run(50);
    CHECK(screen.registry().list().size() == 1);
}

// Components that are made between others are told in the order of the page, once who made them says so
static void in_the_order_of_the_page()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto first = button(in, {.label = "First"}), last = button(in, {.label = "Last"}), late = button(in, {.label = "Late"});
    lv_obj_move_to_index(late->obj(), 1);
    CHECK(screen.registry().list()[1].id == "last");
    screen.stage->in_order({first.get(), late.get(), last.get()});
    const std::vector<Affordance> all = screen.registry().list();
    CHECK(all.size() == 3 && all[0].id == "first" && all[1].id == "late" && all[2].id == "last");
}

// What nobody asked for gets the first press only to show where the dial is, and what an app opens gets it as always
static void what_nobody_asked_for()
{
    for (const bool nobody : {false, true}) {
        Screen screen;
        button(screen.column(), {.label = "Under"});
        int pressed = 0;
        screen.stage->nobody_asked(nobody);
        dialog(*screen.stage, {.title = "Pay?", .buttons = {{.label = "Yes", .on_press = [&] { pressed++; }}}});
        screen.stage->nobody_asked(false);
        screen.stage->press();
        CHECK(pressed == (nobody ? 0 : 1));
        screen.stage->press();
        CHECK(pressed == 1);
    }
}

// Where the way of a fader is goes by the longest of its words. To write one costs a chip without doubles 50 us, so it isn't asked for again by each part of the screen: the first frame of one with a ruler took 0.9 s on an ESP32-P4
static void a_fader_measures_once()
{
    int asked = 0;
    const auto says = [&](float value) { return asked++, value > 7.9f ? std::string("As far as it goes") : number_text(value, 1, "dB"); };
    const ValueScale curve = {{0, -60}, {0.2, -30}, {0.55, -10}, {0.8, 0}, {1, 12}};
    // The same one, made as it is now
    const auto fresh = [&](float value, float max, std::vector<Mark> marks, const Skin &skin, bool ruler) {
        Screen other(skin);
        ValueScale scale = curve;
        scale.points.back().value = static_cast<double>(max);
        fader(other.column(), {.label = "Volume", .value = value, .min = -60, .max = max, .unit = "dB", .ruler = ruler, .marks = std::move(marks), .scale = std::move(scale), .says = says});
        sim::run(1000);
        return sim::pixels;
    };
    lv_display_set_buffers(sim::display, sim::buffer.data(), nullptr, 466 * 2 * 50, LV_DISPLAY_RENDER_MODE_PARTIAL);        // In parts, as on a device
    {
        const std::vector<uint16_t> plain = fresh(3, 12, {{0, "0 dB"}}, graphite(), true), longer = fresh(8, 12, {{0, "0 dB"}}, graphite(), true), marked = fresh(8, 12, {{0, "0 dB"}, {-30, "Much quieter"}}, graphite(), true);
        const std::vector<uint16_t> other = fresh(8, 12, {{0, "0 dB"}, {-30, "Much quieter"}}, Skins::at(1), true);
        Screen screen;
        const auto one = fader(screen.column(), {.label = "Volume", .value = 3, .min = -60, .max = 12, .unit = "dB", .ruler = true, .marks = {{0, "0 dB"}}, .scale = curve, .says = says});
        sim::run(1000);
        CHECK(sim::pixels == plain);
        asked = 0;
        lv_obj_invalidate(screen.root), sim::run(50);
        CHECK(asked > 0 && asked < 30);             // Only the value itself for each of ten parts. It was 2000
        // And what it is measured for again is as if it had always been so
        one->set_value(8), sim::run(1000);
        CHECK(sim::pixels == longer);
        one->set_value(3), sim::run(1000);
        CHECK(sim::pixels == plain);
        one->set_value(8), one->set_marks({{0, "0 dB"}, {-30, "Much quieter"}}), sim::run(1000);
        CHECK(sim::pixels == marked);
        screen.stage->set_skin(Skins::at(1)), sim::run(1000);
        CHECK(sim::pixels == other);
    }
    sim::start(466, 466, nullptr);
}

// What lies outside of the part of the screen that is drawn now is left out, and nothing else is: in parts of a few lines it looks as it does in one
constexpr int OFF = 3;                       // LVGL smooths a pixel or two of a line in another way there, also if nothing is left out
static void parts_of_a_screen()
{
    static unsigned seed;
    static int left_out, there;
    Screen screen;
    lv_obj_add_event_cb(screen.root, [](lv_event_t *e) {
        Painter p(lv_event_get_layer(e), Stage::of(lv_event_get_current_target_obj(e))->theme(), {0, 0, 465, 465});
        std::minstd_rand any(seed);
        const auto up_to = [&](int most) { return static_cast<int>(any() % static_cast<unsigned>(most)); };
        for (int i = 0; i < 12; i++) {
            const uint32_t color = any() & 0xFFFFFF;
            const int x = up_to(466), y = up_to(466), wide = 1 + up_to(30), radius = 3 + up_to(230), from = up_to(360);
            p.arc(x, y, radius, LV_MIN(wide, radius), static_cast<float>(from), static_cast<float>(from + 1 + up_to(up_to(2) ? 20 : 350)) + 0.7f, color, up_to(2));
            p.line(up_to(466), up_to(466), up_to(466), up_to(466), wide, color, up_to(2));
            p.triangle(x, y, x + up_to(90) - 45, y + up_to(90) - 45, x + up_to(90) - 45, y + up_to(90) - 45, color);
            p.rect({up_to(466), up_to(466), wide, up_to(90)}, up_to(12), color), p.disc(up_to(466), up_to(466), wide, color), p.frame({up_to(466), up_to(466), 40, wide + 9}, up_to(9), color, 3);
            p.blend({up_to(466), up_to(466), wide, 40}, color, ~color & 0xFFFFFF, up_to(2));
            p.shows({x, y, wide, wide}) ? there++ : left_out++;
        }
    }, LV_EVENT_DRAW_POST, nullptr);
    const auto drawn = [&](int lines) {
        lv_display_set_buffers(sim::display, sim::buffer.data(), nullptr, static_cast<uint32_t>(466 * 2 * lines), LV_DISPLAY_RENDER_MODE_PARTIAL);
        lv_obj_invalidate(screen.root), sim::run(50);
        return sim::pixels;
    };
    for (seed = 1; seed <= 60; seed++) {
        const std::vector<uint16_t> whole = drawn(466), parts = drawn(9);
        int off = 0;
        for (size_t i = 0; i < whole.size(); i++) {
            const uint32_t a = sim::rgb(whole[i]), b = sim::rgb(parts[i]);
            const int apart = LV_ABS(static_cast<int>(a >> 16) - static_cast<int>(b >> 16)) + LV_ABS(static_cast<int>(a >> 8 & 255) - static_cast<int>(b >> 8 & 255)) + LV_ABS(static_cast<int>(a & 255) - static_cast<int>(b & 255));
            off += apart ? 1 : 0;
        }
        if (off > OFF) {
            printf("seed %u: %d pixels\n", seed, off);
        }
        CHECK(off <= OFF);
    }
    CHECK(left_out > 10 * there && there > 0);
    sim::start(466, 466, nullptr);
}
