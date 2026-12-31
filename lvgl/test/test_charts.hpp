#pragma once

// Charts and meters. Included by test_arx.cpp

static void scales_of_charts()
{
    using series::scale_of;
    for (const std::vector<float> &values : std::vector<std::vector<float>>{{3, 41, 38}, {0.0012f, 0.0031f}, {-15, 40}, {1e6f, 3.3e6f}, {21.5f}, {-7, -7}, {0, 0}, {99.9f, 100.1f}}) {
        for (const bool zero : {false, true}) {
            for (const int most : {1, 2, 3, 4, 8}) {
                const series::Scale scale = scale_of(values, zero, most);
                const auto [low, high] = std::minmax_element(values.begin(), values.end());
                const float slack = scale.step * 0.001f;
                CHECK(scale.low <= *low + slack && scale.high >= *high - slack && scale.high > scale.low && scale.step > 0);
                CHECK(!zero || (scale.low <= 0 && scale.high >= 0));
                CHECK(most == 1 || lroundf((scale.high - scale.low) / scale.step) <= most);
            }
        }
    }
    const series::Scale none = scale_of({}, false), odd = scale_of({NAN, 5, INFINITY}, true);
    CHECK(none.low == 0 && none.high == 1 && odd.low == 0 && odd.high >= 5 && series::summary_of({NAN, 5}).count == 1);
    CHECK(series::share_of(NAN, 0, 1) == 0 && series::share_of(3, 5, 5) == 0 && series::nearest(NAN, 4) == 0);
}

static void charts_by_hand()
{
    Screen screen;
    int told = -1;
    const auto one = line_chart(screen.column(), {.label = "Heat", .points = {{"Mon", 3}, {"Tue", 8}, {"Wed", 5}, {"Thu", NAN}, {"Fri", 7}}, .on_change = [&](int i) { told = i; }});
    CHECK(one->point() == 4 && screen.find("heat").label == "Heat: 4 points, from 3 to 8, last 7, 1 not known" && screen.find("heat").items[1].label == "Tue: 8" && screen.find("heat").focused == 4);
    const lv_point_t at = middle(*one);
    sim::tap(at.x, at.y);
    CHECK(told == 2 && one->point() == 2 && screen.stage->held());
    sim::drag(at.x, at.y, -200, 0);
    CHECK(told == 0);
    one->show(3);
    sim::run(200);                              // One without a value is drawn as nothing
    CHECK(told == 0 && one->point() == 3);
    one->set_points({{"", 1}, {"", 2}});
    CHECK(one->point() == 1 && screen.find("heat").items[0].id == "item-1" && screen.find("heat").items[0].label == "point 1: 1");
    one->set_points({});
    CHECK(one->point() == -1 && one->stops() == 0 && one->reads() == "Heat: Nothing yet");
    one->set_points({{"One", 1}});
    CHECK(one->reads() == "Heat: 1 point, 1" && one->point() == 0);
}

static void what_meters_say()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto level = level_meter(in, {.label = "Left", .value = 40, .peak = 72, .unit = "%"});
    CHECK(level->reads() == "Left: 40%, peak 72%");
    level->set(80);
    CHECK(level->reads() == "Left: 80%");
    const auto range = range_bar(in, {.label = "pH", .value = 7, .low = 6.5f, .high = 7.5f, .max = 14, .step = 0.5f});
    CHECK(range->is_inside() && range->reads() == "pH: 7.0, between 6.5 and 7.5");
    range->set(5);
    CHECK(!range->is_inside() && range->reads() == "pH: 5.0, below 6.5");
    range->set(99);
    CHECK(range->reads() == "pH: 99.0, above 7.5");
    const auto sun = stat(in, {.label = "Sun", .value = "4", .unit = "h", .change = "1 h", .trend = Trend::Down});
    CHECK(sun->reads() == "Sun, 4 h, down 1 h");
    sun->set_trend(Trend::None);
    CHECK(sun->reads() == "Sun, 4 h, 1 h");
    const auto line = sparkline(in, {.label = "Cloud", .values = {3, 4, 2}, .marked = 7});
    line->mark(1);
    CHECK(line->reads() == "Cloud: 3 points, from 2 to 4, last 2");
}

static void charts_everywhere()
{
    everywhere([](lv_obj_t *in) {
        std::vector<Point> many;
        for (int i = 0; i < 300; i++) {
            many.push_back({"", sinf(static_cast<float>(i) / 20) * 40});
        }
        line_chart(in, {.label = "Outside", .points = {{"Mon", 3}, {"Tue", 7.5f}, {"Wed", 12}}, .unit = "\xC2\xB0", .filled = true});
        line_chart(in, {.points = many});
        bar_chart(in, {.label = "Balance", .points = {{"A very long label for a bar", 40}, {"Feb", -15}, {"Mar", -30}}, .point = 1});
        bar_chart(in, {.label = "Many", .points = many, .min = -10, .max = 10});
        line_chart(in, {.label = "None"});
        level_meter(in, {.label = "Left", .value = 62, .peak = 184, .bands = {{70, Tone::Success}, {90, Tone::Warning}}});
        range_bar(in, {.label = "Pressure", .value = -5, .low = 40, .high = 45, .unit = "hPa"});
        sparkline(in, {.values = {3, 6, 4}, .marked = 0});
        stat(in, {.label = "Sun", .value = "4.5", .change = "1.2", .trend = Trend::Up});
    });
}
