// The kit's half of the values that have a type, on its real components: test_typed <font> <catalogue>
// What `typed` of shown_as.json says that one can hold, and in cases/shown_as.json, `entered`, what it makes of what somebody enters. The other half, the engine's, is played by tools/shown_as.py
#include <optional>
#include "../src/json_reader.hpp"
#include "cases.hpp"
#include "scenes.hpp"

static int failures, checks;
static void check(bool fine, const std::string &what)
{
    checks++;
    if (!fine) {
        failures++;
        printf("typed: %s\n", what.c_str());
    }
}

static JsonValue read(const std::string &path)
{
    std::ifstream file(path);
    JsonRead all = read_json({std::istreambuf_iterator<char>(file), {}});
    if (!all.error.empty() || all.value.members.empty()) {
        fprintf(stderr, "%s: %s\n", path.c_str(), all.error.c_str());
        exit(1);
    }
    return std::move(all.value);
}
static std::string text_at(const JsonValue *in, const char *name)
{
    const JsonValue *one = in ? in->find(name) : nullptr;
    return !one ? "" : one->is(JsonValue::Kind::Number) ? number_text(one->number) : one->text;
}

// One that was made, whatever it is
struct Tried {
    Component *component = nullptr;
    std::function<std::string()> value;                                 // As it goes over the wire. Empty: there is none, or nobody knows it
    std::function<bool(const std::string &)> enter;                     // By a person, all at once. False, and nothing changed, if it won't do
    std::function<std::optional<std::string>(const std::string &)> why; // The id of the reason. Nothing: this component has none to give
    std::function<bool()> lost{};                                       // Nobody knows it any more. False if it says something else then, or that there is none
};
template <class T> static Tried tried(const Ref<T> &ref, std::function<std::string()> value)
{
    T *one = ref.get();
    return {one, std::move(value),
            [one](const std::string &text) {
                if constexpr (std::is_base_of_v<LetterField, T>) {      // What is pasted there goes in between the letters
                    return one->set_value(text);
                }
                if (text.empty()) {                                     // Nothing can't be pasted: it is a place of its own
                    one->may_be_empty() ? one->clear() : void();
                    return one->is_empty();
                }
                one->paste(text);
                return !one->refused();
            },
            [one](const std::string &text) -> std::optional<std::string> {
                const Reason why = one->why_not(text);
                return why ? why.id : "";
            },
            [one] { return one->set_unknown(), !one->known() && !one->is_empty() && one->why_not().id == "not_known"; }};
}
// The same for a picker
template <class T> static Tried picker(T *one, std::function<bool(const std::string &)> enter, std::function<std::optional<std::string>(const std::string &)> why = [](const std::string &) { return std::nullopt; })
{
    return {one, [one] { return one->value(); }, std::move(enter), std::move(why), [one] { return one->set_unknown(), !one->known() && !one->is_empty() && one->value().empty(); }};
}

// As whoever draws a field makes it: with its limits, and empty only if it is that
static Tried make(lv_obj_t *in, const std::string &name, const JsonValue *field, const std::string &begins, bool with_days = false)
{
    const JsonValue *limits = field ? field->find("limits") : nullptr;
    const JsonValue *has_alpha = field ? field->find("alpha") : nullptr;
    const bool alpha = has_alpha && has_alpha->on, empty = begins.empty();
    const std::string first = text_at(limits, "first"), last = text_at(limits, "last"), kind = text_at(limits, "kind");
    const JsonValue *may_be_empty = limits ? limits->find("empty") : nullptr;
    const bool begins_with_one = name == "color_well" || name == "date_picker" || name == "calendar";
    const bool allowed = field ? may_be_empty && may_be_empty->on : begins_with_one;            // Of a field nobody says that it may be: it can begin with nothing, and then says that it needs something
    const auto seconds = [](const std::string &text) {
        int all = 0;
        lengths::of_value(text, all);
        return all;
    };
    const auto held = [&](auto ref, auto value) {
        ref->hold_value(begins);
        return tried(ref, value);
    };
    const auto text = [&](auto ref) { return held(ref, [one = ref.get()] { return std::string(one->value()); }); };
    if (name == "text_field") {
        return text(text_field(in, {.label = "Field", .allow_empty = allowed, .max_length = 200}));
    }
    if (name == "search_field") {
        return text(search_field(in, {.label = "Field", .allow_empty = allowed, .max_length = 200}));
    }
    if (name == "secret_field") {
        return text(secret_field(in, {.label = "Field"}));
    }
    if (name == "color_field") {
        return text(color_field(in, {.label = "Field", .allow_empty = allowed, .alpha = alpha, .required = !allowed && empty}));
    }
    if (name == "date_field") {
        return text(date_field(in, {.label = "Field", .first = first, .last = last, .allow_empty = allowed, .required = !allowed && empty}));
    }
    if (name == "time_field") {
        const std::string step = text_at(limits, "step");
        const bool seconds = step.empty() ? begins.size() > 5 : step != "60";
        return text(time_field(in, {.label = "Field", .allow_empty = allowed, .step = seconds ? 1 : 60, .first = first, .last = last, .required = !allowed && empty}));
    }
    if (name == "ipv4_field") {
        return text(ipv4_field(in, {.label = "Field", .allow_empty = allowed, .kind = kind == "private" ? Ipv4Kind::Private : kind == "host" ? Ipv4Kind::Host : Ipv4Kind::Any, .required = !allowed && empty}));
    }
    if (name == "ipv6_field") {
        return text(ipv6_field(in, {.label = "Field", .allow_empty = allowed, .required = !allowed && empty}));
    }
    if (name == "cidr_field") {
        return text(cidr_field(in, {.label = "Field", .allow_empty = allowed, .required = !allowed && empty}));
    }
    if (name == "mac_field") {
        return text(mac_field(in, {.label = "Field", .allow_empty = allowed, .required = !allowed && empty}));
    }
    if (name == "host_field") {
        return text(host_field(in, {.label = "Field", .allow_empty = allowed}));
    }
    if (name == "port_field") {
        const auto ref = port_field(in, {.label = "Field", .allow_empty = allowed, .required = !allowed && empty});
        return held(ref, [one = ref.get()] { return one->value().text(); });
    }
    if (name == "unseen_field") {                                   // Its mark stands for what it hasn't got, and is what somebody began from
        const Ref<UnseenField> one = unseen_field(in, {.label = "Field", .entered = !empty, .mark = begins, .allow_empty = allowed, .max_length = 200});
        const auto value = [one, begins] { return one->value().empty() && one->entered() == true ? begins : one->value(); };
        return tried(one, value);
    }
    if (name == "prefix_field") {
        const std::string version = text_at(limits, "version");
        const auto ref = prefix_field(in, {.label = "Field", .family = version == "6" || (!field && begins == "128") ? net::Family::V6 : net::Family::V4, .allow_empty = allowed, .required = !allowed && empty});
        return held(ref, [one = ref.get()] { return one->value().text(); });
    }
    if (name == "mask_field") {
        return text(mask_field(in, {.label = "Field", .allow_empty = allowed, .required = !allowed && empty}));
    }
    if (name == "date_range") {
        return text(date_range(in, {.label = "Field", .first = first, .last = last, .allow_empty = allowed, .required = !allowed && empty}));
    }
    if (name == "hex_field") {                                      // As many as the field says, or as its value has
        const JsonValue *many = limits ? limits->find("bytes") : nullptr;
        return text(hex_field(in, {.label = "Field", .bytes = many ? static_cast<int>(many->number) : LV_MAX(1, static_cast<int>(begins.size() / 2)), .allow_empty = allowed, .required = !allowed && empty}));
    }
    if (name == "note_field") {
        const std::string low = text_at(limits, "min"), high = text_at(limits, "max");
        const auto ref = note_field(in, {.label = "Field", .allow_empty = allowed, .min = low.empty() ? 0 : std::stoi(low), .max = high.empty() ? 127 : std::stoi(high), .required = !allowed && empty});
        return held(ref, [one = ref.get()] { return one->value().text(); });
    }
    if (name == "scale_chooser") {
        const Ref<ScaleChooser> one = scale_chooser(in, {.label = "Field"});
        const auto enter = [one, &stage = *Stage::of(in)](const std::string &to) { return stage.registry().operate(one->id(), {.op = Op::Set, .option = to}) == Result::Done; };
        enter(begins);
        return {one.get(), [one] { return one->value(); }, enter, [](const std::string &) { return std::nullopt; }};
    }
    if (name == "duration_field") {
        const int least = seconds(text_at(limits, "min")), most = seconds(text_at(limits, "max"));
        const auto ref = duration_field(in, {.label = "Field", .allow_empty = allowed, .days = with_days || most > 359999, .step = limits && limits->find("step") ? static_cast<int>(limits->find("step")->number) : 1, .min = least, .max = most, .required = !allowed && empty});
        ref->hold_value(empty ? "" : std::to_string(seconds(begins)));
        return tried(ref, [one = ref.get()] { return one->value().is_number() ? lengths::text(one->value(), false, true) : std::string(); });
    }
    if (name == "color_well") {
        ColorWell *one = color_well(in, {.label = "Field", .value = begins, .allow_empty = allowed, .alpha = alpha}).get();
        return picker(one, [one](const std::string &to) { return one->set_value(to); }, [one](const std::string &to) -> std::optional<std::string> { return one->why_not(to).id; });
    }
    if (name == "date_picker") {
        DatePicker *one = date_picker(in, {.label = "Field", .value = begins, .allow_empty = allowed, .first = with_days ? begins : first, .last = with_days ? begins : last}).get();         // Without these it goes no further than `without_first` and `without_last`
        return picker(one, [one](const std::string &to) { return one->set_value(to); });
    }
    if (name == "calendar") {
        const auto day_of = [](const std::string &text) {
            Date day;
            return dates::parse(text, DateOrder::YearMonthDay, day) ? std::optional(FieldDate(day)) : text.empty() ? std::optional(FieldDate::none()) : std::nullopt;
        };
        Calendar *one = calendar(in, {.label = "Field", .date = day_of(begins).value_or(FieldDate()), .allow_empty = allowed, .first = first, .last = last}).get();
        return picker(one, [one, day_of](const std::string &to) {
            const std::optional<FieldDate> day = day_of(to);
            return day && one->set(*day);
        });
    }
    if (name == "clock") {
        ClockFace *one = clock(in, {.label = "Field", .time = begins}).get();
        const auto is = std::make_shared<std::string>(one->known() ? begins : "");
        return {one, [is] { return *is; },
                [one, is](const std::string &to) {
                    *is = one->set(to) ? to : "";
                    return one->known();
                },
                [](const std::string &) { return std::nullopt; }};
    }
    fprintf(stderr, "test_typed doesn't know how to make a %s\n", name.c_str());
    exit(1);
}

static void on_a_page(const std::function<void(lv_obj_t *, Stage &)> &use)
{
    lv_obj_t *old = lv_screen_active();
    lv_obj_t *root = lv_obj_create(nullptr);
    lv_screen_load(root);
    lv_obj_delete(old);
    const Ref<Stage> stage = Stage::create(root, {graphite(), Metrics::of(466, 466, true), *fonts, {}});
    lv_obj_t *in = in_a_column(root);
    lv_obj_set_width(in, 354);
    use(in, *stage);
}

static std::string letters_of(const std::string &type, size_t many)
{
    std::string all;
    while (all.size() < many) {             // No part of a host is longer than 63, and none ends with a dot
        all += type == "host" && all.size() % 64 == 63 ? '.' : 'a';
    }
    return all;
}

// What the table says that a component can hold by itself
static void holds_what_it_says(const std::string &name, const JsonValue &one)
{
    on_a_page([&](lv_obj_t *in, Stage &) {
        const Tried empty = make(in, name, nullptr, "");
        check(empty.value().empty() == one.find("empty")->on, name + " is said to be able to be empty, and isn't, or the other way");
        // And that nobody knows it is something else
        if (const JsonValue *unknown = one.find("unknown"); unknown && unknown->find("since")->number >= 17) {
            check(empty.lost && empty.lost(), name + " doesn't tell none from what nobody knows");
        }
    });
    for (const char *end : {"least", "most"}) {
        if (const std::string text = text_at(&one, end); !text.empty()) {
            on_a_page([&](lv_obj_t *in, Stage &) {
                const Tried it = make(in, name, nullptr, text, true);
                check(it.value() == text, name + " can't be " + text + ", its " + end + ": " + it.value());
            });
        }
    }
    for (const auto &[end, days] : {std::pair("without_first", -1), std::pair("without_last", 1)}) {           // As far as it goes by itself, and one day further it is on that all the same
        if (const std::string text = text_at(&one, end); !text.empty()) {
            on_a_page([&](lv_obj_t *in, Stage &) {
                Date day;
                dates::parse(text, DateOrder::YearMonthDay, day);
                check(make(in, name, nullptr, text).value() == text && make(in, name, nullptr, dates::text(days_after(day, days))).value() == text, name + " doesn't end at " + text);
            });
        }
    }
    if (const JsonValue *most = one.find("most_letters")) {
        const auto many = static_cast<size_t>(most->number);
        on_a_page([&](lv_obj_t *in, Stage &) {
            const Tried it = make(in, name, nullptr, "a");
            const std::string type = text_at(&one, "type");
            check(it.why(letters_of(type, many)) == "" && it.why(letters_of(type, many + 1)) != "", name + " doesn't have " + std::to_string(many) + " letters at most");
        });
    }
}

static void play(const JsonValue &a_case)
{
    const JsonValue &field = *a_case.find("field"), &entered = *a_case.find("entered"), &kit = *a_case.find("kit");
    const std::string where = text_at(&a_case, "name") + ": ", from = text_at(&entered, "from"), typed = text_at(&entered, "typed");
    on_a_page([&](lv_obj_t *in, Stage &stage) {
        const Tried it = make(in, text_at(&entered, "component"), &field, from);
        check(it.value() == from, where + "it doesn't begin with " + from + " but with " + it.value());
        const bool fine = it.enter(typed);
        if (const JsonValue *takes = kit.find("takes")) {
            check(fine && it.value() == takes->text, where + "it is " + it.value() + ", and should be " + takes->text);
            check(it.why(typed).value_or("").empty(), where + "it was taken, and has a reason not to be");
        } else {
            const JsonValue &why = *kit.find("why");
            check(!fine, where + "it was taken: " + it.value());
            check(it.why(typed) == (why.is(JsonValue::Kind::Null) ? std::nullopt : std::optional(why.text)), where + "another reason than " + why.text + ": " + it.why(typed).value_or("none"));
            check(it.value() == from || why.is(JsonValue::Kind::Null), where + "something changed all the same: " + it.value());
        }
        // Somebody else has changed it meanwhile: what was typed stays, and what it is elsewhere stands beside it
        if (const JsonValue *says = kit.find("says")) {
            const std::string before = it.value();
            it.component->set_now(text_at(&field, "value"));
            check(static_cast<Field *>(it.component)->aside_words() == says->text && it.value() == before, where + "it says " + static_cast<Field *>(it.component)->aside_words());
        }
        const std::vector<Affordance> offers = stage.registry().list();
        if (const JsonValue *others = kit.find("others")) {
            check(!offers.empty() && offers.front().label == others->text, where + "others hear " + (offers.empty() ? "nothing" : offers.front().label));
        }
        if (text_at(&entered, "component") == "secret_field") {
            Json all;
            all.open('{');
            write_offers(all, stage.registry(), true);
            all.close('}');
            check(all.out.find(typed) == std::string::npos, where + "others hear the secret");
        }
    });
}

// What an app reads from the kit is what the table has: which round it is, and how many items a list may have. And each part has a place for a mark
static void says_what_is_in_the_table(const JsonValue &table)
{
    check(table.find("v")->number == CATALOGUE_VERSION, "the kit says that it is of another round than the table");
    for (const auto &[name, most] : {std::pair("list", List::MOST), std::pair("radial", Radial::MOST), std::pair("breadcrumb", Breadcrumb::MOST), std::pair("swatches", Swatches::MOST), std::pair("log_view", LogView::MOST), std::pair("card_hand", CardHand::MOST)}) {
        const JsonValue *one = table.find("components")->find(name);
        check(one && one->find("most")->number == most, std::string(name) + " has another `most` in the kit");
    }
    Scene scene(*fonts);
    lv_obj_t *in = page(scene.root)->content();
    const auto nothing = [](auto &&...) {};
    const std::vector<std::pair<const char *, Component *>> all = {
        {"envelope", envelope(in, {.stages = {{.id = "attack", .time = 5, .level = 1}, {.id = "hold", .time = 5}, {.id = "decay", .time = 5}, {.id = "sustain", .level = 0.5f}, {.id = "release", .time = 5, .level = 0}}}).get()},
        {"pad", pad(in, {}).get()},
        {"pad", xy_field(in, {.targets = {{.id = "x"}, {.id = "y"}}, .can_choose = false}).get()},
        {"range_slider", range_slider(in, {}).get()},
        {"mixer_strip", mixer_strip(in, {.on_level = nothing, .on_pan = nothing, .on_mute = nothing, .on_solo = nothing, .on_arm = nothing}).get()},
        {"transport", transport(in, {.on_previous = nothing, .on_next = nothing, .on_stop = nothing, .on_record = nothing, .on_loop = nothing, .on_metronome = nothing, .tempo = 100, .on_tempo = nothing}).get()},
        {"cell", cell(in, {}).get()},
        {"time_picker", time_picker(in, {.second = 0}).get()},
        {"weekdays", weekdays(in, {}).get()},
        {"channels", channels(in, {.alpha = true}).get()},
        {"color_picker", color_picker(in, {.saturation = 50, .alpha = 50}).get()},
    };
    check(table.find("together")->members.size() + 1 == all.size(), "another component is several controls by now");
    for (const auto &[name, one] : all) {
        for (const auto &[part, about] : table.find("together")->find(name)->find("parts")->members) {
            check(one->part_mark(part).has_value(), std::string(name) + " has no place to mark " + part);
        }
    }
}

// `writes` of a part: with other words for the value that it has something else is on the screen, or nothing is. On a large screen, and at 0.6 of it
static void writes_what_it_says(const JsonValue &table)
{
    const auto nothing = [](auto &&...) {};
    using Make = std::function<std::function<void(Says)>(lv_obj_t *, Component *&)>;
    const auto part_of = [](auto made, Component *&one, auto how) { return one = made.get(), [made, how](Says says) { how(*made, std::move(says)); }; };
    const std::vector<std::tuple<const char *, const char *, Make>> all = {
        {"envelope", "attack", [&](lv_obj_t *in, Component *&one) { return part_of(envelope(in, {.label = "Amp"}), one, [](Envelope &it, Says says) { it.set_time_says("attack", std::move(says)); }); }},
        {"envelope", "sustain", [&](lv_obj_t *in, Component *&one) { return part_of(envelope(in, {.label = "Amp"}), one, [](Envelope &it, Says says) { it.set_level_says("sustain", std::move(says)); }); }},
        {"pad", "x", [&](lv_obj_t *in, Component *&one) { return part_of(xy_field(in, {.label = "Head", .targets = {{.id = "x"}, {.id = "y"}}, .can_choose = false, .size = 150}), one, [](XyField &it, Says says) { it.set_says("x", std::move(says)); }); }},
        {"pad", "y", [&](lv_obj_t *in, Component *&one) { return part_of(xy_field(in, {.label = "Head", .targets = {{.id = "x"}, {.id = "y"}}, .can_choose = false, .size = 150}), one, [](XyField &it, Says says) { it.set_says("y", std::move(says)); }); }},
        {"range_slider", "low", [&](lv_obj_t *in, Component *&one) { return part_of(range_slider(in, {.label = "Band"}), one, [](RangeSlider &it, Says says) { it.set_low_says(std::move(says)); }); }},
        {"range_slider", "high", [&](lv_obj_t *in, Component *&one) { return part_of(range_slider(in, {.label = "Band"}), one, [](RangeSlider &it, Says says) { it.set_high_says(std::move(says)); }); }},
        {"mixer_strip", "level", [&](lv_obj_t *in, Component *&one) { return part_of(mixer_strip(in, {.label = "Drums", .length = 90, .on_level = nothing}), one, [](MixerStrip &it, Says says) { it.set_level_says(std::move(says)); }); }},
        {"transport", "tempo", [&](lv_obj_t *in, Component *&one) { return part_of(transport(in, {.tempo = 100, .on_tempo = nothing}), one, [](Transport &it, Says says) { it.set_tempo_says(std::move(says)); }); }},
        {"cell", "amount", [&](lv_obj_t *in, Component *&one) { return part_of(cell(in, {.label = "Echo", .amount = 0.5f}), one, [](Cell &it, Says says) { it.set_amount_says(std::move(says)); }); }},
    };
    for (const int size : {466, 280}) {
        sim::start(size, size, nullptr);
        for (const auto &[name, part, make] : all) {
            lv_obj_t *old = lv_screen_active(), *root = lv_obj_create(nullptr);
            lv_screen_load(root), lv_obj_delete(old);
            const Ref<Stage> stage = Stage::create(root, {graphite(), Metrics::of(size, size, true).without_dial(), *fonts, {}});
            Component *one = nullptr;
            const auto say = make(page(root)->content(), one);
            const auto with = [&](const char *text) { return say([text](float) { return std::string(text); }), one->set_marked_part(part), sim::run(300), sim::pixels; };
            const JsonValue *writes = table.find("together")->find(name)->find("parts")->find(part)->find("writes");
            check(writes && writes->on == (with("one") != with("two")), std::string(name) + " doesn't do with " + part + " what `writes` says");
            // The same for what it is called. The letter stays the same, as that isn't the name
            const std::string target = part;
            const auto called = [&](const char *text) { return one->set_part_names({{target, text, "Q"}}), sim::run(300), sim::pixels; };
            const JsonValue *names = table.find("together")->find(name)->find("parts")->find(part)->find("names");
            const bool changes = called("Anna") != called("Otto");
            check(names && names->on == changes, std::string(name) + " doesn't do with " + part + " what `names` says");
            if (names && names->on) {
                const auto none = called("");
                check(none != called("Otto") && none != (one->set_part_names({}), sim::run(300), sim::pixels), std::string(name) + " writes a name for " + part + " that was left out");
            }
        }
    }
    sim::start(466, 466, nullptr);
}

int main(int, char **arguments)
{
    start_cases(arguments);
    const std::string catalogue = arguments[2];
    const JsonValue table = read(catalogue + "/shown_as.json"), cases = read(catalogue + "/cases/shown_as.json");
    says_what_is_in_the_table(table);
    writes_what_it_says(table);
    for (const auto &[name, one] : table.find("typed")->members) {
        holds_what_it_says(name, one);
    }
    for (const JsonValue &one : cases.find("entered")->items) {
        play(one);
    }
    printf("typed: %zu components and %zu cases, %d checks, %d failed\n", table.find("typed")->members.size(), cases.find("entered")->items.size(), checks, failures);
    return failures ? 1 : 0;
}
