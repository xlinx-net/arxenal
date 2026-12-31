import ArxenalMath
import SwiftUI
import Testing
@testable import Arxenal

/// What the fourth round added, where no file of the catalogue has a case for it.
@MainActor @Suite struct FourthRoundTests {
    let heard = Heard()

    // MARK: What can't be undone

    @Test func howFarItIsGoesByTheClockThatWasHandedIn() async {
        let clock = SlowClock(), stage = catalogueStage(clock)
        let hold = stage.add(HoldToConfirmModel(HoldToConfirmOptions(label: "Erase", ms: 2000, onConfirm: { [heard] in heard("done") })))
        stage.pressDown()                   // Shows where the dial is
        stage.pressDown()
        #expect(hold.isPushed && hold.share == 0)
        await clock.pass(.milliseconds(500))
        #expect(abs(hold.share - 0.25) < 0.02 && heard.all.isEmpty)
        stage.pressDown()                   // A second one without the first coming up begins anew
        #expect(hold.share == 0)
        await clock.pass(.milliseconds(1999))
        #expect(heard.all.isEmpty)
        await clock.pass(.milliseconds(1))
        #expect(heard.all == ["done"] && hold.share == 1)
        stage.pressUp()
        #expect(hold.share == 0 && hold.refused == nil && !hold.isPushed)
    }

    @Test func aFingerThatGoesOrADialogEndsIt() async {
        let clock = SlowClock(), stage = catalogueStage(clock), page = stage.add(PageModel())
        let hold = page.add(HoldToConfirmModel(HoldToConfirmOptions(label: "Erase", onConfirm: { [heard] in heard("done") })))
        stage.pushByHand(hold)
        #expect(hold.isPushed && stage.focused === hold && !stage.showsFocus)
        stage.dialog(DialogOptions(title: "Low battery", buttons: [DialogButton(label: "Ok")]))
        #expect(!hold.isPushed && hold.refused == nil)          // It wasn't the hand
        await clock.pass(.seconds(10))
        stage.back()
        stage.pushByHand(hold)
        page.setEnabled(false)              // What it is in is disabled, and so is it
        #expect(!hold.isPushed)
        page.setEnabled(true)
        stage.pushByHand(hold)
        stage.pressUp()
        #expect(hold.refused?.id == "hold_longer" && hold.words == "Hold until it is full")
        await clock.pass(.seconds(10))
        #expect(heard.all.isEmpty)
    }

    @Test func whoConfirmsSaysWhatTheySaw() {
        let stage = catalogueStage(), all = stage.registry
        stage.add(SlideToConfirmModel(SlideToConfirmOptions(label: "Power off", onConfirm: { [heard] in heard("off") })))
        let read = stage.add(ReadFirstModel(ReadFirstOptions(title: "Terms", text: "Be kind.", button: "I agree", onConfirm: { [heard] in heard("agreed") })))
        let seen = all.key
        #expect(all.list().map(\.confirm) == [.slide, .read] && all.list()[1].readFirst == "Terms. Be kind.")
        #expect(all.operate("power-off", .confirm) == .badArguments && all.operate("power-off", .invoke(), in: seen) == .unsupported && all.operate("power-off", .confirm, in: "main#77") == .stale)
        #expect(all.operate("power-off", .confirm, in: seen) == .done && all.operate(["id": "terms", "op": "confirm", "key": .string(seen), "option": "x"]) == .badArguments)
        read.setText(title: "Terms", text: "Be kind. Be quick.")
        #expect(all.key != seen && all.operate("terms", .confirm, in: seen) == .stale)
        #expect(all.operate("terms", .confirm, in: all.key) == .done && heard.all == ["off", "agreed"])
        // An app's own can ask for it as well, and never hears an invoke then
        final class Own: AffordanceSource {
            var count = 0
            var affordances: [Affordance] {
                var one = Affordance(id: "own", label: "Own", kind: .action)
                one.confirm = .hold
                return [one]
            }
            func operate(_ id: String, _ operation: ArxOperation) -> Outcome { count += 1; return .done }
        }
        let own = Own()
        all.add(own)
        #expect(all.operate("own", .invoke()) == .unsupported && own.count == 0 && all.operate("own", .confirm, in: all.key) == .done && own.count == 1)
    }

    /// Another text under the same id is another text, also if the component was made anew.
    @Test func anOldKeyConfirmsNoNewText() {
        let stage = catalogueStage(), page = stage.add(PageModel()), all = stage.registry
        page.add(ButtonModel(ButtonOptions(label: "Stay")))
        func terms(_ text: String) -> ReadFirstModel { page.add(ReadFirstModel(ReadFirstOptions(text: text, id: "terms", button: "I agree", onConfirm: { [heard] in heard(text) }))) }
        let first = terms("One"), seen = all.key
        first.remove()
        _ = terms("Two")
        #expect(all.operate("terms", .confirm, in: seen) == .stale && heard.all.isEmpty)
        #expect(all.operate("terms", .confirm, in: all.key) == .done && heard.all == ["Two"])
    }

    @Test func aFingerThatWasTakenAwayConfirmsNothing() {
        let stage = catalogueStage(), slide = stage.add(SlideToConfirmModel(SlideToConfirmOptions(label: "Off", onConfirm: { [heard] in heard("off") })))
        slide.drag(to: 0.99)
        slide.dropped(byHand: false)
        #expect(heard.all.isEmpty && slide.at == 0 && slide.refused == nil)
        slide.drag(to: 0.99)
        slide.dropped(byHand: true)
        #expect(heard.all.isEmpty && slide.refused?.id == "slide_further")
    }

    /// The end of the way is the yes, also for a finger that goes back before it lets go. One finger says it once.
    @Test func aFingerAtTheEndConfirms() {
        let stage = catalogueStage(), slide = stage.add(SlideToConfirmModel(SlideToConfirmOptions(label: "Off", onConfirm: { [heard] in heard("off") })))
        slide.drag(to: 0.4)
        #expect(slide.isDragged && slide.at == 0.4 && heard.all.isEmpty)
        slide.drag(to: 1)
        #expect(heard.all == ["off"] && slide.at == 0 && !slide.isDragged)
        slide.drag(to: 0.2)
        slide.drag(to: 3)
        slide.dropped(byHand: true)
        #expect(heard.all == ["off"] && slide.refused == nil)
        slide.drag(to: 3)
        #expect(heard.all == ["off", "off"])
    }

    @Test func aTapOnTheHandleIsNoYes() {
        let stage = catalogueStage(), slide = stage.add(SlideToConfirmModel(SlideToConfirmOptions(label: "Off", onConfirm: { [heard] in heard("off") })))
        stage.add(ButtonModel(ButtonOptions(label: "Keep")))
        stage.dial = .crownOrBezel
        stage.turn(1)
        stage.tapBeside()                   // Takes the handle
        stage.turn(9)
        slide.tapped()
        #expect(heard.all.isEmpty && slide.refused?.id == "slide_further" && !stage.isHeld && slide.at == 0)
        stage.tapBeside()
        stage.turn(10)                      // Turning to the end is enough
        #expect(heard.all == ["off"] && slide.at == 0 && !stage.isHeld)
        // A dial went to the end, and a finger begins anew
        slide.drag(to: 1)
        #expect(heard.all == ["off", "off"])
    }

    // MARK: Time

    @Test func whatCountsAsksTheClockItWasGiven() async {
        final class Now { var ms = 7000 }
        let now = Now(), clock = SlowClock(), stage = catalogueStage(clock)
        let tea = stage.add(CountdownModel(CountdownOptions(label: "Tea", length: 3000, clock: { now.ms }, onDone: { [heard] in heard("done") })))
        let lap = stage.add(StopwatchModel(StopwatchOptions(label: "Lap", clock: { now.ms }, tenths: true)))
        now.ms += 1200
        let ticks = lap.ticks
        await clock.pass(.milliseconds(100))            // It looks by itself
        #expect(lap.ticks > ticks && tea.remaining == 1800 && tea.time == "0:02" && lap.time == "0:01.2")
        tea.stop()
        now.ms += 5000
        #expect(tea.remaining == 1800 && tea.reads == "Tea, 2 seconds left, paused" && lap.elapsed == 6200)
        tea.start()
        now.ms += 1800
        await clock.pass(.milliseconds(100))
        await clock.pass(.milliseconds(100))
        #expect(heard.all == ["done"] && tea.reads == "Tea, time is up")
        tea.setLength(9000)
        #expect(tea.remaining == 6000 && tea.elapsed == 3000)
        tea.reset()
        lap.reset()
        #expect(tea.elapsed == 0 && lap.elapsed == 0 && lap.isRunning)
        // Without a clock it stands still
        let still = StopwatchModel(StopwatchOptions(elapsed: 5000))
        still.start()
        still.tick()
        #expect(still.elapsed == 5000)
    }

    @Test func datesFollowTheirLimits() {
        let field = catalogueStage().add(DateFieldModel(DateFieldOptions(label: "Day", value: "2026-05-31", first: "2026-01-01", last: "2027-12-31")))
        #expect(field.date == ArxDate(year: 2026, month: 5, day: 31) && field.affordances[3].min == 2026 && field.affordances[3].max == 2027)
        var options = field.options
        options.last = "2030-12-31"
        field.follow(options)
        #expect(field.affordances[3].max == 2030 && field.value == "2026-05-31")
        #expect(field.operate("day-month", .nudge(1)) == .done && field.value == "2026-06-30" && field.operate("day-month", .nudge(1)) == .done && field.value == "2026-07-31")
        #expect(!field.setValue("2031-01-01") && field.whyNot("2031-01-01")?.id == "too_late")
    }

    /// The app says the same date again after each change, as a binding does. The day that was wanted comes back all the same.
    @Test func aDateThatTheAppKeepsRemembersItsDay() {
        let field = catalogueStage().add(DateFieldModel(DateFieldOptions(label: "Day", value: "2026-01-31")))
        for wanted in ["2026-02-28", "2026-03-31"] {
            #expect(field.operate("day-month", .nudge(1)) == .done && field.value == wanted)
            var options = field.options
            options.value = field.value
            field.follow(options)
            field.agree(with: options, on: ["value"])
        }
        var options = field.options         // One that it says anew is wanted as it is
        options.value = "2026-02-28"
        field.follow(options)
        #expect(field.operate("day-month", .nudge(1)) == .done && field.value == "2026-03-28")
    }

    // MARK: A code

    @Test func whatIsEnteredIsNowhere() {
        let stage = catalogueStage()
        var code = ""
        let pad = stage.add(PinPadModel(PinPadOptions(label: "Door", digits: 4, tries: 2, onDone: { code = $0 })))
        for digit in "739" { #expect(stage.typed(digit)) }           // From a real keyboard
        #expect(pad.enteredCount == 3 && code.isEmpty)
        var dumped = ""
        dump(pad, to: &dumped)
        for said in [dumped, String(describing: pad), String(reflecting: pad), stage.registry.json(.init(app: "a", chosen: true)), "\(stage.registry.more)", "\(stage.registry.contexts)", pad.reads, "\(pad.affordances)"] {
            // A color may have the same digits
            #expect(!said.contains(#/(^|[^0-9A-Fa-f])739([^0-9A-Fa-f]|$)/#) && !said.contains("\"7\""))
        }
        // Nor how much of it there is: with one digit less it is dumped as the same
        func seen() -> String {
            var all = ""
            dump(pad, to: &all, maxDepth: 2)
            return all
        }
        let three = seen()
        #expect(stage.typed("\u{7F}") && pad.enteredCount == 2 && seen() == three && pad.hidesCount)
        pad.right()
        for digit in "7391" { #expect(stage.typed(digit)) }
        #expect(code == "7391" && pad.enteredCount == 0)
    }

    @Test func onlyTheAppUnlocksIt() async {
        let clock = SlowClock(), stage = catalogueStage(clock)
        let pad = stage.add(PinPadModel(PinPadOptions(label: "Door", digits: 1, tries: 1, onLocked: { [heard] in heard("locked") })))
        #expect(pad.triesLeft == 1 && PinPadModel().triesLeft == -1)
        pad.wrong()
        pad.wrong()
        await clock.pass(.seconds(1_000_000))
        #expect(pad.isLocked && heard.all == ["locked"] && pad.says == "Too many tries" && stage.registry.operate("door", .invoke()) == .noEffect)
        pad.unlock()
        #expect(!pad.isLocked && pad.triesLeft == 1 && pad.says.isEmpty)
    }

    // MARK: Lists and charts

    @Test func linesThatTheAppGivesAnew() {
        let log = LogViewModel(LogViewOptions(label: "Log", lines: ["a", "b", "c"], rows: 2, most: 4))
        func ids() -> [String] { log.affordances[0].items.map(\.id) }
        func give(_ lines: [String]) {
            var options = log.options
            options.lines = lines
            log.follow(options)
        }
        give(["a", "b", "c", "d"])
        #expect(ids() == ["line-1", "line-2", "line-3", "line-4"] && log.follows)
        log.turned(-1)
        give(["b", "c", "d", "e"])                  // The app dropped the oldest one itself
        #expect(ids() == ["line-2", "line-3", "line-4", "line-5"] && log.seen == ["b", "c"] && log.unseen == 1)
        give(["x"])
        #expect(ids() == ["line-6"] && log.lines == ["x"])
        log.clear()
        #expect(log.last == -1 && log.seen.isEmpty && log.operate("log", .move(1)) == .noEffect && log.operate("log", .focus(0)) == .badArguments)
    }

    @Test func aTreeThatIsInItself() {
        let tree = TreeModel(TreeOptions(nodes: [TreeNode(id: "a", label: "A", parent: "b"), TreeNode(id: "b", label: "B", parent: "a"), TreeNode(label: "C")], open: ["a", "b"]))
        #expect(tree.rows.map(\.node.id) == ["c"])
        tree.choose("a")
        #expect(tree.chosen == "a" && tree.rows.count == 1)
    }

    @Test func whatIsShownIsSaidInWords() {
        let stat = StatModel(StatOptions(label: "Sun", unit: "h"))
        #expect(stat.reads == "Sun")
        stat.set("4", change: "2 h")
        #expect(stat.reads == "Sun, 4 h, 2 h")
        stat.setTrend(.down)
        #expect(stat.reads == "Sun, 4 h, down 2 h")
        let line = SparklineModel(SparklineOptions(label: "Cloud", values: [1, 5, 3]))
        line.push(4)
        #expect(line.reads == "Cloud: 3 points, from 3 to 5, last 4")
        #expect(BadgeRowModel(BadgeRowOptions(badges: ["A", "B", "C"].map { BadgeOptions(text: $0) }, most: 1)).shown.map(\.text) == ["A", "+2"])
        #expect(ButtonModel(ButtonOptions(label: "Go")).reads.isEmpty)
    }

    @Test func numbersThatAreNone() {
        #expect(LevelMeterModel(LevelMeterOptions(value: .nan, min: 5, max: 1)).share(3) == 0)
        #expect(LineChartModel(LineChartOptions(points: [ChartPoint(value: .infinity), ChartPoint(value: 2)])).reads == "1 point, 2, 1 not known")
        #expect(StepperModel(StepperOptions(value: .nan, min: 2, max: 1, units: [ArxUnit(label: "A", factor: 0)])).value == 2)
        let steps = StepProgressModel(StepProgressOptions(steps: ["A"], step: 9, value: .nan))
        #expect(steps.step == 1 && steps.reads == "All done")
        let stepper = StepperModel(StepperOptions(value: 5))
        stepper.turned(.max)
        #expect(stepper.value == 100)
        let gradient = catalogueStage().add(GradientFieldModel())
        gradient.turn(0, by: .min)
        #expect(gradient.value == "#000000 0%, #ffffff 100%" && gradient.operate("gradient-color-1", .set(.nan)) == .badArguments)
    }

    @Test func aGradientHasRoomForEight() {
        let stage = catalogueStage(), field = stage.add(GradientFieldModel(GradientFieldOptions(label: "Sky", value: "#000, #111, #222, #333, #444, #555, #666")))
        stage.turn(to: field, stop: 7)
        stage.press()
        #expect(field.colors.count == 8 && field.partCount == 8 && !stage.registry.list().contains { $0.id == "sky-add" })
        #expect(stage.focusedStop == 1 && !stage.isHeld)            // On the new one, in the first of the widest gaps
        field.open(1)
        #expect(stage.isCovered)
        #expect(stage.registry.operate("sky-take-away", .invoke()) == .done && !stage.isCovered && field.colors.count == 7)
        field.open(0)
        #expect(stage.registry.operate("sky-picker-hue", .set(120)) == .done && stage.registry.operate("sky-picker-value", .set(100)) == .done && stage.registry.operate("sky-picker-saturation", .set(100)) == .done)
        #expect(field.value.hasPrefix("#00ff00 0%"))
    }

    #if os(macOS)
    // MARK: Views

    @MainActor @Observable final class State {
        var day = "2026-12-28"
        var tags = ["Jazz"]
        var chosen = "dub"
        var open = ["music"]
        var heat = 20.0
        var unit = "c"
        var point = 1
        var text = String(repeating: "The boat is yours until Sunday. ", count: 40)
        var country = -1
        var picked: [String] = []
    }

    struct Form: View {
        @Bindable var state: State
        var body: some View {
            ArxPage {
                ArxDateField(label: "Day", value: $state.day)
                ArxTagField(label: "Genres", tags: $state.tags)
                ArxTree(label: "Folders", nodes: [TreeNode(label: "Music"), TreeNode(label: "Jazz", parent: "music"), TreeNode(label: "Dub", parent: "music")], open: state.open, chosen: $state.chosen,
                        onOpen: { id, isOpen in state.open = isOpen ? [id] : [] })
                ArxStepper(label: "Heat", value: $state.heat, min: 5, max: 30, units: [ArxUnit(label: "C"), ArxUnit(label: "F", factor: 0.5555556, offset: -17.77778)], unit: $state.unit)
                ArxLineChart(label: "Outside", points: [ChartPoint(label: "A", value: 1), ChartPoint(label: "B", value: 2), ChartPoint(label: "C", value: 3)], point: $state.point)
                ArxTransferList(label: "Never", items: [TransferItem(label: "A"), TransferItem(label: "B")], chosen: .constant([]), onChange: { state.picked = $0 })
            }
        }
    }

    @Test func theNewOnesAreBound() async throws {
        let state = State(), shown = Shown(size: CGSize(width: 390, height: 900)) { Form(state: state) }, all = shown.stage.registry
        func one(_ id: String) -> Affordance? { all.list().first { $0.id == id } }
        try await shown.until("it is there") { shown.stage.component("never") != nil }
        #expect(all.operate("day-day", .nudge(1)) == .done && state.day == "2026-12-29")
        #expect(all.operate("genres-add", .invoke(option: "Dub")) == .done && state.tags == ["Jazz", "Dub"])
        #expect(all.operate("folders", .select(option: "jazz")) == .done && state.chosen == "jazz")
        #expect(all.operate("folders-open-music", .flip(on: false)) == .done && state.open.isEmpty)
        #expect(all.operate("heat-unit", .select(option: "f")) == .done && state.unit == "f" && state.heat == 20 && all.operate("heat", .nudge(2)) == .done && abs(state.heat - 21.11111) < 1e-5)
        #expect(all.operate("outside", .move(1)) == .done && state.point == 2)
        #expect(all.operate("never-available", .select(option: "a")) == .done && state.picked == ["a"])
        try await shown.until("what the app refuses goes back") { one("never-available")?.total == 2 && one("heat")?.value == 70 }
        (state.day, state.tags, state.open, state.point) = ("2027-01-31", ["Ska"], ["music"], 0)
        try await shown.until("they follow the app") { one("day")?.label == "Day: 2027-01-31" && one("genres")?.label == "Genres: Ska" && one("folders")?.items.count == 2 && one("outside")?.focused == 0 }
    }

    @Test func aTextIsReadOnceItsEndWasInView() async throws {
        let state = State()
        struct Terms: View {
            @Bindable var state: State
            var body: some View { ArxPage { ArxReadFirst(title: "Terms", text: state.text, id: "terms", button: "I agree", height: 150, onConfirm: { state.picked.append("agreed") }) } }
        }
        let shown = Shown(size: CGSize(width: 390, height: 500)) { Terms(state: state) }, stage = shown.stage
        try await shown.until("it is there") { stage.component("terms")?.frame != nil }
        try await shown.settle()
        let read = try #require(stage.component("terms") as? ReadFirstModel)
        #expect(!read.isRead && read.scroller.end > 100)
        stage.tap(read, stop: 1)
        #expect(state.picked.isEmpty && read.refused?.id == "read_it_first")
        stage.tap(read, stop: 0)
        stage.turn(2)
        #expect(!read.isRead)
        stage.turn(500)
        #expect(read.isRead)
        stage.tap(read, stop: 1)
        try await shown.until("it is agreed, once what letting go of the text changed is drawn") { state.picked == ["agreed"] }
        state.text += "And lock the gate."
        try await shown.until("there is another text") { read.text.hasSuffix("gate.") }
        try await shown.settle()
        #expect(!read.isRead && read.scroller.offset < 1)
        state.text = "Mind the step."
        try await shown.until("one that fits is read at once") { read.isRead }
    }

    @Test func aKeyIsHeldDown() async throws {
        let shown = Shown(size: CGSize(width: 300, height: 300)) { ArxPage { ArxHoldToConfirm(label: "Erase", ms: 40, onConfirm: { [heard] in heard("done") }) } }, stage = shown.stage
        try await shown.until("it is there") { stage.component("erase")?.frame != nil }
        try await shown.settle()            // The stage has the keys by then
        stage.turn(1)
        func key(_ type: NSEvent.EventType) throws {
            let event = try #require(NSEvent.keyEvent(with: type, location: .zero, modifierFlags: [], timestamp: 0, windowNumber: shown.window.windowNumber, context: nil, characters: "\r",
                                                      charactersIgnoringModifiers: "\r", isARepeat: false, keyCode: 36))
            shown.window.sendEvent(event)
        }
        try key(.keyDown)
        let hold = try #require(stage.component("erase") as? HoldToConfirmModel)
        try await shown.until("its time is over") { heard.all == ["done"] }
        #expect(hold.share == 1)
        try key(.keyUp)
        try await shown.until("it came up") { !hold.isPushed }
        #expect(hold.refused == nil && heard.all == ["done"])
    }

    @Test func aChooserIsSearched() async throws {
        let state = State()
        struct Countries: View {
            @Bindable var state: State
            var body: some View { ArxPage { ArxComboBox(label: "Country", choices: ["Austria", "Australia", "Chile"], chosen: $state.country) } }
        }
        let shown = Shown(size: CGSize(width: 390, height: 600)) { Countries(state: state) }, stage = shown.stage
        try await shown.until("it is there") { stage.component("country")?.frame != nil }
        (stage.component("country") as? ComboBoxModel)?.open()
        try await shown.until("its field is drawn") { stage.component("country-find")?.frame != nil }
        let find = try #require(stage.component("country-find") as? SearchFieldModel), list = try #require(stage.component("country-options-list") as? ListModel)
        #expect((find.frame?.maxY ?? 999) < 120 && stage.focused === list)
        find.byHand { find.typedAll("tri") }
        #expect(list.count == 1 && list.item(0).label == "Austria")
        #expect(find.submitted() && state.country == 0 && !stage.isCovered)
    }

    @Test func everythingNewFitsATinyScreen() async throws {
        for name in ["pin_pad", "countdown", "qr_code"] {
            for (size, shape) in [(CGSize(width: 128, height: 64), .rectangle), (CGSize(width: 100, height: 100), .round)] as [(CGSize, ScreenShape)] {
                let shown = Shown(size: size, shape: shape, skin: .ink) { ArxPage(centered: true) {
                    if name == "pin_pad" { ArxPinPad(label: "Door") } else if name == "countdown" { ArxCountdown(elapsed: 20_000) } else { ArxQrCode(text: "kit") }
                } }
                try await shown.until("\(name) is there") { (shown.stage.all.last?.frame?.height ?? 0) > 5 }
                try await shown.settle()
                let frame = try #require(shown.stage.all.last?.frame)
                #expect(frame.minY >= -0.5 && frame.maxY <= size.height + 0.5 && frame.minX >= -0.5 && frame.maxX <= size.width + 0.5, "\(name) on \(size): \(frame)")
            }
        }
    }
    #endif
}
