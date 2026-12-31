// How much stack the kit needs, with LVGL drawing in it: run.sh stack. A hint and no promise, as a chip's compiler makes other frames
#include <algorithm>
#include <string>
#include <vector>
#include "arxenal/a2ui.hpp"
#include "arxenal/arxenal.hpp"
#include "sim.hpp"
#include "specimens.hpp"
#include "stack/painted.hpp"

// What an agent's messages take: as deep as they may be, and a small one, each with what is drawn of it and without
static void agents(const Fonts &fonts)
{
    const std::string begin = R"({"version": "1.0", "createSurface": {"surfaceId": "main", "catalogId": "https://arxenal.net/a2ui/arxenal.catalog.json", "components": [)", basic = R"("catalogId": "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json")";
    std::string cards, calls = R"("x")", lists = "1", brackets;
    const a2ui::Limits limits;
    for (int i = 1; i < limits.depth; i++) {
        cards += R"(, {"id": "c)" + std::to_string(i) + R"(", "component": "Card", "children": ["c)" + std::to_string(i + 1) + "\"]}";
        calls = R"({"@call": "formatString", )" + basic + R"(, "args": {"value": )" + calls + "}}";
    }
    for (int i = 0; i < limits.message_depth - 3; i++) {
        lists = "[" + lists + "]";
    }
    for (int i = 0; i < 12; i++) {
        brackets = "(" + brackets + "a?)";
    }
    const std::pair<const char *, std::string> all[] = {
        {"a page of two", begin + R"({"id": "root", "component": "Page", "children": ["a", "b"]}, {"id": "a", "component": "Text", "text": "Hello"}, {"id": "b", "component": "Button", "label": "Go"}]}})"},
        {"cards in cards", begin + R"({"id": "root", "component": "Card", "children": ["c1"]}, {"id": "c)" + std::to_string(limits.depth) + R"(", "component": "Text", "text": "Deep"})" + cards + "]}}"},
        {"calls in calls", begin + R"({"id": "root", "component": "Text", "text": )" + calls + "}]}}"},
        {"lists in lists", begin + R"({"id": "root", "component": "Text", "text": {"@path": "/a"}}], "dataModel": {"a": )" + lists + "}}}"},
        {"a pattern of brackets", begin + R"({"id": "root", "component": "Text", "text": {"@call": "regex", )" + basic + R"(, "args": {"value": "aaaa", "pattern": ")" + brackets + "\"}}}]}}"},
    };
    for (const auto &[name, message] : all) {
        size_t took[2];
        for (const bool drawn : {false, true}) {
            lv_obj_t *screen = lv_obj_create(nullptr);
            {
                a2ui::Renderer agent({});
                std::unique_ptr<a2ui::View> view(drawn ? new a2ui::View(agent, "main", screen, Theme{graphite(), Metrics::of(466, 466, true), fonts, {}}) : nullptr);
                took[drawn] = stack_of([&] { agent.receive(message); });
            }
            lv_obj_delete(screen);
        }
        printf("a message of an agent with %s: %zu bytes, and %zu with a view that makes the components\n", name, took[0], took[1]);
    }
}

int main(int, char **arguments)
{
    sim::start(466, 466, arguments[1]);
    static const Fonts fonts(sim::font(20), sim::font(26), sim::font(34), sim::font(64));
    std::vector<std::pair<size_t, std::string>> made, drawn, used, written;
    for (const Specimen &one : specimens()) {
        lv_obj_t *screen = lv_obj_create(nullptr);
        lv_screen_load(screen);
        const Ref<Stage> stage = Stage::create(screen, {graphite(), Metrics::of(466, 466, true), fonts, {}});
        made.push_back({stack_of([&] { one.show(screen, *stage); }), one.name});
        drawn.push_back({stack_of([&] { sim::run(300); }), one.name});
        used.push_back({stack_of([&] {
            for (int i = 0; i < 6; i++) {
                stage->turn(1), stage->press(), stage->turn(1), stage->back();
            }
        }), one.name});
        written.push_back({stack_of([&] { to_json(stage->registry(), {.app = "x", .more = true}); }), one.name});
        lv_obj_t *empty = lv_obj_create(nullptr);
        lv_screen_load(empty);
        lv_obj_delete(screen);
        sim::run(20);
    }
    for (auto [what, all] : {std::pair("making them", made), std::pair("laying out and drawing, with LVGL's own renderer", drawn), std::pair("turning and pressing", used), std::pair("writing the document", written)}) {
        std::sort(all.rbegin(), all.rend());
        printf("%s: %zu bytes with %s, %zu with %s, %zu with %s, and %zu with most\n", what, all[0].first, all[0].second.c_str(), all[1].first, all[1].second.c_str(), all[2].first, all[2].second.c_str(), all[all.size() / 2].first);
    }
    agents(fonts);
    return 0;
}
