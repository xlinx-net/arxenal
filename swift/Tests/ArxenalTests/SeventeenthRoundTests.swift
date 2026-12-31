import ArxenalMath
import SwiftUI
import Testing
@testable import Arxenal

/// What the tests of a field ask of any of them.
@MainActor private protocol AnyField: FieldDrawing, Entering {
    var allowsEmpty: Bool? { get }
    var isEmpty: Bool { get }
    var isValid: Bool { get }
    func whyNot() -> Reason?
    func setAllowEmpty(_ allow: Bool?)
    func setUnknown()
    func holdValue(_ text: String) -> Bool
    func clear()
}
extension FieldModel: AnyField {}

/// The fields of cases/none.json, with the options that each has there.
private enum NoneCases {
    static let all: [ArxValue] = (try? Catalogue.read("../catalogue/cases/none.json"))?["fields"]?.list ?? []
    static let names = all.compactMap { $0["component"]?.text }
}

/// A value, none, and what nobody knows (290 to 294).
@MainActor @Suite struct NoneTests {
    private func object(_ value: ArxValue?) -> [String: ArxValue] { if case .object(let all) = value { all } else { [:] } }
    /// A number is one in data, but for none.
    private func data(_ value: ArxValue?, like given: ArxValue?) -> ArxValue { given?.number != nil ? value?.text.flatMap(Double.init).map { .number($0) } ?? value ?? .null : value ?? .null }

    @Test(arguments: NoneCases.names) func none(_ name: String) throws {
        let file = try #require(NoneCases.all.first { $0["component"]?.text == name }), given = object(file["options"]), cases = try #require(file["cases"]?.list)
        #expect(cases.count == 28 && NoneCases.names.count == 19)
        for one in cases {
            var options = given, told: [ArxValue] = []
            options["value"] = data(one["start"], like: given["value"])
            for word in ["allow_empty", "required"] { options[word] = one[word] }
            for call in ["on_change", "on_done"] where try Catalogue.components().contains(where: { $0["name"]?.text == name && $0["options"]?.list?.contains { $0["name"]?.text == call } == true }) { options[call] = true }
            let stage = catalogueStage(), made = try Factory.make(name, options) { told.append(.string($0.event)) }, field = try #require(made as? any AnyField), here = "\(name) \(json(one))"
            stage.add(field)
            stage.add(ButtonModel(ButtonOptions(label: "After")))
            #expect(Double(field.stops) == one["places"]?.number, "\(here): \(field.stops) places")
            stage.turn(to: field)
            let what = try #require(one["do"])
            if what["press_on_the_last"] == true {
                stage.turn(to: field, stop: field.stops - 1)
                stage.press()
                #expect(stage.focused === field && stage.focusedStop == 0 && !stage.isHeld, "\(here): on \(stage.focusedStop)")
            } else if let steps = what["turn"]?.number {
                stage.press()
                stage.turn(whole(steps))
            } else if let text = what["type"]?.text {
                field.enter(text)
            } else if what["backspace"] != nil {
                field.erase()
            } else if case .object(var operation) = what["operate"] {
                operation["id"] = .string(field.id)
                stage.registry.operate(.object(operation))
            } else if let value = what["is"] {
                try Factory.change(field, "value", to: data(value, like: given["value"]))
            } else {
                Issue.record("Nobody knows how to do \(what)")
            }
            let has: ArxValue = (field as? CodeFieldModel).map { $0.isKnown ? .string($0.value) : .null } ?? field.inside.map { .string(name == "prefix_field" ? $0.replacing("/", with: "") : name == "duration_field" ? (field as? DurationFieldModel)?.value?.description ?? "" : $0) } ?? .null
            #expect(has == one["has"], "\(here): has \(has)")
            #expect(field.whyNot()?.id == one["why"]?.text, "\(here): \(field.whyNot()?.id ?? "fine")")
            #expect(ArxValue.array(told) == one["told"], "\(here): told \(told)")
            let offered = stage.registry.list()[0]
            #expect(offered.label == one["heard"]?.text && offered.says == one["says"]?.text, "\(here): \(offered.label), \(offered.says ?? "")")
            #expect(field.isKnown == (one["has"] != .null) && (offered.kind != .range || offered.isKnown == (field.isKnown && !field.isEmpty)), "\(here)")
        }
    }

    /// It is all of a value in one go, and the room of the cross stays.
    @Test func thePlaceForNone() throws {
        var told: [String] = []
        let stage = catalogueStage(), field = stage.add(TextFieldModel(TextFieldOptions(label: "Note", value: "abcd", allowEmpty: true, onChange: { told.append("change \($0)") }, onDone: { told.append("done \($0)") })))
        stage.add(ButtonModel(ButtonOptions(label: "After")))
        #expect(field.nonePlace == 5 && field.hasRoomForNone)
        stage.turn(to: field, stop: 5)
        #expect(field.aside == "None" && field.isOnNone && field.letterOn == nil)
        stage.press()
        #expect(field.value.isEmpty && told == ["change ", "done "] && stage.focusedStop == 0 && !stage.isHeld && field.nonePlace == nil && field.hasRoomForNone && field.aside == "None")
    }

    /// `required` counts first if somebody says both, and nothing said is as before.
    @Test func theOneWordForIt() {
        let both = PortFieldModel(PortFieldOptions(value: .empty, allowEmpty: true, required: true))
        #expect(both.isEmpty && both.whyNot()?.id == "required" && both.nonePlace == nil && !both.hasRoomForNone && !both.setValue(FieldNumber.empty))
        let neither = PortFieldModel(PortFieldOptions(value: .empty))
        #expect(!neither.isEmpty && neither.value == 80 && neither.whyNot("")?.id == "required")
        neither.clear()
        #expect(neither.value == 80)
        neither.setAllowEmpty(true)
        neither.clear()
        #expect(neither.value == .empty && neither.isValid)
        neither.setAllowEmpty(false)            // What is in it stays
        #expect(neither.value == .empty && neither.whyNot()?.id == "required")
        let text = TextFieldModel()
        #expect(text.allowsEmpty == nil && text.isEmpty && text.isValid && !text.hasRoomForNone && text.aside.isEmpty)
        text.setAllowEmpty(false)
        #expect(text.whyNot()?.id == "required" && !text.isRequired)
        text.setAllowEmpty(true)
        #expect(text.isValid && text.aside == "None")
        // Without the option there is nothing to say
        let tags = TagFieldModel(), gradient = GradientFieldModel()
        tags.setAllowEmpty(true)
        gradient.setAllowEmpty(true)
        gradient.setUnknown()
        #expect(tags.allowsEmpty == nil && gradient.allowsEmpty == nil && gradient.isKnown && gradient.colors.count == 2)
    }

    /// What nobody knows is never told, by leaving or by Enter, and an operation without a text neither.
    @Test func whatNobodyKnowsIsntGivenOver() {
        var told: [FieldNumber] = []
        let stage = catalogueStage(), port = stage.add(PortFieldModel(PortFieldOptions(label: "Port", value: nil, allowEmpty: true, onChange: { told.append($0) }, onDone: { told.append($0) }))), next = stage.add(ButtonModel(ButtonOptions(label: "Next")))
        stage.focus(port, hold: true)
        stage.turn(5)
        #expect(stage.enter() && told.isEmpty && port.value == nil && port.aside == "Not known" && port.spoken == "not known" && !port.isWrong)
        stage.focus(next)
        #expect(told.isEmpty)
        #expect(stage.registry.operate(["id": "port", "op": "set"]) == .badArguments && stage.registry.operate("port", .nudge(1)) == .noEffect && told.isEmpty)
        #expect(stage.registry.operate(["id": "port", "op": "set", "option": ""]) == .done && told == [.empty, .empty] && port.value == .empty && port.spoken == "not set")
        #expect(port.drawn(open: false).map(\.text) == ["-", "-", "-", "-", "-"])
        port.setUnknown()
        #expect(port.drawn(open: true).map(\.text) == ["--"] && told.count == 2)
    }

    /// The app takes it back to what nobody knows while somebody types: nothing of what they typed stands there any more, and the next letter begins anew.
    @Test func unknownAgainWhileSomebodyTypes() {
        var code: CodeFieldModel!
        code = CodeFieldModel(CodeFieldOptions(value: nil, onChange: { _, _ in code.setUnknown() }))
        let stage = catalogueStage()
        stage.add(code)
        for _ in 0..<2 {
            code.enter("4")
            #expect(!code.isKnown && code.drawn(open: true).map(\.text) == ["--"] && code.run.isEmpty)
        }
        let port = stage.add(PortFieldModel(PortFieldOptions(value: 80)))
        port.enter("4")
        port.enter("4")
        port.setUnknown()
        port.enter("3")
        #expect(port.value == 3)
    }

    /// A hand begins a day that nobody set with today, and others who say only its day get that day.
    @Test func othersSayOnePartOfNone() {
        let stage = catalogueStage(), day = stage.add(DateFieldModel(DateFieldOptions(label: "Day", today: "2027-01-05", allowEmpty: true)))
        #expect(stage.registry.operate("day-day", .set(7)) == .done && day.value == "2027-01-07")
        day.clear()
        #expect(stage.registry.operate("day-day", .nudge(1)) == .done && day.value == "2027-01-06")
        day.setUnknown()
        #expect(stage.registry.operate("day-day", .nudge(1)) == .noEffect && stage.registry.operate("day-year", .set(2027)) == .done && day.value == "2027-01-05")
    }

    /// Of each field that can have none: an app that won't have it, with the value that is there and with none before.
    @Test(arguments: NoneCases.names) func anAppThatWontHaveNone(_ name: String) throws {
        let given = object(try #require(NoneCases.all.first { $0["component"]?.text == name })["options"]), value = try #require(given["value"])
        var made: Component?, told = 0, done = 0
        var options = given.merging(["allow_empty": true, "on_change": true]) { $1 }
        if try Catalogue.components().contains(where: { $0["name"]?.text == name && $0["options"]?.list?.contains { $0["name"]?.text == "on_done" } == true }) { options["on_done"] = true }
        let one = try Factory.make(name, options) { event in
            if event.event == "on_done" { return done += 1 }
            told += 1
            #expect(throws: Never.self) { try Factory.change(#require(made), "value", to: value) }
        }
        made = one
        let stage = catalogueStage(), field = try #require(one as? any AnyField), before = field.inside
        stage.add(field)
        stage.turn(to: field, stop: try #require(field.nonePlace))
        stage.press()
        #expect(told == 1 && done == 0 && field.inside == before && field.nonePlace != nil && stage.focusedStop == 0, "\(name)")
        // It said the old value later, which is a value like any other (303)
        #expect(field.isKnown && !field.isEmpty)
    }
}

/// A text that never comes here (297 to 299).
@MainActor @Suite struct UnseenTests {
    @Test func theCases() throws {
        let says = try #require(try Catalogue.read("../catalogue/cases/unseen_field.json")["says"]?.list)
        #expect(says.count == 13)
        for one in says {
            var from: [ArxValue] = []
            let field = UnseenFieldModel(UnseenFieldOptions(label: "Search", entered: one["entered"] == true, mark: one["mark"]?.text ?? "", onDone: { _, was, _ in from.append(.string(was)) })), stage = catalogueStage()
            stage.add(field)
            stage.turn(to: field)
            for step in one["steps"]?.list ?? [] {
                if let mark = step["mark"]?.text { field.setMark(mark) }
                if let value = step["value"]?.text { #expect(field.setValue(value)) }
                if step["enter"] == true {
                    stage.focus(field, hold: true)
                    #expect(stage.enter())
                }
                #expect(.bool(field.isAnother) == step["another"], "\(json(one)): \(json(step))")
                #expect(field.saysBelow == (field.isAnother ? "There is another one by now" : ""))
            }
            #expect(ArxValue.array(from) == one["from"], "\(json(one)): \(from)")
        }
    }

    /// Neither the mark nor what is typed is anywhere that somebody else could look.
    @Test func nobodyIsTold() {
        let mark = "mark-4711", typed = "Zanzibar"
        let options = UnseenFieldOptions(label: "Search", entered: true, mark: mark, value: typed)
        let stage = catalogueStage(), field = stage.add(UnseenFieldModel(options))
        func isClean(_ text: String) -> Bool { !text.contains(mark) && !text.contains(typed) }
        #expect(isClean("\(options)") && isClean(String(reflecting: options)) && isClean(String(describing: Mirror(reflecting: options).children.map(\.value))))
        #expect(isClean(stage.registry.json(.init(app: "test"))) && isClean("\(stage.registry.more)") && isClean("\(stage.registry.list())"))
        #expect(isClean(field.spoken) && isClean(field.heardHint) && stage.registry.list()[0].label == "Search: Entered")
        // Others don't even hear that somebody types
        field.setValue("")
        stage.turn(to: field)
        let seq = stage.registry.seq
        field.enter("a")
        let first = stage.registry.seq
        field.enter("b")
        #expect(field.value == "ab" && stage.registry.seq - first <= first - seq + 1)
        // The text field of the system has only what was typed here, and hears that something is there as a hint
        #expect(field.typedText == "ab" && field.heardHint.isEmpty)
        field.wasTaken(mark: "next")
        #expect(field.typedText.isEmpty && field.heardHint == "Entered" && field.typed.isEmpty && field.drawn(open: false).map(\.text) == ["Entered"] && !field.drawn(open: false)[0].faint)
        // The keys above which it stands belong to nobody else, and there is no eye
        stage.keyboard = .arx
        field.type()
        #expect(stage.registry.list().map(\.id) == ["back"] && (stage.scopes.last?.roots.isEmpty == false || stage.isCovered))
        #expect(!field.hidesTyped && field.isSecret && field.showsTyped)
    }

    /// The app refuses it: what was typed stays, and the binding has the last word on whether there is one.
    @Test func aRefusal() {
        var told: [String] = []
        let field = UnseenFieldModel(UnseenFieldOptions(label: "Search", entered: false, mark: "a", validate: { Verdict(valid: $0.count > 1, why: "Longer") }, onDone: { told.append("\($0) \($1) \($2)") })), stage = catalogueStage()
        stage.add(field)
        stage.focus(field, hold: true)
        field.enter("c")
        #expect(field.whyNot()?.words == "Longer")
        _ = stage.enter()
        #expect(told.isEmpty)
        field.enter("t")
        _ = stage.enter()
        #expect(told == ["ct a true"] && field.value == "ct" && field.entered == true)
        field.agree(with: field.options, on: ["entered"])           // As a view does once it is drawn again
        #expect(field.entered == false && field.value == "ct")
        // With nothing typed there is nothing to give
        field.wasTaken(mark: "b")
        _ = stage.enter()
        #expect(told.count == 1)
    }
}

/// A time of a day (295, 296), beside its cases.
@MainActor @Suite struct TimeFieldTests {
    @Test func itsSecondsStay() {
        let field = TimeFieldModel(TimeFieldOptions(label: "Bell", value: "06:45:30")), stage = catalogueStage()
        stage.add(field)
        #expect(field.hasSeconds && field.stops == 3 && field.whyNot("06:45")?.id == "not_a_time")
        field.holdValue("06:45")
        #expect(!field.hasSeconds && field.stops == 2 && field.whyNot("06:45:30")?.id == "not_a_time")
        field.clear()               // It may not have none
        #expect(field.value == "06:45")
        let begins = TimeFieldModel(TimeFieldOptions(value: "", allowEmpty: true, step: 1, first: "07:30"))
        #expect(begins.isEmpty && begins.hasSeconds && begins.drawn(open: true).filter { !$0.parts.isEmpty }.map(\.text) == ["--", "--", "--"])
    }

    /// The words for the halves are the app's. A letter that both begin with says neither.
    @Test func theHalvesInOtherWords() {
        ArxWords.translate = { id, _ in ["am": "vorm.", "pm": "nachm."][id] }
        defer { ArxWords.translate = nil }
        let field = TimeFieldModel(TimeFieldOptions(value: "06:45", twelve: true)), stage = catalogueStage()
        stage.add(field)
        stage.focus(field, hold: true)
        field.enter("n")
        #expect(field.value == "18:45" && stage.focusedStop == 2)
        field.enter("V")
        #expect(field.value == "06:45" && field.whyNot("9:30 nachm.") == nil && field.whyNot("9:30 pm") == nil)
        ArxWords.translate = { id, _ in ["am": "xa", "pm": "xb"][id] }
        field.enter("x")
        #expect(field.value == "06:45")
        field.enter("p")
        #expect(field.value == "18:45")
    }
}

/// What the ports had asked (301, 302, 306 to 308).
@MainActor @Suite struct AskedTests {
    /// Before there is a stage, and not only on the main thread.
    @Test func fitsWithoutAStage() async {
        let choices: [Choice] = ["Day", "Week", "Year"], options = SegmentedOptions(choices: choices)
        var phone = Metrics(size: CGSize(width: 390, height: 844))
        #expect(ArxSegmented.fits(options, width: 220, skin: .graphite, metrics: phone))
        phone.textScale = 1.9
        #expect(!ArxSegmented.fits(options, width: 220, skin: .graphite, metrics: phone))
        let metrics = phone
        #expect(await Task.detached { !ArxSegmented.fits(options, width: 220, skin: .graphite, metrics: metrics) && ArxRadio.fits(RadioOptions(choices: ["Day", "Week"]), width: 320, skin: .paper, metrics: metrics) }.value)
        #expect((0.8...3.2).contains(Metrics.textScaleOfTheSystem))
    }

    @Test func aControlsHeightIsRoundedDown() throws {
        let rules = try #require(try Catalogue.read("../catalogue/metrics.json")["rules"])
        #expect(rules["control"] != nil && rules["none"] != nil && rules["signs"]?.text == Sizes.breaksAfter)
        for skin in Skin.all { #expect(Theme(skin: skin, metrics: Metrics(size: CGSize(width: 466, height: 466), shape: .round, scale: 1)).control(.medium) == (64 * Double(skin.density) / 100).rounded(.down), "\(skin.id)") }
    }

    /// A row with an icon is as wide as one without.
    @Test func aRadioHasNoIcons() {
        let theme = Stage().theme
        let bare = RadioOptions(choices: [Choice(label: "Sun")]), with = RadioOptions(choices: [Choice(label: "Sun", icon: .sun)])
        #expect((40...200).allSatisfy { theme.fits(bare, Double($0), height: nil) == theme.fits(with, Double($0), height: nil) })
    }

    @Test func aPromptIsAHint() {
        let field = TextFieldModel(TextFieldOptions(label: "Name", placeholder: "Ada Byron"))
        #expect(field.heardHint == "Ada Byron" && field.heardName == "Name" && field.affordances[0].label == "Name: not set")
        field.setValue("Bea")
        #expect(field.heardHint.isEmpty)
    }
}

#if os(macOS)
/// What VoiceOver is given of all that, read from the accessibility tree of a window.
@MainActor @Suite(.serialized) struct HeardTests {
    private func heard(_ one: Component, _ here: ([FieldNameTests.Heard]) throws -> Void) async throws {
        await TheKeys.take()
        defer { TheKeys.give() }
        NinthRoundSeenTests.reads(true)
        defer { NinthRoundSeenTests.reads(false) }
        let shown = Shown(size: CGSize(width: 390, height: 390)) { ComponentView(one) }
        defer { shown.window.end() }
        try await shown.until("it is there") { one.frame != nil }
        try await shown.settle()
        try here(FieldNameTests.all(shown.window.contentView))
    }

    /// A prompt is a hint, only while there is nothing in the field, and it is nobody's name or value.
    @Test func aPrompt() async throws {
        for value in ["", "Bea"] {
            try await heard(TextFieldModel(TextFieldOptions(label: "Name", value: value, placeholder: "Ada Byron"))) { all in
                let field = try #require(all.first { $0.role == "AXTextField" }, "\(all)")
                #expect(field.name == "Name" && field.value == value && field.help == (value.isEmpty ? "Ada Byron" : ""), "\(field)")
                #expect(!all.contains { $0.name.contains("Ada") || $0.value.contains("Ada") }, "\(all)")
            }
        }
    }

    /// The system's text field has only what was typed here: neither the mark, nor "Entered" as if somebody had typed it.
    @Test func whatIsKeptElsewhere() async throws {
        for typed in ["", "cat"] {
            try await heard(UnseenFieldModel(UnseenFieldOptions(label: "Search", entered: true, mark: "mark-1", value: typed))) { all in
                let field = try #require(all.first { $0.role == "AXTextField" }, "\(all)")
                #expect(field.name == "Search" && field.value == typed && field.help == (typed.isEmpty ? "Entered" : ""), "\(field)")
                #expect(!"\(all)".contains("mark-1") && !all.contains { $0.value == "Entered" || $0.name == "Entered" }, "\(all)")
            }
        }
    }

    /// The place for none is a button, "Port, None", as long as there is something. One that nobody knows has no parts to turn.
    @Test func thePlaceForNone() async throws {
        try await heard(PortFieldModel(PortFieldOptions(label: "Port", value: 8080, allowEmpty: true))) { all in
            #expect(all.contains { $0.name == "Port, None" && $0.role == "AXButton" } && all.filter { $0.name.hasPrefix("Port, ") }.count == 6, "\(all)")
        }
        try await heard(PortFieldModel(PortFieldOptions(label: "Port", value: nil, allowEmpty: true))) { all in
            #expect(all.filter { $0.name.hasPrefix("Port, ") }.map(\.name) == ["Port, None"], "\(all)")
        }
        try await heard(PortFieldModel(PortFieldOptions(label: "Port", value: .empty, allowEmpty: true))) { all in
            #expect(!all.contains { $0.name == "Port, None" } && all.filter { $0.name.hasPrefix("Port, ") }.count == 5, "\(all)")
        }
        try await heard(TextFieldModel(TextFieldOptions(label: "Note", value: "Attic", allowEmpty: true))) { all in
            #expect(all.contains { $0.name == "Note, None" && $0.role == "AXButton" }, "\(all)")
        }
    }

    @MainActor @Observable final class Kept {
        var port: FieldNumber? = 8080
        var plain = 80
        var text: String? = "a"
        var draft = ""
        var entered = true
        var told: [String] = []
    }

    /// In a view: what is bound to a number that is always there hears nothing of none, and a `FieldNumber` hears it.
    @Test func aBinding() async throws {
        struct Page: View {
            @Bindable var kept: Kept
            var body: some View {
                ArxPage {
                    ArxPortField(label: "Port", value: $kept.port, allowEmpty: true)
                    ArxPortField(label: "Plain", value: $kept.plain)
                    ArxTextField(label: "Note", value: $kept.text, allowEmpty: true)
                    ArxUnseenField(label: "Search", entered: kept.entered, mark: "1", value: $kept.draft, allowEmpty: true, onDone: { kept.told.append("\($0) \($1) \($2)") })
                }
            }
        }
        let kept = Kept(), shown = Shown(size: CGSize(width: 390, height: 700)) { Page(kept: kept) }
        defer { shown.window.end() }
        try await shown.until("it is there") { shown.stage.component("search")?.frame != nil }
        let port = try #require(shown.stage.component("port") as? PortFieldModel), plain = try #require(shown.stage.component("plain") as? PortFieldModel)
        let note = try #require(shown.stage.component("note") as? TextFieldModel), search = try #require(shown.stage.component("search") as? UnseenFieldModel)
        shown.stage.tap(port, stop: try #require(port.nonePlace))
        #expect(kept.port == .empty)
        kept.port = nil
        try await shown.until("nobody knows it") { !port.isKnown }
        shown.stage.registry.operate("port", .set(443))
        #expect(kept.port == 443)
        shown.stage.registry.operate("plain", .set(81))
        #expect(kept.plain == 81 && plain.nonePlace == nil && shown.stage.registry.operate("plain", .write("")) == .badArguments && kept.plain == 81)
        kept.text = nil
        try await shown.until("nobody knows it") { !note.isKnown }
        shown.stage.registry.operate("note", .write("b"))
        #expect(kept.text == "b")
        // The app says that there is one, whatever a person made of it
        shown.stage.tap(search, stop: try #require(search.nonePlace))
        #expect(kept.told == [" 1 false"])
        try await shown.until("it says so again") { search.entered == true }
        kept.entered = false
        try await shown.until("there is none") { search.entered == false }
        search.enter("x")
        #expect(kept.draft == "x")
        kept.draft = ""
        try await shown.until("it was taken") { search.value.isEmpty }
    }
}
#endif
