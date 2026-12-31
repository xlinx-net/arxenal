import ArxenalMath
import SwiftUI
import Testing
@testable import Arxenal

#if os(macOS)
import AppKit

/// A finger beside what is drawn, a mark that somebody else gives, two colours, and names in a ring, in a window that nobody sees.
@MainActor @Suite struct FourteenthRoundViews {
    /// Something of the app, which says that a finger would come to it.
    final class Behind: NSView {}
    private struct Under: NSViewRepresentable {
        func makeNSView(context: Context) -> Behind { Behind() }
        func updateNSView(_ one: Behind, context: Context) {}
    }
    @MainActor final class Scene {
        let stage = Stage()
        let window: NSWindow

        init(_ size: CGSize = CGSize(width: 390, height: 390), @ViewBuilder _ over: (Stage) -> some View) {
            let view = NSHostingView(rootView: over(stage).frame(width: size.width, height: size.height).transaction { $0.disablesAnimations = true })
            view.frame = CGRect(origin: .zero, size: size)
            window = UnseenWindow(view)
        }

        func until(_ what: String, _ so: () -> Bool) async throws {
            for _ in 0..<400 {
                if so() { return }
                window.contentView?.layoutSubtreeIfNeeded()
                try await Task.sleep(for: .milliseconds(5))
            }
            Issue.record("It never came that \(what)")
        }
        /// What it looks like, once that is the same several times.
        func calm() async throws -> Data {
            var last = Data(), same = 0
            for _ in 0..<60 {
                window.contentView?.layoutSubtreeIfNeeded()
                try await Task.sleep(for: .milliseconds(2))
                let now = try image().tiffRepresentation ?? Data()
                same = now == last ? same + 1 : 0
                last = now
                if same == 3 { break }
            }
            return last
        }
        private func image() throws -> NSBitmapImageRep {
            let host = try #require(window.contentView), image = try #require(host.bitmapImageRepForCachingDisplay(in: host.bounds))
            host.cacheDisplay(in: host.bounds, to: image)
            seen = image
            return image
        }
        func write(_ name: String) { if let to = ProcessInfo.processInfo.environment["ARXENAL_LOOK"] { try? seen?.representation(using: .png, properties: [:])?.write(to: URL(filePath: to).appending(path: name + ".png")) } }
        private var seen: NSBitmapImageRep?
        /// How many dots of what was seen last are of this colour.
        func count(_ color: ArxRGB) throws -> Int {
            let image = try #require(seen)
            let data = try #require(image.bitmapData), wanted = [16, 8, 0].map { Int(color.value >> $0 & 255) }, each = image.samplesPerPixel
            var all = 0
            for y in 0..<image.pixelsHigh {
                for x in 0..<image.pixelsWide {
                    let at = data + y * image.bytesPerRow + x * each
                    if abs(Int(at[0]) - wanted[0]) < 24, abs(Int(at[1]) - wanted[1]) < 24, abs(Int(at[2]) - wanted[2]) < 24 { all += 1 }
                }
            }
            return all
        }
        /// Whether a place is more light than dark in what was seen last.
        func isLit(_ x: Double, _ y: Double) throws -> Bool {
            let image = try #require(seen), scale = Double(image.pixelsWide) / Double(image.size.width)
            return try #require(image.colorAt(x: Int(x * scale), y: Int(y * scale))).brightnessComponent > 0.5
        }
        /// Whether a finger at a place, from the top left, is for what is behind.
        func isBehind(_ x: Double, _ y: Double) -> Bool {
            guard let host = window.contentView else { return false }
            let hit = host.hitTest(NSPoint(x: x, y: host.isFlipped ? y : host.bounds.height - y))
            return sequence(first: hit) { $0?.superview }.contains { $0 is Behind }
        }
    }

    // MARK: Beside what is drawn

    /// `isInside`: what is behind is on the same stage, and else behind all of that.
    @Test(arguments: [false, true]) func whatIsBehindGetsTheRest(_ isInside: Bool) async throws {
        func scene(_ size: CGSize = CGSize(width: 390, height: 390), @ViewBuilder _ one: @escaping () -> some View) async throws -> Scene {
            let scene = Scene(size) { stage in
                if isInside { StageView(stage) { ZStack { Under(); one() } } } else { ZStack { Under(); StageView(stage, partOfPage: true, content: one) } }
            }
            try await scene.until("it is there") { scene.stage.all.first?.stopFrames[0] != nil }
            return scene
        }
        let ring = try await scene { ArxDial(label: "Mix", size: 200, letsThrough: true) }
        #expect(ring.isBehind(195, 195) && ring.isBehind(98, 98) && ring.isBehind(20, 20))
        #expect(!ring.isBehind(195, 101) && !ring.isBehind(289, 195) && !ring.isBehind(195, 289))           // Also below, where it is open
        let knob = try await scene { ArxDial(label: "Mix", size: 200, endless: true, letsThrough: true) }
        #expect(!knob.isBehind(195, 195) && !knob.isBehind(100, 195) && knob.isBehind(98, 98))              // All of a knob is there
        let menu = try await scene { ArxRadial(label: "Tools", items: ["One", "Two", "Three", "Four"].map { ListItem(label: $0) }, size: 260, letsThrough: true) }
        #expect(menu.isBehind(195, 195) && menu.isBehind(70, 70))
        for stop in 0..<4 {
            let at = try #require(menu.stage.all.first?.stopFrames[stop])
            #expect(!menu.isBehind(at.midX, at.midY))
        }
        let hand = try await scene { ArxCardHand(label: "Hand", cards: [HandCard(id: "a", card: "7H"), HandCard(id: "b", card: "QS")], size: 60, letsThrough: true) }
        let card = try #require(hand.stage.all.first?.stopFrames[1])
        #expect(hand.isBehind(20, card.midY) && !hand.isBehind(card.midX, card.midY))
        // Without that nothing of a stage lets through what is on it
        if !isInside {
            let plain = try await scene { ArxDial(label: "Mix", size: 200) }
            #expect(!plain.isBehind(195, 195) && !plain.isBehind(20, 20))
            // Nor while something is open over it
            ring.stage.dialog(DialogOptions(title: "Low battery", buttons: [DialogButton(label: "Fine")]))
            #expect(!ring.stage.letsFingersThrough)
        }
    }

    // MARK: A mark that somebody else gives

    /// It is seen in every skin on a stage without a dial, another one for each part and while it is held, and gone afterwards. Nobody else notices.
    @Test(arguments: ["pad", "xy_field", "cell", "cell_lit", "envelope", "range_slider", "mixer_strip", "transport", "time_picker", "weekdays", "channels", "color_picker_ring", "color_picker_square", "color_picker_sliders"])
    func aMarkIsSeen(_ what: String) async throws {
        let (parts, make) = Self.marked(what)
        for skin in Skin.all {
            let one = make()
            let scene = Scene(CGSize(width: 390, height: 460)) { stage in StageView(stage) { ComponentView(one) } }
            (scene.stage.skin, scene.stage.dial) = (skin, .noDial)
            try await scene.until("it is there") { one.stage != nil && one.frame != nil }
            let none = try await scene.calm(), seq = scene.stage.registry.seq
            func looks(_ part: String, _ held: Bool = false) async throws -> Data {
                one.setMarkedPart(part, held: held)
                defer { scene.write("\(what).\(skin.id).\(part)\(held ? ".held" : "")") }
                return try await scene.calm()
            }
            let first = try await looks(parts.0), second = try await looks(parts.1), held = try await looks(parts.0, true), other = try await looks("nothing", true), after = try await looks("")
            #expect(first != none && second != none && first != second, "\(what) \(skin.id)")
            #expect(held != first && held != none, "\(what) \(skin.id) held")
            #expect(other == none && after == none, "\(what) \(skin.id) gone")
            #expect(scene.stage.focused == nil && !scene.stage.isHeld && scene.stage.registry.seq == seq)
        }
    }
    private static func marked(_ what: String) -> (parts: (String, String), make: () -> Component) {
        func picker(_ layout: PickerLayout, _ parts: (String, String)) -> ((String, String), () -> Component) {
            (parts, { ColorPickerModel(ColorPickerOptions(label: "Wall", hue: 200, size: 300, saturation: 80, alpha: 50, layout: layout)) })
        }
        return switch what {
        case "pad": (("x", "y"), { PadModel(PadOptions(label: "Head", x: 20, size: 200)) })
        case "xy_field": (("cut", "reso"), { XyFieldModel(XyFieldOptions(label: "Head", targets: [XyTarget(id: "cut", value: 30), XyTarget(id: "reso", value: 60)], canChoose: false, size: 200)) })
        case "cell": (("on", "amount"), { CellModel(CellOptions(label: "Echo")) })
        case "cell_lit": (("on", "amount"), { CellModel(CellOptions(label: "Echo", on: true, amount: 0.4)) })
        case "envelope": (("attack", "release"), { EnvelopeModel(EnvelopeOptions(label: "Amp")) })
        case "range_slider": (("low", "high"), { RangeSliderModel(RangeSliderOptions(label: "Band", low: 20, high: 70)) })
        case "mixer_strip": (("pan", "mute"), { MixerStripModel(MixerStripOptions(label: "Drums", length: 110, onLevel: { _ in }, onPan: { _ in }, onMute: { _ in })) })
        case "transport": (("tempo", "loop-from"), { TransportModel(TransportOptions(tempo: 100, onTempo: { _ in }, loopFrom: 0, loopTo: 3840, onLoopEnds: { _, _ in })) })
        case "time_picker": (("hour", "minute"), { TimePickerModel(TimePickerOptions(hour: 7)) })
        case "weekdays": (("sunday", "monday"), { WeekdaysModel(WeekdaysOptions(label: "Days")) })
        case "channels": (("red", "blue"), { ChannelsModel(ChannelsOptions(label: "Lamp", value: "#3D9BFF")) })
        case "color_picker_ring": picker(.ring, ("saturation", "alpha"))
        case "color_picker_square": picker(.square, ("saturation", "value"))
        default: picker(.sliders, ("hue", "light"))
        }
    }

    /// One that can't be changed can have it, and then it is as strong as elsewhere.
    @Test(arguments: ["cell", "mixer_strip", "time_picker", "weekdays", "color_picker_sliders", "range_slider", "transport"]) func aDimPartHasItToo(_ what: String) async throws {
        let ((part, _), make) = Self.marked(what), one = make()
        let scene = Scene(CGSize(width: 390, height: 460)) { stage in StageView(stage) { ComponentView(one) } }
        try await scene.until("it is there") { one.stage != nil && one.frame != nil }
        /// How many dots have the colour of the mark.
        func strong(_ isOff: Bool) async throws -> Int {
            one.setDisabledParts(isOff ? [DisabledPart(part: "on"), DisabledPart(part: "amount"), DisabledPart(part: part)] : [])
            one.setMarkedPart("")
            _ = try await scene.calm()
            let before = try scene.count(scene.stage.skin.colors.focus)
            one.setMarkedPart(part, held: true)
            _ = try await scene.calm()
            scene.write("dim.\(what).\(isOff)")
            return try scene.count(scene.stage.skin.colors.focus) - before
        }
        let usual = try await strong(false), dim = try await strong(true)
        #expect(usual > 50 && Double(dim) > Double(usual) * 0.9, "\(usual) \(dim)")
    }

    /// The kit's own mark goes while there is another one, and comes back. What is held stays.
    @Test func thereIsOneMark() async throws {
        let one = PadModel(PadOptions(label: "Head", size: 200))
        let scene = Scene { stage in StageView(stage) { ComponentView(one) } }
        try await scene.until("it is there") { one.stage != nil && one.frame != nil }
        scene.stage.focus(one, hold: true)
        let own = try await scene.calm()
        one.setMarkedPart("y")
        let other = try await scene.calm()
        #expect(other != own && scene.stage.isHeld && one.markedStop == nil && !one.looksHeld)
        one.setMarkedPart("")
        #expect(try await scene.calm() == own)
    }

    // MARK: Two colours

    /// White on a white edge is nothing: beside the edge of a stage the mark lies inside, on a dark line.
    @Test func aMarkOnAWhiteEdge() async throws {
        let stage = Stage(skin: .ink), button = ButtonModel(ButtonOptions(label: "Go", width: .fill))
        let scene = Scene(CGSize(width: 390, height: 200)) { _ in StageView(stage) { ComponentView(button) } }
        try await scene.until("it is there") { button.frame != nil }
        _ = try await scene.calm()
        let y = try #require(button.frame).midY
        #expect(try (1..<24).allSatisfy { try scene.isLit(Double($0), y) })
        stage.turn(to: button)
        _ = try await scene.calm()
        scene.write("edge")
        let dark = try (1..<24).filter { try !scene.isLit(Double($0), y) }
        #expect(try dark.count >= 4 && scene.isLit(0.5, y), "\(dark)")
        // Its corner is white between two dark lines
        let near = try #require(button.frame).minY + stage.theme.px(9), beside = try (1..<24).map { try scene.isLit(Double($0), near) }
        #expect(zip(beside, beside.dropFirst()).filter { $0 != $1 }.count >= 2, "\(beside)")
    }

    /// Rows would hide all of a thin line or nothing of it, by where it lies. So it has gaps along it, wherever that is.
    @Test func aThinLineThatIsDim() async throws {
        let stage = Stage(skin: .ink), pad = PadModel(PadOptions(label: "Head", x: -40, size: 200, disabledParts: [DisabledPart(part: "x"), DisabledPart(part: "y")]))
        let scene = Scene { _ in StageView(stage) { ComponentView(pad) } }
        try await scene.until("it is there") { pad.stopFrames[0] != nil }
        for value in [-61.0, -47, -33, -30.5, 22] {
            pad.set(x: value, y: value)
            _ = try await scene.calm()
            let field = try #require(pad.stopFrames[0]), inset = stage.theme.px(20), wide = field.width - 2 * inset, high = field.height - 2 * inset
            let x = field.minX + inset + pad.place.x * wide, y = field.maxY - inset - pad.place.y * high
            for isUpright in [false, true] {
                // Along the line, beside the puck and the cross in the middle: some of it is lit, and some isn't
                let along = try stride(from: 6.0, to: 26, by: 0.5).map { at in
                    try [-0.5, 0, 0.5].contains { off in try isUpright ? scene.isLit(x + off, field.minY + at) : scene.isLit(field.minX + at, y + off) }
                }
                let changes = zip(along, along.dropFirst()).filter { $0 != $1 }.count
                #expect(changes >= 6 && along.filter(\.self).count >= 8, "\(value) \(isUpright): \(changes)")
            }
        }
    }

    // MARK: A name in a ring

    /// It is there as a whole or not at all, at every size, and an empty middle has none.
    @Test(arguments: [-1, 80]) func aNameInARing(_ saturation: Int) async throws {
        for size in [420, 280, 220, 150] {
            func looks(_ label: String, empty: Bool = false) async throws -> Data {
                let one = ColorPickerModel(ColorPickerOptions(label: label, hue: 30, size: size, saturation: saturation, emptyMiddle: empty))
                let scene = Scene(CGSize(width: 440, height: 440)) { stage in StageView(stage) { ComponentView(one) } }
                try await scene.until("it is there") { one.frame != nil }
                defer { scene.write("ring.\(saturation).\(size).\(label.prefix(8))\(empty)") }
                return try await scene.calm()
            }
            let none = try await looks("")
            #expect(try await looks("Any", empty: true) == none, "\(size)")
            #expect(try await looks("Donaudampfschifffahrtsgesellschaft") == none, "\(size)")
            #expect(try await looks("A name that has no room in any of these rings however large") == none, "\(size)")
            guard size >= 280 else { continue }
            for name in ["Sofa", "Living room"] { #expect(try await looks(name) != none, "\(size) \(name)") }
        }
    }

    @Test func aNameInTwoLines() {
        #expect(WholeWords.halves("Living room").map { [$0.0, $0.1] } == [["Living", "room"]])
        #expect(WholeWords.halves("The old lamp").map { [$0.0, $0.1] } == [["The old", "lamp"], ["The", "old lamp"]])
        #expect(WholeWords.halves("Sofa").isEmpty && WholeWords.halves("").isEmpty)
    }

    // MARK: Who writes a value

    /// What the table says of a part: whether other words for it are on the screen while it has the mark.
    @Test func whoWritesAValue() async throws {
        func looks(_ make: @escaping (String) -> Component, _ part: String, _ words: String) async throws -> Data {
            let one = make(words)
            let scene = Scene(CGSize(width: 390, height: 460)) { stage in StageView(stage) { ComponentView(one) } }
            try await scene.until("it is there") { one.frame != nil }
            one.setMarkedPart(part)
            return try await scene.calm()
        }
        let all: [(String, String, (String) -> Component)] = [
            ("range_slider", "low", { words in RangeSliderModel(RangeSliderOptions(label: "Band", lowSays: { _ in words })) }), ("range_slider", "high", { words in RangeSliderModel(RangeSliderOptions(label: "Band", highSays: { _ in words })) }),
            ("cell", "amount", { words in CellModel(CellOptions(label: "Echo", amount: 0.5, amountSays: { _ in words })) }), ("transport", "tempo", { words in TransportModel(TransportOptions(tempo: 90, onTempo: { _ in }, tempoSays: { _ in words })) }),
            ("mixer_strip", "level", { words in MixerStripModel(MixerStripOptions(label: "Drums", length: 110, onLevel: { _ in }, levelSays: { _ in words })) }),
            ("envelope", "attack", { words in EnvelopeModel(EnvelopeOptions(label: "Amp", stages: [EnvelopeStage(id: "attack", time: 10, timeSays: { _ in words }), EnvelopeStage(id: "sustain", level: 0.5)])) }),
            ("envelope", "sustain", { words in EnvelopeModel(EnvelopeOptions(label: "Amp", stages: [EnvelopeStage(id: "attack", time: 10), EnvelopeStage(id: "sustain", level: 0.5, levelSays: { _ in words })])) }),
            ("pad", "x", { words in XyFieldModel(XyFieldOptions(label: "Head", targets: [XyTarget(id: "x", says: { _ in words }), XyTarget(id: "y")], canChoose: false)) })
        ]
        for (name, part, make) in all {
            let isOther = try await looks(make, part, "one") != looks(make, part, "two")
            #expect(ShownAs.table["together"]?[name]?["parts"]?[part]?["writes"] == .bool(isOther), "\(name) \(part)")
        }
    }
}
#endif

/// What came with the fourteenth round and no file of the catalogue holds.
@MainActor @Suite struct FourteenthRoundTests {
    private let stage = catalogueStage()

    // MARK: How a finger ends

    /// Nobody sees the screen any more: a spring goes back, and says so.
    @Test func aSpringWhoseFingerIsInterrupted() {
        var told: [Double] = []
        let bend = stage.add(DialModel(DialOptions(label: "Bend", value: 0, min: -60, max: 60, sprung: true, onChange: { told.append($0) })))
        bend.drag(from: 0.5, to: 0.75)
        stage.interruptAll()
        #expect(bend.value == 0 && told == [30, 0] && !stage.isHeld)
        bend.dropped()
        #expect(told == [30, 0])
        // What has no spring stays where it was, and is held as before
        let mix = stage.add(DialModel(DialOptions(label: "Mix", value: 0)))
        mix.drag(from: 0, to: 0.5)
        stage.interruptAll()
        #expect(mix.value == 50)
    }

    /// Of the two ways on a square one goes dim under a finger: it goes on with the other one, and holds that.
    @Test func aWayOfASquareGoesDim() {
        let wall = stage.add(ColorPickerModel(ColorPickerOptions(label: "Wall", saturation: 80, layout: .square)))
        #expect(wall.drags())
        wall.reached(0.5, 0.5)
        #expect(wall.part == .saturation)
        wall.setDisabledParts([DisabledPart(part: "saturation")])
        #expect(stage.isHeld && wall.part == .third)
        wall.reached(0.9, 0.7)
        #expect(wall.value(of: .saturation) == 50 && wall.value(of: .third) == 70)
        wall.setDisabledParts([DisabledPart(part: "saturation"), DisabledPart(part: "value")])
        #expect(!stage.isHeld && !wall.drags())
        wall.reached(0.1, 0.1)
        #expect(wall.value(of: .third) == 70)
        wall.dragEnded()
    }

    /// The same for the ways of a field, and for the time and the level of a stage.
    @Test func oneOfTwoGoesDim() {
        let field = stage.add(XyFieldModel(XyFieldOptions(label: "Field", targets: [XyTarget(id: "a"), XyTarget(id: "b")])))
        #expect(field.drags())
        field.reached(0.5, 0.5)
        field.setDisabledParts([DisabledPart(part: "a")])
        #expect(field.inHand == 1)
        field.reached(0.9, 0.7)
        #expect(field.value(of: "a") == 50 && field.value(of: "b") == 70)
        field.dropped()
        let amp = stage.add(EnvelopeModel(EnvelopeOptions(label: "Amp", stages: [EnvelopeStage(id: "attack", time: 100, level: 0.5)])))
        amp.drag(0, to: CGPoint(x: 0.4, y: 0.6))
        let time = amp.stages[0].time
        amp.setDisabledParts([DisabledPart(part: "attack")])
        amp.drag(0, to: CGPoint(x: 0.6, y: 0.8))
        #expect(amp.stages[0].time == time && amp.stages[0].level == 0.8 && stage.isHeld)
        amp.dragEnded()
    }

    // MARK: What a hand has

    /// Two fingers on a grid: only the one that was turned has its amount.
    @Test func onlyWhatWasTurned() {
        let grid = stage.add(CellGridModel(CellGridOptions(label: "Grid", rows: ["R"], columns: ["C", "D"])))
        func say(_ amount: Double) { grid.setCells(["c", "d"].map { GridCell(row: "r", column: $0, amount: amount) }) }
        grid.fingerCame(1, on: 0)
        grid.fingerCame(2, on: 1)
        stage.turn(2)
        say(0.7)
        #expect(grid.states.map(\.amount) == [0.7, 0.1])
        // Others come before them, and what was turned goes with its pad
        grid.setNames(rows: ["R"], columns: ["B", "C", "D"])
        say(0.3)
        #expect(grid.states.map(\.amount) == [0, 0.3, 0.1])
        grid.fingerWent(2, meant: true)
        #expect(grid.states.map(\.amount) == [0, 0.3, 0.3] && !grid.states[2].on)
        grid.fingerWent(1, meant: true)
        #expect(grid.states[1].on)
    }

    /// What is seen of a roll, whoever says it: a method, or an option that the app keeps.
    @Test func theViewOfARoll() throws {
        let options = PianoRollOptions(label: "Lead", from: 48, to: 72, length: 8, zoom: 2, view: 2), roll = stage.add(PianoRollModel(options))
        #expect(roll.grab(.view))
        roll.setView(zoom: 2, view: 1, zoomNotes: 1, viewNotes: 48)
        #expect(roll.view == 1)                     // It has moved nothing yet
        roll.drag(quarters: -1, notes: 0)
        #expect(roll.view == 3)                     // From where it was when the finger came down
        roll.setView(zoom: 4, view: 0, zoomNotes: 1, viewNotes: 48)
        var other = options
        other.view = 1.5
        roll.take(other)
        #expect(roll.view == 3 && roll.zoom == 2)
        roll.dropped(meant: true)
        #expect(roll.view == 1.5 && roll.zoom == 2)         // Only the last of what it said, which was the view alone
        #expect(roll.grab(.view))
        roll.drag(quarters: -1, notes: 0)
        roll.setView(zoom: 2, view: 0, zoomNotes: 1, viewNotes: 48)
        stage.dialog(DialogOptions(title: "Low battery", buttons: [DialogButton(label: "Fine")]))
        roll.interrupted()
        roll.fingerLost()
        #expect(roll.view == 0)
    }

    // MARK: Words, units and constants

    /// A function that the app writes is asked for the value that is held, as before. Only what is data is brought between the ends.
    @Test func wordsAsDataAndAsAFunction() throws {
        var asked: Set<Double> = []
        let fader = stage.add(FaderModel(FaderOptions(label: "Main", value: 120, says: { asked.insert($0); return $0 == 100 ? "full" : "" })))
        #expect(fader.written == "full" && asked == [100])
        let strip = try #require(try Factory.add("mixer_strip", ["label": "Drums", "level": 20, "min": -60, "max": 6, "on_level": true, "pan": 80, "on_pan": true, "level_says": [["value": 20, "text": "too much"]], "pan_says": [["value": 90, "text": "right"]]], to: stage) as? MixerStripModel)
        #expect(strip.fader.written == "too much" && strip.dial?.written == "right")
        // Its ends may be others by now
        let slider = try #require(try Factory.add("slider", ["label": "Reach", "value": 50, "max": 200, "says": [["value": 120, "text": "far"]], "only_says": true], to: stage) as? SliderModel)
        #expect(slider.written.isEmpty)
        slider.setRange(min: 0, max: 50, step: 1)
        #expect(slider.written == "far")
    }

    /// As the app gives them, and an empty one is none.
    @Test func unitsOfATempoAndALevel() {
        func tempo(_ unit: String?) -> String { TransportModel(TransportOptions(tempo: 120, tempoUnit: unit)).tempoWords }
        #expect([tempo(nil), tempo("BPM"), tempo("")] == ["120 bpm", "120 BPM", "120"])
        #expect(TransportModel(TransportOptions(tempo: 120, onTempo: { _ in }, tempoUnit: "BPM", tempoSays: { _ in "fast" })).affordances.last?.unit == "")
        func level(_ unit: String?, steps: Int = 0) -> MixerStripModel { MixerStripModel(MixerStripOptions(level: -6, levelUnit: unit, levelSteps: steps, left: -9)) }
        #expect([level(nil), level("dBFS"), level("")].map(\.fader.written) == ["-6 dB", "-6 dBFS", "-6"])
        #expect(level("dBFS").meter.reads.contains("-9 dBFS") && level("dBFS", steps: 10).fader.unit.isEmpty)
    }

    /// What is written of the tempo follows, also if only the unit is another one.
    @Test func anotherUnit() {
        var options = TransportOptions(tempo: 90, slowest: 0, onTempo: { _ in })
        let player = stage.add(TransportModel(options))
        #expect(player.pieces.last?.way?.min == 1)
        options.tempoUnit = "BPM"
        player.take(options)
        #expect(player.affordances.last?.unit == "BPM" && player.tempo == 90)
        // An app that says 0 without words doesn't change anything each time that it does
        player.setTempo(0)
        let seq = stage.registry.seq
        player.setTempo(0)
        #expect(player.tempo == 1 && stage.registry.seq == seq)
    }

    @Test func whatAnAppTellsOthersThatItHas() {
        #expect(ArxCatalogue.version == Int(ShownAs.table["v"]?.number ?? 0))
        #expect(ArxCatalogue.most["card_hand"] == ArxCatalogue.Most.cardHand && ArxCatalogue.Most.cardHand == Int(ShownAs.table["components"]?["card_hand"]?["most"]?.number ?? 0))
        #expect(RadialModel(RadialOptions(items: (0..<20).map { ListItem(label: "\($0)") })).items.count == ArxCatalogue.Most.radial)
    }

    /// By its options as by the method, and gone with an empty one. A strip gives it to the part.
    @Test func aMarkByItsPart() {
        var options = MixerStripOptions(label: "Drums", onLevel: { _ in }, onMute: { _ in }, markedPart: "mute", markedPartHeld: true)
        let strip = stage.add(MixerStripModel(options))
        #expect(strip.switches[.mute]?.mark(at: 0) == true && strip.fader.mark(at: 0) == nil && strip.partMarked?.part == "mute")
        stage.turn(to: strip.fader)
        #expect(strip.fader.markedStop == nil)          // It has one mark
        (options.markedPart, options.markedPartHeld) = ("solo", false)
        strip.take(options)
        #expect(strip.partMarked == nil && strip.fader.mark(at: 0) == false)
        strip.setMarkedPart("", held: true)
        #expect(!strip.isMarkedPartHeld)
    }
}
