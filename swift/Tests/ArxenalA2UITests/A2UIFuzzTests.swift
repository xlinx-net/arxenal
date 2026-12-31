import Foundation
import Testing
@testable import Arxenal
@testable import ArxenalA2UI

/// The same numbers for the same seed.
private struct Dice {
    private var state: UInt64
    init(_ seed: UInt64) { state = seed &* 0x9E37_79B9_7F4A_7C15 | 1 }
    mutating func below(_ count: Int) -> Int {
        state ^= state << 13
        state ^= state >> 7
        state ^= state << 17
        return count <= 0 ? 0 : Int(state % UInt64(count))
    }
    mutating func one<T>(of all: [T]) -> T? { all.isEmpty ? nil : all[below(all.count)] }
}

/// An agent that means harm, or doesn't know better: the messages of all cases with something else in one place, and a person who does anything meanwhile. Nothing falls over, every message is answered in the
/// words of the contract, and a secret stays where it is.
///
/// `ARXENAL_FUZZ_SEEDS=200 swift test --filter A2UIFuzz` looks for longer.
@MainActor @Suite struct A2UIFuzz {
    private static let odd: [Json] = [
        .null, true, .number(-1), .number(0.5), .number(1e300), .number(-1e19), .number(9007199254740992), .string(""), .string("\u{1F600}\r\n\u{301}"), .string("NaN"), .string("2026-02-30"), .string("fill"),
        .string(String(repeating: "a", count: 12_000)), .array([]), .array([.null, .array([.null])]), .object([:]), .object(["@path": .string("/")]), .object(["@path": .string("")]), .object(["@path": .string("/pass")]),
        .object(["@path": .string("//~1~0/9999")]), .object(["@call": .string("@index")]), .object(["id": .string("x"), "label": .number(3), "value": .string("7")]), .object(["component": .string("Page")]),
        .object(["@call": .string("formatString"), "catalogId": .string(Tables.shared.catalogs["basic"] ?? ""), "args": .object(["value": .string("${/pass}${${/list}}")])]), .array([.string("root")])
    ]

    /// The same with something else in a place of it, or without that.
    private func changed(_ value: Json, _ dice: inout Dice) -> Json {
        switch value {
        case .array(var all) where !all.isEmpty && dice.below(5) > 0:
            let at = dice.below(all.count)
            switch dice.below(8) {
            case 0: all.remove(at: at)
            case 1: all.append(all[at])
            default: all[at] = changed(all[at], &dice)
            }
            return .array(all)
        case .object(var all) where !all.isEmpty && dice.below(6) > 0:
            guard let name = dice.one(of: all.names) else { return value }
            switch dice.below(12) {
            case 0: all[name] = nil
            case 1: all[(dice.one(of: ["@path", "~", "__proto__", "id", "children", "value", ""]) ?? "")] = Self.odd[dice.below(Self.odd.count)]
            default: all[name] = changed(all[name] ?? .null, &dice)
            }
            return .object(all)
        default: return Self.odd[dice.below(Self.odd.count)]
        }
    }

    private func person(_ runner: A2UIRunner, _ dice: inout Dice) {
        guard let stage = dice.one(of: runner.stages.surfaces)?.stage else { return }
        switch dice.below(7) {
        case 0: stage.turn(dice.below(9) - 4)
        case 1: stage.press()
        case 2: stage.back()
        case 3: stage.tapBeside()
        default:
            guard let one = dice.one(of: stage.registry.list()) else { return }
            let operations: [ArxOperation] = [
                .invoke(), .invoke(option: one.items.last?.id ?? "secretly"), .set(one.max), .set(-1e300), .write("secretly"), .write("\u{301}\u{1F600}"), .flip(on: true), .flip(on: false), .nudge(1), .nudge(-1000), .move(1),
                .select(option: one.items.first?.id), .choose(one.items.last?.id ?? "x"), .focus(0), .blur, .confirm, .go(to: 7)
            ]
            _ = stage.registry.operate(one.id, operations[dice.below(operations.count)], in: dice.below(2) == 0 ? stage.registry.key : nil)
        }
    }

    @Test func anythingAtAll() throws {
        let seeds = UInt64(ProcessInfo.processInfo.environment["ARXENAL_FUZZ_SEEDS"] ?? "") ?? 2, known = Set(Tables.shared.errors.values.map { String($0.prefix { $0 != "{" }) })
        for seed in 1...seeds {
            for (number, (file, one)) in Contract.cases().enumerated() {
                var dice = Dice(seed &* 1000 + UInt64(number))
                let runner = A2UIRunner(.object(["opens_links": true])), name = "\(file)/\(one["name"]?.text ?? ""), seed \(seed)"
                for step in one["steps"]?.list ?? [] {
                    runner.sent = []
                    if let message = step["send"] {
                        var said = message
                        if var body = message["createSurface"]?.fields {
                            body["sendDataModel"] = true
                            var all = message.fields ?? [:]
                            all["createSurface"] = .object(body)
                            said = .object(all)
                        }
                        if dice.below(3) > 0 { runner.renderer.receive(said.written) }
                        let made = changed(said, &dice)
                        if dice.below(2) == 0 { runner.renderer.receive(made.written) } else { runner.renderer.receive(made.value) }
                    }
                    for _ in 0..<3 { person(runner, &dice) }
                    for (message, _) in runner.sent {
                        if let words = message["error"]?["message"]?.text { #expect(known.contains { $0.isEmpty || words.hasPrefix($0) }, "\(name): \(words)") }
                    }
                }
            }
        }
    }

    /// Whatever an agent makes of it, what somebody typed into a password goes out only by its very place.
    @Test func aSecretStaysWhereItIs() throws {
        let arx = Tables.shared.catalogs["arxenal"] ?? "", basic = Tables.shared.catalogs["basic"] ?? "", secret = "hunter2-secret"
        for seed in 1...UInt64(400) {
            var dice = Dice(seed)
            let runner = A2UIRunner(.object(["opens_links": true]))
            let odd: [String] = [
                #"{"@path":"/"}"#, #"{"@path":"/login"}"#, #"{"@path":"/login/"}"#, #"{"@path":"//login//pass/x"}"#, #"{"@path":"/login/other"}"#,
                #"{"@call":"formatString","catalogId":"\#(basic)","args":{"value":"a${/login/pass}b${/login}${/}"}}"#, #"{"@call":"formatString","catalogId":"\#(basic)","args":{"value":{"@path":"/login/pass"}}}"#,
                #"{"@call":"formatString","catalogId":"\#(basic)","args":{"value":"${formatString(value: ${/login/pass})}"}}"#, #"{"@call":"formatNumber","catalogId":"\#(basic)","args":{"value":{"@path":"/login/pass"}}}"#
            ]
            func any() -> String { odd[dice.below(odd.count)] }
            runner.renderer.receive(#"{"version":"1.0","createSurface":{"surfaceId":"main","catalogId":"\#(arx)","sendDataModel":true,"dataModel":{"login":{"user":"ada"}},"components":[{"id":"root","component":"Page","children":["pass","text","name","go","list"]},"# +
                #"{"id":"pass","component":"SecretField","label":"P","value":{"@path":"/login/pass"},"onChange":{"event":{"name":"typed","context":{"a":\#(any())}}},"onDone":{"event":{"name":"done"}}},"# +
                #"{"id":"text","component":"Text","text":\#(any())},{"id":"name","component":"TextField","label":\#(any()),"value":\#(any()),"onChange":{"event":{"name":"n","context":{"b":[\#(any())]}}}},"# +
                #"{"id":"list","component":"Select","label":"L","choices":[{"label":\#(any())}]},{"id":"go","component":"Button","label":"Go","onPress":{"event":{"name":"go","userMessage":\#(any()),"context":{"c":{"d":\#(any())}}}}}]}}"#)
            runner.entry("pass", on: "main")?.calls["on_change"]?([.string(secret)])
            for call in ["on_done"] { runner.entry("pass", on: "main")?.calls[call]?([.string(secret)]) }
            // The place that it was in is something else by now, and a person types it once more
            let places = ["/login", "/login/pass", "/login/pass/x", "/login/pass/0", ""], others = [#"["a"]"#, #"[["b"]]"#, #""closed""#, "7", "true", "null", "{}", #"{"pass":["c"]}"#, #"{"0":{"pass":"d"}}"#]
            for _ in 0..<4 {
                runner.renderer.receive(#"{"version":"1.0","updateDataModel":{"surfaceId":"main","path":"\#(places[dice.below(places.count)])","value":\#(others[dice.below(others.count)])}}"#)
                _ = runner.stages.surface("main")?.stage.registry.operate("go", .invoke())
                runner.entry("pass", on: "main")?.calls["on_change"]?([.string(secret)])
                _ = runner.stages.surface("main")?.stage.registry.operate("go", .invoke())
            }
            runner.renderer.receive(#"{"version":"1.0","updateComponents":{"surfaceId":"main","components":[{"id":"pass","component":"TextField","label":\#(any()),"value":\#(any())},{"id":"text","component":"Slider","label":"S","value":\#(any())}]}}"#)
            let stage = try #require(runner.stages.surface("main")?.stage)
            _ = stage.registry.operate("go", .invoke())
            let out = runner.sent.map { Json($0.0).written + ($0.1.map { Json($0).written } ?? "") }.joined(), entries = (runner.renderer.entries(of: "main") ?? []).map { Json($0.data).written }.joined()
            #expect(!out.contains(secret) && !runner.opened.joined().contains(secret), "seed \(seed) \(out)")
            #expect(!entries.contains(secret) && !stage.registry.json(.init(app: "a")).contains(secret), "seed \(seed)")
        }
    }
}
