import Foundation
import ArxenalMath
import SwiftUI
import Synchronization
import Testing
@testable import Arxenal

/// The files that hold all platforms to the same thing. They are read where they are, never copied.
enum Catalogue {
    private static let swift = URL(filePath: #filePath).deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()

    /// ARXENAL_CATALOGUE says another one than the one beside this directory, such as that of an earlier round.
    static let directory = ProcessInfo.processInfo.environment["ARXENAL_CATALOGUE"].map { URL(filePath: $0) } ?? swift.appending(path: "../catalogue")
    static func data(_ path: String) throws -> Data {
        try Data(contentsOf: path.hasPrefix("../catalogue/") ? directory.appending(path: String(path.dropFirst("../catalogue/".count))) : swift.appending(path: path))
    }
    /// Each file is read once: some are large, and asked for by many tests.
    private static let files = Mutex<[String: ArxValue]>([:])
    static func read(_ path: String) throws -> ArxValue {
        if let known = files.withLock({ $0[path] }) { return known }
        let file = try ArxValue(json: data(path))
        files.withLock { $0[path] = file }
        return file
    }

    static func components() throws -> [ArxValue] { try #require(read("../catalogue/components.json")["components"]?.list) }
    /// Its own options, and those of the catalogue that many have.
    static func options(_ component: ArxValue) throws -> [ArxValue] {
        let common = try read("../catalogue/components.json")["common_options"]
        return (component["options"]?.list ?? []) + (component["also"]?.list ?? []).flatMap { group in group.text.flatMap { common?[$0]?.list } ?? [] }
    }
    static func valueMethods() throws -> [ArxValue] { try #require(read("../catalogue/components.json")["value_methods"]?.list) }
    static func fieldMethods() throws -> [ArxValue] { try #require(read("../catalogue/components.json")["field_methods"]?.list) }
    static func commonMethods() throws -> [ArxValue] { try #require(read("../catalogue/components.json")["common_methods"]?.list) }
    static func skins() throws -> [ArxValue] { try #require(read("../catalogue/skins.json")["skins"]?.list) }

    /// Those of the kit, and those of a file that an app reads while it runs, each with its data.
    static func loaded() throws -> [(Skin, ArxValue)] {
        let made = "../catalogue/seeds/examples/harbour.skin.json"
        return Array(zip(Skin.all, try skins())) + Array(zip(try Skin.all(json: String(decoding: data(made), as: UTF8.self)), try #require(read(made)["skins"]?.list)))
    }

    static func pages() throws -> [ArxValue] {
        return try FileManager.default.contentsOfDirectory(at: directory.appending(path: "pages"), includingPropertiesForKeys: nil)
            .filter { $0.pathExtension == "json" }.sorted { $0.path < $1.path }.map { try ArxValue(json: Data(contentsOf: $0)) }
    }

    /// What is written down as missing: name and reason.
    static func missing(_ kind: String) throws -> [String: String] {
        guard case .object(let all) = try read("missing.json")[kind] else { return [:] }
        return all.compactMapValues(\.text)
    }
}

/// on_change is onChange.
func camel(_ name: String) -> String {
    let parts = name.split(separator: "_")
    return String(parts[0]) + parts.dropFirst().map(\.capitalized).joined()
}

@MainActor @Suite struct CatalogueTests {
    /// The least that a component can be made with, for those that can't do without.
    private func least(_ component: ArxValue, on stage: Stage) -> [String: ArxValue] {
        var values: [String: ArxValue] = [:]
        for option in component["options"]?.list ?? [] where option["required"] == true {
            guard let name = option["name"]?.text, let type = option["type"]?.text else { continue }
            values[name] = switch type {
            case "string": "Needed"
            case "int": 3
            case "icon": "heart"
            case "callback": true
            case "enum": option["values"]?.list?.first ?? .null
            case "component": .string(stage.add(ButtonModel(ButtonOptions(label: "About"))).id)
            default: []
            }
        }
        return values
    }

    /// The value of an option as the catalogue would write it.
    private func written(_ value: Any) -> ArxValue? {
        let mirror = Mirror(reflecting: value)
        if mirror.displayStyle == .optional { return mirror.children.first.flatMap { written($0.value) } ?? .null }
        return switch value {
        case let value as String: .string(value)
        case let value as Bool: .bool(value)
        case let value as Int: ArxValue(value)
        case let value as Double: ArxValue(value)
        case let value as FieldNumber: ArxValue(value)
        case let value as FieldDate: ArxValue(value)
        case let value as ArxDate: ArxValue(value)
        case let value as ArxRGB: ArxValue(value)
        case let value as ArxWidth: value == .natural ? "natural" : value == .fill ? "fill" : nil
        case let value as any RawRepresentable: (value.rawValue as? String).map { .string($0) }
        case let value as [Zone]: .array(value.map { one in
            var all: [String: ArxValue] = ["from": ArxValue(one.from), "to": ArxValue(one.to)]
            if !one.word.isEmpty { all["word"] = .string(one.word) }
            if one.tone != .neutral { all["tone"] = .string(one.tone.rawValue) }
            return .object(all)
        })
        case let value as [Any]: value.isEmpty ? [] : nil
        case let value as ListOptions: value == ListOptions() ? [:] : nil
        case let value as TransportOptions: value == TransportOptions() ? [:] : nil
        default: nil
        }
    }

    /// A password is never shown by what is made for looking into things, so its options are looked at one by one.
    private func secret(_ one: SecretFieldOptions) -> [(name: String, value: Any)] {
        [("label", one.label), ("id", one.id), ("value", one.value as Any), ("allowEmpty", one.allowEmpty as Any), ("placeholder", one.placeholder), ("maxLength", one.maxLength), ("kind", one.kind), ("validate", one.validate as Any),
         ("width", one.width), ("onChange", one.onChange as Any), ("onDone", one.onDone as Any), ("required", one.required), ("changed", one.changed), ("now", one.now),
         ("disabled", one.disabled), ("hidden", one.hidden), ("learning", one.learning), ("whyDisabled", one.whyDisabled)]
    }

    /// The same of one that has a mark.
    private func unseen(_ one: UnseenFieldOptions) -> [(name: String, value: Any)] {
        [("label", one.label), ("id", one.id), ("entered", one.entered as Any), ("mark", one.mark), ("value", one.value), ("allowEmpty", one.allowEmpty as Any), ("placeholder", one.placeholder), ("maxLength", one.maxLength),
         ("kind", one.kind), ("validate", one.validate as Any), ("width", one.width), ("onChange", one.onChange as Any), ("onDone", one.onDone as Any), ("required", one.required), ("changed", one.changed), ("now", one.now),
         ("disabled", one.disabled), ("hidden", one.hidden), ("learning", one.learning), ("whyDisabled", one.whyDisabled)]
    }

    private func options(of component: Component) throws -> [(name: String, value: Any)] {
        if let one = component as? SecretFieldModel { return secret(one.options) }
        if let one = component as? UnseenFieldModel { return unseen(one.options) }
        var mirror: Mirror? = Mirror(reflecting: component)
        while let now = mirror {
            for child in now.children where child.label == "_options" || child.label == "options" {
                return Mirror(reflecting: child.value).children.compactMap { one in one.label.map { ($0, one.value) } }
            }
            mirror = now.superclassMirror
        }
        throw FactoryError.missing("options")
    }

    @Test func everyComponentExistsWithItsOptions() throws {
        let missing = try Catalogue.missing("components"), components = try Catalogue.components()
        #expect(components.count == 157 && missing.isEmpty)
        for component in components {
            let name = try #require(component["name"]?.text)
            guard missing[name] == nil else {
                #expect(!Factory.names.contains(name), "\(name) is there, so it isn't missing")
                continue
            }
            let stage = Stage(sleep: { _ in try await Task.sleep(for: .seconds(1000)) })
            let given = least(component, on: stage)
            let made = try Factory.add(name, given, to: stage)
            let ours = try options(of: made)
            let theirs = try Catalogue.options(component)
            #expect(ours.map(\.name) == theirs.map { camel($0["name"]?.text ?? "") }, "\(name)")
            for (mine, option) in zip(ours, theirs) where option["required"] != true {
                #expect(written(mine.value) == option["default"], "\(name).\(mine.name)")
            }
        }
        #expect(missing.values.allSatisfy { !$0.isEmpty })
        #expect(Set(Factory.names).union(missing.keys) == Set(components.compactMap { $0["name"]?.text }))
    }

    /// The same defaults for whoever writes Swift.
    @Test func everyInitializerHasTheseDefaults() throws {
        let about = ButtonModel(), all: [any ArxOptions] = [
            PageOptions(), ButtonOptions(), IconButtonOptions(icon: .heart, label: "Needed", onPress: nil), SegmentedOptions(),
            ToggleOptions(), CheckboxOptions(), RadioOptions(), ChipOptions(), SliderOptions(), RangeSliderOptions(),
            DialOptions(), NumberOptions(), RatingOptions(), ProgressOptions(), ProgressRingOptions(), GaugeOptions(),
            SpinnerOptions(), SkeletonOptions(shape: .line), StatOptions(), SparklineOptions(), BadgeOptions(), AvatarOptions(),
            CardOptions(), RowOptions(), SectionOptions(label: "Needed"), DividerOptions(), TextOptions(), AlertOptions(),
            EmptyOptions(), TimelineOptions(moments: []), StepsOptions(steps: []), BreadcrumbOptions(label: "Needed", path: []),
            TableOptions(), TabsOptions(), DotsOptions(count: 3), CarouselOptions(), ListOptions(), WheelOptions(),
            SelectOptions(), MenuOptions(), RadialOptions(), AccordionOptions(), DialogOptions(), SheetOptions(),
            PopoverOptions(about: about), ChooserOptions(), ToastOptions(), HintOptions(about: about, text: "Needed"),
            KeypadOptions(), TimePickerOptions(), ColorPickerOptions(), CalendarOptions(), TransportOptions(), NowPlayingOptions(),
            Ipv4FieldOptions(), Ipv6FieldOptions(), PrefixFieldOptions(), MaskFieldOptions(), CidrFieldOptions(), PortFieldOptions(), MacFieldOptions(),
            HostFieldOptions(), SignalOptions(), ReadingOptions(), MarqueeOptions(), NetworkRowOptions(), ColorFieldOptions(), AlphaSliderOptions(), ChannelsOptions(), SwatchesOptions(),
            ColorWellOptions(), KeyboardOptions(), TextFieldOptions(), SearchFieldOptions(), CodeFieldOptions(), HexFieldOptions(), SecretFieldOptions(), UnseenFieldOptions(),
            HoldToConfirmOptions(), SlideToConfirmOptions(), ReadFirstOptions(), DateFieldOptions(), DateRangeOptions(), TimeFieldOptions(), DurationFieldOptions(), CountdownOptions(), StopwatchOptions(),
            LineChartOptions(), BarChartOptions(), LevelMeterOptions(), RangeBarOptions(), QrCodeOptions(), LogViewOptions(), KeyValuesOptions(), CodeBlockOptions(), BadgeRowOptions(),
            StepProgressOptions(), TreeOptions(), TransferListOptions(), TagFieldOptions(), ComboBoxOptions(), StepperOptions(), PinPadOptions(), GradientFieldOptions(),
            LevelOptions(), AttitudeOptions(), CompassOptions(), AxesOptions(), ThermometerOptions(), HygrometerOptions(), BarometerOptions(), AltimeterOptions(), AirQualityOptions(),
            LightLevelOptions(), WindOptions(), BatteryOptions(), PowerMeterOptions(), PositionOptions(), DistanceOptions(), PresenceOptions(), TankOptions(), ScaleOptions(), PulseOptions(),
            ClockOptions(), WeekdaysOptions(), DatePickerOptions(), PadOptions(), DonutOptions(), UsageBarOptions(), StatusDotOptions(), ReorderListOptions(), PagerOptions(),
            BottomBarOptions(), DrawerOptions(), FaderOptions(), CellOptions(), CellGridOptions(), EnvelopeOptions(), WaveformOptions(), ScopeOptions(), SpectrumOptions(), KeysOptions(),
            StepSequencerOptions(), PianoRollOptions(), ClipGridOptions(), ScaleChooserOptions(), StereoMeterOptions(), MixerStripOptions(), NoteFieldOptions(), MidiMonitorOptions(),
            NoteLanesOptions(), MpeKeysOptions(), XyFieldOptions(), XyzSurfaceOptions(), PlayingCardOptions(), CardHandOptions(), CardPileOptions()
        ]
        let byName = Dictionary(uniqueKeysWithValues: all.map { (type(of: $0).component, $0) })
        for component in try Catalogue.components() {
            let name = try #require(component["name"]?.text)
            guard try Catalogue.missing("components")[name] == nil else { continue }
            let given = try #require(byName[name], "\(name)")
            let ours = (given as? SecretFieldOptions).map(secret) ?? (given as? UnseenFieldOptions).map(unseen) ?? Mirror(reflecting: given).children.map { ($0.label ?? "", $0.value) }
            for (mine, option) in zip(ours, try Catalogue.options(component)) where option["required"] != true {
                #expect(written(mine.value) == option["default"], "\(name).\(mine.name)")
            }
        }
    }

    @Test func everyOptionCanComeFromData() throws {
        for component in try Catalogue.components() {
            let name = try #require(component["name"]?.text), stage = Stage()
            guard Factory.names.contains(name) else { continue }
            var values = least(component, on: stage)
            for option in try Catalogue.options(component) {
                guard let key = option["name"]?.text, values[key] == nil, let standard = option["default"], standard != .null else { continue }
                values[key] = standard
            }
            #expect(throws: Never.self, "\(name)") { try Factory.add(name, values, to: stage) }
            values["no_such_option"] = 1
            #expect(throws: FactoryError.unknownOption("no_such_option"), "\(name)") { try Factory.add(name, values, to: stage) }
        }
    }

    /// Everything with a value can say that it wasn't sent yet, and what it is elsewhere.
    @Test func everythingWithAValueHasWhatAFormNeeds() throws {
        let with = try Catalogue.components().filter { $0["also"]?.list?.contains("value") == true }
        #expect(with.count == 37)
        for component in with {
            let name = try #require(component["name"]?.text), stage = catalogueStage()
            var data: [String: ArxValue] = ["label": "It", "changed": true, "now": "Else"]
            if name == "row" { data["trailing"] = "switch" }
            if name == "swatches" { data["colors"] = [["color": "#fff"]] }
            if name == "tree" { data["nodes"] = [["label": "More"], ["label": "One", "parent": "more"]] }
            if name == "stepper" { data["units"] = [["label": "A"], ["label": "B", "factor": 2]] }
            if name == "cell_grid" { (data["rows"], data["columns"]) = ([["label": "A"]], [["label": "B"]]) }
            if name == "waveform" { data["start"] = 1 }
            if name == "reorder_list" { data["items"] = [["label": "A"], ["label": "B"]] }
            if name == "xy_field" { (data["targets"], data["can_choose"]) = ([["label": "A"], ["label": "B"]], false) }
            let made = try Factory.add(name, data, to: stage), all = made.affordances
            // Said by the whole, and not by what only belongs to it
            let parts = ["-options", "-available", "-open-more", "-unit", "-up", "-down", "-add", "-remove"].map { made.id + $0 }
            #expect(!all.isEmpty && all.filter { !parts.contains($0.id) }.allSatisfy { $0.changed && $0.now == "Else" }, "\(name)")
            #expect(all.filter { parts.contains($0.id) }.allSatisfy { !$0.changed && $0.now.isEmpty }, "\(name)")
            #expect(!made.saysForm && made.elsewhereWords == "Is Else now", "\(name)")
            try Factory.change(made, "changed", to: false)
            try Factory.change(made, "now", to: "")
            #expect(made.affordances.allSatisfy { !$0.changed && $0.now.isEmpty }, "\(name)")
        }
        #expect(try Catalogue.valueMethods().compactMap { $0["name"]?.text } == ["set_changed", "set_now"])
        let one = SliderModel()
        one.setChanged(true)
        one.setNow("40%")
        #expect(one.isChanged && one.now == "40%" && one.affordances[0].changed)
    }

    /// How many places there are, for the entries that the catalogue counted.
    @Test func theDialHasAsManyPlacesAsItCounted() throws {
        var count = 0
        for component in try Catalogue.components() {
            for one in component["dial"]?["counted"]?.list ?? [] {
                guard case .object(var entry) = one["entry"], let name = entry.removeValue(forKey: "component")?.text else { throw FactoryError.missing("entry") }
                let stage = catalogueStage(), made = try Factory.add(name, entry, to: stage)
                #expect(Double(Stage.tree(made).map(\.stops).reduce(0, +)) == one["stops"]?.number, "\(json(one))")
                count += 1
            }
        }
        #expect(count > 48, "\(count)")
    }

    /// `stops` counts what there is when everything was given that makes it usable.
    @Test func theDialStopsAndHoldsAsItSays() throws {
        let two: ArxValue = [["label": "A"], ["label": "B"]], around: ArxValue = ["on_previous": true, "on_next": true]
        var usable: [String: [String: ArxValue]] = [:]
        for name in ["segmented", "radio", "tabs", "bottom_bar", "drawer"] { usable[name] = ["choices": two] }
        usable["breadcrumb"] = ["label": "Way", "path": [["label": "A"], ["label": "B"], ["label": "C"]]]
        usable["radial"] = ["items": two]
        usable["dialog"] = ["buttons": two]
        usable["card"] = ["on_press": true]
        usable["row"] = ["on_press": true]
        usable["alert"] = ["can_close": true]
        usable["toast"] = ["action": "Undo"]
        usable["list"] = ["items": two]
        usable["chooser"] = ["list": ["items": two]]
        usable["swatches"] = ["colors": [["color": "#fff"], ["color": "#000"]]]
        usable["network_row"] = ["on_press": true]
        for name in ["text_field", "secret_field", "unseen_field", "search_field", "host_field"] { usable[name] = ["value": "ab"] }
        usable["transport"] = ["on_previous": true, "on_next": true]
        for name in ["line_chart", "bar_chart"] { usable[name] = ["points": two] }
        usable["empty"] = ["action": "Add"]
        usable["code_block"] = ["rows": 2]
        usable["tree"] = ["nodes": two]
        usable["transfer_list"] = ["items": two]
        usable["tag_field"] = ["tags": ["A"]]
        usable["gradient_field"] = ["value": "#000, #111, #222, #333, #444, #555, #666"]
        for name in ["level", "axes"] { usable[name] = ["on_zero": true] }
        for name in ["compass", "air_quality"] { usable[name] = ["on_calibrate": true] }
        usable["altimeter"] = ["on_reference": true]
        usable["power_meter"] = ["on_reset": true]
        usable["scale"] = ["on_tare": true]
        usable["reorder_list"] = ["items": two]
        usable["pager"] = ["count": 3]
        usable["cell_grid"] = ["rows": [["label": "A"]], "columns": two]
        usable["envelope"] = ["stages": [["id": "attack", "time": 10, "level": 1], ["id": "release", "time": 10, "level": 0]]]
        usable["waveform"] = ["start": 0, "loop_from": 1, "loop_to": 2, "end": 3]
        usable["keys"] = ["from": 60, "to": 60]         // One, and the place of its octave
        usable["step_sequencer"] = ["steps": 2]
        usable["piano_roll"] = ["notes": [["note": 60, "at": 0]]]       // One, and the place that adds another
        usable["clip_grid"] = ["tracks": two, "scenes": [["label": "A"]]]
        usable["mixer_strip"] = ["on_pan": true, "on_mute": true, "on_solo": true, "on_arm": true]
        usable["stereo_meter"] = ["on_clear": true]
        usable["mpe_keys"] = ["from": 60, "to": 60]
        usable["xyz_surface"] = ["columns": 2, "rows": 1]
        usable["playing_card"] = ["card": "QH", "on_press": true]
        usable["card_hand"] = ["cards": [["card": "QH"], ["card": "9S"]]]
        usable["card_pile"] = ["on_press": true]
        usable["now_playing"] = ["seconds": 100, "on_seek": true, "transport": around]
        for component in try Catalogue.components() {
            let name = try #require(component["name"]?.text), stage = Stage()
            guard Factory.names.contains(name) else { continue }
            let made = try Factory.add(name, usable[name] ?? least(component, on: stage), to: stage)
            let all = Stage.tree(made), stops = all.map(\.stops).reduce(0, +)
            let expected = switch component["dial"]?["stops"] {
            case "per item": name == "keyboard" ? Key.rows(.text, .letters, .wide).joined().count : name == "gradient_field" ? 8 : 2
            case "per item but the last": 2
            case "per letter": name == "secret_field" ? 4 : 3        // The free place after them, and the eye
            default: component["dial"]?["stops"]?.number.map { Int($0) }
            }
            #expect(stops == expected, "\(name)")
            #expect(.bool(all.contains { $0.stops > 0 && $0.holds }) == component["dial"]?["holds"], "\(name)")
        }
    }

    @Test func everySkinHasTheseValues() throws {
        func role(_ role: Role) -> ArxValue { .object(["color": ArxValue(role.color), "on": ArxValue(role.on)]) }
        func ours(_ skin: Skin) -> ArxValue {
            var colors: [String: ArxValue] = [:], states: [String: ArxValue] = [:], motion: [String: ArxValue] = [:], all: [String: ArxValue] = [:]
            let c = skin.colors
            colors["background"] = role(c.background)
            colors["surface"] = role(c.surface)
            colors["raised"] = role(c.raised)
            colors["primary"] = role(c.primary)
            colors["success"] = role(c.success)
            colors["warning"] = role(c.warning)
            colors["danger"] = role(c.danger)
            colors["muted"] = ArxValue(c.muted)
            colors["outline"] = ArxValue(c.outline)
            colors["focus"] = ArxValue(c.focus)
            states["focus"] = ArxValue(skin.states.focus.rawValue)
            states["held_fills"] = ArxValue(skin.states.heldFills)
            states["pressed_mix"] = ArxValue(skin.states.pressedMix)
            states["disabled_opa"] = ArxValue(skin.states.disabledOpa)
            motion["quick"] = ArxValue(skin.motion.quick)
            motion["normal"] = ArxValue(skin.motion.normal)
            motion["slow"] = ArxValue(skin.motion.slow)
            motion["springy"] = ArxValue(skin.motion.springy)
            all["id"] = ArxValue(skin.id)
            all["name"] = ArxValue(skin.name)
            all["colors"] = .object(colors)
            all["surface"] = ArxValue(skin.surface.rawValue)
            all["track"] = ArxValue(skin.track.rawValue)
            all["thumb"] = ArxValue(skin.thumb.rawValue)
            all["states"] = .object(states)
            all["control_round"] = ArxValue(skin.controlRound)
            all["card_radius"] = ArxValue(skin.cardRadius)
            all["stroke"] = ArxValue(skin.stroke)
            all["track_width"] = ArxValue(skin.trackWidth)
            all["density"] = ArxValue(skin.density)
            all["capitals"] = ArxValue(skin.capitals)
            all["motion"] = .object(motion)
            all["one_bit"] = ArxValue(skin.oneBit)
            return .object(all)
        }
        #expect(try Catalogue.skins().count == Skin.all.count)
        for (skin, data) in try Catalogue.loaded() {
            guard case .object(var theirs) = data else { continue }
            #expect(theirs.removeValue(forKey: "derived") != nil && theirs.removeValue(forKey: "anywhere") != nil && theirs.removeValue(forKey: "track_empty") == ArxValue(skin.colors.trackEmpty))
            #expect(ours(skin) == .object(theirs), "\(skin.name)")
            #expect(try Skin(from: data) == skin, "\(skin.name)")        // With all colours on each ground
            #expect(skin.hardToRead == nil && skin.grounds.count == 3, "\(skin.name)")
        }
    }

    /// A few of the colours on each ground, by their names, as the order in which they are written could be wrong on both sides.
    @Test func groundsHaveTheirColours() throws {
        for (skin, data) in try Catalogue.loaded() {
            for name in ["background", "surface", "raised"] {
                let theirs = data["derived"]?[name], ground = skin.ground(try #require(theirs?["ground"]?.text.flatMap { ArxRGB($0) }))
                func color(_ value: ArxRGB?) -> ArxValue? { value.map { ArxValue($0) } }
                if ground.color == skin.colors.background.color, name != "background" { continue }      // Two grounds of one colour are one
                #expect(color(ground.text(.danger)) == theirs?["tone_text"]?["danger"] && color(ground.mark(.success)) == theirs?["tone_mark"]?["success"])
                #expect(color(ground.held) ?? .null == theirs?["held_fill"] && color(ground.card.fill) == theirs?["card"]?["fill"])
                #expect(color(ground.outlineFaint) == theirs?["outline_faint"] && color(ground.outlineFaintest) == theirs?["outline_faintest"] && color(ground.dividingLine) == theirs?["dividing_line"])
                #expect(color(ground.faderCap(.neutral).fill) == theirs?["fader_cap"]?["neutral"]?["fill"] && color(ground.faderCap(.danger).line) == theirs?["fader_cap"]?["danger"]?["edge"] && color(ground.faderCap(.danger).ink) == theirs?["fader_cap"]?["danger"]?["line"])
                #expect(color(ground.cards.red) == theirs?["cards"]?["red"] && color(ground.cards.backMark) == theirs?["cards"]?["back_mark"] && color(ground.cards.place) == theirs?["cards"]?["place"])
                #expect(color(ground.cellOff.ring) == theirs?["cell"]?["off"]?["ring"] && color(ground.cell(.success, amount: 0.3).ring) == theirs?["cell"]?["on"]?["success"]?["ring"]?.list?[3])
                #expect(color(ground.lightlyPressed) == theirs?["lightly_pressed"] && color(ground.cardPressed) == theirs?["card_pressed"] && color(ground.noFurther) == theirs?["no_further"])
                let list = theirs?["list"]
                #expect(color(ground.window.fill) == list?["window"]?["fill"] && color(ground.inWindow.danger) == list?["window"]?["danger"] && color(ground.besideWindow.icon(.neutral)) == list?["beside"]?["icon"]?["neutral"])
                #expect(color(ground.farFromWindow.detail) == list?["beside"]?["farthest"]?["detail"] && color(ground.pastBar(.danger)) == theirs?["past_bar"]?["danger"])
                let wheel = theirs?["wheel"]
                #expect(color(ground.wheel.window.fill) == wheel?["fill"] && color(ground.wheel.window.line) == wheel?["line"] && color(ground.wheel.window.ink) == wheel?["ink"])
                #expect(color(ground.wheel.next) == wheel?["next"] && color(ground.wheel.farthest) == wheel?["farthest"] && color(ground.area(.warning)) == theirs?["area"]?["warning"])
                let fading = wheel?["fading"]?.list ?? []
                #expect(fading.count == 11 && fading.enumerated().allSatisfy { color(ground.wheel.ink(at: Double($0) / 10)) == $1 } && ground.wheel.ink(at: 1) == ground.wheel.farthest)
                #expect(color(ground.alert(.warning).box.fill) == theirs?["alert"]?["warning"]?["fill"] && color(ground.alert(.warning).text) == theirs?["alert"]?["warning"]?["text"])
                #expect(color(ground.avatar(.success).line) == theirs?["avatar"]?["success"]?["line"] && color(ground.art.ink) == theirs?["art"]?["ink"])
                #expect(color(ground.control(.solid, .danger).edge) == theirs?["controls"]?["solid"]?["danger"]?["normal"]?["edge"])
                let look = ground.control(.outline, .warning, pressed: true), wanted = theirs?["controls"]?["outline"]?["warning"]?["pressed"]
                #expect(color(look.fill) == wanted?["fill"] && color(look.ink) == wanted?["ink"] && color(look.line) == wanted?["line"], "\(skin.name) \(name)")
            }
        }
    }

    /// As an app loads a skin that was made for it, while it runs.
    @Test func aSkinCanBeLoadedFromItsFile() throws {
        let text = try #require(try String(data: Catalogue.data("../catalogue/skins.json"), encoding: .utf8))
        #expect(try Skin.all(json: text) == Skin.all)
        for (skin, data) in zip(Skin.all, try Catalogue.skins()) {
            #expect(try Skin(json: text, id: skin.id) == skin && Skin(json: json(data)) == skin, "\(skin.name)")
        }
        #expect(throws: FactoryError.wrong("skins", expected: "one of: graphite, paper, hairline, bubble, ink, console, xlinx")) { try Skin(json: text) }
        #expect(throws: (any Error).self) { try Skin(json: text, id: "harbour") }
        #expect(throws: (any Error).self) { try Skin(json: "{") }
        // A seed isn't a skin yet, and one without its colours would only be white
        #expect(throws: (any Error).self) { try Skin(json: String(data: Catalogue.data("../catalogue/seeds/paper.json"), encoding: .utf8) ?? "") }
        guard case .object(var bare) = try #require(try Catalogue.skins().first) else { return }
        bare["derived"] = ["background": [:], "surface": [:], "raised": [:]]
        #expect(throws: FactoryError.skin("graphite", .missing("derived.background.ground"))) { try Skin(json: json(.object(bare))) }
        let stage = Stage()
        stage.skin = try Skin(json: text, id: "paper")
        #expect(stage.theme.on(stage.skin.colors.surface.color).text == Skin.paper.ground(Skin.paper.colors.surface.color).text)
    }

    /// One that `arxenal-skin` made from a seed, for dark and for light, and something drawn with both.
    @Test func aMadeSkinCanBeLoaded() async throws {
        let text = try #require(try String(data: Catalogue.data("../catalogue/seeds/examples/harbour.skin.json"), encoding: .utf8)), skins = try Skin.all(json: text)
        #expect(skins.map(\.id) == ["harbour_dark", "harbour_light"] && skins.allSatisfy { $0.hardToRead == nil && $0.grounds.count == 3 } && !skins[1].isDark && skins[0].isDark)
        for skin in skins {
            #expect(try Skin(json: text, id: skin.id) == skin)
            for ground in skin.grounds {
                for tone in Tone.allCases { #expect(ground.text(tone).contrast(with: ground.color) >= 4.4 && ground.area(tone) != ground.color, "\(skin.id) \(tone)") }
                #expect(ground.wheel.window.ink.contrast(with: ground.wheel.window.fill ?? ground.color) >= 4.5, "\(skin.id)")
            }
            #if os(macOS)
            let shown = Shown(size: CGSize(width: 300, height: 200), skin: skin) { ArxPage(title: "Harbour") { ArxButton(label: "Sail") } }
            try await shown.until("it is there") { shown.stage.component("sail")?.frame != nil }
            let picture = try shown.picture()
            #expect(shown.stage.skin == skin && picture.count > 1000)
            #endif
        }
    }

    @Test func whatIsTheSameEverywhere() throws {
        for (skin, data) in try Catalogue.loaded() {
            let theirs = data["anywhere"], ours = skin.anywhere
            func color(_ value: ArxRGB?) -> ArxValue? { value.map { ArxValue($0) } }
            #expect(color(ours.scrim) == theirs?["scrim"]?["color"] && ArxValue(ours.scrimPercent) == theirs?["scrim"]?["percent"] && color(ours.toastIcon(.danger)) == theirs?["toast"]?["icon"]?["danger"])
            #expect(color(ours.toastAction) == theirs?["toast"]?["action"] && color(ours.hint.ink) == theirs?["hint"]?["ink"] && color(ours.switchOff.line) == theirs?["switch"]?["off"]?["line"])
            #expect(color(ours.switchOn.ink) == theirs?["switch"]?["on"]?["knob"] && color(ours.positionHandle) == theirs?["position_handle"] && color(ours.skeletonTo) == theirs?["skeleton"]?["to"])
            #expect((ours.shade == nil) == (theirs?["shade"] == .null) && ours.shade.map { ArxValue($0.width) } == theirs?["shade"]?["width"])
            let glow = theirs?["focus_glow"], under = theirs?["thumb_shade"], shine = theirs?["tab_shine"]
            #expect((ours.focusGlow == nil) == (glow == .null) && color(ours.focusGlow?.color) == glow?["color"] && ours.focusGlow.map { ArxValue($0.widthHeld) } == glow?["width_held"] && ours.focusGlow.map { ArxValue($0.line) } == glow?["line"])
            #expect((ours.focusGlow != nil) == (skin.states.focus == .glow) && ours.focusGlow.map { [$0.percent, $0.percentHeld, $0.width, $0.lineHeld].map { ArxValue($0) } } == (glow == .null ? nil : ["percent", "percent_held", "width", "line_held"].compactMap { glow?[$0] }))
            #expect((ours.thumbShade == nil) == (under == .null) && color(ours.thumbShade?.color) == under?["color"] && ours.thumbShade.map { ArxValue($0.percent) } == under?["percent"] && ours.thumbShade.map { ArxValue($0.down) } == under?["down"])
            #expect((ours.tabShine == nil) == (shine == .null) && ours.tabShine.map { ArxValue($0.percent) } == shine?["percent"] && ours.tabShine.map { ArxValue($0.height) } == shine?["height"])
        }
    }

    /// No view mixes a colour that is there: what is left is a finger, light around things, and what fades or moves.
    @Test func whatIsInAWindowCanBeRead() {
        for skin in Skin.all {
            for ground in skin.grounds {
                let fill = ground.window.fill ?? ground.color
                #expect(ground.inWindow.text.contrast(with: fill) >= 4.5 && ground.inWindow.danger.contrast(with: fill) >= 4.5 && ground.inWindow.detail.contrast(with: fill) >= 4.5, "\(skin.name)")
            }
        }
    }

    @Test func sizesAreThoseOfTheCatalogue() throws {
        let file = try Catalogue.read("../catalogue/metrics.json")
        for screen in try #require(file["screens"]?.list) {
            func size(_ name: String) -> Double { screen[name]?.number ?? 0 }
            let given = Metrics(size: CGSize(width: size("width"), height: size("height")), shape: screen["round"] == true ? .round : .rectangle, scale: size("scale"))
            #expect(ArxValue.bool(given.tiny) == screen["tiny"])
            func near(_ ours: Double, _ theirs: ArxValue?, _ what: String) { #expect(abs(ours - (theirs?.number ?? -1)) <= 1, "\(screen["for"]?.text ?? "") \(what)") }
            func same(_ ours: Double, _ theirs: ArxValue?, _ what: String) { #expect(ours == theirs?.number, "\(screen["for"]?.text ?? "") \(what)") }       // Each is rounded by itself
            for one in ArxSize.allCases {
                same(given.control(one), screen["control"]?[one.rawValue], "control")
                same(given.icon(one), screen["icon"]?[one.rawValue], "icon")
            }
            same(given.gap, screen["gap"], "gap")
            same(given.pad, screen["pad"], "pad")
            same(given.thumb, screen["thumb"], "thumb")
            if screen["for"] != "a larger panel" { same(given.column, screen["column"], "column") }     // Text over a whole desk can't be read
            for (face, name) in [(Face.small, "small"), (.text, "text"), (.title, "title"), (.display, "display")] {
                if let theirs = screen["text"]?[name] { near(given.font(face), theirs, "text") }
            }
        }
        let kinds = try #require(file["dial"]?["kinds"])
        #expect(Set(kinds.keys) == Set(DialKind.allCases.map(\.rawValue)) && DialKind.allCases.count == 8 && DialKind.allCases.allSatisfy { kinds[$0.rawValue] == .bool($0.turnsOnly) })
        let stage = Stage()
        #expect(stage.dialTurnsOnly == (file["dial"]?["turns_only"] == true) && stage.dial == .arrowKeys)
        stage.dial = .bezel
        #expect(stage.dialTurnsOnly)
        stage.dial = .knob          // A watch can have one, too
        #expect(!stage.dialTurnsOnly)
    }

    /// Every name has a symbol of Apple's, so none has to be drawn from its strokes.
    @Test func everyIconIsThere() throws {
        let names = try #require(Catalogue.read("../catalogue/icons.json")["icons"]).keys
        #expect(names.count > 40 && Set(names) == Set(ArxIcon.all.map(\.name)))
        #if os(macOS)
        for icon in ArxIcon.all { #expect(NSImage(systemSymbolName: icon.symbol, accessibilityDescription: nil) != nil, "\(icon.name)") }
        #endif
    }

    /// The parts of a field as the catalogue has them: how many, what each is called and what it goes through.
    @Test func fieldsHaveTheirParts() throws {
        for component in try Catalogue.components() {
            for form in component["parts"]?.list ?? [] {
                let name = try #require(component["name"]?.text)
                guard case .object(var options) = form["when"] ?? [:] else { continue }
                if options["value"] == "IPv4" { options["value"] = nil }          // Which family it is comes from the value
                if options["value"] == "IPv6" { options["value"] = "::/0" }
                let made = try #require(try Factory.make(name, options) as? any FieldDrawing), each = try need(form["each"]?.list)
                let stage = catalogueStage()
                stage.add(made)
                #expect(made.stops - (name == "secret_field" ? 1 : 0) == each.count, "\(name)")
                guard form["repeats"] != true else {        // Letters: the free place goes through all of its wheel, and nothing
                    let characters = Letters.all(try #require(each.first?["characters"]?.text))
                    stage.focus(made, hold: true)
                    for letter in characters {
                        stage.turn(1)
                        #expect(made.drawn(open: true).first?.text == letter, "\(name)")
                    }
                    continue
                }
                for (index, part) in each.enumerated() {
                    // The label is a word, with these values in it
                    var values: [String: String] = [:]
                    if case .object(let with) = part["with"] { values = with.compactMapValues { $0.text ?? $0["word"]?.text.map { ArxWords.words($0) } } }
                    #expect(try ArxWords.words(#require(part["word"]?.text), values) == part["label"]?.text, "\(name)")
                    #expect(made.partName(index) == part["label"]?.text, "\(name)")
                    let piece = try #require(made.drawn(open: true).first { $0.parts.contains(index) })
                    if let digits = part["digits"]?.number, name != "port_field" { #expect(piece.digits == Int(digits), "\(name)") }
                    guard let least = part["min"]?.number, let most = part["max"]?.number, !name.hasPrefix("port") else { continue }
                    // All the way around is where it began, and one before that isn't
                    let before = made.drawn(open: true), count = Int(most - least) + 1
                    made.turn(index, by: count)
                    #expect(made.drawn(open: true) == before, "\(name) \(index)")
                    made.turn(index, by: count - 1)
                    #expect(made.drawn(open: true) != before, "\(name) \(index)")
                }
            }
        }
    }

    private func same(_ stage: Stage, _ page: ArxValue) throws {
        guard case .object(var expected) = page["affordances"], let name = page["name"]?.text else { throw FactoryError.missing("affordances") }
        guard case .object(var ours) = stage.registry.document(.init(app: name, title: expected["title"]?.text ?? "")) else { throw FactoryError.missing("document") }
        expected["seq"] = nil
        #expect(ours.removeValue(forKey: "seq") != nil)
        #expect(ours.keys.sorted() == expected.keys.sorted())
        for key in expected.keys { #expect(ours[key] == expected[key], "\(name): \(key)") }
        // And as text, as it is sent
        #expect(try ArxValue(json: Data(stage.registry.json(.init(app: name)).utf8))["affordances"] == expected["affordances"])
    }

    #if os(macOS)
    /// The same page written as views, drawn in a window.
    @Test func aPageOfViewsGivesTheSameDocument() async throws {
        let page = try #require(try Catalogue.pages().first { $0["name"] == "settings" })
        let shown = Shown(size: CGSize(width: 390, height: 700)) {
            ArxPage(title: "Settings") {
                ArxSection(label: "Network")
                ArxRow(label: "Wi-Fi", detail: "Connected", trailing: .chevron, onPress: {})
                ArxRow(label: "Address", value: "192.168.1.7")
                ArxSection(label: "Screen")
                ArxRow(label: "Night light", trailing: .switch, on: true)
                ArxRow(label: "Ada Byron", avatar: "Ada Byron", trailing: .check)
                ArxCheckbox(label: "Turn off by itself")
                ArxSegmented(label: "Units", choices: ["Metric", "Imperial"], chosen: 1)
                ArxRangeSlider(label: "Comfort", low: 19, high: 23.5, min: 10, max: 30, step: 0.5, unit: "\u{B0}")
                ArxMenu(label: "More", items: [MenuItem(label: "Restart"), MenuItem(label: "Reset all", id: "reset")])
            }
        }
        try await shown.until("the page is there") { shown.stage.component("more") != nil }
        try same(shown.stage, page)
    }
    #endif
}
