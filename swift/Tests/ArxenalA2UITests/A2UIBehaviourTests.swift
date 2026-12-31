import Foundation
import SwiftUI
import Testing
@testable import Arxenal
@testable import ArxenalA2UI

extension Functions {
    /// With all the room there is for patterns.
    fileprivate func work(_ name: String, _ given: [String: Json]) throws -> Json? {
        var room = limits.patternsWork
        return try work(name, given, room: &room)
    }
}

/// What the cases of the contract don't have: what stays while an agent changes things, what only a stage or a view shows, and what an agent could do with it.
@MainActor @Suite struct A2UIBehaviour {
    private static let arx = Tables.shared.catalogs["arxenal"] ?? "", basic = Tables.shared.catalogs["basic"] ?? ""

    /// A runner with a surface `main` of the kit's catalog, with this on its page.
    private func surface(_ components: String, children: String, data: String = "{}", app: Json? = nil) throws -> A2UIRunner {
        let runner = A2UIRunner(app)
        runner.renderer.receive(#"{"version":"1.0","createSurface":{"surfaceId":"main","catalogId":"\#(Self.arx)","dataModel":\#(data),"components":[{"id":"root","component":"Page","children":\#(children)},\#(components)]}}"#)
        try #require(runner.sent.isEmpty, "\(runner.sent)")
        return runner
    }
    private func say(_ runner: A2UIRunner, _ components: String) { runner.renderer.receive(#"{"version":"1.0","updateComponents":{"surfaceId":"main","components":[\#(components)]}}"#) }
    private func put(_ runner: A2UIRunner, _ path: String, _ value: String) { runner.renderer.receive(#"{"version":"1.0","updateDataModel":{"surfaceId":"main","path":"\#(path)","value":\#(value)}}"#) }
    private func stage(_ runner: A2UIRunner) throws -> Stage { try #require(runner.stages.surface("main")?.stage) }

    // MARK: What stays

    @Test func aFieldKeepsItsCaretWhileItsTextGoesIntoTheData() throws {
        let runner = try surface(#"{"id":"name","component":"TextField","label":"Name","value":{"@path":"/name"}},{"id":"says","component":"Text","text":{"@path":"/name"}}"#, children: #"["name","says"]"#, data: #"{"name":"Ada"}"#)
        let stage = try stage(runner), field = try #require(stage.component("name") as? TextFieldModel)
        // One that no agent has anything to do with
        let alone = Stage(metrics: stage.metrics, clock: { .zero }), other = alone.add(TextFieldModel(TextFieldOptions(label: "Name", value: "Ada")))
        stage.focus(field, stop: 1, hold: true)
        alone.focus(other, stop: 1, hold: true)
        for letter in ["x", "y", "\u{1F600}", "z"] {
            field.enter(letter)
            other.enter(letter)
            put(runner, "/other", "1")
            #expect(field.value == other.value && stage.focusedStop == alone.focusedStop && stage.isHeld == alone.isHeld, "\(field.value) \(other.value)")
            #expect(stage.component("name") === field && stage.focused === field && runner.renderer.surfaces["main"]?.data["name"] == .string(field.value))
        }
        #expect(runner.renderer.entries(of: "main")?.first?.children?.last?.data == ["component": "text", "text": .string(field.value)])
    }

    @Test func aListGrowsAroundWhatSomebodyIsAt() throws {
        let runner = try surface(#"{"id":"level","component":"Slider","label":{"@path":"name"},"value":{"@path":"level"}}"#, children: #"{"componentId":"level","path":"/all"}"#,
                                 data: #"{"all":[{"id":"a","name":"A","level":10},{"id":"b","name":"B","level":20}]}"#)
        let stage = try stage(runner), b = try #require(stage.component("level-b"))
        stage.focus(b, hold: true)
        put(runner, "/all", #"[{"id":"c","name":"C","level":1},{"id":"a","name":"A","level":10},{"id":"b","name":"B","level":20}]"#)
        #expect(stage.component("level-b") === b && stage.focused === b && stage.isHeld)
        stage.turn(3)
        #expect(runner.renderer.surfaces["main"]?.data.at(["all", "2", "level"]) == .number(23))
        #expect(runner.renderer.surfaces["main"]?.data.at(["all", "1", "level"]) == .number(10))
        put(runner, "/all", #"[{"id":"a","name":"A","level":10}]"#)
        #expect(!stage.isHeld && b.stage == nil)
    }

    @Test func aComponentGoesElsewhereAndIsTheSame() throws {
        let runner = try surface(#"{"id":"card","component":"Card","title":"Card","children":[]},{"id":"pump","component":"Toggle","label":"Pump","on":true}"#, children: #"["pump","card"]"#)
        let stage = try stage(runner), pump = try #require(stage.component("pump"))
        stage.focus(pump)
        say(runner, #"{"id":"root","component":"Page","children":["card"]},{"id":"card","component":"Card","title":"Card","children":["pump"]}"#)
        #expect(stage.component("pump") === pump && stage.focused === pump && pump.parent === stage.component("card"))
        // Another one with the same id isn't the same
        say(runner, #"{"id":"pump","component":"Checkbox","label":"Pump"}"#)
        #expect(stage.component("pump") !== pump && stage.component("pump") is CheckboxModel && pump.stage == nil)
    }

    @Test func whatIsHeldInAnOverlayStaysOnItsStage() throws {
        let runner = try surface(#"{"id":"more","component":"Sheet","title":"More","children":["level"]},{"id":"level","component":"Slider","label":"Level"}"#, children: #"["more"]"#)
        let other = Stage(), stage = try stage(runner)
        #expect(stage.isCovered && !other.isCovered && stage.registry.list().map(\.id) == ["level", "back"])
        let sheet = try #require(stage.scopes.last?.overlay)
        say(runner, #"{"id":"more","component":"Sheet","title":"Even more","children":["level","second"]},{"id":"second","component":"Button","label":"Second"}"#)
        #expect(stage.scopes.last?.overlay === sheet && sheet.label == "Even more" && stage.registry.list().map(\.id) == ["level", "second", "back"])
        say(runner, #"{"id":"root","component":"Page","children":[]}"#)
        #expect(!stage.isCovered && runner.sent.isEmpty)
    }

    @Test func aHintThatWentComesAgainOnlyIfItIsSaidAnew() throws {
        let hint = #"{"id":"tip","component":"Hint","about":"go","text":"Press it"}"#
        let runner = try surface(#"{"id":"go","component":"Button","label":"Go"},"# + hint, children: #"["go","tip"]"#), stage = try stage(runner)
        let first = try #require(stage.notices.first)
        first.remove()                  // As when its time is over
        put(runner, "/x", "1")
        #expect(stage.notices.isEmpty)
        say(runner, hint)
        #expect(stage.notices.count == 1 && stage.notices.first !== first)
    }

    /// What a person changed and can't be kept goes back to what the agent said.
    @Test func whatCantBeKeptGoesBack() throws {
        let runner = try surface(#"{"id":"level","component":"Slider","label":"Level","value":{"@path":"/a/b/c"}}"#, children: #"["level"]"#, data: #"{"a":"a text"}"#), stage = try stage(runner)
        #expect(stage.registry.operate("level", .set(40)) == .done)
        #expect(runner.sent.map { $0.0["error"]?["code"] } == ["DATA_ERROR"])
        #expect(stage.registry.list().first?.isKnown == false)
    }

    /// What an agent calls something for who doesn't see it isn't drawn in place of its label.
    @Test func whatItIsCalledIsForOthers() throws {
        let toggle = { (label: String, called: String) in #"{"id":"a","component":"Toggle","label":"\#(label)","on":true\#(called.isEmpty ? "" : #","@accessibility":{"label":"\#(called)"}"#)}"# }
        let runner = try surface(toggle("On", "Pump"), children: #"["a"]"#), stage = try stage(runner), one = try #require(stage.component("a"))
        func names() -> [String?] { [one.label, stage.registry.list().first?.label] }
        #expect(names() == ["On", "Pump"])
        say(runner, toggle("Off", "Pump"))
        #expect(names() == ["Off", "Pump"] && stage.component("a") === one)
        say(runner, toggle("Off", ""))
        #expect(names() == ["Off", "Off"])
        say(runner, toggle("", "Pump"))
        #expect(names() == ["Pump", "Pump"])
        say(runner, toggle("", "Lamp"))
        #expect(names() == ["Lamp", "Lamp"])
        say(runner, toggle("On", "Lamp"))
        #expect(names() == ["On", "Lamp"])
        say(runner, toggle("", "Lamp"))
        say(runner, toggle("", ""))
        #expect(names() == ["", "Switch"])
    }

    /// A fader without an id or a label is known by its place, as the component tells it.
    @Test func whatHasNoNameIsWrittenToo() throws {
        let runner = try surface(#"{"id":"pads","component":"XyzSurface","label":"Pads","mode":"faders","faders":{"@path":"/faders"}}"#, children: #"["pads"]"#, data: #"{"faders":[{"value":0.1},{"value":0.2}]}"#), stage = try stage(runner)
        let second = try #require(stage.registry.list().last { $0.kind == .range })
        #expect(stage.registry.operate(second.id, .set(0.5)) == .done)
        #expect(runner.renderer.surfaces["main"]?.data.at(["faders", "1", "value"]) == .number(0.5))
    }

    // MARK: Messages

    @Test func anAppAnswersWhileItIsTold() throws {
        var out: [String] = []
        final class Later { var renderer: A2UIRenderer? }
        let later = Later(), renderer = A2UIRenderer { message, _ in
            out.append(message["action"]?["name"]?.text ?? message["error"]?["code"]?.text ?? "")
            guard out.count == 1 else { return }
            later.renderer?.receive(#"{"version":"1.0","updateDataModel":{"surfaceId":"main","path":"/word","value":"After"}}{"version":"1.0","deleteSurface":{}}"#)
            #expect(out.count == 1)         // What comes of it goes after the rest
        }
        later.renderer = renderer
        let stages = A2UIStages(renderer)
        renderer.receive(#"[{"version":"1.0","createSurface":{"surfaceId":"main","catalogId":"\#(Self.arx)"}},"# +
            #"{"version":"1.0","updateComponents":{"surfaceId":"main","components":[{"id":"root","component":"Page","children":["go"]},{"id":"go","component":"Button","label":{"@path":"/word"},"onPress":{"event":{"name":"go"}}}]}}]"#)
        let stage = try #require(stages.surface("main")?.stage)
        #expect(!stage.takesKeys)
        #expect(stage.registry.operate("button", .invoke()) == .unknown && stage.registry.operate("go", .invoke()) == .done)
        #expect(out == ["go", "VALIDATION_FAILED"] && stage.registry.list().first?.label == "After")
    }

    @Test func whatIsNoJsonIsNoMessage() {
        let runner = A2UIRunner()
        for text in ["", "  \n "] {
            runner.renderer.receive(text)
            #expect(runner.sent.isEmpty)
        }
        for text in ["{", "nul", "{\"a\":1,}", "[1", "\"\\x\"", "01", "{'a':1}"] {
            runner.sent = []
            runner.renderer.receive(text)
            #expect(runner.sent.last?.0["error"]?["message"]?.text == Tables.shared.errors["not_an_object"], "\(text)")
        }
        // Far deeper than any stack
        runner.sent = []
        runner.renderer.receive(#"{"version":"1.0","updateDataModel":{"surfaceId":"main","value":"# + String(repeating: "[", count: 200_000) + String(repeating: "]", count: 200_000) + "}}")
        #expect(runner.sent.map { $0.0["error"]?["code"] } == ["RECURSION_LIMIT_EXCEEDED"] && runner.sent.first?.0["error"]?["surfaceId"] == "main")
    }

    @Test func aMessageThatWasReadAlready() throws {
        let runner = A2UIRunner()
        runner.renderer.receive(["version": "1.0", "createSurface": ["surfaceId": "main", "catalogId": .string(Self.arx), "components": [["id": "root", "component": "Text", "text": "Hello"]]]] as ArxValue)
        #expect(runner.sent.isEmpty && runner.renderer.entries(of: "main")?.first?.children?.first?.data == ["component": "text", "text": "Hello"])
        var deep = ArxValue.number(1)
        for _ in 0..<200 { deep = [deep] }
        runner.renderer.receive(["version": "1.0", "updateDataModel": ["surfaceId": "main", "value": deep]] as ArxValue)
        #expect(runner.sent.map { $0.0["error"]?["code"] } == ["RECURSION_LIMIT_EXCEEDED"] && runner.sent.first?.0["error"]?["surfaceId"] == "main")
    }

    @Test func limitsAreOnlyLowered() {
        var high = A2UILimits.standard
        (high.depth, high.surfaces, high.items) = (100_000, -3, 5)
        let runner = A2UIRenderer(limits: high) { _, _ in }
        #expect(runner.limits.depth == A2UILimits.standard.depth && runner.limits.surfaces == 0 && runner.limits.items == 5)
        #expect(A2UILimits.standard.components == 1000 && A2UILimits.standard.matched == 4096)
        #expect(A2UIRenderer.capabilities["1.0"]?["supportedCatalogIds"]?.list?.first?.text == Self.arx)
    }

    /// The messages that the gallery begins with are right. That app has no tests of its own on a Mac.
    @Test func theExamplesOfTheGalleryAreRight() throws {
        let app = URL(filePath: #filePath).deletingLastPathComponent().appending(path: "../../Example/App/AgentPage.swift")
        let parts = try String(contentsOf: app, encoding: .utf8).components(separatedBy: "\"\"\""), examples = parts.indices.filter { $0 % 2 == 1 }.map { parts[$0].replacing("\\\\", with: "\\") }
        #expect(examples.count == 3)
        for one in examples {
            let runner = A2UIRunner()
            runner.renderer.receive(one)
            #expect(runner.sent.isEmpty && runner.stages.surfaces.count == 1 && runner.stages.surfaces.first?.stage.registry.list().isEmpty == false, "\(runner.sent)")
        }
    }

    // MARK: Values

    @Test func numbersAreWrittenAsShortAsTheyCanBe() {
        let all: [(Double, String)] = [
            (0, "0"), (-0.0, "0"), (21.5, "21.5"), (21, "21"), (-3, "-3"), (100, "100"), (0.1, "0.1"), (0.1 + 0.2, "0.30000000000000004"), (1e21, "1e+21"), (1.2345678901234568e20, "123456789012345680000"),
            (1e16, "10000000000000000"), (0.000001, "0.000001"), (0.0000001, "1e-7"), (-1.25e-9, "-1.25e-9"), (1.7976931348623157e308, "1.7976931348623157e+308"), (5e-324, "5e-324"), (1234.5678, "1234.5678"),
            (1.5e300, "1.5e+300"), (0.00001234, "0.00001234"), (9007199254740992, "9007199254740992")
        ]
        for (value, text) in all { #expect(written(value) == text) }
        for text in ["1.", ".5", "+3", " 12.5 ", "1e3", "-2E-2"] { #expect(number(of: .string(text)) != nil, "\(text)") }
        for text in ["", ".", "+", "0x10", "inf", "nan", "1e", "1 2", "1,5", "\u{661}", "1e999"] { #expect(number(of: .string(text)) == nil, "\(text)") }
    }

    /// The names in a path are cut at slashes, also where an accent stands behind one: Swift takes both for one letter.
    @Test func aSecretBehindAnAccentIsOne() throws {
        let runner = try surface(#"{"id":"pass","component":"SecretField","label":"Password","value":{"@path":"/login/\u0301x"}},{"id":"all","component":"Button","label":"All","onPress":{"event":{"name":"all","context":{"all":{"@path":"/login"}}}}}"#,
                                 children: #"["pass","all"]"#, data: #"{"login":{"user":"ada"}}"#), stage = try stage(runner)
        let typed = try #require(runner.entry("pass", on: "main")?.calls["on_change"])
        typed([.string("hunter2")])
        #expect(runner.renderer.surfaces["main"]?.data.at(["login", "\u{301}x"]) == .string("hunter2"))
        #expect(stage.registry.operate("all", .invoke()) == .done)
        #expect(runner.sent.last?.0["action"]?["context"] == ["all": ["user": "ada"]])
        #expect(!"\(runner.renderer.entries(of: "main") ?? [])".contains("hunter2"))
        #expect(!stage.registry.json(.init(app: "a")).contains("hunter2"))
    }

    @Test func whatTheKitCantTakeIsLeftOut() throws {
        let runner = try surface(#"{"id":"day","component":"Calendar","label":"Day","date":{"@path":"/day"}},{"id":"count","component":"Dots","count":{"@path":"/many"}}"#, children: #"["day","count"]"#, data: #"{"day":"never","many":1e30}"#)
        #expect(try stage(runner).component("day") is CalendarModel)
        put(runner, "/day", #""2026-12-24""#)
        #expect((try stage(runner).component("day") as? CalendarModel)?.date.description == "2026-12-24")
    }

    @Test func aPictureInAMessageIsRead() throws {
        // One dot
        let dot = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        let runner = try surface(#"{"id":"a","component":"Avatar","name":"Ada","picture":"\#(dot)"},{"id":"b","component":"Avatar","name":"Bea","picture":"data:image/png;base64,AAAA"}"#, children: #"["a","b"]"#)
        let all = try stage(runner).all.compactMap { $0 as? AvatarModel }
        #expect(all.map { $0.options.picture != nil } == [true, false])
    }

    @Test func otherLanguagesHaveOtherForms() throws {
        let german = Functions(language: "de", words: [:], limits: .standard)
        #expect(try german.work("formatNumber", ["value": .number(1234567.891)])?.text == "1.234.567,891")
        #expect(try german.work("formatDate", ["value": .string("2026-03-02"), "format": .string("EEEE, d. MMMM")])?.text == "Montag, 2. M\u{E4}rz")
        let forms: [(String, [Double], [String])] = [("en", [0, 1, 2, 1.5], ["other", "one", "other", "other"]), ("fr", [0, 1, 1.5, 2], ["one", "one", "one", "other"]), ("pl", [1, 2, 5, 12, 22], ["one", "few", "many", "many", "few"]),
                                                     ("ru", [1, 3, 11, 21, 25], ["one", "few", "many", "one", "many"]), ("ar", [0, 1, 2, 5, 11, 100], ["zero", "one", "two", "few", "many", "other"]), ("ja", [1], ["other"])]
        for (language, numbers, wanted) in forms { #expect(numbers.map { Plural.form(of: $0, in: language) } == wanted, "\(language)") }
        #expect(try Functions(language: "en", words: [:], limits: .standard).work("formatNumber", ["value": .number(1.005), "decimals": .number(2)])?.text == "1.01")
    }

    // MARK: What would take long

    @Test func noPatternTakesLong() throws {
        #expect(try Pattern("((((){5000}){5000}){5000}){5000}").isFound(in: "a"))           // Nothing, very often
        #expect(try Pattern("^(?:(?:(?:a?){9}){9}){9}$").isFound(in: String(repeating: "a", count: 700)))
        #expect(throws: Pattern.Bad.self) { try Pattern("(?:(?:(?:a?){50}){50}){50}") }
        // What looks ahead is worked out once, however often it is written out
        #expect(try !Pattern("^(?:(?=[^x]{900})a){900}b").isFound(in: String(repeating: "a", count: 4096)))
        // What an agent sends has an end as well: what is to be done for one text, and for all of them
        var work = 1_000_000
        #expect(throws: Pattern.Bad.self) { try Pattern("(?:a?){2499}b").isFound(in: String(repeating: "a", count: 1000), work: &work) }
        #expect(work == 0)
        work = 1_000_000
        #expect(try Pattern("(?:a?){100}b").isFound(in: String(repeating: "a", count: 1000) + "b", work: &work))
        #expect((500_000..<900_000).contains(work), "\(work)")
        #expect(throws: Pattern.Bad.self) { try Pattern("a{20}", most: 20) }
        let long = String(repeating: "[", count: 5000) + "]x" + String(repeating: "**a* ", count: 900) + "](b)"
        #expect(!Marks.off(long).words.isEmpty)
    }

    /// What is typed has room of its own, so nothing says how much there was to do for it. And who asks often for the same is told what was found.
    @Test func whatIsTypedHasRoomOfItsOwn() throws {
        var limits = A2UILimits.standard
        limits.patternsWork = 3000
        var sent: [ArxValue] = []
        let renderer = A2UIRenderer(limits: limits) { message, _ in sent.append(message) }
        func field(_ id: String, _ value: String, _ pattern: String) -> String {
            #"{"id":"\#(id)","component":"TextField","label":"\#(id)","value":\#(value),"@checks":[{"condition":{"@call":"regex","catalogId":"\#(Self.basic)","args":{"value":{"@path":"/\#(id)"},"pattern":"\#(pattern)"}}}]}"#
        }
        renderer.receive(#"{"version":"1.0","createSurface":{"surfaceId":"main","catalogId":"\#(Self.arx)","dataModel":{"b":"b"},"components":[{"id":"root","component":"Page","children":["a","b"]},\#(field("a", #"{"@path":"/a"}"#, "(?:x?){20}y")),\#(field("b", #""b""#, "^b$"))]}}"#)
        #expect(sent.isEmpty, "\(sent)")
        func entry(_ id: String) throws -> A2UIEntry { try #require(renderer.entries(of: "main")?.first?.children?.first { $0.key == id }) }
        // Far more than there is room for. The other one is looked for all the same, and nobody hears of it
        let call = try #require(try entry("a").calls["on_change"])
        call([.string(String(repeating: "x", count: 500))])
        #expect(sent.isEmpty, "\(sent)")
        #expect(try entry("a").check?("").valid == false)
        let b = try #require(try entry("b").check)
        for _ in 0..<1000 { #expect(b("b").valid) }
    }

    /// Each question of a field has all of it, however much was asked before. And a class counts all that it has.
    @Test func eachQuestionHasAsMuch() throws {
        var limits = A2UILimits.standard
        limits.patternsWork = 5000
        let renderer = A2UIRenderer(limits: limits) { _, _ in }
        renderer.receive(#"{"version":"1.0","createSurface":{"surfaceId":"main","catalogId":"\#(Self.arx)","components":[{"id":"root","component":"Page","children":["a"]},{"id":"a","component":"TextField","label":"a","value":{"@path":"/a"},"@checks":[{"condition":{"@call":"regex","catalogId":"\#(Self.basic)","args":{"value":{"@path":"/a"},"pattern":"(?:x?){20}y"}}}]}]}}"#)
        let check = try #require(renderer.entries(of: "main")?.first?.children?.first?.check)
        for count in 1...30 { #expect(check(String(repeating: "x", count: 40 + count) + "y").valid, "\(count)") }
        #expect(!check(String(repeating: "x", count: 1000) + "y").valid)
        #expect(check("y").valid)
        func used(_ pattern: String) throws -> Int {
            var work = 100_000
            _ = try Pattern(pattern).isFound(in: String(repeating: "a", count: 100), work: &work)
            return 100_000 - work
        }
        #expect(try used("[a-bc-de-f]$") - used("a$") >= 200)
    }

    /// Where the mark of the dial is only a person's own app says: they go by it when they press.
    @Test func anAgentSaysNothingOfTheMark() throws {
        var sent: [ArxValue] = []
        let renderer = A2UIRenderer { message, _ in sent.append(message) }
        renderer.receive(#"{"version":"1.0","createSurface":{"surfaceId":"main","catalogId":"\#(Self.arx)","components":[{"id":"root","component":"Envelope","label":"Amp","markedPart":"attack","markedPartHeld":true}]}}"#)
        #expect(sent.count == 2 && sent.allSatisfy { $0["error"]?["code"] == "VALIDATION_FAILED" }, "\(sent)")
        #expect(renderer.entries(of: "main")?.isEmpty == true)
    }

    /// The numbers of lists that were forgotten aren't given again, so nothing is taken for what went.
    @Test func aNumberIsNeverGivenAgain() throws {
        let runner = try surface(#"{"id":"lamp","component":"Toggle","label":{"@path":"."}}"#, children: #"{"componentId":"lamp","path":"/all"}"#, data: #"{"all":["a","b"]}"#, app: .object(["limits": .object(["drawn": .number(3)])]))
        let stage = try stage(runner)
        #expect(stage.component("lamp-1") != nil && stage.component("lamp-2") != nil)
        runner.renderer.surfaces["main"]?.lists = Dictionary(uniqueKeysWithValues: (0..<5).map { ("old\($0)", Surface.Numbered(last: 10 + $0)) })
        say(runner, #"{"id":"root","component":"Page","children":[]}"#)
        #expect(runner.renderer.surfaces["main"]?.lists.isEmpty == true)
        say(runner, #"{"id":"root","component":"Page","children":{"componentId":"lamp","path":"/all"}}"#)
        #expect(stage.component("lamp-1") == nil && stage.component("lamp-15") != nil && stage.component("lamp-16") != nil)
    }

    // MARK: Focus

    @Test func whatNobodyAskedForOpensQuietly() {
        let stage = Stage(sleep: { _ in try await Task.sleep(for: .seconds(1_000_000)) }, clock: { .zero })
        var told: [String] = []
        stage.add(ButtonModel(ButtonOptions(label: "Go", onPress: { told.append("go") })))
        func ask() { stage.dialog(DialogOptions(title: "Pay?", buttons: [DialogButton(label: "Yes", onPress: { told.append("yes") })])) }
        func quietly() {
            stage.isAsked = false
            ask()
            stage.isAsked = true
        }
        stage.press()
        quietly()
        stage.press()
        #expect(told.isEmpty && stage.showsFocus)
        stage.press()
        #expect(told == ["yes"])
        quietly()
        stage.pressDown()
        stage.pressUp()
        #expect(told == ["yes"])
        stage.turn(1)
        stage.press()
        #expect(told == ["yes", "yes"])
        // With a crown a tap beside is the press
        stage.dialTurnsOnly = true
        quietly()
        stage.tapBeside()
        #expect(told.count == 2)
        stage.tapBeside()
        #expect(told.count == 3)
        ask()
        stage.press()
        #expect(told.count == 4)            // What a person opened is as always
    }

    // MARK: The same, however it came to be

    /// After each step of every case, a stage that has gone along offers what one offers that was made just now.
    @Test func whatStaysIsAsIfItWereMadeAnew() throws {
        func offers(_ stage: Stage) -> [String] {
            stage.registry.list().map { one in
                "\(one.id) \(one.kind) \(one.label) \(one.enabled) \(one.isKnown) \(one.on) \(one.value) \(one.min) \(one.max) \(one.whyNot?.id ?? "") \(one.whyDisabled) \(one.items.map(\.id)) \(one.items.filter(\.chosen).map(\.id))"
            }
        }
        for (file, one) in Contract.cases() {
            let runner = A2UIRunner(one["app"])
            for (index, step) in (one["steps"]?.list ?? []).enumerated() {
                if let message = step["send"] { runner.renderer.receive(message.written) }
                if let what = step["do"] { _ = try runner.act(what) }
                for surface in runner.stages.surfaces {
                    let anew = A2UISurface("x", made: 0, stage: Stage(metrics: surface.stage.metrics, sleep: { _ in try await Task.sleep(for: .seconds(1_000_000)) }, clock: { .zero }), picture: { _ in nil })
                    anew.show(runner.renderer.entries(of: surface.surfaceID) ?? [], byPerson: true)
                    #expect(offers(surface.stage) == offers(anew.stage), "\(file)/\(one["name"]?.text ?? "") \(index)")
                }
            }
        }
    }
}

#if os(macOS)
/// The views, in a window that nobody sees.
@MainActor @Suite struct A2UIViews {
    @Test func aSurfaceIsDrawn() async throws {
        let runner = A2UIRunner()
        runner.renderer.receive(#"{"version":"1.0","createSurface":{"surfaceId":"main","catalogId":"\#(Tables.shared.catalogs["basic"] ?? "")","components":["# +
            #"{"id":"root","component":"Column","children":["both","below"]},{"id":"both","component":"Row","children":["a","b"]},{"id":"a","component":"CheckBox","label":"A","value":true},{"id":"b","component":"CheckBox","label":"B","value":false},"# +
            #"{"id":"below","component":"Slider","label":"Below","max":10,"value":3}]}}"#)
        let host = NSHostingView(rootView: A2UISurfaceView(runner.stages, "main").frame(width: 500, height: 500).transaction { $0.disablesAnimations = true })
        host.frame = CGRect(x: 0, y: 0, width: 500, height: 500)
        let window = UnseenWindow(host)
        func until(_ what: String, _ so: () -> Bool) async {
            for _ in 0..<2000 where !so() {
                host.layoutSubtreeIfNeeded()
                await Task.yield()
            }
            #expect(so(), "\(what)")
        }
        let stage = try #require(runner.stages.surface("main")?.stage)
        await until("it is drawn") { ["a", "b", "below"].allSatisfy { stage.component($0)?.frame != nil } }
        let a = try #require(stage.component("a")?.frame), b = try #require(stage.component("b")?.frame), below = try #require(stage.component("below")?.frame)
        #expect(a.maxX <= b.minX && abs(a.midY - b.midY) < 1 && below.minY >= a.maxY)
        // What the views tell the stage takes nothing away
        #expect(stage.registry.list().map(\.id) == ["a", "b", "below"])
        runner.renderer.receive(#"{"version":"1.0","updateComponents":{"surfaceId":"main","components":[{"id":"root","component":"Column","children":["below"]}]}}"#)
        let before = below.minY
        await until("the slider goes up") { stage.component("below")?.frame.map { $0.minY < before } == true }
        #expect(stage.registry.list().map(\.id) == ["below"])
        runner.renderer.receive(#"{"version":"1.0","deleteSurface":{"surfaceId":"main"}}"#)
        #expect(runner.stages.surfaces.isEmpty && stage.registry.list().isEmpty)
    }
}
#endif
