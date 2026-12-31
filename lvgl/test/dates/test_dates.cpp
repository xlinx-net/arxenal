// The arithmetic of days and lengths of time, without LVGL: what dates.hpp and dates.cpp need is a C++17 standard library
#include <cstdio>
#include "arxenal/dates.hpp"

using namespace arx;

static int failures, checks;

#define CHECK(what)                                                                                                    \
    do {                                                                                                               \
        checks++;                                                                                                      \
        if (!(what)) {                                                                                                 \
            failures++;                                                                                                \
            printf("dates, line %d: %s\n", __LINE__, #what);                                                           \
        }                                                                                                              \
    } while (0)

static bool is_week(const Date &date, int first, int least, int year, int week)
{
    const dates::Week found = dates::week_of(date, first, least);
    return found.year == year && found.week == week;
}

int main()
{
    CHECK(dates::is_leap(2024) && dates::is_leap(2000) && !dates::is_leap(1900) && !dates::is_leap(2026));
    CHECK(days_in(2026, 2) == 28 && days_in(2024, 2) == 29 && days_in(2026, 12) == 31 && days_in(2026, 11) == 30);
    // Every day of 400 years, after which the calendar repeats
    Date day = {1901, 1, 1};
    int weekday = 2;            // It was a Tuesday
    for (int i = 0; i < 146097; i++) {
        if (weekday_of(day) != weekday || dates::days_between({1901, 1, 1}, day) != i || !dates::exists(day)) {
            CHECK(false);
            break;
        }
        // ISO's week is that of its Thursday
        const Date thursday = days_after(day, 3 - (weekday + 6) % 7);
        if (!is_week(day, 1, 0, thursday.year, (dates::day_of_year(thursday) - 1) / 7 + 1)) {
            printf("%s\n", dates::text(day).c_str());
            CHECK(false);
            break;
        }
        // Counted from Sunday, 1 January is always in week 1, and a week never has another number than its first day unless the year changes
        const dates::Week week = dates::week_of(day, 0);
        const Date saturday = days_after(day, 6 - weekday);
        if (week.year != saturday.year || week.week != (dates::day_of_year(saturday) + 6) / 7) {
            printf("%s\n", dates::text(day).c_str());
            CHECK(false);
            break;
        }
        day = days_after(day, 1);
        weekday = (weekday + 1) % 7;
        checks++;
    }
    CHECK((day == Date{2301, 1, 1}));
    // From ISO 8601 and the tables that go with it
    CHECK(is_week({1977, 1, 1}, 1, 0, 1976, 53) && is_week({1978, 1, 1}, 1, 0, 1977, 52) && is_week({1979, 12, 31}, 1, 0, 1980, 1) && is_week({1981, 12, 31}, 1, 0, 1981, 53) && is_week({2008, 12, 29}, 1, 0, 2009, 1));
    CHECK(is_week({2010, 1, 3}, 1, 0, 2009, 53) && is_week({2026, 12, 28}, 1, 0, 2026, 53) && is_week({2027, 1, 3}, 1, 0, 2026, 53));
    CHECK(is_week({2026, 12, 27}, 0, 0, 2027, 1) && is_week({2026, 1, 3}, 0, 0, 2026, 1) && is_week({2026, 1, 1}, 1, 7, 2025, 52));

    CHECK((dates::months_after({2026, 1, 31}, 1) == Date{2026, 2, 28}) && (dates::months_after({2026, 1, 31}, -2) == Date{2025, 11, 30}) && (dates::months_after({2024, 1, 31}, 13) == Date{2025, 2, 28}));

    Date to = {1999, 9, 9};
    for (const char *text : {"", "2026-12-32", "2026-02-29", "2026-13-01", "26-12-28", "2026-12", "2026-12-28 ", "2026-12-28T10:00", "2026.12-28", "0000-01-01", "28.12.26", "28-12-2026-1", "+1-1-2026", "28..2026", "a.b.c", "20261228"}) {
        CHECK(!dates::parse(text, DateOrder::DayMonthYear, to) && (to == Date{1999, 9, 9}));
    }
    CHECK(dates::parse("2026-12-28", DateOrder::DayMonthYear, to) && (to == Date{2026, 12, 28}));
    CHECK(dates::parse("5.1.2027", DateOrder::DayMonthYear, to) && (to == Date{2027, 1, 5}) && dates::parse("5/1/2027", DateOrder::MonthDayYear, to) && (to == Date{2027, 5, 1}));
    CHECK(dates::parse("2024 02 29", DateOrder::YearMonthDay, to) && (to == Date{2024, 2, 29}) && dates::parse("2024-2-9", DateOrder::MonthDayYear, to) && (to == Date{2024, 2, 9}));
    CHECK(dates::text({26, 1, 2}) == "0026-01-02");

    dates::Setting one;
    one.set({2026, 1, 31});
    one.turn('m', 1);
    CHECK((one.is == Date{2026, 2, 28}));
    one.turn('m', 1);
    CHECK((one.is == Date{2026, 3, 31}));
    one.turn('m', -3), one.turn('d', 1);
    CHECK((one.is == Date{2026, 12, 1}));
    one.set({2024, 2, 29}), one.turn('y', 1);
    CHECK((one.is == Date{2025, 2, 28}));
    one.turn('y', 3);
    CHECK((one.is == Date{2028, 2, 29}));
    one.first_year = 2026, one.last_year = 2030, one.turn('y', 3);
    CHECK(one.is.year == 2026);
    one.turn('y', -1);
    CHECK(one.is.year == 2030);
    one.set({2026, 2, 1});
    CHECK(one.type('d', "3") == 0 && one.type('d', "31") == 1 && one.is.day == 28 && one.type('d', "32") == -1 && one.type('d', "0") == 0 && one.type('d', "00") == -1 && one.type('d', "05") == 1 && one.type('d', "4") == 1);
    CHECK(one.type('d', "31") == 1 && one.type('m', "1") == 0 && one.type('m', "12") == 1 && (one.is == Date{2026, 12, 31}) && one.type('m', "13") == -1 && one.type('m', "2") == 1);
    CHECK(one.type('y', "202") == 0 && one.is.year == 2026 && one.type('y', "2028") == 1 && (one.is == Date{2028, 2, 29}) && one.type('y', "2031") == -1 && one.type('y', "2025") == -1);

    int seconds = -1;
    CHECK(lengths::text(5400, false, true) == "1:30:00" && lengths::text(5400, false, false) == "1:30" && lengths::text(180000, true, true) == "2:02:00:00" && lengths::text(180000, false, false) == "50:00");
    for (const char *text : {"", "1:30", "1:60:00", "1:3:00", "100:00:00", "1:30:00:00", "-1:00:00", "1:30:0a", " 1:30:00", "::"}) {
        CHECK(!lengths::parse(text, false, true, seconds) && seconds == -1);
    }
    CHECK(lengths::parse("01:30:00", false, true, seconds) && seconds == 5400 && lengths::parse("2:02:00:00", true, true, seconds) && seconds == 180000 && !lengths::parse("2:24:00:00", true, true, seconds));
    // As it goes from one program to another: any number of hours, and no zero before them
    for (const auto &[text, all] : {std::pair("0:00:00", 0), {"1:30:00", 5400}, {"99:59:59", 359999}, {"100:00:00", 360000}, {"2399:59:59", 8639999}}) {
        CHECK(lengths::of_value(text, seconds) && seconds == all && lengths::text(all, false, true) == text);
    }
    for (const char *text : {"", "5400", "1:30", "01:30:00", "1:3:00", "1:60:00", "1:30:00:00", "2400:00:00", "-1:00:00", "1:30:00 ", ":30:00"}) {
        seconds = -1;
        CHECK(!lengths::of_value(text, seconds));
    }
    CHECK(lengths::parse("99:59:59", false, true, seconds) && seconds == lengths::longest(false, true) && lengths::parse("99:23:59", true, false, seconds) && seconds == lengths::longest(true, false));
    CHECK(lengths::shown(200000, false, true) == "3:20" && lengths::shown(200, false, true) == "0:01" && lengths::shown(200, false, false) == "0:00" && lengths::shown(0, false, true) == "0:00" && lengths::shown(-50, false, true) == "0:00");
    CHECK(lengths::shown(3800500, false, false) == "1:03:20" && lengths::shown(3800550, true, false) == "1:03:20.5" && lengths::shown(3800550, true, true) == "1:03:20.6" && lengths::shown(100LL * 3600 * 1000, false, false) == "100:00:00");
    printf("%d checks of days and times, %d failed\n", checks, failures);
    return failures ? 1 : 0;
}
