import SwiftUI

/// Every component of the kit, to look at and to try, with a switch for the skin. An app can show it as it is.
public struct Gallery: View {
    @State private var stage: Stage
    @State private var chosenSkin: Int
    @State private var shown: String?
    private let shape: ScreenShape
    private let more: [More]

    /// Something else that the app has to show, in a row at the top.
    public struct More: Identifiable {
        /// Its name.
        public let label: String
        /// What it is.
        public let detail: String
        let open: @MainActor () -> Void
        public var id: String { label }

        /// Makes one. `open` is called when a person goes there.
        public init(label: String, detail: String, open: @escaping @MainActor () -> Void) { (self.label, self.detail, self.open) = (label, detail, open) }
    }

    /// What it can begin with: the names of all components in the catalogue, a form, a synthesizer, and what only the app knows.
    public static var pages: [String] { ["form", "synth", "own_words", "own_scene"] + Specimen.groups.flatMap(\.components) }

    /// Shows the list of all components.
    ///
    /// - Parameters:
    ///   - shape: Round for a screen that is a circle.
    ///   - component: One to begin with, by its name in ``pages``.
    ///   - skin: What it looks like until a person chooses another one.
    ///   - stage: One of the app's own, such as one that a dial of its own turns. Left out, it makes one.
    ///   - more: What else the app has to show.
    public init(shape: ScreenShape = .rectangle, component: String? = nil, skin: Skin = .graphite, stage: Stage? = nil, more: [More] = []) {
        self.shape = shape
        self.more = more
        stage?.skin = skin
        _stage = State(initialValue: stage ?? Stage(skin: skin))
        _chosenSkin = State(initialValue: Skin.all.firstIndex { $0.id == skin.id } ?? 0)
        _shown = State(initialValue: component)
    }

    public var body: some View {
        StageView(stage, shape: shape) {
            if let shown {
                Specimen(shown).id(shown)
                    .safeAreaInset(edge: .top, spacing: 0) {
                        ArxIconButton(icon: .chevronLeft, label: "All components", onPress: { self.shown = nil }, variant: .ghost, size: .small)
                            .frame(maxWidth: .infinity, alignment: shape == .round ? .center : .leading)
                            .padding(.horizontal, 8)
                    }
            } else {
                ArxPage(title: "Arxenal") {
                    ForEach(more) { one in ArxRow(label: one.label, detail: one.detail, trailing: .chevron, onPress: one.open) }
                    ArxRow(label: "A form", detail: "What wasn't sent yet, and what is something else by now", id: "show-form", trailing: .chevron, onPress: { shown = "form" })
                    ArxRow(label: "A synthesizer", detail: "All that music and sound need, on one page", id: "show-synth", trailing: .chevron, onPress: { shown = "synth" })
                    ArxRow(label: "What only the app knows", detail: "Its own words for a value, places, and parts that can't be changed", id: "show-own-words", trailing: .chevron, onPress: { shown = "own_words" })
                    ArxRow(label: "In a scene of an app", detail: "A mark that somebody else gives, and fingers for what is behind", id: "show-own-scene", trailing: .chevron, onPress: { shown = "own_scene" })
                    ArxSelect(label: "Skin", choices: Skin.all.map { Choice(id: $0.id, label: $0.name) }, chosen: $chosenSkin)
                    ForEach(Specimen.groups, id: \.name) { group in
                        ArxSection(label: group.name, value: String(group.components.count))
                        ArxCard(id: Words.id(group.name) + "-card", gap: 0, flush: true) {
                            ForEach(group.components, id: \.self) { name in
                                ArxRow(label: Specimen.title(name), id: "show-" + name.replacing("_", with: "-"), trailing: .chevron, onPress: { shown = name })
                            }
                        }
                    }
                }
            }
        }
        .onChange(of: chosenSkin) { stage.skin = Skin.all[chosenSkin] }
    }
}

/// Settings that a person changes and then sends. The app compares them with what it sent last, and hears that some are something else by now.
private struct FormSample: View {
    private struct Boiler: Equatable {
        var pump = true
        var night = false
        var level = 60.0
        var low = 19.0
        var high = 23.0
        var mode = 0
        var start = 6
        var startMinute = 30
        var broker = "nas.home.arpa"
        var code = "40"
    }

    @State private var draft = Boiler(night: true, mode: 1, broker: "nas.")
    @State private var sent = Boiler()
    /// What somebody else set since then.
    @State private var level: Double? = 55
    @State private var mode: Int? = 0
    private static let modes = ["Heat", "Cool"]

    var body: some View {
        ArxPage(title: "Boiler") {
            ArxCard(id: "boiler", gap: 0, flush: true) {
                ArxRow(label: "Pump", trailing: .switch, on: $draft.pump, changed: draft.pump != sent.pump)
                ArxRow(label: "Night mode", trailing: .switch, on: $draft.night, changed: draft.night != sent.night)
            }
            ArxSlider(label: "Level", value: $draft.level, unit: "%", changed: draft.level != sent.level, now: level.map { "\(Int($0))%" } ?? "")
            ArxRangeSlider(label: "Comfort", low: $draft.low, high: $draft.high, min: 10, max: 30, unit: "\u{B0}", changed: (draft.low, draft.high) != (sent.low, sent.high))
            ArxSelect(label: "Mode", choices: Self.modes.map { Choice(label: $0) }, chosen: $draft.mode, width: .fill, changed: draft.mode != sent.mode, now: mode.map { Self.modes[$0] } ?? "")
            ArxTimePicker(label: "Start", hour: $draft.start, minute: $draft.startMinute, step: 5, changed: (draft.start, draft.startMinute) != (sent.start, sent.startMinute))
            ArxHostField(label: "Broker", value: $draft.broker, changed: draft.broker != sent.broker)
            ArxCodeField(label: "Code", value: $draft.code, digits: 4, changed: draft.code != sent.code)
            ArxFlow {
                ArxButton(label: "Discard", variant: .soft, tone: .neutral, onPress: { draft = sent }).arxDisabled(draft == sent)
                ArxButton(label: "Save", primary: true, onPress: {
                    sent = draft
                    (level, mode) = (nil, nil)
                }).arxDisabled(draft == sent)
            }
        }
    }
}

/// A sound whose numbers mean nothing to a person: only the app knows what they are. Some of it can be fixed, and there may be nothing to turn.
private struct OwnWordsSample: View {
    @Environment(Stage.self) private var stage
    @State private var step = 89.0
    @State private var low = 30.0
    @State private var high = 80.0
    @State private var isFixed = true
    @State private var knows = true
    @State private var hasNoDial = false
    @State private var names = false
    @State private var address = "192.168.1.5"
    @State private var done = ""
    @State private var stages = [
        EnvelopeStage(id: "attack", label: "Attack", place: 0.3, steps: 128), EnvelopeStage(id: "decay", label: "Decay", place: 0.5, steps: 128),
        EnvelopeStage(id: "sustain", label: "Sustain", level: 0.6, levelSteps: 128), EnvelopeStage(id: "release", label: "Release", place: 0.4, steps: 128)
    ]

    private func hertz(_ step: Double) -> String {
        guard knows else { return "" }
        let hertz = 20 * pow(1000, step / 200)
        return hertz < 1000 ? "\(Int(hertz)) Hz" : "\((hertz / 100).rounded() / 10) kHz"
    }

    var body: some View {
        ArxPage(title: "Own words") {
            ArxSlider(label: "Cutoff", value: $step, max: 200, says: hertz, onlySays: true)
            ArxRangeSlider(label: "Band", low: $low, high: $high, max: 200, lowSays: hertz, highSays: hertz, disabledParts: isFixed ? [DisabledPart(part: "low", why: "The filter has no lower end")] : [])
            ArxEnvelope(label: "Filter", stages: $stages, disabledParts: isFixed ? [DisabledPart(part: "attack", why: "The sample has its own")] : [],
                        partNames: names ? [PartName(part: "attack", name: "Bite"), PartName(part: "sustain", name: "Hold")] : [])
            ArxMixerStrip(MixerStripOptions(label: "Out", level: 100, min: 0, max: 127, levelSteps: 127, pan: 0, panMin: -64, panMax: 63, onLevel: { _ in }, onPan: { _ in }, onMute: { _ in },
                                            levelSays: { "\(Int($0))" }, panSays: { $0 == 0 ? "Middle" : "\(Int(abs($0))) \($0 < 0 ? "left" : "right")" }, disabledParts: isFixed ? [DisabledPart(part: "mute")] : [],
                                            partNames: names ? [PartName(part: "mute", name: "Quiet", letter: "Q")] : []))
            ArxTransport(TransportOptions(id: "host", tempo: 120, onTempo: { _ in }, tempoSays: { _ in "Host" }, disabledParts: isFixed ? [DisabledPart(part: "tempo", why: "It follows the host")] : []))
            ArxFlow { ArxPlayingCard(id: "hidden", faceUp: false) }
            ArxToggle(label: "Some parts are fixed", on: $isFixed, width: .fill)
            ArxToggle(label: "The app knows the words", on: $knows, width: .fill)
            ArxToggle(label: "The app names the parts", on: $names, width: .fill)
            ArxToggle(label: "There is nothing to turn", on: $hasNoDial, width: .fill)
            ArxIpv4Field(label: "Gateway", value: $address, onDone: { done = $0 })
            ArxText(text: done.isEmpty ? "Not sent yet" : "Sent: \(done)")
            ArxTimePicker(TimePickerOptions(label: "Lap", hour: 0, minute: 58, second: 30))
        }
        .onChange(of: hasNoDial) { stage.dial = hasNoDial ? .noDial : .onThisDevice }
    }
}

/// What an app needs that has a scene of its own, and maybe a dial: it says which part has the mark, writes names itself, and gets the fingers that aren't for the kit.
private struct OwnSceneSample: View {
    private static let parts = ["", "attack", "decay", "sustain", "release"]
    @State private var part = 1
    @State private var isHeld = false
    @State private var isEmpty = false
    @State private var behind = 0
    @State private var mix = 20.0

    var body: some View {
        let marked = Self.parts[part]
        ArxPage(title: "A scene of an app") {
            ArxEnvelope(EnvelopeOptions(label: "Amp", stages: .adsr, markedPart: marked, markedPartHeld: isHeld))
            ArxSegmented(label: "Marked", choices: ["None", "A", "D", "S", "R"], chosen: $part, width: .fill)
            ArxToggle(label: "Held there", on: $isHeld, width: .fill)
            ZStack {
                Color.clear.contentShape(Rectangle()).onTapGesture { behind += 1 }.accessibilityHidden(true)
                ArxDial(label: "Mix", value: $mix, size: 200, showsLabel: false, letsThrough: true)
            }
            .frame(height: 210)
            ArxText(text: "Behind it: \(behind)")
            ArxColorPicker(ColorPickerOptions(label: "Living room", hue: 210, size: 260, saturation: 60, emptyMiddle: isEmpty))
            ArxToggle(label: "Nothing in the middle", on: $isEmpty, width: .fill)
            ArxTransport(TransportOptions(id: "host", tempo: 120, onTempo: { _ in }, tempoUnit: "BPM"))
            ArxMixerStrip(MixerStripOptions(label: "Out", level: -6, levelUnit: "dBFS", onLevel: { _ in }))
        }
    }
}

/// A log, and a button that adds to it.
private struct LogSample: View {
    @State private var lines = ["10:02 Oil 2.1 bar", "10:03 Running", "10:07 Oil 2.4 bar", "10:11 Water 61\u{B0}", "10:15 Water 74\u{B0}", "10:20 Water 80\u{B0}", "10:21 Fan on"]

    var body: some View {
        ArxLogView(label: "Engine", lines: lines, rows: 5)
        ArxButton(label: "One more", size: .small, onPress: { lines.append("10:\(21 + lines.count) Water \(80 + lines.count % 7)\u{B0}") })
    }
}

/// Words that go by, with a way to stop them: who shows them for more than five seconds beside other things owes people that.
private struct MarqueeSample: View {
    @State private var moves = true

    var body: some View {
        ArxMarquee(text: "Night Drive, live from the harbour on the last evening of the year", title: true, moves: moves)
        ArxMarquee(text: "The Lanterns", muted: true, align: .center)
        ArxMarquee(text: "These words are too long for their place, and stand still. Whoever can't see them hears all of them", moves: false)
        ArxToggle(label: "Let it move", on: $moves)
    }
}

/// How something lies, with what an app does for it: it remembers what was taken away, and sets it to zero.
private struct MotionSample: View {
    let name: String
    @State private var zero = 0.0

    var body: some View {
        switch name {
        case "level":
            ArxLevel(label: "Table", x: 2.3 - zero, y: -1.4, twoAxes: true, size: 150, onZero: { zero = 2.3 })
            ArxLevel(label: "Shelf", x: -0.4)
        case "attitude": ArxAttitude(label: "Boat", pitch: 8, roll: 14)
        case "compass":
            ArxCompass(label: "Course", heading: 271, target: 300, size: 170, onCalibrate: {})
            ArxCompass(label: "Needle", heading: 38, points: 16, fixed: true, size: 150)
        default:
            ArxAxes(label: "Shaking", x: -3.2, y: 1.1, z: 9.4, onZero: {})
            ArxAxes(label: "Turning", kind: .rotation, x: 90, z: -12)
        }
    }
}

/// One component as an example, in a few of its forms.
/// A search that only its app has: this never sees it, and gives a new one with the mark of the one that was there.
private struct KeptElsewhere: View {
    @State private var kept = (text: "Late trains to Oslo", mark: 1)
    @State private var draft = ""

    var body: some View {
        ArxUnseenField(label: "Search", entered: !kept.text.isEmpty, mark: String(kept.mark), value: $draft, allowEmpty: true, onDone: { text, from, _ in
            guard from == String(kept.mark) else { return }         // Another one was there by then: what was typed stays, and the next press means that one
            kept = (text, kept.mark + 1)
            draft = ""
        })
    }
}

struct Specimen: View {
    @Environment(Stage.self) private var stage
    @State private var open = false
    @State private var must = false
    private let name: String

    init(_ name: String) { self.name = name }

    static let groups: [(name: String, components: [String])] = [
        ("Layout", ["page"]),
        ("Buttons and switches", ["button", "icon_button", "segmented", "toggle", "checkbox", "radio", "chip"]),
        ("Values", ["slider", "fader", "range_slider", "dial", "number", "rating", "progress", "progress_ring", "gauge", "spinner", "skeleton", "stat", "sparkline", "reading", "cell", "cell_grid"]),
        ("Charts", ["line_chart", "bar_chart", "level_meter", "range_bar", "donut", "usage_bar"]),
        ("Showing things", ["badge", "avatar", "card", "row", "section", "divider", "text", "marquee", "alert", "empty", "timeline", "steps", "breadcrumb", "table"]),
        ("More to show", ["qr_code", "log_view", "key_values", "code_block", "badge_row", "step_progress", "status_dot"]),
        ("Choosing and moving", ["tabs", "dots", "carousel", "list", "wheel", "select", "menu", "radial", "accordion", "pager", "bottom_bar"]),
        ("More to choose with", ["tree", "transfer_list", "tag_field", "combo_box", "stepper", "pin_pad", "pad", "reorder_list"]),
        ("Over other things", ["dialog", "sheet", "popover", "chooser", "drawer", "toast", "hint"]),
        ("Codes, times, colours, days", ["keypad", "time_picker", "color_picker", "calendar"]),
        ("Dates and lengths of time", ["date_field", "date_range", "time_field", "duration_field", "countdown", "stopwatch", "clock", "weekdays", "date_picker"]),
        ("Motion and orientation", ["level", "attitude", "compass", "axes"]),
        ("Air and weather", ["thermometer", "hygrometer", "barometer", "altimeter", "air_quality", "light_level", "wind"]),
        ("Power and place", ["battery", "power_meter", "position"]),
        ("Near and far", ["distance", "presence", "tank", "scale"]),
        ("Body", ["pulse"]),
        ("Addresses and networks", ["ipv4_field", "ipv6_field", "prefix_field", "mask_field", "cidr_field", "port_field", "mac_field", "host_field", "signal", "network_row"]),
        ("Colour", ["color_field", "alpha_slider", "channels", "swatches", "color_well", "gradient_field"]),
        ("Text and codes", ["keyboard", "text_field", "secret_field", "unseen_field", "search_field", "code_field", "hex_field"]),
        ("For what can't be undone", ["hold_to_confirm", "slide_to_confirm", "read_first"]),
        ("Shaping sound", ["envelope", "waveform", "scope", "spectrum"]),
        ("Playing", ["keys", "step_sequencer", "piano_roll", "clip_grid", "scale_chooser"]),
        ("Mixing", ["mixer_strip", "stereo_meter"]),
        ("Notes and messages", ["note_field", "midi_monitor"]),
        ("Surfaces", ["note_lanes", "mpe_keys", "xy_field", "xyz_surface"]),
        ("Music", ["transport", "now_playing"]),
        ("Cards", ["playing_card", "card_hand", "card_pile"])
    ]

    static func title(_ name: String) -> String {
        let known = ["ipv4": "IPv4", "ipv6": "IPv6", "cidr": "CIDR", "mac": "MAC", "qr": "QR", "pin": "PIN", "midi": "MIDI", "mpe": "MPE", "xy": "X-Y", "xyz": "X-Y-Z"]
        let words = name.split(separator: "_").map(String.init), first = words.first ?? ""
        return ([known[first] ?? first.prefix(1).uppercased() + first.dropFirst()] + words.dropFirst()).joined(separator: " ")
    }

    var body: some View {
        switch name {
        case "page": page
        case "form": FormSample()
        case "synth": SynthSample()
        case "own_words": OwnWordsSample()
        case "own_scene": OwnSceneSample()
        case "list": list
        case "radial": radial
        case "now_playing": nowPlaying
        case "dial", "keypad", "pin_pad", "color_picker", "calendar", "keyboard": ArxPage(centered: true) { example }
        case "search_field": search
        default: ArxPage(title: Self.title(name), centered: true) { example }
        }
    }

    @ViewBuilder private var example: some View {
        switch name {
        case "button", "icon_button", "segmented", "toggle", "checkbox", "radio", "chip": controls
        case "slider", "range_slider", "dial", "number", "rating": numbers
        case "progress", "progress_ring", "gauge", "spinner", "skeleton", "stat", "sparkline", "reading": measures
        case "marquee": MarqueeSample()
        case "badge", "avatar", "card", "row", "section", "divider", "text": things
        case "alert", "empty", "timeline", "steps", "breadcrumb", "table": reports
        case "tabs", "dots", "carousel", "wheel", "select", "menu", "accordion": choosing
        case "pager", "bottom_bar", "pad", "reorder_list", "donut", "usage_bar", "status_dot": moving
        case "clock", "weekdays", "date_picker": week
        case "level", "attitude", "compass", "axes": MotionSample(name: name)
        case "thermometer", "hygrometer", "barometer", "altimeter", "air_quality", "light_level", "wind": weather
        case "battery", "power_meter", "position", "distance", "presence", "tank", "scale", "pulse": around
        case "dialog", "sheet", "popover", "chooser", "drawer", "toast", "hint": overlays
        case "ipv4_field", "ipv6_field", "prefix_field", "mask_field", "cidr_field", "port_field", "mac_field", "host_field", "signal", "network_row": networks
        case "color_field", "alpha_slider", "channels", "swatches", "color_well", "gradient_field": colours
        case "keyboard", "text_field", "secret_field", "unseen_field", "code_field", "hex_field": texts
        case "line_chart", "bar_chart", "level_meter", "range_bar": charts
        case "qr_code", "log_view", "key_values", "code_block", "badge_row", "step_progress": showing
        case "tree", "transfer_list", "tag_field", "combo_box", "stepper": picking
        case "date_field", "date_range", "time_field", "duration_field", "countdown", "stopwatch": dates
        case "hold_to_confirm", "slide_to_confirm", "read_first": confirming
        case "fader", "cell", "cell_grid", "envelope", "waveform", "scope", "spectrum", "keys", "step_sequencer", "piano_roll", "clip_grid", "scale_chooser", "mixer_strip", "stereo_meter", "note_field",
             "midi_monitor", "transport": SoundSample(name: name)
        case "note_lanes", "mpe_keys", "xy_field", "xyz_surface", "playing_card", "card_hand", "card_pile": SurfaceSample(name: name)
        default: pickers
        }
    }

    @ViewBuilder private var controls: some View {
        switch name {
        case "button":
            ArxFlow {
                ArxButton(label: "Save")
                ArxButton(label: "Cancel", variant: .soft, tone: .neutral)
            }
            ArxFlow {
                ArxButton(label: "Share", icon: .share, variant: .outline)
                ArxButton(label: "Skip", variant: .ghost)
            }
            ArxFlow {
                ArxButton(label: "Delete", icon: .trash, variant: .soft, tone: .danger, size: .small)
                ArxButton(label: "Off", size: .small).arxDisabled()
                ArxButton(label: "Busy", size: .small).arxLoading()
            }
            ArxButton(label: "Start the timer", icon: .play, width: .fill)
        case "icon_button":
            ArxFlow {
                ArxIconButton(icon: .heart, label: "Like", onPress: nil, variant: .solid)
                ArxIconButton(icon: .settings, label: "Settings", onPress: nil)
                ArxIconButton(icon: .bell, label: "Alerts", onPress: nil, variant: .outline)
                ArxIconButton(icon: .more, label: "More", onPress: nil, variant: .ghost)
            }
        case "segmented":
            ArxSegmented(SegmentedOptions(label: "Period", choices: ["Day", "Week", "Month"], chosen: 1))
            ArxSegmented(label: "Mode", choices: [Choice(id: "heat", icon: .flame), Choice(id: "cool", icon: .snow), Choice(id: "off", icon: .power)])
        case "toggle":
            ArxToggle(ToggleOptions(label: "Wi-Fi", on: true, width: .fill))
            ArxToggle(label: "Bluetooth", width: .fill)
            ArxToggle(ToggleOptions(label: "Night light", on: true, width: .fill))
            ArxToggle(ToggleOptions(label: "Garage", on: nil, width: .fill))
        case "checkbox":
            ArxCheckbox(CheckboxOptions(label: "Flour", on: true, width: .fill))
            ArxCheckbox(label: "Two eggs", width: .fill)
            ArxCheckbox(CheckboxOptions(label: "Sold out", on: true, width: .fill)).arxDisabled()
        case "radio":
            ArxRadio(RadioOptions(label: "Size", choices: ["Small", "Medium", "Large"], chosen: 1))
        default:
            ArxFlow {
                ArxChip(ChipOptions(label: "Vegan", on: true))
                ArxChip(label: "Quick", icon: .clock)
                ArxChip(ChipOptions(label: "Spicy", icon: .flame, on: true))
                ArxChip(label: "Baking")
            }
        }
    }

    @ViewBuilder private var numbers: some View {
        switch name {
        case "slider":
            ArxSlider(SliderOptions(label: "Volume", value: 40, unit: "%"))
            ArxSlider(SliderOptions(label: "Balance", value: -3, min: -10, max: 10))
            ArxSlider(SliderOptions(id: "light", value: 70, icon: .sun))
            ArxSlider(SliderOptions(label: "Boiler", value: nil, max: 90, unit: "\u{B0}", defaultValue: 50, mustReach: true))
        case "range_slider": ArxRangeSlider(RangeSliderOptions(label: "Comfort", low: 19, high: 23, min: 10, max: 30, unit: "\u{B0}"))
        case "dial": ArxDial(DialOptions(label: "Living room", value: 21.5, min: 5, max: 30, step: 0.5, unit: "\u{B0}", icon: .flame))
        case "number":
            ArxNumber(NumberOptions(label: "Servings", value: 4, min: 1, max: 12, width: .fill))
            ArxNumber(NumberOptions(id: "minutes", value: 0, max: 90, unit: "min"))
            ArxNumber(NumberOptions(label: "Guests", value: nil, width: .fill))
        default: ArxRating(RatingOptions(value: 3))
        }
    }

    @ViewBuilder private var measures: some View {
        switch name {
        case "progress":
            ArxProgress(label: "Downloading", value: 0.64)
            ArxProgress(value: 0.9, tone: .success)
            ArxProgress(value: 0.15, tone: .danger)
        case "progress_ring":
            ArxFlow(gap: 28) {
                ArxProgressRing(value: 0.72)
                ArxProgressRing(value: 0.35, text: "2:10", tone: .warning)
            }
        case "gauge":
            ArxGauge(label: "Pressure", value: 1.9, max: 4, step: 0.1, unit: "bar",
                     bands: [Band(to: 1, tone: .warning), Band(to: 2.5, tone: .success), Band(to: 4, tone: .danger)])
        case "spinner":
            ArxFlow(gap: 28) {
                ArxSpinner(size: .small)
                ArxSpinner(size: .medium)
                ArxSpinner(size: .large)
            }
        case "skeleton":
            ArxSkeleton(shape: .circle, width: .natural, height: 52)
            ArxSkeleton(shape: .line)
            ArxSkeleton(shape: .line, width: .points(150))
        case "stat":
            ArxStat(label: "Outside", value: "18.4", unit: "\u{B0}C", change: "2.1 since yesterday", trend: .up, icon: .sun)
            ArxStat(label: "Visitors", value: "812", change: "4%", changeTone: .danger, trend: .down)
        case "reading":
            ArxReading(label: "Room", value: 21.5, step: 0.5, unit: "\u{B0}C", past: [19, 19, 19.5, 20, nil, nil, 20.5, 20.5, 21, 21, 21.5])
            ArxReading(label: "Hall", value: 21.1, step: 0.1, unit: "\u{B0}C", past: [21, 21.1, 21, 21, 21.1, 21, 21.1], leastStep: 0.1)
            ArxReading(label: "Door", text: "Open")
            ArxReading(label: "Cellar", unit: "%", past: [60, 62, nil, 61, nil])
            ArxReading(label: "Water in the tank by the pier", value: 482, unit: "l", past: [700, 690, 640, 600, 590, 530, 482], tone: .success)
        default:
            ArxSparkline(label: "Outside", values: [3, 4, 3.5, 5, 6, 5.2, 7, 6.4, 8, 7.5], step: 0.1, unit: "\u{B0}")
            ArxSparkline(label: "Visitors", values: [3, 6, 4, 8, 5, 9, 7], marked: 5, bars: true)
            ArxSparkline(label: "Cellar", values: [11, 12, nil, 12, 13, nil, nil, 11, 12, 14], unit: "\u{B0}")
        }
    }

    @ViewBuilder private var things: some View {
        switch name {
        case "badge":
            ArxFlow {
                ArxBadge(text: "3")
                ArxBadge(text: "New", tone: .success)
                ArxBadge(text: "99+", tone: .danger)
                ArxBadge()
            }
            ArxFlow {
                ArxBadge(text: "Beta", variant: .soft)
                ArxBadge(text: "Paused", tone: .warning, variant: .outline)
            }
        case "avatar":
            ArxFlow(gap: 14) {
                ArxAvatar(name: "Ada Byron", size: .large, dot: true)
                ArxAvatar(name: "Max", tone: .success)
                ArxAvatar(icon: .person, tone: .neutral)
            }
        case "card":
            ArxCard(title: "Kitchen", text: "Two lights are on, and the window is open.", icon: .bulb)
            ArxCard(title: "Heating") { ArxSlider(SliderOptions(id: "heat", value: 60, icon: .flame)) }
        case "row":
            ArxSection(label: "Home", value: "4 devices")
            ArxCard(gap: 0, flush: true) {
                ArxRow(label: "Wi-Fi", value: "Attic", icon: .wifi, trailing: .chevron, onPress: {})
                ArxRow(RowOptions(label: "Porch", detail: "On until sunrise", icon: .bulb, tone: .primary, trailing: .switch, on: true))
                ArxRow(RowOptions(label: "Ada Byron", avatar: "Ada Byron", trailing: .check, on: true))
                ArxRow(label: "Forget", icon: .trash, tone: .danger, onPress: {})
            }
        case "section":
            ArxSection(label: "Network", value: "2 devices")
            ArxRow(label: "Address", value: "192.168.1.7")
        case "divider":
            ArxDivider()
            ArxDivider(label: "or")
        default:
            ArxText(text: "Good morning", title: true)
            ArxText(text: "It will rain from four until about seven, so take a coat.", muted: true)
        }
    }

    @ViewBuilder private var reports: some View {
        switch name {
        case "alert":
            ArxAlert(title: "Update ready", text: "It takes two minutes.", canClose: true)
            ArxAlert(title: "Saved", tone: .success)
            ArxAlert(title: "Battery low", text: "The front door lock has a week left.", tone: .warning)
        case "empty": ArxEmpty(icon: .music, title: "No music", text: "Add some and it shows up here.", action: "Add some")
        case "timeline":
            ArxTimeline(moments: [
                Moment(title: "Picked up", detail: "In Berlin", time: "9:12"),
                Moment(title: "On the way", detail: "Three stops before you", time: "13:40"),
                Moment(title: "Delivered", done: false)
            ])
        case "steps": ArxSteps(steps: ["Cart", "Address", "Pay", "Done"], now: 2)
        case "breadcrumb": ArxBreadcrumb(label: "Folder", path: [Choice(id: "home", label: "Home", icon: .home), "Music", "Albums", "Live"])
        default:
            ArxTable(head: ["City", "High", "Low"],
                     rows: [["Oslo", "4", "-2"], ["Lisbon", "17", "11"], ["San Francisco", "15", "9"], ["Tokyo", "12", "5"]],
                     align: [.left, .right, .right])
        }
    }

    @ViewBuilder private var choosing: some View {
        switch name {
        case "tabs":
            ArxTabs(TabsOptions(label: "View", choices: ["Lights", "Heat", "Music"], chosen: 1))
            ArxTabs(TabsOptions(label: "Day", choices: ["Monday", "Tuesday", "Wednesday", "Thursday"], chosen: 1))
        case "dots": ArxDots(count: 5, now: 2)
        case "carousel":
            ArxCarousel(label: "Rooms") {
                ForEach(["Kitchen", "Attic", "Garden"], id: \.self) { room in
                    ArxCarouselPage(room) { ArxStat(label: room, value: "21", unit: "\u{B0}C") }
                }
            }
        case "wheel": ArxWheel(WheelOptions(label: "Brew", items: ["Filter", "Espresso", "Lungo", "Ristretto"], chosen: 1))
        case "select":
            ArxSelect(label: "Output", choices: [Choice(label: "Kitchen speaker", icon: .speaker), "Headphones"])
            ArxSelect(SelectOptions(choices: ["One"], chosen: -1))
        case "menu":
            ArxFlow {
                ArxMenu(label: "Share", icon: .share, items: [MenuItem(label: "Copy"), MenuItem(label: "Send"), MenuItem(label: "Delete", tone: .danger)])
                ArxMenu(id: "round", icon: .more, items: [MenuItem(label: "Copy", icon: .edit), MenuItem(label: "Share", icon: .share), MenuItem(label: "Delete", icon: .trash)], radial: true)
            }
        default:
            ArxAccordion(AccordionOptions(label: "Filter", icon: .drop, text: "Rinse it every week, and change it when the light turns red.", open: true))
            ArxAccordion(label: "Water", icon: .info) { ArxSlider(SliderOptions(label: "Hardness", value: 40)) }
            ArxAccordion(label: "Beans")
        }
    }

    @ViewBuilder private var overlays: some View {
        switch name {
        case "dialog":
            ArxButton(label: "Delete", tone: .danger, onPress: { open = true })
                .arxDialog(isPresented: $open, DialogOptions(
                    title: "Delete this recipe?", text: "It is gone from all your devices.", icon: .trash, tone: .danger,
                    buttons: [DialogButton(label: "Keep"), DialogButton(label: "Delete", tone: .danger)]
                ))
            ArxButton(label: "Tide", variant: .soft, onPress: { must = true })
                .arxDialog(isPresented: $must, DialogOptions(title: "The tide is falling", text: "Say where you go.", buttons: [DialogButton(label: "Stay"), DialogButton(label: "Leave")], canLeave: false))
        case "sheet":
            ArxButton(label: "Lamp", onPress: { open = true })
                .arxSheet(isPresented: $open, SheetOptions(title: "Lamp")) {
                    ArxSlider(SliderOptions(label: "Brightness", value: 60, unit: "%"))
                    ArxToggle(ToggleOptions(label: "Follow the sun", on: true, width: .fill))
                    ArxSegmented(label: "Colour", choices: ["Warm", "Cool"], width: .fill)
                }
        case "popover":
            ArxButton(label: "Volume", icon: .speaker, onPress: { open = true })
                .arxPopover(isPresented: $open) {
                    ArxSlider(SliderOptions(label: "Kitchen", value: 30))
                    ArxToggle(label: "Mute", width: .fill)
                }
        case "chooser":
            ArxButton(label: "Go to", onPress: {
                stage.chooser(ChooserOptions(id: "places", list: ListOptions(title: "Go to", id: "places", count: Self.places.count, item: { Self.places[$0] })))
            })
        case "drawer":
            ArxButton(label: "Places", icon: .menu, onPress: { open = true })
                .arxDrawer(isPresented: $open, DrawerOptions(title: "House", choices: Self.places.map { Choice(label: $0.label, icon: $0.icon) }, chosen: 1))
        case "toast":
            ArxButton(label: "Archive", onPress: { stage.toast(ToastOptions(text: "Moved to the archive", icon: .check, action: "Undo")) })
        default:
            ArxIconButton(icon: .heart, label: "Like", onPress: { open = true }).arxHint(isPresented: $open, "Like this song")
        }
    }

    @ViewBuilder private var pickers: some View {
        switch name {
        case "keypad": ArxKeypad(label: "Enter the code")
        case "pin_pad": ArxPinPad(label: "Front door", tries: 3)
        case "time_picker": ArxTimePicker(TimePickerOptions(label: "Wake up", hour: 6, minute: 45, step: 5))
        case "color_picker":
            ArxColorPicker(ColorPickerOptions(label: "Lamp", hue: 200, light: 55))
            ArxColorPicker(ColorPickerOptions(label: "Glow", hue: 200, light: 55, saturation: 70, alpha: 80))
            ArxColorPicker(ColorPickerOptions(label: "Accent", hue: 210, light: 60, saturation: 60, alpha: 80, layout: .square))
            ArxColorPicker(ColorPickerOptions(label: "Ground", hue: 40, light: 60, saturation: 90, alpha: 80, layout: .sliders))
        case "calendar":
            ArxCalendar(CalendarOptions(date: .day(ArxDate(year: 2026, month: 12, day: 22)), marked: { $0.day % 9 == 4 }))
            ArxCalendar(CalendarOptions(label: "Booked", date: .day(ArxDate(year: 2027, month: 3, day: 4)), allowEmpty: true, first: "2027-03-03", last: "2027-04-20"))
        default: ArxTransport(TransportOptions(playing: true, onPrevious: {}, onNext: {}))
        }
    }

    @ViewBuilder private var networks: some View {
        switch name {
        case "ipv4_field":
            ArxIpv4Field(Ipv4FieldOptions(label: "Address", value: "192.168.1.10", kind: .host, prefix: 24))
            ArxIpv4Field(Ipv4FieldOptions(label: "Router", value: "8.8.8.8", kind: .private, changed: true))
            ArxIpv4Field(label: "DNS", required: true)
        case "ipv6_field":
            ArxIpv6Field(Ipv6FieldOptions(label: "Router", value: "fe80::1"))
            ArxIpv6Field(Ipv6FieldOptions(label: "Address", value: "2001:db8:85a3::8a2e:370:7348"))
        case "prefix_field":
            ArxPrefixField(label: "Prefix")
            ArxPrefixField(label: "Prefix, IPv6", family: .v6)
        case "mask_field": ArxMaskField(MaskFieldOptions(label: "Mask", value: "255.255.252.0"))
        case "cidr_field":
            ArxCidrField(CidrFieldOptions(label: "Route", value: "10.0.0.0/8"))
            ArxCidrField(CidrFieldOptions(label: "Route, IPv6", value: "2001:db8::/32"))
        case "port_field":
            ArxPortField(PortFieldOptions(label: "Port", value: 1883, names: true))
            ArxPortField(PortFieldOptions(label: "Web", changed: true, now: "8080"))
            ArxPortField(PortFieldOptions(label: "Second", value: 8443, allowEmpty: true))
            ArxPortField(PortFieldOptions(label: "Printer", value: nil, allowEmpty: true))
        case "mac_field":
            ArxMacField(MacFieldOptions(label: "Device", value: "da:a1:19:00:3f:07"))
            ArxMacField(MacFieldOptions(label: "Router", value: "001a2b3c4d5e", separator: "-"))
        case "host_field":
            ArxHostField(HostFieldOptions(label: "Broker", value: "nas.home.arpa"))
            ArxHostField(HostFieldOptions(label: "Backup", value: "10.0.0.25"))
        case "signal":
            ArxFlow { ForEach([-30, -50, -65, -80, -95], id: \.self) { ArxSignal(dbm: $0) } }
            ArxFlow {
                ArxSignal(share: 0.6, size: .small)
                ArxSignal(share: 0.6, size: .large)
            }
            ArxSignal(dbm: -112, label: "Shore", showsDbm: true, noneAt: -120, bestAt: -40)
            ArxSignal(label: "Radio", known: false, showsDbm: true)
        default:
            ArxCard(id: "networks", gap: 0, flush: true) {
                ArxNetworkRow(name: "Attic", dbm: -48, secured: true, inUse: true, onPress: {})
                ArxNetworkRow(name: "Caf\u{E9}", share: 0.3, onPress: {})
                ArxNetworkRow(name: "Seen only", dbm: -84, secured: true)
            }
        }
    }

    @ViewBuilder private var colours: some View {
        switch name {
        case "color_field":
            ArxColorField(ColorFieldOptions(label: "Accent", value: "#3d9bff"))
            ArxColorField(ColorFieldOptions(label: "Glow", value: "#ffc93ccc", alpha: true))
        case "alpha_slider":
            ArxAlphaSlider(AlphaSliderOptions(label: "Tint", color: 0x3D9BFF, value: 40))
            ArxAlphaSlider(AlphaSliderOptions(color: 0xFF6F73, value: 80))
        case "channels":
            ArxChannels(ChannelsOptions(label: "Accent", value: "#3d9bff"))
            ArxChannels(ChannelsOptions(label: "Glow", value: "#ffc93ccc", space: .hsl, alpha: true))
        case "swatches":
            ArxSwatches(SwatchesOptions(label: "Paint", colors: ["#ff6f73", "#ffc93c", "#62e3a5", "#3d9bff", "#25164f", "#ffffff", "#3d9bff80"].map { Swatch(color: $0) }, value: "#62e3a5"))
        case "gradient_field":
            ArxGradientField(GradientFieldOptions(label: "Evening", value: "#17181e 0%, #7a4bff 35%, #ff6f73 70%, #ffc93c 100%"))
            ArxGradientField(GradientFieldOptions(label: "Fade", value: "#3d9bffff, #3d9bff00", alpha: true))
        default:
            ArxCard(id: "colours", gap: 0, flush: true) {
                ArxColorWell(ColorWellOptions(label: "Accent", value: "#3d9bff"))
                ArxColorWell(ColorWellOptions(label: "Glow", value: "#ffc93ccc", alpha: true, layout: .ring))
                ArxColorWell(ColorWellOptions(label: "Ground", value: "#25164f", layout: .sliders))
                ArxColorWell(ColorWellOptions(label: "Flag", value: "#62e3a5", allowEmpty: true))
                ArxColorWell(ColorWellOptions(label: "Hull", value: nil, allowEmpty: true))
            }
        }
    }

    @ViewBuilder private var texts: some View {
        switch name {
        case "keyboard": ArxKeyboard(label: "Keys")
        case "text_field":
            ArxTextField(TextFieldOptions(label: "Room", value: "Zo\u{EB}'s attic"))
            ArxTextField(label: "Mail", placeholder: "you@home.example", kind: .email)
            ArxTextField(TextFieldOptions(label: "Short", value: "Too short", validate: { $0.count < 6 ? Verdict() : Verdict(valid: false, why: "At most five letters") }))
        case "secret_field":
            ArxSecretField(SecretFieldOptions(label: "Password", value: "hunter2"))
            ArxSecretField(label: "New password", placeholder: "At least eight letters", required: true)
        case "unseen_field":
            KeptElsewhere()
            ArxUnseenField(label: "Greeting", entered: false, placeholder: "What callers hear")
            ArxUnseenField(label: "Note", entered: nil)
        case "code_field":
            ArxCodeField(CodeFieldOptions(label: "Pairing code", value: "482913"))
            ArxCodeField(label: "Key", digits: 4, letters: true)
        default:
            ArxHexField(HexFieldOptions(label: "Address", value: "3f42a10c", separator: ":"))
            ArxHexField(HexFieldOptions(label: "Key", bytes: 16, value: "00112233445566778899aabbccddeeff", separator: " ", group: 2))
        }
    }

    @ViewBuilder private var charts: some View {
        let week = zip(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], [3, 7.5, 12, 9, 11.5, 14, 13])
        switch name {
        case "line_chart":
            ArxLineChart(LineChartOptions(label: "Outside", points: week.map { ChartPoint(label: $0, value: $1) }, point: 3, step: 0.5, unit: "\u{B0}", filled: true))
            ArxLineChart(LineChartOptions(label: "Heat", points: week.map { ChartPoint(label: $0.0) }, series: [
                ChartSeries(label: "Inside", values: [20, 21, 21, 20, 22, 21, 21]), ChartSeries(label: "Outside", values: [3, 7, 12, 9, nil, 14, 13]), ChartSeries(label: "Cellar", values: [11, nil, 12, nil, nil, 13, 12])
            ], unit: "\u{B0}", height: 110))
        case "bar_chart":
            ArxBarChart(BarChartOptions(label: "Rain", points: zip(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], [4, 1, 12, 7, 9, 3]).map { ChartPoint(label: $0, value: $1) }, unit: "mm", height: 90))
            ArxBarChart(BarChartOptions(label: "Balance", points: zip(["Jan", "Feb", "Mar", "Apr", "May"], [40, -14, -30, 22, 35]).map { ChartPoint(label: $0, value: $1) }, point: 2, tone: .success, height: 90))
        case "level_meter":
            ArxLevelMeter(label: "Left", value: 62, peak: 84, unit: "%", bands: [Band(to: 70, tone: .success), Band(to: 90, tone: .warning), Band(to: 100, tone: .danger)])
            ArxLevelMeter(label: "Right", value: 93, unit: "%", bands: [Band(to: 70, tone: .success), Band(to: 90, tone: .warning), Band(to: 100, tone: .danger)])
            ArxLevelMeter(label: "Load", value: 1.4, peak: 2.6, max: 4, step: 0.1)
        default:
            ArxRangeBar(label: "Humidity", value: 48, low: 40, high: 60, unit: "%")
            ArxRangeBar(label: "Pressure", value: 1034, low: 1000, high: 1020, min: 950, max: 1050, unit: "hPa")
            ArxRangeBar(label: "pH", value: 5.4, low: 6.5, high: 7.5, min: 0, max: 14, step: 0.1, outside: .danger)
        }
    }

    @ViewBuilder private var showing: some View {
        switch name {
        case "qr_code": ArxQrCode(label: "Pair a phone", text: "https://arx.invalid/pair?code=1234")
        case "log_view": LogSample()
        case "key_values":
            ArxKeyValues(title: "This boat", rows: [
                KeyValue(label: "Name", value: "Aurora"), KeyValue(label: "Built", value: "1987"), KeyValue(label: "Harbour", value: "Behind the old mill, second jetty on the left"),
                KeyValue(label: "Length", value: "9.4 m"), KeyValue(label: "Engine", value: "Diesel, 28 hp")
            ])
        case "code_block":
            ArxCodeBlock(label: "Recovery key", text: "8f14 e45f ceea\n167a 5a36 dedd")
            ArxCodeBlock(id: "source", text: "on boot:\n  light(1)\n  wait(500)\n  if button(2) is down then start_the_engine()\n  light(0)\n  sleep()", rows: 4, numbers: true)
        case "badge_row":
            ArxBadgeRow(label: "State", badges: [
                BadgeOptions(text: "New", tone: .success), BadgeOptions(text: "Beta", variant: .soft), BadgeOptions(text: "Paused", tone: .warning, variant: .outline),
                BadgeOptions(text: "Needs a restart", tone: .danger, variant: .soft), BadgeOptions(text: "42", tone: .neutral)
            ])
            ArxBadgeRow(label: "Music", badges: ["Jazz", "Blues", "Folk", "Dub", "Ska"].map { BadgeOptions(text: $0) }, most: 3, align: .center)
        default:
            ArxStepProgress(steps: ["Account", "Address", "Pay", "Done"], step: 1, value: 0.4)
            ArxStepProgress(steps: ["Copy", "Check"], value: 0.8, tone: .warning)
            ArxStepProgress(steps: ["One", "Two", "Three"], step: 3)
        }
    }

    @ViewBuilder private var picking: some View {
        switch name {
        case "tree":
            ArxTree(TreeOptions(label: "Folders", nodes: [
                TreeNode(label: "Music", icon: .music, detail: "128"), TreeNode(label: "Jazz", parent: "music"), TreeNode(label: "Dub", parent: "music"),
                TreeNode(label: "Films", icon: .star, detail: "12"), TreeNode(label: "Old ones", parent: "films"), TreeNode(label: "Notes", icon: .edit)
            ], open: ["music"], chosen: "dub"))
        case "transfer_list":
            ArxTransferList(TransferListOptions(label: "Playlist", items: ["Aurora", "Borealis", "Comet", "Dusk"].map { TransferItem(label: $0) }, chosen: ["comet"], most: 3))
        case "tag_field":
            ArxTagField(TagFieldOptions(label: "Genres", tags: ["Jazz", "Late night", "Dub", "Folk"], most: 6))
            ArxTagField(label: "People", required: true)
        case "combo_box":
            ArxComboBox(ComboBoxOptions(label: "Country", choices: ["Austria", "Belgium", "Chile", "Denmark", "Estonia", "Finland"], chosen: 1))
            ArxComboBox(id: "town", choices: ["Oslo", "Lisbon"], hint: "Any town")
        default:
            ArxStepper(StepperOptions(label: "Heat", value: 20, min: 5, max: 30, step: 0.5, units: Self.degrees))
            ArxStepper(StepperOptions(label: "Oven", value: 200, min: 50, max: 250, step: 5, units: Self.degrees, unit: "f"))
            ArxStepper(StepperOptions(id: "shelves", value: 9, min: 1, max: 9))
            ArxStepper(StepperOptions(label: "Freezer", value: nil, min: -30, max: 0, units: Self.degrees))
        }
    }

    private static let degrees = [ArxUnit(label: "\u{B0}C", id: "c"), ArxUnit(label: "\u{B0}F", id: "f", factor: 5.0 / 9, offset: -160.0 / 9, step: 1)]

    @ViewBuilder private var dates: some View {
        switch name {
        case "date_field":
            ArxDateField(DateFieldOptions(label: "Departure", value: "2026-12-28", week: true))
            ArxDateField(DateFieldOptions(label: "Return", value: "2025-01-03", order: .yearMonthDay, first: "2026-01-01"))
            ArxDateField(label: "Born", order: .monthDayYear, required: true)
        case "date_range":
            ArxDateRange(DateRangeOptions(label: "Away", value: "2026-12-24/2027-01-02"))
            ArxDateRange(DateRangeOptions(label: "Back", value: "2027-01-02/2026-12-24"))
        case "time_field":
            ArxTimeField(TimeFieldOptions(label: "Wake", value: "06:45", first: "05:00", last: "09:30"))
            ArxTimeField(TimeFieldOptions(label: "Bell", value: "18:45:30", allowEmpty: true, twelve: true))
            ArxTimeField(TimeFieldOptions(label: "Lights out", value: "", allowEmpty: true))
        case "duration_field":
            ArxDurationField(DurationFieldOptions(label: "Nap", value: 5400, seconds: false))
            ArxDurationField(DurationFieldOptions(label: "Record", value: 7384))
            ArxDurationField(DurationFieldOptions(label: "Alarm in", value: 2700, step: 300))
            ArxDurationField(DurationFieldOptions(label: "Trip", value: 200_000, days: true, max: 86400))
        case "countdown":
            ArxFlow(gap: 20) {
                ArxCountdown(label: "Tea", length: 240_000, elapsed: 80_000, clock: ArxClock.running)
                ArxCountdown(length: 60_000, elapsed: 21_000, running: false, size: 90)
            }
        default:
            ArxStopwatch(label: "Lap", elapsed: 83_400, clock: ArxClock.running, tenths: true)
            ArxStopwatch(label: "Trip", elapsed: 3_800_000, running: false)
        }
    }

    @ViewBuilder private var moving: some View {
        switch name {
        case "pager":
            ArxPager(PagerOptions(page: 1, count: 9))
            ArxPager(PagerOptions(label: "Log", width: .natural))
        case "bottom_bar": ArxBottomBar(BottomBarOptions(label: "Go to", choices: [Choice(label: "Home", icon: .home), Choice(label: "Light", icon: .bulb), Choice(label: "Heat", icon: .flame)], chosen: 1))
        case "pad": ArxPad(PadOptions(label: "Camera", x: 35, y: -20, unit: "\u{B0}"))
        case "reorder_list": ArxReorderList(ReorderListOptions(label: "Sources", items: [Choice(label: "Radio", icon: .music), Choice(label: "Phone", icon: .bell), "Turntable", "Television"]))
        case "donut":
            ArxDonut(label: "This week", shares: [Share(label: "Sun", value: 42), Share(label: "Wind", value: 27), Share(label: "Bought", value: 11)], unit: "kWh")
            ArxDonut(label: "Battery", shares: [Share(label: "Used", value: 3.4)], total: 10, step: 0.1, unit: "Ah", legend: false, size: 90)
        case "usage_bar":
            ArxUsageBar(label: "Disk", shares: [Share(label: "Photos", value: 118), Share(label: "Music", value: 64), Share(label: "Films", value: 96), Share(label: "Rest", value: 12)], total: 512, unit: "GB")
            ArxUsageBar(shares: [Share(label: "Yes", value: 7), Share(label: "No", value: 5)])
        default:
            ArxStatusDot(text: "Connected")
            ArxStatusDot(text: "Slow", tone: .warning)
            ArxStatusDot(text: "Asleep", tone: .neutral, hollow: true)
        }
    }

    @ViewBuilder private var week: some View {
        switch name {
        case "clock":
            ArxClock(label: "Home", time: "10:09:36", size: 170)
            ArxClock(label: "New York", time: "16:09", digits: true, twelve: true)
            ArxClock(size: 90)
        case "weekdays":
            ArxWeekdays(WeekdaysOptions(label: "Alarm", days: ["monday", "friday"]))
            ArxWeekdays(WeekdaysOptions(days: ["sunday"], firstWeekday: 0))
        default:
            ArxDatePicker(DatePickerOptions(label: "Departure", value: "2026-12-28"))
            ArxDatePicker(DatePickerOptions(value: "2026-02-28", order: .yearMonthDay, first: "2026-01-15", last: "2028-06-30", rows: 1))
            ArxDatePicker(DatePickerOptions(label: "Comes back", value: "", allowEmpty: true, today: "2027-01-05"))
        }
    }

    @ViewBuilder private var weather: some View {
        switch name {
        case "thermometer":
            ArxThermometer(label: "Outside", value: 31.5, feels: 38.2, age: 200)
            ArxThermometer(label: "Freezer", value: -11, zones: [Zone(from: -40, to: -15, word: "good", tone: .success), Zone(from: -15, to: 20, word: "Too warm", tone: .danger)])
            ArxThermometer(label: "Attic", unit: .f)
        case "hygrometer":
            ArxHygrometer(label: "Bathroom", value: 72, temperature: 21)
            ArxHygrometer(label: "Cellar", age: 90000)
        case "barometer": ArxBarometer(label: "Pressure", value: 1018, samples: [Sample(at: 0, value: 1015.8), Sample(at: 5400, value: 1016.9), Sample(at: 10800, value: 1018)])
        case "altimeter":
            ArxAltimeter(AltimeterOptions(label: "Height", pressure: 954.6, reference: 1021, onReference: { _ in }))
            ArxAltimeter(label: "Hill", pressure: 899, unit: .ft)
        case "air_quality":
            ArxAirQuality(label: "Bedroom", value: 1240, onCalibrate: {})
            ArxAirQuality(kind: .particles, value: 9)
            ArxAirQuality(kind: .voc)
        case "light_level":
            ArxLightLevel(label: "Desk", value: 420)
            ArxLightLevel(kind: .uv, value: 7.5)
        default: ArxWind(label: "Pier", speed: 9.2, from: 240, gust: 14.1)
        }
    }

    @ViewBuilder private var around: some View {
        switch name {
        case "battery":
            ArxBattery(label: "Boat", level: 76, left: 15300)
            ArxBattery(label: "Phone", level: 8, charging: true, left: 3660)
            ArxBattery(label: "Torch")
        case "power_meter":
            ArxPowerMeter(label: "Sun", voltage: 13.42, current: 4.1, power: 55)
            ArxPowerMeter(label: "Workshop", shows: [.power, .energy], power: 1260, energy: 8420, block: true, onReset: {})
        case "position":
            ArxPosition(label: "Aurora", fix: .three, satellites: 9, latitude: 54.31872, longitude: 10.14033, form: .minutes, altitude: 12, speed: 3.1, speedUnit: .kn, course: 285)
            ArxPosition(label: "Dinghy", fix: PlaceFix.none, satellites: 1)
        case "distance":
            ArxDistance(label: "Wall", value: 2.36, nearAt: 0.8)
            ArxDistance(label: "Bumper", value: 0.42, nearAt: 0.8, unit: .cm)
            ArxDistance(label: "Water", value: 6)
        case "presence":
            ArxPresence(label: "Office", there: true, since: "14:05")
            ArxPresence(label: "Hall", there: false)
            ArxPresence(label: "Attic")
        case "tank":
            ArxTank(label: "Water", level: 63, capacity: 120, marks: [TankMark(at: 25, label: "low"), TankMark(at: 90, label: "full")])
            ArxTank(label: "Waste", level: 91, zones: [Zone(from: 0, to: 80, tone: .primary), Zone(from: 80, to: 101, word: "Empty it soon", tone: .danger)], height: 90)
        case "scale":
            ArxScale(label: "Flour", weight: 482, tare: 215, onTare: {})
            ArxScale(label: "Bag", weight: 24600, stable: false, capacity: 20000, unit: .kg)
        default:
            ArxPulse(label: "Pulse", rate: 64, oxygen: 98)
            ArxPulse(label: "Wrist", worn: false)
        }
    }

    @ViewBuilder private var confirming: some View {
        switch name {
        case "hold_to_confirm":
            ArxHoldToConfirm(label: "Delete the log", icon: .trash)
            ArxHoldToConfirm(label: "Send it", tone: .primary)
            ArxHoldToConfirm(label: "Sink it").arxDisabled(why: "Somebody is aboard")
        case "slide_to_confirm":
            ArxSlideToConfirm(label: "Power off", icon: .power)
            ArxSlideToConfirm(label: "Cast off", tone: .primary)
            ArxSlideToConfirm(label: "Sink it").arxDisabled()
        default:
            ArxReadFirst(title: "Before you sail", text: Self.terms, button: "I agree")
            ArxReadFirst(text: "Mind the step.", button: "All right")
        }
    }

    private static let terms = """
        The boat is yours until Sunday. Bring it back with a full tank. Whoever scratches it tells the harbour master. Dogs are welcome, but not at the wheel. After dark nobody sails without \
        lights. Leave the key in the box beside the office, also when nobody is there.
        """

    /// A list that a field over it searches.
    private var search: some View {
        ArxList(title: "Go to", id: "places", items: Self.places)
            .overlay(alignment: .top) {
                ArxSearchField(SearchFieldOptions(label: "Find", value: "room")).searching("places")
                    .frame(maxWidth: stage.metrics.round ? stage.metrics.px(270) : 300).padding(.top, stage.metrics.px(stage.metrics.round ? 50 : 16))
            }
    }

    static let places = [
        ListItem(label: "Living room", icon: .home, chosen: true), ListItem(label: "Kitchen", icon: .flame), ListItem(label: "Bathroom", icon: .drop),
        ListItem(label: "Garden", icon: .sun), ListItem(label: "Forget all", icon: .trash, tone: .danger)
    ]

    private var page: some View {
        ArxPage(title: "Lamp") {
            ArxToggle(ToggleOptions(label: "On", on: true, width: .fill))
            ArxSlider(SliderOptions(label: "Brightness", value: 60, unit: "%"))
            ArxSelect(SelectOptions(label: "Scene", choices: ["Reading", "Movie night", Choice(id: "off", label: "Nothing")], chosen: 1))
            ArxButton(label: "Save", primary: true)
        }
    }

    private var list: some View { ArxList(title: "Go to", items: Self.places, focused: 2) }

    private var radial: some View {
        ArxRadial(label: "Mode", items: [
            ListItem(label: "Heat", icon: .flame), ListItem(label: "Cool", icon: .snow), ListItem(label: "Dry", icon: .drop),
            ListItem(label: "Fan", icon: .refresh), ListItem(label: "Sleep", icon: .moon), ListItem(label: "Off", icon: .power)
        ])
        .frame(maxHeight: .infinity)
    }

    private var nowPlaying: some View {
        ArxNowPlaying(NowPlayingOptions(title: "Night Drive", artist: "The Lanterns", seconds: 230, at: 84, onSeek: { _ in },
                      transport: TransportOptions(playing: true, onPrevious: {}, onNext: {})))
    }
}
