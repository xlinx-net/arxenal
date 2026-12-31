#pragma once

// The pages of the catalogue, and what each says. Included by export_catalogue.cpp

struct PageOf {
    const char *name, *title;
    std::function<void(Recorder &, Stage &)> fill;
    // What is done before the document is taken, as JSON and as code
    std::string after{};
    std::function<void(Recorder &, Stage &)> then{};
    std::vector<DocumentGroup> groups{};        // The sections that the document is to have
};

static void lamp(Recorder &r, Stage &)
{
    r.page({.title = "Lamp"}, [&] {
        r.add(SwitchOptions{.label = "On", .on = true, .width = FILL, .on_change = NOTHING});
        r.add(SliderOptions{.label = "Brightness", .value = 60, .unit = "%", .on_change = NOTHING});
        r.add(SelectOptions{.label = "Scene", .choices = {{"", "Reading"}, {"", "Movie night"}, {"off", "Nothing"}}, .chosen = 1, .on_change = NOTHING});
        r.add(ButtonOptions{.label = "Save", .primary = true, .on_press = NOTHING});
    });
}

static void songs(Recorder &r, bool wanted)
{
    const Ref<List> all = r.add(ListOptions{.title = "Songs", .focused = 1, .on_pick = NOTHING, .on_focus = NOTHING},
                                {{.label = "Intro", .detail = "The Lanterns"}, {.label = "Night Drive", .detail = "The Lanterns", .icon = &icons::music, .chosen = true}, {.label = "Intro", .detail = "Ada Byron"}, {.id = "x7", .label = "Harbour", .detail = "Ada Byron", .tone = Tone::Danger}});
    r.add(SearchFieldOptions{.label = "Find", .value = wanted ? "ada" : "", .list = all, .width = 270, .on_change = NOTHING});
}

// A small synthesizer from the kit's components alone: two oscillators, a filter, two envelopes, an LFO, a matrix, a mixer, keys and a transport
static void synth(Recorder &r, Stage &)
{
    const std::vector<Said> shapes = {{0, "Sine"}, {1, "Triangle"}, {2, "Saw"}, {3, "Square"}};
    const std::vector<Mark> each = {{0}, {1}, {2}, {3}};
    const std::vector<int> scale = musical::notes_of(9, *musical::mode_named("minor"));
    r.page({.title = "Synth"}, [&] {
        r.add(TransportOptions{.id = "song", .playing = true, .on_play = NOTHING, .on_stop = NOTHING, .loop = true, .on_record = NOTHING, .on_loop = NOTHING, .on_metronome = NOTHING, .tempo = 112, .on_tempo = NOTHING, .clock = [] { return static_cast<int64_t>(0); }, .position = 4440, .loop_from = 0, .loop_to = 7680, .on_loop_ends = NOTHING});
        r.section("Oscillators");
        for (const auto &[name, shape, tune] : {std::tuple("Osc 1", WaveShape::Saw, 0.0f), std::tuple("Osc 2", WaveShape::Square, -12.0f)}) {
            r.add(CardOptions{.title = name}, [&] {
                r.add(WaveformOptions{.id = make_id(name) + "-wave", .shape = shape, .height = 70});
                r.add(DialOptions{.label = "Shape", .id = make_id(name) + "-shape", .value = shape == WaveShape::Saw ? 2.0f : 3.0f, .max = 3, .size = 130, .endless = true, .fill = FillFrom::None, .on_change = NOTHING, .marks = each, .says = shapes});
                r.add(SliderOptions{.label = "Tune", .id = make_id(name) + "-tune", .value = tune, .min = -24, .max = 24, .unit = "st", .on_change = NOTHING, .marks = {{-12}, {0, "0"}, {12}}, .default_value = 0});
            });
        }
        r.section("Filter");
        r.add(SliderOptions{.label = "Cutoff", .value = 1200, .min = 20, .max = 20000, .unit = "Hz", .on_change = NOTHING, .marks = {{100, "100"}, {1000, "1k"}, {10000, "10k"}}, .scale = ScaleKind::Log, .default_value = 1000});
        r.add(SliderOptions{.label = "Resonance", .value = 30, .unit = "%", .on_change = NOTHING, .default_value = 0});
        r.add(EnvelopeOptions{.label = "Filter envelope", .stages = envelopes::adsr(5, 400, 0.3f, 600), .on_change = NOTHING});
        r.add(EnvelopeOptions{.label = "Loudness", .stages = envelopes::adsr(12, 250, 0.8f, 350), .tone = Tone::Success, .on_change = NOTHING});
        r.section("LFO");
        r.add(WaveformOptions{.label = "LFO", .shape = WaveShape::Triangle, .turns = 2, .playhead = 30, .height = 80});
        r.add(SliderOptions{.label = "Rate", .value = 2, .min = 0.1f, .max = 20, .step = 0.1f, .unit = "Hz", .on_change = NOTHING, .scale = ScaleKind::Log});
        r.add(CellGridOptions{.label = "Matrix", .rows = {{"", "LFO"}, {"", "Env"}, {"", "Wheel"}}, .columns = {{"", "Pitch"}, {"", "Cut"}, {"", "Pan"}}, .cells = {{"lfo", "pitch", true, 0.1f}, {"env", "cut", true, 0.7f}, {"wheel", "cut", false, -0.4f}}, .two_sided = true, .on_change = NOTHING, .on_amount = NOTHING});
        r.section("Mixer");
        r.add(MixerStripOptions{.label = "Osc 1", .id = "mix-1", .level = -6, .pan = -15, .left = -14, .right = -18, .on_level = NOTHING, .on_pan = NOTHING, .on_mute = NOTHING, .on_solo = NOTHING});
        r.add(MixerStripOptions{.label = "Osc 2", .id = "mix-2", .level = -12, .pan = 15, .left = -24, .right = -20, .on_level = NOTHING, .on_pan = NOTHING, .on_mute = NOTHING, .on_solo = NOTHING});
        r.add(StereoMeterOptions{.label = "Out", .left = -9, .right = -11, .peak_left = -4, .peak_right = -6, .correlation = 0.8f, .on_clear = NOTHING});
        r.section("Playing");
        r.add(ScaleChooserOptions{.label = "Scale", .root = 9, .mode = "minor", .on_change = NOTHING});
        r.add(FaderOptions{.label = "Bend", .value = 0, .min = -2, .max = 2, .step = 0.01f, .unit = "st", .length = 140, .fill = FillFrom::Zero, .sprung = true, .on_change = NOTHING, .marks = {{0}}});
        r.add(KeysOptions{.label = "Keys", .held = {57, 60, 64}, .highlight = scale, .on_note = NOTHING, .on_octave = NOTHING});
    });
}

static std::vector<PageOf> pages()
{
    static const std::vector<Choice> days = {{"", "Day"}, {"", "Week"}, {"", "Month"}};
    std::vector<PageOf> all;
    all.push_back({"lamp", "Lamp", lamp});
    all.push_back({"lamp_entered", "Lamp", lamp, R"([{"operate": {"id": "scene", "op": "focus"}, "gives": "done"}])", [](Recorder &, Stage &stage) { stage.registry().operate("scene", {.op = Op::Focus}); }});
    all.push_back({"settings", "Settings", [](Recorder &r, Stage &) {
        r.page({.title = "Settings"}, [&] {
            r.section("Network");
            r.add(RowOptions{.label = "Wi-Fi", .detail = "Connected", .icon = &icons::wifi, .trailing = Trailing::Chevron, .on_press = NOTHING});
            r.add(RowOptions{.label = "Address", .value = "192.168.1.7"});
            r.section("Screen", "2");
            r.add(RowOptions{.label = "Night light", .trailing = Trailing::Switch, .on = true, .on_change = NOTHING});
            r.add(RowOptions{.label = "Ada Byron", .avatar = "Ada Byron", .trailing = Trailing::Check, .on_change = NOTHING});
            r.add(CheckboxOptions{.label = "Turn off by itself", .on_change = NOTHING});
            r.add(SegmentedOptions{.label = "Units", .choices = {{"", "Metric"}, {"", "Imperial"}}, .chosen = 1, .on_change = NOTHING});
            r.add(RangeSliderOptions{.label = "Comfort", .low = 19, .high = 23.5f, .min = 10, .max = 30, .step = 0.5f, .unit = "\xC2\xB0", .on_change = NOTHING});
            r.add(MenuOptions{.label = "More", .items = {{.label = "Restart", .on_press = NOTHING}, {.label = "Reset all", .tone = Tone::Danger, .on_press = NOTHING, .id = "reset"}}});
        });
    }});
    all.push_back({"morning", "Morning", [](Recorder &r, Stage &) {
        r.page({.title = "Morning"}, [&] {
            r.add(StatOptions{.label = "Outside", .value = "7", .unit = "\xC2\xB0", .change = "+2", .change_tone = Tone::Warning, .icon = &icons::sun});
            r.add(AlertOptions{.title = "Rain at noon", .text = "Take a coat.", .can_close = true, .on_close = NOTHING});
            r.add(TimeOptions{.label = "Wake up", .hour = 6, .minute = 45, .step = 5, .on_change = NOTHING});
            r.add(RadioOptions{.label = "Sound", .choices = {{"", "Birds"}, {"", "Radio"}, {"", "None"}}, .on_change = NOTHING});
            r.add(NumberOptions{.label = "Snooze", .value = 9, .min = 1, .max = 30, .on_change = NOTHING});
            r.add(SwitchOptions{.label = "Light", .on = true, .width = FILL, .on_change = NOTHING});
            r.add(SwitchOptions{.label = "Light", .width = FILL, .on_change = NOTHING});
            r.add(RatingOptions{.value = 4, .on_change = NOTHING});
            r.add(TransportOptions{.id = "radio", .playing = true, .on_next = NOTHING, .on_play = NOTHING});
        });
    }});
    all.push_back({"buttons", "Buttons", [](Recorder &r, Stage &) {
        r.page({.title = "Buttons"}, [&] {
            r.add(ButtonOptions{.label = "Start", .icon = &icons::play, .variant = Variant::Outline, .tone = Tone::Success, .size = Size::Large, .on_press = NOTHING});
            r.add(ButtonOptions{.label = "Saving", .on_press = NOTHING, .loading = true});
            r.add(ButtonOptions{.label = "Scan", .on_press = NOTHING, .disabled = true, .why_disabled = "The lid is open"});
            r.add(ButtonOptions{.label = "Back", .variant = Variant::Ghost, .on_press = NOTHING});
            r.add(ButtonOptions{.label = "Not here", .on_press = NOTHING, .hidden = true});
            r.icon_button(icons::heart, "Like", NOTHING);
            r.add(ChipOptions{.label = "Vegan", .icon = &icons::check, .on = true, .on_change = NOTHING});
            r.add(SliderOptions{.label = "Volume", .value = 30, .icon = &icons::speaker, .on_change = NOTHING, .disabled = true, .why_disabled = "Muted"});
            r.add(SwitchOptions{.id = "pump", .shows_label = false, .on_change = NOTHING, .disabled = true});
        });
    }});
    all.push_back({"values", "Values", [](Recorder &r, Stage &) {
        r.page({.title = "Values"}, [&] {
            r.add(DialOptions{.label = "Heating", .value = 21.5f, .min = 5, .max = 30, .step = 0.5f, .unit = "\xC2\xB0", .icon = &icons::flame, .size = 240, .on_change = NOTHING});
            r.add(SliderOptions{.id = "light", .value = 400, .on_change = NOTHING});
            r.add(ProgressOptions{.label = "Copying", .value = 0.4f, .tone = Tone::Success});
            r.add(ProgressRingOptions{.value = 0.72f, .text = "2:10", .size = 120});
            r.add(GaugeOptions{.label = "Pressure", .value = 1.9f, .max = 4, .step = 0.1f, .unit = "bar", .bands = {{1, Tone::Warning}, {2.5f, Tone::Success}, {4, Tone::Danger}}, .size = 200});
            r.spinner(Size::Large);
            r.skeleton(SkeletonShape::Circle, NATURAL, 72);
            r.add(SparklineOptions{.values = {3, 5, 4, 8, 6, 9}, .bars = true});
        });
    }});
    all.push_back({"showing", "Showing", [](Recorder &r, Stage &) {
        r.page({.title = "Showing", .gap = 8}, [&] {
            r.add(BadgeOptions{.text = "New", .tone = Tone::Success, .variant = Variant::Soft});
            r.add(AvatarOptions{.name = "Ada Byron", .size = Size::Large, .dot = true});
            r.divider("or");
            r.add(TextOptions{.text = "It will rain from four.", .muted = true, .align = Align::Left, .max_lines = 2});
            r.add(EmptyOptions{.icon = &icons::bell, .title = "All quiet", .text = "Messages show up here."});
            r.timeline({{.title = "Ordered", .detail = "In Berlin", .time = "9:12"}, {.title = "On its way", .done = false}});
            r.steps({"Account", "Address", "Pay"}, 1);
            r.breadcrumb("Where", {{"home", "Home", &icons::home}, {"", "Music"}, {"", "Jazz"}}, NOTHING);
            r.add(TableOptions{.head = {"Day", "High"}, .rows = {{"Mon", "21"}, {"Tue", "19"}}, .align = {Align::Left, Align::Right}});
            r.dots(5, 2);
        });
    }});
    all.push_back({"cards", "Cards", [](Recorder &r, Stage &) {
        r.page({.title = "Cards"}, [&] {
            r.add(CardOptions{.title = "Living room", .gap = 0}, [&] {
                r.add(SwitchOptions{.label = "Lights", .width = FILL, .on_change = NOTHING});
                r.add(CardOptions{.text = "A card on a card."}, [&] { r.add(SliderOptions{.label = "Heat", .value = 20, .on_change = NOTHING}); });
            });
            r.add(CardOptions{.title = "Kitchen", .text = "Two lights are on.", .icon = &icons::bulb, .on_press = NOTHING});
            r.add(AccordionOptions{.label = "Filter", .open = true, .on_change = NOTHING}, [&] { r.add(ButtonOptions{.label = "Rinsed", .on_press = NOTHING}); });
            r.add(AccordionOptions{.label = "Water", .icon = &icons::drop, .on_change = NOTHING}, [&] { r.add(ButtonOptions{.label = "Filled", .on_press = NOTHING}); });
            r.add(AccordionOptions{.label = "Beans", .text = "About two days."});
            r.add(CarouselOptions{.label = "Rooms", .height = 160, .on_change = NOTHING, .chosen = 1},
                  {{"Hall", [&] { r.add(StatOptions{.label = "Hall", .value = "19"}); }}, {"Attic", [&] { r.add(ButtonOptions{.label = "Air it", .on_press = NOTHING}); }}, {"Hall", {}}});
        });
    }});
    all.push_back({"choices", "Choices", [](Recorder &r, Stage &) {
        r.page({.title = "Choices"}, [&] {
            r.add(TabsOptions{.label = "Period", .choices = days, .chosen = 2, .on_change = NOTHING});
            r.add(SegmentedOptions{.label = "Mode", .choices = {{"heat", "", &icons::flame}, {"cool", "", &icons::snow}}, .size = Size::Small, .on_change = NOTHING});
            r.add(WheelOptions{.label = "Brew", .items = {"Filter", "Espresso", "Lungo"}, .chosen = 1, .on_change = NOTHING});
            r.add(SelectOptions{.label = "Output", .choices = {{"", "Speaker"}, {"", "Speaker"}}, .chosen = -1, .hint = "Pick one", .on_change = NOTHING});
            r.add(MenuOptions{.icon = &icons::more, .items = {{.label = "Share", .icon = &icons::share, .on_press = NOTHING}}});
            r.add(RadialOptions{.label = "Fan", .items = {{.label = "Off", .icon = &icons::power}, {.label = "On", .icon = &icons::refresh, .chosen = true}}, .size = 240, .on_pick = NOTHING});
        });
    }});
    all.push_back({"songs", "Songs", [](Recorder &r, Stage &) { songs(r, false); }});
    all.push_back({"songs_found", "Songs", [](Recorder &r, Stage &) { songs(r, true); }});
    const auto behind = [](Recorder &r) { return r.page({.title = "Behind"}, [&] { r.add(ButtonOptions{.label = "Under", .on_press = NOTHING}); }); };
    all.push_back({"dialog_open", "Dialog", [behind](Recorder &r, Stage &) {
        behind(r);
        r.add(DialogOptions{.title = "Delete it?", .text = "It is gone from everywhere.", .icon = &icons::trash, .tone = Tone::Danger, .buttons = {{.label = "Keep"}, {.label = "Delete", .tone = Tone::Danger, .on_press = NOTHING}}, .on_closed = NOTHING});
    }});
    all.push_back({"dialog_stays", "Dialog", [behind](Recorder &r, Stage &) {
        behind(r);
        r.add(DialogOptions{.title = "Terms", .buttons = {{.label = "Back", .on_press = NOTHING}, {.label = "Agree", .on_press = NOTHING}}, .can_leave = false});
    }});
    all.push_back({"sheet_open", "Sheet", [behind](Recorder &r, Stage &) {
        behind(r);
        r.add(SheetOptions{.title = "Lamp", .centered = true, .on_closed = NOTHING}, [&] {
            r.add(SliderOptions{.label = "Bright", .value = 60, .on_change = NOTHING});
            r.add(SwitchOptions{.label = "Follow the sun", .on_change = NOTHING});
        });
    }});
    all.push_back({"popover_open", "Popover", [behind](Recorder &r, Stage &) {
        behind(r);
        r.popover(*r.find("under"), [&] { r.add(SliderOptions{.label = "Inside", .value = 30, .on_change = NOTHING}); });
    }});
    all.push_back({"menu_open", "Menu", [](Recorder &r, Stage &) {
        r.page({}, [&] { r.add(MenuOptions{.label = "More", .items = {{.label = "Share", .on_press = NOTHING}, {.label = "Delete", .on_press = NOTHING}}}); });
    }, R"([{"operate": {"id": "more", "op": "invoke"}, "gives": "done"}])", [](Recorder &, Stage &stage) { stage.registry().operate("more", {}); }});
    all.push_back({"radial_open", "Radial", [](Recorder &r, Stage &) {
        r.page({}, [&] { r.add(MenuOptions{.label = "Mode", .items = {{.label = "Heat", .icon = &icons::flame, .on_press = NOTHING}, {.label = "Cool", .icon = &icons::snow, .on_press = NOTHING}, {.label = "Off", .icon = &icons::power, .on_press = NOTHING}}, .radial = true}); });
    }, R"([{"operate": {"id": "mode", "op": "invoke"}, "gives": "done"}])", [](Recorder &, Stage &stage) { stage.registry().operate("mode", {}); }});
    all.push_back({"chooser_open", "Chooser", [behind](Recorder &r, Stage &) {
        behind(r);
        r.add(ChooserOptions{.id = "place", .list = {.title = "Where to", .id = "place", .focused = 1, .on_pick = NOTHING}, .on_closed = NOTHING}, {{.label = "Home"}, {.label = "Work"}, {.label = "Home"}});
    }});
    all.push_back({"toast_and_hint", "Notices", [behind](Recorder &r, Stage &) {
        behind(r);
        r.add(ToastOptions{.text = "Moved to the archive", .icon = &icons::check, .action = "Undo", .on_action = NOTHING, .ms = 100000});
        r.hint(*r.find("under"), "Does nothing");
    }});
    all.push_back({"code", "Code", [](Recorder &r, Stage &) { r.add(KeypadOptions{.label = "Enter the code", .digits = 0, .on_done = NOTHING}); }});
    all.push_back({"month", "Month", [](Recorder &r, Stage &) { r.add(CalendarOptions{.date = {2026, 12, 22}, .on_change = NOTHING}, {{2026, 12, 4}, {2026, 12, 24}}); }});
    all.push_back({"music", "Music", [](Recorder &r, Stage &) {
        r.add(NowPlayingOptions{.title = "Night Drive", .artist = "The Lanterns", .seconds = 215, .at = 215.4f, .on_seek = NOTHING, .transport = {.playing = true, .on_previous = NOTHING, .on_next = NOTHING, .on_play = NOTHING}});
    }});
    all.push_back({"network", "Network", [](Recorder &r, Stage &) {
        r.page({.title = "Network"}, [&] {
            r.add(CardOptions{.gap = 0, .flush = true}, [&] {
                r.add(NetworkRowOptions{.name = "Attic", .dbm = -48, .secured = true, .in_use = true, .on_press = NOTHING});
                r.add(NetworkRowOptions{.name = "Caf\xC3\xA9", .share = 0.3f, .on_press = NOTHING});
                r.add(NetworkRowOptions{.name = "Seen only", .dbm = -84});
            });
            r.add(SignalOptions{.dbm = -65});
            r.add(Ipv4Options{.label = "Address", .value = "192.168.1.10", .kind = Ipv4Kind::Host, .prefix = 24, .on_change = NOTHING});
            r.add(PrefixOptions{.label = "Prefix", .on_change = NOTHING});
            r.add(MaskOptions{.label = "Mask", .value = "255.255.252.0", .on_change = NOTHING});
            r.add(Ipv4Options{.label = "DNS", .allow_empty = true, .on_change = NOTHING});
            r.add(Ipv6Options{.label = "Address", .value = "2001:DB8::1", .on_change = NOTHING});
            r.add(CidrOptions{.label = "Route", .value = "10.0.0.0/8", .on_change = NOTHING});
            r.add(CidrOptions{.label = "Route", .value = "2001:db8::/32", .on_change = NOTHING});
            r.add(PortOptions{.label = "Port", .value = 1883, .names = true, .on_change = NOTHING});
            r.add(MacOptions{.label = "Device", .value = "da:a1:19:00:3f:07", .separator = '-', .on_change = NOTHING});
            r.add(HostOptions{.label = "Broker", .value = "nas.home.arpa", .on_change = NOTHING});
        });
    }});
    all.push_back({"form", "Network", [](Recorder &r, Stage &) {
        r.page({.title = "Not saved"}, [&] {
            r.add(Ipv4Options{.label = "Address", .on_change = NOTHING, .required = true});
            r.add(Ipv4Options{.label = "Router", .value = "8.8.8.8", .kind = Ipv4Kind::Private, .on_change = NOTHING, .changed = true});
            r.add(PortOptions{.label = "Port", .value = 80, .on_change = NOTHING, .changed = true, .now = "8080"});
            r.add(TextFieldOptions{.label = "Name", .on_change = NOTHING, .required = true});
            r.add(SecretFieldOptions{.label = "Password", .value = "hunter2", .on_change = NOTHING, .required = true, .changed = true});
            r.add(ButtonOptions{.label = "Save", .primary = true, .on_press = NOTHING, .disabled = true, .why_disabled = "Address: Required"});
        });
    }});
    all.push_back({"form_values", "Boiler", [](Recorder &r, Stage &) {     // The same for what isn't a field, and what isn't valid
        r.page({.title = "Not saved"}, [&] {
            r.add(SwitchOptions{.label = "Pump", .on = true, .width = FILL, .on_change = NOTHING, .changed = true, .now = "off"});
            r.add(RowOptions{.label = "Night mode", .trailing = Trailing::Switch, .on_change = NOTHING, .changed = true});
            r.add(SliderOptions{.label = "Level", .value = 60, .unit = "%", .on_change = NOTHING, .now = "55%"});
            r.add(RangeSliderOptions{.label = "Comfort", .low = 19, .high = 23, .min = 10, .max = 30, .on_change = NOTHING, .changed = true});
            r.add(SelectOptions{.label = "Mode", .choices = {{"", "Heat"}, {"", "Cool"}}, .chosen = 1, .on_change = NOTHING, .changed = true, .now = "Heat"});
            r.add(RadioOptions{.label = "Source", .choices = {{"", "Gas"}, {"", "Oil"}}, .on_change = NOTHING, .changed = true});
            r.add(TimeOptions{.label = "Start", .hour = 6, .minute = 30, .on_change = NOTHING, .now = "7:00"});
            r.add(HostOptions{.label = "Broker", .value = "nas.", .on_change = NOTHING, .changed = true});
            r.add(CodeFieldOptions{.label = "Code", .value = "40", .digits = 4, .on_change = NOTHING, .on_done = NOTHING});
        });
    }});
    all.push_back({"colors", "Colours", [](Recorder &r, Stage &) {
        r.page({.title = "Colours"}, [&] {
            r.add(ColorFieldOptions{.label = "Accent", .value = "#3d9bffcc", .alpha = true, .on_change = NOTHING});
            r.add(AlphaSliderOptions{.label = "Tint", .color = 0x3D9BFF, .value = 40, .on_change = NOTHING});
            r.add(ChannelsOptions{.label = "Glow", .value = "#ffc93c", .space = ColorSpace::Hsl, .on_change = NOTHING});
            r.add(SwatchesOptions{.label = "Paint", .colors = {{"#ff6f73", "Coral"}, {"#fc3"}, {"no", "Not a colour"}}, .value = "#ffcc33", .remember = 2, .on_change = NOTHING});
            r.add(ColorWellOptions{.label = "Ground", .value = "#17181e", .on_change = NOTHING});
            r.add(ColorOptions{.label = "Lamp", .hue = 200, .light = 55, .size = 300, .on_change = NOTHING});
            r.add(ColorOptions{.label = "Shade", .hue = 210, .light = 60, .size = 300, .on_change = NOTHING, .saturation = 60, .alpha = 80, .layout = ColorLayout::Square});
        });
    }});
    all.push_back({"color_well_open", "Colours", [](Recorder &r, Stage &) { r.page({}, [&] { r.add(ColorWellOptions{.label = "Glow", .value = "#ffc93ccc", .alpha = true, .on_change = NOTHING}); }); },
                   R"([{"operate": {"id": "glow", "op": "invoke"}, "gives": "done"}])", [](Recorder &, Stage &stage) { stage.registry().operate("glow", {}); }});
    const auto texts = [](Recorder &r, Stage &) {
        r.page({.title = "Texts"}, [&] {
            r.add(TextFieldOptions{.label = "Name", .value = "Zo\xC3\xAB", .placeholder = "How you are called", .on_change = NOTHING, .on_done = NOTHING});
            r.add(TextFieldOptions{.label = "Mail", .max_length = 40, .kind = KeyLayout::Email, .on_done = NOTHING});
            r.add(SecretFieldOptions{.label = "Password", .value = "hunter2", .on_done = NOTHING});
            r.add(CodeFieldOptions{.label = "Pairing code", .value = "B12C", .digits = 4, .letters = true, .on_done = NOTHING});
            r.add(HexFieldOptions{.label = "Key", .bytes = 6, .value = "00c0ffee0102", .separator = ' ', .group = 2, .on_change = NOTHING});
            r.add(SearchFieldOptions{.on_change = NOTHING});
        });
    };
    all.push_back({"texts", "Texts", texts});
    all.push_back({"keyboard_open", "Texts", texts, R"([{"call": {"id": "name", "method": "type"}}])", [](Recorder &r, Stage &) { r.get<TextField>("name").type(); }});
    all.push_back({"keyboard_open_secret", "Texts", texts, R"([{"call": {"id": "password", "method": "type"}}])", [](Recorder &r, Stage &) { r.get<SecretField>("password").type(); }});
    all.push_back({"keys", "Keys", [](Recorder &r, Stage &) {
        r.page({}, [&] { r.add(KeyboardOptions{.label = "Number", .layout = KeyLayout::Number, .on_key = NOTHING, .on_done = NOTHING}); });
    }});
    all.push_back({"charts", "Weather", [](Recorder &r, Stage &) {
        r.page({.title = "Weather"}, [&] {
            r.add(LineChartOptions{.label = "Outside", .points = {{"Mon", 3}, {"Tue", 7.5f}, {"Wed", 12}, {"Thu", 9}, {"Fri", 11.5f}}, .step = 0.5f, .unit = "\xC2\xB0", .filled = true, .on_change = NOTHING});
            r.add(BarChartOptions{.label = "Rain", .points = {{"Mon", 4}, {"Tue", 0}, {"Mon", 12}, {"", 7}}, .point = 1, .unit = "mm", .tone = Tone::Success, .height = 120, .on_change = NOTHING});
            r.add(LineChartOptions{.label = "Snow", .min = 0, .max = 10, .on_change = NOTHING});
            r.add(LevelMeterOptions{.label = "Wind", .value = 34, .peak = 71, .max = 120, .unit = "km/h", .bands = {{50, Tone::Success}, {80, Tone::Warning}, {120, Tone::Danger}}});
            r.add(LevelMeterOptions{.value = 20});
            r.add(RangeBarOptions{.label = "Humidity", .value = 72, .low = 40, .high = 60, .unit = "%"});
            r.add(RangeBarOptions{.value = 1013, .low = 1000, .high = 1020, .min = 950, .max = 1050, .unit = "hPa"});
            r.add(StatOptions{.label = "Sun", .value = "4.5", .unit = "h", .change = "1.2 h", .trend = Trend::Up});
            r.add(SparklineOptions{.label = "Cloud", .values = {80, 60, 20, 45}, .marked = 2, .unit = "%", .height = 60});
        });
    }});
    all.push_back({"readings", "Boathouse", [](Recorder &r, Stage &) {
        r.page({.title = "Boathouse"}, [&] {
            r.add(MarqueeOptions{.text = "The harbour office says that there will be a storm in the evening, so take the boats in", .align = Align::Center, .clock = [] { return static_cast<int64_t>(5000); }});
            r.add(ReadingOptions{.label = "Room", .value = 21.46f, .step = 0.5f, .unit = "\xC2\xB0" "C", .past = {19, 19.5f, NAN, 20, 21.5f}});
            r.add(ReadingOptions{.label = "Door", .text = "Open", .past = {NAN, NAN}}), r.add(ReadingOptions{.label = "Damp", .unit = "%", .past = {61}, .tone = Tone::Warning, .width = NATURAL}), r.add(ReadingOptions{});
            r.add(LineChartOptions{.label = "Cellar", .points = {{"8:00", 11}, {"", NAN}, {"9:00", 14}, {"", 13}, {"10:00", NAN}}, .unit = "\xC2\xB0", .on_change = NOTHING});
            r.add(LineChartOptions{.label = "Heat", .points = {{"Mon"}, {"Tue"}, {"Wed"}}, .series = {{.label = "Inside", .values = {20, 21, 21.5f}, .step = 0.5f}, {.label = "Outside", .values = {3, NAN, 12}, .tone = Tone::Success}, {.values = {40, 45}, .unit = "%"}}, .point = 1, .unit = "\xC2\xB0", .own_scales = true, .on_change = NOTHING});
            r.add(BarChartOptions{.label = "Rain", .points = {{"Mon", NAN}, {"Tue", NAN}}, .on_change = NOTHING});
            r.add(SparklineOptions{.label = "Wind", .values = {3, NAN, 5, NAN, 4, 6}, .least_step = 0.5f}), r.add(SparklineOptions{.label = "Sun", .values = {NAN, NAN}, .bars = true});
        });
    }});
    all.push_back({"nobody_knows", "Boiler", [](Recorder &r, Stage &) {
        r.page({.title = "Boiler"}, [&] {
            r.add(SliderOptions{.label = "Heat", .value = {}, .min = 5, .max = 30, .step = 0.5f, .unit = "\xC2\xB0", .on_change = NOTHING, .default_value = 20, .must_reach = true});
            r.add(NumberOptions{.label = "Cups", .value = {}, .on_change = NOTHING}), r.add(StepperOptions{.label = "Way", .value = {}, .units = {{.label = "km"}, {.label = "mi", .factor = 1.609344f}}, .on_change = NOTHING});
            r.add(SwitchOptions{.label = "Pump", .on = {}, .on_change = NOTHING, .reset_to = false}), r.add(SwitchOptions{.label = "Light", .on = {}, .on_change = NOTHING, .disabled = true, .why_disabled = "No power"});
            r.add(FaderOptions{.label = "Oven", .value = 180, .max = 250, .unit = "\xC2\xB0", .takes_hold = TakesHold::Scaled, .on_change = NOTHING, .scale = ScaleKind::Even, .steps = 50, .must_reach = true});
            r.add(CardOptions{.title = "Cellar", .disabled = true, .why_disabled = "Locked"}, [&] { r.add(SwitchOptions{.label = "Lamp", .on_change = NOTHING}), r.add(ReadingOptions{.label = "Water", .value = 3, .unit = "cm"}); });
        });
    }});
    all.push_back({"places", "Remote", [](Recorder &r, Stage &) {
        r.page({.title = "Remote"}, [&] {
            r.add(EnvelopeOptions{.label = "Amp", .stages = {{.id = "attack", .level = 1, .fixed = true, .place = 0.2f, .default_place = 0.1f, .time_says = {{0.2f, "4.6 ms"}}}, {.id = "decay", .place = 0.45f, .time_says = {{0.44f, "142 ms"}}}, {.id = "sustain", .level = 0.7f, .level_steps = 127, .level_says = {{0.7f, "-3.1 dB"}}}, {.id = "release", .level = 0, .fixed = true, .place = 0.5f}}, .on_change = NOTHING});
            r.add(XyFieldOptions{.label = "Filter", .targets = {{.id = "cutoff", .label = "Cutoff", .value = 0.6f, .max = 1, .scale = ScaleKind::Even, .steps = 200, .says = {{0.6f, "1.3 kHz"}}}, {.id = "peak", .label = "Peak", .value = 0.2f, .max = 1, .scale = ScaleKind::Even, .steps = 200, .says = std::vector<Said>()}}, .can_choose = false, .on_change = NOTHING});
            r.add(RangeSliderOptions{.label = "Band", .low = 40, .high = 150, .max = 200, .on_change = NOTHING, .low_says = {{40, "80 Hz"}}, .high_says = {{149, "3.5 kHz"}}});
            r.add(MixerStripOptions{.label = "Drums", .level = 0.82f, .min = 0, .max = 1, .level_steps = 200, .pan = 64, .pan_min = 0, .pan_max = 127, .pan_middle = 64, .left = 0.6f, .on_level = NOTHING, .on_pan = NOTHING, .level_says = {{0.82f, "-5.9 dB"}}});
            r.add(MixerStripOptions{.label = "Bass", .level = 0.5f, .min = 0, .max = 1, .level_steps = 50, .pan = -0.3f, .pan_min = -1, .pan_max = 1, .pan_step = 0.01f, .on_level = NOTHING, .on_pan = NOTHING, .pan_says = {{-0.3f, "30% left"}}});
            r.add(TransportOptions{.on_play = NOTHING, .tempo = 60, .slowest = 0, .fastest = 200, .on_tempo = NOTHING, .tempo_says = {{60, "120.0"}}, .position = 960});
            r.add(CellOptions{.label = "Echo", .on = true, .amount = 0.5f, .on_change = NOTHING, .on_amount = NOTHING, .amount_says = {{0.5f, "-6 dB"}}});
            r.add(SliderOptions{.label = "Glide", .value = 89, .max = 200, .on_change = NOTHING, .says = {{88, "5 ms"}}, .only_says = true}), r.add(NumberOptions{.label = "Voices", .value = 3, .max = 8, .on_change = NOTHING, .says = {{3, "Three"}}, .only_says = true});
            r.add(CardHandOptions{.label = "Hand", .cards = {{"", "7H"}, {"", "", false}}, .on_play = NOTHING}), r.add(PlayingCardOptions{.label = "Trump", .face_up = false});
        });
    }});
    all.push_back({"part_names", "Klang", [](Recorder &r, Stage &) {
        r.page({.title = "Klang"}, [&] {
            r.add(EnvelopeOptions{.label = "Amp", .stages = envelopes::adsr(), .on_change = NOTHING, .part_names = {{"attack", "Anschlag"}, {"decay", "Abfall"}, {"sustain", ""}}});
            r.add(XyFieldOptions{.label = "Filter", .targets = {{.label = "Cutoff", .value = 40}, {.label = "Peak", .value = 20}}, .can_choose = false, .on_change = NOTHING, .part_names = {{"cutoff", "Grenze"}}}), r.add(PadOptions{.label = "Kopf", .on_change = NOTHING, .part_names = {{"x", "quer"}, {"y", "hoch"}}});
            r.add(RangeSliderOptions{.label = "Band", .on_change = NOTHING, .part_names = {{"low", "unten"}, {"high", "oben"}}}), r.add(MixerStripOptions{.label = "Drums", .on_level = NOTHING, .on_pan = NOTHING, .on_mute = NOTHING, .on_solo = NOTHING, .part_names = {{"level", "Pegel"}, {"mute", "Stumm", "M"}}});
            r.add(TransportOptions{.on_previous = NOTHING, .on_loop = NOTHING, .tempo = 120, .on_tempo = NOTHING, .part_names = {{"tempo", "Schnelligkeit"}, {"loop", "Schleife"}}}), r.add(CellOptions{.label = "Echo", .on_change = NOTHING, .on_amount = NOTHING, .part_names = {{"on", "an"}, {"amount", "Menge"}}});
            r.add(TimeOptions{.label = "Wecker", .hour = 6, .minute = 45, .second = 30, .on_change = NOTHING, .on_time = NOTHING, .part_names = {{"hour", "Stunde"}, {"second", "Sekunde"}}}), r.add(WeekdaysOptions{.label = "Tage", .days = {"monday"}, .on_change = NOTHING, .part_names = {{"monday", "Montag"}, {"tuesday", "Dienstag"}}});
            r.add(ChannelsOptions{.label = "Lampe", .value = "#FF8800", .on_change = NOTHING, .part_names = {{"green", "Gr\xC3\xBCn", "G"}}}), r.add(ColorOptions{.label = "Wand", .hue = 30, .on_change = NOTHING, .part_names = {{"hue", "Farbton"}, {"light", "Helligkeit"}}});
        });
    }});
    all.push_back({"parts", "Some of it", [](Recorder &r, Stage &) {
        r.page({.title = "Some of it"}, [&] {
            r.add(EnvelopeOptions{.label = "Amp", .stages = {{.id = "attack", .time = 10, .level = 0.9f}, {.id = "release", .time = 300, .level = 0, .fixed = true}}, .on_change = NOTHING, .disabled_parts = {{"attack", "Set by the patch"}, {"release"}}});
            r.add(XyFieldOptions{.label = "Filter", .targets = {{.label = "Cutoff", .value = 40}, {.label = "Peak", .value = 20}}, .can_choose = false, .on_change = NOTHING, .disabled_parts = {{"cutoff", "Follows the keys"}}}), r.add(PadOptions{.label = "Head", .on_change = NOTHING, .disabled_parts = {{"y", "Locked"}}});
            r.add(RangeSliderOptions{.label = "Band", .on_change = NOTHING, .disabled_parts = {{"high", "Fixed"}}}), r.add(MixerStripOptions{.label = "Drums", .on_level = NOTHING, .on_pan = NOTHING, .on_mute = NOTHING, .on_solo = NOTHING, .disabled_parts = {{"level", "Automated"}, {"solo"}}});
            r.add(TransportOptions{.on_previous = NOTHING, .on_next = NOTHING, .tempo = 120, .on_tempo = NOTHING, .disabled_parts = {{"previous", "It is the first"}, {"tempo", "Follows the clock"}}}), r.add(CellOptions{.label = "Echo", .on_change = NOTHING, .on_amount = NOTHING, .disabled_parts = {{"amount", "Not on this one"}}});
            r.add(TimeOptions{.label = "Alarm", .hour = 7, .on_change = NOTHING, .disabled_parts = {{"minute", "Whole hours only"}}}), r.add(WeekdaysOptions{.label = "Days", .days = {"monday"}, .on_change = NOTHING, .disabled_parts = {{"sunday", "Never on Sundays"}}});
            r.add(ChannelsOptions{.label = "Lamp", .value = "#FF8800", .alpha = true, .on_change = NOTHING, .disabled_parts = {{"alpha", "It has none"}}}), r.add(ColorOptions{.label = "Wall", .hue = 30, .on_change = NOTHING, .disabled_parts = {{"hue", "Warm only"}}});
        });
    }});
    all.push_back({"units", "Units", [](Recorder &r, Stage &) {         // As an app gives them, and the kit's own
        r.page({.title = "Units"}, [&] {
            r.add(TransportOptions{.id = "one", .tempo = 120, .on_tempo = NOTHING, .tempo_unit = "BPM"}), r.add(TransportOptions{.id = "two", .tempo = 120, .on_tempo = NOTHING, .tempo_unit = ""}), r.add(TransportOptions{.id = "three", .tempo = 120, .on_tempo = NOTHING});
            r.add(TransportOptions{.id = "four", .tempo = 120, .on_tempo = NOTHING, .tempo_unit = "BPM", .tempo_says = {{120, "half"}}});
            r.add(MixerStripOptions{.label = "Drums", .level = -6, .level_unit = "dBFS", .on_level = NOTHING}), r.add(MixerStripOptions{.label = "Bass", .level = -6, .on_level = NOTHING});
            r.add(ColorOptions{.label = "Living room", .hue = 30, .on_change = NOTHING, .empty_middle = true});
        });
    }});
    all.push_back({"about", "About", [](Recorder &r, Stage &) {
        r.page({.title = "About"}, [&] {
            r.add(StepProgressOptions{.steps = {"Account", "Address", "Pay"}, .step = 1, .value = 0.4f});
            r.add(QrCodeOptions{.label = "Pair a phone", .text = "https://arx.invalid/pair?code=1234", .size = 200});
            r.add(BadgeRowOptions{.label = "Labels", .badges = {{.text = "New", .tone = Tone::Success}, {.text = "Beta", .variant = Variant::Soft}, {.text = "Paused", .tone = Tone::Warning, .variant = Variant::Outline}, {.text = "Old"}}, .most = 2, .align = Align::Center});
            r.add(KeyValuesOptions{.title = "This boat", .rows = {{"Name", "Aurora"}, {"Built", "1987"}, {"Owner", ""}, {"Name", "She was called something else before"}}});
            r.add(LogViewOptions{.label = "Engine", .lines = {"Starting", "Oil 2.1 bar", "Running"}, .rows = 4});
            r.add(CodeBlockOptions{.text = "on start:\n  light(1)\n", .rows = 2, .numbers = true});
            r.add(CodeBlockOptions{.label = "Key", .text = "8f14 e45f"});
            r.add(EmptyOptions{.icon = &icons::music, .title = "No music", .text = "Add some and it shows up here.", .action = "Add some", .on_action = NOTHING});
        });
    }});
    const auto sky = [](Recorder &r, Stage &) {
        r.page({.title = "Sky"}, [&] {
            r.add(GradientFieldOptions{.label = "Evening", .value = "#17181e 0%, #ff6f73 62.5%, #ffc93c 100%", .on_change = NOTHING, .changed = true});
            r.add(GradientFieldOptions{.value = "#3d9bffff, #3d9bff00", .alpha = true, .on_change = NOTHING});
        });
    };
    all.push_back({"gradients", "Sky", sky});
    all.push_back({"gradient_open", "Sky", sky, R"([{"operate": {"id": "evening-color-2-is", "op": "invoke"}, "gives": "done"}])", [](Recorder &, Stage &stage) { stage.registry().operate("evening-color-2-is", {}); }});
    all.push_back({"library", "Library", [](Recorder &r, Stage &) {
        r.page({.title = "Library"}, [&] {
            r.add(TreeOptions{.label = "Folders", .nodes = {{"", "Music", "", &icons::music, "2"}, {"", "Jazz", "music"}, {"", "Dub", "music"}, {"", "Films"}, {"", "Old ones", "films"}, {"", "Notes"}, {"", "Lost", "nowhere"}}, .open = {"music"}, .chosen = "dub", .on_change = NOTHING, .on_open = NOTHING});
            r.add(TransferListOptions{.label = "Playlist", .items = {{"", "Aurora"}, {"", "Borealis"}, {"", "Comet"}}, .chosen = {"comet"}, .most = 2, .on_change = NOTHING, .changed = true, .now = "2 songs"});
            r.add(TagFieldOptions{.label = "Genres", .tags = {"Jazz", "Late night"}, .most = 5, .on_change = NOTHING});
            r.add(TagFieldOptions{.on_change = NOTHING, .required = true});
            r.add(ComboBoxOptions{.label = "Country", .choices = {{"", "Austria"}, {"", "Belgium"}, {"", "Chile"}}, .chosen = 1, .on_change = NOTHING});
            r.add(StepperOptions{.label = "Heat", .value = 20, .min = 5, .max = 30, .step = 0.5f, .units = {{.label = "\xC2\xB0" "C", .id = "c"}, {.label = "\xC2\xB0" "F", .id = "f", .factor = 0.5555556f, .offset = -17.77778f, .step = 1}}, .unit = "f", .on_change = NOTHING});
            r.add(StepperOptions{.label = "Shelves", .value = 4, .min = 1, .max = 9, .on_change = NOTHING});
        });
    }});
    all.push_back({"pin", "Door", [](Recorder &r, Stage &) { r.add(PinPadOptions{.label = "Front door", .tries = 3, .on_done = NOTHING, .on_locked = NOTHING}); }});
    all.push_back({"combo_open", "Country", [](Recorder &r, Stage &) {
        r.page({}, [&] { r.add(ComboBoxOptions{.label = "Country", .choices = {{"", "Austria"}, {"", "Belgium"}, {"", "Chile"}}, .chosen = 1, .on_change = NOTHING}); });
    }, R"([{"operate": {"id": "country", "op": "invoke"}, "gives": "done"}])", [](Recorder &, Stage &stage) { stage.registry().operate("country", {}); }});
    all.push_back({"dates", "Trip", [](Recorder &r, Stage &) {
        r.page({.title = "Trip"}, [&] {
            r.add(DateFieldOptions{.label = "Day", .value = "2026-12-28", .week = true, .on_change = NOTHING});
            r.add(DateFieldOptions{.label = "Booked", .order = DateOrder::MonthDayYear, .today = "2026-12-28", .on_change = NOTHING, .required = true});
            r.add(DateFieldOptions{.value = "2027-02-01", .order = DateOrder::YearMonthDay, .first = "2026-01-01", .last = "2026-12-31", .on_change = NOTHING, .changed = true, .now = "31 December"});
            r.add(DateRangeOptions{.label = "Away", .value = "2026-12-24/2027-01-02", .on_change = NOTHING});
            r.add(DateRangeOptions{.label = "Back", .value = "2027-01-02/2026-12-24", .on_change = NOTHING});
            r.add(DurationFieldOptions{.label = "Nap", .value = 5400, .seconds = false, .on_change = NOTHING});
            r.add(DurationFieldOptions{.label = "Flight", .value = 100000, .days = true, .max = 86400, .on_change = NOTHING});
            r.add(CountdownOptions{.label = "Tea", .length = 240000, .elapsed = 39500, .clock = [] { return static_cast<int64_t>(7000); }, .on_done = NOTHING});
            r.add(CountdownOptions{.length = 60000, .elapsed = 60000, .running = false, .tone = Tone::Success, .size = 120});
            r.add(StopwatchOptions{.label = "Lap", .elapsed = 3800550, .running = false, .tenths = true});
        });
    }});
    all.push_back({"times", "Evening", [](Recorder &r, Stage &) {
        r.page({.title = "Evening"}, [&] {
            r.add(TimeFieldOptions{.label = "Wake", .value = "06:45", .on_change = NOTHING, .on_done = NOTHING});
            r.add(TimeFieldOptions{.label = "Bell", .value = "21:30:15", .step = 1, .first = "20:00", .last = "22:00", .twelve = true, .on_change = NOTHING});
            r.add(TimeFieldOptions{.label = "Late", .value = "23:10", .last = "22:00", .on_change = NOTHING, .changed = true, .now = "21:00"});
            r.add(TimeFieldOptions{.allow_empty = true, .first = "18:00", .on_change = NOTHING});
            r.add(UnseenFieldOptions{.label = "Search", .entered = true, .mark = "7", .allow_empty = true, .on_change = NOTHING, .on_done = NOTHING});
            r.add(UnseenFieldOptions{.label = "Greeting", .placeholder = "For the door", .on_change = NOTHING, .on_done = NOTHING, .required = true});
            r.add(UnseenFieldOptions{.entered = std::nullopt, .on_change = NOTHING, .on_done = NOTHING});
        });
    }});
    all.push_back({"may_be_empty", "Boat", [](Recorder &r, Stage &) {
        r.page({.title = "Boat"}, [&] {
            r.add(TextFieldOptions{.label = "Name", .value = "Ada", .allow_empty = true, .on_change = NOTHING}), r.add(SecretFieldOptions{.label = "Password", .value = "horse", .allow_empty = true, .on_change = NOTHING});
            r.add(SearchFieldOptions{.label = "Find", .value = "sail", .allow_empty = true, .on_change = NOTHING}), r.add(CodeFieldOptions{.label = "Code", .value = "4711", .allow_empty = true, .digits = 4, .on_change = NOTHING});
            r.add(HexFieldOptions{.label = "Serial", .bytes = 2, .value = "c0de", .allow_empty = true, .on_change = NOTHING}), r.add(ColorFieldOptions{.label = "Hull", .value = "#3d9bff", .allow_empty = true, .on_change = NOTHING});
            r.add(DateFieldOptions{.label = "Booked", .value = "2026-12-28", .allow_empty = true, .on_change = NOTHING}), r.add(DateRangeOptions{.label = "Away", .value = "2026-12-24/2027-01-02", .allow_empty = true, .on_change = NOTHING});
            r.add(TimeFieldOptions{.label = "Leaves", .value = "06:45", .allow_empty = true, .on_change = NOTHING}), r.add(DurationFieldOptions{.label = "Takes", .value = 5400, .allow_empty = true, .on_change = NOTHING});
            r.add(Ipv4Options{.label = "Gateway", .value = "192.168.1.1", .allow_empty = true, .on_change = NOTHING}), r.add(Ipv6Options{.label = "Name server", .value = "fe80::1", .allow_empty = true, .on_change = NOTHING});
            r.add(PrefixOptions{.label = "Prefix", .value = 24, .allow_empty = true, .on_change = NOTHING}), r.add(MaskOptions{.label = "Mask", .allow_empty = true, .on_change = NOTHING});
            r.add(CidrOptions{.label = "Network", .value = "10.0.0.0/8", .allow_empty = true, .on_change = NOTHING}), r.add(PortOptions{.label = "Port", .value = 8080, .allow_empty = true, .on_change = NOTHING});
            r.add(MacOptions{.label = "Radio", .value = "02:00:00:00:00:07", .allow_empty = true, .on_change = NOTHING}), r.add(HostOptions{.label = "Host", .value = "nas", .allow_empty = true, .on_change = NOTHING});
            r.add(NoteFieldOptions{.label = "Horn", .value = 57, .allow_empty = true, .on_change = NOTHING});
        });
    }});
    all.push_back({"none_or_unknown", "Boat", [](Recorder &r, Stage &) {
        r.page({.title = "Boat"}, [&] {
            r.add(DateFieldOptions{.label = "Booked", .allow_empty = true, .on_change = NOTHING}), r.add(TimeFieldOptions{.label = "Leaves", .allow_empty = true, .on_change = NOTHING}), r.add(PortOptions{.label = "Port", .value = FieldNumber::none(), .allow_empty = true, .on_change = NOTHING});
            r.add(PortOptions{.label = "Other port", .value = FieldNumber::none(), .on_change = NOTHING, .required = true}), r.add(TextFieldOptions{.label = "Name", .allow_empty = false, .on_change = NOTHING});
            r.add(TextFieldOptions{.label = "Name there", .value = std::nullopt, .placeholder = "Who?", .on_change = NOTHING}), r.add(SecretFieldOptions{.label = "Password", .value = std::nullopt, .on_change = NOTHING});
            r.add(CodeFieldOptions{.label = "Code", .value = std::nullopt, .on_change = NOTHING}), r.add(HexFieldOptions{.label = "Serial", .value = std::nullopt, .on_change = NOTHING}), r.add(ColorFieldOptions{.label = "Hull", .value = std::nullopt, .on_change = NOTHING});
            r.add(DateFieldOptions{.label = "Built", .value = std::nullopt, .on_change = NOTHING}), r.add(DateRangeOptions{.label = "Away", .value = std::nullopt, .on_change = NOTHING}), r.add(TimeFieldOptions{.label = "Back", .value = std::nullopt, .on_change = NOTHING});
            r.add(DurationFieldOptions{.label = "Takes", .value = std::nullopt, .on_change = NOTHING}), r.add(Ipv4Options{.label = "Gateway", .value = std::nullopt, .allow_empty = true, .on_change = NOTHING}), r.add(Ipv6Options{.label = "Name server", .value = std::nullopt, .on_change = NOTHING});
            r.add(PrefixOptions{.label = "Prefix", .value = std::nullopt, .on_change = NOTHING}), r.add(MaskOptions{.label = "Mask", .value = std::nullopt, .on_change = NOTHING}), r.add(CidrOptions{.label = "Network", .value = std::nullopt, .on_change = NOTHING});
            r.add(PortOptions{.label = "Port there", .value = std::nullopt, .allow_empty = true, .on_change = NOTHING}), r.add(MacOptions{.label = "Radio", .value = std::nullopt, .on_change = NOTHING}), r.add(HostOptions{.label = "Host", .value = std::nullopt, .on_change = NOTHING});
            r.add(NoteFieldOptions{.label = "Horn", .value = std::nullopt, .on_change = NOTHING}), r.add(SearchFieldOptions{.label = "Find", .value = std::nullopt, .on_change = NOTHING});
        });
    }});
    all.push_back({"picked_or_none", "Trip", [](Recorder &r, Stage &) {
        r.page({.title = "Trip"}, [&] {
            r.add(ColorWellOptions{.label = "Flag", .value = "#3d9bff", .allow_empty = true, .on_change = NOTHING, .on_done = NOTHING}), r.add(ColorWellOptions{.label = "Light", .value = "", .allow_empty = true, .on_change = NOTHING});
            r.add(DatePickerOptions{.label = "Leaves", .value = "2027-03-31", .allow_empty = true, .first = "2027-01-01", .last = "2028-12-31", .today = "2027-01-05", .on_change = NOTHING, .on_done = NOTHING});
            r.add(DatePickerOptions{.label = "Comes back", .allow_empty = true, .first = "2027-01-01", .last = "2028-12-31", .today = "2027-01-05", .on_change = NOTHING});
            r.add(CalendarOptions{.label = "Booked", .date = {2027, 3, 4}, .allow_empty = true, .first = "2027-03-03", .last = "2027-04-20", .on_change = NOTHING, .on_done = NOTHING}, {{2027, 3, 2}, {2027, 3, 9}});
            r.add(CalendarOptions{.label = "Paid", .date = FieldDate::none(), .allow_empty = true, .today = "2027-02-05", .on_change = NOTHING});
            r.add(DurationFieldOptions{.label = "Every", .value = 5400, .step = 300, .on_change = NOTHING}), r.add(DurationFieldOptions{.label = "Pause", .value = 47, .step = 15, .on_change = NOTHING});
        });
    }});
    all.push_back({"picked_or_unknown", "Boat", [](Recorder &r, Stage &) {
        r.page({.title = "Boat"}, [&] {
            r.add(ColorWellOptions{.label = "Hull", .value = std::nullopt, .allow_empty = true, .on_change = NOTHING}), r.add(DatePickerOptions{.label = "Built", .value = std::nullopt, .first = "1990-01-01", .last = "1999-12-31", .on_change = NOTHING});
            r.add(CalendarOptions{.label = "Checked", .date = std::nullopt, .today = "2027-02-05", .on_change = NOTHING});
        });
    }});
    all.push_back({"week", "Week", [](Recorder &r, Stage &) {
        r.page({.title = "Week"}, [&] {
            r.add(ClockFaceOptions{.label = "Home", .time = "10:09:36", .size = 160});
            r.add(ClockFaceOptions{.label = "New York", .time = "16:09", .digits = true, .twelve = true});
            r.add(ClockFaceOptions{.size = 120});
            r.add(WeekdaysOptions{.label = "Alarm", .days = {"friday", "monday"}, .on_change = NOTHING, .changed = true});
            r.add(WeekdaysOptions{.days = {"sunday"}, .first_weekday = 0, .on_change = NOTHING});
            r.add(DatePickerOptions{.label = "Departure", .value = "2026-02-28", .first = "2026-01-15", .last = "2028-06-30", .on_change = NOTHING});
            r.add(DatePickerOptions{.order = DateOrder::YearMonthDay, .today = "2026-12-28", .on_change = NOTHING, .now = "1 May"});
        });
    }});
    all.push_back({"house", "House", [](Recorder &r, Stage &) {
        r.page({.title = "House"}, [&] {
            r.add(StatusDotOptions{.text = "Connected"});
            r.add(StatusDotOptions{.text = "Asleep", .tone = Tone::Neutral, .hollow = true});
            r.donut({.label = "This week", .shares = {{"Sun", 42}, {"Wind", 27}, {"Bought", 11}}, .unit = "kWh", .size = 160});
            r.usage_bar({.label = "Disk", .shares = {{"Photos", 118}, {"Music", 64.5f}, {"Photos", -3}}, .total = 512, .step = 0.5f, .unit = "GB"});
            r.usage_bar({.legend = false});
            r.add(PadOptions{.label = "Camera", .x = 35, .y = 200, .unit = "\xC2\xB0", .on_change = NOTHING});
            r.add(ReorderListOptions{.label = "Sources", .items = {{"", "Radio", &icons::music}, {"", "Phone"}, {"", "Radio"}}, .on_change = NOTHING, .changed = true});
            r.add(ReorderListOptions{.on_change = NOTHING});
            r.add(PagerOptions{.page = 1, .count = 9, .on_change = NOTHING});
            r.add(PagerOptions{.label = "Pages of one"});
            r.add(BottomBarOptions{.label = "Go to", .choices = {{"", "Home", &icons::home}, {"", "Light", &icons::bulb}, {"", "Heat", &icons::flame}}, .chosen = 1, .on_change = NOTHING});
        });
    }});
    all.push_back({"drawer_open", "House", [behind](Recorder &r, Stage &) {
        behind(r);
        r.add(DrawerOptions{.title = "House", .choices = {{"", "Kitchen", &icons::flame}, {"", "Living room", &icons::home}, {"", "Garden", &icons::sun}}, .chosen = 1, .on_change = NOTHING, .on_closed = NOTHING});
    }});
    all.push_back({"movement", "Movement", [](Recorder &r, Stage &) {
        r.page({.title = "Movement"}, [&] {
            r.add(LevelOptions{.label = "Table", .x = 2.26f, .y = -1.4f, .two_axes = true, .size = 200, .on_zero = NOTHING});
            r.add(LevelOptions{.label = "Shelf", .x = -0.4f, .y = 40});
            r.add(LevelOptions{.x = 3, .two_axes = true, .size = 120});
            r.add(AttitudeOptions{.label = "Boat", .pitch = 8, .roll = -14.4f, .size = 160});
            r.add(AttitudeOptions{.pitch = 0.2f, .roll = 0, .size = 120});
            r.add(CompassOptions{.label = "Course", .heading = 271, .target = 300, .size = 200, .age = 4, .on_calibrate = NOTHING});
            r.add(CompassOptions{.label = "Needle", .heading = 359.7f, .points = 16, .fixed = true, .size = 160});
            r.add(CompassOptions{.target = 90, .size = 120});
            r.add(AxesOptions{.label = "Shaking", .x = -3.2f, .y = 1.1f, .z = 9.4f, .on_zero = NOTHING});
            r.add(AxesOptions{.kind = AxesKind::Rotation, .x = 90, .z = -12, .unit = "rads"});
            r.add(AxesOptions{.label = "Field", .kind = AxesKind::Magnetism, .disabled = true, .why_disabled = "Asleep"});
        });
    }});
    all.push_back({"air", "Air", [](Recorder &r, Stage &) {
        r.page({.title = "Air"}, [&] {
            r.add(ThermometerOptions{.label = "Outside", .value = 31.5f, .feels = 38.2f, .age = 200});
            r.add(ThermometerOptions{.label = "Freezer", .value = -11, .unit = TemperatureUnit::F, .step = 1, .zones = {{-40, -15, "good", Tone::Success}, {-15, 20, "Too warm", Tone::Danger}}});
            r.add(ThermometerOptions{.label = "Attic", .age = 90000});
            r.add(ThermometerOptions{.label = "Cellar", .value = 19.96f, .unit = TemperatureUnit::F, .zones = {{-40, 20, "good", Tone::Success}, {20, 60, "Too warm for the wine", Tone::Warning}}, .feels = 19});
            r.add(HygrometerOptions{.label = "Bathroom", .value = 72.4f, .temperature = 21});
            r.add(BarometerOptions{.label = "Pressure", .value = 1018, .samples = {{0, 1015.8f}, {5400, 1016.9f}, {10800, 1018}}, .size = 200});
            r.add(BarometerOptions{.value = 990.2f, .unit = PressureUnit::Inhg, .samples = {{0, 995}, {3600, 990}}, .size = 160});
            r.add(BarometerOptions{.label = "Harbour", .value = 1000.1f, .unit = PressureUnit::Inhg, .samples = {{0, 1000}, {10800, 1000.1f}}, .size = 160});
            r.add(AltimeterOptions{.label = "Height", .pressure = 954.6f, .reference = 1021, .on_reference = NOTHING});
            r.add(AltimeterOptions{.pressure = 954.6f, .unit = LengthUnit::Ft, .reference_unit = PressureUnit::Inhg});
            r.add(AirQualityOptions{.value = 1240, .on_calibrate = NOTHING});
            r.add(AirQualityOptions{.kind = AirKind::Voc, .label = "Kitchen"});
            r.add(AirQualityOptions{.kind = AirKind::Particles, .value = 15.4f});
            r.add(LightLevelOptions{.label = "Desk", .value = 420});
            r.add(LightLevelOptions{.kind = LightKind::Uv, .value = 7.5f});
            r.add(WindOptions{.label = "Pier", .speed = 9.2f, .from = 240, .gust = 14.1f, .unit = SpeedUnit::Kn, .points = 16, .size = 200});
            r.add(WindOptions{.from = 10, .size = 120});
        });
    }});
    all.push_back({"aboard", "Aboard", [](Recorder &r, Stage &) {
        r.page({.title = "Aboard"}, [&] {
            r.add(BatteryOptions{.label = "Boat", .level = 76.4f, .left = 15300});
            r.add(BatteryOptions{.label = "Phone", .level = 8, .charging = true, .left = 3660});
            r.add(BatteryOptions{.charging = true});
            r.add(PowerMeterOptions{.label = "Sun", .voltage = 13.42f, .current = 4.1f, .power = 55});
            r.add(PowerMeterOptions{.label = "Workshop", .shows = {PowerPart::Power, PowerPart::Energy}, .power = 1260, .energy = 8420, .block = true, .on_reset = NOTHING});
            r.add(PositionOptions{.label = "Aurora", .fix = Fix::Three, .satellites = 9, .latitude = 54.31872, .longitude = -10.14033, .form = PlaceForm::Minutes, .altitude = 12, .speed = 3.1f, .speed_unit = SpeedUnit::Kn, .course = 285});
            r.add(PositionOptions{.fix = Fix::None, .satellites = 1});
            r.add(PositionOptions{.label = "Dinghy", .age = 0});
            r.add(SignalOptions{.dbm = -112, .label = "Shore", .shows_dbm = true, .none_at = -120, .best_at = -40});
            r.add(SignalOptions{.known = false});
            r.add(TankOptions{.label = "Water", .level = 63, .capacity = 120, .marks = {{25, "low"}, {90, "full"}}});
            r.add(TankOptions{.label = "Waste", .level = 91, .zones = {{0, 80, "", Tone::Primary}, {80, 101, "Empty it soon", Tone::Danger}}});
        });
    }});
    all.push_back({"near", "Near", [](Recorder &r, Stage &) {
        r.page({.title = "Near"}, [&] {
            r.add(DistanceOptions{.label = "Wall", .value = 2.363f, .near_at = 0.8f});
            r.add(DistanceOptions{.label = "Bumper", .value = 0.42f, .near_at = 0.8f, .unit = LengthUnit::Cm});
            r.add(DistanceOptions{.label = "Water", .value = 6});
            r.add(PresenceOptions{.label = "Office", .there = true, .since = "14:05"});
            r.add(PresenceOptions{.label = "Hall", .there = false});
            r.add(PresenceOptions{});
            r.add(ScaleOptions{.label = "Flour", .weight = 482, .tare = 215, .on_tare = NOTHING});
            r.add(ScaleOptions{.label = "Bag", .weight = 24600, .stable = false, .capacity = 20000, .unit = MassUnit::Kg});
            r.add(PulseOptions{.label = "Pulse", .rate = 64, .oxygen = 98});
            r.add(PulseOptions{.label = "Wrist", .worn = false, .with_oxygen = true});
        });
    }});
    all.push_back({"panel", "Panel", [](Recorder &r, Stage &) {
        r.page({.title = "Panel"}, [&] {
            r.add(FaderOptions{.label = "Volume", .value = -12, .min = -60, .max = 6, .unit = "dB", .ruler = true, .on_change = NOTHING, .marks = {{0, "0 dB"}}, .scale = {{0, -60}, {0.2, -30}, {0.55, -10}, {0.8, 0}, {1, 6}}});
            r.add(FaderOptions{.label = "Fine tune", .min = -50, .max = 50, .length = 160, .shows_value = false, .tone = Tone::Success, .fill = FillFrom::None, .on_change = NOTHING, .marks = {{0}}, .changed = true, .now = "3"});
            r.add(SliderOptions{.label = "Cutoff", .value = 440, .min = 20, .max = 20000, .unit = "Hz", .on_change = NOTHING, .marks = {{440, "A"}, {1000, "1k"}}, .scale = ScaleKind::Log});
            r.add(SliderOptions{.label = "Gain", .value = -6, .min = -60, .max = 6, .unit = "dB", .fill = FillFrom::Start, .fill_from = 0, .on_change = NOTHING});
            r.add(DialOptions{.label = "Shape", .value = 1, .max = 4, .size = 200, .endless = true, .fill = FillFrom::None, .on_change = NOTHING, .marks = {{0}, {1}, {2}, {3}, {4}}, .says = {{0, "Sine"}, {1, "Triangle"}, {2, "Saw"}, {3, "Square"}, {4, "Noise"}}});
            r.add(DialOptions{.label = "Attack", .value = 25, .min = 1, .max = 10000, .unit = "ms", .size = 200, .on_change = NOTHING, .scale = ScaleKind::Log, .steps = 40, .default_value = 10});
            r.add(NumberOptions{.label = "Tune", .value = 0, .min = -12, .max = 12, .on_change = NOTHING, .marks = {{0, "In tune"}}, .default_value = 0, .says = {{0, "0"}, {12, "+12"}}});
            r.add(CellOptions{.label = "Kick", .on = true, .amount = 0.75f, .on_change = NOTHING, .on_amount = NOTHING});
            r.add(CellOptions{.label = "Snare", .amount = -0.4f, .two_sided = true, .color = 0xFF6F73, .held = true, .on_change = NOTHING, .on_amount = NOTHING, .on_hold = NOTHING});
            r.add(CellOptions{.on_change = NOTHING, .disabled = true, .why_disabled = "Nothing is loaded"});
            r.add(CellGridOptions{.label = "Matrix", .rows = {{"", "LFO"}, {"", "Envelope"}}, .columns = {{"", "Pitch"}, {"", "Cutoff"}, {"pan", "", &icons::speaker}},
                                  .cells = {{"lfo", "pitch", true, 0.15f}, {"envelope", "cutoff", true, 0.75f}, {"envelope", "pan", false, -0.5f}, {"lfo", "pan", true, 0, 0xFFC93C, true}}, .two_sided = true, .on_change = NOTHING, .on_amount = NOTHING});
            r.add(CellGridOptions{});
            r.add(LevelMeterOptions{.label = "Out", .value = -18, .min = -60, .max = 0, .unit = "dB"});
        });
    }});
    all.push_back({"shaping", "Shaping", [](Recorder &r, Stage &) {
        r.page({.title = "Shaping"}, [&] {
            r.add(EnvelopeOptions{.label = "Filter", .stages = envelopes::ahdsr(10, 20, 400, 0.6f, 900), .marks = {{100, "100"}}, .on_change = NOTHING, .changed = true});
            r.add(EnvelopeOptions{.label = "Pitch", .stages = {{.id = "rise", .label = "Rise", .time = 30, .level = 0.8f, .default_time = 20}, {.id = "decay", .time = 250, .level = 0, .fixed = true, .curve = 0.5f}}, .longest = 5000, .curves = true, .on_change = NOTHING});
            r.add(EnvelopeOptions{.on_change = NOTHING, .disabled = true, .why_disabled = "Nothing is loaded"});
            r.add(WaveformOptions{.label = "Sample", .samples = {0, 0.9f, -0.8f, 0.6f, -0.5f, 0.3f, -0.2f, 0.1f, 0}, .length = 2, .step = 0.01f, .unit = "s", .start = 0.1f, .end = 1.8f, .loop_from = 0.5f, .loop_to = 1.2f, .playhead = 0.4f, .zoom = 2, .on_change = NOTHING});
            r.add(WaveformOptions{.label = "LFO", .shape = WaveShape::SawDown, .turns = 3, .tone = Tone::Success});
            r.add(ScopeOptions{.label = "Out", .samples = {0.4f, -0.2f, 0.1f, 0.7f, 0.2f, -0.6f}, .trigger = 0});
            r.add(ScopeOptions{});
            r.add(SpectrumOptions{.label = "Out", .levels = {-60, -30, -12, -40, -80}, .peaks = {-50, -20, -10, -30, -70}, .low = 100, .high = 10000});
        });
    }});
    all.push_back({"playing", "Playing", [](Recorder &r, Stage &) {
        r.page({.title = "Playing"}, [&] {
            r.add(KeysOptions{.label = "Keys", .from = 48, .to = 59, .octave = 1, .held = {60, 64}, .highlight = {0, 2, 4, 5, 7, 9, 11}, .names = KeyNames::All, .middle_c = MiddleC::C4, .on_note = NOTHING, .on_octave = NOTHING});
            r.add(KeysOptions{.from = 60, .to = 64, .least_octave = 0, .most_octave = 0, .velocity = 90, .by_place = true, .flats = true, .on_note = NOTHING});
            r.add(StepSequencerOptions{.label = "Beat", .rows = {{"", "Kick"}, {"", "Hat"}}, .steps = 4, .length = 3, .on = {{"kick", 1}, {"hat", 2, false, 0.4f}, {"hat", 3, true, 0.6f}}, .amounts = true, .playhead = 2, .on_change = NOTHING, .on_amount = NOTHING, .on_length = NOTHING});
            r.add(StepSequencerOptions{.id = "clap", .steps = 8, .on = {{.step = 5}}, .on_change = NOTHING});
            r.add(PianoRollOptions{.label = "Bass", .notes = {{"", 48, 0, 1}, {"", 55, 1.5f, 0.5f, 60}}, .length = 4, .highlight = {0, 7}, .playhead = 1.2f, .on_change = NOTHING});
            r.add(PianoRollOptions{.on_change = NOTHING});
            r.add(ClipGridOptions{.label = "Set", .tracks = {{"", "Drums"}, {"", "Bass"}}, .scenes = {{"", "Intro"}, {"", "Drop"}}, .clips = {{"drums", "intro", "Break", ClipState::Playing}, {"bass", "intro", "", ClipState::Queued, 0xFFC93C}, {"drums", "drop", "", ClipState::Stopped}}, .can_record = true, .on_clip = NOTHING, .on_scene = NOTHING, .on_stop = NOTHING});
            r.add(ClipGridOptions{.id = "small", .tracks = {{"", "One"}}, .scenes = {{"", "A"}}});
            r.add(ScaleChooserOptions{.label = "Scale", .root = 2, .mode = "dorian", .on_change = NOTHING, .now = "D minor"});
        });
    }});
    all.push_back({"piece", "Aurora", [](Recorder &r, Stage &) {      // Lanes over keys: one range for both, and the same width
        const int from = 48, to = 72;
        r.page({.title = "Aurora", .gap = 0}, [&] {
            r.add(NoteLanesOptions{.label = "Aurora", .notes = {{"", 48, 1, 1, LaneHand::Left, LaneState::Due}, {"", 55, 1, 1, LaneHand::Left, LaneState::Hit}, {"", 64, 1.5f, 0.5f, LaneHand::Right}, {"", 67, 1.5f, 0.5f, LaneHand::Right}, {"end", 72, 3, 1.5f, LaneHand::Right, LaneState::Waiting, 0xFFC93C}}, .from = from, .to = to, .time = 1.25f});
            r.add(KeysOptions{.from = from, .to = to, .least_octave = 0, .most_octave = 0, .held = {48, 55}, .on_note = NOTHING});
            r.add(TransportOptions{.playing = true, .on_play = NOTHING, .tempo = 72, .on_tempo = NOTHING, .position = 600});
            r.add(NoteLanesOptions{});
        });
    }});
    all.push_back({"surfaces", "Surfaces", [](Recorder &r, Stage &) {
        r.page({.title = "Surfaces"}, [&] {
            r.add(MpeKeysOptions{.label = "Keybed", .octave = 1, .held = {60, 67}, .highlight = {0, 7}, .on_start = NOTHING, .on_move = NOTHING, .on_end = NOTHING, .on_octave = NOTHING});
            r.add(MpeKeysOptions{.from = 60, .to = 64, .least_octave = 0, .most_octave = 0, .bend_range = 24, .relative_slide = true, .members = 7, .upper = true, .on_start = NOTHING, .on_end = NOTHING});
            r.add(XyFieldOptions{.label = "Timbre", .targets = {{.label = "Cutoff", .value = 440, .min = 20, .max = 20000, .unit = "Hz", .marks = {{1000, "1k"}}, .scale = ScaleKind::Log, .default_value = 1000}, {.label = "Resonance", .value = 30}, {.label = "Pan", .value = 0, .min = -50, .max = 50, .marks = {{0, "Middle"}}}}, .y = "pan", .on_change = NOTHING, .on_choose = NOTHING, .changed = true});
            r.add(XyFieldOptions{.label = "Bend", .targets = {{.id = "pitch", .min = -100, .max = 100}, {.id = "wheel"}}, .can_choose = false, .sprung = true, .on_change = NOTHING});
            r.add(XyFieldOptions{});
            r.add(XyzSurfaceOptions{.label = "Pads", .modes = {SurfaceMode::Pads, SurfaceMode::Free}, .pads = {{.label = "Kick", .lit = true, .note = 36}, {.lit = true, .color = 0xFFC93C, .note = 38}, {.label = "Hat"}}, .columns = 2, .rows = 2, .on_start = NOTHING, .on_move = NOTHING, .on_end = NOTHING, .on_mode = NOTHING});
            r.add(XyzSurfaceOptions{.label = "Sends", .mode = SurfaceMode::Faders, .faders = {{.label = "Hall", .value = 0.7f}, {.value = 0.25f, .color = 0xFFC93C}}, .on_fader = NOTHING});
            r.add(XyzSurfaceOptions{.label = "Drums", .mode = SurfaceMode::Drums, .pads = {{.id = "snare", .label = "Rim", .lit = true}}, .on_start = NOTHING});
            r.add(XyzSurfaceOptions{.mode = SurfaceMode::Free, .on_start = NOTHING, .disabled = true, .why_disabled = "Nobody listens"});
            r.add(CellOptions{.label = "Verse", .held = true, .width = 120, .height = 56, .momentary = true, .on_hold = NOTHING, .on_press = NOTHING});
            r.add(CellOptions{.label = "Send", .amount = 0.5f, .amount_marks = {{0.5f, "Half"}}, .amount_reset_to = 0, .amount_ending = "-depth", .on_change = NOTHING, .on_amount = NOTHING});
            r.add(ChipOptions{.label = "Hold", .on = true, .width = 140, .on_change = NOTHING, .reset_to = false});
            r.add(SegmentedOptions{.label = "Wave", .choices = {{"", "Sine"}, {"", "Saw"}}, .chosen = 1, .on_change = NOTHING, .reset_to = "sine"});
            r.add(SliderOptions{.label = "Song", .value = 80, .max = 230, .unit = "s", .on_change = NOTHING, .passing = true});
        });
    }});
    all.push_back({"editor", "Editor", [](Recorder &r, Stage &) {
        r.page({.title = "Editor"}, [&] {
            r.add(PianoRollOptions{.label = "Lead", .notes = {{"a", 60, 0, 1, 90}, {"b", 63, 1, 0.5f, 60}, {"c", 67, 1.5f, 1, 120}, {"d", 65, 5, 0.5f, 70}}, .snap = 0.5f, .playhead = 1.8f, .loop_from = 1, .loop_to = 3, .zoom = 2, .zoom_notes = 2, .view_notes = 58, .selected = {"b", "c"}, .velocities = true, .tools = true, .on_change = NOTHING, .on_edit = NOTHING, .on_select = NOTHING, .on_view = NOTHING, .changed = true});
            r.add(PianoRollOptions{.label = "Bass", .notes = {{"", 48, 0, 1, 30}}, .length = 4, .velocities = true, .on_change = NOTHING});
        });
    }});
    all.push_back({"card_table", "Cards", [](Recorder &r, Stage &) {    // A table is a page: what lies where is the app's
        r.page({.title = "Hearts"}, [&] {
            r.add(CardPileOptions{.label = "Stock", .count = 31, .top = "2C", .size = 90, .on_press = NOTHING});
            r.add(CardPileOptions{.label = "Trick", .count = 3, .top = "QS", .face_up = true, .size = 90});
            r.add(CardPileOptions{.label = "Won", .size = 90, .on_press = NOTHING});
            r.add(PlayingCardOptions{.card = "JOKER-RED", .label = "Trump", .size = 90, .on_press = NOTHING});
            r.add(PlayingCardOptions{.card = "10H", .size = 90}), r.add(PlayingCardOptions{.card = "KS", .face_up = false, .size = 90});
            r.add(CardHandOptions{.label = "Hand", .cards = {{"", "3S"}, {"", "7H"}, {"", "JD"}, {"", "AC"}, {"", "5C", false}}, .on_play = NOTHING});
            r.add(CardHandOptions{.label = "Give away", .cards = {{"a", "2H"}, {"b", "9D"}, {"c", "KC"}}, .fan = false, .picks = true, .picked = {"b"}, .most = 3, .on_pick = NOTHING});
        });
    }});
    all.push_back({"mixing", "Mixing", [](Recorder &r, Stage &) {
        r.page({.title = "Mixing"}, [&] {
            r.add(MixerStripOptions{.label = "Drums", .level = -6, .pan = -20, .mute = true, .arm = true, .left = -9, .right = -12, .peak_left = -4, .clip_left = true, .on_level = NOTHING, .on_pan = NOTHING, .on_mute = NOTHING, .on_solo = NOTHING, .on_arm = NOTHING});
            r.add(MixerStripOptions{.level = 3, .on_level = NOTHING});
            r.add(StereoMeterOptions{.label = "Out", .left = -14, .right = -5, .peak_left = -8, .peak_right = 1, .clip_right = true, .correlation = 0.7f, .on_clear = NOTHING});
            r.add(StereoMeterOptions{.label = "Compressor", .left = -7, .min = -24, .max = 0, .hangs = true, .upright = true, .length = 120});
            r.add(StereoMeterOptions{});
            r.add(TransportOptions{.playing = true, .on_previous = NOTHING, .on_next = NOTHING, .on_play = NOTHING, .on_stop = NOTHING, .record = true, .loop = true, .on_record = NOTHING, .on_loop = NOTHING, .on_metronome = NOTHING, .tempo = 124, .on_tempo = NOTHING, .clock = [] { return static_cast<int64_t>(0); }, .position = 2130, .beats = 6, .beat_unit = 8, .loop_from = 0, .loop_to = 2880, .on_loop_ends = NOTHING});
            r.add(FaderOptions{.label = "Volume", .value = 70, .pickup = 25, .on_change = NOTHING});
            r.add(FaderOptions{.label = "Bend", .value = 0, .min = -100, .max = 100, .shows_label = false, .fill = FillFrom::Zero, .sprung = true, .on_change = NOTHING});
            r.add(DialOptions{.label = "Cutoff", .value = 30, .size = 150, .shows_label = false, .pickup = 80, .on_change = NOTHING});
        });
    }});
    all.push_back({"midi", "MIDI", [](Recorder &r, Stage &) {
        r.page({.title = "MIDI"}, [&] {
            r.add(NoteFieldOptions{.label = "Root", .value = 61, .on_change = NOTHING, .changed = true});
            r.add(NoteFieldOptions{.label = "Split", .value = 70, .max = 64, .middle_c = MiddleC::C4, .flats = true, .on_change = NOTHING, .now = "Bb3"});
            r.add(MidiMonitorOptions{.label = "In", .events = {{MidiKind::NoteOn, 1, 61, 100, "0:01", "USB"}, {MidiKind::NoteOff, 1, 61}, {MidiKind::PolyPressure, 1, 60, 5}, {MidiKind::Control, 16, 74, 64}, {MidiKind::Program, 2, 4}, {MidiKind::Pressure, 2, 0, 9}, {MidiKind::Bend, 2, 0, -8192}, {MidiKind::Clock}, {MidiKind::Start}, {MidiKind::Continue}, {MidiKind::Stop}, {MidiKind::Sysex, 0, 0, 12}, {}}, .rows = 4});
            r.add(SliderOptions{.label = "Cutoff", .value = 40, .on_change = NOTHING, .learning = true});
            r.add(TreeOptions{.label = "Program", .nodes = {{"0", "Factory"}, {"0-0", "Piano", "0", nullptr, "1"}, {"0-4", "Electric piano", "0", nullptr, "5"}, {"1", "Mine"}, {"1-0", "Bell", "1", nullptr, "1"}}, .open = {"0"}, .chosen = "0-4", .on_change = NOTHING});
        });
    }});
    all.push_back({"synth", "Synth", synth});
    all.push_back({"undone", "Boat", [](Recorder &r, Stage &) {
        r.page({.title = "Boat"}, [&] {
            r.add(ReadFirstOptions{.title = "Before you sail", .text = "The boat is yours until Sunday. Bring it back with a full tank. Whoever scratches it tells the harbour master. Dogs are welcome, but not at the wheel. After dark nobody sails without lights.",
                                   .id = "terms", .button = "I agree", .on_confirm = NOTHING});
            r.add(ReadFirstOptions{.text = "Mind the step.", .button = "All right", .tone = Tone::Success, .height = 120, .on_confirm = NOTHING});
            r.add(SlideToConfirmOptions{.label = "Cast off", .icon = &icons::arrow_right, .tone = Tone::Primary, .on_confirm = NOTHING});
            r.add(HoldToConfirmOptions{.label = "Delete the log", .icon = &icons::trash, .on_confirm = NOTHING});
            r.add(HoldToConfirmOptions{.label = "Sink it", .ms = 4000, .on_confirm = NOTHING, .disabled = true, .why_disabled = "Somebody is aboard"});
        });
    }});
    // Sections: `groups` is what the app says, and the document has it for what is there
    const std::vector<DocumentGroup> parts = {
        {"filter", "Filter", {{"cutoff", "Cutoff"}, {"drive", "Drive"}, {"filter-envelope-attack", "Attack"}, {"filter-envelope-decay", "Decay"}, {"filter-envelope-sustain", "Sustain"}, {"filter-envelope-release", "Release"}}},
        {"echo", "Echo", {{"echo-time", "Time"}, {"nobody", "Nobody"}}},
        {"amp", "Amp", {{"amp-level", "Level"}, {"wave", "Wave"}, {"drive", "Drive"}, {"how-long-an-id-can-be-before-it-has-to-be-cut-and-gets-a-hash-at-its-end", "Glide"}}},
    };
    const auto synth_parts = [](Recorder &r, Stage &) {
        r.page({.title = "Patch"}, [&] {
            r.add(ButtonOptions{.label = "Save", .primary = true, .on_press = NOTHING});
            r.add(DialOptions{.label = "Filter, Cutoff", .id = "cutoff", .value = 1000, .min = 20, .max = 20000, .unit = "Hz", .size = 200, .on_change = NOTHING, .marks = {{1000, "1k"}}, .scale = ScaleKind::Log});
            r.add(SliderOptions{.label = "Drive", .value = 30, .on_change = NOTHING});
            r.add(EnvelopeOptions{.label = "Filter envelope", .stages = envelopes::adsr(10, 200, 0.6f, 400), .on_change = NOTHING});
            r.add(SliderOptions{.label = "Echo, Time", .id = "echo-time", .value = 300, .max = 1000, .unit = "ms", .on_change = NOTHING, .hidden = true});
            r.add(FaderOptions{.label = "Amp, Level", .id = "amp-level", .value = {}, .min = -60, .max = 6, .unit = "dB", .on_change = NOTHING, .default_value = 0});
            r.add(SegmentedOptions{.label = "Amp, Wave", .id = "wave", .choices = {{"", "Sine"}, {"", "Saw"}}, .on_change = NOTHING});
            r.add(SliderOptions{.label = "Amp, Glide", .id = "how-long-an-id-can-be-before-it-has-to-be-cut-and-gets-a-hash-at-its-end", .on_change = NOTHING});
        });
    };
    all.push_back({"sections", "Patch", synth_parts, "", {}, parts});
    all.push_back({"sections_covered", "Patch", [synth_parts](Recorder &r, Stage &stage) {
        synth_parts(r, stage);
        r.add(DialogOptions{.title = "Save it?", .buttons = {{.label = "No"}, {.label = "Yes", .on_press = NOTHING}}});
    }, "", {}, parts});
    return all;
}

static bool write_pages(const std::string &directory)
{
    std::string used;
    for (const PageOf &one : pages()) {
        Scene scene(*fonts);
        Recorder recorder(*scene.stage);
        one.fill(recorder, *scene.stage);
        used += recorder.options();
        if (one.then) {
            one.then(recorder, *scene.stage);
        }
        sim::run(600);
        Json all;
        all.out = "{";
        all.add("name", one.name), all.add_raw("options", "[" + recorder.options() + "]");
        if (!one.after.empty()) {
            all.add_raw("after", one.after);
        }
        if (!one.groups.empty()) {
            all.key("groups");
            all.open('[');
            for (const DocumentGroup &group : one.groups) {
                all.open('{');
                all.add("id", group.id), all.add("label", group.label);
                all.key("has");
                all.open('{');
                for (const auto &[id, name] : group.has) {
                    all.add(id.c_str(), name);
                }
                all.close('}');
                all.close('}');
            }
            all.close(']');
        }
        all.add_raw("affordances", to_json(scene.registry(), {.app = one.name, .title = one.title, .groups = one.groups}));
        all.key("more");
        all.open('{');
        for (const Affordance &each : scene.registry().list()) {
            Json more;
            write_more(more, each);
            if (more.out != "{}") {
                all.add_raw(each.id.c_str(), more.out);
            }
        }
        all.close('}');
        std::vector<std::pair<std::string, std::string>> reads;
        for (const auto &[id, each] : recorder.made()) {
            if (each && !each->reads().empty()) {
                reads.push_back({id, each->reads()});
            }
        }
        if (!reads.empty()) {
            all.key("reads");
            all.open('{');
            for (const auto &[id, words] : reads) {
                all.add(id.c_str(), words);
            }
            all.close('}');
        }
        // Where the dial goes, from the first to the last
        Stage &stage = *scene.stage;
        all.key("dial");
        all.open('{');
        const auto here = [&] { return stage.focused() ? stage.focused()->id() + "/" + std::to_string(stage.focused_stop() + 1) : std::string(); };
        if (stage.focused()) {
            all.add("starts_at", here()), all.add("held", stage.held());
        }
        std::vector<std::string> stops;
        stage.let_go();
        if (!stage.focused()) {
            stage.press();
        }
        for (int i = 0; i < 500 && !stage.held(); i++) {
            stage.turn(-1);
        }
        for (std::string last; here() != last && !here().empty();) {
            last = here();
            stops.push_back(last);
            if (!stage.held()) {            // Held, it is the only one, which a turn takes at once
                stage.turn(1);
            }
        }
        all.add("stops", stops);
        all.close('}');
        all.close('}');
        std::ofstream file(directory + "/" + one.name + ".json");
        file << all.out << "\n";
        file.close();
        if (file.fail()) {
            return false;
        }
    }
    for (const Sample &one : samples()) {
        if (used.find("\"component\":\"" + std::string(one.name) + "\"") == std::string::npos) {
            fprintf(stderr, "no page has a %s\n", one.name);
            return false;
        }
    }
    return true;
}
