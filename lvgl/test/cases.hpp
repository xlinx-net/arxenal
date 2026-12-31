#pragma once

// What the programs that write the catalogue's cases for components with rules share. What is given is by hand, and what comes of it is what the
// components do. They end with an error if a text isn't what its list says.
#include <cstdlib>
#include <fstream>
#include <functional>
#include "arxenal/arxenal.hpp"
#include "sim.hpp"

using namespace arx;

static std::string json_text(const std::string &text)
{
    std::string out = "\"";
    for (const char letter : text) {
        if (letter == '\n' || letter == '\t') {
            out += letter == '\n' ? "\\n" : "\\t";
            continue;
        }
        out += letter == '"' || letter == '\\' ? "\\" : "";
        out += letter;
    }
    return out + "\"";
}

static std::string list_of(const std::vector<std::string> &all, bool quote = true)
{
    std::string out = "[";
    for (const std::string &one : all) {
        out += (out.size() > 1 ? ", " : "") + (quote ? json_text(one) : one);
    }
    return out + "]";
}

static constexpr int PRESS = 1000000;
struct Dialled {
    std::string start;
    std::vector<int> steps;     // PRESS, or how far it is turned
};
using Texts = std::vector<std::string>;

static const Fonts *fonts;

// How one component is made and used. A new one for each case.
template <class T> struct Way {
    std::string options;                                    // As JSON. Empty: none
    std::function<Ref<T>(lv_obj_t *)> make;
    std::function<bool(T &, const std::string &)> set;
    std::function<std::string(T &)> value;
    std::function<std::string(T &)> shows;
};

template <class T, class Use> [[maybe_unused]] static void with(const Way<T> &way, Use use)
{
    lv_obj_t *old = lv_screen_active();
    lv_obj_t *root = lv_obj_create(nullptr);
    lv_screen_load(root);
    lv_obj_delete(old);
    const Ref<Stage> stage = Stage::create(root, {graphite(), Metrics::of(466, 466, true), *fonts, {}});
    lv_obj_t *in = in_a_column(root);
    lv_obj_set_width(in, 354);
    const Ref<T> one = way.make(in);
    button(in, {.label = "Next"});          // So that the dial has somewhere else to go
    use(*one, *stage);
}

// A value that isn't one, and the id of the reason
[[maybe_unused]] static std::string wrong_text(const std::string &text, const Reason &why)
{
    if (!why) {
        fprintf(stderr, "\"%s\" is refused without a reason\n", text.c_str());
        exit(1);
    }
    return "{\"value\": " + json_text(text) + ", \"why\": " + json_text(why.id) + "}";
}

template <class T> static std::string cases_of(const Way<T> &way, const Texts &valid, const Texts &invalid, const Texts &shown, const std::vector<Dialled> &dial)
{
    std::vector<std::string> shows, turns, wrong;
    for (const bool wanted : {true, false}) {
        for (const std::string &text : wanted ? valid : invalid) {
            with(way, [&](T &one, Stage &) {
                const std::string before = way.value(one);
                const bool is = way.set(one, text);
                if (is != wanted || (!is && way.value(one) != before)) {
                    fprintf(stderr, "\"%s\" is %s, unlike its list says\n", text.c_str(), is ? "valid" : "invalid");
                    exit(1);
                }
                if constexpr (requires { one.why_not(text); }) {
                    if (is && one.why_not(text)) {
                        fprintf(stderr, "\"%s\" is taken, and has a reason not to be\n", text.c_str());
                        exit(1);
                    }
                    if (!is) {
                        wrong.push_back(wrong_text(text, one.why_not(text)));
                    }
                }
            });
        }
    }
    const auto start = [&](T &one, const std::string &text) {
        if (!way.set(one, text)) {
            fprintf(stderr, "\"%s\" isn't valid, so nothing can start with it\n", text.c_str());
            exit(1);
        }
    };
    for (const std::string &text : shown) {
        with(way, [&](T &one, Stage &) {
            start(one, text);
            shows.push_back("{\"value\": " + json_text(text) + ", \"shows\": " + json_text(way.shows(one)) + "}");
        });
    }
    for (const Dialled &each : dial) {
        with(way, [&](T &one, Stage &stage) {
            start(one, each.start);
            stage.turn_to(&one, 0);
            Texts steps;
            for (const int step : each.steps) {
                step == PRESS ? stage.press() : stage.turn(step);
                steps.push_back(step == PRESS ? "{\"press\": true}" : "{\"turn\": " + std::to_string(step) + "}");
            }
            turns.push_back("{\"start\": " + json_text(each.start) + ", \"steps\": " + list_of(steps, false) + ", \"value\": " + json_text(way.value(one)) + "}");
        });
    }
    return (way.options.empty() ? "" : "\"options\": " + way.options + ", ") + "\"valid\": " + list_of(valid) + ", \"invalid\": " + list_of(wrong, false) +
           ", \"shown\": " + list_of(shows, false) + ", \"dial\": " + list_of(turns, false);
}

// What a keyboard that is really there makes of a field. `at`: the place that the dial is on before, from 0
struct Key {
    enum { Type, Backspace, Paste } what;
    std::string text{};
    int times = 1;
};
struct Typed {
    std::string start;
    int at;
    std::vector<Key> keys;
};

// `heard`: what on_done is told, for who has that
template <class T> static std::string typing_of(const Way<T> &way, const std::vector<Typed> &all, Texts *heard = nullptr)
{
    Texts each;
    for (const Typed &one : all) {
        with(way, [&](T &field, Stage &stage) {
            field.hold_value(one.start);
            stage.focus(&field, one.at, true);
            if (heard) {
                heard->clear();
            }
            Texts keys;
            for (const Key &key : one.keys) {
                for (int i = 0; key.what == Key::Type && i < letters::count(key.text); i++) {
                    field.enter(letters::at(key.text, i));
                }
                for (int i = 0; key.what == Key::Backspace && i < key.times; i++) {
                    field.erase();
                }
                if (key.what == Key::Paste) {
                    field.paste(key.text);
                }
                keys.push_back(key.what == Key::Type ? "{\"type\": " + json_text(key.text) + "}" : key.what == Key::Paste ? "{\"paste\": " + json_text(key.text) + "}" : "{\"backspace\": " + std::to_string(key.times) + "}");
            }
            if (stage.focused() != &field || !stage.held()) {
                fprintf(stderr, "a field that somebody types into isn't held\n");
                exit(1);
            }
            each.push_back("{\"start\": " + json_text(one.start) + ", \"at\": " + std::to_string(one.at) + ", \"keys\": " + list_of(keys, false) + ", \"value\": " + json_text(way.value(field)) + ", \"on\": " + std::to_string(stage.focused_stop()) +
                           (heard ? ", \"done\": " + list_of(*heard) : "") + (field.refused() ? ", \"why\": " + json_text(field.refused().id) : "") + "}");
        });
    }
    return ", \"typing\": " + list_of(each, false);
}

// What an app says is in it: what is in it then, and why that won't do
template <class T> static std::string holds_of(const Way<T> &way, const std::string &before, const Texts &all)
{
    Texts each;
    for (const std::string &text : all) {
        with(way, [&](T &one, Stage &) {
            one.hold_value(before);
            one.hold_value(text);
            const Reason why = one.why_not();
            each.push_back("{\"before\": " + json_text(before) + ", \"value\": " + json_text(text) + ", \"has\": " + json_text(way.value(one)) + (why ? ", \"why\": " + json_text(why.id) : "") + "}");
        });
    }
    return ", \"holds\": " + list_of(each, false);
}

// What stands across from its label. `at`: where the dial is, or -1 for elsewhere
struct Beside {
    std::string value;
    int at = -1;
};
template <class T> static std::string asides_of(const Way<T> &way, const std::vector<Beside> &all)
{
    Texts each;
    for (const Beside &beside : all) {
        with(way, [&](T &one, Stage &stage) {
            one.hold_value(beside.value);
            if (beside.at >= 0) {
                stage.turn_to(&one, beside.at);
            }
            each.push_back("{\"value\": " + json_text(beside.value) + (beside.at < 0 ? "" : ", \"on\": " + std::to_string(beside.at)) + (way.options.empty() ? "" : ", \"options\": " + way.options) + ", \"words\": " + json_text(one.aside_words()) + "}");
        });
    }
    return ", \"asides\": " + list_of(each, false);
}

static std::string out;
[[maybe_unused]] static void write(const char *name, const std::string &cases, const Texts &with = {}, const Texts &says = {})
{
    std::string all = "{\"component\": " + json_text(name) + ", " + cases;
    all += with.empty() ? "" : ", \"with\": " + list_of(with, false);
    all += says.empty() ? "" : ", \"says\": " + list_of(says, false);
    std::ofstream(out + "/" + name + ".json") << all << "}\n";
}

// What methods give for a value
template <class T> static std::string said(const Way<T> &way, const std::string &text, const std::function<std::string(T &)> &fields)
{
    std::string all;
    with(way, [&](T &one, Stage &) {
        if (!way.set(one, text)) {
            exit(1);
        }
        all = "{\"value\": " + json_text(text) + ", " + fields(one) + "}";
    });
    return all;
}

[[maybe_unused]] static std::string yes(bool is)
{
    return is ? "true" : "false";
}

// What `program font directory` begins with
static void start_cases(char **arguments)
{
    sim::start(466, 466, arguments[1]);
    static const Fonts all(sim::font(20), sim::font(26), sim::font(34), sim::font(64));
    fonts = &all;
    out = arguments[2];
}
