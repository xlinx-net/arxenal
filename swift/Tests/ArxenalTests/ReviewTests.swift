import ArxenalMath
import SwiftUI
import Testing
@testable import Arxenal

/// What reviewers found in the LVGL kit and in the web's (docs/review/lvgl-review-2.md and web-review-3.md), looked for here. Each test says which finding it is about.
@MainActor @Suite struct ReviewTests {
    private let clock = SlowClock()
    private let stage: Stage
    private let heard = Heard()

    init() { stage = catalogueStage(clock) }

    private func fader(_ change: @escaping @MainActor (Double) -> Void) -> FaderModel {
        stage.add(FaderModel(FaderOptions(label: "Bend", min: -2, max: 2, step: 0.1, sprung: true, onChange: change)))
    }

    // MARK: Callbacks that do anything

    /// LVGL 1, web A8: a tap elsewhere lets go of a sprung fader, whose callback opens a dialog. What was tapped is under that by now.
    @Test func whatLettingGoOpensIsOverWhatWasTapped() {
        let one = fader { [stage] value in if value == 0 { stage.dialog(DialogOptions(title: "Back", buttons: [DialogButton(label: "OK")])) } }
        let save = stage.add(ButtonModel(ButtonOptions(label: "Save", onPress: { [heard] in heard("save") })))
        stage.tap(one)
        stage.turn(3)
        #expect(one.value != 0 && one.isHeld)
        stage.tap(save)
        #expect(one.value == 0 && stage.isCovered && heard.all.isEmpty)
        #expect(stage.back())
        stage.tap(save)
        #expect(heard.all == ["save"])
    }

    /// LVGL 2 and 3: the callback takes everything away, or shows another page, while the stage is in the middle of something.
    @Test(arguments: ["tap", "press", "turn", "back", "drag"]) func whatLettingGoTakesAway(_ how: String) {
        let one = fader { [stage] value in
            guard value == 0 else { return }
            stage.newPage()
            stage.scopes[0].roots.forEach { $0.remove() }
        }
        let slider = stage.add(SliderModel(SliderOptions(label: "Level", value: 10, onChange: { [heard] in heard($0) })))
        stage.tap(one)
        stage.turn(3)
        switch how {
        case "tap": stage.tap(slider)
        case "press": stage.press()
        case "turn": one.setEnabled(false)
        case "back": _ = stage.back()
        default: slider.drag(from: 0.1, to: 0.9)
        }
        stage.turn(1)
        #expect(stage.all.isEmpty && stage.focused == nil && !stage.isHeld && heard.all.isEmpty && slider.value == 10)
    }

    /// LVGL 4, web A13: a callback that replaces itself, and a toast whose action shows another one.
    @Test func whatReplacesItselfWhileItRuns() {
        let slider = stage.add(SliderModel(SliderOptions(label: "Level", value: 10)))
        slider.onChange { [heard, weak slider] value in
            slider?.onChange { heard("second \($0)") }
            heard("first \(value)")
        }
        slider.nudge(1)
        slider.nudge(1)
        #expect(heard.all.count == 2 && heard.all[0].hasPrefix("first") && heard.all[1].hasPrefix("second"))
        let toast = stage.toast(ToastOptions(text: "Gone", action: "Undo", ms: 0))
        toast.set(ToastOptions(text: "Gone", action: "Undo", onAction: { [weak toast] in toast?.set(ToastOptions(text: "It is back", ms: 0)) }, ms: 0))
        stage.tap(toast)
        #expect(stage.notices.compactMap { ($0 as? ToastModel)?.options.text } == ["It is back"])
    }

    // MARK: What can't be undone

    private func hold() -> HoldToConfirmModel { stage.add(HoldToConfirmModel(HoldToConfirmOptions(label: "Erase", ms: 1000, onConfirm: { [heard] in heard("done") }))) }

    /// LVGL 6, web A2: something comes over it, or it is hidden or disabled, while a finger or the dial holds it.
    @Test(arguments: ["dialog", "hidden", "disabled", "removed", "page"], [true, false]) func aHoldEndsWithWhatIsOverIt(_ what: String, _ byFinger: Bool) async {
        let one = hold(), other = stage.add(ButtonModel(ButtonOptions(label: "Help")))
        if byFinger { stage.pushByHand(one) } else {
            stage.turn(1)
            stage.pressDown()
        }
        #expect(one.isPushed)
        await clock.pass(.milliseconds(500))
        switch what {
        case "dialog": stage.dialog(DialogOptions(title: "Help"))
        case "hidden": one.setHidden(true)
        case "disabled": one.setEnabled(false)
        case "removed": one.remove()
        default: stage.newPage()
        }
        await clock.pass(.milliseconds(2000))
        stage.pressUp()
        #expect(heard.all.isEmpty && (what == "page" || !one.isPushed) && other.stage != nil)
    }

    /// LVGL 7, web A1: the program was busy. What counts is when both ends of the press were.
    @Test func aShortTapNeverConfirms() async {
        let one = hold()
        stage.turn(1)
        stage.pressDown(at: clock.now)
        let up = clock.now + .milliseconds(80)
        await clock.stall(.milliseconds(1500))
        stage.pressUp(at: up)
        await clock.pass(.milliseconds(100))
        #expect(heard.all.isEmpty && one.refused?.id == "hold_longer")
        // And one that was long enough does, however late anybody hears of it
        stage.pressDown(at: clock.now)
        let late = clock.now + .milliseconds(1001)
        await clock.stall(.milliseconds(3000))
        stage.pressUp(at: late)
        #expect(heard.all == ["done"])
    }

    /// LVGL 9, web A3: what was dragged before it was taken from the finger doesn't count.
    @Test(arguments: ["dialog", "hidden", "disabled"]) func aSlideThatWasInterruptedBeginsAnew(_ what: String) {
        let one = stage.add(SlideToConfirmModel(SlideToConfirmOptions(label: "Cast off", onConfirm: { [heard] in heard("done") })))
        one.drag(to: 0.9)
        #expect(one.at == 0.9)
        switch what {
        case "dialog": stage.dialog(DialogOptions(title: "Help"))
        case "hidden": one.setHidden(true)
        default: one.setEnabled(false)
        }
        #expect(one.at == 0)
        _ = stage.back()
        one.setHidden(false)
        one.setEnabled(true)
        one.drag(to: 1)             // The same finger goes on
        one.dropped(byHand: true)
        #expect(heard.all.isEmpty && one.at == 0)
        one.drag(to: 0.5)
        one.drag(to: 1)
        one.dropped(byHand: true)
        #expect(heard.all == ["done"])
    }

    /// LVGL 8, web A3: a drag under a dialog is over, and the dial is the dialog's.
    @Test func aDragUnderADialogIsOver() {
        let slider = stage.add(SliderModel(SliderOptions(label: "Level", value: 10, onChange: { [heard] in heard($0) })))
        slider.drag(from: 0.1, to: 0.3)
        let before = slider.value
        #expect(before == 30)
        let dialog = stage.dialog(DialogOptions(title: "Help", buttons: [DialogButton(label: "OK")]))
        heard.all = []
        slider.drag(from: 0.1, to: 0.8)
        #expect(slider.value == before && heard.all.isEmpty && stage.focused?.parent === dialog || stage.focused === dialog)
        dialog.close()
        slider.drag(from: 0.1, to: 0.8)
        #expect(slider.value == before)
        slider.dropped()
        slider.drag(from: 0.3, to: 0.4)
        #expect(slider.value > before)
    }

    /// Web B9: who has only an activation is asked once more, and nothing but a second yes does it.
    @Test func anActivationAsksOnceMore() async {
        let one = hold(), other = stage.add(ButtonModel(ButtonOptions(label: "Help")))
        one.askAgain()
        #expect(one.isAsking && heard.all.isEmpty)
        await clock.pass(.seconds(3600))
        #expect(one.isAsking && heard.all.isEmpty)      // No time ends it
        one.sayYes()
        one.sayYes()
        #expect(heard.all == ["done"] && !one.isAsking)
        for what in ["disabled", "hidden", "renamed", "dialog"] {
            one.askAgain()
            #expect(one.isAsking)
            switch what {
            case "disabled": one.setEnabled(false)
            case "hidden": one.setHidden(true)
            case "renamed":
                var options = one.options
                options.label = "Erase the other one"
                one.take(options)
            default: stage.dialog(DialogOptions(title: "Help"))
            }
            one.sayYes()
            #expect(heard.all == ["done"], "\(what)")
            _ = stage.back()
            one.setEnabled(true)
            one.setHidden(false)
            one.takeBack()
        }
        stage.tap(other)
        #expect(stage.registry.operate("erase", .invoke()) != .done && heard.all == ["done"])
    }

    // MARK: What a control opened

    /// LVGL 10, web A7: it closes with the control, whether that or what it is in can't be used any more.
    @Test(arguments: ["disabled", "hidden", "card disabled", "card hidden", "removed"]) func whatAControlOpenedClosesWithIt(_ what: String) {
        let card = stage.add(CardModel(CardOptions(title: "Room")))
        let select = card.add(SelectModel(SelectOptions(label: "Size", choices: ["S", "M"], onChange: { [heard] in heard($0) })))
        select.open()
        #expect(stage.isCovered)
        switch what {
        case "disabled": select.setEnabled(false)
        case "hidden": select.setHidden(true)
        case "card disabled": card.setEnabled(false)
        case "card hidden": card.setHidden(true)
        default: select.remove()
        }
        #expect(!stage.isCovered)
        stage.turn(1)
        stage.press()
        #expect(heard.all.isEmpty)
    }

    @Test func aFieldsKeyboardClosesWithIt() {
        stage.keyboard = .arx
        let field = stage.add(TextFieldModel(TextFieldOptions(label: "Room", onChange: { [heard] text in heard(text) })))
        field.type()
        #expect(stage.isCovered && stage.typed("a") && heard.all == ["a"])
        field.setEnabled(false)
        #expect(!stage.isCovered && !stage.typed("b") && field.value == "a")
    }

    /// LVGL 15: the same dialog, opened from another one's button, has the same ids.
    @Test func aDialogKeepsItsIds() {
        func ask() -> DialogModel { stage.dialog(DialogOptions(title: "Erase?", buttons: [DialogButton(label: "Cancel"), DialogButton(label: "OK")])) }
        let first = ask(), ids = stage.registry.list().map(\.id)
        first.close()
        let other = stage.dialog(DialogOptions(title: "Sure?", buttons: [DialogButton(label: "Cancel", onPress: { _ = ask() }), DialogButton(label: "OK")]))
        #expect(stage.registry.list().map(\.id) == ids && other.stage != nil)
        stage.turn(-9)
        stage.press()
        #expect(stage.scopes.count == 2 && stage.registry.list().map(\.id) == ids)
    }

    /// LVGL 11, web A9: names that are alike for longer than an id is.
    @Test func longNamesThatAreAlike() {
        let long = String(repeating: "Pictures of the summer in the mountains ", count: 3)
        let tree = stage.add(TreeModel(TreeOptions(label: long, nodes: [TreeNode(label: long + "2023"), TreeNode(id: "a", label: "A", parent: Words.id(long + "2023")), TreeNode(label: long + "2024")])))
        let all = stage.registry.list()
        #expect(Set(all.map(\.id)).count == all.count && all.allSatisfy { $0.id.count <= 64 } && tree.stage != nil)
        let two = (0..<2).map { stage.add(CellGridModel(CellGridOptions(label: long + "\($0)", rows: [Choice(label: long + "1"), Choice(label: long + "2")], columns: ["A", "B"]))) }
        let ids = stage.registry.list().map(\.id)
        #expect(Set(ids).count == ids.count && ids.allSatisfy { $0.count <= 64 })
        for id in two[1].affordances.map(\.id) where !id.hasSuffix("-amount") {
            let before = two[0].cells
            _ = stage.registry.operate(id, .flip(on: true))
            #expect(two[0].cells == before)
        }
    }

    // MARK: Secrets

    /// LVGL 5c, web A10: what is in it can't be counted, what it is elsewhere isn't said, and showing it ends.
    @Test func aSecretStaysOne() async throws {
        let field = stage.add(SecretFieldModel(SecretFieldOptions(label: "Password", onChange: { [heard] text in heard(text) }, now: "hunter2")))
        stage.turn(1)
        stage.press()
        _ = stage.typed("a")
        await clock.settle()
        let seq = stage.registry.seq, document = stage.registry.json(.init(app: "a"))
        for letter in "bcd" { _ = stage.typed(letter) }
        await clock.settle()
        #expect(heard.all.last == "abcd" && stage.registry.seq == seq && stage.registry.json(.init(app: "a")) == document)
        #expect(!document.contains("hunter2") && !field.elsewhereWords.contains("hunter2") && !field.aside.contains("hunter2") && !field.elsewhereWords.isEmpty)
        field.show(true)
        #expect(field.setValue("another") && !field.shows)
        field.show(true)
        stage.letGo()
        stage.add(ButtonModel(ButtonOptions(label: "Next")))
        stage.turn(9)
        #expect(!field.shows)
    }

    /// Web A11: whoever reads along while a code is entered with the dial would know each digit.
    @Test func aSecretKeypadDoesNotSayWhereTheDialIs() {
        let pad = stage.add(KeypadModel(KeypadOptions(label: "Code", digits: 4, secret: true)))
        for _ in 0..<5 {
            stage.turn(1)
            #expect(pad.affordances[0].focused == nil)
            stage.press()
        }
        #expect(pad.enteredCount > 0 && pad.hidesCount)
    }

    /// Web A12: a key that stays down is one digit.
    @Test func aKeyThatStaysDownIsOneDigit() {
        let pad = stage.add(PinPadModel(PinPadOptions(label: "Door", digits: 4, onDone: { [heard] in heard($0) })))
        #expect(stage.typed("1"))
        for _ in 0..<9 { #expect(stage.typed("1", isRepeated: true)) }
        #expect(pad.enteredCount == 1 && heard.all.isEmpty)
    }

    // MARK: Numbers

    /// LVGL 14: back at exactly 0, after any number of steps, and every step is the number that somebody would write.
    @Test func aSpringComesBackToNothing() {
        let one = fader { [heard] in heard($0) }
        for steps in 1...20 {
            stage.tap(one)
            stage.turn(-steps)
            let written = Double("-\(steps / 10).\(steps % 10)")
            #expect(one.value == written)
            stage.letGo()
            #expect(one.value == 0 && one.value.sign == .plus)
        }
        let plain = stage.add(SliderModel(SliderOptions(label: "Plain", value: -2, min: -2, max: 2, step: 0.1)))
        for _ in 0..<20 { plain.nudge(1) }
        #expect(plain.value == 0)
    }

    /// Web A14: large whole numbers are told as they are.
    @Test func largeWholeNumbersAreToldWhole() {
        stage.add(NumberModel(NumberOptions(label: "Bytes", value: 12_345_678, max: 100_000_000)))
        #expect(stage.registry.json(.init(app: "a")).contains("12345678") && stage.registry.list()[0].value == 12_345_678)
        #expect(tidy(9_007_199_254_740_991) == 9_007_199_254_740_991)
    }

    /// LVGL 12 and 16, web C1 and C2: what isn't a number is never taken for one, never written and never told, whatever has it.
    @Test func whatIsNoNumberIsNowhere() throws {
        for component in try Catalogue.components() {
            let name = try #require(component["name"]?.text)
            for bad in [Double.nan, .infinity, -.infinity] {
                let stage = catalogueStage()
                stage.add(ButtonModel(ButtonOptions(label: "About")))
                var data = try leastToMake(component)
                var filled = data
                for option in component["options"]?.list ?? [] where ["float", "int"].contains(option["type"]?.text) { filled[option["name"]?.text ?? ""] = .number(bad) }
                for given in [data, filled] {
                    guard let made = try? Factory.add(name, given, to: stage) else { continue }       // An int that is none is refused, which is as good
                    for option in component["options"]?.list ?? [] where option["type"]?.text == "float" { try? Factory.change(made, option["name"]?.text ?? "", to: .number(bad)) }
                    for one in made.affordances where one.kind == .range {
                        #expect(stage.registry.operate(one.id, .set(bad)) != .done, "\(name)")
                        let range = try #require(stage.registry.list().first { $0.id == one.id })
                        #expect(range.value.isFinite && range.min.isFinite && range.max.isFinite && range.step.isFinite, "\(name)")
                    }
                    stage.turn(1)
                    stage.press()
                    stage.turn(1)
                    let said = stage.registry.json(.init(app: "a")) + Stage.tree(made).map(\.reads).joined()
                    #expect(said.firstRange(of: #/\b([nN]a[nN]|[iI]nf|[iI]nfinity)\b/#) == nil, "\(name) \(bad): \(said.prefix(400))")
                    made.remove()
                }
                data = [:]
            }
        }
    }

    /// The setters that take a number.
    @Test func whatIsNoNumberIsRefused() {
        let slider = SliderModel(SliderOptions(value: 20, min: 5, max: 30)), dial = DialModel(DialOptions(value: 20, min: 5, max: 30)), range = RangeSliderModel(RangeSliderOptions(low: 1, high: 2)), pad = PadModel()
        for bad in [Double.nan, .infinity] {
            slider.setValue(bad)
            dial.setValue(bad)
            range.set(low: bad, high: bad)
            pad.set(x: bad, y: bad)
        }
        #expect(slider.value == 20 && dial.value == 20 && range.low == 1 && range.high == 2 && pad.x.isFinite && pad.y.isFinite)
        let transport = TransportModel(TransportOptions(tempo: 90, onTempo: { _ in }))
        transport.setTempo(.nan)
        #expect(transport.tempo == 90)
    }

    // MARK: What is said for a while

    /// LVGL 17, web A13: its time ends under a finger. Then that still presses it, and it goes after.
    @Test func aToastWaitsForTheFinger() async {
        let toast = stage.toast(ToastOptions(text: "Gone", action: "Undo", onAction: { [heard] in heard("undo") }, ms: 1000))
        stage.fingerCame(1, on: toast)
        await clock.pass(.milliseconds(3000))
        #expect(!stage.notices.isEmpty)
        stage.fingerWent(1)
        stage.tap(toast)
        #expect(heard.all == ["undo"])
        await clock.pass(.milliseconds(10))
        #expect(stage.notices.isEmpty)
    }

    /// LVGL 13: how fast a finger was decides nothing. A row that was pulled there is the one.
    @Test func howFastAFingerWasDecidesNothing() async {
        var ends: [Int] = []
        for rests in [0, 500] {
            let wheel = stage.add(WheelModel(WheelOptions(label: "Minute", items: (0..<60).map(String.init), chosen: 10)))
            for step in 1...4 { wheel.pulled(by: Double(step) * 0.8) }
            await clock.pass(.milliseconds(rests))
            wheel.dropped(meant: true)
            await clock.pass(.milliseconds(2000))
            ends.append(wheel.chosen)
            wheel.remove()
        }
        #expect(ends[0] == ends[1] && ends[0] != 10)
    }

    /// Web C3: why it can't be used.
    @Test func whatIsDisabledSaysWhy() {
        let select = stage.add(SelectModel(SelectOptions(label: "Size", choices: ["S"]))), menu = stage.add(MenuModel(MenuOptions(label: "More", items: [MenuItem(label: "A")])))
        select.setEnabled(false, why: "Sold out")
        menu.setEnabled(false, why: "Nothing to do")
        #expect(stage.registry.list().map(\.whyDisabled) == ["Sold out", "Sold out", "Nothing to do", "Nothing to do"])
    }

    /// Web B5: what has no label is called what it is, in words, and never by an id.
    @Test func nothingIsWithoutAName() throws {
        for component in try Catalogue.components() {
            let name = try #require(component["name"]?.text), stage = catalogueStage()
            stage.add(ButtonModel(ButtonOptions(label: "About")))
            let made = try Factory.add(name, try leastToMake(component), to: stage)
            #expect(made.stage != nil)
            for one in stage.registry.list() { #expect(!one.label.isEmpty, "\(name) \(one.id)") }
        }
    }

    /// Where a crown can't be pressed, a tap beside goes on to the second value, as a press does.
    @Test func aCrownSetsBothEnds() {
        stage.dial = .crown
        let range = stage.add(RangeSliderModel(RangeSliderOptions(label: "Comfort", low: 19, high: 23, min: 10, max: 30))), time = stage.add(TimePickerModel(TimePickerOptions(label: "Wake up", hour: 7, minute: 0)))
        stage.turn(1)
        stage.tapBeside()
        stage.turn(1)
        stage.tapBeside()
        stage.turn(2)
        #expect(range.low == 20 && range.high == 25)
        stage.tapBeside()
        #expect(!stage.isHeld)
        stage.turn(1)
        stage.tapBeside()
        stage.tapBeside()
        stage.turn(5)
        #expect(time.hour == 7 && time.minute == 5)
    }

    /// LVGL 5a: a file from outside that goes deeper than anything sensible is refused, and takes nothing down.
    @Test func aSkinThatIsTooDeepIsRefused() {
        #expect(throws: (any Error).self) { try Skin.all(json: String(repeating: "[", count: 100_000) + String(repeating: "]", count: 100_000)) }
        #expect(throws: (any Error).self) { try Skin.all(json: "[{\"colors\": 1}]") }
    }

    /// The least that a component can be made with.
    private func leastToMake(_ component: ArxValue) throws -> [String: ArxValue] {
        var values: [String: ArxValue] = [:]
        for option in component["options"]?.list ?? [] where option["required"] == true {
            let kind = option["type"]?.text ?? ""
            values[option["name"]?.text ?? ""] = kind == "icon" ? "heart" : kind == "int" ? 1 : kind == "callback" ? true : kind == "enum" ? option["values"]?.list?.first ?? "" : kind == "component" ? "about" : kind.hasPrefix("list") ? [] : ""
        }
        return values
    }
}
