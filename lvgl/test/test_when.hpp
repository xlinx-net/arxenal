#pragma once

// Dates and lengths of time. Included by test_arx.cpp after test_paste.hpp

static void days_in_fields()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::string told;
    int heard = 0;
    const auto day = date_field(in, {.label = "Day", .value = "2026-01-31", .on_change = [&](const std::string &text, bool valid) { heard++, told = text + (valid ? "" : "!"); }});
    Registry &registry = screen.registry();
    CHECK(screen.find("day").label == "Day: 2026-01-31" && screen.find("day-day").label == "Day, day" && screen.find("day-day").max == 31 && screen.find("day-year").max == 9999);
    CHECK(registry.operate("day-month", {.op = Op::Nudge, .delta = 1}) == Result::Done && told == "2026-02-28" && screen.find("day-day").max == 28);
    CHECK(registry.operate("day-day", {.op = Op::Set, .value = 30}) == Result::BadArguments && registry.operate("day-month", {.op = Op::Nudge, .delta = 12}) == Result::NoEffect);
    CHECK(registry.operate("day-month", {.op = Op::Set, .value = 3}) == Result::Done && told == "2026-03-31");
    CHECK(registry.operate("day", {.op = Op::Set, .option = "2026-02-30"}) == Result::BadArguments && registry.operate("day", {.op = Op::Set, .option = "28.12.2026"}) == Result::Done && day->value() == "2026-12-28");
    refuses("date", day, "2026-02-30", "not_a_date", [&] { return day->value(); }, heard);
    CHECK(!day->set_value("nothing") && day->set_value("2027-01-01") && heard == 3);
    day->clear();
    CHECK(day->value() == "2027-01-01");                    // It can't be empty
    // It says why, marks it, and holds it all the same
    const auto late = date_field(in, {.label = "Late", .value = "2027-02-01", .last = "2026-12-31"});
    CHECK(late->why_not().id == "too_late" && late->value() == "2027-02-01");
    const auto maybe = date_field(in, {.label = "Maybe", .required = true});
    CHECK(maybe->value().empty() && maybe->why_not().id == "required" && screen.find("maybe").label == "Maybe: not set");
    CHECK(registry.operate("maybe-year", {.op = Op::Set, .value = 2026}) == Result::Done && maybe->is_valid());

    const auto away = date_range(in, {.label = "Away", .value = "2026-12-24/2026-12-31", .on_change = [&](const std::string &, bool) { heard++; }});
    CHECK(away->days() == 8 && screen.find("away-from-day").label == "Away, from, day" && screen.find("away-until-year").value == 2026);
    refuses("dates", away, "2026-12-31/2026-12-24", "ends_before_it_begins", [&] { return away->value(); }, heard);
    CHECK(registry.operate("away-until-day", {.op = Op::Set, .value = 20}) == Result::Done && away->days() == 0 && away->why_not().id == "ends_before_it_begins" && screen.find("away").why_not.id == "ends_before_it_begins");

    const auto nap = duration_field(in, {.label = "Nap", .value = 5400, .max = 7200, .on_change = [&](int, bool valid) { heard += valid ? 1 : 100; }});
    CHECK(screen.find("nap").label == "Nap: 1:30:00" && screen.find("nap-hours").max == 99 && screen.find("nap-minutes").label == "Nap, minutes");
    refuses("duration", nap, "2:30:00", "too_long", [&] { return std::to_string(nap->value()); }, heard);
    const int before = heard;
    CHECK(registry.operate("nap-hours", {.op = Op::Nudge, .delta = 1}) == Result::Done && nap->value() == 9000 && heard == before + 100 && nap->why_not().id == "too_long");
    CHECK(!nap->set_value(9000) && nap->set_value(60) && !nap->set_value(-1));
}

// They only know the clock that they were given
static void counting_time()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int64_t now = 1000000;
    int done = 0;
    const Clock clock = [&] { return now; };
    const auto tea = countdown(in, {.label = "Tea", .length = 60000, .clock = clock, .on_done = [&] { done++; }});
    const auto lap = stopwatch(in, {.label = "Lap", .running = false, .clock = clock});
    sim::run(5000);                                         // LVGL's own time doesn't count
    CHECK(tea->remaining() == 60000 && done == 0 && lap->elapsed() == 0);
    now += 20000;
    sim::run(200);
    CHECK(tea->remaining() == 40000 && tea->reads() == "Tea, 40 seconds left" && lap->reads() == "Lap, 0 seconds, paused");
    lap->start(), tea->stop();
    now += 61000;
    CHECK(tea->remaining() == 40000 && lap->elapsed() == 61000 && lap->reads() == "Lap, 1 minute, 1 second" && tea->reads() == "Tea, 40 seconds left, paused");
    tea->start();
    now += 100000;
    CHECK(done == 0);
    tea->tick();
    CHECK(done == 1 && tea->remaining() == 0 && tea->reads() == "Tea, time is up");
    sim::run(1000);
    CHECK(done == 1);
    tea->set_length(200000);
    CHECK(tea->remaining() == 80000);
    tea->reset();
    CHECK(tea->remaining() == 200000);
    now += 200000;
    sim::run(200);
    CHECK(done == 2);
    now -= 500000;                                          // One that goes back is no reason to count backwards
    CHECK(tea->elapsed() == 0 && lap->elapsed() >= 0);
    CHECK(countdown(in, {.length = 1000, .elapsed = 1000, .on_done = [&] { done = 99; }})->remaining() == 0);
    sim::run(300);
    CHECK(done == 2);                                       // That was over before
    // It may take itself away
    Ref<Countdown> last;
    last = countdown(in, {.length = 10, .clock = clock, .on_done = [&] { last->remove(); }});
    now += 20;
    sim::run(200);
    CHECK(!last);
}

static void time_everywhere()
{
    everywhere([](lv_obj_t *in) {
        date_field(in, {.label = "Departure", .value = "2026-12-28", .week = true, .on_change = [](const std::string &, bool) {}});
        date_field(in, {.required = true});
        date_range(in, {.label = "Away", .value = "2026-12-24/2027-01-02"});
        duration_field(in, {.label = "Trip", .value = 200000, .days = true, .max = 86400});
        countdown(in, {.label = "Tea", .length = 240000, .elapsed = 80000});
        stopwatch(in, {.label = "Lap", .elapsed = 3800000, .tenths = true});
    });
}
