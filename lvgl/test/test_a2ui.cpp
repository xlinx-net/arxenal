// The renderer of A2UI, held to the catalogue's cases: test_a2ui <font> <catalogue> [one case]
// With --set in place of a case, what is set is what would be made, and an app that says no, of every component
#include <filesystem>
#include <random>
#include <set>
#include "a2ui/agent.hpp"
#include "../src/a2ui_make.hpp"
#include "../src/a2ui_pattern.hpp"

static int failures, checks;
static const char *part = "";
#define CHECK(what)                                                                                                    \
    do {                                                                                                               \
        checks++;                                                                                                      \
        if (!(what)) {                                                                                                 \
            failures++;                                                                                                \
            printf("%s, line %d: %s\n", part, __LINE__, #what);                                                        \
        }                                                                                                              \
    } while (0)

static bool expect(const std::string &where, const JsonValue &is, const JsonValue &wanted)
{
    checks++;
    const std::string wrong = difference(is, wanted);
    if (!wrong.empty()) {
        failures++;
        printf("%s%s\n", where.c_str(), wrong.c_str());
    }
    return wrong.empty();
}

static std::string cases_dir;
static const Fonts *fonts;

// What a view shows that followed all along is what one shows that is new, but for where the dial and the lists are
static JsonValue offered(Stage &stage)
{
    Json to;
    to.open('{');
    write_offers(to, stage.registry(), true);
    to.close('}');
    JsonValue all = *read_json(to.out, 100).value.find("offers");
    for (JsonValue &one : all.items) {
        a2ui::erase(one, "focused");
    }
    return all;
}
// Some have a state that is told only if the agent asked for it, such as the octave of keys: the renderer doesn't know that, and one that is new begins anew
static bool has_its_own(const a2ui::Entries &entries)
{
    return std::any_of(entries.begin(), entries.end(), [](const a2ui::Entry &one) {
        const a2ui::Kind *kind = a2ui::component_named(one.component);
        for (const a2ui::Write *write = kind ? kind->writes : nullptr; write && write->on; write++) {
            if (write->only_if_said && !one.options.find(write->on) && one.component != "time_picker") {        // Which has no wheel for seconds then
                return true;
            }
        }
        const JsonValue *value = one.options.find("value");
        const bool half = one.component == "date_field" && value && value->text.size() != 10;       // A date that somebody is in the middle of
        return half || one.component == "now_playing" || one.component == "color_picker" || (one.component == "channels" && one.options.find("space") && one.options.find("space")->text != "rgb") || has_its_own(one.children) || std::any_of(one.pages.begin(), one.pages.end(), [](const a2ui::Entry::Page &page) { return has_its_own(page.children); });
    });
}
static bool as_if_new(Agent &agent, const std::string &where)
{
    bool fine = true;
    for (const std::string &id : agent.renderer->surfaces()) {
        if (has_its_own(*agent.engine().drawn(id).entries)) {
            continue;
        }
        lv_obj_t *beside = lv_obj_create(nullptr);
        {
            a2ui::View view(*agent.renderer, id, beside, agent.stage(id).theme());
            if (agent.stage(id).registry().contexts().size() != view.stage()->registry().contexts().size()) {
                continue;                       // Somebody has the list of a menu open, or a keyboard
            }
            fine = expect(where + "as if new, " + id + " ", offered(agent.stage(id)), offered(*view.stage())) && fine;
        }
        lv_obj_delete(beside);
    }
    return fine;
}

static void all_cases(const std::string &only)
{
    int count = 0, steps = 0, passed = 0;
    const char *other = getenv("ARXENAL_A2UI_CASES");       // Another file of them, for those that aren't in the catalogue yet
    for (const char *name : other ? std::vector<const char *>{other} : std::vector<const char *>{"surfaces", "wrong", "values", "lists", "families", "actions", "basic", "limits", "safety"}) {
        const JsonValue file = read_file(other ? other : cases_dir + "/" + name + ".json");
        for (const JsonValue &one : file.find("cases")->items) {
            const std::string called = one.find("name")->text;
            if (!only.empty() && only != called) {
                continue;
            }
            Agent agent(*fonts, one.find("app"), Agent::contract());
            const JsonValue empty = JsonValue::object(), none = JsonValue::list();
            JsonValue shows = empty, offers = empty;
            const int before = failures;
            int at = 0;
            bool told = false;
            for (const JsonValue &step : one.find("steps")->items) {
                const std::string where = std::string(name) + "/" + called + ", step " + std::to_string(at++) + ", ";
                const JsonValue is = agent.step(step);
                shows = step.find("shows") ? *step.find("shows") : shows;
                offers = step.find("offers") ? *step.find("offers") : offers;
                const auto or_none = [&](const char *key) { return step.find(key) ? *step.find(key) : none; };
                expect(where + "gives", is.find("gives") ? *is.find("gives") : JsonValue(), step.find("gives") ? *step.find("gives") : JsonValue());
                expect(where + "sends", *is.find("sends"), or_none("sends"));
                expect(where + "opened", *is.find("opened"), or_none("opened"));
                expect(where + "another_key", *is.find("another_key"), or_none("another_key"));
                expect(where + "shows", *is.find("shows"), shows);
                expect(where + "offers", *is.find("offers"), offers);
                const JsonValue *what = step.find("do");
                told = told || (what && what->find("tell"));        // In a case what the component tells doesn't come from the component, so that one shows something else
                if (!told) {
                    as_if_new(agent, where);
                }
                steps++;
            }
            count++;
            passed += failures == before;
        }
    }
    printf("A2UI: %d of %d cases, %d steps\n", passed, count, steps);
}

static void all_functions()
{
    const JsonValue file = read_file(cases_dir + "/functions.json");
    int passed = 0;
    for (const JsonValue &one : file.find("calls")->items) {
        Agent agent(*fonts, nullptr, Agent::contract());
        JsonValue message = read_json(R"({"version": "1.0", "createSurface": {"surfaceId": "main", "components": [{"id": "root", "component": "Page", "children": ["go"]}, {"id": "words", "component": "Text", "text": "Go"},
            {"id": "go", "component": "Button", "child": "words", "action": {"event": {"name": "is", "context": {}}}}]}})").value;
        JsonValue &surface = message.at("createSurface");
        surface.add("catalogId", a2ui::catalog::BASIC).add("dataModel", *file.find("data"));
        surface.at("components").items[0].add("@catalogId", a2ui::catalog::ARXENAL);
        surface.at("components").items[2].at("action").at("event").at("context").add("is", *one.find("call"));
        agent.send(message);
        agent.sent.items.clear();
        agent.act(read_json(R"({"on": "main", "operate": {"id": "go", "op": "invoke"}})").value);
        const JsonValue *sent = agent.sent.items.size() == 1 ? agent.sent.items[0].find("message") : nullptr;
        const JsonValue *action = sent ? sent->find("action") : nullptr, *error = sent ? sent->find("error") : nullptr;
        JsonValue is = JsonValue::object(), wanted = JsonValue::object();
        action ? is.add("gives", *action->find("context")->find("is")) : is.add("error", error ? *error->find("message") : JsonValue());
        one.find("error") ? wanted.add("error", *one.find("error")) : wanted.add("gives", *one.find("gives"));
        passed += expect("functions: " + a2ui::compact(*one.find("call")).substr(0, 200) + " ", is, wanted);
    }
    printf("A2UI: %d of %d calls of functions.json\n", passed, static_cast<int>(file.find("calls")->items.size()));
}

static void all_patterns()
{
    part = "patterns";
    const JsonValue file = read_file(cases_dir + "/patterns.json");
    int passed = 0, count = 0;
    // `takes`: how much that is. It counts alike everywhere, so with just as much it is found, and with one less it isn't looked for (263)
    const auto look = [&](const std::string &pattern, const std::string &text, a2ui::Match wanted, int takes) {
        int64_t work = 10000000, just = takes, less = takes - 1;
        bool fine = a2ui::look_for(pattern, text, work) == wanted && work == 10000000 - takes;
        fine = fine && (!takes || (a2ui::look_for(pattern, text, just) == wanted && just == 0 && a2ui::look_for(pattern, text, less) == a2ui::Match::TooMuch && less == 0));
        if (!fine) {
            printf("%s in \"%s\" is something else, or doesn't take %d but %d\n", pattern.c_str(), text.c_str(), takes, static_cast<int>(10000000 - work));
        }
        CHECK(fine);
        return fine;
    };
    for (const JsonValue &one : file.find("patterns")->items) {
        bool fine = true;
        for (const char *key : {"found", "not_found"}) {
            const std::vector<JsonValue> &texts = one.find(key)->items, &work = one.find("work")->find(key)->items;
            CHECK(texts.size() == work.size());
            for (size_t i = 0; i < std::min(texts.size(), work.size()); i++) {
                fine = look(one.find("pattern")->text, texts[i].text, std::string(key) == "found" ? a2ui::Match::Found : a2ui::Match::Not, static_cast<int>(work[i].number)) && fine;
            }
        }
        count++, passed += fine;
    }
    for (const JsonValue &one : file.find("none")->items) {
        count++, passed += look(one.text, "", a2ui::Match::BadPattern, 0);
    }
    printf("A2UI: %d of %d patterns of patterns.json\n", passed, count);
}

// --- Every page of the catalogue, said by an agent ----------------------------------------------------------------

static std::string pascal(const std::string &name)
{
    std::string all = a2ui::camel(name);
    all[0] = static_cast<char>(toupper(all[0]));
    return all;
}

// An entry of a page as a component of A2UI: as as_surface() in tools/a2ui.py of the catalogue
class AsSurface {
public:
    explicit AsSurface(const JsonValue &entries)
    {
        name(entries);
        for (const JsonValue &one : entries.items) {
            const bool first = &one == &entries.items[0];
            const std::string id = add(one, first);
            if (!first) {
                over.items.emplace_back(id);
            }
        }
        if (!over.items.empty()) {              // What lies over the rest is put into the page, wherever
            JsonValue &children = all.items[0].at("children");
            children.kind = JsonKind::List;
            children.items.insert(children.items.end(), over.items.begin(), over.items.end());
        }
    }
    JsonValue all = JsonValue::list(), over = JsonValue::list();

private:
    static JsonValue options(const a2ui::Kind &kind, const JsonValue &given, const std::map<std::string, std::string> &ids)
    {
        JsonValue made = JsonValue::object();
        for (const auto &[option, value] : given.members) {
            const a2ui::Property *property = a2ui::option_of(kind, option);
            if (property) {
                made.add(property->key, said(*property, value, ids));
            } else if (option != "id" && option != "component" && option != "children" && option != "pages") {
                printf("%s has no %s in the table\n", kind.name, option.c_str());
                failures++;
            }
        }
        return made;
    }
    static JsonValue said(const a2ui::Property &property, const JsonValue &value, const std::map<std::string, std::string> &ids)
    {
        JsonValue all = JsonValue::object();
        if (value.is(JsonKind::Null) && property.is(a2ui::NULLABLE)) {
            return all.add("@path", "/unknown");
        }
        if (property.type == a2ui::Type::Action) {
            JsonValue event = JsonValue::object();
            return all.add("event", event.add("name", property.option));
        }
        if (property.type == a2ui::Type::Component) {
            return ids.count(value.text) ? ids.at(value.text) : "nothing";
        }
        if (property.type == a2ui::Type::Records) {
            JsonValue list = JsonValue::list();
            for (const JsonValue &one : value.items) {
                JsonValue record = JsonValue::object();
                for (const auto &[field, each] : one.members) {
                    const a2ui::Property *found = property.fields;
                    while (found->key && field != found->option) {
                        found++;
                    }
                    record.add(found->key, said(*found, each, ids));
                }
                list.items.push_back(record);
            }
            return list;
        }
        return property.type == a2ui::Type::Options ? options(*property.of, value, ids) : value;
    }
    void name(const JsonValue &entries)
    {
        for (const JsonValue &one : entries.items) {
            const std::string id = "c" + std::to_string(_names.size());
            _names[&one] = id;
            const JsonValue *own = one.find("id"), *label = one.find("label");
            if (own || label) {
                _ids[own ? own->text : make_id(label->text)] = id;
            }
            for (const JsonValue *inside : {one.find("children"), one.find("pages")}) {
                if (inside && inside == one.find("children")) {
                    name(*inside);
                }
                for (size_t i = 0; inside && inside == one.find("pages") && i < inside->items.size(); i++) {
                    if (const JsonValue *children = inside->items[i].find("children")) {
                        name(*children);
                    }
                }
            }
        }
    }
    JsonValue in(const JsonValue *children)
    {
        JsonValue ids = JsonValue::list();
        for (size_t i = 0; children && i < children->items.size(); i++) {
            ids.items.push_back(add(children->items[i], false));
        }
        return ids;
    }
    std::string add(const JsonValue &one, bool first)
    {
        const std::string id = first ? "root" : _names.at(&one);
        const a2ui::Kind *kind = a2ui::component_named(one.find("component")->text);
        const size_t at = all.items.size();
        all.items.emplace_back();
        JsonValue made = options(*kind, one, _ids);
        made.add("id", id).add("component", pascal(kind->component));
        if (const JsonValue *children = one.find("children")) {
            made.add("children", in(children));
        }
        if (const JsonValue *pages = one.find("pages")) {
            JsonValue list = JsonValue::list();
            for (const JsonValue &page : pages->items) {
                JsonValue each = JsonValue::object();
                list.items.push_back(each.add("label", *page.find("label")).add("children", in(page.find("children"))));
            }
            made.add("pages", list);
        }
        all.items[at] = made;
        return id;
    }
    std::map<const JsonValue *, std::string> _names;
    std::map<std::string, std::string> _ids;
};

// Without ids, and without what a renderer adds to keep what a person changes
static JsonValue plain(const JsonValue &entry, const JsonValue &wanted)
{
    JsonValue made = JsonValue::object();
    const std::string component = entry.find("component")->text;
    for (const auto &[key, value] : entry.members) {
        const bool callback = key.compare(0, 3, "on_") == 0;
        if (key == "id" || key == "about" || key == "transport" || (component == "chooser" && key == "list") || (component == "countdown" && key == "on_done") || (callback && !wanted.find(key)) || (key == "children" && value.items.empty())) {
            continue;
        }
        if (key != "children" && key != "pages") {
            made.add(key, value);
            continue;
        }
        JsonValue list = JsonValue::list();
        const JsonValue *others = wanted.find(key);
        const auto each = [](const JsonValue &all, const JsonValue *those) {
            JsonValue made = JsonValue::list();
            for (size_t i = 0; i < all.items.size(); i++) {
                made.items.push_back(plain(all.items[i], those && i < those->items.size() ? those->items[i] : JsonValue::object()));
            }
            return made;
        };
        if (key == "children") {
            made.add(key, each(value, others));
            continue;
        }
        for (size_t i = 0; i < value.items.size(); i++) {
            const JsonValue *there = others && i < others->items.size() ? others->items[i].find("children") : nullptr, *here = value.items[i].find("children");
            JsonValue page = JsonValue::object();
            list.items.push_back(page.add("label", *value.items[i].find("label")).add("children", each(here ? *here : JsonValue::list(), there)));
        }
        made.add(key, list);
    }
    return made;
}

static JsonValue without_ids(const JsonValue &document)
{
    JsonValue all = JsonValue::list();
    for (JsonValue one : document.find("affordances")->items) {
        for (const char *key : {"id", "group", "context", "choose_from"}) {
            a2ui::erase(one, key);
        }
        all.items.push_back(one);
    }
    return all;
}

static void all_pages(const std::string &catalogue)
{
    int count = 0, passed = 0;
    for (const auto &file : std::filesystem::directory_iterator(catalogue + "/pages")) {
        if (file.path().extension() != ".json") {
            continue;
        }
        const JsonValue page = read_file(file.path().string());
        const JsonValue &options = *page.find("options"), &affordances = *page.find("affordances");
        const std::string name = "pages/" + page.find("name")->text + " ";
        if (options.items[0].find("component")->text != "page" && options.items.size() > 1) {
            continue;                           // A search beside its list has no one root
        }
        if (page.find("name")->text == "none_or_unknown" || page.find("name")->text == "picked_or_unknown") {
            continue;                           // To an agent a field without data is one that nobody has filled in yet, and not one that nobody knows
        }
        const int before = failures;
        JsonValue app = JsonValue::object(), all = JsonValue::list();
        all.items.emplace_back("");
        app.add("pictures", all);
        Agent agent(*fonts, &app, Agent::contract());
        JsonValue message = JsonValue::object(), surface = JsonValue::object(), step = JsonValue::object();
        surface.add("surfaceId", "main").add("catalogId", a2ui::catalog::ARXENAL).add("components", AsSurface(options).all);
        const JsonValue is = agent.step(step.add("send", message.add("version", "1.0").add("createSurface", surface)));
        expect(name + "sends", *is.find("sends"), JsonValue::list());
        JsonValue shown = JsonValue::list(), wanted = JsonValue::list();
        const JsonValue &shows = *is.find("shows")->find("main");
        for (size_t i = 0; i < shows.items.size(); i++) {
            shown.items.push_back(plain(shows.items[i], i < options.items.size() ? options.items[i] : JsonValue::object()));
        }
        for (const JsonValue &one : options.items) {
            wanted.items.push_back(plain(one, one));
        }
        expect(name + "shows", shown, wanted);
        if (!page.find("after") && !affordances.find("groups")) {
            const JsonValue document = read_json(to_json(agent.stage("main").registry(), {}), 100).value;
            expect(name + "document", without_ids(document), without_ids(affordances));
        }
        count++, passed += failures == before;
    }
    printf("A2UI: %d of %d pages of the catalogue as an agent says them\n", passed, count);
}

// --- What is set is what is made ----------------------------------------------------------------------------------

// Whether two pictures are the same, and where they aren't. With ARXENAL_A2UI_LOOK both of them are put there, to look at
static void look_alike(const std::vector<uint16_t> &is, const std::vector<uint16_t> &made, const std::string &where)
{
    checks++;
    if (is == made) {
        return;
    }
    failures++;
    int count = 0, left = sim::width, top = sim::height, right = 0, bottom = 0;
    for (int i = 0; i < static_cast<int>(is.size()); i++) {
        if (is[static_cast<size_t>(i)] != made[static_cast<size_t>(i)]) {
            count++, left = std::min(left, i % sim::width), right = std::max(right, i % sim::width), top = std::min(top, i / sim::width), bottom = std::max(bottom, i / sim::width);
        }
    }
    if (const char *to = getenv("ARXENAL_A2UI_LOOK")) {
        static int number;
        const std::string name = std::string(to) + "/" + std::to_string(number++);
        const std::vector<uint16_t> now = sim::pixels;
        for (const bool first : {true, false}) {
            sim::pixels = first ? is : made;
            sim::save(name + (first ? "-is.ppm" : "-new.ppm"), {0, 0, sim::width - 1, sim::height - 1}, false, false);
        }
        sim::pixels = now;
    }
    printf("%s%d pixels are others, from %d, %d to %d, %d\n", where.c_str(), count, left, top, right, bottom);
}

// Whether it looks like one that is made from the same
static void as_if_drawn_new(Agent &agent, const std::string &where)
{
    if (!agent.renderer->surfaces().size() || agent.engine().drawn("main").entries->empty()) {
        return;
    }
    sim::run(30);
    lv_obj_invalidate(agent.screen), sim::run(30);
    const std::vector<uint16_t> is = sim::pixels;
    lv_obj_t *beside = lv_obj_create(nullptr);
    {
        a2ui::View view(*agent.renderer, "main", beside, agent.stage("main").theme());
        lv_screen_load(beside), sim::run(30);
        look_alike(is, sim::pixels, where);
    }
    lv_screen_load(agent.screen);
    lv_obj_delete(beside);
}

// The same with each number and each switch at another value, and each word that is one of a few another of these, also where the entry says nothing of it, and so in the first record of each list
static std::vector<std::pair<std::string, JsonValue>> others_of(const a2ui::Kind &kind, const JsonValue &root)
{
    using a2ui::Type;
    std::vector<std::pair<std::string, JsonValue>> all;
    const auto values = [](const a2ui::Property &one, const JsonValue *is) {
        std::vector<JsonValue> others;
        if (is && is->is(JsonKind::Object)) {
            return others;                      // A path or a call
        }
        const double at = is && is->is(JsonKind::Number) ? is->number : 0;
        switch (one.type) {
        case Type::Bool: case Type::PlainBool:
            is ? void(others.emplace_back(!is->on)) : void((others.emplace_back(true), others.emplace_back(false)));
            break;
        case Type::Number: case Type::PlainNumber: case Type::Whole: case Type::PlainWhole:
            for (const double by : {1.0, -1.0, 30.0}) {
                others.emplace_back(at + by);
            }
            if (is) {
                others.emplace_back(0);
            }
            if (one.is(a2ui::CAN_BE_NONE)) {
                others.emplace_back(std::string());
            }
            break;
        case Type::String:
            if (is && one.key == std::string("value")) {
                others.emplace_back(std::string());
            }
            break;
        case Type::Enum:
            for (const char *const *text = one.texts; text && *text; text++) {
                if (!is || is->text != *text) {
                    others.emplace_back(std::string(*text));
                }
            }
            break;
        case Type::Color:
            others.emplace_back(std::string("#13A45B"));
            break;
        default:
            break;
        }
        return others;
    };
    a2ui::each_property(kind, [&](const a2ui::Property &one) {
        const std::string key = one.key;
        const JsonValue *is = root.find(key);
        const auto put = [&](const std::string &what, const JsonValue &value) {
            JsonValue other = root;
            a2ui::erase(other, key.c_str());
            all.emplace_back(" with " + what, other.add(key, value));
        };
        for (const JsonValue &value : values(one, is)) {
            put(key + " " + a2ui::compact(value), value);
        }
        if (one.fields && is && is->is(JsonKind::List) && !is->items.empty()) {
            for (const a2ui::Property *field = one.fields; field->key; field++) {
                for (const JsonValue &value : values(*field, is->items[0].find(field->key))) {
                    JsonValue list = *is;
                    a2ui::erase(list.items[0], field->key);
                    list.items[0].add(field->key, value);
                    put("the first of " + key + " " + field->key + " " + a2ui::compact(value), list);
                }
            }
        }
        return true;
    });
    return all;
}

// These two programs take long, so run.sh has several do them at once, each of which takes every so-manieth component. Or one component alone, by its name in the kit: ARXENAL_A2UI_SET
static const char *const one_alone = getenv("ARXENAL_A2UI_SET");
static int part_of_all = 0, parts_of_all = 1;
static bool turn_of(const std::string &name)
{
    return one_alone ? name == one_alone : (a2ui::component_named(name) - a2ui::KINDS) % parts_of_all == part_of_all;
}

// Of each component of the pages the longest entry, as that says most
static std::map<std::string, JsonValue> longest_entries(const std::string &catalogue)
{
    std::map<std::string, JsonValue> all;
    const std::function<void(const JsonValue &)> find = [&](const JsonValue &entries) {
        for (const JsonValue &one : entries.items) {
            JsonValue &longest = all[one.find("component")->text];
            longest = longest.members.size() < one.members.size() ? one : longest;
            if (const JsonValue *children = one.find("children")) {
                find(*children);
            }
            for (size_t i = 0; one.find("pages") && i < one.find("pages")->items.size(); i++) {
                if (const JsonValue *children = one.find("pages")->items[i].find("children")) {
                    find(*children);
                }
            }
        }
    };
    std::vector<std::filesystem::path> files;
    for (const auto &file : std::filesystem::directory_iterator(catalogue + "/pages")) {
        files.push_back(file.path());
    }
    std::sort(files.begin(), files.end());
    for (const auto &file : files) {
        if (file.extension() == ".json") {
            find(*read_file(file.string()).find("options"));
        }
    }
    return all;
}

// Every component of the pages by itself, as an agent says it, with each of its options taken away and put back, set to others, and each list in it empty. After each of these, and after everything that others can do to it, it has to offer what one offers that is made
// anew from what the renderer has: whatever only the component knows is gone the next time that something else makes it anew
static void set_is_made(const std::string &catalogue)
{
    part = "set is made";
    const std::map<std::string, JsonValue> all = longest_entries(catalogue);
    std::set<std::string> only_it_knows;
    int ways = 0, done = 0, count = 0;
    for (const auto &[name, entry] : all) {
        if (!turn_of(name)) {
            continue;
        }
        count++;
        JsonValue entries = JsonValue::list();
        entries.items.push_back(entry);
        const std::vector<JsonValue> said = AsSurface(entries).all.items;
        const auto send = [&](Agent &agent, const JsonValue &root, bool makes) {
            JsonValue message = JsonValue::object(), body = JsonValue::object(), components = JsonValue::list();
            components.items = said, components.items[0] = root;
            body.add("surfaceId", "main");
            if (makes) {
                body.add("catalogId", a2ui::catalog::ARXENAL);
            }
            agent.send(message.add("version", "1.0").add(makes ? "createSurface" : "updateComponents", body.add("components", components)));
        };
        const auto use = [&](Agent &agent, const std::string &where) {
            for (const Affordance &one : agent.stage("main").registry().list()) {
                std::vector<Operation> ops;
                const auto add = [&](Op op) -> Operation & { return ops.emplace_back(), ops.back().op = op, ops.back(); };
                if (one.kind == Kind::Range) {
                    for (const float at : {0.0f, 0.5f, 1.0f}) {
                        add(Op::Set).value = one.min + (one.max - one.min) * at;
                    }
                    add(Op::Nudge).delta = -1;
                } else if (one.kind == Kind::Toggle) {
                    add(Op::Flip).on = true, add(Op::Flip).on = false;
                } else if (!one.items.empty()) {
                    add(is_choice(one) ? Op::Choose : Op::Select).option = one.items.back().id;
                }
                if (a2ui::option_of(*a2ui::component_named(name), "allow_empty")) {
                    add(Op::Set).none = true;
                }
                for (Operation &op : ops) {
                    Stage &stage = agent.stage("main");
                    const bool open = stage.registry().contexts().size() > 1;
                    done += !open && stage.registry().operate(one.id, op) == Result::Done;
                    agent.follow(), sim::run(5);
                    as_if_new(agent, where + one.id + " ");
                }
            }
        };
        std::vector<std::pair<std::string, JsonValue>> roots = {{"", said[0]}};
        for (const auto &[key, value] : said[0].members) {
            if (key == "id" || key == "component" || key == "children" || key == "pages") {
                continue;
            }
            const std::string gone = key;
            JsonValue without = said[0];
            a2ui::erase(without, gone.c_str());
            roots.emplace_back(" without " + gone, without);
            if (value.is(JsonKind::List) && !value.items.empty()) {
                JsonValue empty = said[0];
                empty.at(gone) = JsonValue::list();
                roots.emplace_back(" with an empty " + gone, empty);
            }
        }
        const std::vector<std::pair<std::string, JsonValue>> others = others_of(*a2ui::component_named(name), said[0]);
        roots.insert(roots.end(), others.begin(), others.end());
        for (const auto &[what, root] : roots) {
            if (name == "toast" && what == " with ms 0") {
                continue;                       // It is gone at once, and a new one a moment later
            }
            const int before = failures;
            Agent agent(*fonts, nullptr, Agent::contract());
            send(agent, root, true);
            const std::vector<std::string> surfaces = agent.renderer->surfaces();
            if (surfaces.empty() || agent.sent.items.size() > 0) {
                continue;                       // It has to be there, or can't be that, and the agent was told so
            }
            if (has_its_own(*agent.engine().drawn("main").entries)) {
                only_it_knows.insert(name);
            }
            use(agent, name + what + ", ");
            if (failures == before) {
                send(agent, said[0], false), sim::run(5);
                as_if_new(agent, name + what + ", and then with it, ");
                send(agent, root, false), sim::run(5);
                as_if_new(agent, name + what + ", and then so again, ");
            }
            ways++;
            if (name == "spinner") {
                continue;                       // How far it is goes by when it was made
            }
            // And what is drawn, where nobody was at it: as it is, then so, and as it was
            Agent seen(*fonts, nullptr, Agent::contract());
            send(seen, said[0], true);
            for (const JsonValue *now : {&root, &said[0]}) {
                send(seen, *now, false);
                as_if_drawn_new(seen, name + what + (now == &root ? ", drawn: " : ", and as it was, drawn: "));
            }
        }
    }
    CHECK(all.size() > 150 && (one_alone || parts_of_all > 1 || done > 1000));
    printf("A2UI: %d components in %d ways, set and made anew, with %d operations. %zu have something of their own that an agent didn't ask for:", count, ways, done, only_it_knows.size());
    for (const std::string &one : only_it_knows) {
        printf(" %s", one.c_str());
    }
    puts("");
}

#include "says_no.hpp"

// --- The table is the catalog -------------------------------------------------------------------------------------

static void the_table(const std::string &catalogue)
{
    part = "the table";
    const JsonValue catalog = read_file(catalogue + "/a2ui/arxenal.catalog.json"), components = read_file(catalogue + "/components.json");
    int count = 0;
    for (const auto &[name, schema] : catalog.find("components")->members) {
        const a2ui::Kind *kind = a2ui::kind_of(a2ui::KINDS, name);
        CHECK(kind);
        std::vector<std::string> keys, required, own_keys, own_required;
        std::vector<const JsonValue *> parts = {&schema};
        for (size_t i = 0; schema.find("allOf") && i < schema.find("allOf")->items.size(); i++) {
            parts.push_back(&schema.find("allOf")->items[i]);
        }
        for (const JsonValue *part : parts) {
            if (part->find("$ref")) {
                keys.push_back("@checks");
            }
            for (size_t i = 0; part->find("properties") && i < part->find("properties")->members.size(); i++) {
                keys.push_back(part->find("properties")->members[i].first);
            }
            for (size_t i = 0; part->find("required") && i < part->find("required")->items.size(); i++) {
                required.push_back(part->find("required")->items[i].text);
            }
        }
        own_keys = own_required = {"component"};
        a2ui::each_property(*kind, [&](const a2ui::Property &one) {
            own_keys.push_back(one.key);
            if (one.is(a2ui::REQUIRED)) {
                own_required.push_back(one.key);
            }
            return true;
        });
        for (auto *all : {&keys, &required, &own_keys, &own_required}) {
            std::sort(all->begin(), all->end());
        }
        // What two groups share, such as `changed`, is there once in the catalog
        own_keys.erase(std::unique(own_keys.begin(), own_keys.end()), own_keys.end());
        CHECK(keys == own_keys && required == own_required);
        count++;
        for (const a2ui::Write *write = kind->writes; write && write->on; write++) {
            const a2ui::Property *callback = a2ui::option_of(*kind, write->on);
            CHECK(callback && callback->type == a2ui::Type::Action);
            const auto is_arg = [&](const char *arg) {
                const char *const *one = callback->texts;
                while (one && *one && std::string(*one) != arg) {
                    one++;
                }
                return one && *one;
            };
            for (const a2ui::Pair *one = write->puts; one && one->first; one++) {
                CHECK(is_arg(one->second) && (write->into || a2ui::option_of(*kind, one->first)));
            }
            for (const a2ui::Pair *one = write->where; one && one->first; one++) {
                CHECK(is_arg(one->second));
            }
            for (const char *option : {write->into, write->toggles, write->orders}) {
                CHECK(!option || a2ui::option_of(*kind, option));
            }
        }
    }
    CHECK(count == static_cast<int>(components.find("components")->items.size()));
    printf("A2UI: %d components are in the table as they are in the catalog\n", count);
}

// --- What the cases can't say -------------------------------------------------------------------------------------

static std::string create(const std::string &components, const std::string &data = "{}", const std::string &more = "")
{
    return R"({"version": "1.0", "createSurface": {"surfaceId": "main", "catalogId": ")" + std::string(a2ui::catalog::ARXENAL) + "\", \"components\": [" + components + "], \"dataModel\": " + data + more + "}}";
}
static std::string update(const std::string &components) { return R"({"version": "1.0", "updateComponents": {"surfaceId": "main", "components": [)" + components + "]}}"; }
static std::string put(const std::string &path, const std::string &value) { return R"({"version": "1.0", "updateDataModel": {"surfaceId": "main", "path": ")" + path + R"(", "value": )" + value + "}}"; }
static const std::string BASIC = R"("catalogId": "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json")";

static std::vector<Component *> on(Stage &stage)        // All of them, as they are in the tree
{
    std::vector<Component *> all;
    const std::function<void(lv_obj_t *)> look = [&](lv_obj_t *in) {
        for (uint32_t i = 0; i < lv_obj_get_child_count(in); i++) {
            lv_obj_t *child = lv_obj_get_child(in, static_cast<int32_t>(i));
            if (Component *one = Component::of(child)) {
                all.push_back(one);
            }
            look(child);
        }
    };
    look(stage.root());
    return all;
}
template <class T = Component> static T *named(Stage &stage, const std::string &id)
{
    for (Component *one : on(stage)) {
        if (one->id() == id) {
            return static_cast<T *>(one);
        }
    }
    return nullptr;
}

static void what_stays()
{
    part = "what stays";
    Agent agent(*fonts);
    agent.send(create(R"({"id": "root", "component": "Page", "children": ["name", "level", "both", "list"]}, {"id": "name", "component": "TextField", "label": "Name", "value": {"@path": "/name"}},
        {"id": "level", "component": "Slider", "label": "Level", "value": {"@path": "/level"}}, {"id": "both", "component": "Text", "text": {"@call": "formatString", )" + BASIC + R"(, "args": {"value": "${/name} ${/level}"}}},
        {"id": "list", "component": "Card", "children": {"componentId": "one", "path": "/all"}}, {"id": "one", "component": "Button", "label": {"@path": "name"}, "onPress": {"event": {"name": "go", "context": {"is": {"@path": "name"}}}}})",
        R"({"name": "Ada", "level": 5, "all": [{"name": "A"}, {"name": "B"}, {"name": "C"}]})"));
    Stage &stage = agent.stage("main");
    TextField *name = named<TextField>(stage, "name");
    CHECK(name && name->value() == "Ada");
    // Typed letter by letter, with everything made anew by each: the same field, and the dial at the same place
    stage.focus(name, 0, true);
    name->enter("x"), name->enter("y"), name->erase();
    CHECK(named<TextField>(stage, "name") == name && name->value() == "xAda" && stage.focused() == name);
    CHECK(agent.renderer->shown("main").find("xAda 5") != std::string::npos && agent.sent.items.empty());
    name->enter("z");
    CHECK(name->value() == "xzAda");                    // The caret is where it was
    // What the agent puts there is another value, in the same field
    agent.send(put("/name", R"("Grace")"));
    CHECK(named<TextField>(stage, "name") == name && name->value() == "Grace");
    // A slider that is held is turned on, whoever changes what is beside it
    Slider *level = named<Slider>(stage, "level");
    stage.let_go(), stage.focus(level, 0, true);
    stage.turn(1), agent.send(put("/other", "1")), stage.turn(1);
    CHECK(named<Slider>(stage, "level") == level && level->value() > 6 && stage.held());
    CHECK(agent.renderer->shown("main").find("Grace " + a2ui::number_as_text(level->value())) != std::string::npos);
    // One in a list is the same wherever it goes, and the dial stays on it
    stage.let_go();
    Component *second = named(stage, "one-2");
    stage.turn_to(second, 0);
    agent.send(put("/all", R"([{"name": "New"}, {"name": "B"}, {"name": "C"}])"));
    CHECK(named(stage, "one-2") == second && stage.focused() == second);
    stage.press();
    CHECK(agent.sent.items.size() == 1 && agent.sent.items[0].find("message")->find("action")->find("context")->find("is")->text == "B");
    // Another option makes it anew, in its place, and the dial is on that
    const size_t many = on(stage).size();
    agent.send(update(R"({"id": "one", "component": "Button", "label": {"@path": "name"}, "variant": "ghost"})"));
    CHECK(on(stage).size() == many && stage.focused() && stage.focused()->id() == "one-2" && named(stage, "one-2") != second);
    CHECK(offered(stage).items[2].find("label")->text == "New" && offered(stage).items[3].find("label")->text == "B");
    // A field that a check goes by another place says so at once
    agent.send(update(R"({"id": "name", "component": "TextField", "label": "Name", "value": {"@path": "/name"}, "@checks": [{"condition": {"@path": "/fine"}, "message": "Not yet"}]})"));
    CHECK(offered(stage).items[0].find("why_not"));
    agent.send(put("/fine", "true"));
    CHECK(!offered(stage).items[0].find("why_not"));
}

static void what_is_gone()
{
    part = "what is gone";
    Agent agent(*fonts);
    CHECK(a2ui::Renderer::capabilities() == R"({"1.0":{"supportedCatalogIds":["https://arxenal.net/a2ui/arxenal.catalog.json","https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json"]}})");
    // A view of a surface that isn't there yet, one whose object the app takes away, and two of one surface
    lv_obj_t *beside = lv_obj_create(nullptr), *other = lv_obj_create(nullptr);
    Metrics metrics = Metrics::of(466, 466, true);
    const Theme theme{paper(), metrics, *fonts, {}};
    auto early = std::make_unique<a2ui::View>(*agent.renderer, "main", beside, theme), taken = std::make_unique<a2ui::View>(*agent.renderer, "main", other, theme);
    CHECK(!early->stage());
    int told = 0;
    agent.renderer->on_change([&] { told++; });
    const std::string page = R"({"id": "root", "component": "Page", "children": ["go", "ask"]}, {"id": "go", "component": "Button", "label": "Go", "onPress": {"event": {"name": "go"}}},
        {"id": "ask", "component": "Dialog", "title": "Pay?", "buttons": [{"label": "Yes", "onPress": {"event": {"name": "yes"}}}], "onClosed": {"event": {"name": "closed"}}})";
    agent.send(create(page));
    CHECK(told == 1 && early->stage() && taken->stage() && early->stage()->registry().contexts().size() == 2);
    lv_obj_delete(other);
    CHECK(!taken->stage());
    agent.send(put("/a", "1"));
    // Closed on one, it is closed on both, and told once
    early->stage()->registry().operate("yes", {});
    CHECK(agent.stage("main").registry().contexts().size() == 1 && agent.sent.items.size() == 2);
    // What the agent takes away closes without anybody having closed it
    agent.sent.items.clear();
    agent.send(update(R"({"id": "ask", "component": "Dialog", "title": "Again?", "onClosed": {"event": {"name": "closed"}}})"));
    CHECK(early->stage()->registry().contexts().size() == 2);
    agent.send(update(R"({"id": "root", "component": "Page", "children": ["go"]})"));
    sim::run(100);
    CHECK(early->stage()->registry().contexts().size() == 1 && agent.sent.items.empty());
    // A press on what was something else when it was drawn
    const a2ui::Teller old = agent.entry("main", "go")->teller;
    agent.send(update(R"({"id": "go", "component": "Button", "label": "Go", "onPress": {"event": {"name": "new"}}})"));
    agent.engine().tell(old, "on_press", JsonValue::list());
    CHECK(agent.sent.items.empty());
    // An app that hands in messages while it is told: one after the other, and the surface may be gone by then
    int inside = 0;
    agent.told = [&](const JsonValue &one) {
        if (one.find("message")->find("action")) {
            agent.send(update(R"({"id": "x", "component": "Nothing"})"));
            agent.send(R"({"version": "1.0", "deleteSurface": {"surfaceId": "main"}})");
            inside = static_cast<int>(agent.sent.items.size());
        }
    };
    early->stage()->registry().operate("go", {});
    CHECK(inside == 1 && agent.sent.items.size() == 2 && !early->stage() && agent.renderer->surfaces().empty() && lv_obj_get_child_count(beside) == 0);
    agent.told = {};
    // The renderer goes before the view
    agent.send(create(page));
    Stage *stage = early->stage();
    agent.views.clear();
    agent.renderer.reset();
    agent.sent.items.clear();
    CHECK(early->stage() == stage && stage->registry().operate("yes", {}) == Result::Done && agent.sent.items.empty());
    early.reset(), taken.reset();
    CHECK(lv_obj_get_child_count(beside) == 0);
    // A wheel that springs back as the agent takes it away. The app hears of that, and takes the view away
    int heard = 0;
    std::unique_ptr<a2ui::View> bend;
    a2ui::App app;
    app.send = [&](const std::string &message, const std::string &) { heard += message.find("bend") != std::string::npos, bend.reset(); };
    a2ui::Renderer springs(app);
    springs.on_change([&] { heard += 100; });
    bend = std::make_unique<a2ui::View>(springs, "main", beside, theme);
    springs.receive(create(R"({"id": "root", "component": "Page", "children": ["w", "b"]}, {"id": "b", "component": "Button", "label": "B"}, {"id": "w", "component": "Fader", "label": "Bend", "min": -10, "max": 10, "sprung": true, "value": {"@path": "/w"}, "onChange": {"event": {"name": "bend"}}})", R"({"w": 5})"));
    bend->stage()->focus(named(*bend->stage(), "w"), 0, true);
    CHECK(bend->stage()->held());
    springs.receive(put("/w", "7"));
    springs.receive(update(R"({"id": "w", "component": "Fader", "label": "Bend", "min": -10, "max": 10, "sprung": true, "disabled": true, "value": {"@path": "/w"}, "onChange": {"event": {"name": "bend"}}})"));
    CHECK(heard % 100 == 1 && !bend && lv_obj_get_child_count(beside) == 0);
    CHECK(springs.shown("main").find("\"value\":0") != std::string::npos);
    lv_obj_delete(beside);
}

// The dial, a key and a finger come to what an agent opened (172)
static void who_asked()
{
    part = "who asked";
    Agent agent(*fonts);
    agent.send(create(R"({"id": "root", "component": "Page", "children": ["go", "ask"]}, {"id": "go", "component": "Button", "label": "Go"})"));
    Stage &stage = agent.stage("main");
    stage.press();
    CHECK(stage.focused() && stage.focused()->id() == "go");
    const std::string pick = R"({"id": "ask", "component": "Chooser", "list": {"title": "Which", "items": [{"label": "One"}, {"label": "Two"}], "onPick": {"event": {"name": "pick"}}}})";
    agent.send(update(pick));
    stage.press();
    CHECK(agent.sent.items.empty());                        // It was on its way to the button
    stage.press();
    CHECK(agent.sent.items.size() == 1);
    // To hold something is a press as well
    agent.send(update(R"({"id": "ask", "component": "Sheet", "title": "Erase", "children": ["hold"]}, {"id": "hold", "component": "HoldToConfirm", "label": "Erase", "ms": 300, "onConfirm": {"event": {"name": "erase"}}})"));
    agent.sent.items.clear();
    stage.focus(named(stage, "hold"));
    stage.press_down(), sim::run(500), stage.press_up();
    CHECK(agent.sent.items.empty());
    stage.press_down(), sim::run(500), stage.press_up();
    CHECK(agent.sent.items.size() == 1);
    // What a person's own action opened is as always: the first press is one
    agent.send(update(R"({"id": "ask", "component": "Text", "text": "Nothing"}, {"id": "go", "component": "Menu", "label": "More", "items": [{"label": "Share", "onPress": {"event": {"name": "share"}}}]})"));
    agent.sent.items.clear();
    stage.focus(named(stage, "go")), stage.press();
    sim::run(50), stage.press();
    CHECK(agent.sent.items.size() == 1);
}

static void limits_of_a_chip()
{
    part = "limits";
    Agent agent(*fonts);
    const a2ui::Limits limits;
    const auto error = [&] {
        const JsonValue *one = agent.sent.items.empty() ? nullptr : agent.sent.items[0].find("message")->find("error");
        const std::string code = one ? one->find("code")->text : std::string();
        agent.sent.items.clear();
        return code;
    };
    // What isn't JSON is no object
    agent.renderer->receive("{\"version\": \"1.0\", ");
    CHECK(error() == "VALIDATION_FAILED");
    agent.renderer->receive("");
    CHECK(error() == "VALIDATION_FAILED");
    agent.renderer->receive(std::string(100000, '['));
    CHECK(error() == "LIMIT_EXCEEDED");                     // Too many bytes
    agent.renderer->receive(std::string(1000, '['));
    CHECK(error() == "RECURSION_LIMIT_EXCEEDED");
    agent.send(create(R"({"id": "root", "component": "Page", "children": ["t"]}, {"id": "t", "component": "Text", "text": {"@path": "/t"}})"));
    // Data that grows for ever, in depth and in width
    std::string path;
    for (int i = 0; i < 40; i++) {
        path += "/a";
        agent.send(put(path, "1"));
        agent.send(put(path, "{}"));
    }
    CHECK(error() == "LIMIT_EXCEEDED");
    const std::string large = "\"" + std::string(40000, 'x') + "\"";
    for (int i = 0; i < 20; i++) {
        agent.send(put("/t" + std::to_string(i), large));
    }
    CHECK(error() == "LIMIT_EXCEEDED" && agent.renderer->bytes("main") < static_cast<size_t>(limits.surface_bytes) + 20000);
    agent.send(put("", "{}")), agent.send(put("/list/900", "1")), agent.send(put("/list/1001", "1"));
    CHECK(error() == "DATA_ERROR");
    // Components as well
    for (int i = 0; i < 8; i++) {
        agent.send(update(R"({"id": "x)" + std::to_string(i) + R"(", "component": "Text", "text": )" + large + "}"));
    }
    CHECK(error() == "LIMIT_EXCEEDED" && agent.renderer->bytes("main") < static_cast<size_t>(limits.surface_bytes) + 20000);
    // A template that makes a very long text of a short one
    agent.send(put("", "{}"));
    std::string many;
    for (int i = 0; i < 300; i++) {
        many += "${/w}";
    }
    agent.sent.items.clear();
    agent.send(update(R"({"id": "t", "component": "Text", "text": {"@call": "formatString", )" + BASIC + R"(, "args": {"value": ")" + many + "\"}}}"));
    agent.send(put("/w", "\"" + std::string(2000, 'y') + "\""));
    CHECK(error() == "LIMIT_EXCEEDED" && agent.renderer->shown("main").size() < 2200);
    // Patterns that would take long together
    agent.send(R"({"version": "1.0", "deleteSurface": {"surfaceId": "main"}})");
    agent.send(create(R"({"id": "root", "component": "Page", "children": ["t"]})"));
    std::string many_checks;
    for (int i = 0; i < 60; i++) {
        many_checks += (i ? ", " : "") + std::string(R"({"condition": {"@call": "or", )") + BASIC + R"(, "args": {"values": [true, {"@call": "regex", )" + BASIC + R"(, "args": {"value": {"@path": "/w"}, "pattern": "(y?){900}z"}}]}}})";
    }
    agent.send(put("/w", "\"" + std::string(1000, 'y') + "\""));
    agent.sent.items.clear();
    agent.send(update(R"({"id": "t", "component": "TextField", "label": "T", "@checks": [)" + many_checks + "]}"));
    CHECK(error() == "EXPRESSION_ERROR");
    // One that counts nothing, over and over, and brackets in brackets
    int64_t work = 9000000;
    CHECK(a2ui::look_for("^((((?:){5000}){5000}){5000}){5000}$", "", work) == a2ui::Match::Found && a2ui::look_for("(((((|){5000}){5000}){5000}){5000}){5000}", "", work) == a2ui::Match::BadPattern);
    CHECK(a2ui::look_for("^(?:(?=a{100})a){40}", std::string(200, 'a'), work) == a2ui::Match::Found);
    CHECK(a2ui::look_for(std::string(100, '(') + std::string(100, ')'), "x", work) == a2ui::Match::BadPattern);
    // Ever new places for a secret: none is forgotten, so in the end all of it is one
    agent.send(R"({"version": "1.0", "deleteSurface": {"surfaceId": "main"}})");
    agent.send(create(R"({"id": "root", "component": "Page", "children": ["p", "t"]}, {"id": "t", "component": "Text", "text": {"@path": "/s0"}})", "{}", R"(, "sendDataModel": true)"));
    for (int i = 0; i < 80; i++) {
        agent.send(update(R"({"id": "p", "component": "SecretField", "label": "P", "value": {"@path": "/s)" + std::to_string(i) + "\"}, \"onChange\": {\"event\": {\"name\": \"x\"}}}"));
        JsonValue typed = JsonValue::list();
        typed.items.emplace_back("hunter" + std::to_string(i));
        agent.engine().tell(agent.entry("main", "p")->teller, "on_change", typed);
    }
    CHECK(a2ui::compact(agent.sent).find("hunter") == std::string::npos && agent.renderer->shown("main").find("hunter0") == std::string::npos);
    // Ever new lists in lists: their numbers are forgotten, and none is given twice
    agent.send(R"({"version": "1.0", "deleteSurface": {"surfaceId": "main"}})");
    agent.send(create(R"({"id": "root", "component": "Page", "children": {"componentId": "in", "path": "/all"}}, {"id": "in", "component": "Card", "children": {"componentId": "b", "path": "all"}}, {"id": "b", "component": "Button", "label": {"@path": "n"}})"));
    int highest = 0;
    for (int i = 0; i < 300; i++) {
        agent.send(put("/all", R"([{"id": "x)" + std::to_string(i) + R"(", "all": [{"n": ")" + std::to_string(i) + "\"}]}]"));
        const std::string id = offered(agent.stage("main")).items[0].find("id")->text;
        highest = LV_MAX(highest, atoi(id.substr(id.rfind('-') + 1).c_str()));
        if (i > 250) {
            CHECK(atoi(id.substr(id.rfind('-') + 1).c_str()) == highest);
        }
    }
    CHECK(agent.renderer->bytes("main") < 60000);
}

static void small_things()
{
    part = "small things";
    using a2ui::number_as_text;
    const std::pair<double, const char *> numbers[] = {{21.5, "21.5"}, {0.1, "0.1"}, {1e21, "1e+21"}, {123456789012345680000.0, "123456789012345680000"}, {1e-7, "1e-7"}, {0.000001, "0.000001"}, {-0.0, "0"}, {5e-324, "5e-324"}, {1.7976931348623157e308, "1.7976931348623157e+308"}, {100, "100"}, {-1234.5, "-1234.5"}, {0.30000000000000004, "0.30000000000000004"}};
    for (const auto &[number, text] : numbers) {
        CHECK(number_as_text(number) == text);
    }
    // As a browser writes them in English
    struct {
        const char *call, *gives;
    } const formats[] = {{R"("formatNumber", {"value": 0.0005})", "0.001"}, {R"("formatNumber", {"value": 999999.9999})", "1,000,000"}, {R"("formatNumber", {"value": 1.005, "decimals": 2})", "1.01"}, {R"("formatNumber", {"value": -2.5, "decimals": 0})", "-3"},
                         {R"("formatNumber", {"value": 12, "decimals": 3})", "12.000"}, {R"("formatNumber", {"value": 1e21})", "1,000,000,000,000,000,000,000"}, {R"("formatNumber", {"value": 0})", "0"}, {R"("formatCurrency", {"value": 1.005, "currency": "kwd"})", "KWD\u00A01.005"},
                         {R"("formatCurrency", {"value": 0.5, "currency": "AUD"})", "A$0.50"}, {R"("formatDate", {"value": "2024-02-29T00:05Z", "format": "EEEE h:mm a 'o''clock' yyyy"})", "Thursday 12:05 AM o'clock 2024"}, {R"("formatDate", {"value": -1, "format": "yyyy-MM-dd HH:mm:ss"})", "1969-12-31 23:59:59"},
                         {R"("formatDate", {"value": 951782400000, "format": "d MMMM yyyy"})", "29 February 2000"}};
    for (const auto &[call, gives] : formats) {
        const std::string text = call;
        const size_t comma = text.find(',');
        a2ui::Arguments given;
        given.all = read_json(text.substr(comma + 1)).value.members;
        a2ui::Room room;
        JsonValue is;
        std::string why;
        CHECK(a2ui::work_out(text.substr(1, comma - 2), given, room, is, why) && is.text == gives);
        if (is.text != gives) {
            printf("%s: %s\n", call, is.text.c_str());
        }
    }
    // Something that isn't a list where one has to be, which only a template can say
    Agent agent(*fonts);
    agent.send(create(R"({"id": "root", "component": "Page", "children": ["t"]}, {"id": "t", "component": "Text", "text": {"@call": "formatString", )" + BASIC + R"(, "args": {"value": "${and(values: 1)}"}}})"));
    CHECK(agent.sent.items.size() == 1);
    // A picture that comes later
    static bool loaded;
    a2ui::App app;
    app.allows_picture = [](const std::string &) { return true; };
    app.picture = [](const std::string &) { return loaded ? &Agent::PICTURE : nullptr; };
    a2ui::Renderer renderer(app);
    a2ui::View view(renderer, "main", agent.screen, agent.stage("main").theme());
    renderer.receive(create(R"({"id": "root", "component": "Page", "children": ["a"]}, {"id": "a", "component": "Avatar", "name": "Ada", "picture": "https://pictures.example/ada.png"})"));
    CHECK(view.stage());
    loaded = true;
    renderer.pictures_changed();
    // The field of a list that comes after it, and one that is made anew
    agent.send(update(R"({"id": "root", "component": "Page", "children": ["find", "songs"]}, {"id": "find", "component": "SearchField", "label": "Find", "list": "songs", "value": "ha"}, {"id": "songs", "component": "List", "title": "Songs", "items": [{"label": "Intro"}, {"label": "Harbour"}]})"));
    CHECK(offered(agent.stage("main")).items[1].find("items")->items.size() == 1);
    // Lines that are added to a log, and others in place of them
    agent.send(update(R"({"id": "root", "component": "Page", "children": ["log"]}, {"id": "log", "component": "LogView", "label": "Log", "lines": {"@path": "/log"}})"));
    agent.send(put("/log", R"(["a", "b"])"));
    LogView *log = named<LogView>(agent.stage("main"), "log");
    agent.send(put("/log/2", R"("c")"));
    CHECK(log && named<LogView>(agent.stage("main"), "log") == log && log->count() == 3);
    agent.send(put("/log", R"(["x"])"));
    CHECK(log->count() == 1);
}

// --- Messages that nobody would write -----------------------------------------------------------------------------

static void odd_messages(int seeds)
{
    std::vector<JsonValue> all;
    for (const char *name : {"surfaces", "wrong", "values", "lists", "families", "actions", "basic", "limits", "safety"}) {
        const JsonValue file = read_file(cases_dir + "/" + name + ".json");
        for (const JsonValue &one : file.find("cases")->items) {
            for (const JsonValue &step : one.find("steps")->items) {
                if (const JsonValue *message = step.find("send")) {
                    all.push_back(*message);
                }
            }
        }
    }
    const JsonValue odd = read_json(R"([null, 0, -1, 1e308, "", "root", "\u0000", [], {}, true, {"@path": "/"}, {"@path": ""}, {"@call": "formatString", "args": {}}, {"@call": "@index"}, {"componentId": "root", "path": "/"}, "${", "/a~", ["a", "a"], {"@@path": 1}])").value;
    size_t drawn = 0;
    int done = 0;
    for (int seed = 1; seed <= seeds; seed++) {
        std::minstd_rand any(static_cast<unsigned>(seed));
        const auto below = [&](size_t most) { return static_cast<size_t>(any() % most); };
        const std::function<JsonValue(const JsonValue &)> bend = [&](const JsonValue &value) -> JsonValue {
            if (below(90) == 0) {
                return odd.items[below(odd.items.size())];
            }
            JsonValue made = value;
            for (JsonValue &one : made.items) {
                one = bend(one);
            }
            for (auto &[key, one] : made.members) {
                one = key == "version" || key == "surfaceId" || key == "catalogId" ? one : bend(one);
            }
            for (auto &one : made.members) {
                one.first = below(400) == 0 && !made.find("odd") ? "odd" : one.first;
            }
            return made;
        };
        Agent agent(*fonts, nullptr, seed % 2 ? Agent::contract() : a2ui::Limits());
        bool no_place = false;
        for (int i = 0; i < 60; i++) {
            if (i % 6 == 5) {
                agent.send(R"({"version": "1.0", "deleteSurface": {"surfaceId": "main"}})");
            }
            agent.send(bend(all[below(all.size())]));
            const std::string where = "seed " + std::to_string(seed) + ", message " + std::to_string(i) + ", ";
            const size_t before = agent.sent.items.size();
            for (int k = 0; k < 4; k++) {
                for (const std::string &id : agent.renderer->surfaces()) {
                    if (!agent.views.count(id) || !agent.views.at(id)->stage()) {
                        continue;
                    }
                    Stage &stage = agent.stage(id);
                    drawn += on(stage).size();
                    const std::vector<Affordance> offers = stage.registry().list();
                    const size_t what = below(6);
                    if (what < 2) {
                        what ? stage.press() : stage.turn(static_cast<int>(below(5)) - 2);
                    } else if (!offers.empty()) {
                        const Affordance &one = offers[below(offers.size())];
                        Operation operation;
                        operation.key = one.confirm == Confirm::None ? "" : stage.registry().key();
                        operation.op = one.confirm != Confirm::None ? Op::Confirm : one.kind == Kind::Toggle ? Op::Flip : one.kind == Kind::Range ? Op::Set : is_choice(one) ? Op::Choose : one.kind == Kind::List ? Op::Select : Op::Invoke;
                        operation.on = below(2) == 1;
                        operation.value = one.min + (one.max - one.min) * static_cast<float>(below(5)) / 4;
                        operation.option = one.items.empty() ? "" : one.items[below(one.items.size())].id;
                        done += stage.registry().operate(one.id, operation) == Result::Done;
                    }
                }
                agent.follow();
                sim::run(5);
            }
            for (size_t k = before; k < agent.sent.items.size(); k++) {     // A grid that tells of a pad and its amount in one go, one with a place in the data and one without
                const JsonValue *error = agent.sent.items[k].find("message")->find("error");
                no_place = no_place || (error && error->find("code")->text == "DATA_ERROR");
            }
            if (!no_place && !as_if_new(agent, where)) {
                puts(agent.renderer->shown("main").c_str());
                return;
            }
        }
        for (const JsonValue &one : agent.sent.items) {
            checks++;
            failures += one.find("message")->members.size() != 2;
        }
    }
    part = "odd messages";
    CHECK(drawn > 2000 && done > 500);
    printf("A2UI: %d times 60 messages that nobody would write, with %zu components drawn and %d operations done\n", seeds, drawn, done);
}

// Puts into the steps of a file of cases what comes of them here, for a person to read before it counts. What is as after the step before is left out
static void record(const std::string &path)
{
    JsonValue file = read_file(path);
    for (JsonValue &one : file.at("cases").items) {
        Agent agent(*fonts, one.find("app"), Agent::contract());
        JsonValue shows = JsonValue::object(), offers = JsonValue::object();
        for (JsonValue &step : one.at("steps").items) {
            const JsonValue is = agent.step(step);
            JsonValue now = JsonValue::object();
            for (const char *what : {"send", "do"}) {
                if (const JsonValue *said = step.find(what)) {
                    now.add(what, *said);
                }
            }
            for (const char *what : {"gives", "sends", "opened", "another_key"}) {
                if (const JsonValue *came = is.find(what); came && !(came->is(JsonKind::List) && came->items.empty())) {
                    now.add(what, *came);
                }
            }
            for (const auto &[what, before] : {std::pair("shows", &shows), std::pair("offers", &offers)}) {
                if (const JsonValue &came = *is.find(what); !difference(came, *before).empty()) {
                    now.add(what, came);
                    *before = came;
                }
            }
            step = std::move(now);
        }
    }
    fputs(write_json(file).c_str(), stdout);
}

int main(int count, char **arguments)
{
    if (count < 3) {
        fprintf(stderr, "test_a2ui <font> <catalogue> [one case], or test_a2ui <font> <catalogue> --set [<part> <parts>], or test_a2ui <font> --record <file of cases>\n");
        return 2;
    }
    sim::start(466, 466, arguments[1]);
    static const Fonts all(sim::font(TEXT_SIZES[0]), sim::font(TEXT_SIZES[1]), sim::font(TEXT_SIZES[2]), sim::font(TEXT_SIZES[3]));
    fonts = &all;
    if (std::string(arguments[2]) == "--record" && count > 3) {
        record(arguments[3]);
        return 0;
    }
    cases_dir = std::string(arguments[2]) + "/a2ui/cases";
    const std::string only = count > 3 ? arguments[3] : "";
    if (one_alone || only == "--set") {
        part_of_all = count > 5 ? atoi(arguments[4]) : 0, parts_of_all = count > 5 ? LV_MAX(1, atoi(arguments[5])) : 1;
        set_is_made(arguments[2]);
        an_app_that_says_no(arguments[2]);
        printf("A2UI: %d checks, %d failed\n", checks, failures);
        return failures ? 1 : 0;
    }
    all_cases(only);
    if (only.empty()) {
        all_functions();
        all_patterns();
        the_table(arguments[2]);
        all_pages(arguments[2]);
        what_stays();
        what_is_gone();
        who_asked();
        limits_of_a_chip();
        small_things();
        const char *seeds = getenv("ARXENAL_A2UI_SEEDS");
        odd_messages(seeds ? atoi(seeds) : 40);
    }
    printf("A2UI: %d checks, %d failed\n", checks, failures);
    return failures ? 1 : 0;
}
