#pragma once

// Makes components and writes down what they were made with, so that the two can't differ. Only what isn't the default. What the
// format is: page_file in the catalogue's schema. Used by export_catalogue.cpp and stage_cases.cpp.
#include <algorithm>
#include <cstdlib>
#include <functional>
#include <map>
#include "../src/json_writer.hpp"
#include "../src/names.hpp"
#include "arxenal/arxenal.hpp"

using namespace arx;

// --- Names of values ----------------------------------------------------------------------------------------------

inline std::string hex(uint32_t color)
{
    char text[12];
    snprintf(text, sizeof(text), "#%06X", static_cast<unsigned>(color));
    return text;
}

inline std::string name_of(const Icon *icon)
{
    for (const NamedIcon &one : NAMED_ICONS) {
        if (one.icon == icon) {
            return one.name;
        }
    }
    fprintf(stderr, "an icon has no name in names.hpp\n");
    exit(1);
}
inline std::string name_of(Kind one) { static const char *const all[] = {"action", "toggle", "range", "list", "reading"}; return all[static_cast<size_t>(one)]; }
inline std::string kind_of(const Affordance &one) { return is_choice(one) ? "choice" : name_of(one.kind); }

inline std::string text_of(const Date &day)
{
    char text[40];
    snprintf(text, sizeof(text), "%04d-%02d-%02d", day.year, day.month, day.day);
    return text;
}

inline void write_zone(Json &to, const Zone &one)
{
    to.add("from", one.from), to.add("to", one.to);
    if (!one.word.empty()) {
        to.add("word", one.word);
    }
    if (one.tone != Tone::Neutral) {
        to.add("tone", name_of(one.tone));
    }
}

inline void write_scale(Json &to, const ValueScale &scale)
{
    if (scale.kind != ScaleKind::Points) {
        to.add("scale", scale.kind == ScaleKind::Log ? "log" : "even");
        return;
    }
    to.key("scale");
    to.open('[');
    for (const ScalePoint &one : scale.points) {
        to.open('{');
        to.add("at", one.at), to.add("value", one.value);
        to.close('}');
    }
    to.close(']');
}

// --- Recorder -----------------------------------------------------------------------------------------------------

#define F(name) field(#name, o.name, d.name)

class Recorder {
public:
    using Fill = std::function<void()>;
    explicit Recorder(Stage &stage) : _stage(stage), _in(stage.root()) {}
    // What it has so far is written elsewhere. Goes on with what is put into `in`, or on the stage itself
    std::string take(lv_obj_t *in = nullptr)
    {
        _in = in ? in : _stage.root();
        return std::exchange(_all.out, {});
    }
    const std::string &options() const { return _all.out; }
    Component *find(const std::string &id) const { return _made.count(id) ? _made.at(id).get() : nullptr; }
    template <class T> T &get(const std::string &id) const
    {
        Component *one = find(id);
        if (!one) {
            fprintf(stderr, "there is no component %s\n", id.c_str());
            exit(1);
        }
        return static_cast<T &>(*one);
    }
    const std::map<std::string, Ref<Component>> &made() const { return _made; }

    // Without a page, components are on the stage itself
    Ref<Page> page(PageOptions o, const Fill &fill = {})
    {
        const PageOptions d;
        begin("page");
        F(title), F(gap), F(centered), F(height);
        const Ref<Page> one = arx::page(_in, o);
        return into(one, one->content(), fill);
    }

    // --- Buttons and switches
    Ref<Button> add(ButtonOptions o)
    {
        const ButtonOptions d;
        begin("button");
        F(label), F(id), F(icon), F(variant), F(tone), F(size), wide(o, d), F(primary), F(on_press), F(loading), common(o);
        return end(button(_in, std::move(o)));
    }
    Ref<Button> icon_button(const Icon &icon, const char *label, std::function<void()> on_press, Variant variant = Variant::Soft, Size size = Size::Medium)
    {
        begin("icon_button");
        _all.add("icon", name_of(&icon)), _all.add("label", label), _all.add("on_press", true), field("variant", variant, Variant::Soft), field("size", size, Size::Medium);
        return end(arx::icon_button(_in, icon, label, std::move(on_press), variant, size));
    }
    Ref<Segmented> add(SegmentedOptions o)
    {
        const SegmentedOptions d;
        begin("segmented");
        F(label), F(id), F(choices), F(chosen), F(size), wide(o, d), F(on_change), F(reset_to), value(o);
        return end(segmented(_in, std::move(o)));
    }
    Ref<Switch> add(SwitchOptions o)
    {
        const SwitchOptions d;
        begin("toggle");
        F(label), F(id), F(on), F(shows_label), wide(o, d), F(on_change), F(reset_to), F(passing), value(o);
        return end(toggle(_in, std::move(o)));
    }
    Ref<Checkbox> add(CheckboxOptions o)
    {
        const CheckboxOptions d;
        begin("checkbox");
        F(label), F(id), F(on), wide(o, d), F(on_change), F(reset_to), F(passing), value(o);
        return end(checkbox(_in, std::move(o)));
    }
    Ref<Radio> add(RadioOptions o)
    {
        const RadioOptions d;
        begin("radio");
        F(label), F(id), F(choices), F(chosen), wide(o, d), F(on_change), F(reset_to), value(o);
        return end(radio(_in, std::move(o)));
    }
    Ref<Chip> add(ChipOptions o)
    {
        const ChipOptions d;
        begin("chip");
        F(label), F(id), F(icon), F(on), wide(o, d), F(on_change), F(reset_to), F(passing), value(o);
        return end(chip(_in, std::move(o)));
    }

    // --- Values
    Ref<Slider> add(SliderOptions o)
    {
        const SliderOptions d;
        begin("slider");
        F(label), F(id), F(value), F(min), F(max), F(step), F(unit), F(icon), F(fill), F(fill_from), wide(o, d), F(on_change), ways(o), value(o);
        return end(slider(_in, std::move(o)));
    }
    Ref<RangeSlider> add(RangeSliderOptions o)
    {
        const RangeSliderOptions d;
        begin("range_slider");
        F(label), F(id), F(low), F(high), F(min), F(max), F(step), F(unit), wide(o, d), F(on_change), says(_all, "low_says", o.low_says), says(_all, "high_says", o.high_says), parts(o), value(o);
        return end(range_slider(_in, std::move(o)));
    }
    Ref<Dial> add(DialOptions o)
    {
        const DialOptions d;
        begin("dial");
        F(label), F(id), F(value), F(min), F(max), F(step), F(unit), F(icon), F(size), F(tone), F(shows_label), F(endless), F(lets_through), F(fill), F(fill_from), F(sprung), F(pickup), F(takes_hold), F(on_change), ways(o), value(o);
        return end(dial(_in, std::move(o)));
    }
    Ref<Fader> add(FaderOptions o)
    {
        const FaderOptions d;
        begin("fader");
        F(label), F(id), F(value), F(min), F(max), F(step), F(unit), F(length), F(ruler), F(shows_value), F(shows_label), F(tone), F(fill), F(fill_from), wide(o, d), F(sprung), F(pickup), F(takes_hold), F(on_change), F(on_control), ways(o), value(o);
        return end(fader(_in, std::move(o)));
    }
    Ref<Cell> add(CellOptions o)
    {
        const CellOptions d;
        begin("cell");
        F(label), F(id), F(on), F(amount), F(two_sided), F(step), F(tone), color(o.color), F(held), F(size), wide(o, d), F(height), F(momentary), amounts(o), F(on_change), F(on_amount), F(on_hold), F(on_press), says(_all, "amount_says", o.amount_says), parts(o), value(o);
        return end(cell(_in, std::move(o)));
    }
    Ref<CellGrid> add(CellGridOptions o)
    {
        const CellGridOptions d;
        begin("cell_grid");
        F(label), F(id), F(rows), F(columns);
        if (!o.cells.empty()) {
            array("cells", o.cells, [&](const GridCell &o) {
                const GridCell d;
                F(row), F(column), F(on), F(amount), color(o.color), F(held);
            });
        }
        F(two_sided), F(step), F(tone), F(size), wide(o, d), amounts(o), F(on_change), F(on_amount), F(on_hold), value(o);
        return end(cell_grid(_in, std::move(o)));
    }
    Ref<Number> add(NumberOptions o)
    {
        const NumberOptions d;
        begin("number");
        F(label), F(id), F(value), F(min), F(max), F(step), F(unit), wide(o, d), F(on_change), ways(o), value(o);
        return end(number(_in, std::move(o)));
    }
    Ref<Rating> add(RatingOptions o)
    {
        const RatingOptions d;
        begin("rating");
        F(label), F(id), F(value), F(max), F(icon), F(on_change), value(o);
        return end(rating(_in, std::move(o)));
    }
    Ref<Progress> add(ProgressOptions o)
    {
        const ProgressOptions d;
        begin("progress");
        F(label), F(value), F(tone), wide(o, d);
        return end(progress(_in, std::move(o)));
    }
    Ref<ProgressRing> add(ProgressRingOptions o)
    {
        const ProgressRingOptions d;
        begin("progress_ring");
        F(value), F(text), F(tone), F(size);
        return end(progress_ring(_in, std::move(o)));
    }
    Ref<Gauge> add(GaugeOptions o)
    {
        const GaugeOptions d;
        begin("gauge");
        F(label), F(value), F(min), F(max), F(step), F(unit);
        bands(o.bands);
        F(size);
        return end(gauge(_in, std::move(o)));
    }
    Ref<Spinner> spinner(Size size = Size::Medium)
    {
        begin("spinner");
        field("size", size, Size::Medium);
        return end(arx::spinner(_in, size));
    }
    Ref<Skeleton> skeleton(SkeletonShape shape, int width = FILL, int height = 0)
    {
        begin("skeleton");
        _all.add("shape", name_of(shape)), width_field(width, FILL), field("height", height, 0);
        return end(arx::skeleton(_in, shape, width, height));
    }
    Ref<Stat> add(StatOptions o)
    {
        const StatOptions d;
        begin("stat");
        F(label), F(value), F(unit), F(change), F(change_tone), F(trend), F(icon), wide(o, d);
        return end(stat(_in, std::move(o)));
    }
    Ref<Sparkline> add(SparklineOptions o)
    {
        const SparklineOptions d;
        begin("sparkline");
        F(label), F(values), F(marked), F(step), F(least_step), F(unit), F(bars), F(tone), wide(o, d), F(height);
        return end(sparkline(_in, std::move(o)));
    }

    Ref<Reading> add(ReadingOptions o)
    {
        const ReadingOptions d;
        begin("reading");
        F(label), F(id), F(value), F(text), F(step), F(unit), F(past), F(least_step), F(tone), wide(o, d);
        return end(reading(_in, std::move(o)));
    }

    // --- Showing things
    Ref<Marquee> add(MarqueeOptions o)
    {
        const MarqueeOptions d;
        begin("marquee");
        F(text), F(muted), F(title), F(align), F(speed), F(moves), clock(o.clock), wide(o, d);
        return end(marquee(_in, std::move(o)));
    }
    Ref<Badge> add(BadgeOptions o)
    {
        const BadgeOptions d;
        begin("badge");
        F(text), F(tone), F(variant);
        return end(badge(_in, std::move(o)));
    }
    Ref<Avatar> add(AvatarOptions o)
    {
        const AvatarOptions d;
        begin("avatar");
        F(name), F(icon), F(size), F(tone), F(dot);
        return end(avatar(_in, std::move(o)));
    }
    Ref<Card> add(CardOptions o, const Fill &fill = {})
    {
        const CardOptions d;
        begin("card");
        F(title), F(text), F(icon), F(id), F(gap), F(flush), F(on_press), common(o);
        const Ref<Card> one = card(_in, std::move(o));
        return into(one, fill ? one->content() : nullptr, fill);
    }
    Ref<Row> add(RowOptions o)
    {
        const RowOptions d;
        begin("row");
        F(label), F(detail), F(value), F(id), F(icon), F(avatar), F(tone), F(trailing), F(on), F(on_press), F(on_change), value(o);
        return end(row(_in, std::move(o)));
    }
    Ref<Section> section(const char *label, const char *value = "")
    {
        begin("section");
        _all.add("label", label), field("value", std::string(value), std::string());
        return end(arx::section(_in, label, value));
    }
    Ref<Divider> divider(const char *label = "")
    {
        begin("divider");
        field("label", std::string(label), std::string());
        return end(arx::divider(_in, label));
    }
    Ref<Text> add(TextOptions o)
    {
        const TextOptions d;
        begin("text");
        F(text), F(muted), F(title), F(align), F(max_lines), wide(o, d);
        return end(text(_in, std::move(o)));
    }
    Ref<Alert> add(AlertOptions o)
    {
        const AlertOptions d;
        begin("alert");
        F(title), F(text), F(id), F(tone), F(icon), F(can_close), F(on_close), common(o);
        return end(alert(_in, std::move(o)));
    }
    Ref<Empty> add(EmptyOptions o)
    {
        const EmptyOptions d;
        begin("empty");
        F(icon), F(title), F(text), F(action), F(on_action);
        return end(empty(_in, std::move(o)));
    }
    Ref<Timeline> timeline(std::vector<Moment> moments)
    {
        begin("timeline");
        array("moments", moments, [&](const Moment &o) {
            const Moment d;
            F(title), F(detail), F(time), F(tone), F(done);
        });
        return end(arx::timeline(_in, std::move(moments)));
    }
    Ref<Steps> steps(std::vector<std::string> steps, int now)
    {
        begin("steps");
        _all.add("steps", steps), field("now", now, 0);
        return end(arx::steps(_in, std::move(steps), now));
    }
    Ref<Breadcrumb> breadcrumb(const char *label, std::vector<Choice> path, std::function<void(int)> on_change)
    {
        begin("breadcrumb");
        _all.add("label", label), field("path", path, {}), field("on_change", on_change, {});
        return end(arx::breadcrumb(_in, label, std::move(path), std::move(on_change)));
    }
    Ref<Table> add(TableOptions o)
    {
        const TableOptions d;
        std::vector<std::string> align;
        for (const Align one : o.align) {
            align.push_back(name_of(one));
        }
        begin("table");
        F(head), _all.add("rows", o.rows), field("align", align, {}), wide(o, d);
        return end(table(_in, std::move(o)));
    }

    // --- Choosing and moving
    Ref<Tabs> add(TabsOptions o)
    {
        const TabsOptions d;
        begin("tabs");
        F(label), F(id), F(choices), F(chosen), wide(o, d), F(on_change), common(o);
        return end(tabs(_in, std::move(o)));
    }
    Ref<Dots> dots(int count, int now)
    {
        begin("dots");
        _all.add("count", count), field("now", now, 0);
        return end(arx::dots(_in, count, now));
    }
    Ref<Carousel> add(CarouselOptions o, const std::vector<std::pair<const char *, Fill>> &pages)
    {
        const CarouselOptions d;
        begin("carousel");
        F(label), F(id), wide(o, d), F(height), F(on_change), F(chosen), common(o);
        const Ref<Carousel> one = carousel(_in, std::move(o));
        array("pages", pages, [&](const auto &page) { _all.add("label", page.first), children(one->add_page(page.first), page.second); });
        return end(one);
    }
    // What it asks for comes as `items`
    Ref<List> add(ListOptions o, std::vector<ListItem> items)
    {
        const ListOptions d;
        begin("list");
        F(title), F(id), list_items(items), F(focused), F(on_pick), F(on_focus), common(o);
        o.count = static_cast<int>(items.size());
        o.item = [items = std::move(items)](int i) { return items[static_cast<size_t>(i)]; };
        return end(list(_in, std::move(o)));
    }
    Ref<Wheel> add(WheelOptions o)
    {
        const WheelOptions d;
        begin("wheel");
        F(label), F(id), F(items), F(ids), F(chosen), F(rows), F(loops), wide(o, d), F(on_change), F(reset_to), value(o);
        return end(wheel(_in, std::move(o)));
    }
    Ref<Select> add(SelectOptions o)
    {
        const SelectOptions d;
        begin("select");
        F(label), F(id), F(choices), F(chosen), F(hint), wide(o, d), F(on_change), value(o);
        return end(select(_in, std::move(o)));
    }
    Ref<Menu> add(MenuOptions o)
    {
        const MenuOptions d;
        begin("menu");
        F(label), F(id), F(icon);
        array("items", o.items, [&](const MenuItem &o) {
            const MenuItem d;
            F(label), F(icon), F(tone), F(on_press), F(id);
        });
        F(radial), F(variant), F(shows_label), common(o);
        return end(menu(_in, std::move(o)));
    }
    Ref<Radial> add(RadialOptions o)
    {
        const RadialOptions d;
        begin("radial");
        F(label), F(id), list_items(o.items), F(size), F(lets_through), F(on_pick), common(o);
        return end(radial(_in, std::move(o)));
    }
    Ref<Accordion> add(AccordionOptions o, const Fill &fill = {})
    {
        const AccordionOptions d;
        begin("accordion");
        F(label), F(id), F(icon), F(text), F(open), F(alone), F(on_change), common(o);
        const Ref<Accordion> one = accordion(_in, std::move(o));
        return into(one, fill ? one->content() : nullptr, fill);
    }

    // --- Over other things
    Ref<Dialog> add(DialogOptions o)
    {
        const DialogOptions d;
        begin("dialog");
        F(title), F(text), F(id), F(icon), F(tone);
        array("buttons", o.buttons, [&](const DialogButton &o) {
            const DialogButton d;
            F(label), F(tone), F(on_press), F(id);
        });
        F(can_leave), F(on_closed);
        return end(dialog(_stage, std::move(o)));
    }
    Ref<Sheet> add(SheetOptions o, const Fill &fill = {})
    {
        const SheetOptions d;
        begin("sheet");
        F(title), F(id), F(height), F(centered), F(on_closed);
        const Ref<Sheet> one = sheet(_stage, std::move(o));
        return into(one, one->content(), fill);
    }
    Ref<Popover> popover(Component &about, const Fill &fill, int width = 0)
    {
        begin("popover");
        _all.add("about", about.id()), field("width", width, 0);
        const Ref<Popover> one = arx::popover(about, width);
        return into(one, one->content(), fill);
    }
    Ref<Chooser> add(ChooserOptions o, std::vector<ListItem> items)
    {
        const ChooserOptions d;
        begin("chooser");
        F(id), F(owner);
        _all.key("list");
        _all.open('{');
        field("title", o.list.title, {}), field("id", o.list.id, {}), list_items(items), field("focused", o.list.focused, 0), field("on_pick", o.list.on_pick, {});
        _all.close('}');
        F(radial), F(on_closed);
        o.list.count = static_cast<int>(items.size());
        o.list.item = [items = std::move(items)](int i) { return items[static_cast<size_t>(i)]; };
        return end(chooser(_stage, std::move(o)));
    }
    Ref<Toast> add(ToastOptions o)
    {
        const ToastOptions d;
        begin("toast");
        F(text), F(id), F(icon), F(tone), F(action), F(on_action), field("ms", static_cast<int>(o.ms), static_cast<int>(d.ms));
        return end(toast(_stage, std::move(o)));
    }
    Ref<Hint> hint(Component &about, const char *text)
    {
        begin("hint");
        _all.add("about", about.id()), _all.add("text", text);
        return end(arx::hint(about, text));
    }

    // --- Codes, times, colours, days
    Ref<Keypad> add(KeypadOptions o)
    {
        const KeypadOptions d;
        begin("keypad");
        F(label), F(id), F(digits), F(secret), F(on_done), common(o);
        return end(keypad(_in, std::move(o)));
    }
    Ref<TimePicker> add(TimeOptions o)
    {
        const TimeOptions d;
        begin("time_picker");
        F(label), F(id), F(hour), F(minute), F(step), F(twelve), F(second), F(on_change), F(on_time), parts(o), value(o);
        return end(time_picker(_in, std::move(o)));
    }
    Ref<ColorPicker> add(ColorOptions o)
    {
        const ColorOptions d;
        begin("color_picker");
        F(label), F(id), F(hue), F(light), F(size), F(on_change), F(saturation), F(alpha), F(layout), F(empty_middle), F(on_rgba), parts(o), value(o);
        return end(color_picker(_in, std::move(o)));
    }
    // The days with a mark come as data
    Ref<Calendar> add(CalendarOptions o, const std::vector<Date> &marked = {})
    {
        const CalendarOptions d;
        std::vector<std::string> days;
        for (const Date &day : marked) {
            days.push_back(text_of(day));
        }
        begin("calendar");
        F(label), F(id), F(date), F(allow_empty), F(first), F(last), F(today), F(first_weekday), F(months), F(weekdays), field("marked", days, {}), F(on_change), F(on_done), value(o);
        if (!marked.empty()) {
            o.marked = [marked](const Date &day) { return std::find(marked.begin(), marked.end(), day) != marked.end(); };
        }
        return end(calendar(_in, std::move(o)));
    }

    // --- Music
    Ref<Transport> add(TransportOptions o)
    {
        begin("transport");
        transport_fields(o);
        return end(transport(_in, std::move(o)));
    }
    Ref<NowPlaying> add(NowPlayingOptions o)
    {
        const NowPlayingOptions d;
        begin("now_playing");
        F(title), F(artist), F(seconds), F(at), F(on_seek);
        _all.key("transport");
        _all.open('{');
        transport_fields(o.transport);
        _all.close('}');
        common(o);
        return end(now_playing(_in, std::move(o)));
    }

    // --- Addresses and networks
    Ref<Ipv4Field> add(Ipv4Options o)
    {
        const Ipv4Options d;
        begin("ipv4_field");
        F(label), F(id), F(value), F(allow_empty), F(kind), F(prefix), wide(o, d), F(on_change), F(on_done), form(o);
        return end(ipv4_field(_in, std::move(o)));
    }
    Ref<Ipv6Field> add(Ipv6Options o)
    {
        const Ipv6Options d;
        begin("ipv6_field");
        F(label), F(id), F(value), F(allow_empty), F(by_digit), wide(o, d), F(on_change), F(on_done), form(o);
        return end(ipv6_field(_in, std::move(o)));
    }
    Ref<PrefixField> add(PrefixOptions o)
    {
        const PrefixOptions d;
        begin("prefix_field");
        F(label), F(id), F(family), F(value), F(allow_empty), wide(o, d), F(on_change), F(on_done), form(o);
        return end(prefix_field(_in, std::move(o)));
    }
    Ref<MaskField> add(MaskOptions o)
    {
        const MaskOptions d;
        begin("mask_field");
        F(label), F(id), F(value), F(allow_empty), wide(o, d), F(on_change), F(on_done), form(o);
        return end(mask_field(_in, std::move(o)));
    }
    Ref<CidrField> add(CidrOptions o)
    {
        const CidrOptions d;
        begin("cidr_field");
        F(label), F(id), F(value), F(allow_empty), F(by_digit), wide(o, d), F(on_change), F(on_done), form(o);
        return end(cidr_field(_in, std::move(o)));
    }
    Ref<PortField> add(PortOptions o)
    {
        const PortOptions d;
        begin("port_field");
        F(label), F(id), F(value), F(allow_empty), F(allow_zero), F(names), wide(o, d), F(on_change), F(on_done), form(o);
        return end(port_field(_in, std::move(o)));
    }
    Ref<MacField> add(MacOptions o)
    {
        const MacOptions d;
        begin("mac_field");
        F(label), F(id), F(value), F(allow_empty), F(separator), wide(o, d), F(on_change), F(on_done), form(o);
        return end(mac_field(_in, std::move(o)));
    }
    Ref<HostField> add(HostOptions o)
    {
        const HostOptions d;
        begin("host_field");
        F(label), F(id), F(value), F(allow_empty), wide(o, d), F(on_change), F(on_done), form(o);
        return end(host_field(_in, std::move(o)));
    }
    Ref<Signal> add(SignalOptions o)
    {
        const SignalOptions d;
        begin("signal");
        F(dbm), F(share), F(size), F(label), F(known), F(shows_dbm), F(none_at), F(best_at);
        return end(signal(_in, o));
    }
    Ref<NetworkRow> add(NetworkRowOptions o)
    {
        const NetworkRowOptions d;
        begin("network_row");
        F(name), F(id), F(dbm), F(share), F(secured), F(in_use), F(on_press), common(o);
        return end(network_row(_in, std::move(o)));
    }

    // --- Colour
    Ref<ColorField> add(ColorFieldOptions o)
    {
        const ColorFieldOptions d;
        begin("color_field");
        F(label), F(id), F(value), F(allow_empty), F(alpha), wide(o, d), F(on_change), F(on_done), form(o);
        return end(color_field(_in, std::move(o)));
    }
    Ref<AlphaSlider> add(AlphaSliderOptions o)
    {
        const AlphaSliderOptions d;
        begin("alpha_slider");
        F(label), F(id), field("color", hex(o.color), hex(d.color)), F(value), wide(o, d), F(on_change), value(o);
        return end(alpha_slider(_in, std::move(o)));
    }
    Ref<Channels> add(ChannelsOptions o)
    {
        const ChannelsOptions d;
        begin("channels");
        F(label), F(id), F(value), F(space), F(alpha), F(step), wide(o, d), F(on_change), parts(o), value(o);
        return end(channels(_in, std::move(o)));
    }
    Ref<Swatches> add(SwatchesOptions o)
    {
        const SwatchesOptions d;
        begin("swatches");
        F(label), F(id);
        array("colors", o.colors, [&](const Swatch &o) {
            const Swatch d;
            F(color), F(name);
        });
        F(value), F(remember), wide(o, d), F(on_change), value(o);
        return end(swatches(_in, std::move(o)));
    }
    Ref<ColorWell> add(ColorWellOptions o)
    {
        const ColorWellOptions d;
        begin("color_well");
        F(label), F(id), F(value), F(allow_empty), F(alpha), F(layout), wide(o, d), F(on_change), F(on_done), value(o);
        return end(color_well(_in, std::move(o)));
    }

    // --- Text and codes
    Ref<Keyboard> add(KeyboardOptions o)
    {
        const KeyboardOptions d;
        begin("keyboard");
        F(label), F(id), F(layout), F(page), F(secret), wide(o, d), F(on_key), F(on_done), common(o);
        return end(keyboard(_in, std::move(o)));
    }
    Ref<TextField> add(TextFieldOptions o)
    {
        const TextFieldOptions d;
        begin("text_field");
        F(label), F(id), F(value), F(allow_empty), F(placeholder), F(max_length), F(kind), wide(o, d), F(on_change), F(on_done), form(o);
        return end(text_field(_in, std::move(o)));
    }
    Ref<SecretField> add(SecretFieldOptions o)
    {
        const SecretFieldOptions d;
        begin("secret_field");
        F(label), F(id), F(value), F(allow_empty), F(placeholder), F(max_length), F(kind), wide(o, d), F(on_change), F(on_done), form(o);
        return end(secret_field(_in, std::move(o)));
    }
    Ref<UnseenField> add(UnseenFieldOptions o)
    {
        const UnseenFieldOptions d;
        begin("unseen_field");
        F(label), F(id), F(entered), F(mark), F(value), F(allow_empty), F(placeholder), F(max_length), F(kind), wide(o, d), F(on_change), F(on_done), form(o);
        return end(unseen_field(_in, std::move(o)));
    }
    Ref<SearchField> add(SearchFieldOptions o)
    {
        const SearchFieldOptions d;
        begin("search_field");
        F(label), F(id), F(value), F(allow_empty), F(placeholder), F(max_length), field("list", o.list ? o.list->id() : "", ""), wide(o, d), F(on_change), F(on_done), form(o);
        return end(search_field(_in, std::move(o)));
    }
    Ref<CodeField> add(CodeFieldOptions o)
    {
        const CodeFieldOptions d;
        begin("code_field");
        F(label), F(id), F(value), F(allow_empty), F(digits), F(letters), wide(o, d), F(on_change), F(on_done), form(o);
        return end(code_field(_in, std::move(o)));
    }
    Ref<HexField> add(HexFieldOptions o)
    {
        const HexFieldOptions d;
        begin("hex_field");
        F(label), F(id), F(bytes), F(value), F(allow_empty), F(separator), F(group), F(by_digit), wide(o, d), F(on_change), F(on_done), form(o);
        return end(hex_field(_in, std::move(o)));
    }

    // --- Charts
    Ref<LineChart> add(LineChartOptions o)
    {
        const LineChartOptions d;
        begin("line_chart");
        F(label), F(id), points(o.points), lines(o.series), F(point), F(min), F(max), F(step), F(least_step), F(unit), F(own_scales), F(filled), F(tone), wide(o, d), F(height), F(on_change), common(o);
        return end(line_chart(_in, std::move(o)));
    }
    Ref<BarChart> add(BarChartOptions o)
    {
        const BarChartOptions d;
        begin("bar_chart");
        F(label), F(id), points(o.points), F(point), F(min), F(max), F(step), F(unit), F(tone), wide(o, d), F(height), F(on_change), common(o);
        return end(bar_chart(_in, std::move(o)));
    }
    Ref<LevelMeter> add(LevelMeterOptions o)
    {
        const LevelMeterOptions d;
        begin("level_meter");
        F(label), F(value), F(peak), F(min), F(max), F(step), F(unit), bands(o.bands), F(tone), wide(o, d);
        return end(level_meter(_in, std::move(o)));
    }
    Ref<RangeBar> add(RangeBarOptions o)
    {
        const RangeBarOptions d;
        begin("range_bar");
        F(label), F(value), F(low), F(high), F(min), F(max), F(step), F(unit), F(tone), F(outside), wide(o, d);
        return end(range_bar(_in, std::move(o)));
    }

    // --- More to show
    Ref<QrCode> add(QrCodeOptions o)
    {
        const QrCodeOptions d;
        begin("qr_code");
        F(label), F(text), F(level), F(size);
        return end(qr_code(_in, std::move(o)));
    }
    Ref<LogView> add(LogViewOptions o)
    {
        const LogViewOptions d;
        begin("log_view");
        F(label), F(id), F(lines), F(rows), F(most), wide(o, d), common(o);
        return end(log_view(_in, std::move(o)));
    }
    Ref<KeyValues> add(KeyValuesOptions o)
    {
        const KeyValuesOptions d;
        begin("key_values");
        F(title);
        array("rows", o.rows, [&](const KeyValue &o) {
            const KeyValue d;
            F(label), F(value), F(id);
        });
        wide(o, d);
        return end(key_values(_in, std::move(o)));
    }
    Ref<CodeBlock> add(CodeBlockOptions o)
    {
        const CodeBlockOptions d;
        begin("code_block");
        F(label), F(id), F(text), F(rows), F(numbers), wide(o, d), common(o);
        return end(code_block(_in, std::move(o)));
    }
    Ref<BadgeRow> add(BadgeRowOptions o)
    {
        const BadgeRowOptions d;
        begin("badge_row");
        F(label);
        array("badges", o.badges, [&](const BadgeOptions &o) {
            const BadgeOptions d;
            F(text), F(tone), F(variant);
        });
        F(most), F(align), wide(o, d);
        return end(badge_row(_in, std::move(o)));
    }
    Ref<StepProgress> add(StepProgressOptions o)
    {
        const StepProgressOptions d;
        begin("step_progress");
        F(steps), F(step), F(value), F(tone), wide(o, d);
        return end(step_progress(_in, std::move(o)));
    }

    Ref<GradientField> add(GradientFieldOptions o)
    {
        const GradientFieldOptions d;
        begin("gradient_field");
        F(label), F(id), F(value), F(alpha), F(layout), wide(o, d), F(on_change), form(o);
        return end(gradient_field(_in, std::move(o)));
    }

    // --- More to choose with
    Ref<Tree> add(TreeOptions o)
    {
        const TreeOptions d;
        begin("tree");
        F(label), F(id);
        array("nodes", o.nodes, [&](const TreeNode &o) {
            const TreeNode d;
            F(id), F(label), F(parent), F(icon), F(detail);
        });
        F(open), F(chosen), wide(o, d), F(on_change), F(on_open), value(o);
        return end(tree(_in, std::move(o)));
    }
    Ref<TransferList> add(TransferListOptions o)
    {
        const TransferListOptions d;
        begin("transfer_list");
        F(label), F(id);
        array("items", o.items, [&](const TransferItem &o) {
            const TransferItem d;
            F(id), F(label);
        });
        F(chosen), F(available_label), F(chosen_label), F(most), wide(o, d), F(on_change), value(o);
        return end(transfer_list(_in, std::move(o)));
    }
    Ref<TagField> add(TagFieldOptions o)
    {
        const TagFieldOptions d;
        begin("tag_field");
        F(label), F(id), F(tags), F(most), F(max_length), wide(o, d), F(on_change), form(o);
        return end(tag_field(_in, std::move(o)));
    }
    Ref<ComboBox> add(ComboBoxOptions o)
    {
        const ComboBoxOptions d;
        begin("combo_box");
        F(label), F(id), F(choices), F(chosen), F(hint), wide(o, d), F(on_change), value(o);
        return end(combo_box(_in, std::move(o)));
    }
    Ref<Stepper> add(StepperOptions o)
    {
        const StepperOptions d;
        begin("stepper");
        F(label), F(id), F(value), F(min), F(max), F(step);
        array("units", o.units, [&](const Unit &o) {
            const Unit d;
            F(label), F(id), F(factor), F(offset), F(step);
        });
        F(unit), wide(o, d), F(on_change), F(must_reach), value(o);
        return end(stepper(_in, std::move(o)));
    }
    Ref<PinPad> add(PinPadOptions o)
    {
        const PinPadOptions d;
        begin("pin_pad");
        F(label), F(id), F(digits), F(tries), F(on_done), F(on_locked), common(o);
        return end(pin_pad(_in, std::move(o)));
    }

    // --- Dates and lengths of time
    Ref<DateField> add(DateFieldOptions o)
    {
        const DateFieldOptions d;
        begin("date_field");
        F(label), F(id), F(value), F(order), F(first), F(last), F(today), F(allow_empty), F(week), F(first_weekday), wide(o, d), F(on_change), F(on_done), form(o);
        return end(date_field(_in, std::move(o)));
    }
    Ref<DateRange> add(DateRangeOptions o)
    {
        const DateRangeOptions d;
        begin("date_range");
        F(label), F(id), F(value), F(order), F(first), F(last), F(today), F(allow_empty), wide(o, d), F(on_change), F(on_done), form(o);
        return end(date_range(_in, std::move(o)));
    }
    Ref<DurationField> add(DurationFieldOptions o)
    {
        const DurationFieldOptions d;
        begin("duration_field");
        F(label), F(id), F(value), F(allow_empty), F(days), F(seconds), F(step), F(min), F(max), wide(o, d), F(on_change), F(on_done), form(o);
        return end(duration_field(_in, std::move(o)));
    }
    Ref<TimeField> add(TimeFieldOptions o)
    {
        const TimeFieldOptions d;
        begin("time_field");
        F(label), F(id), F(value), F(allow_empty), F(step), F(first), F(last), F(twelve), wide(o, d), F(on_change), F(on_done), form(o);
        return end(time_field(_in, std::move(o)));
    }
    // What the clock says now comes as `at`
    Ref<Countdown> add(CountdownOptions o)
    {
        const CountdownOptions d;
        begin("countdown");
        F(label), F(length), F(elapsed), F(running), clock(o.clock), F(tone), F(size), F(on_done);
        return end(countdown(_in, std::move(o)));
    }
    Ref<Stopwatch> add(StopwatchOptions o)
    {
        const StopwatchOptions d;
        begin("stopwatch");
        F(label), F(elapsed), F(running), clock(o.clock), F(tenths), wide(o, d);
        return end(stopwatch(_in, std::move(o)));
    }

    Ref<ClockFace> add(ClockFaceOptions o)
    {
        const ClockFaceOptions d;
        begin("clock");
        F(label), F(time), F(digits), F(twelve), F(size), wide(o, d);
        return end(arx::clock(_in, std::move(o)));
    }
    Ref<Weekdays> add(WeekdaysOptions o)
    {
        const WeekdaysOptions d;
        begin("weekdays");
        F(label), F(id), F(days), F(first_weekday), wide(o, d), F(on_change), parts(o), value(o);
        return end(weekdays(_in, std::move(o)));
    }
    Ref<DatePicker> add(DatePickerOptions o)
    {
        const DatePickerOptions d;
        begin("date_picker");
        F(label), F(id), F(value), F(allow_empty), F(order), F(first), F(last), F(today), F(rows), wide(o, d), F(on_change), F(on_done), value(o);
        return end(date_picker(_in, std::move(o)));
    }

    // --- Shares, and what moves
    Ref<Donut> donut(SharesOptions o)
    {
        shares("donut", o);
        return end(arx::donut(_in, std::move(o)));
    }
    Ref<UsageBar> usage_bar(SharesOptions o)
    {
        shares("usage_bar", o);
        return end(arx::usage_bar(_in, std::move(o)));
    }
    Ref<StatusDot> add(StatusDotOptions o)
    {
        const StatusDotOptions d;
        begin("status_dot");
        F(text), F(tone), F(hollow);
        return end(status_dot(_in, std::move(o)));
    }
    Ref<Pad> add(PadOptions o)
    {
        const PadOptions d;
        begin("pad");
        F(label), F(id), F(x), F(y), F(min_x), F(max_x), F(min_y), F(max_y), F(step), F(unit), F(size), wide(o, d), F(on_change), parts(o), value(o);
        return end(pad(_in, std::move(o)));
    }
    Ref<ReorderList> add(ReorderListOptions o)
    {
        const ReorderListOptions d;
        begin("reorder_list");
        F(label), F(id), F(items), wide(o, d), F(on_change), value(o);
        return end(reorder_list(_in, std::move(o)));
    }
    Ref<Pager> add(PagerOptions o)
    {
        const PagerOptions d;
        begin("pager");
        F(label), F(id), F(page), F(count), wide(o, d), F(on_change), common(o);
        return end(pager(_in, std::move(o)));
    }
    Ref<BottomBar> add(BottomBarOptions o)
    {
        const BottomBarOptions d;
        begin("bottom_bar");
        F(label), F(id), F(choices), F(chosen), wide(o, d), F(on_change), common(o);
        return end(bottom_bar(_in, std::move(o)));
    }
    Ref<Drawer> add(DrawerOptions o)
    {
        const DrawerOptions d;
        begin("drawer");
        F(title), F(id), F(choices), F(chosen), F(side), F(on_change), F(on_closed);
        return end(drawer(_stage, std::move(o)));
    }

    // --- What sensors say. What isn't known isn't written
    Ref<Level> add(LevelOptions o)
    {
        const LevelOptions d;
        begin("level");
        F(label), F(id), F(x), F(y), F(two_axes), F(within), F(range), F(step), F(size), wide(o, d), F(age), F(on_zero), common(o);
        return end(level(_in, std::move(o)));
    }
    Ref<Attitude> add(AttitudeOptions o)
    {
        const AttitudeOptions d;
        begin("attitude");
        F(label), F(pitch), F(roll), F(step), F(size), wide(o, d), F(age);
        return end(attitude(_in, std::move(o)));
    }
    Ref<Compass> add(CompassOptions o)
    {
        const CompassOptions d;
        begin("compass");
        F(label), F(id), F(heading), F(target), F(points), F(fixed), F(size), wide(o, d), F(age), F(on_calibrate), common(o);
        return end(compass(_in, std::move(o)));
    }
    Ref<Axes> add(AxesOptions o)
    {
        const AxesOptions d;
        begin("axes");
        F(label), F(id), F(kind), F(x), F(y), F(z), F(unit), F(range), F(step), F(magnitude), wide(o, d), F(age), F(on_zero), common(o);
        return end(axes(_in, std::move(o)));
    }
    Ref<Thermometer> add(ThermometerOptions o)
    {
        const ThermometerOptions d;
        begin("thermometer");
        F(label), F(value), F(unit), F(min), F(max), F(step), F(zones), F(feels), F(tone), wide(o, d), F(age);
        return end(thermometer(_in, std::move(o)));
    }
    Ref<Hygrometer> add(HygrometerOptions o)
    {
        const HygrometerOptions d;
        begin("hygrometer");
        F(label), F(value), F(temperature), F(unit), F(zones), wide(o, d), F(age);
        return end(hygrometer(_in, std::move(o)));
    }
    Ref<Barometer> add(BarometerOptions o)
    {
        const BarometerOptions d;
        begin("barometer");
        F(label), F(value), F(unit), F(min), F(max), F(step);
        if (!o.samples.empty()) {
            array("samples", o.samples, [&](const measures::Sample &one) { _all.add("at", one.at), _all.add("value", one.value); });
        }
        F(trends), F(size), wide(o, d), F(age);
        return end(barometer(_in, std::move(o)));
    }
    Ref<Altimeter> add(AltimeterOptions o)
    {
        const AltimeterOptions d;
        begin("altimeter");
        F(label), F(id), F(pressure), F(reference), F(unit), F(reference_unit), F(step), wide(o, d), F(age), F(on_reference), common(o);
        return end(altimeter(_in, std::move(o)));
    }
    Ref<AirQuality> add(AirQualityOptions o)
    {
        const AirQualityOptions d;
        begin("air_quality");
        F(kind), F(label), F(id), F(value), F(zones), F(min), F(max), wide(o, d), F(age), F(on_calibrate), common(o);
        return end(air_quality(_in, std::move(o)));
    }
    Ref<LightLevel> add(LightLevelOptions o)
    {
        const LightLevelOptions d;
        begin("light_level");
        F(kind), F(label), F(value), F(zones), wide(o, d), F(age);
        return end(light_level(_in, std::move(o)));
    }
    Ref<Wind> add(WindOptions o)
    {
        const WindOptions d;
        begin("wind");
        F(label), F(speed), F(from), F(gust), F(unit), F(zones), F(points), F(size), wide(o, d), F(age);
        return end(wind(_in, std::move(o)));
    }
    Ref<Battery> add(BatteryOptions o)
    {
        const BatteryOptions d;
        begin("battery");
        F(label), F(level), F(charging), F(left), F(zones), wide(o, d), F(age);
        return end(battery(_in, std::move(o)));
    }
    Ref<PowerMeter> add(PowerMeterOptions o)
    {
        const PowerMeterOptions d;
        std::vector<std::string> shows;
        for (const PowerPart one : o.shows) {
            shows.push_back(name_of(one));
        }
        begin("power_meter");
        F(label), F(id), field("shows", shows, {}), F(voltage), F(current), F(power), F(energy), F(unit), F(block), wide(o, d), F(age), F(on_reset), common(o);
        return end(power_meter(_in, std::move(o)));
    }
    Ref<Position> add(PositionOptions o)
    {
        const PositionOptions d;
        begin("position");
        F(label), F(fix), F(satellites), F(latitude), F(longitude), F(form), F(altitude), F(altitude_unit), F(speed), F(speed_unit), F(course), wide(o, d), F(age);
        return end(position(_in, std::move(o)));
    }
    Ref<Distance> add(DistanceOptions o)
    {
        const DistanceOptions d;
        begin("distance");
        F(label), F(value), F(min), F(max), F(near_at), F(unit), F(step), wide(o, d), F(age);
        return end(distance(_in, std::move(o)));
    }
    Ref<Presence> add(PresenceOptions o)
    {
        const PresenceOptions d;
        begin("presence");
        F(label), F(there), F(since), wide(o, d), F(age);
        return end(presence(_in, std::move(o)));
    }
    Ref<Tank> add(TankOptions o)
    {
        const TankOptions d;
        begin("tank");
        F(label), F(level), F(capacity), F(unit), F(zones);
        if (!o.marks.empty()) {
            array("marks", o.marks, [&](const TankMark &one) { _all.add("at", one.at), field("label", one.label, std::string()); });
        }
        F(tone), F(height), wide(o, d), F(age);
        return end(tank(_in, std::move(o)));
    }
    Ref<Scale> add(ScaleOptions o)
    {
        const ScaleOptions d;
        begin("scale");
        F(label), F(id), F(weight), F(stable), F(tare), F(capacity), F(unit), F(step), wide(o, d), F(age), F(on_tare), common(o);
        return end(scale(_in, std::move(o)));
    }
    Ref<Pulse> add(PulseOptions o)
    {
        const PulseOptions d;
        begin("pulse");
        F(label), F(worn), F(rate), F(oxygen), F(with_oxygen), F(zones), wide(o, d), F(age);
        return end(pulse(_in, std::move(o)));
    }

    // --- Sound
    Ref<Envelope> add(EnvelopeOptions o)
    {
        const EnvelopeOptions d;
        begin("envelope");
        F(label), F(id), stages(o.stages), F(shortest), F(longest), F(steps), mark_list(o.marks), F(curves), F(tone), wide(o, d), F(height), F(on_change), parts(o), value(o);
        return end(envelope(_in, std::move(o)));
    }
    Ref<Waveform> add(WaveformOptions o)
    {
        const WaveformOptions d;
        begin("waveform");
        F(label), F(id), F(samples), F(shape), F(turns), F(length), F(step), F(unit), F(start), F(end), F(loop_from), F(loop_to), F(playhead), F(zoom), F(view), F(tone), wide(o, d), F(height), F(on_change), value(o);
        return end(waveform(_in, std::move(o)));
    }
    Ref<Scope> add(ScopeOptions o)
    {
        const ScopeOptions d;
        begin("scope");
        F(label), F(samples), F(min), F(max), F(trigger), F(step), F(unit), F(tone), wide(o, d), F(height);
        return end(scope(_in, std::move(o)));
    }
    Ref<Spectrum> add(SpectrumOptions o)
    {
        const SpectrumOptions d;
        begin("spectrum");
        F(label), F(levels), F(peaks), F(low), F(high), F(even), F(min), F(max), F(step), F(tone), wide(o, d), F(height);
        return end(spectrum(_in, std::move(o)));
    }
    Ref<Keys> add(KeysOptions o)
    {
        const KeysOptions d;
        begin("keys");
        F(label), F(id), F(from), F(to), F(octave), F(least_octave), F(most_octave), F(velocity), F(by_place), F(held), F(highlight), F(names), F(middle_c), F(flats), wide(o, d), F(height), F(on_note), F(on_octave), common(o);
        return end(keys(_in, std::move(o)));
    }
    Ref<StepSequencer> add(StepSequencerOptions o)
    {
        const StepSequencerOptions d;
        begin("step_sequencer");
        F(label), F(id);
        if (!o.rows.empty()) {
            F(rows);
        }
        F(steps), F(length), F(group);
        if (!o.on.empty()) {
            array("on", o.on, [&](const SequencerStep &o) {
                const SequencerStep d;
                F(row), F(step), F(on), F(amount);
            });
        }
        F(amounts), F(playhead), F(tone), F(gap), F(row_gap), wide(o, d), F(on_change), F(on_amount), F(on_length), value(o);
        return end(step_sequencer(_in, std::move(o)));
    }
    Ref<PianoRoll> add(PianoRollOptions o)
    {
        const PianoRollOptions d;
        begin("piano_roll");
        F(label), F(id);
        if (!o.notes.empty()) {
            roll("notes", o.notes);
        }
        F(from), F(to), F(length), F(bar), F(snap), F(highlight), F(playhead), F(loop_from), F(loop_to), F(zoom), F(view), F(zoom_notes), F(view_notes), F(selected), F(velocities), F(tools), F(middle_c), F(flats), F(tone), wide(o, d), F(height), F(on_change), F(on_edit), F(on_select), F(on_view), value(o);
        return end(piano_roll(_in, std::move(o)));
    }
    Ref<NoteLanes> add(NoteLanesOptions o)
    {
        const NoteLanesOptions d;
        begin("note_lanes");
        F(label);
        if (!o.notes.empty()) {
            array("notes", o.notes, [&](const LaneNote &o) {
                const LaneNote d;
                F(id), _all.add("note", o.note), _all.add("at", o.at), _all.add("length", o.length), F(hand), F(state), color(o.color);
            });
        }
        F(from), F(to), F(octave), F(time), F(shows), F(bar), F(middle_c), F(flats), F(tone), F(left_tone), wide(o, d), F(height);
        return end(note_lanes(_in, std::move(o)));
    }
    Ref<MpeKeys> add(MpeKeysOptions o)
    {
        const MpeKeysOptions d;
        begin("mpe_keys");
        F(label), F(id), F(from), F(to), F(octave), F(least_octave), F(most_octave), F(bend_range), F(relative_slide), F(members), F(upper), F(velocity), F(held), F(highlight), F(names), F(middle_c), F(flats), wide(o, d), F(height), F(on_start), F(on_move), F(on_end), F(on_octave), common(o);
        return end(mpe_keys(_in, std::move(o)));
    }
    Ref<XyField> add(XyFieldOptions o)
    {
        const XyFieldOptions d;
        begin("xy_field");
        F(label), F(id);
        if (!o.targets.empty()) {
            array("targets", o.targets, [&](const XyTarget &o) {
                const XyTarget d;
                F(id), F(label), F(value), F(min), F(max), F(step), F(unit), mark_list(o.marks);
                if (o.scale.kind != ScaleKind::Unsaid) {
                    write_scale(_all, o.scale);
                }
                F(steps), F(default_value), says(_all, "says", o.says);
            });
        }
        F(x), F(y), F(can_choose), F(sprung), F(size), F(tone), wide(o, d), F(on_change), F(on_choose), parts(o), value(o);
        return end(xy_field(_in, std::move(o)));
    }
    Ref<XyzSurface> add(XyzSurfaceOptions o)
    {
        const XyzSurfaceOptions d;
        std::vector<std::string> modes;
        for (const SurfaceMode one : o.modes) {
            modes.push_back(name_of(one));
        }
        begin("xyz_surface");
        F(label), F(id), F(mode), field("modes", modes, {});
        if (!o.pads.empty()) {
            array("pads", o.pads, [&](const SurfacePad &o) {
                const SurfacePad d;
                F(id), F(label), F(lit), color(o.color), F(note);
            });
        }
        F(columns), F(rows);
        if (!o.faders.empty()) {
            array("faders", o.faders, [&](const SurfaceFader &o) {
                const SurfaceFader d;
                F(id), F(label), F(value), color(o.color);
            });
        }
        F(middle_c), F(flats), F(tone), wide(o, d), F(height), F(on_start), F(on_move), F(on_end), F(on_fader), F(on_mode), common(o);
        return end(xyz_surface(_in, std::move(o)));
    }

    // --- Cards
    Ref<PlayingCard> add(PlayingCardOptions o)
    {
        const PlayingCardOptions d;
        begin("playing_card");
        F(card), F(label), F(id), F(face_up), F(size), F(on_press), common(o);
        return end(playing_card(_in, std::move(o)));
    }
    Ref<CardHand> add(CardHandOptions o)
    {
        const CardHandOptions d;
        begin("card_hand");
        F(label), F(id);
        if (!o.cards.empty()) {
            array("cards", o.cards, [&](const HandCard &o) {
                const HandCard d;
                F(id), F(card), F(face_up);
            });
        }
        F(fan), F(picks), F(picked), F(most), F(size), wide(o, d), F(lets_through), F(on_play), F(on_pick), common(o);
        return end(card_hand(_in, std::move(o)));
    }
    Ref<CardPile> add(CardPileOptions o)
    {
        const CardPileOptions d;
        begin("card_pile");
        F(label), F(id), F(count), F(top), F(face_up), F(shows_count), F(size), F(on_press), common(o);
        return end(card_pile(_in, std::move(o)));
    }
    Ref<ClipGrid> add(ClipGridOptions o)
    {
        const ClipGridOptions d;
        begin("clip_grid");
        F(label), F(id), F(tracks), F(scenes);
        if (!o.clips.empty()) {
            array("clips", o.clips, [&](const Clip &o) {
                const Clip d;
                F(track), F(scene), F(name), F(state), color(o.color);
            });
        }
        F(can_record), F(tone), wide(o, d), F(on_clip), F(on_scene), F(on_stop), common(o);
        return end(clip_grid(_in, std::move(o)));
    }
    Ref<ScaleChooser> add(ScaleChooserOptions o)
    {
        const ScaleChooserOptions d;
        begin("scale_chooser");
        F(label), F(id), F(root), F(mode), F(modes), F(flats), F(rows), wide(o, d), F(on_change), F(on_done), value(o);
        return end(scale_chooser(_in, std::move(o)));
    }
    Ref<StereoMeter> add(StereoMeterOptions o)
    {
        const StereoMeterOptions d;
        begin("stereo_meter");
        F(label), F(id), F(left), F(right), F(peak_left), F(peak_right), F(clip_left), F(clip_right), F(min), F(max), F(step), F(unit);
        if (o.scale.kind != ScaleKind::Unsaid) {
            write_scale(_all, o.scale);
        }
        bands(o.bands);
        F(hangs), F(tone), F(upright), F(ruler), F(correlation), F(length), wide(o, d), F(on_clear), common(o);
        return end(stereo_meter(_in, std::move(o)));
    }
    Ref<MixerStrip> add(MixerStripOptions o)
    {
        const MixerStripOptions d;
        begin("mixer_strip");
        F(label), F(id), F(level), F(takes_hold), F(must_reach), F(min), F(max), F(level_unit), F(level_steps), F(pan), F(pan_min), F(pan_max), F(pan_step), F(pan_middle), F(mute), F(solo), F(arm), F(left), F(right), F(peak_left), F(peak_right), F(clip_left), F(clip_right), F(tone), F(length), F(on_level), F(on_pan), F(on_mute), F(on_solo), F(on_arm), says(_all, "level_says", o.level_says), says(_all, "pan_says", o.pan_says), parts(o), common(o);
        return end(mixer_strip(_in, std::move(o)));
    }
    Ref<NoteField> add(NoteFieldOptions o)
    {
        const NoteFieldOptions d;
        begin("note_field");
        F(label), F(id), F(value), F(allow_empty), F(min), F(max), F(middle_c), F(flats), wide(o, d), F(on_change), F(on_done), form(o);
        return end(note_field(_in, std::move(o)));
    }
    Ref<MidiMonitor> add(MidiMonitorOptions o)
    {
        const MidiMonitorOptions d;
        begin("midi_monitor");
        F(label), F(id);
        if (!o.events.empty()) {
            array("events", o.events, [&](const MidiEvent &one) { event(_all, one); });
        }
        F(middle_c), F(rows), F(most), wide(o, d), common(o);
        return end(midi_monitor(_in, std::move(o)));
    }
    static void event(Json &to, const MidiEvent &one)
    {
        to.add("kind", name_of(one.kind));
        for (const auto &[name, number] : {std::pair("channel", one.channel), std::pair("number", one.number), std::pair("value", one.value)}) {
            if (number) {
                to.add(name, number);
            }
        }
        for (const auto &[name, text] : {std::pair("at", one.at), std::pair("port", one.port)}) {
            if (!text.empty()) {
                to.add(name, text);
            }
        }
    }
    // The app's words as data. An empty list isn't none: it has words, and none for any value yet
    static void says(Json &to, const char *name, const Says &says)
    {
        if (!says.given() || says.by) {
            return;
        }
        to.key(name);
        to.open('[');
        for (const Said &one : says.these) {
            to.open('{');
            to.add("value", one.value), to.add("text", one.text);
            to.close('}');
        }
        to.close(']');
    }
    static void write_parts(Json &to, const std::vector<DisabledPart> &all)
    {
        to.open('[');
        for (const DisabledPart &one : all) {
            to.open('{');
            to.add("part", one.part);
            if (!one.why.empty()) {
                to.add("why", one.why);
            }
            to.close('}');
        }
        to.close(']');
    }
    static void write_names(Json &to, const std::vector<PartName> &all)
    {
        to.open('[');
        for (const PartName &one : all) {
            to.open('{');
            to.add("part", one.part);
            if (!one.name.empty()) {
                to.add("name", one.name);
            }
            if (!one.letter.empty()) {
                to.add("letter", one.letter);
            }
            to.close('}');
        }
        to.close(']');
    }
    // Without what is as it always is
    static void write_stage(Json &to, const EnvelopeStage &one)
    {
        to.add("id", one.id);
        if (!one.label.empty()) {
            to.add("label", one.label);
        }
        for (const auto &[name, value] : {std::pair("time", one.time), std::pair("level", one.level), std::pair("default_time", one.default_time), std::pair("default_level", one.default_level), std::pair("place", one.place), std::pair("default_place", one.default_place)}) {
            if (value) {
                to.add(name, *value);
            }
        }
        for (const auto &[name, steps] : {std::pair("steps", one.steps), std::pair("level_steps", one.level_steps)}) {
            if (steps) {
                to.add(name, steps);
            }
        }
        says(to, "time_says", one.time_says), says(to, "level_says", one.level_says);
        if (one.fixed) {
            to.add("fixed", true);
        }
        if (one.curve != 0) {
            to.add("curve", one.curve);
        }
    }
    static void write_note(Json &to, const RollNote &one)
    {
        if (!one.id.empty()) {
            to.add("id", one.id);
        }
        to.add("note", one.note), to.add("at", one.at), to.add("length", one.length);
        if (one.velocity != 100) {
            to.add("velocity", one.velocity);
        }
    }

    // --- For what can't be undone
    Ref<HoldToConfirm> add(HoldToConfirmOptions o)
    {
        const HoldToConfirmOptions d;
        begin("hold_to_confirm");
        F(label), F(id), F(icon), F(tone), F(ms), wide(o, d), F(on_confirm), common(o);
        return end(hold_to_confirm(_in, std::move(o)));
    }
    Ref<SlideToConfirm> add(SlideToConfirmOptions o)
    {
        const SlideToConfirmOptions d;
        begin("slide_to_confirm");
        F(label), F(id), F(icon), F(tone), wide(o, d), F(on_confirm), common(o);
        return end(slide_to_confirm(_in, std::move(o)));
    }
    Ref<ReadFirst> add(ReadFirstOptions o)
    {
        const ReadFirstOptions d;
        begin("read_first");
        F(title), F(text), F(id), F(button), F(tone), F(height), wide(o, d), F(on_confirm), common(o);
        return end(read_first(_in, std::move(o)));
    }

private:
    void begin(const char *component)
    {
        _all.open('{');
        _all.add("component", component);
    }
    template <class T> Ref<T> end(Ref<T> one)
    {
        _made[one->id()] = Ref<Component>(one);
        _all.close('}');
        return one;
    }
    void children(lv_obj_t *in, const Fill &fill)
    {
        if (fill) {
            lv_obj_t *before = std::exchange(_in, in);
            _all.key("children");
            _all.open('[');
            fill();
            _all.close(']');
            _in = before;
        }
    }
    template <class T> Ref<T> into(Ref<T> one, lv_obj_t *in, const Fill &fill)
    {
        children(in, fill);
        return end(one);
    }
    template <class T, class Each> void array(const char *name, const std::vector<T> &all, const Each &each)
    {
        _all.key(name);
        _all.open('[');
        for (const T &one : all) {
            _all.open('{');
            each(one);
            _all.close('}');
        }
        _all.close(']');
    }

    template <class T> void plain(const char *name, const T &value, const T &standard)
    {
        if (value != standard) {
            _all.add(name, value);
        }
    }
    void field(const char *name, const std::string &value, const std::string &standard) { plain(name, value, standard); }
    void field(const char *name, bool value, bool standard) { plain(name, value, standard); }
    void field(const char *name, int value, int standard) { plain(name, value, standard); }
    void field(const char *name, const FieldNumber &value, const FieldNumber &standard)
    {
        if (!value.is(standard)) {
            value.is_number() ? _all.add(name, static_cast<int>(value)) : _all.add_raw(name, value.known() ? "\"\"" : "null");
        }
    }
    void field(const char *name, int64_t value, int64_t standard) { plain(name, value, standard); }
    void field(const char *name, float value, float standard) { plain(name, value, standard); }
    void field(const char *name, double value, double standard)
    {
        if (value != standard) {                // More digits than a float has
            char text[32];
            snprintf(text, sizeof(text), "%.10g", value);
            _all.add_raw(name, text);
        }
    }
    void field(const char *name, const std::vector<int> &value, const std::vector<int> &standard) { plain(name, value, standard); }
    template <class T> void put(const char *name, const T &value)
    {
        if constexpr (std::is_enum_v<T>) {
            _all.add(name, name_of(value));
        } else {
            _all.add(name, value);
        }
    }
    template <class T> void field(const char *name, const std::optional<T> &value, const std::optional<T> &standard)
    {
        if (value && value != standard) {
            put(name, *value);
        } else if (!value && standard) {        // Left out it would be what it is at first
            _all.add_raw(name, "null");
        }
    }
    void field(const char *name, const std::vector<Zone> &value, const std::vector<Zone> &standard)
    {
        if (!std::equal(value.begin(), value.end(), standard.begin(), standard.end(), [](const Zone &a, const Zone &b) { return a.from == b.from && a.to == b.to && a.word == b.word && a.tone == b.tone; })) {
            array(name, value, [&](const Zone &one) { write_zone(_all, one); });
        }
    }
    void field(const char *name, char value, char standard)
    {
        if (value != standard) {
            _all.add(name, value ? std::string(1, value) : std::string());
        }
    }
    void field(const char *name, const Icon *value, const Icon *standard)
    {
        if (value != standard) {
            _all.add(name, name_of(value));
        }
    }
    void field(const char *name, const FieldDate &value, const FieldDate &standard)
    {
        if (!value.is_day()) {
            _all.add_raw(name, value.known() ? "\"\"" : "null");
        } else {
            field(name, static_cast<const Date &>(value), static_cast<const Date &>(standard));
        }
    }
    void field(const char *name, const Date &value, const Date &standard)
    {
        if (!(value == standard)) {
            _all.add(name, text_of(value));
        }
    }
    void field(const char *name, const std::vector<std::string> &value, const std::vector<std::string> &standard) { plain(name, value, standard); }
    void field(const char *name, const std::vector<float> &value, const std::vector<float> &standard) { plain(name, value, standard); }
    void field(const char *name, const std::vector<Choice> &value, const std::vector<Choice> &)
    {
        array(name, value, [&](const Choice &o) {
            const Choice d;
            F(id), F(label), F(icon);
        });
    }
    template <class E, class = std::enable_if_t<std::is_enum_v<E>>> void field(const char *name, E value, E standard)
    {
        if (value != standard) {
            _all.add(name, name_of(value));
        }
    }
    template <class T> void field(const char *name, const std::function<T> &callback, const std::function<T> &)
    {
        if (callback) {
            _all.add(name, true);
        }
    }
    void shares(const char *name, const SharesOptions &o)
    {
        const SharesOptions d;
        begin(name);
        F(label);
        array("shares", o.shares, [&](const Share &o) {
            const Share d;
            F(label), _all.add("value", o.value), F(id);
        });
        F(total), F(step), F(unit), F(legend), F(size), wide(o, d);
    }
    void width_field(int width, int standard)
    {
        if (width != standard) {
            _all.key("width");
            width == FILL ? _all.value("fill") : width == NATURAL ? _all.value("natural") : _all.value(width);
        }
    }
    void bands(const std::vector<Band> &bands)
    {
        if (!bands.empty()) {
            array("bands", bands, [&](const Band &one) { _all.add("to", one.to), _all.add("tone", name_of(one.tone)); });
        }
    }
    void points(const std::vector<Point> &points)
    {
        array("points", points, [&](const Point &o) {
            const Point d;
            F(label), _all.add("value", o.value), F(id);
        });
    }
    void lines(const std::vector<ChartSeries> &series)
    {
        if (!series.empty()) {
            array("series", series, [&](const ChartSeries &o) {
                const ChartSeries d;
                F(label), _all.add("values", o.values), F(tone), F(step), F(unit), F(least_step);
            });
        }
    }
    void mark_list(const std::vector<Mark> &marks, const char *name = "marks")
    {
        if (!marks.empty()) {
            array(name, marks, [&](const Mark &o) {
                const Mark d;
                F(value), F(word), F(at);
            });
        }
    }
    void stages(const std::vector<EnvelopeStage> &all)
    {
        if (!all.empty()) {
            array("stages", all, [&](const EnvelopeStage &one) { write_stage(_all, one); });
        }
    }
    void roll(const char *name, const std::vector<RollNote> &notes)
    {
        array(name, notes, [&](const RollNote &one) { write_note(_all, one); });
    }
    // Marks, a scale, and what a value says: as data
    template <class O> void ways(const O &o)
    {
        const O d;
        mark_list(o.marks);
        if (o.scale.kind != ScaleKind::Unsaid) {
            write_scale(_all, o.scale);
        }
        F(steps), F(default_value);
        says(_all, "says", o.says), F(only_says);
        F(passing), F(must_reach);
    }
    template <class O> void parts(const O &o)
    {
        if (!o.disabled_parts.empty()) {
            _all.key("disabled_parts");
            write_parts(_all, o.disabled_parts);
        }
        const O d;
        F(marked_part), F(marked_part_held);
        if (!o.part_names.empty()) {
            _all.key("part_names");
            write_names(_all, o.part_names);
        }
    }
    template <class O> void amounts(const O &o)
    {
        const O d;
        mark_list(o.amount_marks, "amount_marks");
        F(amount_reset_to), F(amount_ending);
    }
    void color(const std::optional<uint32_t> &color)
    {
        if (color) {
            _all.add("color", hex(*color));
        }
    }
    void clock(const Clock &clock)
    {
        if (clock) {
            _all.add("at", clock());
        }
    }
    template <class O> void wide(const O &o, const O &d) { width_field(o.width, d.width); }
    template <class O> void common(const O &o)
    {
        const O d;
        F(disabled), F(why_disabled), F(hidden), F(learning);
    }
    template <class O> void value(const O &o)
    {
        const O d;
        F(changed), F(now), common(o);
    }
    template <class O> void form(const O &o)
    {
        const O d;
        F(required), value(o);
    }
    void list_items(const std::vector<ListItem> &items)
    {
        array("items", items, [&](const ListItem &o) {
            const ListItem d;
            F(id), F(label), F(detail), F(icon), F(tone), F(chosen);
        });
    }
    void transport_fields(const TransportOptions &o)
    {
        const TransportOptions d;
        F(id), F(playing), F(on_previous), F(on_next), F(on_play), F(on_stop), F(record), F(loop), F(metronome), F(on_record), F(on_loop), F(on_metronome), F(tempo), F(slowest), F(fastest), F(tempo_step), F(on_tempo), F(tempo_unit), says(_all, "tempo_says", o.tempo_says), clock(o.clock);
        F(position), F(resolution), F(beats), F(beat_unit), F(loop_from), F(loop_to), F(length), F(on_loop_ends), parts(o), common(o);
    }

    Stage &_stage;
    lv_obj_t *_in;
    Json _all;
    std::map<std::string, Ref<Component>> _made;
};

#undef F
