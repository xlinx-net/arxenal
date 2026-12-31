import SwiftUI
import Testing
@testable import Arxenal

/// What a review found in the web's kit, as cases for this one. The letters are those of its tests,
/// ../docs/review/web-findings.test.tsx, and the numbers those of the decisions after it, in ../docs/catalogue-round-2.md.
@MainActor @Suite struct FindingsTests {
    let stage = Stage()
    let heard = Heard()

    private func use(_ id: String, _ operation: ArxOperation) -> Outcome { stage.registry.operate(id, operation) }
    private var offered: [Affordance] { stage.registry.list() }
    private func volume(_ value: Double = 50) -> SliderModel {
        SliderModel(SliderOptions(label: "Volume", value: value, onChange: { [heard] in heard($0) }))
    }

    // MARK: The dial

    /// A, 1
    @Test func aPressBeforeAnythingHasTheFocusChangesNoValue() {
        let volume = stage.add(volume())
        stage.press()
        #expect(heard.all.isEmpty && volume.value == 50)
        #expect(stage.showsFocus && stage.focused === volume && !stage.isHeld)
        stage.press()
        #expect(stage.isHeld)
    }

    /// B, 3
    @Test func whatIsHeldAndBecomesDisabledIsNotTurned() {
        let volume = stage.add(volume())
        stage.add(ButtonModel(ButtonOptions(label: "Ok")))
        stage.turn(1)
        stage.press()
        #expect(stage.isHeld)
        volume.setEnabled(false)
        #expect(!stage.isHeld)
        stage.turn(1)
        #expect(heard.all.isEmpty)
    }

    /// B2, 3
    @Test func norByAPress() {
        let pair = stage.add(RangeSliderModel(RangeSliderOptions(label: "Comfort", low: 1, high: 2, onChange: { [heard] in heard("\($0) \($1)") })))
        let volume = stage.add(volume())
        stage.focus(pair, hold: true)
        pair.setEnabled(false)
        stage.press()
        #expect(heard.all.isEmpty && !pair.movesHigh && stage.focused === volume && !stage.isHeld)
    }

    /// 3
    @Test func whatIsHeldAndIsHiddenIsNotTurned() {
        let page = stage.add(PageModel()), more = page.add(AccordionModel(AccordionOptions(label: "More", open: true)))
        let inside = more.add(volume()), card = page.add(CardModel(CardOptions(title: "Card"))), other = card.add(volume())
        for (one, hide) in [(inside, { inside.setHidden(true) }), (other, { card.setHidden(true) })] as [(SliderModel, () -> Void)] {
            stage.focus(one, hold: true)
            hide()
            #expect(!stage.isHeld)
            stage.turn(1)
        }
        inside.setHidden(false)
        stage.focus(inside, hold: true)
        more.setOn(false)                           // What is in something closed can't be seen either
        #expect(!stage.isHeld)
        #expect(heard.all.isEmpty)
    }

    /// EE, 2
    @Test func aSecondPressOnAButtonThatIsBusyChangesNothingElse() {
        stage.add(volume())
        let save = stage.add(ButtonModel(ButtonOptions(label: "Save")))
        save.onPress { [heard, weak save] in heard("save"); save?.setLoading(true) }
        stage.turn(1)
        stage.turn(1)
        stage.press()
        stage.press()
        stage.tap(save)
        #expect(heard.all == ["save"] && stage.focused === save && !stage.isHeld)
        #expect(save.stops == 1 && stage.reachable.count == 2)
        #expect(use("save", .invoke()) == .noEffect && heard.all == ["save"])
        stage.turn(-1)
        stage.turn(1)
        #expect(stage.focused === save)             // It can be left and reached while it is busy
    }

    /// 10
    @Test func aTapBesideAllControlsDoesNotPress() {
        let on = stage.add(ToggleModel(ToggleOptions(label: "On")))
        stage.turn(1)
        stage.tapBeside()
        #expect(!on.isOn && stage.focused === on)
    }

    /// 11
    @Test func aToastWithSomethingToPressStaysWhileItHasTheFocus() async {
        let clock = Clock(), stage = Stage(sleep: { await clock.wait($0) }), volume = stage.add(volume())
        let toast = stage.toast(ToastOptions(text: "Gone", action: "Undo", onAction: { [heard] in heard("undo") }))
        #expect(await soon { clock.count == 1 })
        stage.turn(1)
        stage.turn(1)
        #expect(stage.focused === toast)
        clock.ring()
        for _ in 0..<50 { await Task.yield() }
        #expect(stage.notices.count == 1 && stage.focused === toast)
        stage.turn(-1)                              // Its time was over long ago
        #expect(stage.notices.isEmpty && stage.focused === volume)
        // One that nobody is on goes, and a press that comes too late changes nothing
        stage.toast(ToastOptions(text: "Gone", action: "Undo", onAction: { [heard] in heard("undo") }))
        #expect(await soon { clock.count == 1 })
        clock.ring()
        #expect(await soon { stage.notices.isEmpty })
        stage.press()
        stage.letGo()
        #expect(heard.all.isEmpty && volume.value == 50)
    }

    // MARK: Ids and the document

    /// AA, 4
    @Test func aDialogThatCannotBeLeftOffersNoBackAndSaysSo() {
        stage.dialog(DialogOptions(title: "Update", buttons: [DialogButton(label: "Go on")], canLeave: false))
        #expect(offered.map(\.id) == ["go-on"])
        #expect(use("back", .invoke()) == .unknown && stage.isCovered)
        #expect(stage.back() && stage.isCovered)       // Used up, and it stays
    }

    /// E, 5
    @Test func idsAreUniqueAlsoBack() {
        stage.dialog(DialogOptions(title: "Setup", buttons: [DialogButton(label: "Back", onPress: { [heard] in heard("own") }), DialogButton(label: "Next")]))
        #expect(offered.map(\.id) == ["back-2", "next", "back"])
        #expect(use("back-2", .invoke()) == .done && heard.all == ["own"])
        #expect(stage.add(ButtonModel(ButtonOptions(label: "Back"))).id == "back-2")
    }

    /// 5: what a component adds to its id can be another's id, too.
    @Test func idsThatAreMadeFromOthersAreUnique() {
        stage.add(ButtonModel(ButtonOptions(label: "Scene options")))
        stage.add(SelectModel(SelectOptions(label: "Scene", choices: ["A"])))
        stage.add(RangeSliderModel(RangeSliderOptions(label: "Heat")))
        stage.add(SliderModel(SliderOptions(label: "Heat low")))
        stage.add(TransportModel(TransportOptions()))
        stage.add(ButtonModel(ButtonOptions(label: "Player play")))
        let ids = offered.map(\.id)
        #expect(Set(ids).count == ids.count, "\(ids)")
        stage.sheet(SheetOptions(title: "One"))
        stage.sheet(SheetOptions(title: "Two"))
        let contexts = stage.registry.contexts.map(\.id)
        #expect(Set(contexts).count == 3, "\(contexts)")
    }

    /// O, 5
    @Test func twoRowsWithOneNameAreTwo() {
        let rows = ["Intro", "Other", "Intro"].map { ListItem(label: $0) }
        let songs = stage.add(ListModel(title: "Songs", items: rows, onPick: { [heard] in heard("list \($0)") }))
        #expect(offered[0].items.map(\.id) == ["intro", "other", "intro-2"])
        #expect(use("songs", .select(option: "intro-2")) == .done && songs.now == 2 && heard.all == ["list 2"])
        heard.all = []
        let words: [Choice] = ["A", "A"]
        stage.add(SegmentedModel(SegmentedOptions(label: "Seg", choices: words, onChange: { [heard] in heard("seg \($0)") })))
        stage.add(SelectModel(SelectOptions(label: "Sel", choices: words, onChange: { [heard] in heard("sel \($0)") })))
        stage.add(WheelModel(WheelOptions(label: "Wheel", items: ["A", "A"], onChange: { [heard] in heard("wheel \($0)") })))
        stage.add(RadialModel(RadialOptions(label: "Ring", items: [ListItem(label: "A"), ListItem(label: "A")], onPick: { [heard] in heard("ring \($0)") })))
        stage.add(MenuModel(MenuOptions(label: "Menu", items: [MenuItem(label: "A"), MenuItem(label: "A", onPress: { [heard] in heard("menu 1") })])))
        for id in ["seg", "wheel", "ring"] { #expect(use(id, .select(option: "a-2")) == .done, "\(id)") }
        for id in ["sel", "menu"] { #expect(use(id, .invoke(option: "a-2")) == .done, "\(id)") }
        #expect(heard.all == ["seg 1", "wheel 1", "ring 1", "sel 1", "menu 1"])
    }

    /// F2, 6
    @Test func anotherPageHasAnotherKey() {
        let first = stage.add(ButtonModel(ButtonOptions(label: "Delete"))), before = stage.registry.contexts[0].key
        first.remove()
        stage.add(ButtonModel(ButtonOptions(label: "Delete")))
        #expect(stage.registry.contexts[0].key != before)
    }

    /// 6: whoever says what they saw is refused if that isn't there any more.
    @Test func anOperationCanSayWhatItWasMeantFor() {
        func add() { stage.add(ButtonModel(ButtonOptions(label: "Delete", onPress: { [heard] in heard("deleted") }))) }
        func key() -> String { stage.registry.contexts.last?.key ?? "" }
        let all = stage.registry
        add()
        stage.page = "a"                            // The first name isn't another page
        let first = key()
        #expect(first == "main#0" && all.operate("delete", .invoke(), in: first) == .done && heard.all == ["deleted"])
        stage.turn(1)
        stage.page = "b"
        #expect(all.operate("delete", .invoke(), in: first) == .stale && Outcome.stale.errorKey == "op.stale_context")
        #expect(stage.focused == nil && all.operate("delete", .invoke(), in: key()) == .done)
        stage.page = "a"                            // The same name again is no way back
        #expect(all.operate("delete", .invoke(), in: first) == .stale && heard.all.count == 2)
        let dialog = stage.dialog(DialogOptions(buttons: [DialogButton(label: "Yes")])), open = key()
        #expect(all.operate("yes", .invoke(), in: all.contexts[0].key) == .stale)
        dialog.close()
        stage.dialog(DialogOptions(buttons: [DialogButton(label: "Yes")]))
        #expect(all.operate("yes", .invoke(), in: open) == .stale && all.operate("back", .invoke(), in: open) == .stale)
        #expect(all.operate("yes", .invoke(), in: key()) == .done)
    }

    /// F: what the app told the registry stays, and is in the keys that come back.
    @Test func aStartOfTheAppIsInTheKeys() {
        stage.add(ButtonModel(ButtonOptions(label: "A")))
        stage.registry.boot = "b7"
        stage.add(ButtonModel(ButtonOptions(label: "B")))
        #expect(stage.registry.document(.init(app: "a"))["contexts"]?.list?.first?["key"] == "main#b7.0")
        #expect(stage.registry.operate("a", .invoke(), in: "main#b7.0") == .done && stage.registry.operate("a", .invoke(), in: "main#0") == .stale)
    }

    /// H, 7
    @Test func whatIsNotSensibleIsRefused() {
        let volume = stage.add(volume(5)), pump = stage.add(ToggleModel(ToggleOptions(label: "Pump", onChange: { [heard] in heard($0) })))
        let row = stage.add(RowModel(RowOptions(label: "Porch", trailing: .switch, onChange: { [heard] in heard($0) })))
        for value in [Double.nan, .infinity, -.infinity] {
            #expect(use("volume", .set(value)) == .badArguments && use("pump", .set(value)) == .badArguments && use("porch", .set(value)) == .badArguments)
        }
        // H2: neither true nor false
        #expect(use("pump", .set(7)) == .badArguments && use("porch", .set(0.5)) == .badArguments)
        #expect(volume.value == 5 && !pump.isOn && !row.isOn && heard.all.isEmpty)
        for steps in [Int.min, Int.max] {           // Nothing that a number can be stops the app
            for id in ["volume", "pump", "porch"] { _ = use(id, .nudge(steps)); _ = use(id, .move(steps)) }
            stage.turn(steps)
        }
    }

    /// D
    @Test func enteredNamesSomethingThatIsThere() {
        let scene = stage.add(SelectModel(SelectOptions(label: "Scene", choices: ["A", "B"])))
        #expect(use("scene", .focus()) == .done && stage.registry.entered == "scene")
        scene.setHidden(true)
        #expect(stage.registry.entered.isEmpty && stage.registry.document(.init(app: "a"))["contexts"]?.list?.first?["focused"] == .null)
        scene.setHidden(false)
        scene.setEnabled(false)
        #expect(use("scene", .focus()) == .noEffect)
    }

    /// 12: what the keys of the system come to is held at once, and they and the dial are never at two places.
    @Test func whatHasTheKeysIsHeld() {
        let volume = stage.add(volume()), on = stage.add(ToggleModel(ToggleOptions(label: "On")))
        stage.gotKeys(volume)
        #expect(stage.isHeld && stage.showsFocus)
        stage.turn(2)
        #expect(volume.value == 52)
        stage.lostKeys(volume)
        #expect(!stage.isHeld)
        stage.gotKeys(volume)
        stage.tap(on)
        stage.lostKeys(volume)                      // Comes later, and is no news
        #expect(stage.focused === on)
        volume.setEnabled(false)
        stage.gotKeys(volume)
        #expect(!stage.isHeld && stage.focused === on)
    }

    /// 12, and a hand that is still on something when that can't be used any more.
    @Test func aHandChangesOnlyWhatItCanReach() {
        let volume = stage.add(volume())
        volume.byHand { volume.nudge(1) }
        #expect(volume.value == 51 && !stage.isHeld)
        volume.setEnabled(false)
        volume.byHand { volume.nudge(1) }
        volume.setEnabled(true)
        let dialog = stage.dialog(DialogOptions())
        volume.byHand { volume.nudge(1) }
        dialog.close()
        volume.remove()
        volume.byHand { volume.nudge(1) }
        #expect(volume.value == 51)
    }

    // MARK: Found on the way

    /// Through a card that is disabled neither a finger nor the dial nor others reach what is in it.
    @Test func whatIsInSomethingDisabledIsDisabled() {
        let card = stage.add(CardModel(CardOptions(title: "Card"))), volume = card.add(volume())
        stage.focus(volume, hold: true)
        card.setEnabled(false)
        #expect(!stage.isHeld && offered.first?.enabled == false && use("volume", .set(3)) == .noEffect)
        stage.turn(1)
        stage.tap(volume)
        #expect(heard.all.isEmpty && !stage.isHeld)
    }

    /// While something is open, nothing under it can have the dial.
    @Test func whatIsCoveredIsNotReached() {
        let volume = stage.add(volume()), keys = stage.add(KeypadModel()), save = stage.add(ButtonModel(ButtonOptions(label: "Save", onPress: { [heard] in heard("save") })))
        let dialog = stage.dialog(DialogOptions(buttons: [DialogButton(label: "Yes")]))
        stage.focus(volume, hold: true)
        stage.tap(save)
        stage.turn(to: keys, stop: 3)
        #expect(stage.focused === dialog.children[0] && !stage.isHeld && heard.all.isEmpty)
        dialog.close()
        let scene = stage.add(SelectModel(SelectOptions(label: "Scene", choices: ["A", "B"])))
        scene.open()
        _ = use("keypad", .focus(2))                // Its list is its own, so the keypad is still offered
        #expect(stage.focused is ListModel && stage.isHeld)
    }

    /// The list of a select goes with it, and never chooses for one that is disabled.
    @Test func aListThatIsOpenGoesWithWhatOpenedIt() {
        let scene = stage.add(SelectModel(SelectOptions(label: "Scene", choices: ["A", "B"], onChange: { [heard] in heard($0) })))
        scene.open()
        scene.setEnabled(false)
        #expect(!stage.isCovered)
        scene.setEnabled(true)
        scene.open()
        scene.remove()
        #expect(!stage.isCovered && heard.all.isEmpty)
    }

    /// Back means what is open, also while something in it is held.
    @Test func backFromOthersClosesWhatIsOpen() {
        let sheet = stage.sheet(SheetOptions(title: "Lamp"))
        sheet.content.add(volume())
        sheet.content.add(ButtonModel(ButtonOptions(label: "Ok")))
        stage.turn(1)
        stage.press()
        #expect(stage.isHeld)
        #expect(use("back", .invoke()) == .done && !stage.isCovered)
    }

    /// An app that keeps an alert open has the last word.
    @Test func anAppCanKeepAnAlert() {
        let alert = stage.add(AlertModel(AlertOptions(title: "Rain", canClose: true)))
        alert.options.onClose = { [weak alert] in alert?.setHidden(false) }
        alert.calls = alert.options
        stage.tap(alert)
        #expect(!alert.isHidden)
    }

    /// What is given as a start is kept to what is possible, as everything after it is.
    @Test func valuesAreInTheirRangeFromTheStart() {
        let range = RangeSliderModel(RangeSliderOptions(low: 90, high: 20, max: 50)), nan = RangeSliderModel(RangeSliderOptions(low: .nan, high: .infinity))
        #expect(range.low == 50 && range.high == 50 && nan.low == 0 && nan.high == 100)
        #expect(WheelModel(WheelOptions(items: ["A", "B"], chosen: 7)).chosen == 1 && WheelModel(WheelOptions(items: ["A", "B"], chosen: -3)).chosen == 0)
        #expect(ProgressModel(ProgressOptions(value: 7)).value == 1 && ProgressRingModel(ProgressRingOptions(value: .nan)).value == 0)
        #expect(StepsModel(StepsOptions(steps: ["A"], now: 9)).now == 1)
        #expect(NowPlayingModel(NowPlayingOptions(seconds: 10, at: 99)).at == 10)
    }
}

#if os(macOS)
/// The same for views: what the app says is so.
@MainActor @Suite struct FindingsInViewsTests {
    @MainActor @Observable final class App {
        var value = 5.0
        var drawn = 0
        var words = ["One", "Two"]
        var minutes = 3
        var playing = false
        var open = false
        var most = 100.0
        var page = 0
    }

    private let app = App()
    private let heard = Heard()

    private func show(@ViewBuilder _ content: @escaping () -> some View) async throws -> Shown {
        let shown = Shown(size: CGSize(width: 390, height: 600)) { Drawn(app: app, content: content) }
        try await shown.until("it is there") { !shown.stage.all.isEmpty }
        return shown
    }

    /// Draws again whenever the app asks for it.
    struct Drawn<Content: View>: View {
        let app: App
        @ViewBuilder let content: () -> Content
        var body: some View {
            let _ = app.drawn
            ArxPage { content() }
        }
    }

    private func value(_ shown: Shown, _ id: String = "v") -> Double? { shown.stage.registry.list().first { $0.id == id }?.value }
    private func rows(_ shown: Shown, _ id: String) -> [String] { shown.stage.registry.list().first { $0.id == id }?.items.map(\.label) ?? [] }

    /// G, 8
    @Test func aValuePassedInAgainIsSo() async throws {
        let shown = try await show { ArxSlider(label: "V", value: 5, max: 10) }
        #expect(shown.stage.registry.operate("v", .set(8)) == .done)
        app.drawn += 1
        try await shown.until("it is what the app says") { value(shown) == 5 }
    }

    /// G2, 8
    @Test func anAppThatLimitsAValue() async throws {
        let app = app
        let shown = try await show {
            ArxSlider(label: "V", value: app.value, max: 10, onChange: { app.value = min($0, 5) })
            ArxSlider(label: "B", value: Binding { app.value } set: { app.value = min($0, 5) }, max: 10)
        }
        for id in ["v", "b"] {
            #expect(shown.stage.registry.operate(id, .set(8)) == .done)
            try await shown.until("\(id) shows what the app has") { value(shown, id) == 5 }
            #expect(shown.stage.registry.operate(id, .set(3)) == .done && app.value == 3)
            try await shown.until("both follow") { value(shown, "v") == 3 && value(shown, "b") == 3 }
            app.value = 5
            try await shown.until("both follow back") { value(shown, "v") == 5 && value(shown, "b") == 5 }
        }
    }

    /// 8: also when it was the range that kept it from being so.
    @Test func aValueComesBackWithItsRange() async throws {
        let app = app, shown = try await show { ArxSlider(label: "V", value: .constant(50), max: app.most) }
        app.most = 30
        try await shown.until("it is kept in the range") { value(shown) == 30 }
        app.most = 100
        try await shown.until("it is what the app says") { value(shown) == 50 }
    }

    /// 8: a component that wasn't told a value has its own, also when the app draws again.
    @Test func whatIsLeftOutIsTheComponentsOwn() async throws {
        let shown = try await show { ArxSlider(label: "V", max: 10) }
        #expect(shown.stage.registry.operate("v", .set(8)) == .done)
        app.drawn += 1
        try await shown.settle()
        #expect(value(shown) == 8)
    }

    /// 8: music, whose buttons are in another record.
    @Test func anAppThatDoesNotPlay() async throws {
        let app = app
        let shown = try await show {
            ArxNowPlaying(title: "A", seconds: 10, at: .constant(2), transport: TransportOptions(playing: app.playing, onPlay: { _ in heard("\(app.minutes)") }))
        }
        app.drawn += 1
        try await shown.settle()
        #expect(shown.stage.registry.operate("player-play", .flip(on: true)) == .done && heard.all == ["3"])
        try await shown.until("it still stands") { shown.stage.registry.list().first { $0.id == "player-play" }?.on == false }
    }

    /// 8: a page that the app holds is the one that shows.
    @Test func aCarouselThatIsHeld() async throws {
        let shown = try await show {
            ArxCarousel(label: "Rooms", chosen: .constant(0)) { ForEach(0..<3, id: \.self) { ArxCarouselPage("P\($0)") { ArxText(text: "Room") } } }
        }
        let rooms = try #require(shown.stage.component("rooms") as? CarouselModel)
        rooms.went(to: 2)
        try await shown.until("it goes back") { rooms.now == 0 }
    }

    /// 8: a dialog that the app keeps open is open.
    @Test func aDialogThatTheAppKeeps() async throws {
        let shown = try await show { ArxButton(label: "Ask").arxDialog(isPresented: .constant(true), DialogOptions(title: "Sure?", buttons: [DialogButton(label: "Yes")])) }
        try await shown.until("it is open") { shown.stage.isCovered }
        #expect(shown.stage.back())
        try await shown.until("it is open again") { shown.stage.isCovered }
    }

    /// GG and GG2, 9
    @Test func rowsFollowTheData() async throws {
        let app = app
        let shown = try await show {
            ArxWheel(label: "Size", count: app.words.count, item: { [words = app.words] in words[$0] })
        }
        let list = Shown(size: CGSize(width: 390, height: 600)) { Songs(app: app) }
        try await list.until("the list is there") { rows(list, "songs") == ["One", "Two"] }
        try await list.settle()
        var told = 0
        list.stage.registry.onChange { told += 1 }
        let before = (list.stage.registry.seq, shown.stage.registry.seq)
        app.words = ["Three", "Four"]
        try await list.until("it was told") { told > 0 }
        #expect(rows(list, "songs") == ["Three", "Four"] && list.stage.registry.seq > before.0)
        try await shown.until("so was the wheel") { shown.stage.registry.seq > before.1 }
        #expect(rows(shown, "size") == ["Three", "Four"])
    }

    struct Songs: View {
        let app: App
        var body: some View { ArxList(title: "Songs", count: app.words.count, item: { [words = app.words] in ListItem(label: words.indices.contains($0) ? words[$0] : "") }) }
    }

    /// 9: what is in a sheet is given as a function, too.
    @Test func whatIsOpenFollowsTheData() async throws {
        let app = app
        let shown = try await show {
            ArxButton(label: "Lamp").arxSheet(isPresented: Bindable(app).open) { [minutes = app.minutes] in ArxSlider(label: "Left \(minutes)", id: "left") }
            ArxButton(label: "Ask").arxDialog(isPresented: .constant(false), DialogOptions())
        }
        app.open = true
        try await shown.until("it is open") { shown.stage.registry.list().first?.label == "Left 3" }
        app.minutes = 2
        try await shown.until("it says the new one") { shown.stage.registry.list().first?.label == "Left 2" }
    }

    /// 9: a function is another one each time, also when nothing else is.
    @Test func whatIsCalledIsWhatWasGivenLast() async throws {
        struct Counting: View {
            let app: App, heard: Heard
            var body: some View {
                ArxPage {
                    ArxButton(label: "Tell", onPress: { [minutes = app.minutes, heard] in heard(minutes) })
                    ArxCalendar(date: ArxDate(year: 2026, month: 12, day: 22), marked: { [minutes = app.minutes, heard] _ in heard("mark \(minutes)"); return false })
                }
            }
        }
        let shown = Shown(size: CGSize(width: 390, height: 600)) { Counting(app: app, heard: heard) }
        try await shown.until("it is there") { heard.all.contains("mark 3") }
        heard.all = []
        app.minutes = 4
        try await shown.until("the days are asked again") { heard.all.contains("mark 4") }
        heard.all = []
        #expect(shown.stage.registry.operate("tell", .invoke()) == .done && heard.all == ["4"])
    }

    /// F2, 6
    @Test func anotherPageOfViewsHasAnotherKey() async throws {
        struct Pages: View {
            let app: App
            var body: some View { ArxButton(label: "Delete").id(app.page) }
        }
        let shown = Shown(size: CGSize(width: 390, height: 600)) { Pages(app: app) }
        try await shown.until("it is there") { shown.stage.registry.list().count == 1 }
        let before = shown.stage.registry.contexts[0].key
        app.page = 1
        try await shown.until("it is another page") { shown.stage.registry.list().count == 1 && shown.stage.registry.contexts[0].key != before }
    }

    /// 6 and 12, through a window: the name of the page, and the keys of a keyboard.
    @Test func aStageViewPassesItsPageAndItsKeys() async throws {
        struct Named: View {
            let app: App, stage: Stage
            var body: some View { StageView(stage, page: app.page == 0 ? "a" : "b") { ArxPage { ArxSlider(label: "V"); ArxButton(label: "Ok") } } }
        }
        let stage = Stage(), host = NSHostingView(rootView: Named(app: app, stage: stage).frame(width: 300, height: 300))
        host.frame = CGRect(x: 0, y: 0, width: 300, height: 300)
        let window = UnseenWindow(host)
        func until(_ so: () -> Bool) async throws -> Bool {
            for _ in 0..<200 where !so() {
                host.layoutSubtreeIfNeeded()
                try await Task.sleep(for: .milliseconds(5))
            }
            return so()
        }
        #expect(try await until { stage.registry.list().count == 2 && stage.page == "a" })
        let key = stage.registry.contexts[0].key
        #expect(key == "main#0")
        func press(_ code: UInt16, _ text: String, again: Bool = false) {
            for type in again ? [NSEvent.EventType.keyDown] : [.keyDown, .keyUp] {
                let event = NSEvent.keyEvent(with: type, location: .zero, modifierFlags: [], timestamp: 0, windowNumber: window.windowNumber, context: nil,
                                             characters: text, charactersIgnoringModifiers: text, isARepeat: again, keyCode: code)
                if let event { window.sendEvent(event) }
            }
        }
        let right = "\u{F703}", up = "\u{F700}", down = "\u{F701}"
        press(124, right)
        #expect(try await until { stage.focused?.id == "v" })
        press(36, "\r")
        #expect(try await until { stage.isHeld })
        press(36, "\r", again: true)                // It is still down, which isn't another press
        press(126, up)
        press(124, right)
        #expect(try await until { stage.registry.list().first?.value == 2 } && stage.isHeld)
        press(125, down)
        #expect(try await until { stage.registry.list().first?.value == 1 })
        press(53, "\u{1B}")
        #expect(try await until { !stage.isHeld })
        app.page = 1
        #expect(try await until { stage.page == "b" && stage.registry.contexts[0].key != key })
    }
}
#endif
