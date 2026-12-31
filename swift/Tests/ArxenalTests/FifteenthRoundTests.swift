import ArxenalMath
import SwiftUI
import Testing
@testable import Arxenal

#if os(macOS)
/// Names of parts as they are drawn, wheels for the seconds, and the Return key, in a window that nobody sees.
@MainActor @Suite struct FifteenthRoundViews {
    private typealias Scene = FourteenthRoundViews.Scene

    /// What is written goes by the app's name, a letter by that or by its own, and what is left out isn't there. Afterwards all is as it was.
    @Test(arguments: ["envelope", "mixer_strip", "weekdays", "channels", "color_picker", "transport", "pad", "range_slider", "time_picker", "cell"]) func partsAsTheyAreNamed(_ what: String) async throws {
        let (part, hasLetter, one): (String, Bool, Component) = switch what {
        case "envelope": ("sustain", false, EnvelopeModel(EnvelopeOptions(label: "Amp", markedPart: "sustain")))
        case "mixer_strip": ("mute", true, MixerStripModel(MixerStripOptions(label: "Drums", length: 110, onLevel: { _ in }, onMute: { _ in })))
        case "weekdays": ("monday", true, WeekdaysModel(WeekdaysOptions(label: "Alarm")))
        case "channels": ("red", true, ChannelsModel(ChannelsOptions(label: "Lamp")))
        case "color_picker": ("hue", true, ColorPickerModel(ColorPickerOptions(label: "Wall", size: 300, saturation: 80, layout: .sliders)))
        case "transport": ("tempo", false, TransportModel(TransportOptions(tempo: 100, onTempo: { _ in })))
        case "pad": ("x", false, PadModel(PadOptions(label: "Head", size: 150)))
        case "range_slider": ("low", false, RangeSliderModel(RangeSliderOptions(label: "Band")))
        case "time_picker": ("hour", false, TimePickerModel(TimePickerOptions(label: "Wake")))
        default: ("amount", false, CellModel(CellOptions(label: "Echo")))
        }
        let writes = ShownAs.table["together"]?[what]?["parts"]?[part]?["names"] == true
        #expect(writes == (what == "envelope"))
        let scene = Scene(CGSize(width: 390, height: 460)) { stage in StageView(stage) { ComponentView(one) } }
        try await scene.until("it is there") { one.frame != nil }
        func looks(_ names: [PartName]) async throws -> Data {
            one.setPartNames(names)
            defer { scene.write("named.\(what).\(names.first?.name ?? "kits")") }
            return try await scene.calm()
        }
        let kits = try await looks([]), anna = try await looks([PartName(part: part, name: "Anna")]), otto = try await looks([PartName(part: part, name: "Otto")]), leftOut = try await looks([PartName(part: part)])
        let letter = try await looks([PartName(part: part, name: "Otto", letter: "A")]), after = try await looks([])
        #expect((anna != otto) == (writes || hasLetter))
        #expect((letter == anna) == !writes)            // Only the letter counts where there is no name
        #expect((leftOut != kits) == writes)            // A letter stays, as it says which one that is
        #expect(after == kits)
        one.setPartNames([PartName(part: part, name: "Anna")])
        #expect(scene.stage.registry.list().contains { $0.label.contains("Anna") })
        for name in [PartName(part: part), PartName(part: "nothing", name: "Anna")] {
            one.setPartNames([name])
            #expect(scene.stage.registry.list().allSatisfy { !$0.label.isEmpty && !$0.label.contains("Anna") && !$0.label.hasSuffix(" ") })
        }
    }

    /// While the dial holds a part of these two they write what it is called, unless the app does.
    @Test(arguments: [PickerLayout.ring, .square]) func aPartInTheMiddle(_ layout: PickerLayout) async throws {
        let one = ColorPickerModel(ColorPickerOptions(label: "Wall", size: 380, saturation: 80, layout: layout))
        let scene = Scene(CGSize(width: 390, height: 460)) { stage in StageView(stage) { ComponentView(one) } }
        try await scene.until("it is there") { one.frame != nil }
        scene.stage.focus(one, hold: true)
        func looks(_ names: [PartName]) async throws -> Data {
            one.setPartNames(names)
            return try await scene.calm()
        }
        let kits = try await looks([]), anna = try await looks([PartName(part: "hue", name: "Anna")]), otto = try await looks([PartName(part: "hue", name: "Otto")]), none = try await looks([PartName(part: "hue")])
        #expect(anna != otto && none != anna && none != kits)
    }

    /// Three wheels are whole on every screen, and those of a time without seconds are as they were.
    @Test func wheelsForSeconds() async throws {
        for (width, height, shape) in [(466, 466, .round), (240, 240, .round), (240, 135, .rectangle), (172, 320, .rectangle), (128, 64, .rectangle), (100, 100, .round)] as [(Double, Double, ScreenShape)] {
            for twelve in [false, true] where !twelve || width > 200 {
                let one = TimePickerModel(TimePickerOptions(hour: 22, minute: 48, twelve: twelve, second: 58))
                let scene = Scene(CGSize(width: width, height: height)) { stage in StageView(stage, shape: shape) { ComponentView(one) } }
                try await scene.until("it is there") { one.frame != nil }
                _ = try await scene.calm()
                scene.write("seconds.\(Int(width))x\(Int(height))\(twelve ? ".twelve" : "")")
                let with = try #require(one.frame).width
                #expect(with <= width, "\(width) by \(height) \(twelve)")
                one.setSecond(nil)
                _ = try await scene.calm()
                #expect(try #require(one.frame).width < with && one.second == nil, "\(width) by \(height) \(twelve)")
            }
        }
    }

    /// Return on a real keyboard, with a value that the app keeps.
    @Test func returnSaysThatItIsDone() async throws {
        struct Page: View {
            let heard: Heard
            @State var address = "10.0.0.5"
            var body: some View {
                ArxPage {
                    ArxIpv4Field(label: "Gateway", value: $address, onDone: { heard("done \($0), the app has \(address)") })
                    ArxButton(label: "Next", onPress: { heard("next") })
                }
            }
        }
        let heard = Heard(), shown = Shown(size: CGSize(width: 390, height: 400)) { Page(heard: heard) }
        try await shown.until("it is there") { shown.stage.component("next")?.frame != nil }
        try await shown.settle()
        shown.stage.turn(1)
        shown.stage.turn(3)
        shown.type("\r")
        #expect(shown.stage.isHeld && heard.all.isEmpty)            // While nothing is held it is a press
        shown.type("7")
        try await shown.settle()
        shown.type("\r")
        #expect(!shown.stage.isHeld && heard.all == ["done 10.0.0.7, the app has 10.0.0.7"])
        shown.stage.turn(1)
        shown.type("\r")
        #expect(heard.all.dropFirst() == ["next"])                  // It was told already, and nothing is another since
    }

    /// The app keeps all three, or gives a second and none.
    @Test func aBoundTimeWithSeconds() async throws {
        struct Page: View {
            let heard: Heard
            @State var hour = 6
            @State var minute = 59
            @State var second = 58
            var body: some View {
                ArxPage {
                    ArxTimePicker(label: "Wake", hour: $hour, minute: $minute, second: $second, onChange: { heard("change \($0):\($1)") }, onTime: { heard("time \($0):\($1):\($2)") })
                    ArxText(text: "\(hour) \(minute) \(second)")
                    ArxTimePicker(label: "Sleep", second: 5)
                    ArxTimePicker(label: "Noon")
                }
            }
        }
        let heard = Heard(), shown = Shown(size: CGSize(width: 390, height: 700)) { Page(heard: heard) }
        try await shown.until("it is there") { shown.stage.component("noon")?.frame != nil }
        let wake = try #require(shown.stage.component("wake") as? TimePickerModel)
        #expect(shown.stage.registry.operate("wake-second", .nudge(1)) == .done && shown.stage.registry.operate("wake-hour", .set(9)) == .done)
        try await shown.settle()
        #expect(heard.all == ["time 6:59:59", "change 9:59", "time 9:59:59"] && wake.words == "09:59:59")
        #expect(shown.stage.all.contains { ($0 as? TextModel)?.options.text == "9 59 59" })
        #expect((shown.stage.component("sleep") as? TimePickerModel)?.second == 5 && (shown.stage.component("noon") as? TimePickerModel)?.second == nil)
        #expect(shown.stage.registry.operate("sleep-second", .set(7)) == .done)
        try await shown.until("what the app says is so") { (shown.stage.component("sleep") as? TimePickerModel)?.second == 5 }
    }
}
#endif

/// What came with the fifteenth round and no file of the catalogue holds.
@MainActor @Suite struct FifteenthRoundTests {
    private let stage = catalogueStage(), heard = Heard()

    // MARK: When a person is done

    /// The callback takes away what it is of, puts the dial back in it, or disables it.
    @Test(arguments: 0..<4) func doneAndGone(_ how: Int) {
        var field: Ipv4FieldModel?
        let next = ButtonModel(ButtonOptions(label: "Next", onPress: { [heard] in heard("next") }))
        let one = Ipv4FieldModel(Ipv4FieldOptions(label: "Gateway", value: "10.0.0.1", onDone: { [heard, stage] in
            heard($0)
            switch how {
            case 0: field?.remove()
            case 1: if let field { stage.focus(field, hold: true) }
            case 2: field?.setEnabled(false)
            default: stage.dialog(DialogOptions(title: "Really?", buttons: [DialogButton(label: "OK")]))
            }
        }))
        field = one
        stage.add(one)
        stage.add(next)
        stage.focus(one, stop: 3, hold: true)
        one.enter("7")
        stage.tap(next)
        // What the tap was for isn't done if the dial couldn't stay there
        #expect(heard.all == ["10.0.0.7"] + (how == 1 || how == 3 ? [] : ["next"]))
        stage.turn(1)
        #expect(heard.all.filter { $0.hasPrefix("10") }.count == 1)
    }

    /// Fields for any text begin nothing because somebody went on, and what has no such callback is a press as before.
    @Test func returnWhereNothingIsDone() {
        let secret = stage.add(SecretFieldModel(SecretFieldOptions(label: "Password", onDone: { [heard] _ in heard("signed in") }))), sky = stage.add(GradientFieldModel(GradientFieldOptions(label: "Sky")))
        #expect(!stage.enter())                 // Nothing is there to be done with
        stage.turn(to: secret)
        secret.enter("a")
        stage.focus(sky, hold: true)
        #expect(heard.all.isEmpty && !stage.enter() && stage.isHeld)
        stage.turn(to: secret)
        #expect(stage.enter() && heard.all == ["signed in"])
        stage.turn(to: secret, stop: secret.eye)
        #expect(!stage.enter() && heard.all.count == 1)          // On the eye it is a press
    }

    /// Covered isn't left, and what a person changed before that is told once they go on.
    @Test func whatIsCoveredIsntLeft() {
        let field = stage.add(DurationFieldModel(DurationFieldOptions(label: "Sleep", value: 60, onDone: { [heard] in heard($0) }))), next = stage.add(ButtonModel(ButtonOptions(label: "Next")))
        stage.focus(field, stop: 2, hold: true)
        stage.turn(5)
        let dialog = stage.dialog(DialogOptions(title: "Note", buttons: [DialogButton(label: "OK")]))
        stage.turn(1)
        #expect(heard.all.isEmpty)
        dialog.close()
        stage.turn(to: next)
        #expect(heard.all == ["65"])
    }

    /// A well whose app takes it away while its picker is open tells nobody.
    @Test func aWellThatIsGone() throws {
        let well = stage.add(ColorWellModel(ColorWellOptions(label: "Lamp", value: "#ff0000", onChange: { [heard] text, _ in heard(text) }, onDone: { [heard] text, _ in heard("done \(text)") })))
        well.open()
        stage.turn(30)
        well.setEnabled(false)
        #expect(!stage.isCovered && heard.all == ["#00ff00"])
        well.setEnabled(true)
        well.open()
        stage.turn(30)
        well.remove()
        #expect(!heard.all.contains { $0.hasPrefix("done") } && stage.all.isEmpty)
    }

    // MARK: A time with seconds

    /// The app says the seconds while a finger has them, and takes the wheel away that is held.
    @Test func secondsUnderAFinger() {
        let time = stage.add(TimePickerModel(TimePickerOptions(hour: 7, minute: 59, second: 59, onChange: { [heard] _, _ in heard("change") }, onTime: { [heard] in heard("\($0):\($1):\($2)") })))
        time.pulled(.second, by: 2)
        time.setSecond(5)
        #expect(time.second == 59)
        time.dropped(.second, meant: true)
        #expect(time.second == 1 && heard.all == ["7:59:1"])
        stage.letGo()
        stage.focus(time, hold: true)
        stage.press()
        stage.press()
        #expect(time.part == .second)
        time.setSecond(nil)
        #expect(!stage.isHeld && time.words == "07:59")
        stage.press()
        stage.turn(1)
        #expect(time.hour == 8 && heard.all == ["7:59:1", "change"])
        time.setSecond(3)
        time.pulled(.second, by: 1)
        time.setSecond(nil)
        time.dropped(.second, meant: true)
        time.setDisabledParts([DisabledPart(part: "hour")])
        #expect(heard.all.count == 2 && time.affordances.count == 2 && time.hasPart("minute") && !time.hasPart("second"))
    }

    // MARK: What is set is what would be made

    /// What the app said counts again where it goes by something else now. What a person made of it stays.
    @Test func whatTheAppSaidAndWhatAPersonDid() throws {
        let said = SliderModel(SliderOptions(label: "Level", value: 80)), turned = SliderModel(SliderOptions(label: "Level", value: 80))
        #expect(turned.operate("level", .set(70)) == .done)
        for one in [said, turned] {
            one.take(SliderOptions(label: "Level", value: 80, max: 50))
            #expect(one.value == 50)
            one.take(SliderOptions(label: "Level", value: 80))
        }
        #expect(said.value == 80 && turned.value == 50)

        let grid = stage.add(CellGridModel(CellGridOptions(label: "Pads", rows: ["a"], columns: ["1", "2"], cells: [GridCell(row: "a", column: "2", on: true), GridCell(row: "b", column: "1", on: true)])))
        #expect(stage.registry.operate("pads-a-1", .flip(on: true)) == .done)
        grid.take(CellGridOptions(label: "Pads", rows: ["a", "b"], columns: ["1", "2"], cells: grid.options.cells))
        #expect(grid.cells.map { $0.row + $0.column } == ["a1", "a2", "b1"])            // One of them has its place only now, and what a person did is still there

        let list = TransferListModel(TransferListOptions(label: "Songs", items: [], chosen: ["b"]))
        list.take(TransferListOptions(label: "Songs", items: [TransferItem(id: "a", label: "A"), TransferItem(id: "b", label: "B")], chosen: ["b"]))
        #expect(list.chosen == ["b"])

        let color = ColorFieldModel(ColorFieldOptions(label: "Accent", value: "#ff880080"))
        #expect(color.value == "#000000")
        color.take(ColorFieldOptions(label: "Accent", value: "#ff880080", alpha: true))
        #expect(color.value == "#ff880080")
        color.setValue("#00ff0040")
        color.take(ColorFieldOptions(label: "Accent", value: "#ff880080"))
        #expect(color.value == "#00ff00")
    }

    /// A switch that a strip gets later has an id of its own, as one that was there from the beginning.
    @Test func aPartThatComesLater() throws {
        let strip = try #require(try Factory.add("mixer_strip", ["id": "one", "label": "Drums", "on_level": true], to: stage) as? MixerStripModel)
        try Factory.change(strip, "on_solo", to: true)
        #expect(stage.registry.list().map(\.id).contains("one-solo") && !stage.registry.list().map(\.id).contains("drums-solo"))
    }

    // MARK: Names of parts

    /// By the options, by code, with another label, and for a choice beside a field.
    @Test func namesFollow() throws {
        let strip = stage.add(MixerStripModel(MixerStripOptions(label: "Drums", onLevel: { _ in }, onPan: { _ in }, onMute: { _ in }, partNames: [PartName(part: "pan", name: "Seite"), PartName(part: "mute", name: "Stumm", letter: "X")])))
        #expect(strip.affordances.isEmpty && strip.dial?.label == "Drums, Seite" && strip.switches[.mute]?.letter == "X" && strip.fader.label == "Drums, level")
        strip.setLabel("Bass")
        #expect(strip.dial?.label == "Bass, Seite" && strip.fader.label == "Bass, level")
        strip.setPartNames([PartName(part: "mute", name: "Still")])
        #expect(strip.dial?.label == "Bass, pan" && strip.switches[.mute]?.letter == "S")
        let field = stage.add(XyFieldModel(XyFieldOptions(label: "Filter", targets: [XyTarget(id: "cut", label: "Cutoff"), XyTarget(id: "peak")], partNames: [PartName(part: "cut", name: "Grenze"), PartName(part: "peak")])))
        #expect(field.shown[0].choices.map(\.label) == ["Grenze", "peak"] && field.shown.map(\.chosen) == [0, 1])
        let picker = stage.add(DatePickerModel(DatePickerOptions(label: "Day", value: "2026-12-30")))
        picker.setLabel("Tag")
        #expect(picker.shown.map(\.wheel.label) == ["Tag, day", "Tag, month", "Tag, year"])
    }
}
