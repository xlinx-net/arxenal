#pragma once

// A stage for the programs that write the catalogue, and what it says
#include <cmath>
#include <fstream>
#include "recorder.hpp"
#include "sim.hpp"

struct Scene {
    lv_obj_t *root;
    Ref<Stage> stage;
    explicit Scene(const Fonts &fonts, bool dial_turns_only = false, bool no_dial = false)
    {
        lv_obj_t *old = lv_screen_active();
        root = lv_obj_create(nullptr);
        lv_screen_load(root);
        lv_obj_delete(old);
        Metrics metrics = Metrics::of(466, 466, true);
        metrics.dial_turns_only = dial_turns_only;
        metrics = no_dial ? metrics.without_dial() : metrics;
        stage = Stage::create(root, {graphite(), metrics, fonts, {}});
    }
    Registry &registry() { return stage->registry(); }
};

inline const char *name_of(Result result)
{
    const char *key = error_key(result);
    return key ? key + 3 : "done";          // Without "op."
}

inline const char *name_of(Op op)
{
    static const char *const all[] = {"invoke", "set", "flip", "nudge", "move", "select", "focus", "blur", "confirm", "choose"};
    return all[static_cast<size_t>(op)];
}

// What belongs to an operation, as others send it, without its id, op and key
inline void write_given(Json &to, const Operation &operation)
{
    const auto number = [&](const char *name, const Whole &value) {
        to.key(name);
        value.is_one() ? to.value(static_cast<int>(value)) : to.value("nan");
    };
    if (operation.op == Op::Nudge || operation.op == Op::Move) {
        number("delta", operation.delta);
    }
    if (operation.op == Op::Focus && !(operation.index.is_one() && operation.index == -1)) {
        number("index", operation.index);
    }
    if (operation.at) {
        number("at", *operation.at);
    }
    if (operation.none && operation.option.empty()) {
        to.add("option", "");
    }
    if (operation.op == Op::Set && operation.option.empty() && !operation.none && (operation.value.is_there() || !operation.at)) {
        to.key("value");
        const float value = operation.value;
        std::isfinite(value) ? to.value(value) : to.value(std::isnan(value) ? "nan" : "infinity");
    }
    if (!operation.option.empty()) {
        to.add("option", operation.option);
    }
    if (operation.on) {
        to.add("on", *operation.on);
    }
}

// What xlinx's documents have no place for, as state of one affordance
inline void write_more(Json &to, const Affordance &one)
{
    to.open('{');
    if (!one.why_disabled.empty()) {
        to.add("why", one.why_disabled);
    }
    if (one.required) {
        to.add("required", true);
    }
    if (one.changed) {
        to.add("changed", true);
    }
    if (one.why_not) {
        to.add("why_not", one.why_not.id);
    }
    if (!one.now.empty()) {
        to.add("now", one.now);
    }
    if (const char *confirm = arx::name_of(one.confirm)) {
        to.add("confirm", confirm);
    }
    if (!one.read_first.empty()) {
        to.add("read_first", one.read_first);
    }
    if (one.held) {
        to.add("held", true);
    }
    if (one.learning) {
        to.add("learning", true);
    }
    if (!one.assigned.empty()) {
        to.add("assigned", one.assigned);
    }
    if (!one.together.empty()) {
        to.add("together", one.together);
    }
    if (one.sprung) {
        to.add("sprung", true);
    }
    if (one.control) {
        to.add("control", *one.control);
    }
    if (one.steps) {
        write_scale(to, one.scale);
    }
    std::vector<std::string> chosen;
    for (const Item &item : one.items) {
        if (item.chosen && !is_choice(one)) {       // A choice says it in its state
            chosen.push_back(item.id);
        }
    }
    if (!chosen.empty()) {
        to.add("chosen", chosen);
    }
    to.close('}');
}

// What it offers to others, as far as the cases have it: the list of the document, with what a registry knows besides
inline void write_offers(Json &to, const Registry &registry, bool says_chosen)
{
    to.key("offers");
    to.open('[');
    for (const Affordance &one : registry.list()) {
        to.open('{');
        to.add("id", one.id), to.add("kind", kind_of(one)), to.add("label", one.label);
        if (!one.enabled) {
            to.add("enabled", false);
        }
        if (!one.why_disabled.empty()) {
            to.add("why", one.why_disabled);
        }
        if (one.why_not) {
            to.add("why_not", one.why_not.id);
        }
        if (one.changed) {
            to.add("changed", true);
        }
        if (!one.now.empty()) {
            to.add("now", one.now);
        }
        if (const char *confirm = arx::name_of(one.confirm)) {
            to.add("confirm", confirm);
        }
        if (!one.read_first.empty()) {
            to.add("read_first", one.read_first);
        }
        if (one.learning) {
            to.add("learning", true);
        }
        if (!one.assigned.empty()) {
            to.add("assigned", one.assigned);
        }
        if (one.control) {
            to.add("control", *one.control);
        }
        if (one.held) {
            to.add("held", true);
        }
        if (one.passing) {
            to.add("passing", true);
        }
        if (one.kind == Kind::Toggle) {
            one.unknown ? to.add_raw("on", "null") : to.add("on", one.on);
            if (one.standard_on) {
                to.add("default", *one.standard_on);
            }
        } else if (one.kind == Kind::Range) {
            one.unknown ? to.add_raw("value", "null") : to.add("value", one.value);
            to.add("min", one.min), to.add("max", one.max);
            if (one.steps) {
                to.add("steps", one.steps), one.unknown ? to.add_raw("at", "null") : to.add("at", one.at);
            }
            if (one.standard) {
                to.add("default", *one.standard);
            }
            if (one.says) {
                to.add("says", *one.says);
            }
            if (one.must_reach) {
                to.add("takes_hold", "pickup");
            }
        } else if (one.kind == Kind::Reading) {
            one.unknown ? to.add_raw("value", "null") : one.text.empty() ? to.add("value", one.value) : to.add("value", one.text);
            if (!one.unit.empty()) {
                to.add("unit", one.unit);
            }
        } else if (one.kind == Kind::List) {
            std::vector<std::string> items;
            for (const Item &item : one.items) {
                items.push_back(item.id);
            }
            to.add("items", items);
            std::vector<std::string> chosen;
            for (const Item &item : one.items) {
                if (item.chosen && !is_choice(one)) {
                    chosen.push_back(item.id);
                }
            }
            if (says_chosen && !chosen.empty()) {
                to.add("chosen", chosen);
            }
            if (!one.standard_item.empty()) {
                to.add("default", one.standard_item);
            }
            for (const Item &item : one.items) {
                if (item.chosen && is_choice(one)) {
                    to.add("selected", item.id);
                }
            }
            to.key("focused");
            to.out += one.focused >= 0 ? std::to_string(one.focused) : "null";
        }
        to.close('}');
    }
    to.close(']');
}
