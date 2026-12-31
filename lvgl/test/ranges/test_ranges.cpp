// Scales, marks and steps, without LVGL
#include <climits>
#include <cmath>
#include <cstdio>
#include <utility>
#include "arxenal/ranges.hpp"

using namespace arx;

static int failures, checks;

#define CHECK(what)                                                                                                    \
    do {                                                                                                               \
        checks++;                                                                                                      \
        if (!(what)) {                                                                                                 \
            failures++;                                                                                                \
            printf("ranges, line %d: %s\n", __LINE__, #what);                                                          \
        }                                                                                                              \
    } while (0)

static bool near(float value, double wanted, double by = 1e-4)
{
    if (std::fabs(static_cast<double>(value) - wanted) <= by) {
        return true;
    }
    printf("%g isn't %g\n", static_cast<double>(value), wanted);
    return false;
}

static void values_of_steps()
{
    using namespace scales;
    const ValueScale cutoff = fitted(ScaleKind::Log, 20, 20000), time = fitted(ScaleKind::Log, 1, 10000), even = fitted(ScaleKind::Even, -50, 50), level = fitted({{0, -60}, {0.2, -30}, {0.55, -10}, {0.8, 0}, {1, 6}}, 0, 100);
    // Each ten times as much is as far
    CHECK(near(value_at(cutoff, 300, 0), 20) && near(value_at(cutoff, 300, 100), 200, 1e-3) && near(value_at(cutoff, 300, 200), 2000, 1e-2) && value_at(cutoff, 300, 300) == 20000 && near(value_at(time, 4, 1), 10) && near(value_at(time, 4, 3), 1000, 1e-3));
    CHECK(near(value_at(even, 4, 1), -25) && near(value_at(even, 3, 1), -50 + 100.0 / 3) && value_at(even, 4, -9) == -50 && value_at(even, 4, 99) == 50 && value_at(even, 0, 0) == -50);
    // The ends of points are those of the range, whatever that says
    CHECK(level.min == -60 && level.max == 6 && near(value_at(level, 200, 160), 0) && near(value_at(level, 200, 40), -30) && near(value_at(level, 200, 20), -45) && near(value_at(level, 200, 180), 3));
    // In the middle between two steps it is the lower one, below and above 0 alike, and on the way: on a logarithmic one that is the root of both
    CHECK(at_of(even, 4, -37.5f) == 0 && at_of(even, 4, -37.4f) == 1 && at_of(even, 4, -12.5f) == 1 && at_of(even, 4, 12.5f) == 2 && at_of(even, 4, 37.5f) == 3 && at_of(time, 4, 3.162278f) == 0 && at_of(time, 4, 3.17f) == 1 && at_of(time, 4, 31.62278f) == 1 && at_of(level, 10, -52.5f) == 0);
    CHECK(at_of(even, 4, -99) == 0 && at_of(even, 4, 99) == 4 && at_of(even, 4, NAN) == 0 && at_of(even, 4, INFINITY) == 4 && at_of(even, 0, 5) == 0);
    CHECK(nudged(4, 0, -1) == 0 && nudged(4, 4, 1) == 4 && nudged(4, 1, 2) == 3 && nudged(4, 1, INT_MAX) == 4 && nudged(4, 3, INT_MIN) == 0);
    // Each step is its own value, and each value its step, for any number of them
    for (const ValueScale &scale : {cutoff, time, even, level}) {
        for (const int steps : {1, 2, 7, 100, 200, 1000, 20000}) {
            for (int at = 0; at <= steps; at++) {
                CHECK(at_of(scale, steps, value_at(scale, steps, at)) == at && (!at || value_at(scale, steps, at) > value_at(scale, steps, at - 1)));
            }
        }
    }
    // What can't be is even
    CHECK(fitted(ScaleKind::Log, 0, 10).kind == ScaleKind::Even && fitted(ScaleKind::Log, -5, 10).kind == ScaleKind::Even && fitted({{0, 0}, {0.5, 5}}, 0, 10).kind == ScaleKind::Even && fitted({{0.1, 0}, {1, 5}}, 0, 10).kind == ScaleKind::Even && fitted({{0, 0}, {0.5, 5}, {0.5, 6}, {1, 9}}, 2, 10).kind == ScaleKind::Even &&
          fitted({{0, 0}, {0.5, 5}, {1, 5}}, 2, 10).min == 2 && fitted({{0, 1}}, 0, 10).kind == ScaleKind::Even && fitted(std::vector<ScalePoint>(), 0, 10).points.empty() && fitted(ScaleKind::Even, 5, 1).max == 5 && value_at(fitted(ScaleKind::Even, 5, 5), 4, 2) == 5);
}

static void steps_go_on()
{
    // Without a scale it is as it was
    const Travel plain(0, 100, 5);
    CHECK(!plain.scaled() && plain.steps() == 0 && plain.moved(40, 1) == 45 && plain.moved(40, -2) == 30 && plain.moved(98, 1) == 100 && plain.moved(100, 1) == 100 && plain.moved(42, 1) == 45 && plain.moved(0, INT_MIN) == 0 && plain.moved(0, INT_MAX) == 100 && plain.under(0.33f) == 35);
    CHECK(Travel(0, 10, 3).moved(9, 1) == 10 && Travel(5, 5, 1).moved(5, 3) == 5 && Travel(5, 1, 1).max() == 5);
    // With one: 200 if nobody says how many, and a number of steps alone is an even one
    const Travel cutoff(20, 20000, 1, ScaleKind::Log), four(0, 10, 1, {}, 4), three(1, 1000, 1, ScaleKind::Log, 3, {{12, "Low"}, {99}, {{}, "Last", 3}, {{}, "Beyond", 4}, {5000}, {NAN}, {110, "Again"}});
    CHECK(cutoff.steps() == 200 && cutoff.moved(20, 200) == 20000 && cutoff.moved(20, INT_MAX) == 20000 && cutoff.moved(20, 100) == cutoff.value(100) && near(cutoff.under(0.5f), 632.4555, 1e-3) && cutoff.fit(NAN) == 20);
    CHECK(four.scaled() && four.steps() == 4 && four.fit(3) == 2.5f && four.fit(1.25f) == 0 && four.moved(2.5f, 1) == 5 && Travel(0, 1, 1, ScaleKind::Even, INT_MAX).steps() == scales::MOST_STEPS);
    // A mark is on a step, given by that or by its value, which that step has then. Two on one step are one, and what lies beyond isn't there
    CHECK(three.marks().size() == 3 && *three.marks()[0].at == 1 && *three.marks()[0].value == 12 && three.value(1) == 12 && three.fit(9) == 12 && three.moved(1, 1) == 12 && *three.marks()[1].value == 99 && near(three.value(3), 1000) && three.marks()[0].word == "Low" && *three.marks()[1].at == 2 && *three.marks()[2].at == 3 && three.marks()[2].word == "Last");
    CHECK(three.mark_at(10) && !three.mark_at(1) && Travel(0, 10, 3, {}, 0, {{4, "Four"}}).mark_at(3) && !Travel(0, 10, 3, {}, 0, {{4, "Four"}}).mark_at(6) && !Travel(0, 10, 1, {}, 0, {{{}, "", 5}}).mark_at(5));
}

// The very number that somebody would write, whatever the compiler makes of a multiplication and an addition: this is built with -ffp-contract=on and off
static void values_are_exact()
{
    struct One {
        int from, to, step, digits;             // Whole ones, and how many of their digits are after the point
    };
    for (const One &one : std::vector<One>{{-20, 20, 1, 1}, {-100, 100, 5, 2}, {-30, 30, 3, 1}, {-240, 240, 1, 1}, {1, 7, 1, 1}, {-7, 20, 1, 1}, {0, 1000, 1, 3}, {-500, 500, 25, 1}, {-9999, 9999, 7, 4}, {5, 30, 5, 1}, {-12, 12, 1, 0}}) {
        const auto written = [&](int number) {
            char text[32];
            const int each = one.digits == 4 ? 10000 : one.digits == 3 ? 1000 : one.digits == 2 ? 100 : one.digits == 1 ? 10 : 1;
            snprintf(text, sizeof(text), "%s%d.%0*d", number < 0 ? "-" : "", abs(number) / each, one.digits ? one.digits : 1, one.digits ? abs(number) % each : 0);
            return strtof(text, nullptr);
        };
        const Travel way(written(one.from), written(one.to), written(one.step));
        float now = way.min();
        for (int number = one.from; number <= one.to; number += one.step) {
            CHECK(way.fit(written(number)) == written(number) && now == written(number) && !(number == 0 && std::signbit(now)));
            now = way.moved(now, 1);
        }
    }
    // What somebody sends stays as it is on a scale, and goes to a step without one. What isn't a number is what was there
    const Travel cutoff(20, 20000, 1, ScaleKind::Log, 200, {{1000}}), plain(0, 10, 3);
    CHECK(cutoff.taken(441.3f, 5) == 441.3f && cutoff.taken(5, 7) == 20 && cutoff.taken(NAN, 77) == 77 && cutoff.taken(INFINITY, 77) == 77 && plain.taken(4, 1) == 3 && plain.taken(NAN, 1) == 1 && cutoff.place(441.3f) == 0.45f);
    // As exact as it takes to tell it from the next one, and no zeros at its end
    CHECK(cutoff.exact(cutoff.value(1)) == 0.1f && cutoff.exact(cutoff.value(174)) == 1 && cutoff.exact(20) == 1 && cutoff.exact(20000) == 1 && cutoff.exact(1000) == 1 && plain.exact(3) == 3 && Travel(0, 1, 1, {}, 200).exact(0.125f) == 0.001f && Travel(0, 1, 1, {}, 200).exact(0.5f) == 0.1f);
}

static void marks_hold_a_dial()
{
    const Travel pan(-50, 50, 1, {}, 0, {{0, "Middle"}});
    int leaving = 0;
    CHECK(pan.turned(-2, 1, 1, leaving) == -1 && leaving == 0 && pan.turned(-1, 1, 1, leaving) == 0 && leaving == 1);
    CHECK(pan.turned(0, 1, 1, leaving) == 0 && leaving == 0 && pan.turned(0, 1, 1, leaving) == 1);
    // Back needs nothing more
    leaving = 1;
    CHECK(pan.turned(0, -1, 1, leaving) == -1 && leaving == 0);
    // As many steps lead to the same place, however they come: one by one, in two parts, or all at once
    for (const Travel &way : {Travel(-20, 20, 1, {}, 0, {{-7}, {0}, {1}, {20}}), Travel(1, 10000, 1, ScaleKind::Log, 40, {{10}, {12.5f}, {1000}, {10000}})}) {
        for (const int direction : {1, -1}) {
            for (const int each : {1, 4}) {
                const float first = direction > 0 ? way.min() : way.max();
                float one = first;
                int before = 0;
                for (int steps = 1; steps <= 60; steps++) {
                    one = way.turned(one, direction, each, before);
                    int at_once = 0, halves = 0;
                    CHECK(way.turned(first, direction * steps, each, at_once) == one);
                    const float half = way.turned(first, direction * (steps / 2), each, halves);
                    CHECK(way.turned(half, direction * (steps - steps / 2), each, halves) == one);
                }
                CHECK(one == (direction > 0 ? way.max() : way.min()));
            }
        }
    }
    // Several places at a time stop there, too
    leaving = 0;
    CHECK(pan.turned(-3, 1, 8, leaving) == 0 && leaving == 1 && pan.turned(0, 2, 8, leaving) == 8);
    CHECK(pan.turned(50, INT_MAX, 1, leaving) == 50 && pan.turned(0, INT_MIN, 1, leaving) == -50);
    CHECK(pan.moved(-1, 3) == 2);                   // What others send goes as far as it says
}

static void what_is_lit()
{
    const Travel level(0, 1, 1, {{0, -60}, {0.8, 0}, {1, 6}}), pan(-50, 50, 1), cutoff(20, 20000, 1, ScaleKind::Log);
    const auto is = [](Lit light, double from, double to) { return near(light.from, from) && near(light.to, to); };
    CHECK(is(lit(level, 0, FillFrom::Start), 0, 0) && is(lit(level, 0.8f, FillFrom::Start), 0, 0.8) && is(lit(level, 0, FillFrom::Zero), 0, 0.8) && is(lit(level, 1, FillFrom::Zero), 0.8, 1));
    CHECK(is(lit(level, 0.4f, FillFrom::Start, 0), 0.4, 0.8) && is(lit(level, 0.4f, FillFrom::None, 0), 0, 0) && is(lit(pan, 0.25f, FillFrom::Zero), 0.25, 0.5) && is(lit(cutoff, 0.3f, FillFrom::Zero), 0, 0.3) && is(lit(pan, 0.5f, FillFrom::Start, NAN), 0, 0.5));
    const auto numbers = [](const Travel &way, int most) {
        std::string all;
        for (const float one : ruled(way, most)) {
            char text[24];
            snprintf(text, sizeof(text), "%g ", static_cast<double>(one));
            all += text;
        }
        return all;
    };
    CHECK(numbers(Travel(0, 100, 1), 5) == "0 20 40 60 80 100 " && numbers(pan, 4) == "-50 0 50 " && numbers(cutoff, 5) == "100 1000 10000 " && numbers(cutoff, 12) == "20 50 100 200 500 1000 2000 5000 10000 20000 " && numbers(level, 6) == "-60 0 6 ");
    const Says shapes = {{0, "Sine"}, {1, "Saw"}}, by = [](float value) { return value == 0 ? std::string("Off") : std::string(); };
    CHECK(shapes(1) == "Saw" && shapes(2).empty() && by(0) == "Off" && by(1).empty() && !Says() && Says()(1).empty());
}

int main()
{
    values_of_steps();
    steps_go_on();
    values_are_exact();
    marks_hold_a_dial();
    what_is_lit();
    printf("%d checks of scales and marks, %d failed\n", checks, failures);
    return failures ? 1 : 0;
}
