import SwiftUI
import Testing
@testable import Arxenal

/// What came with the thirteenth round and no file of the catalogue holds: a hand that is ahead of the app on every component that is dragged, parts that can't be changed under a finger, a screen without a
/// dial, a stage that is a part of a page, and a finger whose view goes.
@MainActor @Suite struct ThirteenthRoundTests {
    private let stage = catalogueStage()
    private func offered(_ id: String) -> Affordance? { stage.registry.list().first { $0.id == id } }

    // MARK: A hand that is ahead of the app

    /// While a finger drags, what the app says waits, and only the last of it counts, once the finger is up. The same if the finger is taken away, and what comes after that counts at once.
    private func waits<Value: Equatable>(_ one: Component, _ name: String, drag: () -> Void, up: () -> Void, say: (Int) -> Void, now: () -> Value) {
        say(0)
        let first = now()
        say(1)
        let second = now()
        #expect(first != second, "\(name): the app sets it")
        for isTaken in [false, true] {
            say(1)
            drag()
            let dragged = now()
            say(1)
            say(0)
            #expect(now() == dragged, "\(name): the finger has it")
            if isTaken {
                stage.dialog(DialogOptions(title: "Low battery", buttons: [DialogButton(label: "Fine")]))
                #expect(now() == first, "\(name): something took it")
                stage.back()
                up()
            } else {
                up()
            }
            #expect(now() == first, "\(name): the app's last word \(isTaken)")
            say(1)
            #expect(now() == second, "\(name): nobody has it \(isTaken)")
        }
        one.remove()
    }

    @Test func whatTheAppSaysWaitsForTheFinger() {
        let slider = stage.add(SliderModel(SliderOptions(label: "Slider")))
        waits(slider, "slider", drag: { slider.drag(from: 0.5, to: 0.8) }, up: { slider.dropped() }, say: { slider.setValue([10, 20][$0]) }, now: { slider.value })
        let fader = stage.add(FaderModel(FaderOptions(label: "Fader")))
        waits(fader, "fader", drag: { fader.drag(from: 0.2, to: 0.8) }, up: { fader.dropped() }, say: { fader.setValue([10, 20][$0]) }, now: { fader.value })
        let range = stage.add(RangeSliderModel(RangeSliderOptions(label: "Range")))
        waits(range, "range_slider", drag: { range.drag(from: 0.95, to: 0.85) }, up: { range.dragEnded() }, say: { range.set(low: 5, high: [70, 90][$0]) }, now: { range.high })
        let pad = stage.add(PadModel(PadOptions(label: "Pad")))
        waits(pad, "pad", drag: { if pad.drags() { pad.reached(0.9, 0.9) } }, up: { pad.dragEnded() }, say: { pad.set(x: [1, 2][$0], y: [3, 4][$0]) }, now: { [pad.x, pad.y] })
        let field = stage.add(XyFieldModel(XyFieldOptions(label: "Field", targets: [XyTarget(id: "a"), XyTarget(id: "b")], x: "a", y: "b")))
        waits(field, "xy_field", drag: { if field.drags() { field.reached(0.9, 0.9) } }, up: { field.dropped() }, say: { field.set("a", [1, 2][$0]); field.set("b", [3, 4][$0]) },
              now: { ["a", "b"].map { field.value(of: $0) } })
        let envelope = stage.add(EnvelopeModel(EnvelopeOptions(label: "Envelope", stages: [EnvelopeStage(id: "attack", time: 100), EnvelopeStage(id: "sustain", level: 0.5)])))
        waits(envelope, "envelope", drag: { envelope.drag(0, to: CGPoint(x: 0.4, y: 0.5)) }, up: { envelope.dragEnded() }, say: { envelope.set("attack", time: [10, 20][$0]) }, now: { envelope.stages[0].time })
        let wave = stage.add(WaveformModel(WaveformOptions(label: "Wave", start: 10, end: 90)))
        waits(wave, "waveform", drag: { wave.drag(0, to: 0.5) }, up: { wave.dragEnded() }, say: { wave.setMark("start", [5, 15][$0]) }, now: { wave.mark("start") })
        let alpha = stage.add(AlphaSliderModel(AlphaSliderOptions(label: "Alpha")))
        waits(alpha, "alpha_slider", drag: { if alpha.drags() { alpha.fingerHas(); alpha.byHand { alpha.put(0, 77) } } }, up: { alpha.dragEnded() }, say: { alpha.setValue([10, 20][$0]) }, now: { alpha.value })
        let time = stage.add(TimePickerModel(TimePickerOptions(label: "Time")))
        waits(time, "time_picker", drag: { time.pulled(.minute, by: 3) }, up: { time.dropped(.minute, meant: false) }, say: { time.set(hour: 7, minute: [10, 20][$0]) }, now: { time.minute })
        let wheel = stage.add(WheelModel(WheelOptions(label: "Wheel", items: ["a", "b", "c"])))
        waits(wheel, "wheel", drag: { wheel.pull.pulled(wheel, by: 1, ends: 0...2) }, up: { wheel.pull.dropped(wheel, meant: false) { _ in } }, say: { wheel.choose([1, 2][$0]) }, now: { wheel.chosen })
        let order = stage.add(ReorderListModel(ReorderListOptions(label: "Order", items: ["a", "b", "c"])))
        waits(order, "reorder_list", drag: { order.drag(0, over: 2) }, up: { order.drop() }, say: { order.setItems([["a", "b", "c"], ["b", "a", "c"]][$0]) }, now: { order.order })
        let grid = stage.add(CellGridModel(CellGridOptions(label: "Grid", rows: ["R"], columns: ["C"], onAmount: { _, _, _ in })))
        waits(grid, "cell_grid", drag: { grid.fingerCame(1, on: 0); grid.nudge(row: "r", column: "c", by: 5) }, up: { grid.fingerWent(1, meant: false) }, say: { grid.setCells([GridCell(row: "r", column: "c", on: true, amount: [0.1, 0.2][$0])]) }, now: { grid.states[0].amount })
        let surface = stage.add(XyzSurfaceModel(XyzSurfaceOptions(label: "Surface", mode: .faders, faders: [SurfaceFader(id: "a")])))
        waits(surface, "xyz_surface", drag: { surface.fingerDown(SurfaceFinger(id: 1, x: 0.5, y: 0.8)) }, up: { surface.fingerUp(1) }, say: { surface.setFader("a", [0.1, 0.2][$0]) }, now: { surface.fader("a") })
        let playing = stage.add(NowPlayingModel(NowPlayingOptions(title: "Song", seconds: 100, onSeek: { _ in })))
        waits(playing, "now_playing", drag: { if playing.drags() { playing.fingerHas(); playing.byHand { playing.put(80) } } }, up: { playing.dragEnded() }, say: { playing.setAt([10, 20][$0]) }, now: { playing.at })
        let roll = stage.add(PianoRollModel(PianoRollOptions(label: "Roll", notes: [RollNote(id: "a", note: 60, at: 0)], length: 8, onEdit: { _ in })))
        waits(roll, "piano_roll", drag: { if roll.grab(.body, "a") { roll.drag(quarters: 4, notes: 0) } }, up: { roll.dropped(meant: true) }, say: { roll.setNotes([RollNote(id: "a", note: 60, at: [0, 1][$0])]) }, now: { roll.notes[0].at })
    }

    /// What it hears after a change may be the answer to the one before: that is older than what the finger did since.
    @Test func anAnswerThatComesLate() {
        var told: [Double] = []
        let slider = stage.add(SliderModel(SliderOptions(label: "Level", value: 0, onChange: { told.append($0) })))
        slider.drag(from: 0, to: 0.3)
        slider.setValue(30)
        slider.drag(from: 0, to: 0.6)
        slider.dropped()
        #expect(told == [30, 60] && slider.value == 60)
        // The app holds it at 50: said after the last change, so it counts
        slider.drag(from: 0.6, to: 0.9)
        slider.setValue(50)
        slider.dropped()
        #expect(told == [30, 60, 90] && slider.value == 50)
    }

    /// Only the part that the finger has.
    @Test func theOtherPartGoesByTheApp() {
        let range = stage.add(RangeSliderModel(RangeSliderOptions(label: "Range", low: 20, high: 80)))
        range.drag(from: 0.8, to: 0.7)
        range.set(low: 40, high: 90)
        #expect(range.low == 40 && range.high == 70)
        range.dragEnded()
        #expect(range.low == 40 && range.high == 90)
        let pad = stage.add(PadModel(PadOptions(label: "Pad", disabledParts: [DisabledPart(part: "x", why: "Follows the camera")])))
        if pad.drags() { pad.reached(1, 1) }
        #expect(pad.x == 0 && pad.y == 100)
        pad.set(x: 7, y: 8)
        #expect(pad.x == 7 && pad.y == 100)
        pad.dragEnded()
        #expect(pad.x == 7 && pad.y == 8)
        #expect(offered("pad-x")?.enabled == false && offered("pad-x")?.whyDisabled == "Follows the camera" && offered("pad-y")?.enabled == true)
    }

    // MARK: Parts that can't be changed

    /// One that is held and is dim from now on lets go, and what the app said of it meanwhile counts.
    @Test func aPartGoesWhileAFingerHasIt() {
        var told: [Double] = []
        let range = stage.add(RangeSliderModel(RangeSliderOptions(label: "Range", low: 20, high: 80, onChange: { _, high in told.append(high) })))
        range.drag(from: 0.8, to: 0.7)
        range.set(low: 20, high: 60)
        range.setDisabledParts([DisabledPart(part: "high")])
        #expect(range.high == 60 && told == [70])
        range.drag(from: 0.8, to: 0.9)
        #expect(range.high == 60 && told == [70])
        range.dragEnded()
        #expect(stage.registry.operate("range-high", .set(65)) != .done && stage.registry.operate("range-low", .set(25)) == .done)
    }

    // MARK: Words

    /// No words is nothing said, so the number is there. No words for this value is that nobody knows it, and never its number.
    @Test func whatIsHeardOfAValueWithoutWords() {
        let slider = stage.add(SliderModel(SliderOptions(label: "Cutoff", value: 89, says: { $0 == 89 ? "440 Hz" : "" }, onlySays: true)))
        #expect(offered("cutoff")?.says == "440 Hz")
        slider.setValue(90)
        #expect(offered("cutoff")?.says == "")
        #expect(Words.heard("") == ArxWords.notKnown && Words.heard("440 Hz") == "440 Hz")
        let plain = stage.add(SliderModel(SliderOptions(label: "Plain", value: 5)))
        #expect(offered(plain.id)?.says == nil)
    }

    // MARK: A screen without a dial

    /// Nothing is marked after a finger, and what it holds looks so only while it is there. The first key shows where it is, and the next touch hides it.
    @Test func noMarkAfterAFinger() {
        stage.dial = .noDial
        let slider = stage.add(SliderModel(SliderOptions(label: "Level", value: 50))), button = stage.add(ButtonModel(ButtonOptions(label: "Go")))
        slider.drag(from: 0.5, to: 0.6)
        #expect(slider.looksHeld && slider.markedStop == nil && !stage.marksFocus)
        slider.dropped()
        #expect(!slider.looksHeld && slider.markedStop == nil && stage.focused === slider)
        stage.turn(1)
        #expect(stage.marksFocus && stage.focused?.markedStop != nil)
        stage.tap(button)
        #expect(!stage.marksFocus && button.markedStop == nil)
        // Letters go into it, so that shows in any case
        let field = stage.add(TextFieldModel(TextFieldOptions(label: "Name")))
        stage.tap(field)
        #expect(stage.focused === field && field.takesLetters && stage.marksFocus)
    }

    /// With a dial, a mouse that dragged leaves no ring either, and a turn shows where it is.
    @Test func aMouseThatDrags() {
        let slider = stage.add(SliderModel(SliderOptions(label: "Level", value: 50)))
        stage.fingerCame(1, on: slider, isMouse: true)
        slider.drag(from: 0.5, to: 0.6)
        #expect(slider.markedStop == nil && slider.looksHeld)
        stage.fingerWent(1)
        slider.dropped()
        #expect(slider.markedStop == nil && !slider.looksHeld)
        stage.turn(1)
        #expect(slider.markedStop == 0)
        stage.fingerCame(2, on: slider)
        slider.drag(from: 0.6, to: 0.7)
        #expect(slider.markedStop == 0)             // A finger is followed by the dial
    }

    // MARK: A part of a page

    /// One control in an app that draws the rest itself: low, and as large as on the whole screen.
    @Test func aLowStageThatIsNoSmallScreen() {
        let page = CGSize(width: 390, height: 844), whole = Metrics(size: page), part = Metrics(size: CGSize(width: 360, height: 80), partOf: page), alone = Metrics(size: CGSize(width: 360, height: 80))
        #expect(alone.tiny && !part.tiny)
        #expect(part.scale == whole.scale && part.side == whole.side && part.control(.medium) == whole.control(.medium) && part.gap == whole.gap)
        #expect(part.size == CGSize(width: 360, height: 80) && part.room == 80 && part.shape == .rectangle)
        #expect(!Metrics(size: CGSize(width: 1000, height: 80), partOf: Metrics.unknownPage(around: CGSize(width: 1000, height: 80))).tiny)
    }

    // MARK: A finger whose view goes

    /// The system says that in the middle of an update of the layout. It is told after that, or before the next thing that a finger does, and once.
    @Test func whatIsLostIsToldAfterwards() async {
        var told: [String] = []
        FingerNews.lost { told.append("lost 1") }
        FingerNews.lost { told.append("lost 2") }
        #expect(told.isEmpty)
        FingerNews.now { told.append("came") }
        #expect(told == ["lost 1", "lost 2", "came"])
        FingerNews.lost { told.append("lost 3") }
        for _ in 0..<1000 where told.count < 4 { await Task.yield() }
        #expect(told == ["lost 1", "lost 2", "came", "lost 3"])
        // Something that goes in what is told is told, too
        FingerNews.lost { FingerNews.lost { told.append("inside") } }
        for _ in 0..<1000 where told.count < 5 { await Task.yield() }
        #expect(told.last == "inside")
    }

    /// The control that a finger drags is taken away. The app hears nothing after that, the stage has nothing in a hand, and what was said meanwhile makes no difference.
    @Test func aControlThatGoesFromUnderAFinger() {
        var told: [Double] = []
        let slider = stage.add(SliderModel(SliderOptions(label: "Level", value: 50, onChange: { told.append($0) }))), other = stage.add(SliderModel(SliderOptions(label: "Other", value: 50)))
        slider.drag(from: 0.5, to: 0.6)
        slider.setValue(20)
        slider.remove()
        #expect(told == [60] && !stage.isHeld)
        slider.drag(from: 0.5, to: 0.9)
        slider.dropped()
        #expect(told == [60])
        other.drag(from: 0.5, to: 0.7)
        other.dropped()
        #expect(other.value == 70)
    }

    // MARK: Cards

    @Test func aCardWithoutItsCode() {
        let down = stage.add(PlayingCardModel(PlayingCardOptions(id: "down", faceUp: false))), none = stage.add(PlayingCardModel(PlayingCardOptions(id: "none")))
        #expect(CardWords.words(down.card, faceUp: down.faceUp) == ArxWords.cardDown && CardWords.words(none.card, faceUp: none.faceUp) == ArxWords.cardNone)
        #expect(CardWords.isCard("", faceUp: false) && !CardWords.isCard("", faceUp: true) && !CardWords.isCard("1X", faceUp: false))
    }
}

#if os(macOS)
/// The same in a window.
@MainActor @Suite struct ThirteenthRoundViews {
    @MainActor @Observable final class State {
        var level = 40.0
        var unit = "Hz"
        var shown = true
        var tall = false
    }
    private struct Low: View {
        @Bindable var state: State
        let stage: Stage
        var body: some View {
            VStack(spacing: 0) {
                Color.gray
                StageView(stage, partOfPage: true) {
                    if state.shown { ArxSlider(label: "Level", value: $state.level, says: { "\(Int($0)) \(state.unit)" }) }
                }
                .frame(height: 80)
            }
        }
    }

    @Test func oneControlInAPage() async throws {
        let state = State(), stage = Stage(), size = CGSize(width: 390, height: 844)
        let host = NSHostingView(rootView: Low(state: state, stage: stage).frame(width: size.width, height: size.height))
        host.frame = CGRect(origin: .zero, size: size)
        let window = UnseenWindow(host)
        func until(_ what: String, _ so: () -> Bool) async throws {
            for _ in 0..<400 {
                if so() { return }
                host.layoutSubtreeIfNeeded()
                try await Task.sleep(for: .milliseconds(5))
            }
            Issue.record("It never came that \(what)")
        }
        try await until("the window is known") { stage.metrics.page == size }
        #expect(!stage.metrics.tiny && stage.metrics.size == CGSize(width: 390, height: 80) && stage.metrics.scale == Metrics(size: size).scale)
        #expect(stage.registry.list().first?.says == "40 Hz")
        // The words change, and nothing else does
        state.unit = "Hertz"
        try await until("the words are others") { stage.registry.list().first?.says == "40 Hertz" }
        // What is bound waits as well
        let slider = try #require(stage.component("level") as? SliderModel)
        slider.drag(from: 0.4, to: 0.6)
        #expect(state.level == 60)
        state.level = 10
        for _ in 0..<5 {
            host.layoutSubtreeIfNeeded()
            await Task.yield()
        }
        #expect(slider.value == 60)
        slider.dropped()
        try await until("the app's last word counts") { slider.value == 10 && state.level == 10 }
        // And it goes from under a finger
        slider.drag(from: 0.1, to: 0.3)
        state.shown = false
        try await until("it is gone") { stage.component("level") == nil }
        slider.dropped()
        #expect(!stage.isHeld)
    }
}
#endif
