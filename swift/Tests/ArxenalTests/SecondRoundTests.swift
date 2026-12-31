import SwiftUI
import Testing
@testable import Arxenal

/// The decisions 16 to 27 of ../docs/catalogue-round-2.md where a case of the catalogue isn't enough, and the same kind of fault elsewhere. S1 to S6 are the
/// tests of ../docs/review/web-second.test.tsx.
@MainActor @Suite struct SecondRoundTests {
    let stage = Stage()
    let heard = Heard()

    private func use(_ id: String, _ operation: ArxOperation) -> Outcome { stage.registry.operate(id, operation) }
    private func one(_ id: String) -> Affordance? { stage.registry.list().first { $0.id == id } }

    /// S1, 22
    @Test func aPauseThatComesLateDoesNotPlay() throws {
        let player = stage.add(TransportModel(TransportOptions(playing: true, onPlay: { [heard] in heard($0) })))
        let seen = try #require(one("player-play")), key = stage.registry.key
        #expect(seen.kind == .toggle && seen.label == "Play" && seen.on && seen.primary)
        player.setPlaying(false)                                // It ended by itself
        #expect(stage.registry.operate(seen.id, .invoke(), in: key) == .unsupported && stage.registry.operate(seen.id, .flip(on: false), in: key) == .done)
        #expect(heard.all.isEmpty && !player.isPlaying)
    }

    /// S2, 24, and what else tells two values
    @Test func whatNobodyTouchedIsToldAsItWas() {
        stage.add(TimePickerModel(TimePickerOptions(label: "Wake", hour: 7, minute: 57, step: 5, onChange: { [heard] in heard("\($0):\($1)") })))
        #expect(use("wake-hour", .nudge(1)) == .done && heard.all == ["8:57"])
        heard.all = []
        stage.add(RangeSliderModel(RangeSliderOptions(label: "Heat", low: 19.3, high: 23.7, min: 10, max: 30, onChange: { [heard] in heard("\($0) \($1)") })))
        #expect(use("heat-high", .nudge(1)) == .done && use("heat-low", .nudge(-1)) == .done && heard.all == ["19.3 25.0", "18.0 25.0"])
        heard.all = []
        // The parts of a colour stay as fine as the colour had them, so there and back is the same colour
        let glow = stage.add(ChannelsModel(ChannelsOptions(label: "Glow", value: "#3d9bff", space: .hsv, onChange: { [heard] text, _ in heard(text) })))
        #expect(use("glow-value", .nudge(-1)) == .done && use("glow-value", .nudge(1)) == .done && glow.value == "#3d9bff")
        let accent = stage.add(ColorPickerModel(ColorPickerOptions(label: "Accent", saturation: 50, alpha: 50)))
        accent.setRGBA(0x3D9BFF81)
        #expect(use("accent-light", .nudge(-1)) == .done && use("accent-light", .nudge(1)) == .done && accent.rgba & 0xFF == 0x81)
    }

    /// S3, 25
    @Test func whatWasClosedComesBackWhenItSaysSomethingElse() {
        let alert = stage.add(AlertModel(AlertOptions(title: "No network", canClose: true)))
        stage.tap(alert)
        #expect(alert.isHidden)
        alert.take(AlertOptions(title: "No network", canClose: true))
        #expect(alert.isHidden)
        alert.take(AlertOptions(title: "Disk full", canClose: true))
        #expect(!alert.isHidden && one(alert.id)?.label == "Close Disk full")
        stage.tap(alert)
        alert.set(title: "Disk full")
        #expect(alert.isHidden)
        alert.set(title: "Disk full", text: "Delete something")
        #expect(!alert.isHidden)
        // One that the app hid stays hidden whatever it says
        alert.setHidden(true)
        alert.set(title: "Else")
        #expect(alert.isHidden)
    }

    /// S4, 26, and whatever else has an end that can move
    @Test func nothingLeavesItsRange() {
        let song = NowPlayingModel(NowPlayingOptions(seconds: 215, at: 215.4))
        #expect(song.at == 215)
        song.take(NowPlayingOptions(seconds: 100, at: 215.4))       // Another song, and nobody said where it is
        #expect(song.at == 100)
        let slider = SliderModel(SliderOptions(value: 90)), pair = RangeSliderModel(RangeSliderOptions(low: 40, high: 90))
        slider.take(SliderOptions(value: 90, max: 50))
        pair.take(RangeSliderOptions(low: 40, high: 90, max: 30))
        #expect(slider.value == 50 && pair.low == 30 && pair.high == 30)
        #expect(AlphaSliderModel(AlphaSliderOptions(value: 140)).value == 100 && AlphaSliderModel(AlphaSliderOptions(value: -3)).value == 0)
        let alpha = AlphaSliderModel()
        alpha.setValue(900)
        #expect(alpha.value == 100 && SignalModel(SignalOptions(share: 7)).share == 1 && SignalModel(SignalOptions(share: .nan)).bars == 0)
        let port = PortFieldModel(PortFieldOptions(value: 70000)), prefix = PrefixFieldModel(PrefixFieldOptions(family: .v6, value: 100))
        prefix.take(PrefixFieldOptions(family: .v4, value: 100))
        #expect(port.value == 80 && prefix.value == 24)
        let colors = ColorPickerModel(ColorPickerOptions(hue: -30, light: 140, saturation: 300, alpha: 900))
        #expect(colors.hue == 330 && colors.light == 100 && colors.alpha == 100)
        let steps = StepsModel(StepsOptions(steps: ["A", "B", "C"], now: 3))
        steps.take(StepsOptions(steps: ["A"], now: 3))
        #expect(steps.now == 1)
        let dots = DotsModel(DotsOptions(count: 4, now: 9))
        #expect(dots.now == 3)
        dots.setCount(2)
        #expect(dots.now == 1)
        let days = CalendarModel(CalendarOptions(date: .day(ArxDate(year: 0, month: 0, day: 0))))
        #expect(days.date == ArxDate(year: 1, month: 1, day: 1) && days.affordances[0].focused == 0)
        let text = TextFieldModel(TextFieldOptions(value: "abcdef", maxLength: 3))
        #expect(text.value == "abc")
    }

    /// S5, 23
    @Test func aListStaysOnItsRow() {
        func options(_ rows: [String]) -> ListOptions { ListOptions(title: "Mail", count: rows.count, item: { ListItem(id: rows[$0], label: rows[$0]) }, onPick: { [heard] in heard(rows[$0]) }) }
        let list = stage.add(ListModel(options(["a", "b", "c"])))
        stage.turn(1)
        #expect(list.now == 1)
        list.take(options(["new", "a", "b", "c"]))
        list.look()
        stage.press()
        #expect(heard.all == ["b"])
        // One that is held too long to ask for all of it does so as well
        let many = (0..<5000).map { "row \($0)" }
        list.take(options(many))
        list.show(3000)
        list.take(options(["x", "y"] + many))
        #expect(list.now == 3002)
    }

    /// 23 everywhere that the dial or what is chosen is on one of several things: by what it is, never by where it was.
    @Test func whatIsChosenAndWhatHasTheFocusAreKnownByWhatTheyAre() {
        func choices(_ all: [String]) -> [Choice] { all.map { Choice(label: $0) } }
        let mode = stage.add(SegmentedModel(SegmentedOptions(label: "Mode", choices: choices(["Heat", "Cool"]), chosen: 1, onChange: { [heard] in heard($0) })))
        stage.turn(to: mode, stop: 1)
        let key = stage.registry.key
        mode.take(SegmentedOptions(label: "Mode", choices: choices(["Off", "Heat", "Cool"]), chosen: 1, onChange: { [heard] in heard($0) }))
        #expect(mode.chosen == 2 && stage.focusedStop == 2 && stage.registry.key == key)
        stage.press()
        #expect(heard.all == ["2"])
        mode.take(SegmentedOptions(label: "Mode", choices: choices(["Off", "Heat", "Dry"]), chosen: 1))
        #expect(mode.chosen == -1 && stage.registry.key != key)         // It is gone, so what was meant for it is refused

        let theme = stage.add(SelectModel(SelectOptions(label: "Theme", choices: choices(["Slate", "Sand"]), chosen: 1)))
        theme.take(SelectOptions(label: "Theme", choices: choices(["Ink", "Slate", "Sand"]), chosen: 1))
        let size = stage.add(WheelModel(WheelOptions(label: "Size", items: ["S", "M"], chosen: 1)))
        size.take(WheelOptions(label: "Size", items: ["XS", "S", "M"], chosen: 1))
        #expect(theme.chosen == 2 && size.chosen == 2)
        func sizes(_ all: [String]) -> WheelOptions { WheelOptions(label: "Width", count: all.count, item: { all.indices.contains($0) ? all[$0] : "" }, chosen: 1) }
        let wide = stage.add(WheelModel(sizes(["S", "M"])))
        wide.look()
        wide.take(sizes(["XS", "S", "M"]))
        wide.look()
        #expect(wide.chosen == 2)

        let paint = stage.add(SwatchesModel(SwatchesOptions(label: "Paint", colors: ["#fff", "#000"].map { Swatch(color: $0) }, remember: 3)))
        paint.use("#112233")
        stage.turn(to: paint, stop: 2)
        paint.use("#445566")                    // Comes before it
        #expect(stage.focusedStop == 3 && paint.chosen == 2)
        paint.take(SwatchesOptions(label: "Paint", colors: ["#f00", "#fff", "#000"].map { Swatch(color: $0) }, remember: 3))
        #expect(stage.focusedStop == 4 && paint.value == "#445566" && paint.remembered == ["#445566", "#112233"])

        let ring = stage.add(RadialModel(RadialOptions(label: "Do", items: [ListItem(label: "A"), ListItem(label: "B")])))
        stage.turn(to: ring, stop: 1)
        ring.take(RadialOptions(label: "Do", items: [ListItem(label: "New"), ListItem(label: "A"), ListItem(label: "B")]))
        #expect(stage.focusedStop == 2)
    }

    /// 23 for the pages of a carousel, which are components of their own.
    @Test func aCarouselStaysOnItsPage() {
        let rooms = stage.add(CarouselModel(CarouselOptions(label: "Rooms", onChange: { [heard] in heard($0) })))
        for name in ["Hall", "Kitchen", "Attic"] { rooms.addPage(name).add(ToggleModel(ToggleOptions(label: name + " light"))) }
        rooms.show(1)
        let key = stage.registry.key
        rooms.children[0].remove()
        #expect(rooms.now == 0 && one("rooms")?.items.map(\.id) == ["kitchen", "attic"] && one("rooms")?.focused == 0 && stage.registry.key == key)
        rooms.children[0].remove()              // The one that shows
        #expect(rooms.now == 0 && stage.registry.key != key && heard.all.isEmpty)
    }

    /// 17, and one that is taken back before it came.
    @Test func aToastWaitsForTheOneThatHasTheFocus() async {
        let clock = SlowClock(), stage = catalogueStage(clock)
        stage.add(ButtonModel(ButtonOptions(label: "Under")))
        stage.toast(ToastOptions(action: "Undo"))
        stage.turn(1)
        stage.turn(1)
        let second = stage.toast(ToastOptions(action: "Open"))
        stage.toast(ToastOptions(action: "Keep"))           // Only the last one waits
        #expect(second.stage == nil && stage.notices.count == 1)
        await clock.pass(.seconds(60))
        #expect(stage.focused?.id == "undo")
        stage.turn(-1)
        #expect(stage.notices.map(\.id) == ["keep"])
        await clock.pass(.seconds(3))
        #expect(stage.notices.count == 1)                   // Its time began when it came
        await clock.pass(.seconds(3))
        #expect(stage.notices.isEmpty)
        stage.toast(ToastOptions(action: "Undo"))
        stage.turn(1)
        stage.toast(ToastOptions(action: "Never")).remove()
        stage.press()
        #expect(stage.notices.isEmpty)
    }

    /// 16 and 7, as another program says it.
    @Test func dataFromOutsideIsCheckedBeforeItDoesAnything() {
        stage.add(ToggleModel(ToggleOptions(label: "Pump", onChange: { [heard] in heard($0) })))
        let bad: [ArxValue] = [["id": "pump", "op": "flip"], ["id": "pump", "op": "flip", "on": 1], ["id": "pump", "op": "flip", "on": "true"], ["id": "pump", "op": "set", "option": "false"],
                               ["id": "pump", "op": "set"], ["id": "pump", "op": "melt"], ["id": "pump"], ["id": "pump", "op": "set", "option": 3]]
        for data in bad { #expect(stage.registry.operate(data) == .badArguments, "\(json(data))") }
        #expect(stage.registry.operate(["op": "flip", "on": true]) == .unknown && stage.registry.operate("pump") == .unknown)
        #expect(stage.registry.operate(["id": "pump", "op": "flip", "on": true, "key": "main#77"]) == .stale && heard.all.isEmpty)
        #expect(stage.registry.operate(["id": "pump", "op": "flip", "on": true, "key": .string(stage.registry.key)]) == .done && heard.all == ["true"])
    }

    /// 21
    @Test func onlyADialThatCannotBePressedIsPressedByATapBeside() {
        let go = stage.add(ButtonModel(ButtonOptions(label: "Go", onPress: { [heard] in heard("go") })))
        stage.turn(1)
        stage.tapBeside()
        #expect(heard.all.isEmpty && !stage.dialTurnsOnly)
        stage.dialTurnsOnly = true
        stage.tapBeside()
        #expect(heard.all == ["go"] && stage.focused === go)
    }

    // MARK: Fields

    /// Nothing that others get or that is printed has a password in it.
    @Test func aPasswordIsNobodysBusiness() {
        let field = stage.add(SecretFieldModel(SecretFieldOptions(label: "Password", value: "hunter2", now: "hunter3")))
        stage.keyboard = .arx
        func everything() -> String {
            var out = json(stage.registry.document(.init(app: "a"))) + json(.object(stage.registry.more.mapValues { .object($0) }))
            out += "\(field.options) \(String(reflecting: field.options)) \(field.pieces(open: true)) \(field.pieces(open: false))"
            dump(field.options, to: &out)
            return out
        }
        #expect(!everything().contains("hunter"))
        #expect(use("password", .write("other")) == .unsupported && use("password", .invoke(option: "other")) == .unsupported && field.value == "hunter2")
        field.type()
        #expect(field.typing && stage.registry.list().map(\.id) == ["back"] && !everything().contains("hunter"))
        #expect(!(stage.scopes.last?.overlay.map(Stage.tree) ?? []).flatMap(\.affordances).contains { $0.label.contains("hunter") })
        #expect(stage.back())
        // The place of the dial is in no document either, as it would say how long it is
        stage.turn(to: field, stop: 3)
        #expect(json(stage.registry.document(.init(app: "a"))) == json(stage.registry.document(.init(app: "a"))) && !everything().contains("hunter"))
    }

    /// The kit's keyboard, from the first key to the last.
    @Test func typingWithTheKeyboardOfTheKit() throws {
        let stage = catalogueStage()
        let name = stage.add(TextFieldModel(TextFieldOptions(label: "Name", value: "Zo\u{EB}", onChange: { [heard] in heard("changed \($0)") }, onDone: { [heard] in heard("done \($0)") }, required: true)))
        name.type()
        #expect(name.typing && stage.registry.contexts.last?.id == "name-keys" && stage.focused?.id == "name-keyboard")
        for key in ["delete", "shift", "E", "space", "b"] { #expect(stage.registry.operate("name-keyboard", .select(option: key)) == .done, "\(key)") }
        #expect(name.value == "ZoE b" && heard.all.last == "changed ZoE b")
        for _ in 0..<5 { stage.registry.operate("name-keyboard", .select(option: "delete")) }
        #expect(name.value.isEmpty && name.whyNot()?.id == "required")
        heard.all = []
        #expect(stage.registry.operate("name-keyboard", .select(option: "done")) == .done && name.typing && heard.all.isEmpty && name.keys.isRefused)      // It says why, and stays
        #expect(stage.registry.operate("name-text", .write("Ada")) == .done && !name.keys.isRefused)
        #expect(stage.registry.operate("name-keyboard", .select(option: "done")) == .done && !name.typing && heard.all == ["changed Ada", "done Ada"])
        // By dial: the caret, and then a letter before it
        name.type()
        let line = try #require(stage.component("name-text"))
        stage.turn(to: line)
        stage.press()
        stage.turn(-2)
        stage.press()
        stage.registry.operate("name-keyboard", .select(option: "x"))
        #expect(name.value == "Axda" && stage.back() && !name.typing)
    }

    @Test func bytesCountOnlyWhenTheyAreAllThere() {
        let stage = catalogueStage(), key = stage.add(HexFieldModel(HexFieldOptions(label: "Key", bytes: 2, value: "a1b2", onChange: { [heard] in heard($0) })))
        key.openKeys(at: 1)
        for letter in ["c", "3", "delete"] { stage.registry.operate("key-keyboard", .select(option: letter)) }
        #expect(key.typed == "a1c" && key.value == "a1b2")
        stage.registry.operate("key-keyboard", .select(option: "done"))
        #expect(key.isTyping && key.value == "a1b2")
        stage.registry.operate("key-keyboard", .select(option: "4"))
        stage.registry.operate("key-keyboard", .select(option: "done"))
        #expect(!key.isTyping && key.value == "a1c4" && heard.all == ["a1c4"])
        key.openKeys(at: 0)
        stage.registry.operate("key-keyboard", .select(option: "0"))
        #expect(stage.back() && key.value == "a1c4")            // Back leaves them as they were
    }

    @Test func aCodeIsDoneWithItsLastDigit() {
        let stage = catalogueStage(), code = stage.add(CodeFieldModel(CodeFieldOptions(label: "Code", digits: 3, onDone: { [heard] in heard($0) })))
        code.openKeys(at: 0)
        for digit in ["1", "2", "3"] { stage.registry.operate("code-keyboard", .select(option: digit)) }
        #expect(!stage.isCovered && code.value == "123" && heard.all == ["123"])
        code.wrong()
        #expect(code.value.isEmpty && code.whyNot()?.id == "not_right" && code.aside == "Not right" && code.isWrong)
        code.paste("Your code is 456")                          // Whole or not at all: nobody guesses which of it is meant
        #expect(code.value.isEmpty && code.refused?.id == "not_a_code")
        code.paste("456")                                       // As the system fills it in from a message
        #expect(code.isFull && code.value == "456" && code.isValid && heard.all == ["123", "456"])
        #expect(stage.registry.operate("code", .write("789")) == .done && heard.all == ["123", "456", "789"])
    }

    /// What only is missing is said quietly, and what is elsewhere only where nothing is wrong.
    @Test func whatFieldsSay() {
        let address = Ipv4FieldModel(Ipv4FieldOptions(label: "Router", value: "8.8.8.8", kind: .private, required: true, now: "10.0.0.1"))
        #expect(address.isWrong && address.aside == "Not private")
        #expect(address.setValue("10.0.0.7") && !address.isWrong && address.aside == "Is 10.0.0.1 now")
        address.clear()
        #expect(!address.isWrong && address.aside == "Is 10.0.0.1 now" && !address.isValid)
        address.setNow("")
        #expect(address.aside == "Required")
        let own = TextFieldModel(TextFieldOptions(value: "abc", validate: { $0 == "ok" ? Verdict() : Verdict(valid: false, why: "Say ok", id: "say_ok") }))
        #expect(own.whyNot() == Reason(id: "say_ok", words: "Say ok") && !own.setValue("no") && own.setValue("ok"))
    }

    /// Whatever the app says is so, also while it is no value that would do.
    @Test func aBoundFieldFollowsWhatWasTypedAlsoWhileItIsWrong() throws {
        let host = stage.add(HostFieldModel(HostFieldOptions(label: "Broker", value: "nas", onChange: { [heard] in heard("\($0) \($1)") })))
        stage.keyboard = .system
        host.typedAll("NAS.")
        #expect(host.value == "nas." && heard.all == ["nas. false"] && host.whyNot()?.id == "not_a_host")
        host.agree(with: HostFieldOptions(value: "nas."), on: ["value"])
        #expect(host.value == "nas." && !host.submitted() && host.keys.isRefused)
        host.agree(with: HostFieldOptions(value: "pi"), on: ["value"])
        #expect(host.value == "pi")
    }

    @Test func disabledWithAReason() {
        let scan = stage.add(ButtonModel(ButtonOptions(label: "Scan", disabled: true, whyDisabled: "The lid is open")))
        #expect(one("scan")?.whyDisabled == "The lid is open" && stage.registry.more["scan"]?["why"] == "The lid is open")
        scan.stand(Standing(disabled: true, why: "Offline"))
        scan.setEnabled(true)
        #expect(!scan.isEnabled && scan.whyDisabled == "Offline")       // What is around it says so still
        scan.stand(Standing())
        #expect(scan.isEnabled && scan.whyDisabled.isEmpty)
        let card = stage.add(CardModel(CardOptions(title: "Card", disabled: true, whyDisabled: "Not now")))
        card.add(ToggleModel(ToggleOptions(label: "In it")))
        #expect(one("in-it")?.whyDisabled == "Not now")
    }
}

#if os(macOS)
/// The same drawn in a window that nobody sees.
@MainActor @Suite struct SecondRoundInViewsTests {
    @MainActor @Observable final class App {
        var title = "No network"
        var rows = ["a", "b", "c"]
        var open = false
        var text = "Zo\u{EB}"
        var address = "10.0.0.1"
        var why = "The lid is open"
        var wanted = "room"
        var secret = "hunter2"
    }

    private let app = App()
    private let heard = Heard()

    /// S3 and S5, 25 and 23
    @Test func whatTheAppSaysReachesAlertsAndLists() async throws {
        struct Screen: View {
            let app: App, heard: Heard
            var body: some View {
                ArxList(title: "Mail", count: app.rows.count, item: { [rows = app.rows] in ListItem(id: rows.indices.contains($0) ? rows[$0] : "", label: "Row") }, onPick: { [rows = app.rows] in heard(rows[$0]) })
                    .overlay { ArxAlert(title: app.title, canClose: true) }
            }
        }
        let shown = Shown(size: CGSize(width: 390, height: 600)) { Screen(app: app, heard: heard) }, stage = shown.stage
        try await shown.until("both are there") { stage.registry.list().count == 2 }
        let alert = try #require(stage.all.compactMap { $0 as? AlertModel }.first), list = try #require(stage.component("mail") as? ListModel)
        stage.tap(alert)
        #expect(alert.isHidden)
        list.show(1)
        app.rows = ["new", "a", "b", "c"]
        try await shown.until("the list is on the same row") { list.now == 2 }
        #expect(stage.registry.operate("mail", .select()) == .done && heard.all == ["b"])
        app.title = "Disk full"
        try await shown.until("the alert is back") { !alert.isHidden }
    }

    /// S6, 27
    @Test func aPageKnowsWhenItGrows() async throws {
        struct Screen: View {
            @Bindable var app: App
            var body: some View {
                ArxPage { ArxAccordion(label: "More", open: $app.open) { ForEach(0..<20, id: \.self) { ArxButton(label: "B\($0)") } } }
            }
        }
        let shown = Shown(size: CGSize(width: 390, height: 300)) { Screen(app: app) }
        try await shown.until("it is there") { shown.stage.component("more") != nil }
        try await shown.settle()
        let page = try #require(shown.stage.all.first as? PageModel)
        #expect(page.end == 0)
        app.open = true
        try await shown.until("it can be scrolled") { page.end > 300 }
        shown.stage.turn(1)
        shown.stage.turn(20)
        #expect(shown.stage.focused?.id == "b19" && page.offset > 300)
        app.open = false
        try await shown.until("it can't any more") { page.end == 0 }
    }

    @Test func fieldsAreBound() async throws {
        struct Screen: View {
            @Bindable var app: App
            var body: some View {
                ArxPage {
                    ArxTextField(label: "Name", value: $app.text)
                    ArxIpv4Field(label: "Address", value: $app.address)
                    ArxSecretField(label: "Password", value: $app.secret)
                    ArxButton(label: "Scan").arxDisabled(!app.why.isEmpty, why: app.why)
                    ArxPortField(label: "Port", value: 80)
                }
            }
        }
        let shown = Shown(size: CGSize(width: 390, height: 700)) { Screen(app: app) }, all = shown.stage.registry
        try await shown.until("they are there") { all.list().contains { $0.id == "port" } }
        #expect(all.operate("name", .write("Ada")) == .done && app.text == "Ada")
        #expect(all.operate("address-part-4", .set(9)) == .done && app.address == "10.0.0.9")
        app.address = "192.168.1.1"
        try await shown.until("it follows") { all.list().first { $0.id == "address" }?.label == "Address: 192.168.1.1" }
        #expect(all.operate("port", .set(90)) == .done)
        try await shown.until("a value that nobody follows goes back") { all.list().first { $0.id == "port" }?.value == 80 }
        #expect(all.list().first { $0.id == "scan" }?.whyDisabled == "The lid is open")
        app.why = ""
        try await shown.until("it can be used") { all.list().first { $0.id == "scan" }?.enabled == true }
        app.secret = ""
        try await shown.until("the password follows") { all.list().first { $0.id == "password" }?.label == "Password: not set" }
    }

    /// A list and the field that searches it by its id, whichever comes first.
    @Test func aFieldSearchesAListOfViews() async throws {
        struct Screen: View {
            @Bindable var app: App
            var body: some View {
                ZStack {
                    ArxSearchField(label: "Find", value: $app.wanted).searching("rooms")
                    ArxList(title: "Rooms", items: [ListItem(label: "Living room"), ListItem(label: "Garden"), ListItem(label: "Bathroom")])
                }
            }
        }
        let shown = Shown(size: CGSize(width: 390, height: 600)) { Screen(app: app) }
        func labels() -> [String] { shown.stage.registry.list().first { $0.id == "rooms" }?.items.map(\.label) ?? [] }
        try await shown.until("it is narrowed") { labels() == ["Living room", "Bathroom"] }
        app.wanted = "gard"
        try await shown.until("it follows the app") { labels() == ["Garden"] }
        app.wanted = ""
        try await shown.until("all of it is back") { labels().count == 3 }
    }

    /// The digits of a keyboard are those of a keypad, too.
    @Test func aKeypadHearsAKeyboard() async throws {
        let shown = Shown(size: CGSize(width: 390, height: 600)) { ArxPage { ArxKeypad(label: "Code", digits: 3, onDone: { heard($0) }) } }
        try await shown.until("it is there") { shown.stage.component("code") != nil }
        try await shown.settle()
        shown.type("1")
        shown.type("2")
        shown.type("\u{7F}")
        shown.type("3")
        shown.type("4")
        try await shown.until("the code is there") { heard.all == ["134"] }
    }
}

extension Shown {
    /// Presses these keys one after the other, as a keyboard would.
    func type(_ text: String) {
        for letter in text {
            let code: UInt16 = letter == "\r" ? 36 : letter == "\u{7F}" ? 51 : 0
            for kind in [NSEvent.EventType.keyDown, .keyUp] {
                let event = NSEvent.keyEvent(with: kind, location: .zero, modifierFlags: [], timestamp: 0, windowNumber: window.windowNumber, context: nil,
                                             characters: String(letter), charactersIgnoringModifiers: String(letter), isARepeat: false, keyCode: code)
                if let event { window.sendEvent(event) }
            }
        }
    }
}
#endif
