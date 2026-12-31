#pragma once

// What sensors say: included by test_arx.cpp, after test_fourth.hpp

static void what_isnt_known()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    // Never 0, and never nothing
    CHECK(level(in, {.label = "A"})->reads() == "A: not known" && level(in, {.x = 1, .two_axes = true})->reads() == "not known" && attitude(in, {.pitch = 3})->reads() == "not known" && compass(in, {.target = 3})->reads() == "not known");
    CHECK(axes(in, {.x = NAN})->reads() == "not known" && axes(in, {.x = 1})->reads() == "x 1.0 m/s\xC2\xB2, y not known, z not known" && thermometer(in, {.value = NAN})->reads() == "not known" && hygrometer(in, {.temperature = 20})->reads() == "not known");
    CHECK(barometer(in, {.samples = {{0, 1000}, {10800, 1010}}})->reads() == "not known" && altimeter(in, {})->reads() == "not known" && altimeter(in, {.pressure = 5})->reads() == "not known" && air_quality(in, {})->reads() == "CO2: not known" && light_level(in, {.kind = LightKind::Uv})->reads() == "UV index: not known");
    CHECK(wind(in, {.label = "Pier"})->reads() == "Pier: not known" && battery(in, {})->reads() == "not known" && power_meter(in, {})->reads() == "not known" && position(in, {.latitude = 5})->reads() == "not known" && distance(in, {})->reads() == "not known");
    CHECK(presence(in, {.since = "9:00"})->reads() == "not known" && tank(in, {.capacity = 5})->reads() == "not known" && scale(in, {.tare = 5})->reads() == "not known" && pulse(in, {})->reads() == "not known" && signal(in, {.known = false})->reads() == "Signal: not known");
    // And 0 is 0
    CHECK(thermometer(in, {.value = 0})->reads() == "0.0\xC2\xB0" "C" && compass(in, {.heading = 0})->reads() == "heading 0 degrees, north" && tank(in, {.level = 0})->reads() == "0%" && scale(in, {.weight = 0})->reads() == "0 g, stable" && distance(in, {.value = 0})->reads() == "0.00 m");
    // It comes, goes, and comes again
    const auto one = thermometer(in, {.label = "Attic", .value = 20});
    one->set({});
    CHECK(one->reads() == "Attic: not known");
    one->set(21.25f, 30);
    one->set_age(61);
    CHECK(one->reads() == "Attic: 21.3\xC2\xB0" "C, feels like 30.0\xC2\xB0" "C, 1 minute ago" && *one->age() == 61);
    one->set_age({});
    one->set(-0.04f);
    CHECK(one->reads() == "Attic: 0.0\xC2\xB0" "C");        // Not -0.0
}

static void what_sensors_say()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto table = level(in, {.label = "Table", .x = 0.3f, .y = -0.4f, .two_axes = true});
    CHECK(table->is_level() && table->reads() == "Table: level");
    table->set(0.3f, -0.5f);
    CHECK(!table->is_level() && table->reads() == "Table: 0.3\xC2\xB0 higher at the right, 0.5\xC2\xB0 higher at the bottom");
    const auto course = compass(in, {.heading = 350, .target = 10});
    CHECK(course->reads() == "heading 350 degrees, north, target 10 degrees, 20\xC2\xB0 to the right");
    course->set(10.4f);
    CHECK(course->reads() == "heading 10 degrees, north, target 10 degrees, straight on");
    course->set(-90), course->set_target({});
    CHECK(course->reads() == "heading 270 degrees, west" && *course->heading() == -90);
    CHECK(axes(in, {.x = 3, .y = 4, .z = 12, .unit = "g", .step = 0.1f})->reads() == "x 0.3 g, y 0.4 g, z 1.2 g, in all 1.3 g");
    const auto air = barometer(in, {.value = 1000, .samples = {{0, 1006.1f}, {10800, 1000}}});
    CHECK(air->reads() == "1000 hPa, falling very rapidly, 6.1 hPa in 3 hours");
    air->set_samples({{0, 1006}, {10800, 1000}});
    CHECK(air->reads() == "1000 hPa, falling quickly, 6.0 hPa in 3 hours");
    air->set_samples({{0, 1000.04f}, {10800, 1000}});
    CHECK(air->reads() == "1000 hPa, steady");
    air->set_samples({{1, 1006}, {10800, 1000}});
    CHECK(air->reads() == "1000 hPa" && !air->change());
    // What is written and what it counts as go together
    CHECK(light_level(in, {.kind = LightKind::Uv, .value = 2.5f})->reads() == "UV index: 3, moderate" && light_level(in, {.kind = LightKind::Uv, .value = 2.4f})->reads() == "UV index: 2, low" && air_quality(in, {.value = 999.6f})->reads() == "CO2: 1000 ppm, fair");
    CHECK(air_quality(in, {.kind = AirKind::Particles, .value = 15.4f})->reads() == "PM2.5: 15 \xC2\xB5g/m\xC2\xB3, good" && wind(in, {.speed = 0.1f})->reads() == "0.1 m/s, calm" && wind(in, {.speed = 40, .unit = SpeedUnit::Kmh})->reads() == "144 km/h, hurricane");
    // An app's own words, and none
    CHECK(air_quality(in, {.value = 700, .zones = {{0, 600, "good"}, {600, 5000, "Open a window"}}})->reads() == "CO2: 700 ppm, Open a window" && wind(in, {.speed = 5, .zones = {}})->reads() == "5.0 m/s");
    CHECK(battery(in, {.level = 20, .left = 45})->reads() == "20%, low, 45 seconds left" && battery(in, {.level = 21, .charging = true, .left = 5400})->reads() == "21%, charging, 1 hour, 30 minutes until full" && battery(in, {.level = 130})->reads() == "100%");
    CHECK(position(in, {.fix = Fix::Two, .satellites = 4, .latitude = -33.85678, .longitude = 151.2153, .form = PlaceForm::Seconds})->reads() == "2D fix, 4 satellites, 33\xC2\xB0 51' 24.4\" S, 151\xC2\xB0 12' 55.1\" E");
    CHECK(position(in, {.fix = Fix::Three, .latitude = 95, .speed = 5})->reads() == "3D fix");       // No such place
    const auto wall = distance(in, {.value = 0.8f, .min = 0.05f, .near_at = 0.8f});
    CHECK(wall->is_near() && wall->reads() == "0.80 m, near");
    wall->set(0.01f);
    CHECK(!wall->is_near() && !wall->in_range() && wall->reads() == "out of range");
    const auto bag = scale(in, {.weight = 400, .stable = false, .tare = 100, .capacity = 500, .unit = MassUnit::Kg});
    CHECK(!bag->too_heavy() && bag->reads() == "0.40 kg, settling, tare 0.10 kg");
    bag->set(401);
    CHECK(bag->too_heavy() && bag->reads() == "too heavy, tare 0.10 kg");
    const auto wrist = pulse(in, {.rate = 1, .oxygen = 97.6f});
    CHECK(wrist->reads() == "1 beat per minute, oxygen 98%");
    wrist->set_worn(false), wrist->set_worn(true);
    CHECK(wrist->reads() == "not known");               // What was measured before is gone
    CHECK(signal(in, {.dbm = -80, .shows_dbm = true, .none_at = -120, .best_at = -40})->bars() == 3 && signal(in, {.dbm = -80})->bars() == 1);
}

static void what_a_sensor_can_be_told()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int zeros = 0, calibrated = 0;
    const auto table = level(in, {.label = "Table", .x = 4, .on_zero = [&] { zeros++; }});
    const auto course = compass(in, {.label = "Course", .heading = 4, .size = 120, .on_calibrate = [&] { calibrated++; }});
    sim::run(100);
    CHECK(screen.registry().operate("table-zero", {}) == Result::Done && zeros == 1 && table->id() == "table");
    CHECK(screen.registry().operate("course-calibrate", {}) == Result::Unsupported && screen.find("course-calibrate").confirm == Confirm::Hold && calibrated == 0);
    CHECK(screen.registry().operate("course-calibrate", {.op = Op::Confirm, .key = screen.registry().key()}) == Result::Done && calibrated == 1);
    course->set_enabled(false, "Asleep");
    CHECK(!screen.find("course-calibrate").enabled && screen.find("course-calibrate").why_disabled == "Asleep");
    // Two with one label, and an id that somebody has already
    lv_obj_t *other = Component::of(table->obj()) ? in : nullptr;
    button(other, {.label = "Flour tare"});
    const auto one = scale(other, {.label = "Flour", .on_tare = [&] { zeros += 10; }}), two = scale(other, {.label = "Flour", .on_tare = [&] { zeros += 100; }});
    CHECK(one->id() == "flour-2" && two->id() == "flour-3" && screen.registry().operate("flour-3-tare", {}) == Result::Done && zeros == 101);
    // With another skin what is below moves with it
    for (const Skin &skin : {bubble(), hairline(), ink()}) {
        screen.stage->set_skin(skin);
        sim::run(50);
        lv_area_t whole, below;
        lv_obj_get_coords(table->obj(), &whole), lv_obj_get_coords(lv_obj_get_child(table->obj(), 0), &below);
        CHECK(below.y2 <= whole.y2 && below.y2 >= whole.y2 - 2);
    }
    // It may be gone after that
    Ref<Level> gone;
    gone = level(in, {.label = "Gone", .on_zero = [&] { gone->remove(); }});
    CHECK(screen.registry().operate("gone-zero", {}) == Result::Done && !gone);
}

static void height_by_pressure()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    float told = 0;
    const auto high = altimeter(in, {.label = "Height", .pressure = 954.6f, .reference = 1021, .reference_unit = PressureUnit::Inhg, .on_reference = [&](float value) { told = value; }});
    CHECK(high->reads() == "Height: 564 m, 30.15 inHg at sea level");
    const Affordance range = screen.find("height-reference");
    CHECK(range.kind == Kind::Range && range.unit == "inHg" && fabsf(range.value - 30.15f) < 0.001f);
    CHECK(screen.registry().operate("height-reference", {.op = Op::Set, .value = 29.92f}) == Result::Done && fabsf(told - 1013.21f) < 0.01f && fabsf(high->reference() - told) < 0.001f && high->reads() == "Height: 500 m, 29.92 inHg at sea level");
    high->set_reference(5000);
    CHECK(high->reference() == 1085 && told < 1014);    // The end of what can be set, and the app isn't told what it said
    CHECK(altimeter(in, {.pressure = 900})->stops() == 0 && !air::altitude(100));
}

static void sensors_everywhere()
{
    everywhere([](lv_obj_t *in) {
        level(in, {.label = "Table", .x = 200, .y = -3, .two_axes = true, .on_zero = [] {}});
        level(in, {.label = "Shelf", .x = -2, .age = 3});
        level(in, {.two_axes = true});
        attitude(in, {.label = "Boat", .pitch = -30, .roll = 170});
        attitude(in, {.label = "Upright", .pitch = 90, .roll = 90, .size = 5000});
        attitude(in, {});
        compass(in, {.label = "Course", .heading = 271, .target = 300, .on_calibrate = [] {}});
        compass(in, {.heading = 12, .target = 10, .points = 16, .fixed = true, .size = 20});
        axes(in, {.label = "Shaking", .x = -3000, .y = 0, .z = 9.8f, .on_zero = [] {}});
        thermometer(in, {.label = "Outside of the house at the lake", .value = -400, .feels = 3, .age = 5});
        thermometer(in, {.value = 20, .min = 5, .max = 5});
        hygrometer(in, {.label = "Bathroom", .value = 72, .temperature = 20});
    });
    everywhere([](lv_obj_t *in) {
        barometer(in, {.label = "Pressure", .value = 1018, .samples = {{0, 1000}, {10800, 1018}}});
        barometer(in, {.value = 5, .unit = PressureUnit::Mmhg, .size = 30});
        altimeter(in, {.label = "Height", .pressure = 954, .on_reference = [](float) {}});
        altimeter(in, {.pressure = 954});
        air_quality(in, {.value = 9000, .on_calibrate = [] {}});
        air_quality(in, {.zones = {{50, 10, "", Tone::Danger}, {600, 700, "x", Tone::Success}}});
        light_level(in, {.value = 0});
        light_level(in, {.value = 1e9f});
        wind(in, {.label = "Pier", .speed = 120, .from = 271, .gust = 300, .unit = SpeedUnit::Kmh});
        wind(in, {});
        battery(in, {.label = "Boat", .level = 1, .charging = true, .left = 100000});
        battery(in, {});
    });
    everywhere([](lv_obj_t *in) {
        power_meter(in, {.label = "Sun", .voltage = 13.4f, .current = -4, .power = 123456, .energy = 8e6f, .on_reset = [] {}});
        power_meter(in, {.shows = {PowerPart::Energy}, .block = true});
        position(in, {.label = "Aurora", .fix = Fix::Three, .satellites = 12, .latitude = -89.99999, .longitude = -179.99999, .form = PlaceForm::Seconds, .altitude = 8848, .speed = 300, .course = 359});
        position(in, {});
        distance(in, {.label = "Wall", .value = 2, .near_at = 9});
        distance(in, {.value = -1});
        presence(in, {.label = "Office", .there = true, .since = "yesterday at a quarter past nine"});
        presence(in, {});
        tank(in, {.label = "Water", .level = 100, .capacity = 1e6f, .marks = {{-5, "a very long mark"}, {105, ""}}});
        tank(in, {.level = 0.2f, .height = 12});
        scale(in, {.label = "Flour", .weight = -1234567, .unit = MassUnit::Lb, .on_tare = [] {}});
        pulse(in, {.label = "Pulse", .rate = 250, .oxygen = 100});
        pulse(in, {.worn = false, .with_oxygen = true});
        signal(in, {.dbm = -67, .shows_dbm = true});
    });
}

static void days_and_wheels()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto face = clock(in, {.label = "Home", .time = "7:05", .twelve = true});
    CHECK(face->reads() == "Home: 7:05 AM" && !face->set("25:00") && face->reads() == "Home: not known" && face->set("19:05:09") && face->reads() == "Home: 7:05:09 PM");
    CHECK(clock(in, {.time = "7:05"})->reads() == "07:05");
    lv_obj_clean(in);
    std::vector<std::string> told;
    const auto days = weekdays(in, {.label = "Alarm", .days = {"sunday", "monday", "someday"}, .on_change = [&](const std::vector<std::string> &all) { told = all; }});
    CHECK((days->days() == std::vector<std::string>{"monday", "sunday"}));
    tap(*days, 2);
    CHECK((told == std::vector<std::string>{"monday", "wednesday", "sunday"}) && screen.find("alarm-wednesday").on);
    std::string date;
    int calls = 0;
    const auto one = date_picker(in, {.label = "Day", .value = "2024-02-29", .on_change = [&](const std::string &text) { date = text, calls++; }});
    CHECK(screen.find("day-day").total == 29 && screen.find("day-month").items[1].id == "2" && screen.find("day-month").items[1].label == "February" && screen.find("day-year").total == 200);
    CHECK(screen.registry().operate("day-year", {.op = Op::Move, .delta = 1}) == Result::Done && date == "2025-02-28" && screen.find("day-day").total == 28 && calls == 1);
    CHECK(screen.registry().operate("day-year", {.op = Op::Move, .delta = 3}) == Result::Done && date == "2028-02-29" && calls == 2);
    const std::string key = screen.registry().key();
    CHECK(one->set_value("2026-12-31") && calls == 2 && one->value() == "2026-12-31" && screen.find("day-day").items[30].chosen && screen.registry().key() == key);       // No other key: nobody took a day away
    CHECK(!one->set_value("2026-02-30") && !one->set_value("1800-01-01") && one->value() == "2026-12-31");
    set_words([](const std::string &id, const std::string &) -> std::string { return id == "february" ? "Februar" : ""; });
    CHECK(screen.find("day-month").items[1].id == "2" && screen.find("day-month").items[1].label == "Februar");
    set_words(nullptr);
    one->set_enabled(false, "Closed");
    CHECK(!screen.find("day-day").enabled && screen.find("day-year").why_disabled == "Closed");
    CHECK(date_picker(in, {.value = "2020-01-01", .first = "2021-05-05", .last = "2021-04-04"})->value() == "2021-05-05");
}

static void shares_and_moves()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto disk = usage_bar(in, {.label = "Disk", .shares = {{"Photos", 30}, {"Music", 10}}, .total = 80, .unit = "GB"});
    CHECK(disk->reads() == "Disk: Photos 30 GB, 38%, Music 10 GB, 13%");
    disk->set_shares({{"Photos", NAN}, {"Music", -4}});
    CHECK(disk->reads() == "Disk: Photos 0 GB, 0%, Music 0 GB, 0%" && donut(in, {})->reads() == "Nothing yet" && donut(in, {.shares = {{"All", 3}}})->reads() == "All 3, 100%");
    CHECK(status_dot(in, {.text = "Connected"})->reads() == "Connected");
    lv_obj_clean(in);
    float x = 0, y = 0;
    const auto one = pad(in, {.label = "Camera", .x = 0, .y = 7, .step = 5, .size = 200, .on_change = [&](float a, float b) { x = a, y = b; }});
    one->nudge(1, -1);
    CHECK(x == 5 && y == 5 && screen.stage->focused() == nullptr);
    const lv_point_t at = middle(*one);
    sim::tap(at.x + 40, at.y - 40);
    CHECK(x > 30 && x == y);
    sim::drag(at.x, at.y, -150, 150);
    CHECK(x == -100 && y == -100);
    one->remove();
    std::vector<std::string> order;
    const auto some = reorder_list(in, {.label = "Sources", .items = {{"", "Radio"}, {"", "Phone"}, {"", "Tape"}}, .on_change = [&](const std::vector<std::string> &ids) { order = ids; }});
    lv_obj_update_layout(screen.root);
    lv_area_t area;
    lv_obj_get_coords(some->obj(), &area);
    const Box row = some->stop_box(0);
    sim::drag(area.x2 - 15, area.y1 + row.cy(), 0, 2 * row.h);      // By its handle
    CHECK((order == std::vector<std::string>{"phone", "tape", "radio"}) && screen.find("sources").focused == 2);
    order.clear();
    sim::drag(area.x1 + 40, area.y1 + row.cy(), 0, 2 * row.h);      // Elsewhere it is for the page
    CHECK(order.empty());
    int page = -1;
    const auto pages = pager(in, {.count = 3, .on_change = [&](int to) { page = to; }});
    CHECK(screen.find("pager").value == 1 && screen.registry().operate("pager", {.op = Op::Set, .value = 99}) == Result::Done && page == 2);
    pages->set(0, 1);
    CHECK(pages->stops() == 0 && screen.find("pager").id.empty() && page == 2);
    int went = -1;
    const auto side = drawer(*screen.stage, {.title = "House", .choices = {{"", "Hall"}, {"", "Attic"}}, .on_change = [&](int to) { went = to; }});
    sim::run(500);
    CHECK(screen.registry().contexts().size() == 2 && screen.registry().operate("drawer-list", {.op = Op::Select, .option = "attic"}) == Result::Done && went == 1 && screen.registry().contexts().size() == 1);
    sim::run(50);
    CHECK(!side);
}

static void rest_everywhere()
{
    everywhere([](lv_obj_t *in) {
        clock(in, {.label = "Home", .time = "23:59:59"});
        clock(in, {.time = "12:00", .digits = true, .twelve = true});
        clock(in, {.digits = true});
        weekdays(in, {.label = "Alarm", .days = {"monday"}, .first_weekday = -3});
        date_picker(in, {.label = "Day", .value = "2026-09-30", .order = DateOrder::YearMonthDay});
        donut(in, {.label = "This week", .shares = {{"Sun", 42}, {"Wind", 27}, {"A very long name for something", 1e6f}, {"4", 4}, {"5", 5}, {"6", 6}, {"7", 0}}, .unit = "kWh"});
        donut(in, {});
        usage_bar(in, {.label = "Disk", .shares = {{"Photos", 118}, {"Music", 0.001f}}, .total = 512});
        status_dot(in, {.text = "Something that is much too long to stand on one line of any screen", .hollow = true});
    });
    everywhere([](lv_obj_t *in) {
        pad(in, {.label = "Camera", .x = 1e9f});
        reorder_list(in, {.label = "Sources", .items = {{"", "Radio", &icons::music}, {"", "Phone"}}});
        reorder_list(in, {});
        pager(in, {.page = 5, .count = 2});
        pager(in, {.count = 0});
        bottom_bar(in, {.choices = {{"", "Home", &icons::home}, {"", "Light"}, {"", "", &icons::flame}}});
        bottom_bar(in, {});
    });
    // Over other things, on each kind of screen, from both sides, and with more in it than fits
    for (const auto &[width, height, round] : std::vector<std::tuple<int, int, bool>>{{466, 466, true}, {800, 480, false}, {128, 64, false}}) {
        static const Fonts small(&lv_font_unscii_8, &lv_font_unscii_8, &lv_font_unscii_8, &lv_font_unscii_8);
        sim::start(width, height, nullptr);
        for (const DrawerSide side : {DrawerSide::Left, DrawerSide::Right}) {
            lv_obj_t *old = lv_screen_active(), *root = lv_obj_create(nullptr);
            lv_screen_load(root);
            lv_obj_delete(old);
            const Ref<Stage> stage = Stage::create(root, {paper(), Metrics::of(width, height, round), width < 200 ? small : *fonts, {}});
            std::vector<Choice> many;
            for (int i = 0; i < 20; i++) {
                many.push_back({"", "Place " + std::to_string(i), i % 2 ? &icons::home : nullptr});
            }
            drawer(*stage, {.title = "House", .choices = many, .chosen = 15, .side = side});
            sim::run(500);
            const Component *list = stage->focused();
            CHECK(list && stage->focused_stop() == 15);
            stage->turn(4);
            sim::run(500);
            lv_area_t area;
            lv_obj_get_coords(list->obj(), &area);
            const Box last = list->stop_box(19);
            CHECK(area.y1 + last.y >= 0 && area.y1 + last.bottom() <= height);          // It scrolled there
            stage->set_skin(ink());
            sim::run(50);
        }
    }
    sim::start(466, 466, nullptr);
}
