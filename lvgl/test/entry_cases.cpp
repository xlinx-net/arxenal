// Writes the catalogue's cases for text and codes: run.sh entry_cases
#include <optional>
#include <tuple>
#include <type_traits>
#include "cases.hpp"

static const char *const LAYOUTS[] = {"text", "email", "url", "number", "hex", "digits"};

static std::string steps_text(const std::vector<int> &steps)
{
    Texts all;
    for (const int step : steps) {
        all.push_back(step == PRESS ? "{\"press\": true}" : "{\"turn\": " + std::to_string(step) + "}");
    }
    return list_of(all, false);
}

// What on_done is told while the dial does this. `make` gets what is told
template <class T> static Texts dones(const std::function<Ref<T>(lv_obj_t *, Texts &)> &make, const std::vector<Dialled> &dial)
{
    Texts all;
    for (const Dialled &each : dial) {
        Texts told;
        Way<T> way;
        way.make = [&](lv_obj_t *in) { return make(in, told); };
        with(way, [&](T &one, Stage &stage) {
            if (!one.set_value(each.start)) {
                exit(1);
            }
            stage.turn_to(&one, 0);
            for (const int step : each.steps) {
                step == PRESS ? stage.press() : stage.turn(step);
            }
            all.push_back("{\"start\": " + json_text(each.start) + ", \"steps\": " + steps_text(each.steps) + ", \"value\": " + json_text(one.value()) + ", \"done\": " + list_of(told) + "}");
        });
    }
    return all;
}

// Letters as code points: counting, taking away, and the wheel
static void arithmetic()
{
    Texts says, wheel, found;
    for (const char *text : {"", "abc", "Zo\xC3\xAB", "\xF0\x9F\x99\x82", "a\xF0\x9F\x99\x82" "b\xC3\xA9", "e\xCC\x81"}) {
        Texts each;
        for (int i = 0; i < letters::count(text); i++) {
            each.push_back(letters::at(text, i));
        }
        says.push_back("{\"text\": " + json_text(text) + ", \"count\": " + std::to_string(letters::count(text)) + ", \"letters\": " + list_of(each) + ", \"without_last\": " + json_text(letters::remove(text, letters::count(text) - 1)) + "}");
    }
    const struct {
        const char *text;
        int place, steps, most;
    } turns[] = {{"ab", 0, 1, 9}, {"ab", 0, -1, 9}, {"ab", 1, 1, 9}, {"ab", 1, 2, 9}, {"ab", 1, 3, 9}, {"ab", 2, 1, 9}, {"ab", 2, -1, 9}, {"ab", 2, 4, 9}, {"", 0, 1, 9}, {"ab", 2, 1, 2}, {"xb", 0, 1, 9}, {"xb", 0, -1, 9}, {"ax", 1, -1, 9}, {"a\xF0\x9F\x99\x82", 1, 1, 9}};
    for (const auto &one : turns) {
        wheel.push_back("{\"text\": " + json_text(one.text) + ", \"place\": " + std::to_string(one.place) + ", \"steps\": " + std::to_string(one.steps) + ", \"most\": " + std::to_string(one.most) + ", \"gives\": " + json_text(letters::turned(one.text, one.place, one.steps, "abc", one.most)) + "}");
    }
    for (const auto &[text, wanted] : std::vector<std::pair<const char *, const char *>>{{"Living room", "ROOM liv"}, {"Living room", "room x"}, {"Living room", ""}, {"Living room", "  "}, {"Caf\xC3\xA9", "f\xC3\xA9"}, {"Caf\xC3\xA9", "\xC3\x89"}, {"", "a"}}) {
        found.push_back("{\"text\": " + json_text(text) + ", \"wanted\": " + json_text(wanted) + ", \"found\": " + yes(letters::found(text, wanted)) + "}");
    }
    std::ofstream(out + "/letters.json") << "{\"about\": \"arx::letters\", \"says\": " << list_of(says, false) << ", \"wheel\": \"abc\", \"turned\": " << list_of(wheel, false) << ", \"found\": " << list_of(found, false) << "}\n";
}

static void keys()
{
    static const std::pair<const char *, KeyShape> shapes[] = {{"wide", KeyShape::Wide}, {"round", KeyShape::Round}, {"tiny", KeyShape::Tiny}};
    static const std::pair<const char *, KeyPage> pages[] = {{"letters", KeyPage::Letters}, {"numbers", KeyPage::Numbers}, {"signs", KeyPage::Signs}};
    static const char *const names[] = {"", "shift", "delete", "page", "done"};
    Texts layouts, types;
    for (int i = 0; i < 6; i++) {
        const auto layout = static_cast<KeyLayout>(i);
        Texts shown;
        for (const auto &[shape, of] : shapes) {
            Texts each;
            for (const auto &[page, now] : pages) {
                if (now != KeyPage::Letters && !has_pages(layout)) {
                    continue;
                }
                Texts rows;
                for (const KeyRow &row : keys_of(layout, now, of)) {
                    Texts ids;
                    for (const KeyCap &key : row.keys) {
                        ids.push_back(key.does != KeyCap::Does::Type ? names[static_cast<int>(key.does)] : key.text == " " ? "space" : key.text);
                    }
                    rows.push_back(list_of(ids));
                }
                each.push_back(json_text(page) + ": " + list_of(rows, false));
            }
            std::string all;
            for (const std::string &page : each) {
                all += (all.empty() ? "" : ", ") + page;
            }
            shown.push_back(json_text(shape) + ": {" + all + "}");
        }
        layouts.push_back("{\"layout\": " + json_text(LAYOUTS[i]) + ", " + shown[0] + ", " + shown[1] + ", " + shown[2] + ", \"wheel\": " + json_text(wheel_of(layout)) + "}");
    }
    // What pressing keys types, by their ids
    for (const Texts &pressed : std::vector<Texts>{{"a", "b"}, {"shift", "A", "a"}, {"shift", "shift", "A", "B", "shift", "a"}, {"page", "1", "page", "#", "page", "a"}, {"shift", "page", "1", "page", "page", "a"}, {"space", "delete"}}) {
        Texts typed;
        Way<Keyboard> way;
        way.make = [&](lv_obj_t *in) { return keyboard(in, {.on_key = [&](const std::string &key) { typed.push_back(key); }}); };
        with(way, [&](Keyboard &one, Stage &stage) {
            for (const std::string &key : pressed) {
                if (stage.registry().operate(one.id(), {.op = Op::Select, .option = key}) != Result::Done) {
                    fprintf(stderr, "there is no key %s\n", key.c_str());
                    exit(1);
                }
            }
        });
        types.push_back("{\"keys\": " + list_of(pressed) + ", \"typed\": " + list_of(typed) + "}");
    }
    write("keyboard", "\"layouts\": " + list_of(layouts, false), {}, types);
}

static void text()
{
    const auto way = [](const char *options, TextFieldOptions given) {
        return Way<TextField>{options, [given](lv_obj_t *in) { return text_field(in, given); }, [](TextField &one, const std::string &text) { return one.set_value(text); }, [](TextField &one) { return one.value(); }, [](TextField &one) { return one.value(); }};
    };
    const std::string plain = cases_of(way("", {}), {"", "a", " ", "Zo\xC3\xAB", "\xF0\x9F\x99\x82", "\"\\"}, {"a\nb", "a\tb"}, {"Zo\xC3\xAB"},
                                       {{"ab", {PRESS, 1}}, {"ab", {1, PRESS, -2}}, {"ab", {1, PRESS, 3}}, {"ab", {2, PRESS, 1}}, {"ab", {2, PRESS, -1}}, {"", {PRESS, 8, PRESS, 1, PRESS, 9}}, {"Zo\xC3\xAB", {2, PRESS, 1}}, {"Zo\xC3\xAB", {2, PRESS, -1}},
                                        {"a\xF0\x9F\x99\x82", {2, PRESS, 2}}, {"ab", {3, PRESS, 1}}}) + typing_of(way("", {}), {{"ab", 1, {{Key::Paste, "xy"}}}, {"ab", 2, {{Key::Paste, " x y\n"}}}, {"", 0, {{Key::Paste, "Zo\xC3\xAB"}}}, {"ab", 1, {{Key::Paste, "x\ty"}}}, {"ab", 1, {{Key::Paste, " "}}}}) + holds_of(way("", {}), "Ada", {"Zo\xC3\xAB", "a\tb", ""});
    const Texts done = dones<TextField>([](lv_obj_t *in, Texts &told) { return text_field(in, {.on_done = [&told](const std::string &text) { told.push_back(text); }}); },
                                        {{"ab", {2, PRESS, PRESS}}, {"ab", {2, PRESS, 1, PRESS}}, {"ab", {2, PRESS, 1, PRESS, 1, PRESS, PRESS}}, {"ab", {PRESS, PRESS}}, {"", {PRESS, PRESS}}});
    write("text_field", plain, {"{" + cases_of(way("{\"max_length\": 3}", {.max_length = 3}), {"abc", "\xC3\xA9\xC3\xA9\xC3\xA9"}, {"abcd"}, {}, {{"abc", {3, PRESS, 1}}, {"abc", {2, PRESS, 1}}, {"ab", {2, PRESS, 1}}}) + typing_of(way("", {.max_length = 3}), {{"ab", 2, {{Key::Paste, "c"}}}, {"ab", 2, {{Key::Paste, "cd"}}}}) + holds_of(way("", {.max_length = 3}), "abc", {"abcd"}) + "}",
                                "{" + cases_of(way("{\"required\": true}", {.required = true}), {"a"}, {""}, {}, {}) + holds_of(way("", {.required = true}), "a", {""}) + "}",
                                "{" + cases_of(way("{\"kind\": \"number\"}", {.kind = KeyLayout::Number}), {"12", "abc"}, {}, {}, {{"12", {2, PRESS, 1}}, {"12", {2, PRESS, -1}}, {"19", {1, PRESS, 1}}}) + "}"}, done);
    const Way<SecretField> secret = {"", [](lv_obj_t *in) { return secret_field(in, {}); }, [](SecretField &one, const std::string &text) { return one.set_value(text); }, [](SecretField &one) { return one.value(); },
                                     [](SecretField &one) { return one.stage()->registry().list()[0].label; }};
    write("secret_field", cases_of(secret, {"", "hunter2"}, {"a\nb"}, {"", "hunter2"}, {{"ab", {PRESS, 1}}, {"ab", {2, PRESS, 1}}, {"ab", {3, PRESS}}}) + typing_of(secret, {{"ab", 2, {{Key::Paste, "hunter2"}}}, {"ab", 2, {{Key::Paste, "a\nb"}}}}));
}

static void code()
{
    const auto way = [](const char *options, CodeFieldOptions given) {
        return Way<CodeField>{options, [given](lv_obj_t *in) { return code_field(in, given); }, [](CodeField &one, const std::string &text) { return one.set_value(text); }, [](CodeField &one) { return one.value(); },
                              [](CodeField &one) { return one.stage()->registry().list()[0].label; }};
    };
    const Texts done = dones<CodeField>([](lv_obj_t *in, Texts &told) { return code_field(in, {.digits = 3, .on_done = [&told](const std::string &text) { told.push_back(text); }}); },
                                        {{"", {PRESS, 1, PRESS, 2, PRESS, -1, PRESS}}, {"", {PRESS, 1, PRESS, 2, PRESS, -1}}, {"", {2, PRESS, 1, PRESS}}, {"123", {1, PRESS, 1, PRESS, PRESS}}});
    Texts told;
    Way<CodeField> typed = way("", {.digits = 3, .on_done = [&told](const std::string &code) { told.push_back(code); }}), lettered = way("", {.digits = 3, .letters = true, .on_done = [&told](const std::string &code) { told.push_back(code); }});
    typed.value = lettered.value = [](CodeField &one) { return one.entered(); };
    write("code_field", "\"options\": {\"digits\": 3}, " + cases_of(way("", {.digits = 3}), {"", "123"}, {"12", "1234", "12a", " 12"}, {"", "123"}, {{"", {PRESS, 1, PRESS, 1, PRESS, 1, PRESS}}, {"123", {PRESS, -2}}, {"999", {2, PRESS, 1}}, {"999", {2, PRESS, 2}}}) +
                             typing_of(typed, {{"", 0, {{Key::Type, "407"}}}, {"", 0, {{Key::Type, "4a0"}}}, {"", 0, {{Key::Type, "40"}, {Key::Backspace, "", 1}}}, {"", 0, {{Key::Type, "40"}, {Key::Backspace, "", 2}}}, {"", 0, {{Key::Type, "40"}, {Key::Backspace, "", 3}}}, {"407", 0, {{Key::Type, "9"}}}, {"407", 2, {{Key::Type, "9"}}}, {"407", 2, {{Key::Backspace, "", 1}}}, {"407", 2, {{Key::Backspace, "", 2}}}, {"407", 2, {{Key::Backspace, "", 3}}}, {"4-7", 1, {{Key::Type, "0"}}}, {"4-7", 2, {{Key::Type, "8"}}}, {"", 1, {{Key::Paste, "407"}}}, {"", 0, {{Key::Paste, "4-0 7"}}}, {"123", 0, {{Key::Paste, "98"}}}, {"123", 0, {{Key::Paste, "x"}}}, {"123", 0, {{Key::Paste, "9876"}}}}, &told) +
                             holds_of(typed, "123", {"", "9", "98", "9-7", "-8", "9876", "9x", "9 7"}),
          {"{" + cases_of(way("{\"digits\": 4, \"letters\": true}", {.digits = 4, .letters = true}), {"a1b2", "ZZZZ"}, {"a1b", "a-b2"}, {"a1b2"}, {{"9999", {PRESS, 1}}, {"ZZZZ", {PRESS, 2}}}) + "}",
           "{\"options\": {\"letters\": true}, \"valid\": [], \"invalid\": [], \"shown\": [], \"dial\": []" + typing_of(lettered, {{"", 0, {{Key::Type, "a1b"}}}, {"", 0, {{Key::Type, "a-b"}}}}, &told) + holds_of(lettered, "A1B", {"x-2"}) + "}"}, done);
}

static void search()
{
    static const std::pair<const char *, const char *> items[] = {{"Living room", "Ground floor"}, {"Bathroom", "Ground floor"}, {"Kitchen", "Ground floor"}, {"Garden", "Outside"}, {"Caf\xC3\xA9", ""}};
    Texts says, given;
    for (const auto &[label, detail] : items) {
        given.push_back("{\"label\": " + json_text(label) + ", \"detail\": " + json_text(detail) + "}");
    }
    for (const char *text : {"", "room", "ROOM", "room ground", "o r", "floor", "caf\xC3\xA9", "attic", "  bath  "}) {
        Way<SearchField> way;
        Ref<List> places;
        way.make = [&](lv_obj_t *in) {
            places = list(in, {.title = "Rooms", .count = 5, .item = [](int i) { return ListItem{.label = items[i].first, .detail = items[i].second}; }});
            return search_field(in, {.list = places});
        };
        with(way, [&](SearchField &one, Stage &stage) {
            Texts left;
            if (!one.set_value(text)) {
                exit(1);
            }
            for (const Affordance &affordance : stage.registry().list()) {
                for (const Item &item : affordance.items) {
                    left.push_back(item.label);
                }
            }
            says.push_back("{\"value\": " + json_text(text) + ", \"shows\": " + list_of(left) + ", \"aside\": " + json_text(one.aside_words()) + "}");
        });
    }
    const Way<SearchField> alone = {"", [](lv_obj_t *in) { return search_field(in, {.max_length = 8}); }, [](SearchField &one, const std::string &text) { return one.set_value(text); }, [](SearchField &one) { return one.value(); }, [](SearchField &one) { return one.value(); }};
    write("search_field", "\"items\": " + list_of(given, false),
          {"{\"options\": {\"max_length\": 8}, \"valid\": [], \"invalid\": [], \"shown\": [], \"dial\": []" + typing_of(alone, {{"bath", 4, {{Key::Paste, "room"}}}, {"bath", 4, {{Key::Paste, " rooms"}}}, {"bath", 0, {{Key::Paste, "a\tb"}}}}) + "}"}, says);
}

static void bytes()
{
    const auto way = [](const char *options, HexFieldOptions given) {
        return Way<HexField>{options, [given](lv_obj_t *in) { return hex_field(in, given); }, [](HexField &one, const std::string &text) { return one.set_value(text); }, [](HexField &one) { return one.value(); }, [](HexField &one) { return one.value(); }};
    };
    const Texts shown = {"DE:AD:BE:EF"};
    write("hex_field", cases_of(way("", {}), {"deadbeef", "DEADBEEF", "de:ad:be:ef", "de-ad-be-ef", "de ad be ef", "dead beef", "deadbe-ef"},
                                {"", "dead", "deadbeef00", "deadbee", "deadbeeg", "de:ad-be:ef", ":deadbeef", "deadbeef:", "de::ad:be:ef", "de:adbe:ef", "de.ad.be.ef", "0xdeadbeef"}, shown,
                                {{"00000000", {PRESS, 1}}, {"00000000", {PRESS, PRESS, -1}}, {"00000000", {3, PRESS, -1, PRESS, 2, PRESS, 5}}, {"ffffffff", {PRESS, 1, PRESS, 1}}, {"00000000", {4, PRESS, 1}}}) +
                                typing_of(way("", {}), {{"00000000", 0, {{Key::Type, "DeadBeef"}}}, {"00000000", 0, {{Key::Type, "de:ad"}}}, {"00000000", 0, {{Key::Type, "d:a:b:e"}}}, {"00000000", 0, {{Key::Type, "1x2"}}}, {"01020304", 1, {{Key::Type, "ab"}, {Key::Backspace, "", 1}}}, {"01020304", 1, {{Key::Type, "a"}, {Key::Backspace, "", 2}}}, {"00000000", 2, {{Key::Paste, "de ad be ef"}}}, {"00000000", 0, {{Key::Paste, "dead"}}}, {"00000000", 0, {{Key::Paste, "deadbeeg"}}}}) + holds_of(way("", {}), "01020304", {"DEADBEEF", "dead"}) + asides_of(way("", {}), {{"01020304"}, {"01020304", 2}}),
          {"{" + cases_of(way("{\"separator\": \":\"}", {.separator = ':'}), {}, {}, shown, {}) + "}", "{" + cases_of(way("{\"separator\": \" \", \"group\": 2}", {.separator = ' ', .group = 2}), {}, {}, shown, {}) + "}",
           "{" + cases_of(way("{\"by_digit\": false}", {.by_digit = false}), {}, {}, {}, {{"000000ff", {3, PRESS, 1}}, {"000000ff", {3, PRESS, 1, PRESS, 1}}}) + "}",
           "{" + cases_of(way("{\"bytes\": 1}", {.bytes = 1}), {"0f", "FF"}, {"0", "0f0f", "0f:"}, {}, {}) + "}"});
}

// --- A value, none, and what nobody knows, the same in every field ------------------------------------------------

static std::string raw(const std::string &text) { return text; }
static std::string raw(const FieldNumber &number) { return number.text(); }

// What is in it, as JSON: null while nobody knows it, and the empty text while there is none
template <class T> static std::string is_in(T &one) { return one.known() ? json_text(raw(one.value())) : "null"; }

template <class T, class Options> static void none_in(Texts &all, const char *name, const char *given, Options base, const std::string &value, const std::string &letter, Ref<T> (*make)(lv_obj_t *, Options))
{
    enum Allowed { Yes, No, Required };
    struct Step {
        std::string is;                         // As JSON
        std::function<void(T &, Stage &)> does;
    };
    const auto app = [](T &one, const char *text) { text ? one.hold_value(text) : one.set_unknown(); };
    const auto operate = [](const std::string &text) {
        return Step{"{\"operate\": {\"op\": \"set\", \"option\": " + json_text(text) + "}}", [text](T &one, Stage &stage) { stage.registry().operate(one.id(), {.op = Op::Set, .option = text, .none = text.empty()}); }};
    };
    const Step last = {"{\"press_on_the_last\": true}", [](T &one, Stage &stage) { stage.turn_to(&one, one.stops() - 1), stage.press(); }};
    const Step turn = {"{\"turn\": 1}", [](T &one, Stage &stage) { stage.focus(&one, 0, true), stage.turn(1); }};
    const Step types = {"{\"type\": " + json_text(letter) + "}", [letter](T &one, Stage &stage) { stage.focus(&one, 0, true), one.enter(letter); }};
    const Step erases = {"{\"backspace\": 1}", [](T &one, Stage &stage) { stage.focus(&one, 0, true), one.erase(); }};
    const Step lost = {"{\"is\": null}", [app](T &one, Stage &) { app(one, nullptr); }}, none = {"{\"is\": \"\"}", [app](T &one, Stage &) { app(one, ""); }}, back = {"{\"is\": " + json_text(value) + "}", [app, value](T &one, Stage &) { app(one, value.c_str()); }};
    const std::vector<std::tuple<Allowed, std::optional<std::string>, Step>> tries = {
        {Yes, value, last}, {Yes, value, operate("")}, {Yes, value, lost}, {Yes, value, none}, {Yes, "", turn}, {Yes, "", types}, {Yes, "", erases}, {Yes, "", operate(value)}, {Yes, "", lost}, {Yes, "", back}, {Yes, "", none},
        {Yes, std::nullopt, last}, {Yes, std::nullopt, turn}, {Yes, std::nullopt, types}, {Yes, std::nullopt, erases}, {Yes, std::nullopt, operate(value)}, {Yes, std::nullopt, operate("")}, {Yes, std::nullopt, none}, {Yes, std::nullopt, back},
        {No, value, operate("")}, {No, value, lost}, {No, std::nullopt, operate("")}, {No, std::nullopt, turn}, {No, std::nullopt, operate(value)}, {Required, value, operate("")}, {Required, "", turn}, {Required, "", operate(value)}, {Required, std::nullopt, operate("")},
    };
    Texts each;
    for (const auto &[allowed, start, step] : tries) {
        Options options = base;
        Texts told;
        options.allow_empty = allowed == Yes, options.required = allowed == Required;
        options.on_change = [&told](auto &&...) { told.push_back("on_change"); };
        if constexpr (requires { options.on_done; }) {
            options.on_done = [&told](auto &&...) { told.push_back("on_done"); };
        }
        if (!start) {
            options.value = std::nullopt;
        } else if (start->empty()) {
            if constexpr (std::is_same_v<decltype(options.value), FieldNumber>) {
                options.value = FieldNumber::none();
            } else {
                options.value = "";
            }
        }
        lv_obj_t *old = lv_screen_active(), *root = lv_obj_create(nullptr);
        lv_screen_load(root), lv_obj_delete(old);
        const Ref<Stage> stage = Stage::create(root, {graphite(), Metrics::of(466, 466, true), *fonts, {}});
        lv_obj_t *in = in_a_column(root);
        lv_obj_set_width(in, 354);
        const Ref<T> one = make(in, options);
        button(in, {.label = "Next"});
        const std::string starts = is_in(*one);
        const int places = one->stops();
        step.does(*one, *stage);
        const Reason why = one->why_not();
        const Affordance heard = stage->registry().list()[0];
        each.push_back("{" + std::string(allowed == Yes ? "\"allow_empty\": true, " : allowed == No ? "\"allow_empty\": false, " : "\"required\": true, ") + "\"start\": " + starts + ", \"places\": " + std::to_string(places) + ", \"do\": " + step.is + ", \"has\": " + is_in(*one) +
                       (why ? ", \"why\": " + json_text(why.id) : "") + ", \"told\": " + list_of(told) + ", \"heard\": " + json_text(heard.label) + (heard.says ? ", \"says\": " + json_text(*heard.says) : "") + "}");
        if ((start ? json_text(*start) : "null") != starts) {
            fprintf(stderr, "%s begins with %s\n", name, starts.c_str()), exit(1);
        }
    }
    all.push_back("{\"component\": " + json_text(name) + ", \"options\": " + given + ", \"cases\": " + list_of(each, false) + "}");
}

static void none_and_unknown()
{
    Texts all;
    none_in<TextField, TextFieldOptions>(all, "text_field", "{\"value\": \"Ada\"}", {.value = "Ada"}, "Ada", "b", text_field), none_in<SecretField, SecretFieldOptions>(all, "secret_field", "{\"value\": \"Ada\"}", {.value = "Ada"}, "Ada", "b", secret_field), none_in<SearchField, SearchFieldOptions>(all, "search_field", "{\"value\": \"Ada\"}", {.value = "Ada"}, "Ada", "b", search_field);
    none_in<CodeField, CodeFieldOptions>(all, "code_field", "{\"value\": \"4711\", \"digits\": 4}", {.value = "4711", .digits = 4}, "4711", "5", code_field), none_in<HexField, HexFieldOptions>(all, "hex_field", "{\"value\": \"c0de\", \"bytes\": 2}", {.bytes = 2, .value = "c0de"}, "c0de", "a", hex_field);
    none_in<ColorField, ColorFieldOptions>(all, "color_field", "{\"value\": \"#3d9bff\"}", {.value = "#3d9bff"}, "#3d9bff", "a", color_field), none_in<DateField, DateFieldOptions>(all, "date_field", "{\"value\": \"2026-12-28\", \"today\": \"2027-01-05\"}", {.value = "2026-12-28", .today = "2027-01-05"}, "2026-12-28", "7", date_field);
    none_in<DateRange, DateRangeOptions>(all, "date_range", "{\"value\": \"2026-12-24/2026-12-31\", \"today\": \"2027-01-05\"}", {.value = "2026-12-24/2026-12-31", .today = "2027-01-05"}, "2026-12-24/2026-12-31", "7", date_range);
    none_in<TimeField, TimeFieldOptions>(all, "time_field", "{\"value\": \"06:45\", \"first\": \"05:30\"}", {.value = "06:45", .first = "05:30"}, "06:45", "7", time_field), none_in<DurationField, DurationFieldOptions>(all, "duration_field", "{\"value\": 5400}", {.value = 5400}, "5400", "7", duration_field);
    none_in<Ipv4Field, Ipv4Options>(all, "ipv4_field", "{\"value\": \"192.168.1.10\"}", {.value = "192.168.1.10"}, "192.168.1.10", "7", ipv4_field), none_in<Ipv6Field, Ipv6Options>(all, "ipv6_field", "{\"value\": \"fe80::1\"}", {.value = "fe80::1"}, "fe80::1", "a", ipv6_field);
    none_in<PrefixField, PrefixOptions>(all, "prefix_field", "{\"value\": 16}", {.value = 16}, "16", "7", prefix_field), none_in<MaskField, MaskOptions>(all, "mask_field", "{\"value\": \"255.255.0.0\"}", {.value = "255.255.0.0"}, "255.255.0.0", "2", mask_field), none_in<CidrField, CidrOptions>(all, "cidr_field", "{\"value\": \"10.0.0.7/8\"}", {.value = "10.0.0.7/8"}, "10.0.0.7/8", "7", cidr_field);
    none_in<PortField, PortOptions>(all, "port_field", "{\"value\": 8080}", {.value = 8080}, "8080", "7", port_field), none_in<MacField, MacOptions>(all, "mac_field", "{\"value\": \"02:00:00:00:00:07\"}", {.value = "02:00:00:00:00:07"}, "02:00:00:00:00:07", "a", mac_field), none_in<HostField, HostOptions>(all, "host_field", "{\"value\": \"nas\"}", {.value = "nas"}, "nas", "b", host_field);
    none_in<NoteField, NoteFieldOptions>(all, "note_field", "{\"value\": 57}", {.value = 57}, "57", "c", note_field);
    std::ofstream(out + "/none.json") << "{\"about\": \"arx::none\", \"fields\": " << list_of(all, false) << "}\n";
}

// Whether it says that there is another one by now: after each mark that the app says, with something typed here or not
static void kept_elsewhere()
{
    struct Say {
        const char *mark = nullptr, *value = nullptr;       // One of the two
        bool enters = false;                                // Or Enter
    };
    Texts says;
    for (const std::vector<Say> &all : std::vector<std::vector<Say>>{{{"b"}}, {{nullptr, "x"}}, {{nullptr, "x"}, {"a"}}, {{nullptr, "x"}, {"b"}}, {{nullptr, "x"}, {"b"}, {"a"}}, {{"b"}, {nullptr, "x"}}, {{nullptr, "x"}, {"b"}, {nullptr, "xy"}}, {{nullptr, "x"}, {"b"}, {nullptr, ""}}, {{nullptr, "x"}, {"b"}, {nullptr, ""}, {nullptr, "y"}},
                                      {{nullptr, "x"}, {nullptr, nullptr, true}}, {{nullptr, "x"}, {"b"}, {nullptr, nullptr, true}, {nullptr, nullptr, true}}, {{nullptr, "x"}, {nullptr, nullptr, true}, {"b"}, {nullptr, nullptr, true}}, {{nullptr, "x"}, {nullptr, nullptr, true}, {"b"}, {"c"}, {nullptr, nullptr, true}}}) {
        lv_obj_t *old = lv_screen_active(), *root = lv_obj_create(nullptr);
        lv_screen_load(root), lv_obj_delete(old);
        const Ref<Stage> stage = Stage::create(root, {graphite(), Metrics::of(466, 466, true), *fonts, {}});
        Texts from, steps;
        const auto one = unseen_field(root, {.entered = true, .mark = "a", .on_done = [&](const std::string &, const std::string &mark, bool) { from.push_back(mark); }});
        button(root, {.label = "Next"});
        for (const Say &say : all) {
            if (say.enters) {
                stage->focus(one.get(), 0, true), one->enter_key();
            } else if (say.mark) {
                one->set_mark(say.mark);
            } else {
                one->set_value(say.value);
            }
            steps.push_back((say.enters ? "{\"enter\": true" : say.mark ? "{\"mark\": " + json_text(say.mark) : "{\"value\": " + json_text(say.value)) + ", \"another\": " + yes(one->another()) + "}");
        }
        says.push_back("{\"entered\": true, \"mark\": \"a\", \"steps\": " + list_of(steps, false) + ", \"from\": " + list_of(from) + "}");
    }
    std::ofstream(out + "/unseen_field.json") << "{\"component\": \"unseen_field\", \"says\": " << list_of(says, false) << "}\n";
}

int main(int, char **arguments)
{
    start_cases(arguments);
    arithmetic();
    keys();
    text();
    code();
    search();
    bytes();
    none_and_unknown();
    kept_elsewhere();
    return 0;
}
