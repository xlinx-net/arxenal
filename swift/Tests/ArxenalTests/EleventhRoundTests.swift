import Foundation
import ArxenalMath
import SwiftUI
import Testing
@testable import Arxenal

/// What came in the catalogue's eleventh round and isn't told by its cases.
@MainActor @Suite struct EleventhRoundTests {
    private let stage = catalogueStage(), heard = Heard()

    private func told(_ id: String) -> ArxValue? { stage.registry.document(.init(app: "a"))["affordances"]?.list?.first { $0["id"]?.text == id } }

    // MARK: Charts

    /// One that isn't a number is a hole as well, and bars have them, too.
    @Test func whatIsNoNumberIsAHole() {
        let line = LineChartModel(LineChartOptions(label: "Heat", points: [ChartPoint(label: "A", value: .nan), ChartPoint(label: "B", value: 3), ChartPoint(label: "C", value: nil)]))
        #expect(line.reads == "Heat: 1 point, 3, 2 not known" && line.words(of: 0) == "A: not known" && line.aside(brief: false) == "C: --" && line.aside(brief: true) == "--")
        let bars = BarChartModel(BarChartOptions(label: "Rain", points: [ChartPoint(value: 4), ChartPoint(value: nil), ChartPoint(value: 2), ChartPoint(value: nil)]))
        #expect(bars.reads == "Rain: 2 points, from 2 to 4, last not known, 2 not known" && bars.lines[0].scale.low == 0)
        let spark = SparklineModel(SparklineOptions(label: "Wind", values: [1, nil]))
        #expect(spark.reads == "Wind: 1 point, 1, 1 not known")
        spark.push(nil)
        #expect(spark.reads == "Wind: not known")
        spark.set([])
        #expect(spark.reads == "Wind: Nothing yet")
        spark.set([1, 2, 3].map(Double.init))           // Those that are all known are given as before
        #expect(spark.options.values == [1, 2, 3])
    }

    /// Several share a scale unless the app says otherwise, and the largest step of them counts there.
    @Test func theScalesOfSeveralLines() {
        let heat = ChartSeries(label: "Heat", values: [21, 21.1], leastStep: 0.1), damp = ChartSeries(label: "Damp", values: [40, 60])
        func lines(_ series: [ChartSeries], apart: Bool = false, min: Double = 0, max: Double = 0, leastStep: Double? = nil) -> LineChartModel {
            LineChartModel(LineChartOptions(series: series, min: min, max: max, leastStep: leastStep, ownScales: apart))
        }
        let shared = lines([heat, damp]).lines, apart = lines([heat, damp], apart: true), given = lines([heat, damp], apart: true, min: 0, max: 100)
        #expect(shared[0].scale == shared[1].scale && shared[0].scale.low <= 21 && shared[0].scale.high >= 60)
        #expect(apart.isApart && apart.lines[0].scale.low <= 20.55 && apart.lines[0].scale.high >= 21.55 && apart.lines[0].scale.high < 30 && apart.lines[1].scale.low == 40)
        #expect(given.lines.allSatisfy { $0.scale == Series.Scale(low: 0, high: 100, step: 50) })
        #expect(!lines([heat], apart: true).isApart)            // Alone it has nothing to be apart from
        // Without a step of its own that of the chart counts, and without any nothing is guessed
        let plain = ChartSeries(values: [21, 21.1])
        #expect(lines([plain], leastStep: 1).lines[0].scale.low <= 16.05 && lines([plain], leastStep: 1).lines[0].scale.high >= 26.05)
        #expect(lines([plain]).lines[0].scale.high - lines([plain]).lines[0].scale.low < 0.5)
        #expect(LineChartModel(LineChartOptions(points: [ChartPoint(value: 21), ChartPoint(value: 21.1)], leastStep: 0.1)).lines[0].scale.low <= 20.55)
    }

    @Test func otherLinesStayOnTheirPoint() {
        let one = stage.add(LineChartModel(LineChartOptions(label: "Heat", points: ["Mon", "Tue", "Wed"].map { ChartPoint(label: $0) }, series: [ChartSeries(label: "In", values: [1, 2, 3])], point: 1)))
        one.setSeries([ChartSeries(label: "In", values: [2, 3, 4, 5])], points: ["Tue", "Wed"].map { ChartPoint(label: $0) })
        #expect(one.points.map(\.id) == ["tue", "wed", "item-3", "item-4"] && one.point == 0 && one.words(of: 0) == "Tue: In 2" && one.aside(brief: false) == "Tue")
        #expect(!one.isFilled && one.hasSeries)
        one.setSeries([], points: [ChartPoint(label: "Tue", value: 9)])
        #expect(!one.hasSeries && one.reads == "Heat: 1 point, 9" && one.aside(brief: false) == "Tue: 9")
    }

    // MARK: A reading

    @Test func aReadingIsOnlyThere() throws {
        let card = stage.add(CardModel(CardOptions(title: "Cellar"))), one = card.add(ReadingModel(ReadingOptions(label: "Water", value: 3.26, step: 0.5, unit: "cm", past: [1, nil, 4])))
        #expect(json(told("water")?["state"]) == #"{"unit":"cm","value":3.5}"# && one.reads == "Water: 3.5 cm, lately from 1.0 to 4.0 cm" && one.stops == 0)
        let before = stage.registry.seq
        one.setPast([5, 6])
        one.follow(ReadingOptions(label: "Water", value: 3.26, step: 0.5, unit: "cm", past: [5, 6, 7], leastStep: 0.5, tone: .danger))
        #expect(stage.registry.seq == before && one.options.past.count == 3 && one.options.tone == .danger)          // Nobody else hears of that
        one.follow(ReadingOptions(label: "Water", value: 4, step: 0.5, unit: "cm", past: [5, 6, 7]))
        #expect(stage.registry.seq != before && one.value == 4)
        // In something that is disabled it is as true as before
        card.setEnabled(false, why: "Locked")
        #expect(json(told("water")?["state"]) == #"{"unit":"cm","value":4}"# && stage.registry.more["water"] == nil && stage.registry.operate("water", .set(1)) == .unsupported)
        card.setHidden(true)
        #expect(told("water") == nil)
        #expect(ReadingModel(ReadingOptions(value: .nan)).isKnown == false && ReadingModel(ReadingOptions(value: 3, text: "Open", unit: "x")).text == "Open x")
        #expect(json(try ArxValue(json: Data(stage.registry.json(.init(app: "a")).utf8))["v"]) == "1")
    }

    // MARK: Words that go by

    /// The clock is the test's, so nothing is waited for.
    @Test func wordsGoByTheClock() {
        var now = 1000
        let stage = Stage(metrics: Metrics(size: CGSize(width: 466, height: 466), scale: 1)), one = stage.add(MarqueeModel(MarqueeOptions(text: "Long", speed: 80, clock: { now })))
        #expect(!one.isMoving && one.gone == 0 && stage.registry.list().isEmpty && one.stops == 0)          // Nobody has measured it
        (one.length, one.room) = (340, 340)
        #expect(!one.isMoving)                                  // It fits
        one.room = 100
        #expect(one.isMoving && one.gone == 0 && one.gap == 60)
        func at(_ time: Int) -> Int { now = 1000 + time; return one.gone }
        #expect(at(1999) == 0 && at(3000) == 80 && at(6999) == 399 && at(7000) == 0 && at(9500) == 40)       // However seldom it is asked
        one.setText("Longer")
        #expect(one.gone == 0 && at(10500) == 0 && at(12500) == 80 && one.reads == "Longer")                 // From its beginning
        one.setMoves(false)
        #expect(!one.isMoving && one.gone == 0)
        one.setMoves(true)
        #expect(at(20000) == 0 && at(23000) == 80)              // And it begins anew
        now = 0                                                 // A clock that went back
        #expect(one.gone == 0 && at(2000) == 80)
        // The system, or the skin, asks for less motion while it goes by
        stage.metrics.animate = false
        #expect(!one.isMoving && one.gone == 0)
        stage.metrics.animate = true
        #expect(one.isMoving)
        stage.skin = .ink
        #expect(!one.isMoving && one.gone == 0)
        #expect(stage.add(MarqueeModel()).reads.isEmpty)
    }

    // MARK: What nobody knows

    @Test func whatOnlySaysOneStepMoreDoesNothing() throws {
        let slider = stage.add(SliderModel(SliderOptions(label: "Heat", value: nil, min: 5, onChange: { [heard] in heard("\($0)") }, defaultValue: 20))), number = stage.add(NumberModel(NumberOptions(label: "Cups", value: nil)))
        let toggle = stage.add(ToggleModel(ToggleOptions(label: "Pump", on: nil, onChange: { [heard] in heard("\($0)") }, resetTo: false)))
        let stepper = stage.add(StepperModel(StepperOptions(label: "Way", value: nil, units: [ArxUnit(label: "km"), ArxUnit(label: "mi", factor: 1.6)], onChange: { [heard] in heard("\(String(describing: $0)) \($1)") })))
        for one in [slider, number, toggle, stepper] as [Component] { #expect(one.reads == "\(one.label): not known") }
        slider.nudge(3)
        number.nudge(-1)
        toggle.flip()
        #expect(!stepper.nudge(1) && !slider.isKnown && !number.isKnown && !toggle.isKnown && heard.all.isEmpty)
        #expect(slider.written == "--" && slider.filled == 0...0 && stepper.words == "--" && stepper.spoken == "not known")
        stepper.nextUnit()
        #expect(heard.all == ["nil mi"] && !stepper.isKnown)
        #expect(json(told("pump")?["state"]) == #"{"default":false}"#)
        #expect(stage.registry.operate("pump", .set(0)) == .done && toggle.isKnown && heard.all.last == "false")
        toggle.setUnknown()
        toggle.reset()
        slider.reset()
        #expect(heard.all.suffix(2) == ["false", "20.0"])
        slider.setUnknown()
        slider.drag(from: 0.5, to: 0)
        #expect(slider.value == 5 && slider.isKnown && heard.all.last == "5.0")            // Also if that is the lowest one
        stepper.setValue(0)
        #expect(stepper.isKnown && stepper.words == "0" && stepper.reads.isEmpty)
        // Its ends are others while nobody knows the value
        number.setUnknown()
        number.setRange(min: 3, max: 9, step: 1)
        #expect(!number.isKnown && number.value == 3)
    }

    /// Where something is known that isn't a number later changes nothing, and `nil` does.
    @Test func noNumberIsntNothing() {
        let one = stage.add(SliderModel(SliderOptions(label: "Heat", value: 7)))
        one.follow(SliderOptions(label: "Heat", value: .nan))
        #expect(one.isKnown && one.value == 7)
        one.follow(SliderOptions(label: "Heat", value: nil))
        #expect(!one.isKnown)
        let strip = stage.add(MixerStripModel(MixerStripOptions(label: "Drums", level: .nan)))
        #expect(!strip.isKnown)
        strip.setLevel(-3)
        strip.follow(MixerStripOptions(label: "Drums", level: .nan, tone: .danger))
        #expect(strip.isKnown && strip.level == -3)
    }

    // MARK: A control in the hand

    private func fader(_ value: Double?, _ pickup: Double?, _ how: TakesHold = .pickup, must: Bool = false) -> FaderModel {
        stage.add(FaderModel(FaderOptions(label: "Volume", value: value, pickup: pickup, takesHold: how, onChange: { [heard] in heard("\($0)") }, onControl: { [heard] in heard("at \($0)") }, mustReach: must)))
    }

    /// What it has it keeps when it is said that it has to be reached. What it loses it has to reach.
    @Test func whatHasToBeReached() {
        let one = fader(40, 10, .jump)
        one.controlAt(12)
        #expect(one.value == 12)
        one.setMustReach(true)
        one.controlAt(20)
        #expect(one.value == 20 && json(told("volume")?["state"]?["takes_hold"]) == #""pickup""#)
        one.setValue(60)
        one.controlAt(30)
        #expect(one.value == 60 && one.affordances[0].control == 30 && one.reads == "Volume: 60, its control is at 30, move it up")
        one.controlAt(61)
        #expect(one.value == 61)
        let strip = stage.add(MixerStripModel(MixerStripOptions(label: "Drums", level: 0, takesHold: .jump, mustReach: true)))
        #expect(json(told("drums-level")?["state"]?["takes_hold"]) == #""pickup""# && strip.fader.mustReach)
        strip.setMustReach(false)
        #expect(told("drums-level")?["state"]?["takes_hold"] == nil)
    }

    /// Something comes over it while a hand moves it, by a share of the way, and by a finger. Then the value comes from somebody else.
    @Test func whatIsCoveredFollowsNobody() {
        let one = fader(25, 50, .scaled), sheet = SheetOptions(title: "More")
        one.controlAt(75)
        #expect(one.value == 63)                // 25 and half of what is left
        let open = stage.sheet(sheet)
        one.controlAt(80)
        #expect(one.value == 63)
        one.setValue(80)                        // The app puts the value where the control lies
        open.remove()
        one.controlAt(81)
        #expect(one.value == 81)
        let another = fader(40, 80)
        another.drag(from: 0.8, to: 0.7)
        #expect(another.affordances[0].control == 70)
        let again = stage.sheet(sheet)
        another.drag(from: 0.8, to: 0.4)        // The finger was lost, and it says nothing more
        #expect(another.value == 40 && another.affordances[0].control == 70)
        again.remove()
        another.dropped()
        #expect(heard.all.allSatisfy { !$0.hasPrefix("at") })
    }

    /// What it took is settled when it comes down, also if the app says that nothing has to be reached any more.
    @Test func aFingerKeepsTheCap() {
        let one = fader(40, 80)
        one.drag(from: 0.8, to: 0.7)
        one.setTakesHold(.jump)
        one.drag(from: 0.8, to: 0.65)
        #expect(one.value == 65)                // As the control, which takes hold at once now
        one.dropped()
        let other = fader(40, 80)
        other.drag(from: 0.8, to: 0.7)
        other.setUnknown()
        other.drag(from: 0.8, to: 0.6)
        other.drag(from: 0.8, to: 0.5)
        #expect(other.value == 50)              // There is no value to reach, so it has the value from here on
        other.dropped()
        #expect(!heard.all.contains { $0.hasPrefix("at") })
    }

    /// The reason of the nearest that has one, however deep it is.
    @Test func whyWhatIsInsideIsDisabled() {
        let outer = stage.add(CardModel(CardOptions(title: "House"))), inner = outer.add(CardModel(CardOptions(title: "Cellar"))), one = inner.add(ButtonModel(ButtonOptions(label: "Light")))
        outer.setEnabled(false, why: "No power")
        #expect(stage.registry.list().first { $0.id == "light" }?.whyDisabled == "No power" && !one.canBeUsed)
        inner.setEnabled(false, why: "Flooded")
        #expect(stage.registry.more["light"]?["why"] == "Flooded")
        outer.setEnabled(true)
        #expect(!one.canBeUsed)
        inner.setEnabled(true)
        #expect(one.canBeUsed && stage.registry.more["light"] == nil)
    }

    // MARK: The end of a roll

    /// By a finger on its end, by the dial, and with another one.
    @Test func aNoteGetsLongerWhereItIs() {
        let some = [RollNote(id: "a", note: 60, at: 3.75, length: 0.25), RollNote(id: "b", note: 62, at: 1, length: 1)]
        func roll() -> PianoRollModel {
            let one = stage.add(PianoRollModel(PianoRollOptions(label: "Lead", notes: some, length: 4, snap: 0.25, tools: true)))
            one.setSnap(1)
            return one
        }
        func note(_ one: PianoRollModel, _ id: String) -> RollNote? { one.notes.first { $0.id == id } }
        let hand = roll()
        #expect(hand.grab(.end, "a"))
        hand.drag(quarters: 1, notes: 0)
        hand.dropped(meant: true)
        #expect(note(hand, "a") == some[0])
        let dial = roll()
        stage.turn(to: dial, stop: 1)
        stage.press()
        stage.press()
        stage.press()
        stage.turn(2)
        stage.letGo()
        #expect(note(dial, "a") == some[0] && note(dial, "b") == some[1])
        let both = roll()
        #expect(stage.registry.operate("\(both.id)-change", .invoke(option: "a b: length +1")) == .done)
        #expect(note(both, "a") == some[0] && note(both, "b")?.length == 2 && note(both, "b")?.at == 1)
    }

    // MARK: Views

    #if os(macOS)
    @Observable final class House {
        var pump: Bool?
        var light = true
        var heat: Double?
        var way = 5.0
        var unit = "km"
    }

    /// Bound to what may be missing or to what is always there, given as it is, or left out.
    @Test func viewsOfWhatMayBeUnknown() async throws {
        let house = House()
        // A view of its own, as what the binding has is read in its body
        struct Page: View {
            @Bindable var house: House
            var body: some View {
                ArxPage(title: "House") {
                    ArxToggle(label: "Pump", on: $house.pump)
                    ArxToggle(label: "Light", on: $house.light)
                    ArxToggle(label: "Fixed", on: nil)
                    ArxToggle(label: "Own")
                    ArxSlider(label: "Heat", value: $house.heat)
                    ArxNumber(label: "Cups", value: nil)
                    ArxStepper(label: "Way", value: $house.way, units: [ArxUnit(label: "km"), ArxUnit(label: "mi", factor: 1.6)], unit: $house.unit)
                    ArxReading(label: "Room", value: 21, past: [20, nil, 21])
                    ArxMarquee(text: "Hello")
                }
            }
        }
        let shown = Shown(size: CGSize(width: 500, height: 1200)) { Page(house: house) }
        try await shown.until("they are there") { shown.stage.component("room") != nil }
        let all = shown.stage.registry
        #expect(all.list().map(\.isKnown) == [false, true, false, true, false, false, true, true, true])
        #expect(all.operate("pump", .flip(on: false)) == .done && house.pump == false && all.operate("light", .flip(on: false)) == .done && !house.light)
        #expect(all.operate("heat", .set(3)) == .done && house.heat == 3 && all.operate("way-unit", .choose("mi")) == .done && house.unit == "mi" && house.way == 5)
        (house.pump, house.heat) = (nil, nil)
        try await shown.until("nobody knows them any more") { all.list().filter { !$0.isKnown }.map(\.id) == ["pump", "fixed", "heat", "cups"] }
        // A person sets what the app says that nobody knows, and the app stays with that
        #expect(all.operate("fixed", .flip(on: true)) == .done)
        try await shown.until("it is unknown again") { all.list().first { $0.id == "fixed" }?.isKnown == false }
        // The app binds to a value that is always there, and hears of a unit without one
        (shown.stage.component("way") as? StepperModel)?.setUnknown()
        #expect(all.operate("way-unit", .choose("km")) == .done && house.unit == "km" && house.way == 5)
    }

    /// A screen reader isn't told that it is off, and has all of the words once, however they move.
    @Test func whatAScreenReaderGets() async throws {
        let words = "The harbour office says that there will be a storm in the evening, so take the boats in"
        let shown = Shown(size: CGSize(width: 300, height: 700)) {
            ArxPage {
                ArxToggle(label: "Pump", on: nil)
                ArxSlider(label: "Heat", value: nil)
                ArxMarquee(text: words, clock: { 5000 })
                ArxReading(label: "Room", value: 21, unit: "\u{B0}", past: [19, 21])
                ArxLineChart(label: "Load", series: [ChartSeries(label: "One", values: [1, 2]), ChartSeries(label: "Two", values: [3, nil])])
            }
        }
        try await shown.until("they are there") { (shown.stage.component("marquee") as? MarqueeModel)?.isMoving == true }
        NinthRoundSeenTests.reads(true)
        defer { NinthRoundSeenTests.reads(false) }
        try await shown.settle()
        var all: [String] = []
        NinthRoundSeenTests.read(shown.window.contentView, &all)
        #expect(all.filter { $0.contains("harbour") } == [words])
        #expect(all.contains("Room: 21\u{B0}, lately from 19 to 21\u{B0}") && all.contains("Load: One: 2 points, from 1 to 2, last 2. Two: 1 point, 3, 1 not known"))
        #expect(all.contains("point 2: One 2, Two not known") && all.filter { $0 == "not known" }.count == 2, "\(all)")
    }

    // MARK: Pixels

    private var theme: Theme { Theme(skin: .graphite, metrics: Metrics(size: CGSize(width: 466, height: 466), animate: false, scale: 1)) }
    private var ground: Ground { theme.on(theme.colors.background.color) }

    /// A line of values in a picture, 300 by 100.
    private func spark(_ values: [Double?], leastStep: Double? = nil, bars: Bool = false) throws -> DrawnTests.Picture {
        try DrawnTests.Picture(SparklineFace(model: SparklineModel(SparklineOptions(values: values, leastStep: leastStep, bars: bars, height: 100))), CGSize(width: 300, height: 100), theme)
    }
    /// How many of its columns between two have something in them, and the rows that have.
    private func drawn(_ picture: DrawnTests.Picture, _ columns: Range<Int>) -> (columns: Int, rows: ClosedRange<Int>?) {
        let color = ground.mark(.primary)
        var count = 0, rows: [Int] = []
        for x in columns {
            let some = (0..<picture.image.height).filter { picture.far(x, $0, from: color) < 40 }
            if !some.isEmpty { count += 1 }
            rows += some
        }
        return (count, rows.min().flatMap { low in rows.max().map { low...$0 } })
    }

    @Test func nothingIsDrawnInAHole() throws {
        // Seven values over 284 points from 8 on: one each 47
        let holed = try spark([2, 5, nil, 4, nil, nil, 9])
        #expect(drawn(holed, 8..<56).columns == 48 && drawn(holed, 60..<144).columns == 0 && drawn(holed, 156..<280).columns == 0)
        #expect((4...8).contains(drawn(holed, 144..<156).columns))                  // Alone it is a dot
        #expect(drawn(holed, 280..<300).columns > 0)
        #expect(drawn(try spark([7]), 0..<300).columns > 0)                         // So is the only one that there is
        for none in [[nil, nil], [], [Double.nan]] as [[Double?]] { #expect(try drawn(spark(none), 0..<300).columns + drawn(spark(none, bars: true), 0..<300).columns == 0) }
        let bars = try spark([2, nil, 4], bars: true)
        #expect(drawn(bars, 100..<200).columns == 0 && drawn(bars, 200..<300).columns > 60)
    }

    @Test func whatHardlyChangesLooksSo() throws {
        func high(_ picture: DrawnTests.Picture) -> Int { drawn(picture, 0..<270).rows?.count ?? 0 }
        let room: [Double?] = [21, 21.1, 21, 21.1]
        let (wild, calm, large) = try (high(spark(room)), high(spark(room, leastStep: 0.1)), high(spark([15, 25, 15, 25], leastStep: 0.1)))
        #expect(wild > 75 && calm < 20 && large > 75)
        // In the middle, and not at an end
        #expect((40...60).contains(drawn(try spark([21, 21, 21], leastStep: 0.1), 0..<100).rows?.lowerBound ?? 0))
        let (low, full) = try (high(spark([1, 1], leastStep: 1, bars: true)), high(spark([1, 1], bars: true)))
        #expect(low < 15 && full > 95)
    }

    /// Four lines in one colour, and none of them looks as another.
    @Test func linesDifferWithoutTheirColours() throws {
        struct Strokes: View {
            let theme: Theme
            let color: ArxRGB
            var body: some View {
                Canvas { context, _ in
                    for line in 0..<4 {
                        let y = 20 + 25 * Double(line)
                        context.stroke([CGPoint(x: 0, y: y), CGPoint(x: 70, y: y), CGPoint(x: 210, y: y)], .of(line), 4, color, theme)
                        context.dot(LineStroke.of(line).dot, CGPoint(x: 250, y: y), 8, color, behind: theme.colors.background.color)
                    }
                }
            }
        }
        let color = ground.mark(.primary), picture = try DrawnTests.Picture(Strokes(theme: theme, color: color), CGSize(width: 300, height: 120), theme)
        func lit(_ x: Int, _ y: Int) -> Bool { picture.far(x, y, from: color) < 120 }
        let ink = (0..<4).map { line in (0..<210).filter { lit($0, 20 + 25 * line) }.count }
        #expect(ink[0] == 210 && (110...150).contains(ink[1]) && (25...60).contains(ink[2]) && (100...140).contains(ink[3]) && ink[1] != ink[3])
        // They go on with their dashes where a point is: the second has 16 and 10, so 68 to 78 is nothing
        #expect(lit(66, 45) && !lit(72, 45) && !lit(76, 45) && lit(82, 45))
        // A corner is only a square's, and only the ring is empty
        let corner = (0..<4).map { lit(243, 13 + 25 * $0) }, middle = (0..<4).map { lit(250, 20 + 25 * $0) }, tip = (0..<4).map { lit(243, 26 + 25 * $0) }
        #expect(corner == [false, true, false, false] && middle == [true, true, true, false] && tip == [false, true, true, false])
    }

    /// A chart as it is on a screen: with a hole, and with a scale for each line, where no numbers stand.
    @Test func whatAChartShows() async throws {
        func picture(_ options: LineChartOptions) async throws -> NSBitmapImageRep {
            let shown = Shown(size: CGSize(width: 400, height: 320)) { ArxLineChart(options) }
            try await shown.until("it is there") { shown.stage.all.first?.frame != nil }
            try await shown.settle()
            return try #require(NSBitmapImageRep(data: shown.picture()))
        }
        let points = [1, 5, nil, 5, 1].map { ChartPoint(value: $0) }
        let whole = try await picture(LineChartOptions(points: points.map { ChartPoint(value: $0.value ?? 5) }, point: 0, filled: true)), holed = try await picture(LineChartOptions(points: points, point: 0, filled: true))
        /// How many pixels of a part of its width are blue: the line and what is below it.
        func blue(_ image: NSBitmapImageRep, _ part: ClosedRange<Double>) -> Int {
            var count = 0
            for x in Int(part.lowerBound * Double(image.pixelsWide))...Int(part.upperBound * Double(image.pixelsWide)) {
                for y in 0..<image.pixelsHigh { if let color = image.colorAt(x: x, y: y)?.usingColorSpace(.sRGB), color.blueComponent > color.redComponent + 0.12 { count += 1 } }
            }
            return count
        }
        #expect(blue(whole, 0.36...0.70) > 1000 && blue(holed, 0.36...0.70) == 0 && blue(holed, 0.15...0.28) > 200)
        let series = [ChartSeries(label: "A", values: [nil, nil]), ChartSeries(label: "B", values: [nil, nil])]        // So nothing but numbers can be there
        func numbers(_ image: NSBitmapImageRep) -> Int {
            var count = 0
            for x in 0..<Int(0.07 * Double(image.pixelsWide)) { for y in Int(0.12 * Double(image.pixelsHigh))..<Int(0.45 * Double(image.pixelsHigh)) { if (image.colorAt(x: x, y: y)?.usingColorSpace(.sRGB)?.redComponent ?? 0) > 0.4 { count += 1 } } }
            return count
        }
        let shared = try await picture(LineChartOptions(series: series)), apart = try await picture(LineChartOptions(series: series, ownScales: true))
        #expect(numbers(shared) > 20 && numbers(apart) == 0, "\(numbers(shared)) and \(numbers(apart))")
    }

    /// Without a value nothing is lit and no thumb is there, and 0 is something else.
    @Test func whatIsUnknownLooksSo() async throws {
        func picture(@ViewBuilder _ content: () -> some View) async throws -> Data {
            let shown = Shown(size: CGSize(width: 300, height: 120)) { content() }
            try await shown.until("it is there") { shown.stage.all.first?.frame != nil }
            return try shown.picture()
        }
        for (unknown, none) in [
            (try await picture { ArxSlider(SliderOptions(label: "Heat", value: nil)) }, try await picture { ArxSlider(SliderOptions(label: "Heat", value: 0)) }),
            (try await picture { ArxSlider(SliderOptions(id: "heat", value: nil)) }, try await picture { ArxSlider(SliderOptions(id: "heat", value: 0)) }),
            (try await picture { ArxToggle(ToggleOptions(label: "Pump", on: nil)) }, try await picture { ArxToggle(ToggleOptions(label: "Pump", on: false)) }),
            (try await picture { ArxNumber(NumberOptions(label: "Cups", value: nil)) }, try await picture { ArxNumber(NumberOptions(label: "Cups", value: 0)) }),
            (try await picture { ArxStepper(StepperOptions(label: "Way", value: nil)) }, try await picture { ArxStepper(StepperOptions(label: "Way", value: 0)) })
        ] { #expect(unknown != none) }
    }

    /// The newest that have room are drawn, and none are left out between them.
    @Test func theNewestOfAPast() throws {
        let past: [Double?] = Array(repeating: 1, count: 300) + Array(repeating: 9, count: 30)
        func picture(_ past: [Double?]) throws -> [UInt8] { try DrawnTests.Picture(ReadingFace(model: ReadingModel(ReadingOptions(label: "Room", value: 9, past: past))), CGSize(width: 400, height: 60), theme).bytes }
        let all = try picture(past)
        let (same, fewer, none) = try (picture(past.suffix(36)), picture(past.suffix(35)), picture([]))
        #expect(all == same && all != fewer && all != none)
    }

    /// Where the words are on the screen, by a clock that the test holds.
    @Test func wordsThatGoByAreDrawnWhole() async throws {
        let clock = Ticks()
        func shown(_ text: String, moves: Bool = true) -> Shown { Shown(size: CGSize(width: 200, height: 60)) { ArxMarquee(text: text, moves: moves, clock: { clock.now }) } }
        let one = shown(Self.long), still = shown(Self.long, moves: false), fits = shown("Short")
        try await one.until("it is measured") { (one.stage.component("marquee") as? MarqueeModel)?.isMoving == true }
        let model = try #require(one.stage.component("marquee") as? MarqueeModel)
        try await still.settle()
        try await fits.settle()
        let rests = try one.picture()
        #expect(try rests != still.picture())                   // Whole while they rest, and not cut with dots
        #expect((fits.stage.component("marquee") as? MarqueeModel)?.isMoving == false && (still.stage.component("marquee") as? MarqueeModel)?.isMoving == false)
        clock.now = 3000
        #expect(model.gone > 0, "\(model.length) \(model.room)")
        try await one.until("they went by") { (try? one.picture()).map { $0 != rests } ?? false }
        // Whoever stops them has the beginning, cut, and nothing moves any more
        model.setMoves(false)
        try await one.settle()
        #expect(try one.picture() == still.picture() && model.gone == 0)
    }

    private static let long = "These words are much too long for so little room, and nobody could read all of them there"
    @MainActor final class Ticks { var now = 0 }
    #endif
}
