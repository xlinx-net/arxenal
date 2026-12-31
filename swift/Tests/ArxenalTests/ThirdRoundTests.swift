import ArxenalMath
import SwiftUI
import Testing
@testable import Arxenal

/// The decisions 28 to 39 of ../docs/catalogue-round-2.md where a case of the catalogue isn't enough.
@MainActor @Suite struct ThirdRoundTests {
    let stage = Stage()
    let heard = Heard()

    private func use(_ id: String, _ operation: ArxOperation) -> Outcome { stage.registry.operate(id, operation) }
    private func one(_ id: String) -> Affordance? { stage.registry.list().first { $0.id == id } }

    // MARK: 28

    /// Also a wheel whose values are asked for, one that goes around, and one that was empty in between.
    @Test func aWheelStaysOnItsValue() {
        var all = ["S", "M", "L"]
        func options() -> WheelOptions { WheelOptions(label: "Size", count: all.count, item: { [all] in all.indices.contains($0) ? all[$0] : "" }, chosen: 1) }
        let size = stage.add(WheelModel(options()))
        size.look()
        var key = stage.registry.key
        all = ["XS", "S", "M", "L"]
        size.take(options())
        size.look()
        #expect(size.chosen == 2 && stage.registry.key == key)
        all = ["XS", "S", "XL", "L"]            // As many, and another one in the middle
        size.take(options())
        size.look()
        #expect(size.chosen == 2 && stage.registry.key != key)
        key = stage.registry.key
        all = ["XS"]
        size.take(options())
        size.look()
        #expect(size.chosen == 0 && stage.registry.key != key)

        let brew = stage.add(WheelModel(WheelOptions(label: "Brew", items: ["Filter", "Lungo", "Mocha"], chosen: 0, loops: true, onChange: { [heard] in heard($0) })))
        brew.turned(-2)
        #expect(brew.chosen == 1 && heard.all == ["1"])
        brew.setItems(["Decaf", "Filter", "Lungo", "Mocha"])
        #expect(brew.chosen == 2 && heard.all == ["1"])
        brew.setItems([])
        brew.setItems(["Lungo", "Filter"])
        #expect(brew.chosen == 0 && brew.affordances[0].items.map(\.id) == ["lungo", "filter"])
    }

    @Test func whatWasSaidBeforeThereWereAnyCountsOnce() {
        let late = stage.add(TabsModel(TabsOptions(label: "View", chosen: 2)))
        late.setChoices(["A", "B", "C"])
        #expect(late.chosen == 2)
        late.setChoices([])
        late.setChoices(["A", "B", "C"])        // It was said for the first ones
        #expect(late.chosen == -1)
        late.setChoices([])
        late.take(TabsOptions(label: "View", chosen: 1))
        late.setChoices(["A", "B"])
        #expect(late.chosen == 1)
        let theme = stage.add(SelectModel(SelectOptions(label: "Theme", chosen: 5)))
        theme.setChoices(["A"])
        #expect(theme.chosen == -1)
        let paint = stage.add(SwatchesModel(SwatchesOptions(label: "Paint", value: "#fff")))
        paint.setColors([Swatch(color: "#000"), Swatch(color: "#ffffff")])
        #expect(paint.value == "#ffffff")
    }

    /// The ring of a menu is of what there is now as well.
    @Test func whatIsOpenFollowsWhatThereIs() throws {
        func options(_ all: [String]) -> MenuOptions { MenuOptions(label: "Do", items: all.map { MenuItem(label: $0) }, radial: true) }
        let menu = stage.add(MenuModel(options(["Copy", "Send"])))
        menu.open()
        #expect(stage.component("do-options-ring") != nil)
        stage.turn(1)
        stage.turn(1)
        menu.take(options(["Print", "Copy", "Send"]))
        #expect(stage.focused?.id == "do-options-ring" && stage.focusedStop == 2)
        menu.take(options([]))
        #expect(!stage.isCovered)
    }

    // MARK: 30 and 31

    @Test func aCodeIsKeptByTheApp() {
        let code = stage.add(CodeFieldModel(CodeFieldOptions(label: "Code", value: "40", digits: 4, onChange: { [heard] in heard("\($0) \($1)") }, onDone: { [heard] in heard("done \($0)") })))
        #expect(code.entered == "40" && code.value.isEmpty && !code.isValid && code.whyNot()?.id == "incomplete" && !code.isWrong)
        code.wrong("Try again")
        code.agree(with: CodeFieldOptions(value: ""), on: ["value"])
        #expect(code.aside == "Try again")                      // The app says nothing new
        stage.turn(1)
        for letter in "4071" { #expect(stage.typed(letter)) }
        #expect(heard.all == ["4 false", "40 false", "407 false", "4071 true", "done 4071"] && code.value == "4071" && code.isValid)
        #expect(!code.setValue("40") && code.value == "4071")       // Half of one is only the app's to say with the option
    }

    /// The parts of an address say nothing of it, as the whole does.
    @Test func whatAFormSaysIsSaidOnce() {
        stage.add(Ipv4FieldModel(Ipv4FieldOptions(label: "Router", value: "10.0.0.1", changed: true, now: "10.0.0.2")))
        #expect(one("router")?.changed == true && one("router-part-1")?.changed == false && one("router-part-1")?.now.isEmpty == true)
        stage.add(NumberModel(NumberOptions(label: "Servings", value: 4)))
        var told = 0
        stage.registry.onChange { told += 1 }
        let seq = stage.registry.seq
        (stage.component("servings") as? NumberModel)?.setNow("6")
        #expect(stage.registry.seq > seq && stage.registry.more["servings"]?["now"] == "6")
    }

    // MARK: 35

    @Test func noPageHasAKeyTwice() {
        for layout in KeyLayout.allCases {
            for page in KeyPage.allCases {
                for shape in KeyShape.allCases {
                    let ids = Key.rows(layout, page, shape).flatMap { $0 }.map(\.id)
                    #expect(Set(ids).count == ids.count, "\(layout) \(page) \(shape)")
                }
                let ids = KeyboardModel(KeyboardOptions(layout: layout, page: page)).affordances[0].items.map(\.id)
                #expect(Set(ids).count == ids.count)
            }
        }
    }

    // MARK: 36 and 39

    /// What is refused changes nothing and calls nothing, and the field says why until something else happens there.
    @Test func whatIsPastedIsTakenWholeOrNotAtAll() {
        let address = stage.add(Ipv4FieldModel(Ipv4FieldOptions(label: "Router", value: "1.2.3.4", onChange: { [heard] text, _ in heard(text) })))
        let port = stage.add(PortFieldModel(PortFieldOptions(label: "Port", value: 80, onChange: { [heard] in heard($0) }))), paint = stage.add(ColorFieldModel(ColorFieldOptions(label: "Paint", value: "#123456", onChange: { [heard] text, _ in heard(text) })))
        stage.turn(to: address, stop: 1)
        #expect(stage.pasted("1.2.3.4/24") && address.value == "1.2.3.4" && address.refused?.id == "not_ipv4" && stage.focusedStop == 1)
        #expect(address.aside == "Not an IPv4 address" && address.isWrong && address.isValid && address.whyNot() == nil && one("router")?.whyNot == nil)
        #expect(stage.pasted("  "))             // Nothing was pasted
        #expect(address.refused != nil)
        stage.turn(to: port)
        #expect(address.refused == nil)         // The dial went on
        _ = stage.pasted("70000")
        #expect(port.value == 80 && port.refused?.id == "not_a_port")
        port.agree(with: PortFieldOptions(value: 80), on: ["value"])
        #expect(port.refused != nil)            // The same again is no news
        port.agree(with: PortFieldOptions(value: 443), on: ["value"])
        #expect(port.refused == nil && port.value == 443)
        _ = stage.pasted("x")
        stage.press()
        stage.turn(1)
        #expect(port.refused == nil)
        stage.turn(to: paint)
        _ = stage.pasted("red")
        #expect(paint.value == "#123456" && paint.refused?.id == "not_a_color")
        heard.all = []
        _ = stage.pasted("\n#FA0\t")
        #expect(paint.value == "#ffaa00" && paint.refused == nil && heard.all == ["#ffaa00"])
        paint.setEnabled(false)
        paint.paste("#000")
        #expect(paint.value == "#ffaa00")
        stage.turn(to: port)
        #expect(stage.typed("9") && port.value == 9 && !stage.typed("\u{1B}"))
    }

    /// Nobody hears what was wrong with a password but the person.
    @Test func aRefusedPasswordStaysASecret() {
        let secret = stage.add(SecretFieldModel(SecretFieldOptions(label: "Password", value: "ab", maxLength: 4)))
        stage.turn(to: secret, stop: 2)
        _ = stage.pasted("hunter2")
        #expect(secret.value == "ab" && secret.refused?.id == "too_long" && !json(stage.registry.document(.init(app: "a"))).contains("hunter"))
        _ = stage.pasted("cd")
        #expect(secret.value == "abcd" && secret.refused == nil && !json(.object(stage.registry.more.mapValues { .object($0) })).contains("abcd"))
    }

    /// While the kit's keys are there a real keyboard writes into the line above them.
    @Test func aRealKeyboardTypesAboveTheKeys() {
        stage.keyboard = .arx
        let name = stage.add(TextFieldModel(TextFieldOptions(label: "Name", value: "Ad", maxLength: 6))), code = stage.add(CodeFieldModel(CodeFieldOptions(label: "Code", digits: 3, onDone: { [heard] in heard($0) })))
        name.type()
        #expect(stage.typed("a") && stage.pasted(" Lov") && name.value == "AdaLov" && stage.pasted("e") && name.value == "AdaLov" && name.keys.isRefused && name.typedNote == "Too long")
        #expect(stage.typed("\u{7F}") && name.value == "AdaLo" && !name.keys.isRefused && stage.back())
        code.openKeys(at: 0)
        #expect(stage.pasted("12") && code.entered.isEmpty && code.typedNote == "Not complete" && stage.pasted("123") && heard.all == ["123"] && !stage.isCovered)
    }

    /// The text field of the system says nothing of where a text came from. What can't be in it is refused whole, and never cut off.
    @Test func whatComesAtOnceFromTheSystemIsNotCutOff() {
        let name = stage.add(TextFieldModel(TextFieldOptions(label: "Name", value: "ab", maxLength: 5, validate: { $0.count > 3 ? Verdict() : Verdict(valid: false) }))), host = stage.add(HostFieldModel(HostFieldOptions(label: "Host", value: "nas")))
        name.typedAll("abcdefg")
        #expect(name.value == "ab" && name.refused?.id == "too_long")
        name.typedAll("abcd\u{0}")
        #expect(name.value == "ab" && name.refused?.id == "not_text")
        name.typedAll("abc")
        #expect(name.value == "abc" && name.refused == nil)
        name.typedAll("xy")                      // Somebody may speak it, and go on
        #expect(name.value == "xy" && !name.isValid)
        host.typedAll("http://nas")
        #expect(host.value == "nas" && host.refused?.id == "not_a_host")
        host.typedAll("NAS.home")
        #expect(host.value == "nas.home")
        host.typedAll("nas.home.")
        #expect(host.value == "nas.home." && !host.isValid)      // One letter was typed
    }
}

#if os(macOS)
/// The same drawn in a window that nobody sees.
@MainActor @Suite struct ThirdRoundInViewsTests {
    @MainActor @Observable final class App {
        var code = "40"
        var choices = [Choice(label: "Slate"), Choice(label: "Sand")]
        var chosen = 1
        var changed = false
        var now = ""
        var address = "1.2.3.4"
    }

    private let app = App()

    @Test func halfACodeIsBound() async throws {
        struct Screen: View {
            @Bindable var app: App
            var body: some View { ArxPage { ArxCodeField(label: "Code", value: $app.code, digits: 4) } }
        }
        let shown = Shown(size: CGSize(width: 390, height: 300)) { Screen(app: app) }
        try await shown.until("it is there") { shown.stage.component("code") != nil }
        let code = try #require(shown.stage.component("code") as? CodeFieldModel)
        #expect(code.entered == "40")
        shown.stage.turn(to: code, stop: 3)
        shown.stage.press()
        shown.stage.turn(1)
        #expect(app.code == "40-0")
        app.code = ""
        try await shown.until("it follows") { code.entered.isEmpty }
    }

    /// The keys of a keyboard that is there go into the parts of what the dial is on, and not into a keypad beside it.
    @Test func aKeyboardTypesIntoParts() async throws {
        struct Screen: View {
            @Bindable var app: App
            var body: some View { ArxPage { ArxIpv4Field(label: "Router", value: $app.address); ArxKeypad(label: "Pad") } }
        }
        let shown = Shown(size: CGSize(width: 390, height: 700)) { Screen(app: app) }
        try await shown.until("it is there") { shown.stage.component("pad") != nil }
        try await shown.settle()
        shown.stage.turn(1)
        shown.type("10.0.0.77")
        try await shown.until("it is typed") { app.address == "10.0.0.77" }
        shown.type("\u{7F}")
        try await shown.until("a digit is gone") { app.address == "10.0.0.7" }
        #expect((shown.stage.component("pad") as? KeypadModel)?.entered.isEmpty == true)
    }

    /// The dot and the line come and go without the control being another one, and the line takes room.
    @Test func whatWasNotSentIsMarked() async throws {
        struct Screen: View {
            @Bindable var app: App
            var body: some View { ArxPage { ArxSelect(label: "Theme", choices: app.choices, chosen: $app.chosen, changed: app.changed, now: app.now); ArxButton(label: "Below") } }
        }
        let shown = Shown(size: CGSize(width: 390, height: 500)) { Screen(app: app) }
        try await shown.until("it is drawn") { shown.stage.component("below")?.frame != nil }
        let theme = try #require(shown.stage.component("theme") as? SelectModel), before = shown.stage.component("below")?.frame?.minY ?? 0
        shown.stage.turn(1)
        (app.changed, app.now) = (true, "Slate")
        try await shown.until("there is a line") { (shown.stage.component("below")?.frame?.minY ?? 0) > before + 10 }
        #expect(shown.stage.component("theme") === theme && shown.stage.focused === theme && theme.isChanged)
        app.choices = [Choice(label: "Ink")] + app.choices
        app.chosen = 2
        try await shown.until("it follows") { theme.chosen == 2 }
        (app.changed, app.now) = (false, "")
        try await shown.until("it is gone") { (shown.stage.component("below")?.frame?.minY ?? 0) == before }
    }

    @Test func theFormOfTheGallery() async throws {
        let shown = Shown(size: CGSize(width: 390, height: 900)) { Specimen("form") }
        try await shown.until("it is there") { shown.stage.component("save") != nil }
        let more = shown.stage.registry.more
        #expect(more["night-mode"]?["changed"] == true && more["pump"] == nil && more["level"]?["now"] == "55%" && more["mode"]?["now"] == "Heat" && more["broker"]?["why_not"] == "not_a_host" && more["code"]?["why_not"] == "incomplete")
        #expect(shown.stage.registry.operate("save", .invoke()) == .done)
        try await shown.until("nothing is left to send") { shown.stage.registry.list().first { $0.id == "save" }?.enabled == false }
        #expect(shown.stage.registry.more.values.allSatisfy { $0["changed"] == nil && $0["now"] == nil })
    }
}

/// The text field of the system, one after the other: an app has the system's text input once, so two windows that want it at the same time take it from
/// each other.
@MainActor @Suite(.serialized) struct SystemKeyboardTests {
    private let heard = Heard()

    /// The text field of the system, with the keys of a keyboard: what is typed counts at once, and Return says that it is done.
    @Test func typingWithTheSystem() async throws {
        await TheKeys.take()
        defer { TheKeys.give() }
        let shown = Shown(size: CGSize(width: 390, height: 300)) {
            ArxPage {
                ArxTextField(TextFieldOptions(label: "Name", onChange: { heard($0) }, onDone: { heard("done \($0)") }))
                ArxCodeField(CodeFieldOptions(label: "Code", digits: 2, onDone: { heard("code \($0)") }))
            }
        }
        try await shown.until("it is there") { shown.stage.component("code") != nil }
        try await shown.settle()
        let name = try #require(shown.stage.component("name") as? TextFieldModel), code = try #require(shown.stage.component("code") as? CodeFieldModel)
        #expect(shown.stage.typesWithSystem)
        name.type()
        try await shown.until("the field has the keys") { name.typing }
        #expect(!shown.stage.isCovered && shown.stage.focused === name)
        shown.type("Ab")
        try await shown.until("the letters are there") { name.value == "Ab" }
        shown.type("\r")
        try await shown.until("it is done") { heard.all.last == "done Ab" && !name.typing }
        code.openKeys(at: 0)
        try await shown.until("the code has the keys") { code.isTyping }
        shown.type("4x2")
        try await shown.until("the code is done") { heard.all.last == "code 42" }
    }

    /// The place for another tag is a text field of the system as well.
    @Test func tagsAreTypedWithTheSystem() async throws {
        await TheKeys.take()
        defer { TheKeys.give() }
        let state = FourthRoundTests.State()
        struct Genres: View {
            @Bindable var state: FourthRoundTests.State
            var body: some View { ArxPage { ArxTagField(label: "Genres", tags: $state.tags) } }
        }
        let shown = Shown(size: CGSize(width: 390, height: 300)) { Genres(state: state) }, stage = shown.stage
        try await shown.until("it is there") { stage.component("genres")?.frame != nil }
        try await shown.settle()
        let field = try #require(stage.component("genres") as? TagFieldModel)
        stage.tap(field, stop: 1)
        try await shown.until("the field has the keys") { field.isTyping }
        shown.type("Dub,")
        try await shown.until("a comma adds it") { state.tags == ["Jazz", "Dub"] }
        shown.type("Ska")
        try await shown.until("the letters are there") { field.draft == "Ska" }
        shown.type("\r")
        try await shown.until("it is done") { state.tags == ["Jazz", "Dub", "Ska"] && !field.isTyping && field.draft.isEmpty }
    }

    /// What the field refuses isn't left standing there either.
    @Test func theFieldOfTheSystemShowsWhatIsKept() async throws {
        await TheKeys.take()
        defer { TheKeys.give() }
        let shown = Shown(size: CGSize(width: 390, height: 300)) { ArxPage { ArxTextField(TextFieldOptions(label: "Name", value: "ab", maxLength: 4)) } }
        try await shown.until("it is there") { shown.stage.component("name") != nil }
        try await shown.settle()
        let name = try #require(shown.stage.component("name") as? TextFieldModel)
        name.type()
        try await shown.until("the field has the keys") { name.typing }
        let editor = try #require(shown.window.firstResponder as? NSTextView)
        editor.selectedRange = NSRange(location: 2, length: 0)
        editor.insertText("cdef", replacementRange: NSRange(location: 2, length: 0))
        try await shown.until("it says why") { name.refused?.id == "too_long" }
        try await shown.until("it shows what is in it") { editor.string == "ab" }
        #expect(name.value == "ab")
        editor.insertText("cd", replacementRange: NSRange(location: 2, length: 0))
        try await shown.until("it is taken") { name.value == "abcd" && name.refused == nil }
    }
}
#endif
