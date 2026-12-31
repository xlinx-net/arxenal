// Writes the catalogue's cases for scales, marks and steps, and for what a picture has to show: run.sh panel_cases
#include <cmath>
#include <cstring>
#include <tuple>
#include "recorder.hpp"
#include "cases.hpp"
#include "arxenal/waves.hpp"

static std::string number(double value, int digits = 6)
{
    char text[40];
    snprintf(text, sizeof(text), "%.*f", digits, value);
    std::string all = text;
    if (all.find('.') != std::string::npos) {
        all.erase(all.find_last_not_of('0') + 1);
        all.erase(all.find_last_not_of('.') + 1);
    }
    return all == "-0" ? "0" : all;
}
static std::string number(float value, int digits = 6) { return number(static_cast<double>(value), digits); }

// With as many digits as give the same float again
static std::string exact(float value)
{
    char text[32];
    for (int digits = 1; digits <= 9; digits++) {
        snprintf(text, sizeof(text), "%.*g", digits, static_cast<double>(value));
        if (strtof(text, nullptr) == value) {
            break;
        }
    }
    return strchr(text, 'e') ? number(value, 9) : text;
}

static std::string scale_json(const ValueScale &scale)
{
    Json json;
    write_scale(json, scale);
    return json.out;            // "scale": ...
}

// For everybody who speaks of ranges with whole steps, also outside of this kit. Only what the README says of it: which step has which value, and the other way round
static void steps_and_values()
{
    struct One {
        const char *why;
        ValueScale scale;
        float min, max;
        std::vector<int> steps;
        std::vector<float> values;                      // To their steps, for the first of `steps`
        std::vector<float> ties;                        // Those in the middle between two of these steps
        const char *unit;
    };
    const ValueScale decibels = {{0, -60}, {0.2, -30}, {0.55, -10}, {0.8, 0}, {1, 6}};
    const std::vector<One> all = {
        {"As far from one to the next everywhere", ScaleKind::Even, -50, 50, {4, 10, 200}, {-99, -50, -26, -25, 0, 13, 37.6f, 50, 99}, {-37.5f, -12.5f, 12.5f, 37.5f}, ""},
        {"Steps that no short number has", ScaleKind::Even, 0, 1, {3, 7}, {0, 0.3f, 0.34f, 0.6f, 1}, {0.5f}, ""},
        {"A cutoff: ten times as much is as far everywhere", ScaleKind::Log, 20, 20000, {3, 30, 200}, {5, 20, 60, 64, 200, 440, 1000, 20000, 48000}, {63.24555f, 632.4555f, 6324.555f}, "Hz"},
        {"A length of time", ScaleKind::Log, 1, 10000, {4, 40, 200}, {0, 1, 3, 4, 99, 5000}, {3.162278f, 31.62278f, 3162.278f}, "ms"},
        {"A level, straight between its points", decibels, -60, 6, {10, 20, 200}, {-99, -60, -53, -52, -5, 0, 2.9f, 3.1f, 6, 12}, {-52.5f, -37.5f, 1.5f, 4.5f}, "dB"},
        {"Two points are even", {{0, 0}, {1, 8}}, 0, 8, {8}, {3.4f, 3.6f}, {0.5f, 6.5f}, ""},
    };
    Texts scales, refused;
    for (const One &one : all) {
        const ValueScale scale = scales::fitted(one.scale, one.min, one.max);
        Texts ways, steps_of, nudges;
        for (const int steps : one.steps) {
            Texts values, written;
            for (int at = 0; at <= steps; at++) {
                const float value = scales::value_at(scale, steps, at);
                values.push_back(exact(value));
                written.push_back(number_text(value, Travel(scale.min, scale.max, 1, scale, steps).exact(value), one.unit));
                if (scales::at_of(scale, steps, strtof(values.back().c_str(), nullptr)) != at) {
                    fprintf(stderr, "step %d of %d doesn't come back\n", at, steps);
                    exit(1);
                }
            }
            ways.push_back("{\"steps\": " + std::to_string(steps) + ", \"value_at\": " + list_of(values, false) + ", \"written\": " + list_of(written) + "}");
        }
        const int steps = one.steps[0];
        const auto step_of = [&](float value, bool tie) {
            const int at = scales::at_of(scale, steps, value);
            const float low = scales::share_of(scale, scales::value_at(scale, steps, at)), here = scales::share_of(scale, value);
            if (tie && std::fabs((here - low) * static_cast<float>(steps) - 0.5f) > 1e-3f) {
                fprintf(stderr, "%g isn't in the middle, or not at the lower one\n", static_cast<double>(value));
                exit(1);
            }
            steps_of.push_back("{\"value\": " + exact(value) + ", \"at\": " + std::to_string(at) + (tie ? ", \"tie\": true" : "") + "}");
        };
        for (const float value : one.values) {
            step_of(value, false);
        }
        for (const float value : one.ties) {
            step_of(value, true);
        }
        for (const auto &[at, by] : std::vector<std::pair<int, int>>{{0, -1}, {0, 1}, {1, -5}, {steps, 1}, {steps, -1}, {steps - 1, 5}, {1, 0}}) {
            nudges.push_back("{\"at\": " + std::to_string(at) + ", \"by\": " + std::to_string(by) + ", \"gives\": " + std::to_string(scales::nudged(steps, at, by)) + "}");
        }
        scales.push_back("{\"why\": " + json_text(one.why) + ", " + scale_json(scale) + ", \"min\": " + exact(scale.min) + ", \"max\": " + exact(scale.max) + ", \"unit\": " + json_text(one.unit) + ", \"ways\": " + list_of(ways, false) +
                         ", \"at_of\": {\"steps\": " + std::to_string(steps) + ", \"values\": " + list_of(steps_of, false) + "}, \"nudged\": {\"steps\": " + std::to_string(steps) + ", \"from\": " + list_of(nudges, false) + "}}");
    }
    for (const auto &[why, scale, min, max] : std::vector<std::tuple<const char *, ValueScale, float, float>>{{"0 has no logarithm", ScaleKind::Log, 0, 100}, {"The first point isn't at 0", {{0.1, 0}, {1, 9}}, 0, 9}, {"The last one isn't at 1", {{0, 0}, {0.9, 9}}, 0, 9}, {"Two are at the same place", {{0, 0}, {0.5, 2}, {0.5, 3}, {1, 9}}, 0, 9},
                                                                                                             {"Two have the same value, so nobody could say which step that is", {{0, 0}, {0.5, 2}, {0.7, 2}, {1, 9}}, 0, 9}, {"One point is no way", {{0, 0}}, 0, 9}}) {
        if (scales::fitted(scale, min, max).kind != ScaleKind::Even) {
            fprintf(stderr, "%s, and it is taken\n", why);
            exit(1);
        }
        refused.push_back("{\"why\": " + json_text(why) + ", " + scale_json(scale) + ", \"min\": " + exact(min) + ", \"max\": " + exact(max) + "}");
    }
    std::ofstream(out + "/scales.json") << "{\"about\": \"arx::scales\", \"tolerance\": 0.00001, \"steps_if_nobody_says\": " << scales::STEPS << ", \"tie\": \"lower\", \"scales\": " << list_of(scales, false) << ", \"not_a_scale\": " << list_of(refused, false) << "}\n";
}

struct WayOf {
    const char *why;
    float min, max, step;
    ValueScale scale;
    int steps;
    std::vector<Mark> marks;
    std::vector<std::pair<float, std::vector<int>>> turned;     // A dial that turns so many steps, several times
    std::vector<float> fingers;                         // Somewhere on the way
    std::vector<float> values;                          // What is lit for these
    int most;                                           // Numbers beside it, at most
};

// How a control in the hand takes hold of a value, by itself: sequences of what is told, and what is so after each. The ones of xlinx's device libraries with a time in them are the business of these
static Texts hands()
{
    struct Told {
        enum What { At, Value, Unknown, How, Lies } what;       // The control is there; the app says a value, that nobody knows it, or another way; or it moves while it may change nothing
        float to = 0;
        TakesHold how = TakesHold::Pickup;
    };
    struct Hand {
        const char *why;
        float min, max, step;
        ValueScale scale;
        int steps;
        std::optional<float> value;
        TakesHold how;
        std::vector<Told> told;
    };
    const auto at = [](float to) { return Told{Told::At, to}; };
    const auto value = [](float to) { return Told{Told::Value, to}; };
    const auto lies = [](float to) { return Told{Told::Lies, to}; };
    const auto how = [](TakesHold to) { return Told{Told::How, 0, to}; };
    const Told unknown = {Told::Unknown};
    using enum TakesHold;
    const std::vector<Hand> all = {
        {"It has the value from where it reaches it or goes past it on. Two places with the value between them are past it", 0, 100, 5, {}, 0, 40, Pickup, {at(10), at(30), at(62), at(45), value(80), at(55), at(85)}},
        {"It has it as soon as it is on the step of the value. Trembling within a step sets nothing", 0, 100, 5, {}, 0, 40, Pickup, {at(40), at(50), at(51), at(49), at(53)}},
        {"At once: 0.02 of its way from where it was when it last held nothing, and never the first place that anybody knows of", 0, 100, 0.5f, {}, 0, 40, Jump, {at(75), at(76), at(74), at(78), at(77), value(20), at(78), at(75)}},
        {"Exactly 0.02 is enough, on a way of any length", -7, 3, 0.1f, {}, 0, 3, Jump, {at(-5), at(-4.9f), at(-4.8f)}},
        {"With `pickup` the place that counts follows the control, so a change of the way counts from now on", 0, 100, 0.5f, {}, 0, 90, Pickup, {at(20), at(50), at(80), how(Jump), at(80.5f), how(Scaled), at(81), how(Pickup), at(60), unknown, at(60.5f), at(65)}},
        {"By a share of the way that is left, with one bend. The same place gives the same value, and at an end the two are together from then on", 0, 100, 0.5f, {}, 0, 25, Scaled, {at(50), at(75), at(25), at(75), at(100), at(50)}},
        {"Taken at an end there is only one side, and the bend stays at that end", 0, 100, 0.5f, {}, 0, 50, Scaled, {at(100), at(90), at(100), at(20), at(0), at(30)}},
        {"Scaled takes hold without a bend where it reaches the value or goes past it", 0, 100, 1, {}, 0, 50, Scaled, {at(49.5f), at(51), at(80)}},
        {"One that holds the value and hears of another way keeps what it has", 0, 100, 0.5f, {}, 0, 25, Scaled, {at(50), at(75), how(Pickup), at(50), at(60)}},
        {"On a scale all of it is of the way, and not of the value", 20, 20000, 1, ScaleKind::Log, 300, 200, Scaled, {at(2000), at(6324.5552f), at(20), at(200)}},
        {"While nobody knows the value it is at once, whichever way it is. The lowest value is told, too, and that it is still unknown is no reason to let go", 0, 100, 0.5f, {}, 0, {}, Pickup, {at(0), at(1), at(50), unknown, at(50.1f), at(51), unknown, at(0), value(0), at(25)}},
        {"What moves while there is nothing that it may change is only remembered, and what it had it has no more", 0, 100, 0.5f, {}, 0, 40, Jump, {at(40), at(45), lies(80), at(81), at(83)}},
        {"Where it lies then on the step of the value it has that", 0, 100, 1, {}, 0, 40, Pickup, {at(20), lies(60), lies(40), at(41), lies(50), at(48), at(41)}},
        {"A value between two steps counts as its nearest one: what comes there has it and leaves it as it is, and the next step sets", 0, 100, 1, {}, 0, 40.25f, Pickup, {at(20), at(39.8f), at(40.4f), at(41), at(40)}},
        {"The same on a scale, and by going past it to that very step", 20, 20000, 1, ScaleKind::Log, 200, 440, Pickup, {at(100), at(432.5437f), at(447.7442f), value(440), at(400), at(600)}},
        {"And with the other ways, where a share of the way can lead to that step as well", 0, 100, 1, {}, 0, 0.25f, Scaled, {at(50), at(48), at(10), at(60)}},
    };
    Texts out;
    for (const Hand &one : all) {
        const Travel way(one.min, one.max, one.step, one.scale, one.steps);
        arx::Pickup hand;
        std::optional<float> now = one.value;
        TakesHold is = one.how;
        Texts steps;
        const auto place = [&] { return now ? exact(*now) : std::string("null"); };
        for (const Told &told : one.told) {
            Json json;
            json.open('{');
            bool sets = false;
            switch (told.what) {
            case Told::At:
                json.add_raw("at", exact(told.to));
                if (hand.moved(way, told.to, now, is)) {
                    const float to = hand.target(way);
                    sets = !now || *now != to;
                    now = to, hand.value_is(way, now);
                }
                break;
            case Told::Value: json.add_raw("value", exact(told.to)), now = told.to, hand.value_is(way, now); break;
            case Told::Unknown: json.add_raw("value", "null"), now = {}, hand.value_is(way, now); break;
            case Told::How: json.add("takes_hold", name_of(told.how)), is = told.how; break;
            case Told::Lies: json.add_raw("only_moved_to", exact(told.to)), hand.lies(way, told.to, now); break;
            }
            const int to = hand.way(way, now, is);
            json.add_raw("is", place()), json.add("sets", sets), json.add("has", hand.has_it()), json.add_raw("shows", to ? to > 0 ? "\"up\"" : "\"down\"" : "null");
            json.close('}');
            steps.push_back(json.out);
        }
        std::string options = "\"min\": " + number(one.min) + ", \"max\": " + number(one.max) + ", \"step\": " + number(one.step);
        options += one.scale.kind == ScaleKind::Unsaid ? "" : ", " + scale_json(one.scale) + ", \"steps\": " + std::to_string(one.steps);
        out.push_back("{\"why\": " + json_text(one.why) + ", \"options\": {" + options + "}, \"value\": " + (one.value ? exact(*one.value) : std::string("null")) + ", \"takes_hold\": \"" + name_of(one.how) + "\", \"told\": " + list_of(steps, false) + "}");
    }
    return out;
}

static void ranges()
{
    const std::vector<WayOf> ways = {
        {"By step, as without any of this", 0, 100, 5, {}, 0, {}, {{40, {1, 1, -3}}, {95, {1, 1}}}, {0, 0.333f, 0.5f, 1}, {0, 25, 100}, 5},
        {"The middle of a pan. A dial stops there, and one more step goes on. Back needs none", -50, 50, 1, {}, 0, {{0, "Middle"}}, {{-2, {1, 1, 1, 1}}, {-2, {2, 1, 1}}, {-2, {5}}, {-2, {2, -1}}, {2, {-2, -1, -1}}, {-50, {200, 1}}}, {0.498f, 0.5f, 0.506f}, {-50, -25, 0, 50}, 4},
        {"A mark that lies between two steps is on the nearest one", 0, 10, 2, {}, 0, {{4.6f, "Four"}, {99}}, {{0, {2, 1, 1}}}, {0.34f}, {4}, 5},
        {"With a scale, marks given by their value or by their step", 20, 20000, 1, ScaleKind::Log, 30, {{440, "A"}, {{}, "Middle", 15}, {{}, "Beyond", 31}}, {{400, {1, 1, 1, 1, 1}}, {20, {40}}}, {0, 0.25f, 0.445f, 0.5f, 1}, {20, 200, 20000}, 6},
        {"A level: silence is far down and isn't lit", 0, 100, 0.5f, {{0, -60}, {0.2, -30}, {0.55, -10}, {0.8, 0}, {1, 6}}, 20, {{0, "0 dB"}}, {{-2, {1, 1, 1}}, {6, {-3, -2}}}, {0.1f, 0.77f, 0.78f, 0.81f}, {-60, -30, 0, 3, 6}, 6},
    };
    Texts all;
    for (const WayOf &one : ways) {
        const Travel way(one.min, one.max, one.step, one.scale, one.steps, one.marks);
        Texts turned, fingers, lights, numbers, marks;
        const auto place = [&](float value) { return "{\"value\": " + exact(value) + (way.scaled() ? ", \"at\": " + std::to_string(way.at(value)) : "") + "}"; };
        for (const auto &[from, turns] : one.turned) {
            Texts steps, gives;
            float now = way.fit(from);
            int leaving = 0;
            const std::string first = place(now);
            for (const int turn : turns) {
                now = way.turned(now, turn, 1, leaving);
                steps.push_back(std::to_string(turn)), gives.push_back(place(now));
            }
            turned.push_back("{\"from\": " + first + ", \"turns\": " + list_of(steps, false) + ", \"gives\": " + list_of(gives, false) + "}");
        }
        for (const float share : one.fingers) {
            fingers.push_back("{\"share\": " + number(share) + ", \"gives\": " + place(way.under(share)) + "}");
        }
        for (const float value : one.values) {
            const auto light = [&](FillFrom fill, const char *name, std::optional<float> from) {
                const float share = way.scaled() ? static_cast<float>(way.at(value)) / static_cast<float>(way.steps()) : way.share(value);
                const Lit is = lit(way, share, fill, from);
                lights.push_back("{\"value\": " + number(value) + ", \"fill\": \"" + name + "\"" + (from ? ", \"fill_from\": " + number(*from) : "") + ", \"from\": " + number(is.from) + ", \"to\": " + number(is.to) + "}");
            };
            light(FillFrom::Zero, "zero", {}), light(FillFrom::Start, "start", {});
            if (!way.marks().empty()) {
                light(FillFrom::Start, "start", *way.marks()[0].value);
            }
        }
        for (const float value : ruled(way, one.most)) {
            numbers.push_back(number(value));
        }
        const auto write_mark = [](const Mark &mark) {
            Json json;
            json.open('{');
            if (mark.value) {
                json.add("value", *mark.value);
            }
            if (mark.at) {
                json.add("at", *mark.at);
            }
            if (!mark.word.empty()) {
                json.add("word", mark.word);
            }
            json.close('}');
            return json.out;
        };
        Texts given;
        for (const Mark &mark : one.marks) {
            given.push_back(write_mark(mark));
        }
        for (const Mark &mark : way.marks()) {
            marks.push_back(write_mark(mark));
        }
        std::string options = "\"min\": " + number(one.min) + ", \"max\": " + number(one.max) + ", \"step\": " + number(one.step);
        options += one.scale.kind == ScaleKind::Unsaid ? "" : ", " + scale_json(one.scale) + ", \"steps\": " + std::to_string(one.steps);
        options += given.empty() ? "" : ", \"marks\": " + list_of(given, false);
        all.push_back("{\"why\": " + json_text(one.why) + ", \"options\": {" + options + "}, \"marks\": " + list_of(marks, false) + ", \"turned\": " + list_of(turned, false) + ", \"under\": " + list_of(fingers, false) + ", \"lit\": " + list_of(lights, false) +
                      ", \"ruled\": {\"most\": " + std::to_string(one.most) + ", \"gives\": " + list_of(numbers, false) + "}}");
    }
    std::ofstream(out + "/ranges.json") << "{\"about\": \"arx::ranges\", \"ways\": " << list_of(all, false) << ", \"touch\": " << number(Pickup::TOUCH) << ", \"hands\": " << list_of(hands(), false) << "}\n";
}

// What a picture has to show, as numbers. test_sixth.hpp holds the pixels of this kit to the same
static void drawn()
{
    Texts horizons, bars;
    for (const auto &[pitch, roll] : std::vector<std::pair<float, float>>{{0, 0}, {8, 14}, {8, -14}, {0, 30}, {0, -30}, {-20, 5}, {20, -5}, {0, 90}, {0, -90}, {10, 180}, {0, 120}, {60, 20}, {-90, 0}}) {
        const motion::Horizon horizon(pitch, roll);
        Texts places;
        for (const auto &[x, y] : std::vector<std::pair<float, float>>{{0, 0}, {0, -0.9f}, {0, 0.9f}, {-0.9f, 0}, {0.9, 0}, {0.6f, -0.6f}, {0.6f, 0.6f}, {-0.6f, 0.6f}, {-0.6f, -0.6f}}) {
            const float below = horizon.below(x, y);
            if (std::fabs(below) > 0.02f) {             // Not on the edge
                places.push_back("{\"x\": " + number(x, 2) + ", \"y\": " + number(y, 2) + ", \"is\": \"" + (below > 0 ? "ground" : "sky") + "\"}");
            }
        }
        const std::optional<float> crosses = horizon.crosses();
        horizons.push_back("{\"pitch\": " + number(pitch) + ", \"roll\": " + number(roll) + ", \"higher_end\": \"" + (horizon.higher_end() > 0 ? "right" : horizon.higher_end() < 0 ? "left" : "neither") + "\", \"crosses\": " + (crosses ? number(*crosses, 4) : "null") + ", \"places\": " + list_of(places, false) + "}");
    }
    for (const auto &[amount, two_sided] : std::vector<std::pair<float, bool>>{{0, false}, {0.4f, false}, {1, false}, {0, true}, {0.5f, true}, {-0.5f, true}, {-1, true}}) {
        const double zero = two_sided ? 0.5 : 0, to = zero + static_cast<double>(amount) * (two_sided ? 0.5 : 1);
        bars.push_back("{\"amount\": " + number(amount) + ", \"two_sided\": " + (two_sided ? "true" : "false") + ", \"from\": " + number(std::min(zero, to)) + ", \"to\": " + number(std::max(zero, to)) + "}");
    }
    // An envelope: what is above and what is below its line, in shares of its picture, to the right and up
    Texts envelopes_of, meters, keys_of;
    for (const float curve : {0.0f, 0.8f, -0.8f}) {
        std::vector<EnvelopeStage> stages = envelopes::adsr(10000, 10000, 0.5f, 10000);
        Json json;
        json.open('[');
        for (EnvelopeStage &one : stages) {
            one.curve = one.time ? curve : 0;
            json.open('{');
            Recorder::write_stage(json, one);
            json.close('}');
        }
        json.close(']');
        const std::vector<envelopes::Span> spans = envelopes::picture_of(stages, Travel(1, 10000, 0.1f, ScaleKind::Log));
        Texts places;
        for (const auto &[x, y] : std::vector<std::pair<float, float>>{{0.05f, 0.5f}, {0.125f, 0.5f}, {0.2f, 0.6f}, {0.2f, 0.95f}, {0.3f, 0.7f}, {0.3f, 0.95f}, {0.45f, 0.6f}, {0.6f, 0.4f}, {0.6f, 0.6f}, {0.8f, 0.25f}, {0.95f, 0.25f}, {0.95f, 0.02f}}) {
            for (size_t i = 0; i < spans.size(); i++) {
                if (x < spans[i].from_x || x >= spans[i].to_x) {
                    continue;
                }
                const float line = spans[i].from_y + (spans[i].to_y - spans[i].from_y) * envelopes::bend((x - spans[i].from_x) / (spans[i].to_x - spans[i].from_x), stages[i].curve);
                if (std::fabs(line - y) > 0.03f) {
                    places.push_back("{\"x\": " + number(x, 3) + ", \"y\": " + number(y, 2) + ", \"is\": \"" + (y < line ? "below" : "above") + "\"}");
                }
            }
        }
        envelopes_of.push_back("{\"stages\": " + json.out + ", \"places\": " + list_of(places, false) + "}");
    }
    // A meter: which part of its way is lit, from its lower or its left end
    for (const auto &[hangs, value] : std::vector<std::pair<bool, float>>{{false, -24}, {false, -18}, {false, 0}, {true, 0}, {true, -6}, {true, -24}}) {
        const double share = (static_cast<double>(value) + 24) / 24;
        meters.push_back("{\"hangs\": " + yes(hangs) + ", \"min\": -24, \"max\": 0, \"scale\": \"even\", \"value\": " + number(value) + ", \"from\": " + number(hangs ? share : 0) + ", \"to\": " + number(hangs ? 1 : share) + "}");
    }
    // Which key is which note: the middle of each, in shares of how wide all are
    {
        lv_obj_t *root = lv_obj_create(nullptr);
        lv_screen_load(root);
        const Ref<Stage> stage = Stage::create(root, {graphite(), Metrics::of(466, 466, true), *fonts, {}});
        const Ref<Keys> board = keys(root, {.from = 60, .to = 71, .least_octave = 0, .most_octave = 0, .width = 420});
        lv_obj_update_layout(root);
        for (int i = 0; i < board->keys(); i++) {
            const Box box = board->stop_box(i);
            keys_of.push_back("{\"note\": " + std::to_string(board->note_at(i)) + ", \"black\": " + yes(musical::is_black(60 + i)) + ", \"middle\": " + number((static_cast<double>(box.x) + static_cast<double>(box.w / 2)) / 420, 2) + "}");
        }
    }
    // Notes that fall: where each is, in shares of how wide and how high it is, from the left and from its lower edge
    Texts falls;
    {
        const musical::Board board(48, 72);
        const std::vector<LaneNote> notes = {{"", 48, 0, 1}, {"", 49, 1, 0.5f}, {"", 60, 2, 1}, {"", 64, 3.5f, 2}, {"", 72, 5, 1}, {"", 80, 1, 1}};
        for (const float time : {0.0f, 0.5f, 2.0f}) {
            Texts each;
            for (const LaneNote &one : notes) {
                const double low = (static_cast<double>(one.at) - static_cast<double>(time)) / 4, high = low + static_cast<double>(one.length) / 4;
                const bool seen = one.note <= board.to() && high > 0 && low < 1;
                each.push_back("{\"note\": " + std::to_string(one.note) + ", \"at\": " + number(one.at) + ", \"length\": " + number(one.length) + (seen ? ", \"middle\": " + number(static_cast<double>(board.middle(one.note)), 4) + ", \"from\": " + number(std::max(0.0, low)) + ", \"to\": " + number(std::min(1.0, high)) : "") + "}");
            }
            falls.push_back("{\"from\": 48, \"to\": 72, \"time\": " + number(time) + ", \"shows\": 4, \"notes\": " + list_of(each, false) + "}");
        }
    }
    std::ofstream(out + "/drawn.json") << "{\"about\": \"drawn\", \"horizon\": " << list_of(horizons, false) << ", \"cell_bar\": " << list_of(bars, false) << ", \"envelope\": " << list_of(envelopes_of, false) << ", \"meter\": " << list_of(meters, false) << ", \"keys\": {\"from\": 60, \"to\": 71, \"each\": " << list_of(keys_of, false) << "}, \"lanes\": " << list_of(falls, false) << "}\n";
}

// Whether the names of a choice fit, on three screens: one that just does and the same with a letter more, no name at all, and a long one that is alone. How wide each is in the font goes along, so that a platform needs none
static void fitting()
{
    struct Kind {
        const char *name;
        const Face &(*face)(const Theme &);
        std::function<bool(const std::vector<Choice> &, const Theme &, int, int)> fits;
        bool icons;
    };
    const auto items = [](const std::vector<Choice> &all) {
        std::vector<std::string> texts;
        for (const Choice &one : all) {
            texts.push_back(one.label);
        }
        return texts;
    };
    const std::vector<Kind> kinds = {
        {"segmented", [](const Theme &t) -> const Face & { return t.fonts.small; }, [](const auto &all, const Theme &t, int width, int) { return Segmented::fits({.choices = all}, t, width); }, true},
        {"bottom_bar", [](const Theme &t) -> const Face & { return t.fonts.small; }, [](const auto &all, const Theme &t, int width, int) { return BottomBar::fits({.choices = all}, t, width); }, true},
        {"tabs", [](const Theme &t) -> const Face & { return t.fonts.text; }, [](const auto &all, const Theme &t, int width, int) { return Tabs::fits({.choices = all}, t, width); }, true},
        {"radio", [](const Theme &t) -> const Face & { return t.fonts.text; }, [](const auto &all, const Theme &t, int width, int height) { return Radio::fits({.choices = all}, t, width, height); }, false},
        {"wheel", [](const Theme &t) -> const Face & { return t.fonts.title; }, [&](const auto &all, const Theme &t, int width, int) { return Wheel::fits({.items = items(all)}, t, width); }, false},
    };
    const Fonts large(sim::font(20), sim::font(26), sim::font(34), sim::font(64)), phone(sim::font(17), sim::font(22), sim::font(28), sim::font(54)), small(sim::font(10), sim::font(13), sim::font(18), sim::font(33));
    const Fonts larger(sim::font(26), sim::font(33), sim::font(42), sim::font(81));
    const auto longest_in = [](const auto &fits, const Fonts &letters) {
        std::vector<Choice> one = {{.label = "M"}};
        while (fits(one, {graphite(), Metrics::of(390, 844, false), letters, {}}, 0, 0)) {
            one[0].label += 'i';
        }
        one[0].label.pop_back();
        return one;
    };
    Texts cases;
    for (const Kind &kind : kinds) {
        // The person's own size of letters: the same names on the same screen, and only how wide they are is another
        const auto with_letters = [&](const Fonts &letters, double times, const std::string &says, const std::vector<Choice> &all, bool wanted) {
            const Theme theme = {graphite(), Metrics::of(390, 844, false), letters, {}};
            if (kind.fits(all, theme, 0, 0) != wanted) {
                fprintf(stderr, "%s: %s It says %d\n", kind.name, says.c_str(), !wanted), exit(1);
            }
            Texts options;
            for (const Choice &one : all) {
                options.push_back("{\"label\": " + json_text(one.label) + ", \"wide\": " + std::to_string(text_width(kind.face(theme), one.label)) + "}");
            }
            char number[16];
            snprintf(number, sizeof(number), "%.4g", times);
            cases.push_back("{\"component\": " + json_text(kind.name) + ", \"says\": " + json_text(says) + ", \"screen\": {\"width\": 390, \"height\": 844, \"round\": false}, \"skin\": \"graphite\", \"letters\": " + number + ", \"options\": " + list_of(options, false) + ", \"fits\": " + yes(wanted) + "}");
        };
        for (const auto &[width, height, round, fonts, skin] : {std::tuple(466, 466, true, &large, "graphite"), {240, 240, true, &small, "bubble"}, {390, 844, false, &phone, "hairline"}}) {
            const Skin &look = skin == std::string("bubble") ? bubble() : skin == std::string("hairline") ? hairline() : graphite();
            const Theme theme = {look, Metrics::of(width, height, round), *fonts, {}};
            const auto add = [&](const std::string &says, const std::vector<Choice> &all, bool wanted, int wide = 0, int high = 0) {
                const bool fits = kind.fits(all, theme, wide, high);
                if (fits != wanted) {
                    fprintf(stderr, "%s on %d: %s It says %d\n", kind.name, width, says.c_str(), fits), exit(1);
                }
                Texts options;
                for (const Choice &one : all) {
                    options.push_back("{\"label\": " + json_text(one.label) + ", \"wide\": " + std::to_string(text_width(kind.face(theme), one.label)) + (one.icon ? ", \"icon\": \"bulb\"" : "") + "}");
                }
                cases.push_back("{\"component\": " + json_text(kind.name) + ", \"says\": " + json_text(says) + ", \"screen\": {\"width\": " + std::to_string(width) + ", \"height\": " + std::to_string(height) + ", \"round\": " + yes(round) + "}, \"skin\": " + json_text(skin) +
                                (wide ? ", \"width\": " + std::to_string(wide) : "") + (high ? ", \"height\": " + std::to_string(high) : "") + ", \"options\": " + list_of(options, false) + ", \"fits\": " + yes(fits) + "}");
            };
            // As long as it can be: letters go on until there is no room, the last ones thin
            const auto longest = [&](std::vector<Choice> all, size_t which, int wide) {
                for (const char letter : {'o', 'i'}) {
                    while (kind.fits(all, theme, wide, 0)) {
                        all[which].label += letter;
                    }
                    all[which].label.pop_back();
                }
                return all;
            };
            const auto more = [](std::vector<Choice> all, size_t which) { return all[which].label += 'i', all; };
            const std::vector<Choice> three = longest({{.label = "Day"}, {.label = "W"}, {.label = "Year"}}, 1, 0), alone = longest({{.label = "M"}}, 0, 0), narrow = longest({{.label = "On"}, {.label = "O"}}, 1, theme.metrics.column() / 2);
            add("The second name just fits.", three, true), add("It has a letter more.", more(three, 1), false);
            add("Alone a name may be long.", alone, true), add("But not a letter longer than there is room.", more(alone, 0), false);
            add("So does it in one that is half as wide.", narrow, true, theme.metrics.column() / 2), add("And not with a letter more.", more(narrow, 1), false, theme.metrics.column() / 2);
            add("A name that is empty takes no room.", {{.label = ""}, {.label = "Off"}}, true);
            if (kind.icons) {
                const std::vector<Choice> with = longest({{.label = "N", .icon = &icons::bulb}, {.label = "Day", .icon = &icons::bulb}}, 0, 0);
                add("With an icon beside or above it a name just fits.", with, true), add("And not with a letter more.", more(with, 0), false);
            }
            if (kind.name == std::string("radio")) {
                const int two = 2 * theme.control(Size::Medium);
                add("Two rows have just the height that they need.", {{.label = "On"}, {.label = "Off"}}, true, 0, two), add("A pixel less.", {{.label = "On"}, {.label = "Off"}}, false, 0, two - 1);
            }
        }
        std::vector<Choice> names = {{.label = "Day"}, {.label = "Week"}, {.label = "Year"}};
        while (kind.fits(names, {graphite(), Metrics::of(390, 844, false), phone, {}}, 0, 0)) {
            names[1].label += 'o';
        }
        names[1].label.pop_back();
        with_letters(phone, 1, "They just fit with the letters that a phone begins with.", names, true), with_letters(larger, 1.5, "The same names don't with letters half as large again.", names, false);
        with_letters(larger, 1.5, "Shorter ones do.", {{.label = "Day"}, {.label = "Year"}}, true);
        if (kind.name == std::string("radio")) {
            const std::vector<Choice> plain = longest_in(kind.fits, phone), icons = {{.label = plain[0].label, .icon = &icons::bulb}};
            const Theme theme = {graphite(), Metrics::of(390, 844, false), phone, {}};
            if (!kind.fits(icons, theme, 0, 0)) {
                fprintf(stderr, "an icon takes room in a radio\n"), exit(1);
            }
            cases.push_back("{\"component\": \"radio\", \"says\": \"An icon isn't drawn in a row of these, so it takes no room.\", \"screen\": {\"width\": 390, \"height\": 844, \"round\": false}, \"skin\": \"graphite\", \"options\": [{\"label\": " + json_text(icons[0].label) + ", \"wide\": " + std::to_string(text_width(phone.text, icons[0].label)) + ", \"icon\": \"bulb\"}], \"fits\": true}");
        }
    }
    std::ofstream(out + "/fits.json") << "{\"about\": \"arx::fits\", \"cases\": " << list_of(cases, false) << "}\n";
}

int main(int count, char **arguments)
{
    if (count < 3) {
        fprintf(stderr, "panel_cases <font> <directory>\n");
        return 2;
    }
    start_cases(arguments);
    steps_and_values();
    ranges();
    drawn();
    fitting();
    return 0;
}
