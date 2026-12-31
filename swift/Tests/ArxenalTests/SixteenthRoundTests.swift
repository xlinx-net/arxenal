import ArxenalMath
import SwiftUI
import Testing
@testable import Arxenal

/// Whether the names of a choice fit a component (289): the catalogue's cases, and what is drawn.
@MainActor @Suite struct FitsTests {
    private static func options(_ component: String, _ choices: [Choice], width: ArxWidth = .fill) -> any ArxOptions {
        switch component {
        case "segmented": SegmentedOptions(label: "One", choices: choices, width: width)
        case "bottom_bar": BottomBarOptions(label: "One", choices: choices, width: width)
        case "tabs": TabsOptions(label: "One", choices: choices, width: width)
        case "radio": RadioOptions(label: "One", choices: choices, width: width)
        default: WheelOptions(label: "One", items: choices.map(\.label), rows: 13, width: width)
        }
    }
    private static func fits(_ options: any ArxOptions, _ theme: Theme, _ width: Double?, _ height: Double? = nil, _ measuring: Measuring = .system) -> Bool {
        switch options {
        case let one as SegmentedOptions: theme.fits(one, width, measuring)
        case let one as BottomBarOptions: theme.fits(one, width, measuring)
        case let one as TabsOptions: theme.fits(one, width, measuring)
        case let one as RadioOptions: theme.fits(one, width, height: height, measuring)
        case let one as WheelOptions: theme.fits(one, width, measuring)
        default: false
        }
    }

    /// Each name is as wide as the file says, so it doesn't matter what font there is.
    @Test func theCases() throws {
        let cases = try #require(try Catalogue.read("../catalogue/cases/fits.json")["cases"]?.list)
        #expect(cases.count == 145)
        for one in cases {
            let all = try #require(one["options"]?.list), screen = try #require(one["screen"]), wide = Dictionary(all.map { ($0["label"]?.text ?? "", $0["wide"]?.number ?? 0) }) { $1 }
            let size = CGSize(width: screen["width"]?.number ?? 0, height: screen["height"]?.number ?? 0)
            let theme = Theme(skin: try #require(Skin.all.first { $0.id == one["skin"]?.text }), metrics: Metrics(size: size, shape: screen["round"] == true ? .round : .rectangle, scale: min(size.width, size.height) / 466))
            let choices = all.map { Choice(label: $0["label"]?.text ?? "", icon: $0["icon"]?.text.flatMap { ArxIcon(named: $0) }) }
            #expect(choices.map { $0.icon != nil } == all.map { $0["icon"] != nil })
            let says = Self.fits(Self.options(one["component"]?.text ?? "", choices), theme, one["width"]?.number, one["height"]?.number, Measuring { text, _, _ in wide[text] ?? 0 })
            #expect(.bool(says) == one["fits"], "\(json(one))")
        }
    }

    /// What an app calls, with the fonts of the system: by a skin and a screen, or a stage.
    @Test func asAnAppAsks() {
        let phone = Metrics(size: CGSize(width: 390, height: 844)), short = SegmentedOptions(choices: ["Day", "Week", "Month"]), long = SegmentedOptions(choices: ["Every single day of it", "Every week", "Month"])
        #expect(ArxSegmented.fits(short, skin: .graphite, metrics: phone) && !ArxSegmented.fits(long, skin: .graphite, metrics: phone))
        #expect(ArxSegmented.fits(short, on: Stage()) && !ArxSegmented.fits(short, width: 100, on: Stage()) && !ArxSegmented.fits(SegmentedOptions(choices: short.choices, width: .points(100)), on: Stage()))
        // Letters as large as somebody set them, and not how many there are
        var large = phone
        large.textScale = 1.9
        #expect(!ArxSegmented.fits(short, width: 240, skin: .graphite, metrics: large) && ArxSegmented.fits(short, width: 240, skin: .graphite, metrics: phone))
        #expect(ArxSegmented.fits(SegmentedOptions(choices: ["iiiiiiiiii", "On"]), width: 200, on: Stage()) && !ArxSegmented.fits(SegmentedOptions(choices: ["WWWWWWWWWW", "On"]), width: 200, on: Stage()))
        #expect(ArxTabs.fits(TabsOptions(choices: short.choices), on: Stage()) && ArxBottomBar.fits(BottomBarOptions(choices: short.choices), skin: .paper, metrics: phone))
        #expect(ArxRadio.fits(RadioOptions(choices: long.choices), on: Stage()) && !ArxRadio.fits(RadioOptions(choices: long.choices), height: 100, skin: .ink, metrics: phone))
        #expect(ArxWheel.fits(WheelOptions(items: ["Small", "Large"]), width: 120, on: Stage()) && !ArxWheel.fits(WheelOptions(count: 3, item: { _ in "Not so small as others" }), width: 120, on: Stage()))
    }

    #if os(macOS)
    /// What it says is what is drawn: each name is there at its size and whole, and all tabs are in view. With names of any length, in every skin and on every kind of screen.
    @Test func itFitsAsItIsDrawn() throws {
        let words = ["", "On", "Saw", "Triangle", "Slow", "Noise and rain", "Ä", "iiiiiiiiiiii", "WWWWW", "Auto", "12:34"]
        var dice = Dice(16), yes = 0, no = 0
        for (size, shape, scale) in [(CGSize(width: 466, height: 466), .round, 1), (CGSize(width: 390, height: 844), .rectangle, 1), (CGSize(width: 198, height: 242), .rectangle, 1), (CGSize(width: 126, height: 64), .rectangle, 1),
                                     (CGSize(width: 390, height: 844), .rectangle, 1.6), (CGSize(width: 390, height: 844), .rectangle, 2.6)] as [(CGSize, ScreenShape, Double)] {
            for turn in 0..<150 {
                var metrics = Metrics(size: size, shape: shape, animate: false)
                metrics.textScale = scale
                let theme = Theme(skin: Skin.all[turn % Skin.all.count], metrics: metrics), component = ["segmented", "radio", "tabs", "wheel", "bottom_bar"][turn / Skin.all.count % 5]
                let choices = (0...dice.below(5)).map { _ in Choice(label: words[dice.below(words.count)], icon: dice.below(3) == 0 && component != "wheel" ? .heart : nil) }
                let wide = (metrics.column * Double(50 + dice.below(51)) / 100).rounded(), options = Self.options(component, choices)
                let says = Self.fits(options, theme, wide)
                let whole = try Self.isWhole(options, theme, wide)
                #expect(says == whole, "\(says) \(component) in \(theme.skin.id) on \(size), \(wide) wide, \(choices.map { ($0.label, $0.icon != nil) })")
                if says { yes += 1 } else { no += 1 }
            }
        }
        #expect(yes > 150 && no > 150)
    }

    private final class Seen { var lines: [(isCut: Bool, width: Double)] = [] }
    /// Makes the view, and looks at how much room each text in it got beside what it wants.
    private static func isWhole(_ options: any ArxOptions, _ theme: Theme, _ width: Double) throws -> Bool {
        let one: Component = switch options {
        case let one as SegmentedOptions: SegmentedModel(one)
        case let one as BottomBarOptions: BottomBarModel(one)
        case let one as TabsOptions: TabsModel(one)
        case let one as RadioOptions: RadioModel(one)
        default: WheelModel(try #require(options as? WheelOptions))
        }
        let seen = Seen(), names = ((options as? any ChoosingOptions)?.all.filter { !(options is BottomBarOptions) || theme.barHasWords(icon: $0.icon != nil) }.map(\.label) ?? (options as? WheelOptions)?.items ?? []).filter { !$0.isEmpty }
        let host = NSHostingView(rootView: one.view(nil).environment(\.arxTheme, theme).frame(width: width).coordinateSpace(.named(StageSpace.name)).onPreferenceChange(Text.LayoutKey.self) { layouts in
            MainActor.assumeIsolated { seen.lines = layouts.map { one in (one.layout.isTruncated, one.layout.map { Double($0.typographicBounds.width) }.reduce(0, +)) }.filter { $0.isCut || $0.width > 0 } }
        })
        host.frame = CGRect(x: 0, y: 0, width: width, height: 1600)
        host.layoutSubtreeIfNeeded()
        try #require(seen.lines.count == names.count, "\(names) \(seen.lines)")
        let face: Face = options is SegmentedOptions || options is BottomBarOptions ? .small : options is WheelOptions ? .title : .text
        // At its size, but for the largest ones, where twice the usual is enough
        let size = theme.fontSize(face) * min(1, 2 / max(2, theme.tiny ? 2 : theme.metrics.textScale))
        let wanted = names.map { Measuring.system.width($0, size, options is WheelOptions) }.sorted(), has = seen.lines.map(\.width).sorted()
        guard !seen.lines.contains(where: \.isCut), zip(has, wanted).allSatisfy({ $0 >= $1 - 0.6 }) else { return false }
        // All of the tabs are in view
        guard options is TabsOptions else { return true }
        for _ in 0..<20 where one.stopFrames[one.stops - 1] == nil {
            RunLoop.main.run(until: Date())
            host.layoutSubtreeIfNeeded()
        }
        return try #require(one.stopFrames[one.stops - 1]).maxX <= width + 0.5
    }
    #endif
}

#if os(macOS)
/// What takes a finger is as large as the smallest control (287), on every page of the catalogue.
@MainActor @Suite(.serialized) struct FingerTests {
    /// ARXENAL_SMALL=1 lists each part that is smaller, and how small.
    private static let lists = ProcessInfo.processInfo.environment["ARXENAL_SMALL"] != nil

    /// Beside every part that is smaller, as far as a finger needs, a tap is for that or for what is nearer.
    @Test(arguments: [CGSize(width: 390, height: 844), CGSize(width: 466, height: 466), CGSize(width: 240, height: 240)]) func nothingIsTooSmall(_ size: CGSize) async throws {
        struct Small { var count = 0, wide = Double.infinity, high = Double.infinity, dead = 0 }
        var all: [String: Small] = [:]
        for page in try Catalogue.pages() {
            let name = page["name"]?.text ?? "", stage = Stage()
            try Factory.page(try #require(page["options"]?.list), on: stage)
            let host = NSHostingView(rootView: StageView(stage, shape: size.width == size.height ? .round : .rectangle) { ForEach(stage.scopes[0].added, id: \.identity) { ComponentView($0) } }.frame(width: size.width, height: size.height))
            host.frame = CGRect(origin: .zero, size: size)
            let window = UnseenWindow(host)
            for _ in 0..<400 where stage.scopes.last?.roots.flatMap(Stage.tree).contains(where: { $0.isOffered && $0.stops > 0 && $0.canUse(0) && $0.stopFrames.isEmpty }) != false {
                host.layoutSubtreeIfNeeded()
                try await Task.sleep(for: .milliseconds(2))
            }
            for _ in 0..<4 {
                host.layoutSubtreeIfNeeded()
                try await Task.sleep(for: .milliseconds(5))
            }
            let least = stage.metrics.finger
            #expect(least >= stage.metrics.control(.small) && (size.width < 300 || least >= 44))
            for one in stage.scopes.last?.roots.flatMap(Stage.tree) ?? [] where one.isOffered && one.stops > 0 && !one.letsFingersThrough {
                let parts = one.stopFrames.filter { $0.key < one.stops }.map { ("\($0.key)", $0.value) } + one.tapPlaces.compactMap { key, here in here.frame.map { (key, $0) } }
                for (_, box) in parts where box.width > 0 && box.height > 0 && min(box.width, box.height) < least - 0.01 {
                    var small = all["\(one.catalogueName) on \(name)", default: Small()]
                    (small.count, small.wide, small.high) = (small.count + 1, min(small.wide, box.width), min(small.high, box.height))
                    for (x, y) in [(-1.0, 0.0), (1, 0), (0, -1), (0, 1)] {
                        let far = least / 2 - 1, at = CGPoint(x: box.midX + x * far, y: box.midY + y * far)
                        guard CGRect(origin: .zero, size: size).contains(at), !box.contains(at) else { continue }
                        // It is on something else there, or for something small beside it
                        if !stage.hasPart(near: at), !stage.isOnPart(at) { small.dead += 1 }
                    }
                    all["\(one.catalogueName) on \(name)"] = small
                }
            }
        }
        #expect(all.count > 20)
        for (name, small) in all.sorted(by: { $0.key < $1.key }) {
            #expect(small.dead == 0, "\(name)")
            if Self.lists { print("SMALL \(Int(size.width)) \(name): \(small.count) parts, \(small.wide) x \(small.high), \(small.dead) places are for nothing") }
        }
    }

    /// A click of the mouse in a window that nobody sees, by the place on the stage.
    ///
    /// The button goes down and up in one turn of the main actor, with nothing awaited in between. SwiftUI's tap gesture is none any more once about three quarters of a second have passed by then, on its own clock and not that of the
    /// events, and a button's has no such end. So if other tests, which run beside this one, drew their windows between the two, a click on a switch was heard and one beside it wasn't.
    /// `then`: waits until that is so, however busy this Mac is.
    func click(_ shown: Shown, _ place: CGPoint, then: (() -> Bool)? = nil) async throws {
        defer { shown.window.orderOut(nil) }
        let high = shown.window.contentView?.bounds.height ?? 0
        // Beyond every screen: the system hands no click to what isn't there at all
        shown.window.mayBeThere = true
        shown.window.order(.below, relativeTo: 0)
        shown.window.hasKeys = true
        for kind in [NSEvent.EventType.leftMouseDown, .leftMouseUp] {
            let event = NSEvent.mouseEvent(with: kind, location: NSPoint(x: place.x, y: high - place.y), modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: shown.window.windowNumber, context: nil, eventNumber: 0,
                                           clickCount: 1, pressure: kind == .leftMouseDown ? 1 : 0)
            shown.window.sendEvent(try #require(event))
        }
        try await shown.settle()
        if let then { try await shown.until("somebody heard of the click", then) }
    }

    /// A little beside the switch of a channel is on it, between two on the nearer, and what another control has stays with that.
    @Test func besideASmallSwitch() async throws {
        await TheKeys.take()
        defer { TheKeys.give() }
        let heard = Heard(), shown = Shown(size: CGSize(width: 390, height: 600)) {
            ArxPage {
                ArxMixerStrip(label: "Drums", length: 160, onLevel: { heard("level \($0)") }, onMute: { _ in heard("mute") }, onSolo: { _ in heard("solo") }, onArm: { _ in heard("arm") })
                ArxButton(label: "Below", onPress: { heard("below") })
            }
        }
        defer { shown.window.end() }
        try await shown.until("it is there") { shown.stage.component("drums-solo")?.stopFrames[0] != nil && shown.stage.component("below")?.stopFrames[0] != nil }
        try await shown.settle()
        func box(_ id: String) throws -> CGRect { try #require(shown.stage.component(id)?.stopFrames[0]) }
        let mute = try box("drums-mute"), solo = try box("drums-solo"), arm = try box("drums-arm"), below = try box("below"), least = shown.stage.metrics.finger
        #expect(least == 44 && mute.height < least && solo.minX >= mute.maxX)
        // The first click in a window can only be what brings that to the front
        for _ in 0..<20 where heard.all.isEmpty { try await click(shown, CGPoint(x: mute.midX, y: mute.midY)) }
        #expect(heard.all == ["mute"])                      // Or the rest would say nothing
        heard.all = []
        try await click(shown, CGPoint(x: mute.minX - 4, y: mute.midY)) { heard.all == ["mute"] }
        try await click(shown, CGPoint(x: arm.maxX + 4, y: arm.midY)) { heard.all == ["mute", "arm"] }
        if solo.minX - mute.maxX >= 3 {
            try await click(shown, CGPoint(x: mute.maxX + 1, y: mute.midY)) { heard.all == ["mute", "arm", "mute"] }
            try await click(shown, CGPoint(x: solo.minX - 1, y: solo.midY)) { heard.all == ["mute", "arm", "mute", "solo"] }
            #expect(heard.all == ["mute", "arm", "mute", "solo"])
        } else { #expect(heard.all == ["mute", "arm"]) }
        heard.all = []
        try await click(shown, CGPoint(x: mute.minX - least, y: mute.midY))         // Too far
        #expect(heard.all.isEmpty)
        try await click(shown, CGPoint(x: below.midX, y: below.minY + 2)) { heard.all == ["below"] }
        #expect(heard.all == ["below"])
    }

    /// Beside a track a tap is where it would be on it, and beside a minus it is one less.
    @Test func besideWhatSaysWhereItWas() async throws {
        await TheKeys.take()
        defer { TheKeys.give() }
        let heard = Heard(), shown = Shown(size: CGSize(width: 390, height: 600)) {
            ArxPage {
                ArxSlider(label: "", id: "level", width: .points(200), onChange: { heard("level \(Int($0))") })
                ArxRating(label: "Stars", id: "stars", onChange: { heard("stars \($0)") })
            }
        }
        defer { shown.window.end() }
        try await shown.until("it is there") { shown.stage.component("stars")?.stopFrames[0] != nil && shown.stage.component("level")?.stopFrames[0] != nil }
        try await shown.settle()
        let level = try #require(shown.stage.component("level")?.stopFrames[0]), stars = try #require(shown.stage.component("stars")?.stopFrames[0])
        #expect(level.height < 44 && stars.height < 44)
        for _ in 0..<20 where heard.all.isEmpty { try await click(shown, CGPoint(x: level.midX, y: level.minY - 2)) }
        #expect(heard.all == ["level 50"])
        heard.all = []
        // What was held lets go, and the same tap is for what it was on
        #expect(shown.stage.isHeld && shown.stage.focused?.id == "level")
        try await click(shown, CGPoint(x: stars.minX + stars.width * 0.7, y: stars.midY)) { heard.all == ["stars 4"] }
        #expect(heard.all == ["stars 4"])
        heard.all = []
        try await click(shown, CGPoint(x: stars.minX + stars.width * 0.3, y: stars.maxY + 2)) { heard.all == ["stars 2"] }
        #expect(heard.all == ["stars 2"])
    }
}
#endif

#if os(macOS)
/// Rows (286), and each field with the longest value that it can hold: whole on a round screen of 466 and one of 240, in every skin.
@MainActor @Suite struct WholeTests {
    private static let long = "2001:db8:85a3:1111:2222:8a2e:370:7334"
    private static let all: [(name: String, make: @MainActor () -> Component)] = [
        ("row", { RowModel(RowOptions(label: "First number", value: "192", trailing: .chevron, onPress: {})) }),
        ("row to set", { RowModel(RowOptions(label: "Set to 255.255.255.255", onPress: {})) }),
        ("row with an address", { RowModel(RowOptions(label: "Gateway", value: "255.255.255.255", trailing: .chevron, onPress: {})) }),
        ("row with a long address", { RowModel(RowOptions(label: "Name server", detail: "Asked first", value: long, icon: .wifi, trailing: .chevron, onPress: {})) }),
        ("rows of a table", { KeyValuesModel(KeyValuesOptions(title: "Network", rows: [KeyValue(label: "Address", value: "255.255.255.255"), KeyValue(label: "Name server", value: long)])) }),
        ("ipv4", { Ipv4FieldModel(Ipv4FieldOptions(label: "Gateway", value: "255.255.255.255")) }), ("ipv6", { Ipv6FieldModel(Ipv6FieldOptions(label: "Address", value: long)) }),
        ("prefix", { PrefixFieldModel(PrefixFieldOptions(label: "Prefix", value: 32)) }), ("mask", { MaskFieldModel(MaskFieldOptions(label: "Mask", value: "255.255.255.255")) }),
        ("cidr", { CidrFieldModel(CidrFieldOptions(label: "Network", value: "255.255.255.255/32")) }), ("cidr of six", { CidrFieldModel(CidrFieldOptions(label: "Network", value: long + "/128")) }),
        ("port", { PortFieldModel(PortFieldOptions(label: "Port", value: 65535)) }), ("mac", { MacFieldModel(MacFieldOptions(label: "Device", value: "88:88:88:88:88:88")) }),
        ("date", { DateFieldModel(DateFieldOptions(label: "Day", value: "2026-09-30", week: true)) }), ("date with letters first", { DateFieldModel(DateFieldOptions(label: "Day", value: "2026-09-30", order: .monthDayYear)) }),
        ("dates", { DateRangeModel(DateRangeOptions(label: "Away", value: "2026-09-20/2026-09-30")) }), ("date on wheels", { DatePickerModel(DatePickerOptions(label: "Day", value: "2026-09-30")) })
    ]
    private final class Seen { var cut = 0, count = 0 }

    @Test(arguments: [466.0, 240]) func ofFullLength(_ size: Double) async throws {
        for skin in Skin.all {
            for (name, make) in Self.all {
                let one = make(), seen = Seen(), shown = Shown(size: CGSize(width: size, height: size), shape: .round, skin: skin) {
                    ArxPage { ArxButton(label: "Beside"); ComponentView(one).onPreferenceChange(Text.LayoutKey.self) { layouts in MainActor.assumeIsolated { (seen.cut, seen.count) = (layouts.filter { $0.layout.isTruncated }.count, layouts.count) } } }
                }
                try await shown.until("it is there") { one.frame != nil && seen.count > 0 }
                try await shown.settle()
                #expect(seen.cut == 0, "\(name) at \(size) in \(skin.id): cut")
                if let to = ProcessInfo.processInfo.environment["ARXENAL_LOOK"] { try shown.picture().write(to: URL(filePath: to).appending(path: "whole.\(name.replacing(" ", with: "-")).\(Int(size)).\(skin.id).png")) }
                guard one.holds, skin.id == "graphite" || skin.id == "bubble" else { continue }
                for stop in 0..<min(one.stops, 12) {
                    shown.stage.focus(one, stop: stop, hold: true)
                    try await shown.settle()
                    #expect(seen.cut == 0, "\(name) at \(size) in \(skin.id), held at \(stop): cut")
                    if let frame = one.stopFrames[stop] { #expect(frame.minX >= 0 && frame.maxX <= size, "\(name) at \(size) in \(skin.id): \(stop) is beyond, \(frame)") }
                }
            }
        }
    }

    /// The value is beside the name while both are whole there, and else all of it is below that.
    @Test func theNameGivesWayFirst() async throws {
        func high(_ label: String, _ value: String, wide: Double = 354, detail: String = "") -> Double {
            let host = NSHostingView(rootView: RowModel(RowOptions(label: label, detail: detail, value: value)).view(nil).environment(\.arxTheme, Theme(skin: .graphite, metrics: Metrics(size: CGSize(width: 466, height: 466), shape: .round, scale: 1))).frame(width: wide))
            return host.fittingSize.height
        }
        #expect(high("Gateway", "10.0.0.1") == high("Gateway", "") && high("Name server", Self.long) > high("Name server", "10.0.0.1"))
        #expect(high("Name server", Self.long, wide: 200) > high("Name server", Self.long))                         // In as many lines as it needs
        #expect(high("A name that is so long that it needs two lines", "") > high("A name", "") && high("Name server", Self.long, detail: "Asked first") > high("Name server", Self.long))
        // It ends a line after a sign, which nobody sees or hears
        #expect(WholeValue.breaking("fe80::1").filter { $0 != "\u{200B}" } == "fe80::1" && WholeValue.breaking("2 rooms, 3 doors") == "2 rooms, 3 doors")
    }
}
#endif

#if os(macOS)
/// An app that says no by its bindings: it keeps what it has (281). Every kind of value, with what others can do and with a finger, in views that are drawn.
@MainActor @Suite struct RefusingTests {
    struct Page: View {
        let heard: Heard
        var body: some View {
            ArxPage {
                ArxToggle(label: "Light", on: .constant(false))
                ArxCheckbox(label: "Box", on: .constant(true))
                ArxSegmented(label: "Wave", choices: ["Sine", "Saw"], chosen: .constant(0))
                ArxRadio(label: "Shape", choices: ["Round", "Flat"], chosen: .constant(-1))
                ArxTabs(label: "View", choices: ["One", "Two"], chosen: .constant(1))
                ArxWheel(label: "Size", items: ["Small", "Large", "Huge"], chosen: .constant(1))
                ArxSelect(label: "Mode", choices: ["Heat", "Cool"], chosen: .constant(0))
                ArxBottomBar(label: "Bar", choices: ["Home", "Heat"], chosen: .constant(0))
                Group {
                    ArxSlider(label: "Heat", value: .constant(20))
                    ArxFader(label: "Main", value: .constant(-6), min: -60, max: 6)
                    ArxDial(label: "Mix", value: .constant(30))
                    ArxNumber(label: "Count", value: .constant(5))
                    ArxRating(label: "Stars", value: .constant(2))
                    ArxRangeSlider(label: "Band", low: .constant(20), high: .constant(60))
                    ArxStepper(label: "Oven", value: Binding<Double?>.constant(18), units: [ArxUnit(label: "C", id: "c"), ArxUnit(label: "F", id: "f", factor: 1.8, offset: 32)], unit: .constant("c"))
                    ArxPad(label: "Camera", x: .constant(1), y: .constant(-1))
                }
                Group {
                    ArxIpv4Field(label: "Gateway", value: .constant("10.0.0.1"), onChange: { to, _ in heard("change \(to)") }, onDone: { heard("done \($0)") })
                    ArxTextField(label: "Name", value: .constant("Zoe"))
                    ArxDateField(label: "Day", value: .constant("2026-12-24"))
                    ArxDurationField(label: "Nap", value: .constant(5400))
                    ArxTimePicker(label: "Wake", hour: .constant(6), minute: .constant(45), second: .constant(30))
                    ArxColorField(label: "Accent", value: .constant("#336699"))
                    ArxGradientField(label: "Evening", value: .constant("#FF0000 0%, #00FF00 50%, #0000FF 100%"))
                    ArxChannels(label: "Lamp", value: .constant("#336699"))
                }
            }
        }
    }

    private func seen(_ stage: Stage) -> [String] {
        stage.registry.list().map { one in
            var one = one
            one.focused = nil
            return "\(one)"
        }
    }

    @Test func everyBinding() async throws {
        let heard = Heard(), shown = Shown(size: CGSize(width: 466, height: 900)) { Page(heard: heard) }, all = shown.stage.registry
        try await shown.until("it is there") { shown.stage.component("lamp") != nil && shown.stage.component("lamp")?.frame != nil }
        try await shown.settle()
        let was = seen(shown.stage)
        var count = 0
        for one in all.list() {
            let operations: [ArxOperation] = switch one.kind {
            case .range: [.set(one.min), .set(one.max), .nudge(1)]
            case .toggle: [.flip(on: !one.on)]
            case .choice: one.items.map { .choose($0.id) }
            case .list: one.items.prefix(3).map { .select(option: $0.id) }
            default: [.write("10.1.2.3"), .write("Anna"), .write("2026-11-05"), .write("1:00"), .write("#123456"), .write("#123456, #ffffff"), .invoke(option: "color-2"), .invoke(option: "cool")]
            }
            for operation in operations {
                let before = seen(shown.stage)
                guard all.operate(one.id, operation) == .done, seen(shown.stage) != before else { continue }
                count += 1
                try await shown.until("\(one.id) goes back after \(operation)") { seen(shown.stage) == was }
            }
        }
        #expect(count > 60, "\(count)")
        // The binding answers once the views are drawn, so whoever gave all of it at once was told of what they gave
        #expect(heard.all.prefix(2) == ["change 10.1.2.3", "done 10.1.2.3"])
    }

    /// While the finger is down its value shows, whatever the binding has, and once it is up that of the app counts.
    @Test func underAFinger() async throws {
        let shown = Shown(size: CGSize(width: 466, height: 900)) { Page(heard: Heard()) }
        try await shown.until("it is there") { shown.stage.component("mix")?.frame != nil }
        let heat = try #require(shown.stage.component("heat") as? SliderModel)
        heat.drag(from: 0.2, to: 0.6)
        try await shown.settle()
        #expect(heat.value == 60)
        heat.drag(from: 0.2, to: 0.7)
        try await shown.settle()
        heat.drag(from: 0.2, to: 0.8)
        heat.dropped()                          // Before the views had a chance to answer the last of it
        try await shown.until("the app's is there again") { heat.value == 20 }
        let evening = try #require(shown.stage.component("evening") as? GradientFieldModel)
        #expect(shown.stage.registry.operate("evening-remove", .invoke(option: "color-2")) == .done)
        try await shown.until("the one that was taken away is back, by its id") { evening.affordances.contains { $0.id == "evening-color-2" } && !evening.affordances.contains { $0.id == "evening-color-4" } }
    }
}
#endif
