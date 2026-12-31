// Writes what the catalogue has from the kit itself: run.sh skins, icons, metrics, reasons, words, ids, pages, facts
#include <cmath>
#include <cstring>
#include "arxenal/sizes.hpp"
#include "arxenal/skin_json.hpp"
#include "scenes.hpp"
#include "shown.hpp"

static const Fonts *fonts;

static void print(const Json &all)
{
    puts(all.out.c_str());
}

// --- Skins --------------------------------------------------------------------------------------------------------

static void print_skins()
{
    std::vector<std::string> all;
    for (int i = 0; i < Skins::COUNT; i++) {
        all.push_back(to_json(Skins::id(i), Skins::at(i)));
    }
    puts(skins_file("lvgl/test/run.sh skins", all).c_str());
}

// --- Icons, sizes, reasons ----------------------------------------------------------------------------------------

static void print_icons()
{
    Json all;
    all.out = "{\"v\":" + std::to_string(CATALOGUE_VERSION) + ",\"generated_by\":\"lvgl/test/run.sh icons\",\"grid\":24,\"wide\":" + std::to_string(icons::WIDE_ON_GRID) + ",\"icons\":{";
    for (const auto &[name, icon] : NAMED_ICONS) {
        all.key(name);
        all.open('[');
        bool wide = false;
        std::vector<int> points;
        const auto finish = [&] {
            if (points.size() > 2) {
                all.open('{');
                all.key("line");
                all.open('[');
                for (size_t i = 0; i + 1 < points.size(); i += 2) {
                    all.comma();
                    all.value(std::vector<int>{points[i], points[i + 1]});
                }
                all.close(']');
                if (wide) {
                    all.add("wide", true);
                }
                all.close('}');
            }
            points.clear();
        };
        const int8_t *at = icon->strokes;
        for (int i = 0; i < icon->length;) {
            const int8_t what = at[i++];
            if (what == icons::UP) {
                finish();
            } else if (what == icons::WIDE) {
                finish();
                wide = true;
            } else if (what == icons::ARC) {
                finish();
                all.open('{');
                all.add("arc", std::vector<int>{at[i], at[i + 1], at[i + 2], at[i + 3] * 15, at[i + 4] * 15});
                all.close('}');
                i += 5;
            } else if (what == icons::DOT) {
                finish();
                all.open('{');
                all.add("dot", std::vector<int>{at[i], at[i + 1], at[i + 2]});
                all.close('}');
                i += 3;
            } else {
                points.push_back(what);
                points.push_back(at[i++]);
            }
        }
        finish();
        all.close(']');
    }
    all.out += "}}";
    print(all);
}

static void print_metrics()
{
    Json all;
    all.out = "{\"v\":" + std::to_string(CATALOGUE_VERSION) + ",\"generated_by\":\"lvgl/test/run.sh metrics\",\"designed_for\":466,\"screens\":[";
    const auto three = [&](const char *name, const int16_t (&sizes)[3]) {
        all.key(name);
        all.open('{');
        for (const Size size : {Size::Small, Size::Medium, Size::Large}) {
            all.add(name_of(size).c_str(), static_cast<int>(sizes[static_cast<int>(size)]));
        }
        all.close('}');
    };
    const struct {
        const char *what;
        int width, height;
        bool round;
    } screens[] = {{"what everything is designed for", 466, 466, true}, {"a small round one", 240, 240, true}, {"a watch", 198, 242, false}, {"a panel", 320, 240, false},
                   {"a larger panel", 800, 480, false}, {"a phone", 390, 844, false}, {"an OLED", 128, 64, false}, {"a smaller OLED", 64, 48, false}};
    const auto screen = [&](const char *what, const Metrics &m, const Metrics *of) {
        const int width = m.width, height = m.height;
        const bool round = m.round;
        all.open('{');
        all.add("for", what), all.add("width", width), all.add("height", height), all.add("round", round);
        all.add("scale", m.scale), all.add("tiny", m.tiny), all.add("input", m.input == Input::DialOnly ? "dial_only" : "touch_and_dial");
        three("control", m.control), three("icon", m.icon);
        all.add("gap", static_cast<int>(m.gap)), all.add("pad", static_cast<int>(m.pad)), all.add("thumb", static_cast<int>(m.thumb)), all.add("column", m.column());
        std::vector<int> text;
        for (const int size : TEXT_SIZES) {
            text.push_back(m.px(static_cast<float>(size)));
        }
        static const char *const names[] = {"small", "text", "title", "display"};
        all.key("text");
        all.open('{');
        for (size_t i = 0; i < 4; i++) {
            all.add(names[i], m.tiny ? tiny::TEXT : text[i]);
        }
        all.close('}');
        if (of) {
            all.key("of");
            all.open('{');
            all.add("width", static_cast<int>(of->width)), all.add("height", static_cast<int>(of->height));
            all.close('}');
        }
        all.close('}');
    };
    for (const auto &[what, width, height, round] : screens) {
        screen(what, Metrics::of(width, height, round), nullptr);
    }
    all.out += "],\"parts_of_pages\":[";
    const Metrics phone = Metrics::of(390, 844, false), oled = Metrics::of(128, 64, false);
    screen("one control on a phone", phone.part(390, 80), &phone), screen("beside others", phone.part(180, 240), &phone), screen("a part of an OLED is tiny, as that is", oled.part(128, 32), &oled);
    // Beside controls, on a screen of 466
    const Theme theme = {graphite(), Metrics::of(466, 466, true), *fonts, {}};
    all.out += "],\"focus\":{";
    all.add("gap", theme.px(3)), all.add("width", theme.px(3)), all.add("width_held", theme.px(6));
    all.out += "}";
    all.add("words_gap", theme.words_gap());
    all.key("rules");
    all.open('{');
    all.add("scale", "the shorter side / designed_for"), all.add("pixels", "at least 1 for what is there, rounded to the nearest"), all.add("round_column", static_cast<double>(static_cast<int>(ROUND_COLUMN * 100)) / 100);
    all.add("column", "of a round screen that share of the shorter side; of another its width without pad at both sides, or without 8 pixels if it is tiny. Each size is rounded to whole pixels by itself, before anything is worked out from it: 390 wide has a pad of 18 and not of 18.4, so a column of 354 and not of 353.2");
    all.add("tiny_below", TINY_BELOW);
    all.add("tiny", "nothing follows scale: the numbers are in the key of the same name; the dial is all there is; one font for all text; nothing has a shadow or an edge");
    all.add("list_dimming", "rows beside the window are mixed with what is behind them: 115 percent less 70 times the share of the way from the middle to the edge, and never less than 62 or more than 100; with one bit 100. skins.json has the colours at 62 as farthest");
    all.add("wheel_dimming", "a row beside the middle of a wheel has the colour muted, mixed with what is behind it: 100 percent less 50 times the share of the way from the middle to the edge; with one bit 100. skins.json has it one row away where three show (next) and at the edge (farthest)");
    all.add("finger", "what takes a finger is at least as large as control.small of the screen, both ways: a part that is drawn smaller gets what is beside it as well, as far as that, and of two the nearer one. What another part has stays with that, so parts that touch each other are as large as they are drawn. Not on a tiny screen. A platform with a larger size of its own for a finger, such as 48 on Android and 44 on Apple's systems, takes that where there is room");
    all.add("row", "a value in small letters stands across from its name, both whole. Without room for both beside each other the value goes below the name, in as many lines as it needs, broken after one of `signs` where it has no spaces, the last one that fits, and anywhere if there is none. The name has two lines at most, and is cut only after those. What is said below a name comes after the value. The same for each row of key_values, whose names have one line");
    all.add("signs", BREAKS_AFTER);
    all.add("control", "a control is as high as control of the screen, times the skin's density in percent, and rounded down: 64 with a density of 106 is 67, and 54 with one of 90 is 48. So is how round its corners are: its height times control_round, by 200");
    all.add("none", "a field that may be empty has a place for that at the right end of its box, as wide as the eye of a secret_field and as high as the box: 48 on a screen of 466, 13 on a tiny one. It has a cross while there is something, and keeps its room while there isn't, so that nothing moves. Beside an eye it comes after that. A color_well has it at the end of its row, a date_picker as a row of that height below its wheels, and a calendar in the last five columns of its sixth week. These two have the word beside the cross, in small letters");
    all.add("part_of_page", "a stage that says so has the sizes of the screen that its page is on, which is the window where there are windows, however low it is itself, and only its own width and height; it isn't round. A column of it goes by its own width");
    all.add("color_ring", "of a colour picker that is so wide, by size: the ring is size / 11 wide and its middle size / 2 - 0.62 * size / 11 - 9.5 from the middle, as the handle is 0.62 of that wide to either side and has 8 and half a line of 3 around it while it is held. The arcs begin 28 further in than the ring ends and are 12 wide, and what is in the middle begins 40 further in than they end. Below 280 the 8, the 28 and the 40 are as much smaller as the size is, and the 12 isn't. Not on a tiny screen");
    all.add("field_rows", "a field has the largest letters with which its parts fit beside each other: title, then text, then small. One that may go into several rows takes a second, a third or a fourth one before it has small letters in one");
    all.close('}');
    // The rule for tiny ones, as numbers
    all.key("tiny");
    all.open('{');
    all.add("below", TINY_BELOW);
    all.key("row");
    all.open('{');
    all.add("percent_of_the_shorter_side", tiny::ROW_SHARE), all.add("least", tiny::ROW_LEAST), all.add("most", tiny::ROW_MOST), all.add("rounded", "down");
    all.close('}');
    for (const auto &[name, sizes] : std::vector<std::pair<const char *, const int *>>{{"control_is_row_and", tiny::CONTROL}, {"icon", tiny::ICON}}) {
        all.key(name);
        all.open('{');
        for (const Size size : {Size::Small, Size::Medium, Size::Large}) {
            all.add(name_of(size).c_str(), sizes[static_cast<int>(size)]);
        }
        all.close('}');
    }
    all.add("gap", tiny::GAP), all.add("pad", tiny::PAD), all.add("thumb", tiny::THUMB), all.add("beside_column", tiny::BESIDE_COLUMN), all.add("words_gap", tiny::WORDS_GAP), all.add("track_width", tiny::TRACK), all.add("text", tiny::TEXT), all.add("capitals", tiny::CAPITALS), all.add("border", 1);
    all.key("focus");
    all.open('{');
    all.add("gap", 1), all.add("width", 1), all.add("width_held", 1);
    all.close('}');
    all.close('}');
    // Parts of components
    using Measures = std::vector<std::pair<const char *, Measure>>;
    const std::vector<std::pair<const char *, Measures>> parts = {
        {"switch", {{"width", sizes::SWITCH_WIDTH}, {"height", sizes::SWITCH_HEIGHT}}},
        {"mark", {{"side", sizes::MARK}}},
        {"slider", {{"head", sizes::HEAD}}},
        {"fader", {{"length", sizes::FADER}, {"cap_width", sizes::CAP_WIDTH}, {"cap_height", sizes::CAP_HEIGHT}}},
        {"cell", {{"side", sizes::CELL}, {"in_a_grid", sizes::GRID_CELL}, {"gap", sizes::CELL_GAP}}},
        {"rating", {{"star", sizes::RATING}}},
        {"field", {{"head", sizes::FIELD_HEAD}, {"row", sizes::FIELD_ROW}, {"box_is_rows_and", sizes::FIELD_MORE}, {"pad", sizes::FIELD_PAD}, {"beside_a_part", sizes::PART_PAD}}},
        {"form", {{"dot", sizes::FIELD_DOT}, {"now_line", sizes::NOW_LINE}}},
        {"tracks", {{"head", sizes::HEAD}, {"row", sizes::TRACK_ROW}, {"height", sizes::TRACK_HEIGHT}, {"side", sizes::TRACK_SIDE}, {"handle_radius", sizes::TRACK_HANDLE}}},
        {"swatches", {{"head", sizes::HEAD}, {"side", sizes::SWATCH}, {"gap", sizes::SWATCH_GAP}}},
        {"keyboard", {{"key_height", sizes::KEY_HEIGHT}, {"key_height_round", sizes::KEY_HEIGHT_ROUND}, {"gap", sizes::KEY_GAP}, {"width_at_most", sizes::KEYS_WIDTH}, {"width_round", sizes::KEYS_WIDTH_ROUND}, {"typed_line", sizes::TYPED_LINE}, {"typed_head", sizes::TYPED_HEAD}}},
        {"keypad", {{"key", sizes::KEYPAD_KEY}, {"gap", sizes::KEYPAD_GAP}, {"head", sizes::KEYPAD_HEAD}}},
        {"calendar", {{"day_width", sizes::DAY_WIDTH}, {"day_height", sizes::DAY_HEIGHT}, {"head", sizes::MONTH_HEAD}, {"weekdays", sizes::WEEKDAYS}}},
        {"chart", {{"picture", sizes::CHART}}},
        {"level_meter", {{"height", sizes::METER}}},
        {"range_bar", {{"height", sizes::RANGE_TRACK}, {"value", sizes::RANGE_THUMB}}},
        {"step_progress", {{"height", sizes::STEPS_TRACK}, {"gap", sizes::STEPS_GAP}}},
        {"lines", {{"pad", sizes::LOG_PAD}}},
        {"sensors", {{"face", sizes::FACE}, {"vial_width", sizes::VIAL_WIDTH}, {"vial_height", sizes::VIAL_HEIGHT}, {"zones", sizes::ZONES}, {"zones_line", sizes::ZONES_LINE}, {"zones_value", sizes::ZONES_VALUE}, {"axis_row", sizes::AXIS_ROW}, {"battery", sizes::BATTERY}, {"vessel", sizes::VESSEL}, {"distance", sizes::DISTANCE}}},
        {"shares", {{"ring", sizes::DONUT}, {"bar", sizes::USAGE_BAR}}},
        {"status_dot", {{"dot", sizes::STATUS_DOT}}},
        {"pad", {{"side", sizes::PAD}}},
        {"reorder_list", {{"row", sizes::ORDER_ROW}}},
        {"bottom_bar", {{"height", sizes::BOTTOM_BAR}}},
        {"drawer", {{"row", sizes::DRAWER_ROW}}},
        {"keys", {{"height", sizes::KEYS_HEIGHT}}},
        {"step_sequencer", {{"step_high", sizes::STEP}}},
        {"piano_roll", {{"height", sizes::ROLL}, {"lane", sizes::ROLL_LANE}, {"tools", sizes::ROLL_TOOLS}}},
        {"note_lanes", {{"height", sizes::ROLL}}},
        {"mpe_keys", {{"height", sizes::KEYBED}}},
        {"xy_field", {{"field", sizes::PAD}}},
        {"xyz_surface", {{"height", sizes::SURFACE}}},
        {"card", {{"width", sizes::CARD}}},
        {"clip_grid", {{"height", sizes::CLIP}}},
        {"scale_chooser", {{"keys", sizes::SCALE_KEYS}}},
        {"mixer_strip", {{"width", sizes::STRIP}, {"switch", sizes::STRIP_SWITCH}, {"pan", sizes::STRIP_PAN}}},
        {"stereo_meter", {{"bar", sizes::STEREO}}},
        {"transport", {{"line", sizes::TRANSPORT_LINE}}},
        {"gradient", {{"height", sizes::GRADIENT}, {"handle_radius", sizes::GRADIENT_HANDLE}}},
    };
    all.key("parts");
    all.open('{');
    for (const auto &[name, each] : parts) {
        all.key(name);
        all.open('{');
        for (const auto &[what, size] : each) {
            all.key(what);
            all.open('{');
            all.add("pixels", static_cast<int>(size.at_466)), all.add("tiny", static_cast<int>(size.tiny));
            if (size.of_text) {
                all.add("tiny_and_capitals", true);
            }
            all.close('}');
        }
        all.close('}');
    }
    all.close('}');
    all.key("dial");
    all.open('{');
    all.add("turns_only", Metrics::of(466, 466, true).dial_turns_only);
    all.key("kinds");                   // Rule 21: what a platform starts with where nobody says it
    all.open('{');
    for (const DialKind &one : DIAL_KINDS) {
        all.add(one.name, one.turns_only);
    }
    all.close('}');
    all.close('}');
    all.close('}');
    print(all);
}

// What the kit says itself, and what comes of it with these values
static void print_words()
{
    Json all;
    all.out = "{\"about\":\"words\",\"generated_by\":\"lvgl/test/run.sh words\",\"language\":\"en\",\"for_many\":" + std::string(FOR_MANY) + ",\"words\":[";
    for (const Word &one : all_words()) {
        all.open('{');
        all.add("id", one.id), all.add("words", one.words);
        if (one.one) {
            all.add("one", one.one);
        }
        std::vector<std::string> values;
        const std::string words = one.words;
        for (size_t from = words.find('{'); from != std::string::npos; from = words.find('{', from + 1)) {
            values.push_back(words.substr(from + 1, words.find('}', from) - from - 1));
        }
        if (!values.empty()) {
            all.add("values", values);
        }
        all.add("used", one.used);
        if (one.read_out) {
            all.add("read_out", true);
        }
        all.close('}');
    }
    all.out += "],\"filled_in\":[";
    const std::vector<std::pair<const char *, Fillings>> some = {
        {"back", {}}, {"hosts", {{"n", "254"}}}, {"hosts", {{"n", "1"}}}, {"hosts", {{"n", "0"}}}, {"addresses", {{"n", "2^64"}}}, {"addresses", {{"n", "1"}}}, {"found", {{"n", "1"}}}, {"group_of", {{"n", "6"}, {"all", "8"}}},
        {"alpha_percent", {{"n", "80"}}}, {"label_and_value", {{"label", "Theme"}, {"value", "Sand"}}}, {"label_and_value", {{"label", "A {value}"}, {"value", "{label}"}}}, {"close_it", {{"title", "Rain at noon"}}}, {"close", {}},
        {"joined", {{"before", "Outside"}, {"after", "7 \xC2\xB0"}}}, {"sentences", {{"before", "Rain at noon"}, {"after", "Take a coat."}}}, {"sentences_after_a_mark", {{"before", "Delete it?"}, {"after", "It is gone."}}}};
    for (const auto &[id, with] : some) {
        all.open('{');
        all.add("id", id);
        all.key("with");
        all.open('{');
        for (const auto &[name, value] : with) {
            all.add(name, value);
        }
        all.close('}');
        all.add("gives", word(id, with));
        all.close('}');
    }
    all.out += "]}";
    print(all);
}

static void print_reasons()
{
    Json all;
    all.out = "{\"about\":\"reasons\",\"generated_by\":\"lvgl/test/run.sh reasons\",\"language\":\"en\",\"reasons\":[";
    for (const ReasonWords &one : all_reasons()) {
        all.open('{');
        all.add("id", one.id), all.add("words", one.words);
        all.close('}');
    }
    all.out += "]}";
    print(all);
}

// --- Specimens of all components ----------------------------------------------------------------------------------

struct Sample {
    const char *name;
    std::function<Ref<Component>(Recorder &, lv_obj_t *root)> make;
    std::string text = "nonsense";      // A text that sets it, for what takes one
    bool closes = false;                // Over others
    std::string when{};                 // Another one of the same component, that offers something else: with these options, as JSON
};

template <class T> static Ref<Component> as(const Ref<T> &one) { return Ref<Component>(one); }
static const auto NOTHING = [](auto &&...) {};
static const std::function<void(int)> ONE = [](int) {};

// With everything that makes it usable. `x` is its id, if it takes one
static std::vector<Sample> samples()
{
    static const std::vector<Choice> two = {{"", "One"}, {"", "Two"}};
    static const std::vector<ListItem> items = {{.label = "One"}, {.label = "Two"}};
    std::vector<Sample> all;
#define SAMPLE(name, ...) all.push_back({#name, [](Recorder &r, lv_obj_t *) { return as(r.add(__VA_ARGS__)); }})
#define SAMPLE_TEXT(name, text, ...) all.push_back({#name, [](Recorder &r, lv_obj_t *) { return as(r.add(__VA_ARGS__)); }, text})
#define SAMPLE_ARGS(name, ...) all.push_back({#name, [](Recorder &r, lv_obj_t *) { return as(r.__VA_ARGS__); }})
    all.push_back({"page", [](Recorder &r, lv_obj_t *) { return as(r.page({})); }});
    SAMPLE(button, ButtonOptions{.id = "x", .on_press = NOTHING});
    SAMPLE_ARGS(icon_button, icon_button(icons::heart, "x", NOTHING));
    SAMPLE(segmented, SegmentedOptions{.id = "x", .choices = two, .on_change = NOTHING});
    SAMPLE(toggle, SwitchOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(checkbox, CheckboxOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(radio, RadioOptions{.id = "x", .choices = two, .on_change = NOTHING});
    SAMPLE(chip, ChipOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(slider, SliderOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(range_slider, RangeSliderOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(dial, DialOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(number, NumberOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(rating, RatingOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(fader, FaderOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(cell, CellOptions{.id = "x", .on_change = NOTHING, .on_amount = NOTHING, .on_hold = NOTHING});
    SAMPLE(cell_grid, CellGridOptions{.id = "x", .rows = {{"", "One"}}, .columns = {{"", "Two"}}, .on_change = NOTHING, .on_amount = NOTHING, .on_hold = NOTHING});
    SAMPLE(progress, ProgressOptions{});
    SAMPLE(progress_ring, ProgressRingOptions{});
    SAMPLE(gauge, GaugeOptions{});
    SAMPLE_ARGS(spinner, spinner());
    SAMPLE_ARGS(skeleton, skeleton(SkeletonShape::Line));
    SAMPLE(stat, StatOptions{});
    SAMPLE(sparkline, SparklineOptions{});
    SAMPLE(reading, ReadingOptions{.id = "x"});
    SAMPLE(marquee, MarqueeOptions{});
    SAMPLE(badge, BadgeOptions{});
    SAMPLE(avatar, AvatarOptions{});
    SAMPLE(card, CardOptions{.id = "x", .on_press = NOTHING});
    SAMPLE(row, RowOptions{.id = "x", .on_press = NOTHING});
    SAMPLE_ARGS(section, section("One"));
    SAMPLE_ARGS(divider, divider());
    SAMPLE(text, TextOptions{});
    SAMPLE(alert, AlertOptions{.id = "x", .can_close = true, .on_close = NOTHING});
    SAMPLE(empty, EmptyOptions{.action = "x", .on_action = NOTHING});
    SAMPLE_ARGS(timeline, timeline({}));
    SAMPLE_ARGS(steps, steps({"One", "Two"}, 0));
    SAMPLE_ARGS(breadcrumb, breadcrumb("x", two, ONE));
    SAMPLE(table, TableOptions{});
    SAMPLE(tabs, TabsOptions{.id = "x", .choices = two, .on_change = NOTHING});
    SAMPLE_ARGS(dots, dots(2, 0));
    all.push_back({"carousel", [](Recorder &r, lv_obj_t *) { return as(r.add(CarouselOptions{.id = "x", .on_change = NOTHING}, {{"One", {}}, {"Two", {}}})); }});
    all.push_back({"list", [](Recorder &r, lv_obj_t *) { return as(r.add(ListOptions{.id = "x", .on_pick = NOTHING}, items)); }});
    SAMPLE(wheel, WheelOptions{.id = "x", .items = {"One", "Two"}, .on_change = NOTHING});
    SAMPLE(select, SelectOptions{.id = "x", .choices = two, .on_change = NOTHING});
    SAMPLE(menu, MenuOptions{.id = "x", .items = {{.label = "One", .on_press = NOTHING}, {.label = "Two", .on_press = NOTHING}}});
    SAMPLE(radial, RadialOptions{.id = "x", .items = items, .on_pick = NOTHING});
    SAMPLE(accordion, AccordionOptions{.id = "x", .text = "One", .on_change = NOTHING});
    all.push_back({"dialog", [](Recorder &r, lv_obj_t *) { return as(r.add(DialogOptions{.buttons = {{.label = "One", .on_press = NOTHING}, {.label = "Two", .on_press = NOTHING}}})); }, "nonsense", true});
    all.push_back({"sheet", [](Recorder &r, lv_obj_t *) { return as(r.add(SheetOptions{})); }, "nonsense", true});
    all.push_back({"popover", [](Recorder &r, lv_obj_t *root) { return as(r.popover(*badge(root, {}), {})); }, "nonsense", true});
    all.push_back({"chooser", [](Recorder &r, lv_obj_t *) { return as(r.add(ChooserOptions{.id = "x", .list = {.on_pick = NOTHING}}, items)); }, "nonsense", true});
    all.push_back({"toast", [](Recorder &r, lv_obj_t *) { return as(r.add(ToastOptions{.text = "One", .action = "x", .on_action = NOTHING})); }});
    all.push_back({"hint", [](Recorder &r, lv_obj_t *root) { return as(r.hint(*badge(root, {}), "One")); }});
    SAMPLE(keypad, KeypadOptions{.id = "x", .on_done = NOTHING});
    SAMPLE(time_picker, TimeOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(color_picker, ColorOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(calendar, CalendarOptions{.id = "x", .date = {2026, 12, 28}, .on_change = NOTHING});
    SAMPLE(transport, TransportOptions{.id = "x", .on_previous = NOTHING, .on_next = NOTHING, .on_play = NOTHING});
    SAMPLE(now_playing, NowPlayingOptions{.title = "One", .seconds = 100, .on_seek = NOTHING, .transport = {.id = "x", .on_previous = NOTHING, .on_next = NOTHING, .on_play = NOTHING}});
    SAMPLE_TEXT(ipv4_field, "10.0.0.1", Ipv4Options{.id = "x", .on_change = NOTHING});
    SAMPLE_TEXT(ipv6_field, "fe80::1", Ipv6Options{.id = "x", .on_change = NOTHING});
    SAMPLE_TEXT(prefix_field, "/16", PrefixOptions{.id = "x", .on_change = NOTHING});
    SAMPLE_TEXT(mask_field, "255.255.0.0", MaskOptions{.id = "x", .on_change = NOTHING});
    SAMPLE_TEXT(cidr_field, "10.0.0.0/8", CidrOptions{.id = "x", .on_change = NOTHING});
    SAMPLE_TEXT(port_field, "443", PortOptions{.id = "x", .on_change = NOTHING});
    SAMPLE_TEXT(mac_field, "02:00:00:00:00:01", MacOptions{.id = "x", .on_change = NOTHING});
    SAMPLE_TEXT(host_field, "nas", HostOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(signal, SignalOptions{});
    SAMPLE(network_row, NetworkRowOptions{.name = "One", .id = "x", .on_press = NOTHING});
    SAMPLE_TEXT(color_field, "#3d9bff", ColorFieldOptions{.id = "x", .on_change = NOTHING});
    SAMPLE_TEXT(alpha_slider, "40%", AlphaSliderOptions{.id = "x", .on_change = NOTHING});
    SAMPLE_TEXT(channels, "#3d9bff", ChannelsOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(swatches, SwatchesOptions{.id = "x", .colors = {{"#ff6f73"}, {"#ffc93c"}}, .on_change = NOTHING});
    SAMPLE_TEXT(color_well, "#3d9bff", ColorWellOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(keyboard, KeyboardOptions{.id = "x", .on_key = NOTHING, .on_done = NOTHING});
    SAMPLE_TEXT(text_field, "Ada", TextFieldOptions{.id = "x", .on_change = NOTHING, .on_done = NOTHING});
    SAMPLE_TEXT(secret_field, "hunter2", SecretFieldOptions{.id = "x", .on_change = NOTHING, .on_done = NOTHING});
    SAMPLE_TEXT(search_field, "room", SearchFieldOptions{.id = "x", .on_change = NOTHING, .on_done = NOTHING});
    SAMPLE(unseen_field, UnseenFieldOptions{.id = "x", .on_done = NOTHING});
    SAMPLE_TEXT(code_field, "123456", CodeFieldOptions{.id = "x", .on_done = NOTHING});
    SAMPLE_TEXT(hex_field, "00c0ffee", HexFieldOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(line_chart, LineChartOptions{.id = "x", .points = {{"One", 1}, {"Two", 2}}, .on_change = NOTHING});
    SAMPLE(bar_chart, BarChartOptions{.id = "x", .points = {{"One", 1}, {"Two", 2}}, .on_change = NOTHING});
    SAMPLE(level_meter, LevelMeterOptions{});
    SAMPLE(range_bar, RangeBarOptions{});
    SAMPLE_TEXT(gradient_field, "#ff0000 0%, #0000ff 100%", GradientFieldOptions{.id = "x", .value = "#ff0000 0%, #00ff00 50%, #0000ff 100%", .on_change = NOTHING});
    SAMPLE(tree, TreeOptions{.id = "x", .nodes = {{"", "More"}, {"", "One", "more"}, {"", "Two"}}, .on_change = NOTHING, .on_open = NOTHING});
    SAMPLE(transfer_list, TransferListOptions{.id = "x", .items = {{"", "One"}, {"", "Two"}, {"", "Three"}, {"", "Four"}}, .chosen = {"three", "four"}, .on_change = NOTHING});
    SAMPLE_TEXT(tag_field, "Ada, Ben", TagFieldOptions{.id = "x", .tags = {"One", "Two"}, .on_change = NOTHING});
    SAMPLE(combo_box, ComboBoxOptions{.id = "x", .choices = two, .on_change = NOTHING});
    SAMPLE(stepper, StepperOptions{.id = "x", .units = {{.label = "One"}, {.label = "Two", .factor = 2}}, .on_change = NOTHING});
    SAMPLE(pin_pad, PinPadOptions{.id = "x", .on_done = NOTHING});
    SAMPLE(qr_code, QrCodeOptions{});
    SAMPLE(log_view, LogViewOptions{.id = "x", .lines = {"One", "Two"}});
    SAMPLE(key_values, KeyValuesOptions{});
    SAMPLE(code_block, CodeBlockOptions{.id = "x", .text = "One", .rows = 1});
    SAMPLE(badge_row, BadgeRowOptions{});
    SAMPLE(step_progress, StepProgressOptions{});
    SAMPLE_TEXT(date_field, "2026-12-28", DateFieldOptions{.id = "x", .on_change = NOTHING});
    SAMPLE_TEXT(time_field, "06:45", TimeFieldOptions{.id = "x", .on_change = NOTHING});
    SAMPLE_TEXT(date_range, "2026-12-24/2026-12-31", DateRangeOptions{.id = "x", .on_change = NOTHING});
    SAMPLE_TEXT(duration_field, "1:30:00", DurationFieldOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(countdown, CountdownOptions{});
    SAMPLE(stopwatch, StopwatchOptions{});
    SAMPLE(clock, ClockFaceOptions{});
    SAMPLE(weekdays, WeekdaysOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(date_picker, DatePickerOptions{.id = "x", .value = "2026-12-28", .on_change = NOTHING});
    SAMPLE_ARGS(donut, donut({}));
    SAMPLE_ARGS(usage_bar, usage_bar({}));
    SAMPLE(status_dot, StatusDotOptions{});
    SAMPLE(pad, PadOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(reorder_list, ReorderListOptions{.id = "x", .items = two, .on_change = NOTHING});
    SAMPLE(pager, PagerOptions{.id = "x", .count = 3, .on_change = NOTHING});
    SAMPLE(bottom_bar, BottomBarOptions{.id = "x", .choices = two, .on_change = NOTHING});
    all.push_back({"drawer", [](Recorder &r, lv_obj_t *) { return as(r.add(DrawerOptions{.id = "x", .choices = two, .on_change = NOTHING})); }, "nonsense", true});
    SAMPLE(level, LevelOptions{.id = "x", .x = 0, .on_zero = NOTHING});
    SAMPLE(attitude, AttitudeOptions{});
    SAMPLE(compass, CompassOptions{.id = "x", .on_calibrate = NOTHING});
    SAMPLE(axes, AxesOptions{.id = "x", .on_zero = NOTHING});
    SAMPLE(thermometer, ThermometerOptions{});
    SAMPLE(hygrometer, HygrometerOptions{});
    SAMPLE(barometer, BarometerOptions{});
    SAMPLE(altimeter, AltimeterOptions{.id = "x", .pressure = 954.6f, .on_reference = NOTHING});
    SAMPLE(air_quality, AirQualityOptions{.id = "x", .on_calibrate = NOTHING});
    SAMPLE(light_level, LightLevelOptions{});
    SAMPLE(wind, WindOptions{});
    SAMPLE(battery, BatteryOptions{});
    SAMPLE(power_meter, PowerMeterOptions{.id = "x", .on_reset = NOTHING});
    SAMPLE(position, PositionOptions{});
    SAMPLE(distance, DistanceOptions{});
    SAMPLE(presence, PresenceOptions{});
    SAMPLE(tank, TankOptions{});
    SAMPLE(scale, ScaleOptions{.id = "x", .on_tare = NOTHING});
    SAMPLE(pulse, PulseOptions{});
    SAMPLE(envelope, EnvelopeOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(waveform, WaveformOptions{.id = "x", .start = 0, .end = 100, .loop_from = 20, .loop_to = 80, .on_change = NOTHING});
    SAMPLE(scope, ScopeOptions{});
    SAMPLE(spectrum, SpectrumOptions{});
    SAMPLE(keys, KeysOptions{.id = "x", .from = 60, .to = 71, .on_note = NOTHING, .on_octave = NOTHING});
    SAMPLE(step_sequencer, StepSequencerOptions{.id = "x", .steps = 2, .amounts = true, .on_change = NOTHING, .on_amount = NOTHING, .on_length = NOTHING});
    SAMPLE_TEXT(piano_roll, "C3 1 0.5", PianoRollOptions{.id = "x", .notes = {{"one", 60, 0, 1}, {"two", 62, 1, 1}}, .on_change = NOTHING});
    SAMPLE(clip_grid, ClipGridOptions{.id = "x", .tracks = {{"", "One"}}, .scenes = {{"", "Two"}}, .clips = {{"one", "two"}}, .on_clip = NOTHING, .on_scene = NOTHING, .on_stop = NOTHING});
    SAMPLE_TEXT(scale_chooser, "D dorian", ScaleChooserOptions{.id = "x", .on_change = NOTHING});
    SAMPLE(stereo_meter, StereoMeterOptions{.id = "x", .on_clear = NOTHING});
    SAMPLE(mixer_strip, MixerStripOptions{.id = "x", .on_level = NOTHING, .on_pan = NOTHING, .on_mute = NOTHING, .on_solo = NOTHING, .on_arm = NOTHING});
    SAMPLE_TEXT(note_field, "C#3", NoteFieldOptions{.id = "x", .on_change = NOTHING});
    all.push_back({"piano_roll", [](Recorder &r, lv_obj_t *) { return as(r.add(PianoRollOptions{.id = "x", .notes = {{"one", 60, 0, 1}, {"two", 62, 1, 1}}, .velocities = true, .tools = true, .on_change = NOTHING, .on_edit = NOTHING})); }, "two", false, "{\"tools\": true}"});
    all.push_back({"piano_roll", [](Recorder &r, lv_obj_t *) { return as(r.add(PianoRollOptions{.id = "x", .notes = {{"one", 60, 0, 1}, {"two", 62, 1, 1}}, .velocities = true, .on_change = NOTHING})); }, "C3 1 0.5 90", false, "{\"velocities\": true}"});
    all.push_back({"cell", [](Recorder &r, lv_obj_t *) { return as(r.add(CellOptions{.id = "x", .momentary = true, .on_hold = NOTHING, .on_press = NOTHING})); }, "nonsense", false, "{\"momentary\": true}"});
    SAMPLE(note_lanes, NoteLanesOptions{});
    SAMPLE(mpe_keys, MpeKeysOptions{.id = "x", .from = 60, .to = 71, .on_start = NOTHING, .on_move = NOTHING, .on_end = NOTHING, .on_octave = NOTHING});
    SAMPLE(xy_field, XyFieldOptions{.id = "x", .targets = {{.label = "One"}, {.label = "Two"}, {.label = "Three"}}, .on_change = NOTHING, .on_choose = NOTHING});
    SAMPLE(xyz_surface, XyzSurfaceOptions{.id = "x", .modes = {SurfaceMode::Pads, SurfaceMode::Faders}, .columns = 2, .rows = 2, .on_start = NOTHING, .on_move = NOTHING, .on_end = NOTHING, .on_mode = NOTHING});
    all.push_back({"xyz_surface", [](Recorder &r, lv_obj_t *) { return as(r.add(XyzSurfaceOptions{.id = "x", .mode = SurfaceMode::Faders, .faders = {{.label = "One"}, {.label = "Two"}}, .on_fader = NOTHING})); }, "nonsense", false, "{\"mode\": \"faders\"}"});
    SAMPLE(playing_card, PlayingCardOptions{.card = "QH", .id = "x", .on_press = NOTHING});
    SAMPLE(card_hand, CardHandOptions{.id = "x", .cards = {{"one", "QH"}, {"two", "9S"}}, .on_play = NOTHING});
    all.push_back({"card_hand", [](Recorder &r, lv_obj_t *) { return as(r.add(CardHandOptions{.id = "x", .cards = {{"one", "QH"}, {"two", "9S"}}, .picks = true, .picked = {"two"}, .on_pick = NOTHING})); }, "nonsense", false, "{\"picks\": true}"});
    SAMPLE(card_pile, CardPileOptions{.id = "x", .count = 23, .on_press = NOTHING});
    SAMPLE(midi_monitor, MidiMonitorOptions{.id = "x", .events = {{MidiKind::Start}, {MidiKind::Stop}}});
    all.push_back({"transport", [](Recorder &r, lv_obj_t *) { return as(r.add(TransportOptions{.id = "x", .on_play = NOTHING, .on_stop = NOTHING, .on_record = NOTHING, .on_loop = NOTHING, .on_metronome = NOTHING, .tempo = 120, .on_tempo = NOTHING, .loop_from = 480, .loop_to = 1920, .length = 3840, .on_loop_ends = NOTHING})); }, "nonsense", false, "{\"tempo\": 120, \"loop_from\": 480, \"loop_to\": 1920}"});
    SAMPLE(hold_to_confirm, HoldToConfirmOptions{.id = "x", .on_confirm = NOTHING});
    SAMPLE(slide_to_confirm, SlideToConfirmOptions{.id = "x", .on_confirm = NOTHING});
    SAMPLE(read_first, ReadFirstOptions{.text = "One", .id = "x", .button = "Two", .on_confirm = NOTHING});
    all.push_back({"row", [](Recorder &r, lv_obj_t *) { return as(r.add(RowOptions{.id = "x", .trailing = Trailing::Switch, .on_change = NOTHING})); }, "nonsense", false, "{\"trailing\": \"switch\"}"});
    all.push_back({"cidr_field", [](Recorder &r, lv_obj_t *) { return as(r.add(CidrOptions{.id = "x", .value = "::/0", .on_change = NOTHING})); }, "10.0.0.0/8", false, "{\"value\": \"IPv6\"}"});
    all.push_back({"color_picker", [](Recorder &r, lv_obj_t *) { return as(r.add(ColorOptions{.id = "x", .on_change = NOTHING, .saturation = 50, .alpha = 50})); }, "#3d9bff", false, "{\"saturation\": 50, \"alpha\": 50}"});
    all.push_back({"channels", [](Recorder &r, lv_obj_t *) { return as(r.add(ChannelsOptions{.id = "x", .space = ColorSpace::Hsl, .alpha = true, .on_change = NOTHING})); }, "#3d9bff80", false, "{\"space\": \"hsl\", \"alpha\": true}"});
    return all;
}

// --- Ids ----------------------------------------------------------------------------------------------------------

static void print_ids()
{
    Json all;
    all.out = "{\"about\":\"ids\",\"generated_by\":\"lvgl/test/run.sh ids\",\"from_label\":[";
    const std::string far = "A label that is longer than the forty-eight characters that an id may have";
    for (const std::string &label : std::vector<std::string>{"Living room", "Wi-Fi", "  Two  spaces ", "Caf\xC3\xA9 au lait", "\xE6\xAD\x8C", "100 %", "under_score", "a/b\\c", "-Dash-", "UPPER", "", far, "\xC3\x9C" "ber uns", "What?!"}) {
        all.open('{');
        all.add("label", label), all.add("id", make_id(label));
        all.close('}');
    }
    // On one stage, one after the other
    // Made of several: what is longer than 64 keeps its beginning, and ends with what stands for all of it
    all.out += "],\"fitted\":[";
    for (const std::string &id : std::vector<std::string>{"tree-open-music", "folders-open-" + std::string(51, 'a'), "folders-open-" + std::string(52, 'a'), "folders-open-" + std::string(51, 'a') + "b", "pictures-from-all-of-our-holidays-open-holidays-by-the-sea-in-the-year-2023", "pictures-from-all-of-our-holidays-open-holidays-by-the-sea-in-the-year-2024"}) {
        all.open('{');
        all.add("made", id), all.add("id", fitted_id(id));
        all.close('}');
    }
    all.out += "],\"on_a_stage\":[";
    using Fill = std::function<void(Recorder &)>;
    const std::vector<std::pair<const char *, Fill>> stages = {
        {"A number for each that is taken, whatever has it", [](Recorder &r) {
             r.add(ButtonOptions{.label = "Go"}), r.add(ButtonOptions{.label = "Go"}), r.add(SwitchOptions{.label = "Go"}), r.add(ButtonOptions{.label = "Go 2"});
         }},
        {"back is the way out, and nothing else has it", [](Recorder &r) { r.add(ButtonOptions{.label = "Back"}), r.add(ButtonOptions{.label = "Return", .id = "back"}); }},
        {"What offers nothing takes one as well", [](Recorder &r) {
             r.add(TextOptions{.text = "One"}), r.add(TextOptions{.text = "Two"}), r.add(ButtonOptions{.label = "Text"}), r.add(ButtonOptions{.label = "Page"}), r.section("Network"), r.add(ButtonOptions{.label = "Section"}), r.add(BadgeOptions{}), r.divider();
         }},
        {"A label that gives nothing", [](Recorder &r) { r.add(ButtonOptions{.label = "\xC3\xA9"}), r.add(ButtonOptions{}), r.add(SliderOptions{}); }},
        {"What a component adds for its parts is taken, too", [](Recorder &r) {
             r.add(ButtonOptions{.label = "Theme options"}), r.add(SelectOptions{.label = "Theme", .choices = {{"", "Slate"}}}), r.add(RangeSliderOptions{.label = "Heat"}), r.add(ButtonOptions{.label = "Heat low"});
         }},
    };
    for (const auto &[why, fill] : stages) {
        Scene scene(*fonts);
        Recorder recorder(*scene.stage);
        std::vector<std::string> ids;
        const Ref<Page> page = recorder.page({}, [&] { fill(recorder); });
        const uint32_t count = lv_obj_get_child_count(page->content());
        for (uint32_t i = 0; i < count; i++) {
            ids.push_back(Component::of(lv_obj_get_child(page->content(), static_cast<int32_t>(i)))->id());
        }
        all.open('{');
        all.add("why", why), all.add_raw("options", "[" + recorder.options() + "]"), all.add("ids", ids);
        all.close('}');
    }
    // Rows of a list, choices, items of a menu: all are made the same way
    all.out += "],\"items\":[";
    for (const std::vector<Item> &items : std::vector<std::vector<Item>>{{{"", "Intro"}, {"", "Verse"}, {"", "Intro"}}, {{"", "Intro"}, {"", "Intro"}, {"", "Intro 2"}}, {{"", "Intro"}, {"", "Intro 2"}, {"", "Intro"}},
                                                                          {{"", "\xE6\xAD\x8C"}, {"", "One"}, {"", ""}}, {{"a", "One"}, {"a", "Two"}, {"", "A"}}}) {
        std::vector<Item> named = items;
        give_ids(named);
        std::vector<std::string> ids;
        all.open('{');
        all.key("items");
        all.open('[');
        for (size_t i = 0; i < items.size(); i++) {
            all.open('{');
            if (!items[i].id.empty()) {
                all.add("id", items[i].id);
            }
            all.add("label", items[i].label);
            all.close('}');
            ids.push_back(named[i].id);
        }
        all.close(']');
        all.add("ids", ids);
        all.close('}');
    }
    // Without a label or an id, and what it adds
    all.out += "],\"fixed\":{";
    std::map<std::string, std::string> endings;
    const auto fixed = [&](const char *name, const std::function<Ref<Component>(lv_obj_t *, Stage &)> &make) {
        Scene scene(*fonts);
        all.add(name, make(scene.root, *scene.stage)->id());
    };
#define FIXED(name, call) fixed(#name, []([[maybe_unused]] lv_obj_t *in, [[maybe_unused]] Stage &stage) { return as(arx::call); })
    FIXED(page, page(in)), FIXED(button, button(in, {})), FIXED(segmented, segmented(in, {})), FIXED(toggle, toggle(in, {})), FIXED(checkbox, checkbox(in, {})), FIXED(radio, radio(in, {})), FIXED(chip, chip(in, {}));
    FIXED(slider, slider(in, {})), FIXED(range_slider, range_slider(in, {})), FIXED(dial, dial(in, {})), FIXED(number, number(in, {})), FIXED(rating, rating(in, {})), FIXED(fader, fader(in, {})), FIXED(cell, cell(in, {})), FIXED(cell_grid, cell_grid(in, {})), FIXED(progress, progress(in, {}));
    FIXED(progress_ring, progress_ring(in, {})), FIXED(gauge, gauge(in, {})), FIXED(spinner, spinner(in)), FIXED(skeleton, skeleton(in, SkeletonShape::Line)), FIXED(stat, stat(in, {})), FIXED(sparkline, sparkline(in, {})), FIXED(reading, reading(in, {})), FIXED(marquee, marquee(in, {}));
    FIXED(badge, badge(in, {})), FIXED(avatar, avatar(in, {})), FIXED(card, card(in)), FIXED(row, row(in, {})), FIXED(section, section(in, "")), FIXED(divider, divider(in)), FIXED(text, text(in, {})), FIXED(alert, alert(in, {}));
    FIXED(empty, empty(in, {})), FIXED(timeline, timeline(in, {})), FIXED(steps, steps(in, {})), FIXED(breadcrumb, breadcrumb(in, "", {})), FIXED(table, table(in, {})), FIXED(tabs, tabs(in, {})), FIXED(dots, dots(in, 2));
    FIXED(carousel, carousel(in, {})), FIXED(list, list(in, {})), FIXED(wheel, wheel(in, {})), FIXED(select, select(in, {})), FIXED(menu, menu(in, {})), FIXED(radial, radial(in, {})), FIXED(accordion, accordion(in, {}));
    FIXED(dialog, dialog(stage, {})), FIXED(sheet, sheet(stage)), FIXED(chooser, chooser(stage, {})), FIXED(toast, toast(stage, {})), FIXED(keypad, keypad(in, {})), FIXED(time_picker, time_picker(in, {})), FIXED(color_picker, color_picker(in, {}));
    FIXED(calendar, calendar(in, {})), FIXED(transport, transport(in, {})), FIXED(now_playing, now_playing(in, {})), FIXED(ipv4_field, ipv4_field(in, {})), FIXED(ipv6_field, ipv6_field(in, {})), FIXED(prefix_field, prefix_field(in, {}));
    FIXED(mask_field, mask_field(in, {})), FIXED(cidr_field, cidr_field(in, {})), FIXED(port_field, port_field(in, {})), FIXED(mac_field, mac_field(in, {})), FIXED(host_field, host_field(in, {})), FIXED(signal, signal(in, {}));
    FIXED(network_row, network_row(in, {})), FIXED(color_field, color_field(in, {})), FIXED(alpha_slider, alpha_slider(in, {})), FIXED(channels, channels(in, {})), FIXED(swatches, swatches(in, {})), FIXED(color_well, color_well(in, {}));
    FIXED(keyboard, keyboard(in, {})), FIXED(text_field, text_field(in, {})), FIXED(secret_field, secret_field(in, {})), FIXED(unseen_field, unseen_field(in, {})), FIXED(search_field, search_field(in, {})), FIXED(code_field, code_field(in, {})), FIXED(hex_field, hex_field(in, {}));
    FIXED(line_chart, line_chart(in, {})), FIXED(bar_chart, bar_chart(in, {})), FIXED(level_meter, level_meter(in, {})), FIXED(range_bar, range_bar(in, {}));
    FIXED(gradient_field, gradient_field(in, {})), FIXED(tree, tree(in, {})), FIXED(transfer_list, transfer_list(in, {})), FIXED(tag_field, tag_field(in, {})), FIXED(combo_box, combo_box(in, {})), FIXED(stepper, stepper(in, {})), FIXED(pin_pad, pin_pad(in, {}));
    FIXED(qr_code, qr_code(in, {})), FIXED(log_view, log_view(in, {})), FIXED(key_values, key_values(in, {})), FIXED(code_block, code_block(in, {})), FIXED(badge_row, badge_row(in, {})), FIXED(step_progress, step_progress(in, {}));
    FIXED(date_field, date_field(in, {})), FIXED(date_range, date_range(in, {})), FIXED(duration_field, duration_field(in, {})), FIXED(time_field, time_field(in, {})), FIXED(countdown, countdown(in, {})), FIXED(stopwatch, stopwatch(in, {}));
    FIXED(clock, clock(in, {})), FIXED(weekdays, weekdays(in, {})), FIXED(date_picker, date_picker(in, {})), FIXED(donut, donut(in, {})), FIXED(usage_bar, usage_bar(in, {})), FIXED(status_dot, status_dot(in, {})), FIXED(pad, pad(in, {}));
    FIXED(reorder_list, reorder_list(in, {})), FIXED(pager, pager(in, {})), FIXED(bottom_bar, bottom_bar(in, {})), FIXED(drawer, drawer(stage, {}));
    FIXED(level, level(in, {})), FIXED(attitude, attitude(in, {})), FIXED(compass, compass(in, {})), FIXED(axes, axes(in, {})), FIXED(thermometer, thermometer(in, {})), FIXED(hygrometer, hygrometer(in, {})), FIXED(barometer, barometer(in, {}));
    FIXED(altimeter, altimeter(in, {})), FIXED(air_quality, air_quality(in, {})), FIXED(light_level, light_level(in, {})), FIXED(wind, wind(in, {})), FIXED(battery, battery(in, {})), FIXED(power_meter, power_meter(in, {})), FIXED(position, position(in, {}));
    FIXED(distance, distance(in, {})), FIXED(presence, presence(in, {})), FIXED(tank, tank(in, {})), FIXED(scale, scale(in, {})), FIXED(pulse, pulse(in, {}));
    FIXED(envelope, envelope(in, {})), FIXED(waveform, waveform(in, {})), FIXED(scope, scope(in, {})), FIXED(spectrum, spectrum(in, {})), FIXED(keys, keys(in, {})), FIXED(step_sequencer, step_sequencer(in, {})), FIXED(piano_roll, piano_roll(in, {}));
    FIXED(clip_grid, clip_grid(in, {})), FIXED(scale_chooser, scale_chooser(in, {})), FIXED(stereo_meter, stereo_meter(in, {})), FIXED(mixer_strip, mixer_strip(in, {})), FIXED(note_field, note_field(in, {})), FIXED(note_lanes, note_lanes(in, {})), FIXED(mpe_keys, mpe_keys(in, {})), FIXED(xy_field, xy_field(in, {})), FIXED(xyz_surface, xyz_surface(in, {})), FIXED(playing_card, playing_card(in, {})), FIXED(card_hand, card_hand(in, {})), FIXED(card_pile, card_pile(in, {})), FIXED(midi_monitor, midi_monitor(in, {}));
    FIXED(hold_to_confirm, hold_to_confirm(in, {})), FIXED(slide_to_confirm, slide_to_confirm(in, {})), FIXED(read_first, read_first(in, {}));
    all.out += "},\"endings\":{";
    for (const Sample &one : samples()) {
        if (!one.when.empty()) {
            continue;
        }
        Scene scene(*fonts);
        Recorder recorder(*scene.stage);
        const std::string found = one.make(recorder, scene.root)->id_endings();
        std::vector<std::string> each;
        for (size_t from = 0; from < found.size();) {
            const size_t to = std::min(found.find(' ', from), found.size());
            each.push_back(found.substr(from, to - from));
            from = to + 1;
        }
        if (!each.empty()) {
            all.add(one.name, each);
        }
    }
    all.out += "}}";
    print(all);
}

// --- Facts about each component, for components.json --------------------------------------------------------------

// What the words of `takes` stand for
static const std::vector<std::pair<const char *, const char *>> GIVEN = {
    {"nothing", "nothing besides the op"},
    {"option", "option: the id of one that is there"},
    {"text", "option: a text that is valid for it, or `nonsense` for what takes none"},
    {"nonsense", "option: a text that is nothing here"},
    {"a value", "value: a number in its range"},
    {"beyond the end", "set: a value far above max. nudge: one step up while it is at max. focus: an index that isn't there"},
    {"no number", "value or delta: NaN"},
    {"steps", "delta: one step, away from the end that it is at"},
    {"an index", "index: that of the first item"},
    {"on", "on: the other way than it is"},
    {"as it is", "on: the way it is already"},
    {"0 or 1", "value: 0 or 1, the other way than it is"},
    {"another number", "value: a number that is neither"},
    {"the key", "key: that of the context it is offered in"},
};

struct Try {
    const char *with;           // What it is given: one of GIVEN
    Operation operation;
    bool at_end = false;        // It is brought to its maximum first
    bool with_key = false;      // It names what is there now
};

static std::vector<Try> tries_for(const Affordance &one, const std::string &text)
{
    const bool chooses = !one.choose_from.empty(), toggle = one.kind == Kind::Toggle, range = one.kind == Kind::Range, list = one.kind == Kind::List;
    const auto option = [&](Op op, const char *with, const std::string &what) { return Try{with, {.op = op, .option = what}}; };
    std::vector<Try> all = {{"nothing", {.op = Op::Invoke}}, chooses ? option(Op::Invoke, "option", "two") : option(Op::Invoke, "text", text), option(Op::Invoke, "nonsense", "nonsense!")};
    if (toggle) {
        all.push_back({"0 or 1", {.op = Op::Set, .value = one.on ? 0.0f : 1.0f}}), all.push_back({"another number", {.op = Op::Set, .value = 0.5}}), all.push_back(option(Op::Set, "nonsense", "false"));
        all.push_back({"on", {.op = Op::Flip, .on = !one.on}}), all.push_back({"as it is", {.op = Op::Flip, .on = one.on}}), all.push_back({"nothing", {.op = Op::Flip}});
    } else {
        if (range) {
            all.push_back({"a value", {.op = Op::Set, .value = (one.min + one.max) / 2}}), all.push_back({"beyond the end", {.op = Op::Set, .value = one.max + 1000}}), all.push_back({"no number", {.op = Op::Set, .value = NAN}});
        }
        all.push_back(option(Op::Set, "text", text)), all.push_back(option(Op::Set, "nonsense", "nonsense!"));
        all.push_back({"on", {.op = Op::Flip, .on = true}});
    }
    all.push_back({"steps", {.op = Op::Nudge, .delta = range && one.value >= one.max ? -1 : 1}});
    if (range) {
        all.push_back({"beyond the end", {.op = Op::Nudge, .delta = 1}, true}), all.push_back({"no number", {.op = Op::Nudge, .delta = NAN}});
    }
    all.push_back({"steps", {.op = Op::Move, .delta = 1}});
    if (list) {
        all.push_back({"no number", {.op = Op::Move, .delta = NAN}});
        all.push_back(option(Op::Select, "option", one.items.size() > 1 ? one.items[1].id : "two")), all.push_back({"nothing", {.op = Op::Select}});
    }
    all.push_back(option(Op::Select, "nonsense", "nonsense!"));
    all.push_back(option(Op::Choose, "option", one.items.size() > 1 ? one.items[1].id : "two")), all.push_back(option(Op::Choose, "nonsense", "nonsense!")), all.push_back({"nothing", {.op = Op::Choose}});
    if (chooses) {
        all.push_back({"nothing", {.op = Op::Focus}});
    } else {
        all.push_back({"an index", {.op = Op::Focus, .index = 0}});
        if (list) {
            all.push_back({"beyond the end", {.op = Op::Focus, .index = 1000}});
        }
    }
    all.push_back({"nothing", {.op = Op::Blur}});
    all.push_back({"nothing", {.op = Op::Confirm}}), all.push_back({"the key", {.op = Op::Confirm}, false, true});
    return all;
}

// Those of wholes(), once with every part and once with only those that have to be there
struct Made {
    const char *name;
    std::function<Ref<Component>(Recorder &)> all, least;
};

static std::vector<Made> whole_samples()
{
#define MADE(...) [](Recorder &r) { return as(r.add(__VA_ARGS__)); }
    return {
        {"envelope", MADE(EnvelopeOptions{.id = "x", .stages = envelopes::ahdsr(5, 20, 200, 0.7f, 300), .on_change = NOTHING}), MADE(EnvelopeOptions{.id = "x", .stages = {envelopes::adsr()[0]}, .on_change = NOTHING})},
        {"pad", MADE(PadOptions{.id = "x", .on_change = NOTHING}), MADE(PadOptions{.id = "x", .on_change = NOTHING})},
        {"range_slider", MADE(RangeSliderOptions{.id = "x", .on_change = NOTHING}), MADE(RangeSliderOptions{.id = "x", .on_change = NOTHING})},
        {"mixer_strip", MADE(MixerStripOptions{.id = "x", .on_level = NOTHING, .on_pan = NOTHING, .on_mute = NOTHING, .on_solo = NOTHING, .on_arm = NOTHING}), MADE(MixerStripOptions{.id = "x", .on_level = NOTHING})},
        {"transport", MADE(TransportOptions{.id = "x", .on_previous = NOTHING, .on_next = NOTHING, .on_play = NOTHING, .on_stop = NOTHING, .on_record = NOTHING, .on_loop = NOTHING, .on_metronome = NOTHING, .tempo = 120, .on_tempo = NOTHING}),
         MADE(TransportOptions{.id = "x", .on_play = NOTHING})},
        {"cell", MADE(CellOptions{.id = "x", .on_change = NOTHING, .on_amount = NOTHING}), MADE(CellOptions{.id = "x", .on_change = NOTHING, .on_amount = NOTHING})},
        {"time_picker", MADE(TimeOptions{.id = "x", .second = 0, .on_change = NOTHING}), MADE(TimeOptions{.id = "x", .on_change = NOTHING})},
        {"weekdays", MADE(WeekdaysOptions{.id = "x", .on_change = NOTHING}), MADE(WeekdaysOptions{.id = "x", .on_change = NOTHING})},
        {"channels", MADE(ChannelsOptions{.id = "x", .alpha = true, .on_change = NOTHING}), MADE(ChannelsOptions{.id = "x", .on_change = NOTHING})},
        {"color_picker", MADE(ColorOptions{.id = "x", .on_change = NOTHING, .saturation = 50, .alpha = 50}), MADE(ColorOptions{.id = "x", .on_change = NOTHING})},
    };
#undef MADE
}

static void add_offered(Json &all, const char *key, const std::function<Ref<Component>(Recorder &)> &make)
{
    Scene scene(*fonts);
    Recorder recorder(*scene.stage);
    const std::string own = make(recorder)->id();
    all.key(key);
    all.open('[');
    for (const Affordance &one : scene.registry().list()) {
        all.open('{');
        all.add("of", one.id.substr(own.size())), all.add("kind", kind_of(one));
        if (one.kind == Kind::Range) {
            all.add("min", one.min), all.add("max", one.max);
        }
        all.close('}');
    }
    all.close(']');
}

// Each on a fresh one, so that none depends on another
static void add_operations(Json &all, const Sample &sample)
{
    std::vector<Affordance> offered;
    std::string own, entry;
    {
        Scene scene(*fonts);
        Recorder recorder(*scene.stage);
        own = sample.make(recorder, scene.root)->id();
        offered = scene.registry().list();
        entry = recorder.options();
    }
    for (const Affordance &one : offered) {
        struct Came {
            Try with;
            std::string result, given;
        };
        std::map<Op, std::vector<Came>> results;
        for (const Try &each : tries_for(one, sample.text)) {
            if (std::none_of(GIVEN.begin(), GIVEN.end(), [&](const auto &known) { return !strcmp(known.first, each.with); })) {
                fprintf(stderr, "nothing says what \"%s\" is\n", each.with);
                exit(1);
            }
            Scene scene(*fonts);
            Recorder recorder(*scene.stage);
            sample.make(recorder, scene.root);
            Json given;
            given.open('{');
            if (each.at_end) {
                scene.registry().operate(one.id, {.op = Op::Set, .value = one.max});
                given.add("from", one.max);
            }
            write_given(given, each.operation);
            Operation sent = each.operation;
            if (each.with_key) {
                given.add("key", "now");
                sent.key = scene.registry().key();
            }
            given.close('}');
            results[each.operation.op].push_back({each, name_of(scene.registry().operate(one.id, sent)), given.out});
        }
        all.open('{');
        all.add("of", one.id.rfind(own, 0) == 0 && own != "dialog" ? "<id>" + one.id.substr(own.size()) : own.size() > 9 && own.substr(own.size() - 9) == "-position" && one.id.rfind(own.substr(0, own.size() - 9), 0) == 0 ? "<transport.id>" + one.id.substr(own.size() - 9) : one.id);
        all.add("kind", kind_of(one));
        if (!sample.when.empty()) {
            all.add_raw("when", sample.when);
        }
        all.add_raw("entry", entry);
        for (const bool what_came : {true, false}) {
            all.key(what_came ? "takes" : "tried");
            all.open('{');
            for (const auto &[op, each] : results) {
                all.key(name_of(op));
                all.open('{');
                for (const Came &came : each) {
                    what_came ? all.add(came.with.with, came.result) : all.add_raw(came.with.with, came.given);
                }
                all.close('}');
            }
            all.close('}');
        }
        all.close('}');
    }
}

// How many places there are for the dial depends on what is in some, so here are a few of each
static std::vector<Sample> counted()
{
    static const std::vector<Choice> three = {{"", "One"}, {"", "Two"}, {"", "Three"}};
    static const std::vector<ListItem> items = {{.label = "One"}, {.label = "Two"}, {.label = "Three"}, {.label = "4"}, {.label = "5"}, {.label = "6"}, {.label = "7"}, {.label = "8"}, {.label = "9"}};
    static const std::vector<ListItem> some(items.begin(), items.begin() + 3);
    std::vector<Sample> all;
    SAMPLE(cell_grid, CellGridOptions{.rows = three, .columns = three}), SAMPLE(cell_grid, CellGridOptions{.rows = three});
    SAMPLE(segmented, SegmentedOptions{.choices = three}), SAMPLE(segmented, SegmentedOptions{});
    SAMPLE(radio, RadioOptions{.choices = three});
    SAMPLE(tabs, TabsOptions{.choices = three});
    SAMPLE_ARGS(breadcrumb, breadcrumb("Where", three, ONE)), SAMPLE_ARGS(breadcrumb, breadcrumb("Where", {{"", "One"}}, ONE));
    all.push_back({"list", [](Recorder &r, lv_obj_t *) { return as(r.add(ListOptions{}, some)); }}), all.push_back({"list", [](Recorder &r, lv_obj_t *) { return as(r.add(ListOptions{}, {})); }});
    SAMPLE(wheel, WheelOptions{});
    SAMPLE(radial, RadialOptions{.items = some}), SAMPLE(radial, RadialOptions{.items = items});
    SAMPLE(swatches, SwatchesOptions{.colors = {{"#ff6f73"}, {"#ff6f73"}, {"#ffc93c"}, {"no"}}});
    all.push_back({"dialog", [](Recorder &r, lv_obj_t *) { return as(r.add(DialogOptions{.buttons = {{.label = "One"}}})); }, "", true});
    all.push_back({"chooser", [](Recorder &r, lv_obj_t *) { return as(r.add(ChooserOptions{.id = "x", .radial = true}, some)); }, "", true});
    SAMPLE(keypad, KeypadOptions{.digits = 0});
    SAMPLE(keyboard, KeyboardOptions{}), SAMPLE(keyboard, KeyboardOptions{.layout = KeyLayout::Email, .page = KeyPage::Numbers}), SAMPLE(keyboard, KeyboardOptions{.layout = KeyLayout::Digits});
    SAMPLE(text_field, TextFieldOptions{}), SAMPLE(text_field, TextFieldOptions{.value = "Zo\xC3\xAB"}), SAMPLE(text_field, TextFieldOptions{.value = "abc", .max_length = 3});
    SAMPLE(secret_field, SecretFieldOptions{}), SAMPLE(secret_field, SecretFieldOptions{.value = "abc"});
    SAMPLE(search_field, SearchFieldOptions{}), SAMPLE(search_field, SearchFieldOptions{.value = "abc"});
    SAMPLE(host_field, HostOptions{}), SAMPLE(host_field, HostOptions{.value = "nas"});
    SAMPLE(cidr_field, CidrOptions{.value = "::/0"});
    SAMPLE(color_field, ColorFieldOptions{.alpha = true});
    SAMPLE(channels, ChannelsOptions{.alpha = true});
    SAMPLE(code_field, CodeFieldOptions{.digits = 4});
    SAMPLE(unseen_field, UnseenFieldOptions{}), SAMPLE(unseen_field, UnseenFieldOptions{.value = "abc"});
    SAMPLE(time_field, TimeFieldOptions{.value = "06:45:30"}), SAMPLE(time_field, TimeFieldOptions{.twelve = true});
    SAMPLE(hex_field, HexFieldOptions{.bytes = 1});
    SAMPLE(transport, TransportOptions{.on_play = NOTHING}), SAMPLE(transport, TransportOptions{.on_next = NOTHING});
    SAMPLE(now_playing, NowPlayingOptions{.seconds = 100}), SAMPLE(now_playing, NowPlayingOptions{.on_seek = NOTHING});
    SAMPLE(gradient_field, GradientFieldOptions{}), SAMPLE(gradient_field, GradientFieldOptions{.value = "#000, #111, #222, #333, #444, #555, #666, #777"});
    SAMPLE(tree, TreeOptions{.nodes = {{"", "More"}, {"", "One", "more"}, {"", "Two"}}, .open = {"more"}}), SAMPLE(tree, TreeOptions{});
    SAMPLE(transfer_list, TransferListOptions{}), SAMPLE(tag_field, TagFieldOptions{});
    SAMPLE(empty, EmptyOptions{}), SAMPLE(code_block, CodeBlockOptions{}), SAMPLE(log_view, LogViewOptions{});
    SAMPLE(line_chart, LineChartOptions{}), SAMPLE(bar_chart, BarChartOptions{});
    SAMPLE(duration_field, DurationFieldOptions{.days = true}), SAMPLE(duration_field, DurationFieldOptions{.seconds = false}), SAMPLE(duration_field, DurationFieldOptions{.step = 300});
    SAMPLE(color_well, ColorWellOptions{.allow_empty = true}), SAMPLE(color_well, ColorWellOptions{.value = "", .allow_empty = true}), SAMPLE(date_picker, DatePickerOptions{.value = "2026-12-28", .allow_empty = true}), SAMPLE(date_picker, DatePickerOptions{.allow_empty = true});
    SAMPLE(calendar, CalendarOptions{.date = {2026, 12, 28}, .allow_empty = true}), SAMPLE(calendar, CalendarOptions{.date = FieldDate::none(), .allow_empty = true});
    SAMPLE(card, CardOptions{}), SAMPLE(row, RowOptions{}), SAMPLE(row, RowOptions{.trailing = Trailing::Check});
    SAMPLE(reorder_list, ReorderListOptions{.items = three}), SAMPLE(reorder_list, ReorderListOptions{}), SAMPLE(pager, PagerOptions{}), SAMPLE(bottom_bar, BottomBarOptions{.choices = three});
    SAMPLE(level, LevelOptions{}), SAMPLE(compass, CompassOptions{}), SAMPLE(axes, AxesOptions{}), SAMPLE(altimeter, AltimeterOptions{}), SAMPLE(air_quality, AirQualityOptions{}), SAMPLE(power_meter, PowerMeterOptions{}), SAMPLE(scale, ScaleOptions{});
    SAMPLE(envelope, EnvelopeOptions{.stages = envelopes::ad(5, 100)}), SAMPLE(waveform, WaveformOptions{}), SAMPLE(waveform, WaveformOptions{.start = 0, .end = 100});
    SAMPLE(keys, KeysOptions{}), SAMPLE(keys, KeysOptions{.from = 60, .to = 71, .least_octave = 0, .most_octave = 0});
    SAMPLE(step_sequencer, StepSequencerOptions{}), SAMPLE(step_sequencer, StepSequencerOptions{.rows = three, .steps = 8, .on_length = NOTHING});
    SAMPLE(mpe_keys, MpeKeysOptions{}), SAMPLE(xyz_surface, XyzSurfaceOptions{}), SAMPLE(xyz_surface, XyzSurfaceOptions{.mode = SurfaceMode::Faders}), SAMPLE(xyz_surface, XyzSurfaceOptions{.mode = SurfaceMode::Drums}), SAMPLE(xyz_surface, XyzSurfaceOptions{.mode = SurfaceMode::Free});
    SAMPLE(xy_field, XyFieldOptions{.can_choose = false}), SAMPLE(playing_card, PlayingCardOptions{.card = "QH"}), SAMPLE(card_hand, CardHandOptions{}), SAMPLE(card_hand, CardHandOptions{.cards = {{"", "QH"}, {"", "9S"}, {"", "2C"}}}), SAMPLE(card_pile, CardPileOptions{});
    SAMPLE(piano_roll, PianoRollOptions{.notes = {{"", 60}}, .tools = true}), SAMPLE(piano_roll, PianoRollOptions{}), SAMPLE(clip_grid, ClipGridOptions{.tracks = three, .scenes = three}), SAMPLE(clip_grid, ClipGridOptions{});
    SAMPLE(stereo_meter, StereoMeterOptions{}), SAMPLE(mixer_strip, MixerStripOptions{}), SAMPLE(mixer_strip, MixerStripOptions{.on_mute = NOTHING, .on_solo = NOTHING});
    SAMPLE(transport, TransportOptions{.on_stop = NOTHING, .tempo = 120, .on_tempo = NOTHING, .clock = [] { return static_cast<int64_t>(0); }, .loop_from = 0, .loop_to = 1920, .on_loop_ends = NOTHING});
    SAMPLE(alert, AlertOptions{}), SAMPLE(toast, ToastOptions{}), SAMPLE(network_row, NetworkRowOptions{});
    return all;
}

static int places_in(lv_obj_t *obj)
{
    const Component *one = Component::of(obj);
    int all = one ? one->stops() : 0;
    for (uint32_t i = 0; i < lv_obj_get_child_count(obj); i++) {
        all += places_in(lv_obj_get_child(obj, static_cast<int32_t>(i)));
    }
    return all;
}

// What there is for the dial, by trying it
static void add_dial(Json &all, const Sample &sample)
{
    int own = 0, inside = 0;
    std::string entry;
    bool holds = false, by_itself = false, further = false, keeps = false;
    // Itself, or the first of its parts that a press keeps the dial on: the wheels of a date, the stepper of an altimeter
    const auto holder = [](Component &one) {
        Component *found = one.stops() && one.holds() ? &one : nullptr;
        const std::function<void(lv_obj_t *)> look = [&](lv_obj_t *in) {
            for (uint32_t i = 0; i < lv_obj_get_child_count(in); i++) {
                lv_obj_t *child = lv_obj_get_child(in, static_cast<int32_t>(i));
                Component *each = Component::of(child);
                found = !found && each && each->stops() && each->holds() ? each : found;
                look(child);
            }
        };
        look(one.obj());
        return found;
    };
    {
        Scene scene(*fonts);
        Recorder recorder(*scene.stage);
        const Ref<Component> one = sample.make(recorder, scene.root);
        entry = recorder.options();
        own = one->stops();
        const Component *held = holder(*one);
        holds = held;
        by_itself = held && held->lets_go_by_itself();
        keeps = one->keeps_dial();
        const std::function<void(lv_obj_t *)> count = [&](lv_obj_t *in) {
            for (uint32_t i = 0; i < lv_obj_get_child_count(in); i++) {
                lv_obj_t *child = lv_obj_get_child(in, static_cast<int32_t>(i));
                if (const Component *each = Component::of(child)) {
                    inside += each->stops();
                    keeps = keeps || (sample.closes && each->keeps_dial());
                }
                count(child);
            }
        };
        count(one->obj());
    }
    if (by_itself) {            // The same turns, once slowly and once fast
        float moved[2] = {};
        for (const bool fast : {false, true}) {
            Scene scene(*fonts);
            Recorder recorder(*scene.stage);
            const Ref<Component> one = sample.make(recorder, scene.root);
            button(scene.root, {.label = "Next"});
            sim::run(500);
            scene.stage->focus(holder(*one), 0, true);
            for (int i = 0; i < 4; i++) {
                scene.stage->turn(1);
                sim::run(fast ? 10 : 200);
            }
            for (const Affordance &after : scene.registry().list()) {
                moved[fast] += after.kind == Kind::List ? static_cast<float>(after.focused) : after.value;
            }
        }
        further = moved[1] > moved[0];
    }
    all.key("dial");
    all.open('{');
    all.add_raw("entry", entry), all.add("stops", own + inside), all.add("holds", holds), all.add("lets_go_by_itself", by_itself), all.add("goes_further_when_fast", further), all.add("keeps", keeps);
    all.key("counted");
    all.open('[');
    for (const Sample &one : counted()) {
        if (!strcmp(one.name, sample.name)) {
            Scene scene(*fonts);
            Recorder recorder(*scene.stage);
            const Ref<Component> made = one.make(recorder, scene.root);
            all.open('{');
            all.add_raw("entry", recorder.options()), all.add("stops", places_in(made->obj()));
            all.close('}');
        }
    }
    all.close(']');
    all.close('}');
}

// Turns a part all the way around, and gives what the field has at each step
template <class T> static std::vector<std::string> around_part(const std::function<Ref<T>(lv_obj_t *)> &make, const std::function<std::string(T &)> &value, int part, int digit, size_t most)
{
    Scene scene(*fonts);
    const Ref<T> one = make(scene.root);
    button(scene.root, {.label = "Next"});
    scene.stage->focus(one.get(), part, true);
    for (int i = 0; i < digit; i++) {
        scene.stage->press();
    }
    std::vector<std::string> all = {value(*one)};
    while (all.size() <= most) {
        scene.stage->turn(1);
        if (value(*one) == all[0]) {
            return all;
        }
        all.push_back(value(*one));
    }
    fprintf(stderr, "part %d doesn't come around within %zu steps\n", part, most);
    exit(1);
}

struct FieldPart {
    std::string label;
    int min = 0, max = 0;           // Numbers
    std::string characters{};       // Or these
    std::vector<std::string> choices{};     // Or these texts, one for each number
    int digits = 0;                 // How many characters it has in the text. 0: as many as it needs
    const char *word = "";          // The label is made from this one
    Fillings with{};
    std::string with_word{};        // What fills it is itself this word
};

static FieldPart named(const char *id, FieldPart like, const Fillings &with = {})
{
    like.word = id;
    like.with = with;
    like.label = word(id, with);
    return like;
}

static void add_label(Json &all, const FieldPart &one)
{
    all.add("label", one.label), all.add("word", one.word);
    if (!one.with.empty()) {
        all.key("with");
        all.open('{');
        for (const auto &[name, value] : one.with) {
            if (one.with_word.empty()) {
                all.add(name, value);
            } else {
                all.add_raw(name, "{\"word\":" + Json::quoted(one.with_word) + "}");
            }
        }
        all.close('}');
    }
}

// Says what the parts are, and holds the field to it: each goes through all that it says, in this order, and comes around
template <class T> static void add_parts(Json &all, const char *when, const std::vector<FieldPart> &parts, const std::string &text, bool hex, const std::string &note, int digits_of_part,
                                         const std::function<Ref<T>(lv_obj_t *)> &make, const std::function<std::string(T &)> &value, const std::function<std::string(T &, const std::vector<std::string> &)> &normal, const std::vector<std::string> &start)
{
    all.open('{');
    if (*when) {
        all.add_raw("when", when);
    }
    all.key("each");
    all.open('[');
    for (const FieldPart &one : parts) {
        all.open('{');
        add_label(all, one);
        if (!one.characters.empty()) {
            all.add("characters", one.characters);
        } else {
            all.add("min", one.min), all.add("max", one.max), all.add("step", 1);
            if (hex) {
                all.add("base", 16);
            }
            if (!one.choices.empty()) {
                all.add("choices", one.choices);
            }
        }
        if (one.digits) {
            all.add("digits", one.digits);
        }
        all.close('}');
    }
    all.close(']');
    all.add("around", true), all.add("text", text);
    if (!note.empty()) {
        all.add("note", note);
    }
    all.close('}');
    for (size_t i = 0; i < parts.size(); i++) {
        if (digits_of_part > 1 && i >= parts.size() - (parts.size() % 8)) {
            continue;           // The prefix after eight groups: it is held to below like any number
        }
        const FieldPart &part = parts[i];
        const size_t count = !part.characters.empty() ? part.characters.size() : static_cast<size_t>(part.max - part.min + 1);
        if (digits_of_part > 1) {       // One digit after the other
            for (int digit = 0; digit < digits_of_part; digit++) {
                if (around_part<T>(make, value, static_cast<int>(i), digit, 16).size() != 16) {
                    fprintf(stderr, "digit %d of part %zu isn't one of 16\n", digit, i);
                    exit(1);
                }
            }
            continue;
        }
        const std::vector<std::string> seen = around_part<T>(make, value, static_cast<int>(i), 0, count);
        std::vector<std::string> wanted;
        for (size_t n = 0; n < count; n++) {
            std::vector<std::string> now = start;
            now[i] = !part.characters.empty() ? part.characters.substr(n, 1) : std::to_string(part.min + static_cast<int>(n));
            Scene scene(*fonts);
            const Ref<T> one = make(scene.root);
            const std::string made = normal(*one, now);
            if (!made.empty()) {        // Empty: that digit would give no valid value, and is passed over
                wanted.push_back(made);
            }
        }
        std::vector<std::string> a = seen, b = wanted;
        std::sort(a.begin(), a.end()), std::sort(b.begin(), b.end());
        const size_t from = static_cast<size_t>(std::find(wanted.begin(), wanted.end(), seen[0]) - wanted.begin());
        bool same = a == b && from < wanted.size();
        for (size_t n = 0; n < seen.size() && same; n++) {
            same = seen[n] == wanted[(from + n) % wanted.size()];
        }
        if (!same) {
            fprintf(stderr, "part %zu (%s) goes through something else than it says: %zu and %zu, from %s\n", i, part.label.c_str(), seen.size(), wanted.size(), seen[0].c_str());
            exit(1);
        }
    }
}

static std::string filled(const std::string &text, const std::vector<std::string> &parts)
{
    std::string all = text;
    for (size_t i = parts.size(); i-- > 0;) {
        const std::string place = "{" + std::to_string(i + 1) + "}";
        all.replace(all.find(place), place.size(), parts[i]);
    }
    return all;
}

static std::string part_places(size_t count, const std::string &between, const std::string &after = "", const std::string &before = "")
{
    std::string all = before;
    for (size_t i = 1; i <= count; i++) {
        all += (i > 1 ? between : "") + "{" + std::to_string(i) + "}";
    }
    return all + after;
}

static std::vector<FieldPart> several(size_t count, const char *name, const FieldPart &like)
{
    std::vector<FieldPart> all(count, like);
    for (size_t i = 0; i < count; i++) {
        all[i] = named(name, like, {{"n", std::to_string(i + 1)}});
    }
    return all;
}

static void add_field_parts(Json &all, const std::string &name)
{
    const std::string digits = "0123456789", hexes = "0123456789abcdef";
    const auto begin = [&] {
        all.key("parts");
        all.open('[');
    };
    // The text of the template with decimal numbers, if the field takes it
    const auto by = [](const std::string &text) {
        return [text](auto &one, const std::vector<std::string> &parts) {
            const std::string made = filled(text, parts);
            return one.set_value(made) ? one.value() : std::string();
        };
    };
    if (name == "ipv4_field") {
        begin();
        const std::string text = part_places(4, ".");
        add_parts<Ipv4Field>(all, "", several(4, "part", {"", 0, 255}), text, false, "", 0, [](lv_obj_t *in) { return ipv4_field(in, {.value = "10.20.30.40"}); }, [](Ipv4Field &one) { return one.value(); }, by(text), {"10", "20", "30", "40"});
    } else if (name == "ipv6_field") {
        begin();
        const std::string text = part_places(8, ":");
        for (const bool by_digit : {true, false}) {
            add_parts<Ipv6Field>(all, by_digit ? "{\"by_digit\": true}" : "{\"by_digit\": false}", several(8, "part_group", {"", 0, 65535, "", {}, 4}), text, true,
                                 std::string(by_digit ? "A press goes through the four digits of a group, each 0 to f. " : "") + "The value is shortened as RFC 5952 says: cases/ipv6_field.json.", 4,
                                 [](lv_obj_t *in) { return ipv6_field(in, {.value = "1:2:3:4:5:6:7:8"}); }, [](Ipv6Field &one) { return one.value(); }, by(text), {});
        }
    } else if (name == "prefix_field") {
        begin();
        const auto normal = [](PrefixField &one, const std::vector<std::string> &parts) { return one.set_text(parts[0]) ? std::to_string(one.value()) : std::string(); };
        const auto value = [](PrefixField &one) { return std::to_string(one.value()); };
        add_parts<PrefixField>(all, "{\"family\": \"v4\"}", {named("part_prefix", {"", 0, 32})}, "{1}", false, "The value is a number. As a text it may have a / before it.", 0, [](lv_obj_t *in) { return prefix_field(in, {}); }, value, normal, {"24"});
        add_parts<PrefixField>(all, "{\"family\": \"v6\"}", {named("part_prefix", {"", 0, 128})}, "{1}", false, "", 0, [](lv_obj_t *in) { return prefix_field(in, {.family = net::Family::V6}); }, value, normal, {"64"});
    } else if (name == "mask_field") {
        begin();
        FieldPart one = named("part_mask", {"", 0, 32});
        for (int prefix = 0; prefix <= 32; prefix++) {
            one.choices.push_back(net::v4_text(net::mask_of(prefix)));
        }
        add_parts<MaskField>(all, "", {one}, "{1}", false, "The number is the length of the prefix, and the text is the choice at that number.", 0, [](lv_obj_t *in) { return mask_field(in, {}); }, [](MaskField &one) { return one.value(); },
                             [](MaskField &one, const std::vector<std::string> &parts) { return one.set_value(net::v4_text(net::mask_of(std::stoi(parts[0])))) ? one.value() : std::string(); }, {"24"});
    } else if (name == "cidr_field") {
        begin();
        std::vector<FieldPart> parts = several(4, "part", {"", 0, 255});
        parts.push_back(named("part_prefix", {"", 0, 32}));
        std::string text = part_places(4, ".", "/{5}");
        add_parts<CidrField>(all, "{\"value\": \"IPv4\"}", parts, text, false, "Which family it is comes from the value.", 0, [](lv_obj_t *in) { return cidr_field(in, {.value = "10.20.30.40/24"}); }, [](CidrField &one) { return one.value(); }, by(text), {"10", "20", "30", "40", "24"});
        parts = several(8, "part_group", {"", 0, 65535, "", {}, 4});
        text = part_places(8, ":", "/{9}");
        parts.push_back(named("part_prefix", {"", 0, 128}));
        add_parts<CidrField>(all, "{\"value\": \"IPv6\"}", parts, text, true, "The prefix is a decimal number. by_digit is as in ipv6_field, and for the groups only.", 4, [](lv_obj_t *in) { return cidr_field(in, {.value = "1:2:3:4:5:6:7:8/64"}); }, [](CidrField &one) { return one.value(); }, by(text), {});
    } else if (name == "port_field") {
        begin();
        std::vector<FieldPart> parts;
        for (const char *label : {"ten_thousands", "thousands", "hundreds", "tens", "ones"}) {
            parts.push_back(named(label, {"", 0, 9, "", {}, 1}));
        }
        const auto normal = [](PortField &one, const std::vector<std::string> &parts) { return one.set_value(std::stoi(filled("{1}{2}{3}{4}{5}", parts))) ? std::to_string(one.value()) : std::string(); };
        const auto value = [](PortField &one) { return std::to_string(one.value()); };
        const std::string note = "The value is the number, without zeros before it. Turning passes over the digits that would give no valid port with the others as they are: they are neither shown nor counted as a step.";
        add_parts<PortField>(all, "{\"allow_zero\": false}", parts, part_places(5, ""), false, note, 0, [](lv_obj_t *in) { return port_field(in, {.value = 3}); }, value, normal, {"0", "0", "0", "0", "3"});
        add_parts<PortField>(all, "{\"allow_zero\": true}", parts, part_places(5, ""), false, note, 0, [](lv_obj_t *in) { return port_field(in, {.value = 60000, .allow_zero = true}); }, value, normal, {"6", "0", "0", "0", "0"});
    } else if (name == "mac_field") {
        begin();
        const std::string text = part_places(6, ":");
        add_parts<MacField>(all, "", several(6, "part_byte", {"", 0, 255, "", {}, 2}), text, true, "Between them is `separator`.", 0, [](lv_obj_t *in) { return mac_field(in, {.value = "00:1a:2b:3c:4d:5e"}); }, [](MacField &one) { return one.value(); },
                            [text](MacField &one, std::vector<std::string> parts) {
                                for (std::string &part : parts) {
                                    part = net::hex_text(static_cast<unsigned>(std::stoi(part)), 2);
                                }
                                return one.set_value(filled(text, parts)) ? one.value() : std::string();
                            }, {"0", "26", "43", "60", "77", "94"});
    } else if (name == "color_field") {
        begin();
        for (const bool alpha : {false, true}) {
            std::vector<FieldPart> parts;
            std::vector<std::string> start;
            for (const char *channel : {"part_red", "part_green", "part_blue", "part_alpha"}) {
                for (const char *which : {"first_digit", "second_digit"}) {
                    if (alpha || strcmp(channel, "part_alpha")) {
                        parts.push_back(named(which, {"", 0, 0, hexes, {}, 1}, {{"color", word(channel)}}));
                        parts.back().with_word = channel;
                        start.push_back("7");
                    }
                }
            }
            const std::string text = part_places(parts.size(), "", "", "#");
            add_parts<ColorField>(all, alpha ? "{\"alpha\": true}" : "{\"alpha\": false}", parts, text, false, "", 0, [alpha](lv_obj_t *in) { return color_field(in, {.value = alpha ? "#77777777" : "#777777", .alpha = alpha}); },
                                  [](ColorField &one) { return one.value(); }, by(text), start);
        }
    } else if (name == "note_field") {
        begin();
        FieldPart pitch = named("part_pitch", {"", 0, 11});
        for (int i = 0; i < 12; i++) {
            std::string one = note_text(60 + i, MiddleC::C3);
            pitch.choices.push_back(one.substr(0, one.size() - 1));
        }
        const std::string text = part_places(2, "");
        add_parts<NoteField>(all, "{\"middle_c\": \"c3\"}", {pitch, named("part_octave", {"", -2, 7})}, text, false, "The number is the choice at that number, from 0. The value is the number of the note: the octave and 2, or 1 with middle_c c4, times 12, and the pitch. An octave has only the notes that there are: the last one, 8, ends with G. So others can set at most 7 while the pitch is G# to B, as here, and 8 while it is C to G.", 0,
                             [](lv_obj_t *in) { return note_field(in, {.max = 119}); }, [](NoteField &one) { return one.text(); },
                             [](NoteField &one, const std::vector<std::string> &parts) { return one.set_value(musical::note_of(std::stoi(parts[0]), std::stoi(parts[1]), MiddleC::C3)) ? one.text() : std::string(); }, {"0", "3"});
    } else if (name == "date_field" || name == "date_range") {
        begin();
        const size_t dates = name == "date_field" ? 1 : 2;
        for (const DateOrder order : {DateOrder::DayMonthYear, DateOrder::MonthDayYear, DateOrder::YearMonthDay}) {
            std::vector<FieldPart> parts;
            std::vector<std::string> start;
            std::string text;
            for (size_t i = 0; i < dates; i++) {
                std::map<char, std::string> places;
                for (const char *part = dates::parts_of(order); *part; part++) {
                    const char *id = *part == 'd' ? "part_day" : *part == 'm' ? "part_month" : "part_year";
                    const FieldPart like = *part == 'd' ? FieldPart{"", 1, 31, "", {}, 2} : *part == 'm' ? FieldPart{"", 1, 12, "", {}, 2} : FieldPart{"", 2024, 2028, "", {}, 4};
                    if (dates == 1) {
                        parts.push_back(named(id, like));
                    } else {
                        parts.push_back(named(i ? "part_until" : "part_from", like, {{"part", word(id)}}));
                        parts.back().with_word = id;
                    }
                    start.push_back(*part == 'd' ? "15" : *part == 'm' ? "1" : "2026");
                    places[*part] = "{" + std::to_string(parts.size()) + "}";
                }
                text += (i ? "/" : "") + places['y'] + "-" + places['m'] + "-" + places['d'];
            }
            const auto normal = [text](auto &one, std::vector<std::string> parts) {
                for (std::string &part : parts) {
                    part = part.size() < 2 ? "0" + part : part;
                }
                one.hold_value(filled(text, parts));
                return one.value();
            };
            const std::string when = "{\"order\": \"" + name_of(order) + "\", \"first\": \"2024-01-01\", \"last\": \"2028-12-31\"}";
            const std::string note = "A month has as many days as it has, and the day that was wanted comes back in a longer one. Years go from that of `first` to that of `last`, or from 1 to 9999.";
            if (dates == 1) {
                add_parts<DateField>(all, when.c_str(), parts, text, false, note, 0, [order](lv_obj_t *in) { return date_field(in, {.value = "2026-01-15", .order = order, .first = "2024-01-01", .last = "2028-12-31"}); }, [](DateField &one) { return one.value(); }, normal, start);
            } else {
                add_parts<DateRange>(all, when.c_str(), parts, text, false, note, 0, [order](lv_obj_t *in) { return date_range(in, {.value = "2026-01-15/2026-01-15", .order = order, .first = "2024-01-01", .last = "2028-12-31"}); }, [](DateRange &one) { return one.value(); }, normal, start);
            }
        }
    } else if (name == "duration_field") {
        begin();
        for (const auto &[days, seconds] : std::vector<std::pair<bool, bool>>{{false, true}, {false, false}, {true, true}, {true, false}}) {
            std::vector<FieldPart> parts;
            if (days) {
                parts.push_back(named("part_days", {"", 0, 99}));
            }
            parts.push_back(named("part_hours", {"", 0, days ? 23 : 99, "", {}, days ? 2 : 0})), parts.push_back(named("part_minutes", {"", 0, 59, "", {}, 2}));
            if (seconds) {
                parts.push_back(named("part_seconds", {"", 0, 59, "", {}, 2}));
            }
            const std::string text = part_places(parts.size(), ":");
            add_parts<DurationField>(all, ("{\"days\": " + std::string(days ? "true" : "false") + ", \"seconds\": " + (seconds ? "true" : "false") + "}").c_str(), parts, text, false, "The value is in seconds.", 0,
                                     [days = days, seconds = seconds](lv_obj_t *in) { return duration_field(in, {.days = days, .seconds = seconds}); }, [](DurationField &one) { return std::to_string(one.value()); },
                                     [text](DurationField &one, std::vector<std::string> parts) {
                                         for (size_t i = 1; i < parts.size(); i++) {
                                             parts[i] = parts[i].size() < 2 ? "0" + parts[i] : parts[i];
                                         }
                                         one.hold_value(filled(text, parts));
                                         return std::to_string(one.value());
                                     }, std::vector<std::string>(parts.size(), "0"));
        }
    } else if (name == "time_field") {
        begin();
        for (const bool seconds : {false, true}) {
            std::vector<FieldPart> parts = {named("part_hours", {"", 0, 23, "", {}, 2}), named("part_minutes", {"", 0, 59, "", {}, 2})};
            if (seconds) {
                parts.push_back(named("part_seconds", {"", 0, 59, "", {}, 2}));
            }
            const std::string text = part_places(parts.size(), ":");
            add_parts<TimeField>(all, seconds ? "{\"value\": \"00:00:00\"}" : "{\"value\": \"00:00\"}", parts, text, false, "By whether the value has seconds. With `twelve` a person sees the hours as 12, 1 to 11, twice, and AM or PM after all others, which is a part of its own on the dial, called `part_half`: turning it by one is 12 hours. The value is written with hours from 00 to 23 all the same.", 0,
                                 [seconds](lv_obj_t *in) { return time_field(in, {.value = seconds ? "00:00:00" : "00:00"}); }, [](TimeField &one) { return one.value(); },
                                 [text](TimeField &one, std::vector<std::string> parts) {
                                     for (std::string &part : parts) {
                                         part = part.size() < 2 ? "0" + part : part;
                                     }
                                     one.hold_value(filled(text, parts));
                                     return one.value();
                                 }, std::vector<std::string>(parts.size(), "0"));
        }
    } else if (name == "hex_field") {
        begin();
        for (const bool by_digit : {true, false}) {
            const std::string text = part_places(4, "");
            add_parts<HexField>(all, by_digit ? "{\"by_digit\": true, \"bytes\": 4}" : "{\"by_digit\": false, \"bytes\": 4}", several(4, "part_byte", {"", 0, 255, "", {}, 2}), text, true,
                                std::string("As many as `bytes`, with `separator` after every `group` of them.") + (by_digit ? " A press goes through the two digits of a byte, each 0 to f." : ""), by_digit ? 2 : 0,
                                [by_digit](lv_obj_t *in) { return hex_field(in, {.value = "01020304", .by_digit = by_digit}); }, [](HexField &one) { return one.value(); },
                                [text](HexField &one, std::vector<std::string> parts) {
                                    for (std::string &part : parts) {
                                        part = net::hex_text(static_cast<unsigned>(std::stoi(part)), 2);
                                    }
                                    return one.set_value(filled(text, parts)) ? one.value() : std::string();
                                }, {"1", "2", "3", "4"});
        }
    } else if (name == "code_field") {
        begin();
        for (const bool letters : {false, true}) {
            std::string wheel = digits;
            for (char letter = 'A'; letters && letter <= 'Z'; letter++) {
                wheel += letter;
            }
            all.open('{');
            all.add_raw("when", letters ? "{\"letters\": true}" : "{\"letters\": false}");
            all.key("each");
            all.open('[');
            for (const FieldPart &one : several(6, "part_box", {})) {
                all.open('{');
                add_label(all, one), all.add("characters", wheel), all.add("can_be_empty", true), all.add("digits", 1);
                all.close('}');
            }
            all.close(']');
            all.add("around", true), all.add("text", part_places(6, "")), all.add("note", "As many as `digits`. Nothing comes after the last character and before the first. The value is empty until all boxes are full; entered() has what is in them, and `value` takes that.");
            all.close('}');
            for (int part = 0; part < 6; part++) {
                const auto seen = around_part<CodeField>([letters](lv_obj_t *in) { return code_field(in, {.letters = letters}); }, [](CodeField &one) { return one.stage()->registry().list()[0].label; }, part, 0, wheel.size() + 1);
                if (seen.size() != wheel.size() + 1) {
                    fprintf(stderr, "a box of a code has %zu\n", seen.size());
                    exit(1);
                }
            }
        }
    } else if (name == "text_field" || name == "secret_field" || name == "unseen_field" || name == "search_field" || name == "host_field") {
        begin();
        const auto add = [&](const std::string &when, const std::string &wheel) {
            all.open('{');
            if (!when.empty()) {
                all.add_raw("when", when);
            }
            all.key("each");
            all.open('[');
            all.open('{');
            all.add("label", "letter"), all.add("word", "part_letter"), all.add("characters", wheel), all.add("can_be_empty", true), all.add("digits", 1);
            all.close('}');
            all.close(']');
            all.add("around", true), all.add("text", "{1}..."), all.add("repeats", true);
            all.add("note", "One part for each letter, and one for the free place after the last. Only the last letter and the free place can be empty: cases/letters.json has what turning gives.");
            all.close('}');
            Scene scene(*fonts);        // One letter, turned all the way around through nothing
            const Ref<Component> one = name == "host_field" ? as(host_field(scene.root, {.value = "a"})) : as(text_field(scene.root, {.value = wheel.substr(0, 1), .kind = when.find("number") != std::string::npos ? KeyLayout::Number : KeyLayout::Text}));
            button(scene.root, {.label = "Next"});
            scene.stage->focus(one.get(), 0, true);
            const std::string before = scene.registry().list()[0].label;
            scene.stage->turn(static_cast<int>(wheel.size()) + 1);
            if (scene.registry().list()[0].label != before) {
                fprintf(stderr, "the wheel of %s isn't as long as it says\n", name.c_str());
                exit(1);
            }
        };
        if (name == "host_field") {
            add("", "abcdefghijklmnopqrstuvwxyz0123456789-.:");
        } else if (name == "search_field") {
            add("", wheel_of(KeyLayout::Text));
        } else {
            for (const KeyLayout kind : {KeyLayout::Text, KeyLayout::Email, KeyLayout::Url, KeyLayout::Number, KeyLayout::Hex, KeyLayout::Digits}) {
                if (kind == KeyLayout::Text || kind == KeyLayout::Number) {
                    add("{\"kind\": \"" + name_of(kind) + "\"}", wheel_of(kind));
                } else {
                    all.open('{');
                    all.add_raw("when", "{\"kind\": \"" + name_of(kind) + "\"}");
                    all.key("each");
                    all.open('[');
                    all.open('{');
                    all.add("label", "letter"), all.add("word", "part_letter"), all.add("characters", wheel_of(kind)), all.add("can_be_empty", true), all.add("digits", 1);
                    all.close('}');
                    all.close(']');
                    all.add("around", true), all.add("text", "{1}..."), all.add("repeats", true);
                    all.close('}');
                }
            }
        }
    } else {
        return;
    }
    all.close(']');
}

static void print_facts()
{
    Json all;
    all.out = "{\"given\":{";
    for (const auto &[with, means] : GIVEN) {
        all.add(with, means);
    }
    all.out += "}";
    // Defaults that a function gives: components.py compares them
    all.key("zones");
    all.open('{');
    for (const auto &[name, zones] : std::vector<std::pair<const char *, std::vector<Zone>>>{{"humidity_zones", humidity_zones()}, {"pressure_trends", pressure_trends()}, {"beaufort", beaufort()}, {"battery_zones", battery_zones()}}) {
        all.key(name);
        all.open('[');
        for (const Zone &one : zones) {
            all.open('{');
            write_zone(all, one);
            all.close('}');
        }
        all.close(']');
    }
    all.close('}');
    all.add("v", CATALOGUE_VERSION);
    all.key("shown");
    all.open('[');
    for (const Shown &one : shown()) {
        all.open('{');
        all.add("name", one.name), all.add("is", one.is);
        all.add("looks", one.looks);
        if (one.note) {
            all.add("note", one.note);
        }
        if (one.items) {
            all.add("items", one.items), all.add("of_item", one.of_item), all.add("window", one.window), all.add("most", one.most);
        } else if (one.most) {
            all.add("most", one.most), all.add("always_one", one.always_one);
        }
        all.close('}');
    }
    all.close(']');
    all.key("wholes");
    all.open('[');
    const std::vector<Made> made = whole_samples();
    for (const ShownTogether &one : wholes()) {
        all.open('{');
        all.add("name", one.name), all.add("looks", one.looks);
        if (one.note) {
            all.add("note", one.note);
        }
        all.key("parts");
        all.open('[');
        for (const ShownPart &part : one.parts) {
            all.open('{');
            all.add("name", part.name), all.add("kind", part.kind), all.add("optional", part.optional);
            if (part.of) {
                all.add("of", part.of);
            }
            all.add("writes", part.writes), all.add("names", part.names);
            if (part.takes_unit) {
                all.add("takes_unit", part.takes_unit);
            }
            if (part.says) {
                all.add("says", part.says);
            }
            if (!part.way.ends.empty()) {
                all.key("ends");
                all.open('[');
                for (const auto &[low, high] : part.way.ends) {
                    all.open('[');
                    all.comma(), all.value(low), all.comma(), all.value(high);
                    all.close(']');
                }
                all.close(']');
                part.way.takes_step ? all.add("takes_step", true) : all.add("step", part.way.step);
                if (part.way.times != 1) {
                    all.add("times", part.way.times);
                }
                if (part.way.unit) {
                    all.add("unit", part.way.unit);
                }
            }
            if (part.same_as) {
                all.add("same_as", part.same_as);
            }
            if (part.since) {
                all.add("since", part.since);
            }
            all.close('}');
        }
        all.close(']');
        for (const Made &each : made) {             // What it offers with all of them, and with only those that have to be there
            if (!strcmp(each.name, one.name)) {
                add_offered(all, "all", each.all), add_offered(all, "least", each.least);
            }
        }
        all.close('}');
    }
    all.close(']');
    all.key("typed");
    all.open('[');
    for (const ShownTyped &one : typed()) {
        all.open('{');
        all.add("name", one.name), all.add("looks", one.looks), all.add("empty", one.empty), all.add("shows", one.shows);
        for (const auto &[key, text] : {std::pair{"type", one.type}, {"needs", one.needs}, {"form", one.form}, {"least", one.least}, {"most", one.most}, {"gives", one.gives}, {"rows", one.rows}, {"note", one.note}, {"only_if", one.only_if}, {"ends", one.ends}, {"without_first", one.without_first}, {"without_last", one.without_last}}) {
            if (text) {
                all.add(key, text);
            }
        }
        if (one.most_letters) {
            all.add("most_letters", one.most_letters);
        }
        if (one.unknown) {
            all.add("unknown", one.unknown);
        }
        if (one.begins_with_one) {
            all.add("begins_with_one", true);
        }
        all.key("takes");
        all.open('{');
        for (const ShownTake &take : one.takes) {
            all.key(take.word);
            all.open('{');
            all.add("option", take.option ? take.option : take.word);
            if (take.turned_round) {
                all.add("not", true);
            }
            if (!take.only.empty()) {
                all.add("only", take.only);
            }
            if (take.before) {
                all.add("before", take.before);
            }
            if (!take.more.empty()) {
                all.add("more", take.more);
            }
            if (take.number) {
                all.add("number", true);
            }
            all.close('}');
        }
        all.close('}');
        all.close('}');
    }
    all.close(']');
    const std::vector<Sample> many = samples();
    for (const Sample &one : many) {
        if (!one.when.empty()) {
            continue;
        }
        all.key(one.name);
        all.open('{');
        add_dial(all, one);
        all.key("operations");
        all.open('[');
        for (const Sample &each : many) {
            if (!strcmp(each.name, one.name)) {
                add_operations(all, each);
            }
        }
        all.close(']');
        add_field_parts(all, one.name);
        all.close('}');
    }
    all.out += "}";
    print(all);
}

// --- Pages --------------------------------------------------------------------------------------------------------

#include "pages.hpp"

int main(int count, char **arguments)
{
    if (count < 3) {
        fprintf(stderr, "export_catalogue skins|icons|metrics|reasons|words|ids|facts <font>, or pages <font> <directory>\n");
        return 2;
    }
    sim::start(466, 466, arguments[2]);
    static const Fonts all(sim::font(TEXT_SIZES[0]), sim::font(TEXT_SIZES[1]), sim::font(TEXT_SIZES[2]), sim::font(TEXT_SIZES[3]));
    fonts = &all;
    const std::string what = arguments[1];
    const std::pair<const char *, void (*)()> verbs[] = {{"skins", print_skins}, {"icons", print_icons}, {"metrics", print_metrics}, {"reasons", print_reasons}, {"words", print_words}, {"ids", print_ids}, {"facts", print_facts}};
    for (const auto &[name, write] : verbs) {
        if (what == name) {
            write();
            return 0;
        }
    }
    return what == "pages" && count == 4 && write_pages(arguments[3]) ? 0 : 1;
}
