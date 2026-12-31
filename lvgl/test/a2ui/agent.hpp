#pragma once

// An agent for the tests: it does what the catalogue's cases for A2UI say, and tells what came of it in their form
#include <map>
#include "../../src/a2ui_engine.hpp"
#include "../../src/a2ui_words.hpp"
#include "../scenes.hpp"
#include "arxenal/a2ui.hpp"

namespace arx::a2ui {
struct Probe {
    static Engine &engine(Renderer &renderer) { return *renderer._engine; }
};
} // namespace arx::a2ui

using JsonKind = JsonValue::Kind;

inline JsonValue read_file(const std::string &path)
{
    std::ifstream file(path);
    const JsonRead read = read_json({std::istreambuf_iterator<char>(file), {}}, 200);
    if (!read.error.empty() || read.value.is(JsonKind::Null)) {
        fprintf(stderr, "%s: %s\n", path.c_str(), read.error.c_str());
        exit(1);
    }
    return read.value;
}

// Where the two differ, or nothing. Numbers that aren't whole may be a thousandth apart: README.md of the catalogue. Keys in any order
inline std::string difference(const JsonValue &is, const JsonValue &wanted, const std::string &path = "")
{
    const auto here = [&] { return path + ": " + a2ui::compact(is).substr(0, 300) + "\n        wanted " + a2ui::compact(wanted).substr(0, 300); };
    if (is.is(JsonKind::Number) && wanted.is(JsonKind::Number)) {
        const bool whole = wanted.number == std::floor(wanted.number);
        return std::fabs(is.number - wanted.number) <= (whole ? 0 : std::max(0.001, std::fabs(wanted.number) / 1000)) ? "" : here();
    }
    if (is.kind != wanted.kind || is.on != wanted.on || is.text != wanted.text || is.items.size() != wanted.items.size()) {
        return here();
    }
    for (size_t i = 0; i < is.items.size(); i++) {
        if (const std::string inside = difference(is.items[i], wanted.items[i], path + "/" + std::to_string(i)); !inside.empty()) {
            return inside;
        }
    }
    for (const auto &[key, one] : wanted.members) {
        const JsonValue *there = is.find(key);
        const std::string inside = there ? difference(*there, one, path + "/" + key) : path + ": has no " + key + ", wanted " + a2ui::compact(one).substr(0, 300);
        if (!inside.empty()) {
            return inside;
        }
    }
    for (const auto &[key, one] : is.members) {
        if (!wanted.find(key)) {
            return path + ": has " + key + ", which isn't wanted: " + a2ui::compact(one).substr(0, 300);
        }
    }
    return "";
}

class Agent {
public:
    // `limits`: those of the contract for a browser, unless a test is about others
    static a2ui::Limits contract()
    {
        a2ui::Limits limits;
        limits.surfaces = 16, limits.components = limits.drawn = limits.items = 1000, limits.depth = 50, limits.text = 10000, limits.values = 20000, limits.message_depth = 100, limits.message_values = 100000;
        limits.index = 10000, limits.errors = 20, limits.matched = 4096, limits.message_bytes = limits.surface_bytes = 16 * 1024 * 1024;
        return limits;
    }

    Agent(const Fonts &fonts, const JsonValue *app = nullptr, a2ui::Limits limits = {}, int size = 466) : _fonts(fonts), _size(size)
    {
        lv_obj_t *old = lv_screen_active();
        screen = lv_obj_create(nullptr);
        lv_screen_load(screen);
        lv_obj_delete(old);
        a2ui::App all;
        if (const JsonValue *wanted = app ? app->find("limits") : nullptr) {
            const std::pair<const char *, int *> names[] = {{"surfaces", &limits.surfaces}, {"components", &limits.components}, {"drawn", &limits.drawn}, {"depth", &limits.depth}, {"items", &limits.items}, {"text", &limits.text}, {"values", &limits.values},
                                                            {"message_depth", &limits.message_depth}, {"message_values", &limits.message_values}, {"index", &limits.index}, {"errors", &limits.errors}, {"pattern", &limits.pattern}, {"matched", &limits.matched}};
            for (const auto &[name, to] : names) {
                const JsonValue *one = wanted->find(name);
                *to = one ? static_cast<int>(one->number) : *to;
            }
        }
        all.limits = limits;
        all.now = [] { return int64_t{1798545600000}; };       // 2026-12-29T12:00:00.000Z
        all.send = [this](const std::string &message, const std::string &data) {
            JsonValue one = JsonValue::object();
            one.add("message", read_json(message, 200).value);
            if (!data.empty()) {
                one.add("data_model", read_json(data, 200).value);
            }
            sent.items.push_back(one);
            if (told) {
                told(one);
            }
        };
        std::vector<std::string> pictures;
        for (const JsonValue &one : app && app->find("pictures") ? app->find("pictures")->items : std::vector<JsonValue>()) {
            pictures.push_back(one.text);
        }
        all.allows_picture = [pictures](const std::string &address) { return std::any_of(pictures.begin(), pictures.end(), [&](const std::string &one) { return address.compare(0, one.size(), one) == 0; }); };
        all.picture = [](const std::string &) { return &PICTURE; };
        if (const JsonValue *opens = app ? app->find("opens_links") : nullptr; opens && opens->on) {
            all.open_url = [this](const std::string &address) { opened.items.push_back(address); };
        }
        renderer = std::make_unique<a2ui::Renderer>(std::move(all));
    }
    ~Agent() { views.clear(); }

    a2ui::Engine &engine() { return a2ui::Probe::engine(*renderer); }
    Stage &stage(const std::string &id)
    {
        Stage *found = views.count(id) ? views.at(id)->stage() : nullptr;
        if (!found) {
            fprintf(stderr, "no surface %s\n", id.c_str());
            exit(1);
        }
        return *found;
    }
    void send(const JsonValue &message)
    {
        for (const JsonValue &one : message.is(JsonKind::List) ? message.items : std::vector<JsonValue>{message}) {
            renderer->receive(a2ui::compact(one));
            follow();
        }
    }
    void send(const char *message) { send(std::string(message)); }
    void send(const std::string &message) { send(read_json(message, 200).value); }

    // By its id in A2UI, with what it has after that
    const a2ui::Entry *entry(const std::string &surface, const std::string &id)
    {
        _kept = engine().drawn(surface).entries;
        const std::function<const a2ui::Entry *(const a2ui::Entries &)> look = [&](const a2ui::Entries &all) -> const a2ui::Entry * {
            for (const a2ui::Entry &one : all) {
                std::string key = one.teller.key;
                std::replace(key.begin(), key.end(), '/', '-'), std::replace(key.begin(), key.end(), '#', '-');
                const a2ui::Entry *found = key == id ? &one : look(one.children);
                for (size_t i = 0; !found && i < one.pages.size(); i++) {
                    found = look(one.pages[i].children);
                }
                if (found) {
                    return found;
                }
            }
            return nullptr;
        };
        return _kept ? look(*_kept) : nullptr;
    }

    // Does it, and gives what an operation answered
    std::string act(const JsonValue &what)
    {
        const std::string on = what.find("on")->text;
        Stage &stage = this->stage(on);
        if (const JsonValue *operate = what.find("operate")) {
            Operation one;
            const auto field = [&](const char *name) { return operate->find(name); };
            static const char *const NAMES[] = {"invoke", "set", "flip", "nudge", "move", "select", "focus", "blur", "confirm", "choose"};
            one.op = static_cast<Op>(std::find(std::begin(NAMES), std::end(NAMES), field("op")->text) - std::begin(NAMES));
            if (const JsonValue *value = field("value")) {
                one.value = static_cast<float>(value->number);
            }
            if (const JsonValue *delta = field("delta")) {
                one.delta = delta->number;
            }
            if (const JsonValue *index = field("index")) {
                one.index = index->number;
            }
            if (const JsonValue *on_or_off = field("on")) {
                one.on = on_or_off->on;
            }
            if (const JsonValue *option = field("option")) {
                one.option = option->text, one.none = option->text.empty();         // One that is there and is empty says that there is none
            }
            if (const JsonValue *key = field("key")) {
                one.key = _keys.count(key->text) ? _keys.at(key->text) : "unknown";
            }
            return name_of(static_cast<Result>(stage.registry().operate(field("id")->text, one)));
        }
        if (const JsonValue *tell = what.find("tell")) {
            const a2ui::Entry *one = entry(on, tell->find("id")->text);
            if (!one) {
                return "no component " + tell->find("id")->text;
            }
            const a2ui::Teller teller = one->teller;
            engine().tell(teller, tell->find("call")->text, *tell->find("with"));
        } else if (what.find("press")) {
            stage.press();
        } else if (const JsonValue *turn = what.find("turn")) {
            stage.turn(static_cast<int>(turn->number));
        } else if (const JsonValue *key = what.find("remember_key")) {
            _keys[key->text] = stage.registry().key();
        }
        return "";
    }

    // A step of a case, and all that it may say of what came of it
    JsonValue step(const JsonValue &step)
    {
        sent = opened = JsonValue::list();
        JsonValue all = JsonValue::object();
        if (const JsonValue *message = step.find("send")) {
            send(*message);
        }
        if (const JsonValue *what = step.find("do")) {
            const std::string gives = act(*what);
            if (!gives.empty()) {
                all.add("gives", gives);
            }
        }
        follow();
        sim::run(30);
        JsonValue another = JsonValue::list(), shows = JsonValue::object(), offers = JsonValue::object();
        std::map<std::string, std::string> keys;
        for (const std::string &id : renderer->surfaces()) {
            keys[id] = stage(id).registry().key();
            if (_before.count(id) && _before.at(id) != keys[id]) {
                another.items.push_back(id);
            }
            _before[id] = keys[id];
            shows.add(id, read_json(renderer->shown(id), 400).value);
            Json to;
            to.open('{');
            write_offers(to, stage(id).registry(), true);
            to.close('}');
            offers.add(id, *read_json(to.out, 100).value.find("offers"));
        }
        all.add("sends", sent).add("opened", opened).add("another_key", another).add("shows", shows).add("offers", offers);
        return all;
    }

    // A view for each surface that there is
    void follow()
    {
        for (const std::string &id : renderer->surfaces()) {
            if (!views.count(id)) {
                Metrics metrics = Metrics::of(_size, _size, true);
                metrics.animate = false;
                views[id] = std::make_unique<a2ui::View>(*renderer, id, screen, Theme{graphite(), metrics, _fonts, {}});
            }
        }
    }

    static inline const lv_image_dsc_t PICTURE = {};
    lv_obj_t *screen;
    JsonValue sent = JsonValue::list(), opened = JsonValue::list();
    std::function<void(const JsonValue &)> told{};
    std::unique_ptr<a2ui::Renderer> renderer;
    std::map<std::string, std::unique_ptr<a2ui::View>> views;

private:
    const Fonts &_fonts;
    const int _size;
    std::shared_ptr<const a2ui::Entries> _kept;
    std::map<std::string, std::string> _keys, _before;
};
