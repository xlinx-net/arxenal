// Writes the catalogue's cases for dates and lengths of time, and those of the numbers in a chart: run.sh date_cases
#include <tuple>
#include "../src/json_writer.hpp"
#include "cases.hpp"

static void date_fields()
{
    const auto way = [](const char *options, DateFieldOptions given) {
        return Way<DateField>{options, [given](lv_obj_t *in) { return date_field(in, given); }, [](DateField &one, const std::string &text) { return one.set_value(text); }, [](DateField &one) { return one.value(); }, [](DateField &one) { return one.value(); }};
    };
    const auto plain = way("", {});
    const Texts wrong = {"", "2026-02-29", "2026-13-01", "2026-12-00", "2026-12", "26-12-28", "28.12.26", "28.12-2026", "2026-12-28T10:00", " 2026-12-28", "28 December 2026", "20261228", "0000-01-01"};
    const std::string rules = cases_of(plain, {"2026-12-28", "2024-02-29", "28.12.2026", "5/1/2027", "28 12 2026", "28-12-2026", "0001-01-01", "9999-12-31"}, wrong, {"28.12.2026", "5/1/2027", "2026-3-4"},
        {{"2026-01-31", {1, PRESS, 1}}, {"2026-01-31", {1, PRESS, 2}}, {"2024-02-29", {2, PRESS, 1, PRESS}}, {"2024-02-29", {2, PRESS, 4}}, {"2026-02-28", {PRESS, 1}}, {"2026-02-28", {PRESS, -28}}, {"2026-12-28", {1, PRESS, 1}}, {"9999-12-31", {2, PRESS, 1}}, {"2026-01-31", {1, PRESS, 1, PRESS, -1, PRESS, 1, PRESS, 1, PRESS, 1}}}) +
        typing_of(plain, {{"2026-02-10", 0, {{Key::Type, "31122027"}}}, {"2026-02-10", 0, {{Key::Type, "5.1.2027"}}}, {"2026-02-10", 0, {{Key::Type, "45"}}}, {"2026-02-10", 0, {{Key::Type, "05"}}}, {"2026-02-10", 0, {{Key::Type, "00"}}}, {"2026-02-10", 1, {{Key::Type, "13"}}},
                          {"2026-02-10", 2, {{Key::Type, "202"}}}, {"2026-02-10", 2, {{Key::Type, "2028"}}}, {"2026-02-10", 0, {{Key::Type, "1x2"}}}, {"2026-02-10", 0, {{Key::Backspace, "", 1}}}, {"2026-02-10", 1, {{Key::Type, "12"}, {Key::Backspace, "", 3}}}, {"2026-02-10", 2, {{Key::Backspace, "", 1}}},
                          {"2026-02-10", 1, {{Key::Paste, "2026-12-28"}}}, {"2026-02-10", 1, {{Key::Paste, " 28.12.2026\n"}}}, {"2026-02-10", 1, {{Key::Paste, "2026-02-30"}}}, {"2026-02-10", 1, {{Key::Paste, "tomorrow"}}}}) +
        holds_of(plain, "2026-02-10", {"2026-12-28", "2026-02-30", ""}) + asides_of(plain, {{"2026-12-28"}, {"2000-02-29"}, {"2027-01-02"}});
    const auto american = way("{\"order\": \"month_day_year\"}", {.order = DateOrder::MonthDayYear});
    const auto iso = way("{\"order\": \"year_month_day\"}", {.order = DateOrder::YearMonthDay});
    const auto between = way("{\"first\": \"2026-03-10\", \"last\": \"2027-02-20\"}", {.first = "2026-03-10", .last = "2027-02-20"});
    const auto open = way("{\"allow_empty\": true, \"today\": \"2026-12-28\"}", {.today = "2026-12-28", .allow_empty = true});
    write("date_field", rules,
          {"{" + cases_of(american, {"2026-12-28", "12/28/2026", "5/1/2027"}, {"28.12.2026", ""}, {"5/1/2027"}, {{"2026-01-31", {PRESS, 1}}, {"2026-01-31", {1, PRESS, 1}}}) + typing_of(american, {{"2026-02-10", 0, {{Key::Type, "12312027"}}}}) + "}",
           "{" + cases_of(iso, {"2026-12-28", "2026.12.28"}, {"28.12.2026"}, {"2026.12.28"}, {{"2026-01-31", {PRESS, 1}}}) + typing_of(iso, {{"2026-02-10", 0, {{Key::Type, "20271231"}}}, {"2026-02-10", 0, {{Key::Type, "2027-1-5"}}}}) + "}",
           "{" + cases_of(between, {"2026-03-10", "2027-02-20"}, {"2026-03-09", "2027-02-21", "2028-01-01", ""}, {}, {{"2026-03-10", {PRESS, -1}}, {"2026-12-28", {2, PRESS, 1}}, {"2026-12-28", {2, PRESS, 2}}}) + holds_of(between, "2026-12-28", {"2026-01-01", "2030-01-01"}) + "}",
           "{" + cases_of(open, {"", "2026-12-28"}, {"nothing"}, {""}, {{"", {PRESS, 1}}, {"", {2, PRESS, -1}}}) + typing_of(open, {{"", 0, {{Key::Type, "5"}}}, {"", 2, {{Key::Type, "20"}}}, {"2026-02-10", 0, {{Key::Paste, "nothing"}}}}) + holds_of(open, "2026-02-10", {"", "2026-02-30"}) + asides_of(open, {{""}}) + "}",
           "{" + cases_of(way("{\"week\": true}", {.week = true}), {"2026-12-28"}, {""}, {}, {}) + asides_of(way("{\"week\": true}", {.week = true}), {{"2026-12-28"}, {"2027-01-03"}, {"2027-01-04"}}) + "}",
           "{" + cases_of(way("{\"week\": true, \"first_weekday\": 0}", {.week = true, .first_weekday = 0}), {"2026-12-28"}, {""}, {}, {}) + asides_of(way("{\"week\": true, \"first_weekday\": 0}", {.week = true, .first_weekday = 0}), {{"2026-12-26"}, {"2026-12-27"}}) + "}"});
}

static void date_ranges()
{
    const auto way = [](const char *options, DateRangeOptions given) {
        return Way<DateRange>{options, [given](lv_obj_t *in) { return date_range(in, given); }, [](DateRange &one, const std::string &text) { return one.set_value(text); }, [](DateRange &one) { return one.value(); }, [](DateRange &one) { return one.value(); }};
    };
    const auto plain = way("", {});
    const auto open = way("{\"allow_empty\": true, \"today\": \"2026-12-28\"}", {.today = "2026-12-28", .allow_empty = true});
    const auto american = way("{\"order\": \"month_day_year\", \"last\": \"2026-12-31\"}", {.order = DateOrder::MonthDayYear, .last = "2026-12-31"});
    Texts says;
    for (const char *text : {"2026-12-24/2026-12-31", "2026-12-24/2026-12-24", "2024-01-01/2025-01-01"}) {
        says.push_back(said<DateRange>(plain, text, [](DateRange &one) { return "\"days\": " + std::to_string(one.days()); }));
    }
    write("date_range", cases_of(plain, {"2026-12-24/2026-12-31", "2026-12-24/2026-12-24", "24.12.2026/2.1.2027", "24/12/2026/2/1/2027"}, {"", "2026-12-24", "2026-12-31/2026-12-24", "2026-12-24/2026-12-32", "2026-12-24-2026-12-31", "/"}, {"24.12.2026/2.1.2027"},
                                 {{"2026-12-24/2026-12-31", {PRESS, 7}}, {"2026-12-24/2026-12-31", {PRESS, 1, PRESS, 4, PRESS, 1}}, {"2026-12-24/2026-12-31", {PRESS, 2, PRESS, 3, PRESS, -10}}}) +
                            typing_of(plain, {{"2026-01-01/2026-01-01", 0, {{Key::Type, "2412202602012027"}}}, {"2026-01-01/2026-01-02", 3, {{Key::Backspace, "", 1}}}, {"2026-01-01/2026-01-02", 3, {{Key::Paste, "2026-12-24/2026-12-31"}}}, {"2026-01-01/2026-01-02", 3, {{Key::Paste, "2026-12-24"}}}, {"2026-01-01/2026-01-02", 0, {{Key::Paste, "2026-12-31/2026-12-24"}}}}) +
                            holds_of(plain, "2026-01-01/2026-01-02", {"2026-12-31/2026-12-24", "2026-12-24", ""}) + asides_of(plain, {{"2026-12-24/2026-12-31"}, {"2026-12-24/2026-12-24"}, {"2026-12-31/2026-12-24"}}),
          {"{" + cases_of(open, {"", "2026-12-24/2026-12-31"}, {"/"}, {""}, {{"", {3, PRESS, 2}}}) + "}", "{" + cases_of(american, {"12/24/2026/12/31/2026"}, {"2026-12-24/2027-01-01"}, {"12/24/2026/12/31/2026"}, {}) + "}"}, says);
}

static void durations()
{
    const auto way = [](const char *options, DurationFieldOptions given) {
        return Way<DurationField>{options, [given](lv_obj_t *in) { return duration_field(in, given); },
                                  [](DurationField &one, const std::string &text) {
                                      const bool fine = !one.why_not(text);
                                      if (fine) {
                                          one.hold_value(text);
                                      }
                                      return fine;
                                  }, [](DurationField &one) { return std::to_string(one.value()); }, [given](DurationField &one) { return lengths::text(one.value(), given.days, given.seconds); }};
    };
    const auto plain = way("", {});
    const auto short_one = way("{\"seconds\": false}", {.seconds = false});
    const auto days = way("{\"days\": true}", {.days = true});
    const auto limits = way("{\"min\": 60, \"max\": 3600}", {.min = 60, .max = 3600});
    write("duration_field", cases_of(plain, {"0", "5400", "1:30:00", "01:30:00", "99:59:59", "359999"}, {"", "1:30", "1:60:00", "1:3:00", "100:00:00", "360000", "-1", "1.5", "1h", "1:30:00:00"}, {"5400", "1:30:00", "0", "359999"},
                                    {{"5400", {PRESS, 1}}, {"5400", {1, PRESS, 30}}, {"0", {2, PRESS, -1}}, {"0", {PRESS, -1}}, {"3599", {PRESS, 1, PRESS, 2, PRESS, 1}}}) +
                                typing_of(plain, {{"0", 0, {{Key::Type, "013015"}}}, {"0", 0, {{Key::Type, "1:30:15"}}}, {"0", 1, {{Key::Type, "75"}}}, {"5400", 1, {{Key::Backspace, "", 1}}}, {"5400", 1, {{Key::Type, "45"}, {Key::Backspace, "", 2}}}, {"0", 0, {{Key::Paste, "1:30:00"}}}, {"0", 0, {{Key::Paste, "90"}}}, {"0", 0, {{Key::Paste, "1:30"}}}, {"0", 0, {{Key::Paste, "an hour"}}}}) +
                                holds_of(plain, "60", {"5400", "360000", "1:30", ""}) + asides_of(plain, {{"5400"}, {"5400", 0}, {"5400", 2}}),
          {"{" + cases_of(short_one, {"1:30", "5400", "99:59"}, {"1:30:00", "5401", "359999"}, {"5400"}, {{"5400", {1, PRESS, -31}}}) + "}", "{" + cases_of(days, {"2:02:00:00", "180000", "99:23:59:59"}, {"2:24:00:00", "50:00:00"}, {"180000"}, {{"180000", {1, PRESS, -3}}}) + "}",
           "{" + cases_of(limits, {"60", "0:59:59", "1:00:00"}, {"59", "3601", "0"}, {}, {{"60", {2, PRESS, -1}}}) + holds_of(limits, "60", {"0", "7200"}) + "}"});
}

static void times()
{
    const auto way = [](const char *options, TimeFieldOptions given) {
        return Way<TimeField>{options, [given](lv_obj_t *in) { return time_field(in, given); }, [](TimeField &one, const std::string &text) { return one.set_value(text); }, [](TimeField &one) { return one.value(); }, [](TimeField &one) { return one.value(); }};
    };
    const auto plain = way("", {}), seconds = way("{\"step\": 1}", {.step = 1}), twelve = way("{\"twelve\": true}", {.twelve = true}), twelve_seconds = way("{\"step\": 1, \"twelve\": true}", {.step = 1, .twelve = true});
    const auto between = way("{\"first\": \"07:30\", \"last\": \"22:00\"}", {.first = "07:30", .last = "22:00"}), night = way("{\"first\": \"22:00\", \"last\": \"06:00\"}", {.first = "22:00", .last = "06:00"}), open = way("{\"allow_empty\": true, \"first\": \"07:30\"}", {.allow_empty = true, .first = "07:30"});
    const auto exact = way("{\"step\": 1, \"last\": \"22:00\"}", {.step = 1, .last = "22:00"});
    write("time_field", cases_of(plain, {"00:00", "06:45", "23:59", "6:45"}, {"", "24:00", "12:60", "6:5", "0645", "06.45", "06:45:30", "06:45 PM", " 06:45", "-1:00", "noon", "06:45:", ":45"}, {"6:45", "00:00"},
                                 {{"06:45", {PRESS, 1}}, {"23:59", {PRESS, 1}}, {"23:59", {1, PRESS, 1}}, {"00:00", {PRESS, -1, PRESS, 1, PRESS, -1}}, {"06:45", {1, PRESS, 75}}}) +
                            typing_of(plain, {{"06:45", 0, {{Key::Type, "0715"}}}, {"06:45", 0, {{Key::Type, "7:15"}}}, {"06:45", 0, {{Key::Type, "7.5"}}}, {"06:45", 0, {{Key::Type, "25"}}}, {"06:45", 0, {{Key::Type, "3"}}}, {"06:45", 1, {{Key::Type, "61"}}}, {"06:45", 1, {{Key::Backspace, "", 1}}}, {"06:45", 1, {{Key::Backspace, "", 3}}},
                                              {"06:45", 0, {{Key::Type, "12"}, {Key::Backspace, "", 1}}}, {"06:45", 0, {{Key::Paste, " 21:30\n"}}}, {"06:45", 0, {{Key::Paste, "21:30:15"}}}, {"06:45", 0, {{Key::Paste, "9:30 PM"}}}, {"06:45", 0, {{Key::Paste, "noon"}}}, {"06:45", 0, {{Key::Type, "p"}}}, {"06:45:30", 0, {{Key::Type, "071509"}}}, {"06:45:30", 0, {{Key::Paste, "07:15"}}}, {"06:45:30", 2, {{Key::Backspace, "", 1}}}}) +
                            holds_of(plain, "06:45", {"07:15", "07:15:30", "24:00", "", "noon"}) + asides_of(plain, {{"06:45"}, {"06:45", 0}, {"06:45", 1}, {"06:45:30", 2}}),
          {"{" + cases_of(seconds, {"00:00:00", "06:45:30", "23:59:59"}, {"06:45", "06:45:60", "24:00:00", ""}, {"6:45:30"}, {{"06:45:59", {2, PRESS, 1}}, {"23:59:59", {PRESS, 1, PRESS, 1, PRESS, 1}}}) + typing_of(seconds, {{"06:45:30", 0, {{Key::Type, "071509"}}}, {"06:45:30", 0, {{Key::Paste, "07:15"}}}}) + holds_of(seconds, "06:45:30", {"07:15", "07:15:09"}) + "}",
           "{" + cases_of(way("{\"step\": 60}", {.step = 60}), {}, {}, {}, {}) + holds_of(plain, "06:45:30", {"07:15", "07:15:09"}) + "}",
           "{" + cases_of(twelve, {"00:00", "12:00", "18:45", "6:45 PM", "12:05am"}, {"13:00 PM", "0:30 AM", "06:45:30", "PM", ""}, {"6:45 PM", "12:05 am", "12:05 PM"}, {{"11:45", {PRESS, 1}}, {"23:45", {PRESS, 1}}, {"06:45", {2, PRESS, 1}}, {"06:45", {2, PRESS, 2}}, {"18:45", {2, PRESS, -1}}}) +
               typing_of(twelve, {{"06:45", 0, {{Key::Type, "915p"}}}, {"18:45", 0, {{Key::Type, "915"}}}, {"18:45", 0, {{Key::Type, "a"}}}, {"06:45", 1, {{Key::Type, "P"}}}, {"18:45", 0, {{Key::Type, "12"}}}, {"06:45", 0, {{Key::Type, "12"}}}, {"06:45", 0, {{Key::Type, "13"}}}, {"06:45", 0, {{Key::Type, "0915"}}}, {"18:45", 0, {{Key::Backspace, "", 1}}}, {"06:45", 0, {{Key::Paste, "9:30 PM"}}}}) + asides_of(twelve, {{"06:45", 0}, {"06:45", 2}}) + "}",
           "{" + cases_of(twelve_seconds, {"18:45:30", "6:45:30 PM"}, {"6:45 PM"}, {"12:00:01 AM"}, {{"18:45:30", {3, PRESS, 1}}}) + typing_of(twelve_seconds, {{"06:45:30", 0, {{Key::Type, "91509p"}}}}) + "}",
           "{" + cases_of(between, {"07:30", "22:00"}, {"07:29", "22:01", "00:00", ""}, {}, {{"07:30", {1, PRESS, -1}}, {"22:00", {PRESS, 1}}}) + holds_of(between, "12:00", {"06:00", "23:00", "22:00:01"}) + "}",
           "{" + cases_of(night, {}, {"23:00", "05:00", "12:00", "22:00", "06:00"}, {}, {}) + holds_of(night, "23:00", {"05:00", "12:00"}) + "}",
           "{" + cases_of(exact, {"22:00:00"}, {"22:00:01", "22:00"}, {}, {}) + "}",
           "{" + cases_of(open, {"", "07:30"}, {"noon", "07:00"}, {""}, {{"", {PRESS, 1}}, {"", {1, PRESS, -1}}, {"08:00", {2, PRESS}}}) + typing_of(open, {{"", 0, {{Key::Type, "9"}}}, {"", 1, {{Key::Type, "5"}}}}) + holds_of(open, "08:00", {"", "noon"}) + asides_of(open, {{""}, {"08:00", 2}}) + "}"});
}

// What the two numbers of a clock look like, and what days come to
static void arithmetic()
{
    Texts days, between, months, shown;
    for (const char *text : {"1977-01-01", "1978-01-01", "1979-12-31", "1981-12-31", "2000-02-29", "2008-12-29", "2010-01-03", "2023-01-01", "2024-12-30", "2026-01-03", "2026-12-27", "2026-12-28", "2027-01-03", "2027-01-04"}) {
        Date date;
        dates::parse(text, DateOrder::YearMonthDay, date);
        const dates::Week iso = dates::week_of(date, 1), sunday = dates::week_of(date, 0);
        days.push_back("{\"date\": " + json_text(text) + ", \"weekday\": " + std::to_string(weekday_of(date)) + ", \"day_of_year\": " + std::to_string(dates::day_of_year(date)) + ", \"leap_year\": " + yes(dates::is_leap(date.year)) + ", \"week\": [" + std::to_string(iso.year) + ", " + std::to_string(iso.week) +
                       "], \"week_from_sunday\": [" + std::to_string(sunday.year) + ", " + std::to_string(sunday.week) + "]}");
    }
    for (const auto &[from, to] : std::vector<std::pair<Date, Date>>{{{2026, 12, 28}, {2026, 12, 28}}, {{2026, 12, 28}, {2027, 1, 1}}, {{2024, 1, 1}, {2025, 1, 1}}, {{2027, 1, 1}, {2026, 1, 1}}, {{1900, 1, 1}, {2100, 1, 1}}}) {
        between.push_back("{\"from\": " + json_text(dates::text(from)) + ", \"to\": " + json_text(dates::text(to)) + ", \"days\": " + std::to_string(dates::days_between(from, to)) + "}");
    }
    for (const auto &[from, count] : std::vector<std::pair<Date, int>>{{{2026, 1, 31}, 1}, {{2026, 1, 31}, 2}, {{2024, 1, 31}, 1}, {{2026, 1, 31}, -2}, {{2026, 12, 28}, 1}}) {
        months.push_back("{\"from\": " + json_text(dates::text(from)) + ", \"months\": " + std::to_string(count) + ", \"gives\": " + json_text(dates::text(dates::months_after(from, count))) + "}");
    }
    for (const int64_t ms : {0LL, 1LL, 999LL, 1000LL, 59999LL, 200000LL, 3599999LL, 3600000LL, 3800550LL, 360000000LL}) {
        shown.push_back("{\"ms\": " + std::to_string(ms) + ", \"left\": " + json_text(lengths::shown(ms, false, true)) + ", \"gone\": " + json_text(lengths::shown(ms, false, false)) + ", \"gone_with_tenths\": " + json_text(lengths::shown(ms, true, false)) + ", \"read\": " + json_text(spoken_length(static_cast<int>(ms / 1000))) + "}");
    }
    std::ofstream(out + "/dates.json") << "{\"about\": \"arx::dates\", \"days\": " << list_of(days, false) << ", \"between\": " << list_of(between, false) << ", \"months_after\": " << list_of(months, false) << ", \"shown\": " << list_of(shown, false) << "}\n";
}

// What charts know about their values
static void of_series()
{
    using List = std::vector<float>;
    const auto numbers = [](const List &all) {
        Json json;
        json.value(all);
        return json.out;
    };
    const auto number = [](float value) {
        Json json;
        json.value(value);
        return json.out;
    };
    Texts scales, summaries, nearest;
    for (const auto &[values, zero, most] : std::vector<std::tuple<List, bool, int>>{{{3, 41, 38}, false, 4}, {{3, 41, 38}, true, 4}, {{3, 41, 38}, false, 2}, {{0.12f, 0.31f}, false, 3}, {{-15, 40}, true, 3}, {{-30, -12}, true, 3}, {{-30, -12}, false, 3}, {{21.5f, 21.5f}, false, 3}, {{7}, true, 3}, {{0}, false, 3},
                                                                                    {{0, 100}, false, 4}, {{0, 101}, false, 4}, {{1000, 1013, 1020}, false, 3}, {{12000, 98000}, true, 3}, {{}, false, 3}, {{3, NAN, 41, NAN, 38}, false, 4}, {{NAN, NAN}, false, 3}}) {
        const series::Scale scale = series::scale_of(values, zero, most);
        scales.push_back("{\"values\": " + numbers(values) + ", \"from_zero\": " + yes(zero) + ", \"most\": " + std::to_string(most) + ", \"low\": " + number(scale.low) + ", \"high\": " + number(scale.high) + ", \"step\": " + number(scale.step) + "}");
    }
    for (const List &values : std::vector<List>{{3, 41, 38}, {7}, {-1, -5}, {}, {3, NAN, 41, 38}, {NAN, 7, NAN}, {NAN, NAN}}) {
        const series::Summary all = series::summary_of(values);
        summaries.push_back("{\"values\": " + numbers(values) + ", \"count\": " + std::to_string(all.count) + (all.count ? ", \"low\": " + number(all.low) + ", \"high\": " + number(all.high) + ", \"last\": " + number(all.last) : "") + ", \"holes\": " + std::to_string(all.holes) + ", \"ends_in_a_hole\": " + yes(all.ends_in_a_hole) + "}");
    }
    for (const auto &[share, count] : std::vector<std::pair<float, int>>{{0, 5}, {0.12f, 5}, {0.13f, 5}, {0.5f, 5}, {1, 5}, {-2, 5}, {7, 5}, {0.7f, 1}, {0.6f, 2}}) {
        nearest.push_back("{\"share\": " + number(share) + ", \"count\": " + std::to_string(count) + ", \"gives\": " + std::to_string(series::nearest(share, count)) + "}");
    }
    // How far a line goes up and down: `shares` is where each value is then, 0 at the bottom, and null for a hole
    Texts spans;
    for (const auto &[values, least] : std::vector<std::pair<List, float>>{{{21, 21.1f, 21}, 0.1f}, {{15, 20, 25}, 0.1f}, {{21, 21.1f, 21}, 0}, {{21, 22}, 0.1f}, {{7, 7, NAN}, 1}, {{NAN, -3, 1}, 1}, {{NAN}, 1}}) {
        const series::Span span = series::span_of(values, least);
        List shares;
        for (const float value : values) {
            shares.push_back(std::isfinite(value) ? units::rounded(series::share_of(value, span.low, span.high), 0.0001f) : NAN);
        }
        const bool any = series::summary_of(values).count > 0;
        spans.push_back("{\"values\": " + numbers(values) + ", \"least_step\": " + (least > 0 ? number(least) : std::string("null")) + ", \"low\": " + (any ? number(span.low) : std::string("null")) + ", \"high\": " + (any ? number(span.high) : std::string("null")) + ", \"shares\": " + numbers(shares) + "}");
    }
    // What a line is drawn through, and which values are left where not all fit
    Texts pieces, newest, strokes;
    for (const List &values : std::vector<List>{{1, 2, 3}, {NAN, 1, 2, NAN, 3, NAN, NAN, 4, 5}, {NAN, 7, NAN}, {NAN, NAN}, {}}) {
        Texts each;
        for (const series::Piece &one : series::pieces_of(values)) {
            each.push_back("{\"from\": " + std::to_string(one.from) + ", \"to\": " + std::to_string(one.to) + "}");
        }
        pieces.push_back("{\"values\": " + numbers(values) + ", \"pieces\": " + list_of(each, false) + "}");
    }
    for (const auto &[count, room, each] : std::vector<std::tuple<int, int, int>>{{120, 110, 3}, {36, 110, 3}, {37, 110, 3}, {48, 24, 1}, {3, 110, 3}, {0, 110, 3}, {5, 0, 3}, {5, 4, 0}}) {
        newest.push_back("{\"count\": " + std::to_string(count) + ", \"room\": " + std::to_string(room) + ", \"each\": " + std::to_string(each) + ", \"first\": " + std::to_string(series::newest(count, room, each)) + "}");
    }
    static const char *const dots[] = {"disc", "square", "triangle", "ring"};
    for (const series::Stroke &one : series::STROKES_OF) {
        const auto lengths = [](const int (&of)[4]) { return of[0] ? "[" + std::to_string(of[0]) + ", " + std::to_string(of[1]) + ", " + std::to_string(of[2]) + ", " + std::to_string(of[3]) + "]" : std::string("[]"); };
        strokes.push_back("{\"lengths\": " + lengths(one.lengths) + ", \"tiny\": " + lengths(one.tiny) + ", \"dot\": \"" + dots[static_cast<int>(one.dot)] + "\"}");
    }
    std::ofstream(out + "/series.json") << "{\"about\": \"arx::series\", \"scales\": " << list_of(scales, false) << ", \"summaries\": " << list_of(summaries, false) << ", \"nearest\": " << list_of(nearest, false) << ", \"spans\": " << list_of(spans, false) << ", \"pieces\": " << list_of(pieces, false) << ", \"newest\": " << list_of(newest, false) << ", \"strokes\": " << list_of(strokes, false) << "}\n";
}

int main(int count, char **arguments)
{
    if (count < 3) {
        fprintf(stderr, "date_cases <font> <directory>\n");
        return 2;
    }
    start_cases(arguments);
    date_fields();
    date_ranges();
    durations();
    times();
    arithmetic();
    of_series();
    return 0;
}
