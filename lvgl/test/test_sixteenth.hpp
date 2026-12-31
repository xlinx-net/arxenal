#pragma once

#include <cstring>

// What is whole on a round screen, names of fields, and what a finger gets: included by test_arx.cpp, after test_fifteenth.hpp. What the catalogue has as a case isn't here again

static const char *const LONG_V6 = "2001:db8:85a3:1111:2222:8a2e:370:7334";
// The longest that a host can be: 253 letters, in parts of 63 at most
static std::string longest_host() { return std::string(63, 'w') + "." + std::string(63, 'm') + "." + std::string(63, 'n') + "." + std::string(61, 'a'); }

struct FullLength {
    const char *name;
    std::function<Component *(lv_obj_t *)> make;
};
static std::vector<FullLength> of_full_length()
{
    return {
        {"row", [](lv_obj_t *in) { return row(in, {.label = "First number", .value = "192", .trailing = Trailing::Chevron, .on_press = [] {}}).get(); }},
        {"row to set", [](lv_obj_t *in) { return row(in, {.label = "Set to 255.255.255.255", .on_press = [] {}}).get(); }},
        {"row with an address", [](lv_obj_t *in) { return row(in, {.label = "Gateway", .value = "255.255.255.255", .trailing = Trailing::Chevron, .on_press = [] {}}).get(); }},
        {"row with a long address", [](lv_obj_t *in) { return row(in, {.label = "Name server", .detail = "Asked first", .value = LONG_V6, .icon = &icons::wifi, .trailing = Trailing::Chevron, .on_press = [] {}}).get(); }},
        {"rows of a table", [](lv_obj_t *in) { return key_values(in, {.title = "Network", .rows = {{.label = "Address", .value = "255.255.255.255"}, {.label = "Name server", .value = LONG_V6}}}).get(); }},
        {"ipv4", [](lv_obj_t *in) { return ipv4_field(in, {.label = "Gateway", .value = "255.255.255.255"}).get(); }},
        {"ipv6", [](lv_obj_t *in) { return ipv6_field(in, {.label = "Address", .value = LONG_V6}).get(); }},
        {"prefix", [](lv_obj_t *in) { return prefix_field(in, {.label = "Prefix", .value = 32}).get(); }},
        {"mask", [](lv_obj_t *in) { return mask_field(in, {.label = "Mask", .value = "255.255.255.255"}).get(); }},
        {"cidr", [](lv_obj_t *in) { return cidr_field(in, {.label = "Network", .value = "255.255.255.255/32"}).get(); }},
        {"cidr of six", [](lv_obj_t *in) { return cidr_field(in, {.label = "Network", .value = std::string(LONG_V6) + "/128"}).get(); }},
        {"port", [](lv_obj_t *in) { return port_field(in, {.label = "Port", .value = 65535}).get(); }},
        {"host", [](lv_obj_t *in) { return host_field(in, {.label = "Host", .value = longest_host()}).get(); }},
        {"mac", [](lv_obj_t *in) { return mac_field(in, {.label = "Device", .value = "88:88:88:88:88:88"}).get(); }},
        {"date", [](lv_obj_t *in) { return date_field(in, {.label = "Day", .value = "2026-09-30", .week = true}).get(); }},
        {"date with letters first", [](lv_obj_t *in) { return date_field(in, {.label = "Day", .value = "2026-09-30", .order = DateOrder::MonthDayYear}).get(); }},
        {"dates", [](lv_obj_t *in) { return date_range(in, {.label = "Away", .value = "2026-09-20/2026-09-30"}).get(); }},
        // The same with a place that says that there is none, which takes room from them
        {"ipv4, or none", [](lv_obj_t *in) { return ipv4_field(in, {.label = "Gateway", .value = "255.255.255.255", .allow_empty = true}).get(); }},
        {"ipv6, or none", [](lv_obj_t *in) { return ipv6_field(in, {.label = "Address", .value = LONG_V6, .allow_empty = true}).get(); }},
        {"prefix, or none", [](lv_obj_t *in) { return prefix_field(in, {.label = "Prefix", .value = 32, .allow_empty = true}).get(); }},
        {"mask, or none", [](lv_obj_t *in) { return mask_field(in, {.label = "Mask", .value = "255.255.255.255", .allow_empty = true}).get(); }},
        {"cidr, or none", [](lv_obj_t *in) { return cidr_field(in, {.label = "Network", .value = "255.255.255.255/32", .allow_empty = true}).get(); }},
        {"cidr of six, or none", [](lv_obj_t *in) { return cidr_field(in, {.label = "Network", .value = std::string(LONG_V6) + "/128", .allow_empty = true}).get(); }},
        {"port, or none", [](lv_obj_t *in) { return port_field(in, {.label = "Port", .value = 65535, .allow_empty = true}).get(); }},
        {"mac, or none", [](lv_obj_t *in) { return mac_field(in, {.label = "Device", .value = "88:88:88:88:88:88", .allow_empty = true}).get(); }},
        {"date, or none", [](lv_obj_t *in) { return date_field(in, {.label = "Day", .value = "2026-09-30", .allow_empty = true}).get(); }},
        {"dates, or none", [](lv_obj_t *in) { return date_range(in, {.label = "Away", .value = "2026-09-20/2026-09-30", .allow_empty = true}).get(); }},
        {"length, or none", [](lv_obj_t *in) { return duration_field(in, {.label = "Trip", .value = 8553599, .allow_empty = true, .days = true}).get(); }},
        {"colour, or none", [](lv_obj_t *in) { return color_field(in, {.label = "Hull", .value = "#888888cc", .allow_empty = true, .alpha = true}).get(); }},
        {"code, or none", [](lv_obj_t *in) { return code_field(in, {.label = "Code", .value = "888888", .allow_empty = true}).get(); }},
        {"bytes, or none", [](lv_obj_t *in) { return hex_field(in, {.label = "Key", .bytes = 16, .value = "88888888888888888888888888888888", .allow_empty = true}).get(); }},
        {"note, or none", [](lv_obj_t *in) { return note_field(in, {.label = "Horn", .value = 1, .allow_empty = true}).get(); }},
        {"time", [](lv_obj_t *in) { return time_field(in, {.label = "Wake", .value = "20:58:58"}).get(); }},
        {"time, or none", [](lv_obj_t *in) { return time_field(in, {.label = "Wake", .value = "20:58:58", .allow_empty = true, .twelve = true}).get(); }},
        {"what is kept elsewhere", [](lv_obj_t *in) {
             const auto one = unseen_field(in, {.label = "Search", .entered = true, .mark = "1", .value = "a", .allow_empty = true});
             return one->set_mark("2"), one->set_label("Find"), one.get();
         }},
        {"one that is there elsewhere", [](lv_obj_t *in) { return unseen_field(in, {.label = "Search", .entered = true, .allow_empty = true}).get(); }},
        {"a port that nobody knows", [](lv_obj_t *in) { return port_field(in, {.label = "Port", .value = std::nullopt, .allow_empty = true}).get(); }},
        {"a code that nobody knows", [](lv_obj_t *in) { return code_field(in, {.label = "Code", .value = std::nullopt, .allow_empty = true}).get(); }},
        {"date on wheels", [](lv_obj_t *in) { return date_picker(in, {.label = "Day", .value = "2026-09-30"}).get(); }},
    };
}

static void whole_on_a_round_screen()
{
    for (const int size : {466, 240}) {
        sim::start(size, size, nullptr);
        const Fonts small(sim::font(10), sim::font(13), sim::font(18), sim::font(33));
        for (int skin = 0; skin < Skins::COUNT; skin++) {
            for (const FullLength &one : of_full_length()) {
                lv_obj_t *old = lv_screen_active(), *root = lv_obj_create(nullptr);
                lv_screen_load(root), lv_obj_delete(old);
                Metrics metrics = Metrics::of(size, size, true);
                metrics.animate = false;
                const Ref<Stage> stage = Stage::create(root, {Skins::at(skin), metrics, size > 400 ? *fonts : small, {}});
                const Ref<Page> all = page(root);
                button(all->content(), {.label = "Beside"});
                Component *it = one.make(all->content());
                sim::run(100);
                const auto look = [&](const std::string &how) {
                    const int before = texts_cut();
                    lv_obj_invalidate(root), sim::run(60);

                    const bool scrolls = !strcmp(one.name, "host") && !stage->held();       // Of the longest one the dial goes through all, and others hear it
                    CHECK(scrolls || texts_cut() == before);
                    if (!scrolls && texts_cut() != before) {
                        printf("%s at %d in %s, %s: cut\n", one.name, size, Skins::at(skin).name, how.c_str());
                    }
                };
                look("as it is");
                for (int stop = 0; stop < it->stops() && stop < 12; stop++) {
                    stage->turn_to(it, stop), look("on " + std::to_string(stop));
                    if (it->holds()) {
                        stage->focus(it, stop, true), look("held at " + std::to_string(stop));
                        const Box box = it->stop_box(stop);
                        CHECK(box.x >= 0 && box.right() <= it->size().w);
                        if (box.x < 0 || box.right() > it->size().w) {
                            printf("%s at %d in %s: %d is beyond, %d to %d of %d\n", one.name, size, Skins::at(skin).name, stop, box.x, box.right(), it->size().w);
                        }
                    }
                    stage->let_go();
                }
            }
        }
    }
    sim::start(466, 466, nullptr);
}
static void sixteenth_small_and_tiny() { small_and_tiny(" full_length "); }

// Every part of the examples that a finger can press and that is smaller than the smallest control: what is beside it, as far as a finger needs, is for that or for what is nearer. ARXENAL_SMALL lists them
static void large_enough_for_a_finger()
{
    struct Small {
        int count = 0, w = 0, h = 0, dead = 0;
    };
    std::map<std::string, Small> all;
    for (const auto &[width, height, round] : {std::tuple(390, 844, false), {466, 466, true}, {240, 240, true}}) {
        sim::start(width, height, nullptr);
        const Fonts phone(sim::font(17), sim::font(22), sim::font(28), sim::font(54)), small(sim::font(10), sim::font(13), sim::font(18), sim::font(33));
        for (const Specimen &one : specimens()) {
            lv_obj_t *old = lv_screen_active(), *root = lv_obj_create(nullptr);
            lv_screen_load(root), lv_obj_delete(old);
            const Ref<Stage> stage = Stage::create(root, {graphite(), Metrics::of(width, height, round), width == 390 ? phone : width == 240 ? small : *fonts, {}});
            one.in_column ? one.fill(page(root)->content(), *stage) : one.show(root, *stage);
            sim::run(700);
            const int least = stage->theme().control(Size::Small);
            const std::function<void(lv_obj_t *)> look = [&](lv_obj_t *in) {
                Component *it = Component::of(in);
                lv_area_t area;
                lv_obj_get_coords(in, &area);
                for (int i = 0; it && i < it->stops() && stage->usable(*it) && strcmp(one.name, "lets_through"); i++) {
                    const Box box = it->stops() == 1 ? Box{0, 0, it->size().w, it->size().h} : it->stop_box(i);
                    if (box.w <= 0 || (box.w >= least && box.h >= least)) {
                        continue;
                    }
                    Small &to = all[std::string(one.name) + " " + it->id() + " on " + std::to_string(width) + ", least " + std::to_string(least)];
                    to.w = to.count ? std::min(to.w, box.w) : box.w, to.h = to.count ? std::min(to.h, box.h) : box.h;
                    to.count++;
                    for (const auto &[x, y] : {std::pair(-1, 0), {1, 0}, {0, -1}, {0, 1}}) {
                        const int far = least / 2 - 1;
                        lv_point_t at = {area.x1 + box.cx() + x * far, area.y1 + box.cy() + y * far};
                        if (at.x < 0 || at.y < 0 || at.x >= width || at.y >= height || Box{area.x1 + box.x, area.y1 + box.y, box.w, box.h}.contains(at.x, at.y)) {
                            continue;
                        }
                        lv_obj_t *found = lv_indev_search_obj(root, &at);
                        const Component *is = found ? Component::of(found) : nullptr;
                        lv_area_t there = {};
                        if (is) {
                            lv_obj_get_coords(found, &there);
                        }
                        to.dead += !is || !is->stops() || (is->stops() > 1 && is->finger_stop(at.x - there.x1, at.y - there.y1) < 0);
                    }
                }
                for (uint32_t n = 0; n < lv_obj_get_child_count(in); n++) {
                    look(lv_obj_get_child(in, static_cast<int32_t>(n)));
                }
            };
            look(root);
        }
    }
    CHECK(all.size() > 100);
    for (const auto &[name, small] : all) {
        CHECK(small.dead == 0);
        if (small.dead || getenv("ARXENAL_SMALL")) {
            printf("%s: %d parts, the smallest %d x %d, %d places beside them are for nothing\n", name.c_str(), small.count, small.w, small.h, small.dead);
        }
    }
    sim::start(466, 466, nullptr);
}

// A finger that comes down a little beside the switch of a channel is on it, between two on the nearer, and what another control has stays with that
static void beside_a_small_switch()
{
    Screen screen;
    std::string heard;
    const auto one = mixer_strip(screen.column(), {.label = "Drums", .on_level = [](float) {}, .on_mute = [&](bool) { heard += "mute "; }, .on_solo = [&](bool) { heard += "solo "; }, .on_arm = [&](bool) { heard += "arm "; }});
    sim::run(300);
    const auto box_of = [&](const char *part) {
        const Box box = one->part_mark(part)->box;
        lv_area_t area;
        lv_obj_get_coords(one->obj(), &area);
        return Box{area.x1 + box.x, area.y1 + box.y, box.w, box.h};
    };
    const Box mute = box_of("mute"), solo = box_of("solo");
    CHECK(mute.h < screen.stage->theme().control(Size::Small));
    const bool side_by_side = solo.x >= mute.right();
    CHECK(side_by_side);
    sim::tap(mute.cx(), mute.y - 5), sim::tap(solo.cx(), solo.bottom() + 5);
    CHECK(heard == "mute solo ");
    sim::tap(mute.right(), mute.cy()), sim::tap(solo.x - 1, solo.cy());
    CHECK(heard == "mute solo mute solo " || solo.x == mute.right());
    sim::tap(mute.cx(), mute.y - 40);
    CHECK(heard.size() <= 20);
}

// What fits() says is what is drawn: nothing is cut, and all tabs are to be seen. With names of any length, in every skin, and on every kind of screen
static void it_fits_as_it_is_drawn()
{
    static const char *const WORDS[] = {"", "On", "Saw", "Triangle", "Slow", "Noise and rain", "Ä", "iiiiiiiiiiii", "WWWWW", "Auto"};
    std::mt19937 dice(16);
    const auto roll = [&](int count) { return static_cast<int>(dice() % static_cast<unsigned>(count)); };
    int yes = 0, no = 0;
    for (const auto &[width, height, round] : {std::tuple(466, 466, true), {240, 240, true}, {390, 844, false}, {128, 64, false}}) {
        sim::start(width, height, nullptr);
        const Fonts small(sim::font(10), sim::font(13), sim::font(18), sim::font(33)), phone(sim::font(17), sim::font(22), sim::font(28), sim::font(54)), pixels(&lv_font_unscii_8, &lv_font_unscii_8, &lv_font_unscii_8, &lv_font_unscii_8);
        for (int turn = 0; turn < 240; turn++) {
            lv_obj_t *old = lv_screen_active(), *root = lv_obj_create(nullptr);
            lv_screen_load(root), lv_obj_delete(old);
            Metrics metrics = Metrics::of(width, height, round);
            metrics.animate = false;
            const Ref<Stage> stage = Stage::create(root, {Skins::at(turn % Skins::COUNT), metrics, width == 466 ? *fonts : width == 240 ? small : width == 390 ? phone : pixels, {}});
            const Theme &t = stage->theme();
            std::vector<Choice> choices;
            std::vector<std::string> items;
            for (int i = 1 + roll(5); i > 0; i--) {
                choices.push_back({.label = WORDS[roll(std::size(WORDS))], .icon = roll(3) ? nullptr : &icons::flame});
                items.push_back(choices.back().label);
            }
            const int wide = roll(3) ? metrics.column() * (50 + roll(51)) / 100 : 0, all = wide ? wide : metrics.column(), kind = turn / Skins::COUNT % 5, before = texts_cut();
            bool says = false, moves = false;
            if (kind == 0) {
                const SegmentedOptions options = {.label = "One", .choices = choices, .width = all};
                says = Segmented::fits(options, t, wide), segmented(root, options);
            } else if (kind == 1) {
                const RadioOptions options = {.label = "One", .choices = choices, .width = all};
                says = Radio::fits(options, t, wide);
                const auto one = radio(root, options);
                const RadioOptions two = {.choices = {{.label = "On"}, {.label = "Off"}}};
                CHECK(Radio::fits(two, t, 0, one->size().h) == (one->size().h >= 2 * t.control(Size::Medium)));
            } else if (kind == 2) {
                const TabsOptions options = {.label = "One", .choices = choices, .width = all};
                says = Tabs::fits(options, t, wide);
                const auto one = tabs(root, options);
                moves = one->stop_box(one->stops() - 1).right() > one->size().w;
            } else if (kind == 3) {
                const WheelOptions options = {.label = "One", .items = items, .rows = 13, .width = all};
                says = Wheel::fits(options, t, wide), wheel(root, options);
            } else {
                const BottomBarOptions options = {.label = "One", .choices = choices, .width = all};
                says = BottomBar::fits(options, t, wide), bottom_bar(root, options);
            }
            CHECK(texts_cut() == before);           // Asking and making cuts nothing
            sim::run(60);
            const bool whole = texts_cut() == before && !moves;
            CHECK(says == whole);
            if (says != whole) {
                printf("%d on %d in %s, %d wide: it says %d\n", kind, width, t.skin.name, wide, says);
            }
            (says ? yes : no)++;
        }
        // As many as `most` says are as wide as a finger needs
        const Metrics metrics = Metrics::of(width, height, round);
        const Theme theme = {graphite(), metrics, *fonts, {}};
        CHECK(metrics.tiny || metrics.column() / BottomBar::MOST >= theme.control(Size::Small));
    }
    CHECK(yes > 200 && no > 200);
    sim::start(240, 240, nullptr);
    const int graphite_small = Screen(graphite(), 240, 240).stage->theme().control(Size::Small);
    for (int i = 0; i < Skins::COUNT; i++) {
        Screen screen(Skins::at(i), 240, 240);
        const auto one = segmented(screen.root, {.label = "One", .choices = std::vector<Choice>(Segmented::MOST), .width = FILL});
        one->set_width(screen.stage->theme().metrics.column());
        for (int stop = 0; stop < one->stops(); stop++) {
            CHECK(one->stop_box(stop).w >= graphite_small);         // One skin has larger controls, and there it is a pixel less
        }
    }
    sim::start(466, 466, nullptr);
}

// What a field is called to others: its label, or the kit's word for its kind, whatever is in it and whatever it shows while nothing is
static void names_of_fields()
{
    const std::vector<std::pair<const char *, std::function<Component *(lv_obj_t *, const char *, bool)>>> all = {
        {"tags", [](lv_obj_t *in, const char *label, bool filled) { return tag_field(in, {.label = label, .tags = filled ? std::vector<std::string>{"Rock"} : std::vector<std::string>{}}).get(); }},
        {"date", [](lv_obj_t *in, const char *label, bool filled) { return date_field(in, {.label = label, .value = filled ? "2026-12-24" : "", .allow_empty = true}).get(); }},
        {"dates", [](lv_obj_t *in, const char *label, bool filled) { return date_range(in, {.label = label, .value = filled ? "2026-12-24/2026-12-26" : ""}).get(); }},
        {"time", [](lv_obj_t *in, const char *label, bool filled) { return time_field(in, {.label = label, .value = filled ? "06:45" : "", .allow_empty = true}).get(); }},
        {"text", [](lv_obj_t *in, const char *label, bool filled) { return unseen_field(in, {.label = label, .entered = filled, .placeholder = "Prompt"}).get(); }},
        {"duration", [](lv_obj_t *in, const char *label, bool filled) { return duration_field(in, {.label = label, .value = filled ? 5400 : 0}).get(); }},
        {"address", [](lv_obj_t *in, const char *label, bool filled) { return ipv4_field(in, {.label = label, .value = filled ? "10.0.0.1" : "", .allow_empty = true}).get(); }},
        {"address", [](lv_obj_t *in, const char *label, bool filled) { return ipv6_field(in, {.label = label, .value = filled ? "fe80::1" : ""}).get(); }},
        {"prefix", [](lv_obj_t *in, const char *label, bool) { return prefix_field(in, {.label = label, .value = 24}).get(); }},
        {"mask", [](lv_obj_t *in, const char *label, bool) { return mask_field(in, {.label = label, .value = "255.255.255.0"}).get(); }},
        {"network", [](lv_obj_t *in, const char *label, bool filled) { return cidr_field(in, {.label = label, .value = filled ? "10.0.0.0/8" : ""}).get(); }},
        {"port", [](lv_obj_t *in, const char *label, bool) { return port_field(in, {.label = label, .value = 8080}).get(); }},
        {"mac_address", [](lv_obj_t *in, const char *label, bool filled) { return mac_field(in, {.label = label, .value = filled ? "02:00:00:00:00:07" : ""}).get(); }},
        {"host", [](lv_obj_t *in, const char *label, bool filled) { return host_field(in, {.label = label, .value = filled ? "nas.home" : ""}).get(); }},
        {"color", [](lv_obj_t *in, const char *label, bool filled) { return color_field(in, {.label = label, .value = filled ? "#336699" : ""}).get(); }},
        {"gradient", [](lv_obj_t *in, const char *label, bool filled) { return gradient_field(in, {.label = label, .value = filled ? "#336699, #ffffff" : ""}).get(); }},
        {"code", [](lv_obj_t *in, const char *label, bool filled) { return code_field(in, {.label = label, .value = filled ? "471123" : ""}).get(); }},
        {"bytes", [](lv_obj_t *in, const char *label, bool filled) { return hex_field(in, {.label = label, .value = filled ? "01020304" : ""}).get(); }},
        {"note", [](lv_obj_t *in, const char *label, bool) { return note_field(in, {.label = label, .value = 61}).get(); }},
        {"text", [](lv_obj_t *in, const char *label, bool filled) { return text_field(in, {.label = label, .value = filled ? "Zoe" : ""}).get(); }},
        {"text", [](lv_obj_t *in, const char *label, bool filled) { return text_field(in, {.label = label, .value = filled ? "Zoe" : "", .placeholder = "Prompt"}).get(); }},
        {"password", [](lv_obj_t *in, const char *label, bool filled) { return secret_field(in, {.label = label, .value = filled ? "horse" : ""}).get(); }},
        {"password", [](lv_obj_t *in, const char *label, bool filled) { return secret_field(in, {.label = label, .value = filled ? "horse" : "", .placeholder = "Prompt"}).get(); }},
        {"search", [](lv_obj_t *in, const char *label, bool filled) { return search_field(in, {.label = label, .value = filled ? "Zoe" : ""}).get(); }},
        {"search", [](lv_obj_t *in, const char *label, bool filled) { return search_field(in, {.label = label, .value = filled ? "Zoe" : "", .placeholder = "Prompt"}).get(); }},
    };
    for (const auto &[kind, make] : all) {
        for (const char *label : {"Living room", ""}) {
            for (const bool filled : {false, true}) {
                Screen screen;
                make(screen.column(), label, filled);
                const std::vector<Affordance> offers = screen.registry().list();
                const std::string name = *label ? label : word(kind);
                bool fine = !offers.empty() && !name.empty();
                for (const Affordance &one : offers) {
                    fine = fine && one.label.compare(0, name.size(), name) == 0 && one.label.find("Prompt") == std::string::npos;
                }
                CHECK(fine);
                if (!fine) {
                    printf("%s, called \"%s\": %s\n", kind, label, offers.empty() ? "nothing" : offers[0].label.c_str());
                }
            }
        }
    }
}

// An arrow that went around, was lost and is there again shows where it is by then
static void an_arrow_that_was_lost()
{
    const auto looks = [](const std::vector<Maybe> &way) {
        Screen screen;
        const auto one = compass(screen.column(), {.label = "Course", .heading = 10});
        for (const Maybe &to : way) {
            one->set(to), sim::run(900);
        }
        return sim::pixels;
    };
    CHECK(looks({350, {}, 90}) == looks({90}) && looks({350, 270}) == looks({270}) && looks({350, {}, 90}) != looks({350}));
}
