// Every example of the kit with callbacks that do what an app may do at any moment, and hands that do anything: fuzz <font> [<steps for each> [<seed> [<name>]]]
// Under the sanitizers it is held to the first promise of the README: a callback may delete anything. After each step it is held to what a stage says of itself, too.
// The same seed does the same. When something is found it says which example and which seed, and what was done last
#include <algorithm>
#include <cmath>
#include <csignal>
#include <cstdlib>
#include <cstring>
#include <random>
#include <set>
#include <unistd.h>
#include "arxenal/arxenal.hpp"
#include "sim.hpp"

using namespace arx;

static std::mt19937 dice;
static int roll(int count) { return static_cast<int>(dice() % static_cast<uint32_t>(count)); }
static const Fonts *fonts;
static lv_obj_t *root;
static Ref<Stage> stage;
static std::vector<Ref<Component>> all;
static std::vector<Ref<Field>> fields;
static std::vector<Ref<Overlay>> open_ones;
static std::vector<Ref<MpeKeys>> keybeds;            // Those that take several fingers
static std::vector<Ref<XyzSurface>> surfaces;
static std::string done;                                // What was done, to say it when something is found
static long evils;
static int depth;

static void note(const std::string &what) { done += what + " "; }

static void evil(const Ref<Component> &me, const std::function<void()> &other = {});

static void new_screen()
{
    lv_obj_t *next = lv_obj_create(nullptr);
    lv_screen_load(next);
    if (root) {
        lv_obj_delete(root);
    }
    root = next;
}

// What an app does in the middle of being called. Half of the time nothing, as most do
static void evil(const Ref<Component> &me, const std::function<void()> &other)
{
    if (depth > 3) {
        return;
    }
    depth++;
    evils++;
    const auto again = [](auto &&...) { evil({}); };
    const Ref<Component> any = all.empty() ? Ref<Component>() : all[static_cast<size_t>(roll(static_cast<int>(all.size())))];
    const int what = roll(44);
    note("(" + std::to_string(what) + (me ? ":" + me->id() : ""));
    switch (what) {
    case 0:
    case 1:
        if (stage) {
            open_ones.push_back(dialog(*stage, {.title = "Sure?", .buttons = {{.label = "No", .on_press = again}, {.label = "Yes", .on_press = again}}, .on_closed = again}));
        }
        break;
    case 2:
        if (stage) {
            const Ref<Sheet> one = sheet(*stage, {.title = "More", .on_closed = again});
            open_ones.push_back(one);
            if (one && one->content()) {
                all.push_back(slider(one->content(), {.label = "Inside", .on_change = again}));
                all.push_back(fader(one->content(), {.label = "Bend", .min = -5, .max = 5, .length = 60, .sprung = true, .on_change = again}));
            }
        }
        break;
    case 3: stage ? void(stage->back()) : void(); break;
    case 4:
        for (const Ref<Overlay> &one : std::vector<Ref<Overlay>>(open_ones)) {
            one ? one->close() : void();
        }
        break;
    case 5: lv_obj_clean(root); break;
    case 6: new_screen(); break;
    case 7:
    case 8: other ? other() : void(); break;
    case 9: me ? me->set_enabled(false, "It is over") : void(); break;
    case 10: me ? me->set_hidden(true) : void(); break;
    case 11: me ? me->remove() : void(); break;
    case 12: me && me->obj() && lv_obj_get_parent(me->obj()) != root ? lv_obj_add_flag(lv_obj_get_parent(me->obj()), LV_OBJ_FLAG_HIDDEN) : void(); break;
    case 13: stage ? void(toast(*stage, {.text = "Done", .id = roll(2) ? "notice" : "", .action = roll(2) ? "Undo" : "", .on_action = again, .ms = 400})) : void(); break;
    case 14: stage ? stage->new_page() : void(); break;
    case 15: stage && any ? void(stage->focus(any.get(), 0, true)) : void(); break;
    case 16: any ? any->remove() : void(); break;
    case 17: any ? any->set_enabled(roll(2)) : void(); break;
    case 18: any ? any->set_hidden(roll(2)) : void(); break;
    case 19: any && any->obj() ? open_ones.push_back(popover(*any, 0, again)) : void(); break;
    case 20: stage ? stage->let_go() : void(); break;
    case 21: stage ? stage->press() : void(); break;
    case 22: stage ? stage->turn(roll(5) - 2) : void(); break;
    case 23: me ? me->set_label(roll(2) ? "Another name" : "") : void(); break;
    case 24: stage ? stage->set_skin(Skins::at(roll(Skins::COUNT))) : void(); break;
    default: break;
    }
    note(")");
    depth--;
}

// --- The callbacks of each kind of options, which is what makes them mean -----------------------------------------

using Me = std::shared_ptr<std::pair<Ref<Component>, std::function<void()>>>;
template <class... Args> static void mean(const Me &me, std::function<void(Args...)> &told)
{
    const std::string words = "longer than what a function keeps in itself, so that using it after it is gone is found";
    told = [me, words](Args...) {
        const Me here = me;             // This may be replaced
        const std::string before = words;
        evil(here->first, here->second);
        if (before != words) {          // What it has caught is still there
            abort();
        }
    };
}

// What began has to end, once each, whatever the callbacks do: notes, touches, and pads that are held
static long begun, ended;
template <class... Args, class Begins> static void counts(std::function<void(Args...)> &told, Begins begins)
{
    told = [before = told, begins](Args... all) {
        (begins(all...) ? begun : ended)++;
        before(all...);
    };
}

#define MEAN_1(a) mean(me, o.a);
#define MEAN_2(a, b) MEAN_1(a) MEAN_1(b)
#define MEAN_3(a, b, c) MEAN_2(a, b) MEAN_1(c)
#define MEAN_4(a, b, c, d) MEAN_3(a, b, c) MEAN_1(d)
#define MEAN_5(a, b, c, d, e) MEAN_3(a, b, c) MEAN_2(d, e)
#define PLANT(Options, count, ...) static void plant(const Me &me, Options &o) { MEAN_##count(__VA_ARGS__) }
PLANT(LineChartOptions, 1, on_change)
PLANT(BarChartOptions, 1, on_change)
PLANT(TabsOptions, 1, on_change)
PLANT(CarouselOptions, 1, on_change)
PLANT(ListOptions, 2, on_pick, on_focus)
PLANT(WheelOptions, 1, on_change)
PLANT(SelectOptions, 1, on_change)
PLANT(RadialOptions, 1, on_pick)
PLANT(AccordionOptions, 1, on_change)
PLANT(ColorFieldOptions, 2, on_change, on_done)
PLANT(AlphaSliderOptions, 1, on_change)
PLANT(ChannelsOptions, 1, on_change)
PLANT(SwatchesOptions, 1, on_change)
PLANT(ColorWellOptions, 2, on_change, on_done)
PLANT(HoldToConfirmOptions, 1, on_confirm)
PLANT(SlideToConfirmOptions, 1, on_confirm)
PLANT(ReadFirstOptions, 1, on_confirm)
PLANT(ButtonOptions, 1, on_press)
PLANT(SegmentedOptions, 1, on_change)
PLANT(RadioOptions, 1, on_change)
PLANT(SwitchOptions, 1, on_change)
PLANT(CheckboxOptions, 1, on_change)
PLANT(ChipOptions, 1, on_change)
PLANT(WeekdaysOptions, 1, on_change)
PLANT(DatePickerOptions, 2, on_change, on_done)
PLANT(CardOptions, 1, on_press)
PLANT(RowOptions, 2, on_press, on_change)
PLANT(AlertOptions, 1, on_close)
PLANT(EmptyOptions, 1, on_action)
PLANT(KeyboardOptions, 2, on_key, on_done)
PLANT(TextFieldOptions, 2, on_change, on_done)
PLANT(SecretFieldOptions, 2, on_change, on_done)
PLANT(SearchFieldOptions, 2, on_change, on_done)
PLANT(UnseenFieldOptions, 2, on_change, on_done)
PLANT(CodeFieldOptions, 2, on_change, on_done)
PLANT(HexFieldOptions, 2, on_change, on_done)
PLANT(GradientFieldOptions, 1, on_change)
PLANT(NoteFieldOptions, 2, on_change, on_done)
PLANT(MixerStripOptions, 5, on_level, on_pan, on_mute, on_solo, on_arm)
PLANT(StereoMeterOptions, 1, on_clear)
PLANT(PadOptions, 1, on_change)
PLANT(ReorderListOptions, 1, on_change)
PLANT(PagerOptions, 1, on_change)
PLANT(BottomBarOptions, 1, on_change)
PLANT(DrawerOptions, 2, on_change, on_closed)
PLANT(ScaleOptions, 1, on_tare)
PLANT(Ipv4Options, 2, on_change, on_done)
PLANT(Ipv6Options, 2, on_change, on_done)
PLANT(PrefixOptions, 2, on_change, on_done)
PLANT(MaskOptions, 2, on_change, on_done)
PLANT(CidrOptions, 2, on_change, on_done)
PLANT(PortOptions, 2, on_change, on_done)
PLANT(MacOptions, 2, on_change, on_done)
PLANT(HostOptions, 2, on_change, on_done)
PLANT(NetworkRowOptions, 1, on_press)
PLANT(LevelOptions, 1, on_zero)
PLANT(CompassOptions, 1, on_calibrate)
PLANT(AxesOptions, 1, on_zero)
PLANT(ToastOptions, 1, on_action)
PLANT(KeypadOptions, 1, on_done)
PLANT(TimeOptions, 2, on_change, on_time)
PLANT(ColorOptions, 2, on_change, on_rgba)
PLANT(CalendarOptions, 2, on_change, on_done)
PLANT(TreeOptions, 2, on_change, on_open)
PLANT(TransferListOptions, 1, on_change)
PLANT(TagFieldOptions, 1, on_change)
PLANT(ComboBoxOptions, 1, on_change)
PLANT(StepperOptions, 1, on_change)
PLANT(PinPadOptions, 2, on_done, on_locked)
PLANT(StepSequencerOptions, 3, on_change, on_amount, on_length)
PLANT(PianoRollOptions, 4, on_change, on_edit, on_select, on_view)
PLANT(XyFieldOptions, 2, on_change, on_choose)
PLANT(PlayingCardOptions, 1, on_press)
PLANT(CardHandOptions, 2, on_play, on_pick)
PLANT(CardPileOptions, 1, on_press)
PLANT(ClipGridOptions, 3, on_clip, on_scene, on_stop)
PLANT(ScaleChooserOptions, 2, on_change, on_done)
PLANT(PowerMeterOptions, 1, on_reset)
PLANT(EnvelopeOptions, 1, on_change)
PLANT(WaveformOptions, 1, on_change)
PLANT(SliderOptions, 1, on_change)
PLANT(FaderOptions, 2, on_change, on_control)
PLANT(RangeSliderOptions, 1, on_change)
PLANT(DialOptions, 1, on_change)
PLANT(NumberOptions, 1, on_change)
PLANT(RatingOptions, 1, on_change)
PLANT(AltimeterOptions, 1, on_reference)
PLANT(AirQualityOptions, 1, on_calibrate)
PLANT(DateFieldOptions, 2, on_change, on_done)
PLANT(DateRangeOptions, 1, on_change)
PLANT(DurationFieldOptions, 2, on_change, on_done)
PLANT(TimeFieldOptions, 2, on_change, on_done)
PLANT(CountdownOptions, 1, on_done)
static void plant(const Me &me, KeysOptions &o)
{
    MEAN_2(on_note, on_octave)
    counts(o.on_note, [](int, int, bool on) { return on; });
}
static void plant(const Me &me, CellOptions &o)
{
    MEAN_4(on_change, on_amount, on_hold, on_press)
    counts(o.on_hold, [](bool on) { return on; });
}
static void plant(const Me &me, CellGridOptions &o)
{
    MEAN_3(on_change, on_amount, on_hold)
    counts(o.on_hold, [](const std::string &, const std::string &, bool on) { return on; });
}
static void plant(const Me &me, MpeKeysOptions &o)
{
    MEAN_4(on_start, on_move, on_end, on_octave)
    counts(o.on_start, [](const MpeNote &) { return true; }), counts(o.on_end, [](const MpeNote &) { return false; });
}
static void plant(const Me &me, XyzSurfaceOptions &o)
{
    MEAN_5(on_start, on_move, on_end, on_fader, on_mode)
    counts(o.on_start, [](const SurfaceTouch &) { return true; }), counts(o.on_end, [](const SurfaceTouch &) { return false; });
}
static void plant(const Me &me, TransportOptions &o) { MEAN_5(on_previous, on_next, on_play, on_stop, on_record) MEAN_5(on_loop, on_metronome, on_tempo, on_loop_ends, on_stop) }
static void plant(const Me &me, NowPlayingOptions &o) { MEAN_1(on_seek) plant(me, o.transport); }
static void plant(const Me &me, MenuOptions &o)
{
    for (MenuItem &item : o.items) {
        mean(me, item.on_press);
    }
}

// Those that can have another callback later. The rest do without
static std::function<void()> replaces(const Ref<Component> &) { return {}; }
template <class T> static auto replaces(const Ref<T> &one) -> decltype(one->on_change([](auto) {}), std::function<void()>()) { return [one] { one ? one->on_change([one](auto) { evil(one); }) : void(); }; }
static std::function<void()> replaces(const Ref<Button> &one) { return [one] { one ? one->on_press([one] { evil(one); }) : void(); }; }
static std::function<void()> replaces(const Ref<Keypad> &one) { return [one] { one ? one->on_done([one](const std::string &) { evil(one); }) : void(); }; }
static std::function<void()> replaces(const Ref<PinPad> &one) { return [one] { one ? one->wrong() : void(); }; }
static std::function<void()> replaces(const Ref<Wheel> &one) { return [one] { one ? one->set_count(roll(9)) : void(); }; }
static std::function<void()> replaces(const Ref<List> &one) { return [one] { one ? one->set_count(roll(4)) : void(); }; }
static std::function<void()> replaces(const Ref<Tree> &one) { return [one] { one ? one->set_nodes({{.label = "One"}, {.label = "Two", .parent = "one"}}) : void(); }; }
static std::function<void()> replaces(const Ref<PianoRoll> &one) { return [one] { one ? one->set_notes({{"", 60, 1, 1}}) : void(); }; }
static std::function<void()> replaces(const Ref<XyField> &one) { return [one] { one ? one->set_targets({{.label = "One"}, {.label = "Two"}}) : void(); }; }
static std::function<void()> replaces(const Ref<XyzSurface> &one) { return [one] { one ? roll(2) ? one->set_mode(static_cast<SurfaceMode>(roll(4))) : one->set_pads({{.label = "One"}}) : void(); }; }
static std::function<void()> replaces(const Ref<CardHand> &one) { return [one] { one ? one->set_cards({{"x", "QH"}, {"y", "9S"}}) : void(); }; }
static std::function<void()> replaces(const Ref<CardPile> &one) { return [one] { one ? one->set(roll(9), "QH", roll(2)) : void(); }; }
static std::function<void()> replaces(const Ref<Envelope> &one) { return [one] { one ? one->set_stages(envelopes::ad(5, 50)) : void(); }; }
static std::function<void()> replaces(const Ref<ClipGrid> &one) { return [one] { one ? one->set_names({{"a", "A"}}, {{"b", "B"}}) : void(); }; }
static std::function<void()> replaces(const Ref<CellGrid> &one) { return [one] { one ? one->set_names({{"a", "A"}}, {{"b", "B"}}) : void(); }; }
static std::function<void()> replaces(const Ref<Select> &one) { return [one] { one ? one->set_choices({{"x", "X"}}) : void(); }; }
static std::function<void()> replaces(const Ref<TagField> &one) { return [one] { one ? one->hold_value("one, two") : void(); }; }
static std::function<void()> replaces(const Ref<ReorderList> &one) { return [one] { one ? one->set_items({{"x", "X"}, {"y", "Y"}}) : void(); }; }
static std::function<void()> replaces(const Ref<TransferList> &one) { return [one] { one ? one->set_items({{"x", "X"}}) : void(); }; }
template <class T, class = std::enable_if_t<std::is_base_of_v<LetterField, T>>> static std::function<void()> replaces(const Ref<T> &one, int = 0) { return [one] { one ? one->hold_value("ab") : void(); }; }

template <class T> static Ref<T> kept(const Me &me, const Ref<T> &one)
{
    me->first = one;
    me->second = replaces(one);
    all.push_back(one);
    if constexpr (std::is_same_v<MpeKeys, T>) {
        keybeds.push_back(one);
    }
    if constexpr (std::is_same_v<XyzSurface, T>) {
        surfaces.push_back(one);
    }
    if constexpr (std::is_base_of_v<Field, T>) {
        fields.push_back(one);
        if constexpr (std::is_base_of_v<LetterField, T>) {
            me->second = [one] { one ? one->hold_value("ab") : void(); };
        }
    }
    return one;
}

#define WITH_CALLBACKS(X) \
    X(cell, CellOptions) X(cell_grid, CellGridOptions) X(line_chart, LineChartOptions) X(bar_chart, BarChartOptions) X(tabs, TabsOptions) X(carousel, CarouselOptions) X(wheel, WheelOptions) X(select, SelectOptions) X(radial, RadialOptions) X(accordion, AccordionOptions) \
    X(color_field, ColorFieldOptions) X(alpha_slider, AlphaSliderOptions) X(channels, ChannelsOptions) X(swatches, SwatchesOptions) X(color_well, ColorWellOptions) X(hold_to_confirm, HoldToConfirmOptions) X(slide_to_confirm, SlideToConfirmOptions) X(read_first, ReadFirstOptions) \
    X(button, ButtonOptions) X(segmented, SegmentedOptions) X(radio, RadioOptions) X(toggle, SwitchOptions) X(checkbox, CheckboxOptions) X(chip, ChipOptions) X(weekdays, WeekdaysOptions) X(date_picker, DatePickerOptions) X(card, CardOptions) X(row, RowOptions) X(alert, AlertOptions) X(empty, EmptyOptions) \
    X(keyboard, KeyboardOptions) X(text_field, TextFieldOptions) X(secret_field, SecretFieldOptions) X(unseen_field, UnseenFieldOptions) X(search_field, SearchFieldOptions) X(code_field, CodeFieldOptions) X(hex_field, HexFieldOptions) X(gradient_field, GradientFieldOptions) X(note_field, NoteFieldOptions) X(mixer_strip, MixerStripOptions) \
    X(stereo_meter, StereoMeterOptions) X(pad, PadOptions) X(reorder_list, ReorderListOptions) X(pager, PagerOptions) X(bottom_bar, BottomBarOptions) X(scale, ScaleOptions) X(ipv4_field, Ipv4Options) X(ipv6_field, Ipv6Options) X(prefix_field, PrefixOptions) X(mask_field, MaskOptions) X(cidr_field, CidrOptions) \
    X(port_field, PortOptions) X(mac_field, MacOptions) X(host_field, HostOptions) X(network_row, NetworkRowOptions) X(level, LevelOptions) X(compass, CompassOptions) X(axes, AxesOptions) X(keypad, KeypadOptions) X(time_picker, TimeOptions) X(color_picker, ColorOptions) X(calendar, CalendarOptions) X(tree, TreeOptions) \
    X(transfer_list, TransferListOptions) X(tag_field, TagFieldOptions) X(combo_box, ComboBoxOptions) X(stepper, StepperOptions) X(pin_pad, PinPadOptions) X(keys, KeysOptions) X(step_sequencer, StepSequencerOptions) X(piano_roll, PianoRollOptions) X(clip_grid, ClipGridOptions) X(scale_chooser, ScaleChooserOptions) \
    X(power_meter, PowerMeterOptions) X(envelope, EnvelopeOptions) X(waveform, WaveformOptions) X(slider, SliderOptions) X(fader, FaderOptions) X(range_slider, RangeSliderOptions) X(dial, DialOptions) X(number, NumberOptions) X(rating, RatingOptions) X(altimeter, AltimeterOptions) X(air_quality, AirQualityOptions) \
    X(date_field, DateFieldOptions) X(date_range, DateRangeOptions) X(duration_field, DurationFieldOptions) X(time_field, TimeFieldOptions) X(countdown, CountdownOptions) X(mpe_keys, MpeKeysOptions) X(xy_field, XyFieldOptions) X(xyz_surface, XyzSurfaceOptions) X(playing_card, PlayingCardOptions) X(card_hand, CardHandOptions) X(card_pile, CardPileOptions) X(transport, TransportOptions) X(now_playing, NowPlayingOptions) X(menu, MenuOptions)

#define MEAN_ONE(name, Options) \
    static auto mean_##name(lv_obj_t *in, Options o) \
    { \
        const Me me = std::make_shared<Me::element_type>(); \
        plant(me, o); \
        return kept(me, arx::name(in, std::move(o))); \
    }
WITH_CALLBACKS(MEAN_ONE)
static Ref<List> mean_list(lv_obj_t *in, ListOptions o)
{
    const Me me = std::make_shared<Me::element_type>();
    plant(me, o);
    return kept(me, arx::list(in, std::move(o)));
}
static Ref<List> mean_list(lv_obj_t *in, std::string title, std::vector<ListItem> items, std::function<void(int)>)
{
    ListOptions o;
    o.title = std::move(title), o.count = static_cast<int>(items.size());
    o.item = [items = std::move(items)](int i) { return items[static_cast<size_t>(i)]; };
    return mean_list(in, std::move(o));
}
static Ref<Breadcrumb> mean_breadcrumb(lv_obj_t *in, std::string label, std::vector<Choice> path, std::function<void(int)> told = {})
{
    const Me me = std::make_shared<Me::element_type>();
    mean(me, told);
    return kept(me, arx::breadcrumb(in, std::move(label), std::move(path), std::move(told)));
}
static Ref<Drawer> mean_drawer(Stage &on, DrawerOptions o)
{
    const Me me = std::make_shared<Me::element_type>();
    plant(me, o);
    const Ref<Drawer> one = arx::drawer(on, std::move(o));
    open_ones.push_back(one);
    return kept(me, one);
}
static Ref<Toast> mean_toast(Stage &on, ToastOptions o)
{
    const Me me = std::make_shared<Me::element_type>();
    plant(me, o);
    return kept(me, arx::toast(on, std::move(o)));
}

// The examples make these from here on
#define cell(...) mean_cell(__VA_ARGS__)
#define cell_grid(...) mean_cell_grid(__VA_ARGS__)
#define line_chart(...) mean_line_chart(__VA_ARGS__)
#define bar_chart(...) mean_bar_chart(__VA_ARGS__)
#define tabs(...) mean_tabs(__VA_ARGS__)
#define carousel(...) mean_carousel(__VA_ARGS__)
#define wheel(...) mean_wheel(__VA_ARGS__)
#define select(...) mean_select(__VA_ARGS__)
#define radial(...) mean_radial(__VA_ARGS__)
#define accordion(...) mean_accordion(__VA_ARGS__)
#define color_field(...) mean_color_field(__VA_ARGS__)
#define alpha_slider(...) mean_alpha_slider(__VA_ARGS__)
#define channels(...) mean_channels(__VA_ARGS__)
#define swatches(...) mean_swatches(__VA_ARGS__)
#define color_well(...) mean_color_well(__VA_ARGS__)
#define hold_to_confirm(...) mean_hold_to_confirm(__VA_ARGS__)
#define slide_to_confirm(...) mean_slide_to_confirm(__VA_ARGS__)
#define read_first(...) mean_read_first(__VA_ARGS__)
#define button(...) mean_button(__VA_ARGS__)
#define segmented(...) mean_segmented(__VA_ARGS__)
#define radio(...) mean_radio(__VA_ARGS__)
#define toggle(...) mean_toggle(__VA_ARGS__)
#define checkbox(...) mean_checkbox(__VA_ARGS__)
#define chip(...) mean_chip(__VA_ARGS__)
#define weekdays(...) mean_weekdays(__VA_ARGS__)
#define date_picker(...) mean_date_picker(__VA_ARGS__)
#define card(...) mean_card(__VA_ARGS__)
#define row(...) mean_row(__VA_ARGS__)
#define alert(...) mean_alert(__VA_ARGS__)
#define empty(...) mean_empty(__VA_ARGS__)
#define keyboard(...) mean_keyboard(__VA_ARGS__)
#define text_field(...) mean_text_field(__VA_ARGS__)
#define secret_field(...) mean_secret_field(__VA_ARGS__)
#define unseen_field(...) mean_unseen_field(__VA_ARGS__)
#define search_field(...) mean_search_field(__VA_ARGS__)
#define code_field(...) mean_code_field(__VA_ARGS__)
#define hex_field(...) mean_hex_field(__VA_ARGS__)
#define gradient_field(...) mean_gradient_field(__VA_ARGS__)
#define note_field(...) mean_note_field(__VA_ARGS__)
#define mixer_strip(...) mean_mixer_strip(__VA_ARGS__)
#define stereo_meter(...) mean_stereo_meter(__VA_ARGS__)
#define pad(...) mean_pad(__VA_ARGS__)
#define reorder_list(...) mean_reorder_list(__VA_ARGS__)
#define pager(...) mean_pager(__VA_ARGS__)
#define bottom_bar(...) mean_bottom_bar(__VA_ARGS__)
#define scale(...) mean_scale(__VA_ARGS__)
#define ipv4_field(...) mean_ipv4_field(__VA_ARGS__)
#define ipv6_field(...) mean_ipv6_field(__VA_ARGS__)
#define prefix_field(...) mean_prefix_field(__VA_ARGS__)
#define mask_field(...) mean_mask_field(__VA_ARGS__)
#define cidr_field(...) mean_cidr_field(__VA_ARGS__)
#define port_field(...) mean_port_field(__VA_ARGS__)
#define mac_field(...) mean_mac_field(__VA_ARGS__)
#define host_field(...) mean_host_field(__VA_ARGS__)
#define network_row(...) mean_network_row(__VA_ARGS__)
#define level(...) mean_level(__VA_ARGS__)
#define compass(...) mean_compass(__VA_ARGS__)
#define axes(...) mean_axes(__VA_ARGS__)
#define keypad(...) mean_keypad(__VA_ARGS__)
#define time_picker(...) mean_time_picker(__VA_ARGS__)
#define color_picker(...) mean_color_picker(__VA_ARGS__)
#define calendar(...) mean_calendar(__VA_ARGS__)
#define tree(...) mean_tree(__VA_ARGS__)
#define transfer_list(...) mean_transfer_list(__VA_ARGS__)
#define tag_field(...) mean_tag_field(__VA_ARGS__)
#define combo_box(...) mean_combo_box(__VA_ARGS__)
#define stepper(...) mean_stepper(__VA_ARGS__)
#define pin_pad(...) mean_pin_pad(__VA_ARGS__)
#define keys(...) mean_keys(__VA_ARGS__)
#define step_sequencer(...) mean_step_sequencer(__VA_ARGS__)
#define piano_roll(...) mean_piano_roll(__VA_ARGS__)
#define clip_grid(...) mean_clip_grid(__VA_ARGS__)
#define scale_chooser(...) mean_scale_chooser(__VA_ARGS__)
#define power_meter(...) mean_power_meter(__VA_ARGS__)
#define envelope(...) mean_envelope(__VA_ARGS__)
#define waveform(...) mean_waveform(__VA_ARGS__)
#define slider(...) mean_slider(__VA_ARGS__)
#define fader(...) mean_fader(__VA_ARGS__)
#define range_slider(...) mean_range_slider(__VA_ARGS__)
#define dial(...) mean_dial(__VA_ARGS__)
#define number(...) mean_number(__VA_ARGS__)
#define rating(...) mean_rating(__VA_ARGS__)
#define altimeter(...) mean_altimeter(__VA_ARGS__)
#define air_quality(...) mean_air_quality(__VA_ARGS__)
#define date_field(...) mean_date_field(__VA_ARGS__)
#define date_range(...) mean_date_range(__VA_ARGS__)
#define duration_field(...) mean_duration_field(__VA_ARGS__)
#define time_field(...) mean_time_field(__VA_ARGS__)
#define countdown(...) mean_countdown(__VA_ARGS__)
#define mpe_keys(...) mean_mpe_keys(__VA_ARGS__)
#define xy_field(...) mean_xy_field(__VA_ARGS__)
#define xyz_surface(...) mean_xyz_surface(__VA_ARGS__)
#define playing_card(...) mean_playing_card(__VA_ARGS__)
#define card_hand(...) mean_card_hand(__VA_ARGS__)
#define card_pile(...) mean_card_pile(__VA_ARGS__)
#define transport(...) mean_transport(__VA_ARGS__)
#define now_playing(...) mean_now_playing(__VA_ARGS__)
#define menu(...) mean_menu(__VA_ARGS__)
#define list(...) mean_list(__VA_ARGS__)
#define breadcrumb(...) mean_breadcrumb(__VA_ARGS__)
#define drawer(...) mean_drawer(__VA_ARGS__)
#define toast(...) mean_toast(__VA_ARGS__)
#include "specimens.hpp"
#undef list
#undef empty
#undef row
#undef fader

// --- Hands, and others --------------------------------------------------------------------------------------------

static void make_once(const Specimen &one)
{
    all.clear(), fields.clear(), open_ones.clear(), keybeds.clear(), surfaces.clear();
    sim::down = false;
    new_screen();
    const Metrics metrics = Metrics::of(466, 466, true);
    stage = Stage::create(root, {Skins::at(roll(Skins::COUNT)), roll(5) ? metrics : metrics.without_dial(), *fonts, {}});
    stage->mouse(roll(5) ? nullptr : lv_indev_get_next(nullptr));
    depth = 99;                                         // Nothing is mean while it is made
    one.show(root, *stage);
    depth = 0;
    // What lets go calls back, whatever the dial or the finger is for
    const Me me = std::make_shared<Me::element_type>();
    FaderOptions spring;
    spring.label = "Spring", spring.min = -100, spring.max = 100, spring.length = 60, spring.sprung = true, spring.width = 40;
    plant(me, spring);
    const Ref<Fader> bends = kept(me, arx::fader(root, std::move(spring)));
    lv_obj_add_flag(bends->obj(), LV_OBJ_FLAG_FLOATING);
    lv_obj_align(bends->obj(), LV_ALIGN_LEFT_MID, 8, 0);
    if (roll(3) == 0) {
        stage->focus(bends.get(), 0, true), stage->turn(3);
    }
}

static void make(const Specimen &one)
{
    do {
        make_once(one);
    } while (!stage);
}

static lv_point_t somewhere()
{
    if (!all.empty() && roll(4)) {
        const Ref<Component> one = all[static_cast<size_t>(roll(static_cast<int>(all.size())))];
        if (one && one->obj()) {
            lv_obj_update_layout(root);
            lv_area_t area;
            lv_obj_get_coords(one->obj(), &area);
            const Box box = one->stops() ? one->stop_box(roll(one->stops())) : Box{0, 0, lv_area_get_width(&area), lv_area_get_height(&area)};
            return {area.x1 + box.x + roll(LV_MAX(1, box.w)), area.y1 + box.y + roll(LV_MAX(1, box.h))};
        }
    }
    return {roll(466), roll(466)};
}

static Operation nonsense(const Affordance &one)
{
    Operation to;
    to.op = static_cast<Op>(roll(10));
    to.delta = roll(3) ? Whole(roll(9) - 4) : Whole(static_cast<double>(NAN));
    if (roll(3)) {
        static const float values[] = {0, 1, 0.5f, 50, -3, 1e30f, NAN, INFINITY};
        to.value = values[roll(8)];
    }
    if (roll(4) == 0) {
        to.at = Whole(roll(300) - 20);
    }
    to.index = roll(6) - 1;
    if (!one.items.empty() && roll(2)) {
        to.option = one.items[static_cast<size_t>(roll(static_cast<int>(one.items.size())))].id;
    } else if (roll(4) == 0) {
        static const char *const texts[] = {"x", "12", "#ff0000", "2026-12-24", "192.168.0.1", "C#3", "1:30", "\xC3\xA9\xC3\xA9"};
        to.option = texts[roll(8)];
    }
    if (roll(2)) {
        to.on = roll(2) == 0;
    }
    to.key = to.op == Op::Confirm || roll(3) == 0 ? stage->registry().key() : "";
    return to;
}

// A platform with many fingers, some of which nobody hears the end of
template <class T> static void many_fingers(const Ref<T> &one)
{
    static const float strange[] = {NAN, INFINITY, -3, 7};
    const auto share = [&] { return roll(12) ? static_cast<float>(roll(101)) / 100 : strange[roll(4)]; };
    Finger finger;
    finger.id = roll(5), finger.x = share(), finger.y = share();
    if (roll(2)) {
        finger.pressure = share();
    }
    if (roll(2)) {
        finger.speed = share();
    }
    switch (roll(4)) {
    case 0:
    case 1: one->finger_down(finger); break;
    case 2: one->finger_move(finger); break;
    default: one->finger_up(finger.id, finger.speed); break;
    }
}

static void step()
{
    const int what = roll(25);
    note(std::to_string(what));
    switch (what) {
    case 0:
    case 1:
    case 2: stage->turn(roll(7) - 3); break;
    case 3:
    case 4: stage->press(); break;
    case 5: stage->press_down(); break;
    case 6: stage->press_up(); break;
    case 22:
        for (int i = 0; i < 4; i++) {
            const Ref<MpeKeys> keybed = keybeds.empty() ? Ref<MpeKeys>() : keybeds[static_cast<size_t>(roll(static_cast<int>(keybeds.size())))];
            const Ref<XyzSurface> surface = surfaces.empty() ? Ref<XyzSurface>() : surfaces[static_cast<size_t>(roll(static_cast<int>(surfaces.size())))];
            keybed ? many_fingers(keybed) : void();
            surface ? many_fingers(surface) : void();
        }
        break;
    case 21:
        if (!all.empty()) {                             // Who has only a click
            if (const Ref<Component> one = all[static_cast<size_t>(roll(static_cast<int>(all.size())))]) {
                stage->click(*one, roll(one->stops() + 1));
            }
        }
        break;
    case 7: stage->back(); break;
    case 24:                                            // Parts that nobody can change now, and some that aren't there. Maybe while a finger is on one
        if (const Ref<Component> one = all.empty() ? Ref<Component>() : all[static_cast<size_t>(roll(static_cast<int>(all.size())))]) {
            static const char *const parts[] = {"low", "high", "x", "y", "level", "pan", "solo", "tempo", "next", "amount", "hour", "minute", "monday", "red", "hue", "saturation", "attack", "attack-level", "sustain", "nothing"};
            std::vector<DisabledPart> off;
            for (int i = roll(6); i > 0; i--) {
                off.push_back({parts[roll(20)], roll(2) ? "Not now" : ""});
            }
            one->set_disabled_parts(std::move(off));
            one->set_marked_part(parts[roll(20)], roll(2));
            std::vector<PartName> names;
            for (int i = roll(4); i > 0; i--) {
                names.push_back({parts[roll(20)], roll(2) ? "Halten" : "", roll(2) ? "H" : ""});
            }
            one->set_part_names(std::move(names));
        }
        break;
    case 8:
    case 9:
    case 10: sim::finger = somewhere(), sim::finger = {LV_CLAMP(0, sim::finger.x, 465), LV_CLAMP(0, sim::finger.y, 465)}, sim::down = true, sim::run(40); break;
    case 11:
    case 12:
        for (int i = 0; i < 5; i++) {
            sim::finger = {LV_CLAMP(0, sim::finger.x + roll(80) - 40, 465), LV_CLAMP(0, sim::finger.y + roll(80) - 40, 465)};
            sim::run(35);
        }
        break;
    case 13:
    case 14: sim::down = false, sim::run(40); break;
    case 15:
    case 16: {
        const std::vector<Affordance> there = stage->registry().list();
        if (!there.empty()) {
            const Affordance &one = there[static_cast<size_t>(roll(static_cast<int>(there.size())))];
            const Operation to = nonsense(one);
            note(one.id);
            stage->registry().operate(one.id, to);
        }
        break;
    }
    case 17:
        if (!fields.empty()) {
            if (const Ref<Field> one = fields[static_cast<size_t>(roll(static_cast<int>(fields.size())))]) {
                static const char *const letters[] = {"1", "a", ".", "9", ":", ",", "f", "-"};
                const int how = roll(5);
                how == 4 ? void(stage->enter()) : how == 0 ? one->erase() : how == 1 ? one->paste(roll(2) ? "12" : "192.168.7.7") : one->enter(letters[roll(8)]);
            }
        }
        break;
    case 18: evil(all.empty() ? Ref<Component>() : all[static_cast<size_t>(roll(static_cast<int>(all.size())))]); break;
    case 19:                                            // It can be used again
        for (const Ref<Component> &one : std::vector<Ref<Component>>(all)) {
            if (one && one->obj() && stage) {
                one->set_enabled(true), one->set_hidden(false);
                lv_obj_remove_flag(lv_obj_get_parent(one->obj()), LV_OBJ_FLAG_HIDDEN);
            }
        }
        break;
    case 20: sim::run(roll(10) ? 300 : 9000); break;
    default: stage->tapped_beside(); break;
    }
}

static int wrong(const Specimen &one, const char *what)
{
    printf("fuzz: %s: %s\n%s\n", one.name, what, done.substr(done.size() > 600 ? done.size() - 600 : 0).c_str());
    return 1;
}

static int failures;

// What a stage says of itself
static void look(const Specimen &one)
{
    Component *focus = stage->focused();
    if (focus && (!focus->obj() || !stage->on_top(*focus))) {
        failures += wrong(one, "the dial is on something that is gone or covered");
    }
    if (stage->held() && (!focus || !focus->can_be_used())) {
        sim::run(5);                                    // What LVGL alone has hidden is seen in its next round, or with the next thing that is done
        if (stage && stage->held() && !stage->focused()->can_be_used()) {
            stage->tapped_beside();
            if (stage && stage->held() && !stage->focused()->can_be_used()) {
                failures += wrong(one, "something is held that can't be used");
            }
        }
    }
    if (!stage) {
        return;
    }
    std::set<std::string> ids;
    for (const Affordance &there : stage->registry().list()) {
        if (!ids.insert(there.id).second) {
            failures += wrong(one, (there.id + " is there twice").c_str());
        }
        if (there.id.size() > 64) {
            failures += wrong(one, (there.id + " is longer than 64").c_str());
        }
        if (there.kind == Kind::Range && !(std::isfinite(there.value) && there.value >= there.min - 1e-3f * std::fabs(there.min) && there.value <= there.max + 1e-3f * std::fabs(there.max))) {
            failures += wrong(one, (there.id + " is beyond its ends").c_str());
        }
    }
}

static const char *now_name = "";
static unsigned now_seed;

int main(int count, char **arguments)
{
    if (count < 2) {
        fprintf(stderr, "fuzz <font> [<steps for each> [<seed> [<name>]]]\n");
        return 2;
    }
    const int steps = count > 2 ? atoi(arguments[2]) : 25;
    const unsigned seed = count > 3 ? static_cast<unsigned>(atoi(arguments[3])) : 1;
    const char *only = count > 4 ? arguments[4] : nullptr;
    // Whatever ends this, a sanitizer too: say with what it comes again
    std::signal(SIGABRT, [](int) {
        char text[200];
        const int size = snprintf(text, sizeof(text), "\nfuzz: %s, seed %u. Did last: ", now_name, now_seed);
        const size_t from = done.size() > 500 ? done.size() - 500 : 0;
        (void)!write(1, text, static_cast<size_t>(size)), (void)!write(1, done.data() + from, done.size() - from), (void)!write(1, "\n", 1);
        _exit(134);
    });
    sim::start(466, 466, arguments[1]);
    static const Fonts loaded(sim::font(20), sim::font(26), sim::font(34), sim::font(64));
    fonts = &loaded;
    long made = 0, did = 0;
    for (const Specimen &one : specimens()) {
        if (only && strcmp(only, one.name)) {
            continue;
        }
        now_name = one.name, now_seed = seed;
        unsigned mixed = seed;
        for (const char *letter = one.name; *letter; letter++) {
            mixed = mixed * 31 + static_cast<unsigned char>(*letter);
        }
        dice.seed(mixed);
        done.clear();
        make(one), made++;
        for (int i = 0; i < steps; i++, did++) {
            if (!stage || all.empty()) {
                make(one), made++;
            }
            step();
            if (roll(3) == 0) {
                sim::run(static_cast<uint32_t>(roll(4)) * 20 + 5);
            }
            if (stage) {
                look(one);
            }
            all.erase(std::remove_if(all.begin(), all.end(), [](const Ref<Component> &gone) { return !gone; }), all.end());
        }
        depth = 99;                                     // Everything goes, and then nothing may be left that began
        sim::down = false, new_screen(), sim::run(100);
        if (std::exchange(begun, 0) != std::exchange(ended, 0)) {
            failures += wrong(one, "something began and didn't end, or ended twice");
        }
        depth = 0;
    }
    printf("fuzz: %ld steps with %ld screens of examples, %ld callbacks did something, %d things wrong\n", did, made, evils, failures);
    return failures ? 1 : 0;
}
