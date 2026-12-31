import Foundation
import SwiftUI
import Testing
@testable import Arxenal
@testable import ArxenalA2UI

/// The contract's files, read where they are.
enum Contract {
    private static let swift = URL(filePath: #filePath).deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
    static let directory = ProcessInfo.processInfo.environment["ARXENAL_CATALOGUE"].map { URL(filePath: $0) } ?? swift.appending(path: "../catalogue")
    static func read(_ path: String) throws -> Json { try JsonReader.read(Data(contentsOf: directory.appending(path: path))) }
    static func missing() throws -> [String: String] {
        let all = try JsonReader.read(Data(contentsOf: swift.appending(path: "missing.json")))["a2ui"]?.fields
        return Dictionary(uniqueKeysWithValues: (all ?? [:]).map { ($0.name, $0.value.text ?? "") })
    }
    static let files = ["surfaces", "wrong", "values", "lists", "actions", "basic", "families", "limits", "safety"]
    static func cases() -> [(file: String, one: Json)] { files.flatMap { file in ((try? read("a2ui/cases/\(file).json"))?["cases"]?.list ?? []).map { (file, $0) } } }
}

extension Json: CustomTestStringConvertible { public var testDescription: String { written } }

/// The same, but for the last digits of a number that isn't whole.
func alike(_ a: Json?, _ b: Json?) -> Bool {
    switch (a, b) {
    case (.number(let a), .number(let b)): a == b || !(a == a.rounded() && b == b.rounded()) && abs(a - b) <= 1e-6 * max(abs(a), abs(b))
    case (.array(let a), .array(let b)): a.count == b.count && zip(a, b).allSatisfy { alike($0, $1) }
    case (.object(let a), .object(let b)): a.count == b.count && a.allSatisfy { alike($0.value, b[$0.name]) }
    default: a == b
    }
}

/// An agent, an app and a person, as a case has them.
@MainActor final class A2UIRunner {
    var sent: [(ArxValue, ArxValue?)] = []
    var opened: [String] = []
    private(set) var renderer: A2UIRenderer!
    private(set) var stages: A2UIStages!
    private var keys: [String: String] = [:]

    init(_ app: Json? = nil) {
        var limits = A2UILimits.standard
        for (name, value) in app?["limits"]?.fields ?? [:] {
            let paths: [String: WritableKeyPath<A2UILimits, Int>] = ["surfaces": \.surfaces, "components": \.components, "drawn": \.drawn, "depth": \.depth, "items": \.items, "text": \.text, "values": \.values,
                                                                       "message_depth": \.messageDepth, "message_values": \.messageValues, "index": \.index, "errors": \.errors, "pattern": \.pattern, "matched": \.matched,
                                                                       "pattern_steps": \.patternSteps, "pattern_work": \.patternWork, "patterns_work": \.patternsWork]
            limits[keyPath: paths[name]!] = Int(value.number ?? 0)
        }
        let pictures = app?["pictures"]?.names ?? []
        let opens: @MainActor (String) -> Void = { [unowned self] address in opened.append(address) }
        let allows: @MainActor (String) -> Bool = { address in pictures.contains { address.hasPrefix($0) } }
        renderer = A2UIRenderer(
            allowsPicture: allows, openURL: app?["opens_links"]?.isTrue == true ? opens : nil, limits: limits, now: { Date(timeIntervalSince1970: 1_798_545_600) },
            send: { [unowned self] message, along in sent.append((message, along)) }
        )
        // Nobody waits for a toast here, so its time never ends
        stages = A2UIStages(renderer) { _ in
            Stage(metrics: Metrics(size: CGSize(width: 466, height: 466), shape: .round, scale: 1), sleep: { _ in try await Task.sleep(for: .seconds(1_000_000)) }, clock: { .zero })
        }
    }

    func key(_ surface: String) -> String? { stages.surface(surface)?.stage.registry.key }

    /// The one with this id and its endings, wherever it is.
    func entry(_ id: String, on surface: String) -> A2UIEntry? {
        func find(_ all: [A2UIEntry]) -> A2UIEntry? {
            for one in all {
                if one.key.replacing("/", with: "-") == id { return one }
                if let inside = find((one.children ?? []) + (one.pages ?? []).flatMap(\.children)) { return inside }
            }
            return nil
        }
        return find(renderer.entries(of: surface) ?? [])
    }

    /// What a person or another program does. Gives what an operation answered.
    func act(_ what: Json) throws -> String? {
        let on = what["on"]?.text ?? "", stage = try #require(stages.surface(on)?.stage, "\(on)")
        if var operation = what["operate"]?.fields {
            if let key = operation["key"]?.text { operation["key"] = .string(try #require(keys[key])) }
            return stage.registry.answer(Json.object(operation).value).outcome.name
        }
        if let name = what["remember_key"]?.text { keys[name] = stage.registry.key }
        if what["press"]?.isTrue == true { stage.press() }
        if let turns = what["turn"]?.number { stage.turn(Int(turns)) }
        if let tell = what["tell"] {
            let id = tell["id"]?.text ?? "", path = tell["call"]?.text ?? "", one = try #require(entry(id, on: on), "\(id)")
            let call = try #require(one.calls[path], "\(id) has no \(path)")
            call(tell["with"]?.list ?? [])
        }
        return nil
    }

    var shows: Json { .object(renderer.surfaceIDs.reduce(into: Fields()) { all, id in all[id] = .array((renderer.entries(of: id) ?? []).map { Json($0.data) }) }) }
    var offers: Json {
        .object(stages.surfaces.reduce(into: Fields()) { all, one in all[one.surfaceID] = .array(one.stage.registry.list().map { Json(offer($0)) }) })
    }

    /// Everything of a step but `send` and `do` is held against what is there. Gives how many steps there were.
    func run(_ steps: [Json], _ name: String) throws {
        var shows = Json.object([:]), offers = Json.object([:]), before: [String: String] = [:]
        for (index, step) in steps.enumerated() {
            let here = "\(name), step \(index)"
            (sent, opened) = ([], [])
            var gave: String?
            if let message = step["send"] { renderer.receive(message.written) }
            if let what = step["do"] { gave = try act(what) }
            #expect(gave == step["gives"]?.text, "\(here) gives")
            let out = sent.map { message, along -> Json in
                var one: Fields = ["message": Json(message)]
                if let along { one["data_model"] = Json(along) }
                return .object(one)
            }
            #expect(alike(.array(out), step["sends"] ?? .array([])), "\(here) sends \(Json.array(out).written) FOR \(step["sends"]?.written ?? "[]")")
            #expect(opened == step["opened"]?.names ?? [], "\(here) opened")
            let now = Dictionary(uniqueKeysWithValues: stages.surfaces.map { ($0.surfaceID, $0.stage.registry.key) })
            #expect(Set(now.filter { before[$0.key] != nil && before[$0.key] != $0.value }.keys) == Set(step["another_key"]?.names ?? []).intersection(before.keys), "\(here) another key \(before) \(now)")
            before.merge(now) { $1 }
            shows = step["shows"] ?? shows
            offers = step["offers"] ?? offers
            #expect(alike(self.shows, shows), "\(here) shows \(self.shows.written) FOR \(shows.written)")
            #expect(alike(self.offers, offers), "\(here) offers \(self.offers.written) FOR \(offers.written)")
        }
    }
}

/// What matters of an affordance, as cases/stage.json has it.
private func offer(_ one: Affordance) -> ArxValue {
    var all: [String: ArxValue] = ["id": .string(one.id), "kind": .string(one.kind.rawValue), "label": .string(one.label)]
    if !one.enabled { all["enabled"] = false }
    if !one.whyDisabled.isEmpty { all["why"] = .string(one.whyDisabled) }
    if let why = one.whyNot { all["why_not"] = .string(why.id) }
    if one.changed { all["changed"] = true }
    if !one.now.isEmpty { all["now"] = .string(one.now) }
    if let confirm = one.confirm { all["confirm"] = .string(confirm.rawValue) }
    if !one.readFirst.isEmpty { all["read_first"] = .string(one.readFirst) }
    if one.learning { all["learning"] = true }
    if !one.assigned.isEmpty { all["assigned"] = .string(one.assigned) }
    if one.held { all["held"] = true }
    if one.passing { all["passing"] = true }
    let focused = one.focused.map { ArxValue.number(Double($0)) } ?? .null
    switch one.kind {
    case .action: break
    case .toggle:
        all["on"] = one.isKnown ? .bool(one.on) : .null
        if let standard = one.standardOn { all["default"] = .bool(standard) }
    case .range:
        (all["value"], all["min"], all["max"]) = (one.isKnown ? .number(one.value) : .null, .number(one.min), .number(one.max))
        if let steps = one.steps { (all["steps"], all["at"]) = (.number(Double(steps)), one.at.map { .number(Double($0)) } ?? .null) }
        if let standard = one.standard { all["default"] = .number(standard) }
        if let says = one.says { all["says"] = .string(says) }
        if let control = one.control { all["control"] = .number(control) }
        if one.mustReach { all["takes_hold"] = "pickup" }
    case .reading:
        all["value"] = !one.isKnown ? .null : one.text.isEmpty ? .number(one.value) : .string(one.text)
        if !one.unit.isEmpty { all["unit"] = .string(one.unit) }
    case .choice:
        (all["items"], all["focused"]) = (.array(one.items.map { .string($0.id) }), focused)
        if let set = one.items.first(where: \.chosen) { all["selected"] = .string(set.id) }
        if !one.standardItem.isEmpty { all["default"] = .string(one.standardItem) }
    case .list:
        (all["items"], all["focused"]) = (.array(one.items.map { .string($0.id) }), focused)
        if one.items.contains(where: \.chosen) { all["chosen"] = .array(one.items.filter(\.chosen).map { .string($0.id) }) }
    }
    return .object(all)
}

@MainActor @Suite struct A2UICases {
    nonisolated static let all = Contract.cases()

    @Test func theyAreThere() throws {
        #expect(Self.all.count == 111)
        #expect(Self.all.reduce(0) { $0 + ($1.one["steps"]?.list?.count ?? 0) } == 479)
        let missing = try Contract.missing()
        #expect(missing.allSatisfy { name, why in !why.isEmpty && Self.all.contains { $0.one["name"]?.text == name } })
    }

    @Test(arguments: all.compactMap { file, one in one["name"]?.text.map { "\(file)/\($0)" } }) func a2uiCase(_ name: String) throws {
        let one = try #require(Self.all.first { "\($0.file)/\($0.one["name"]?.text ?? "")" == name }?.one)
        guard try Contract.missing()[one["name"]?.text ?? ""] == nil else { return }
        try A2UIRunner(one["app"]).run(try #require(one["steps"]?.list), name)
    }

    @Test func functions() throws {
        let file = try Contract.read("a2ui/cases/functions.json"), calls = try #require(file["calls"]?.list), basic = Json.string(try #require(Tables.shared.catalogs["basic"]))
        #expect(calls.count == 94)
        for one in calls {
            let runner = A2UIRunner(), components: Json = .array([
                .object(["id": .string("root"), "component": .string("Column"), "children": .array([.string("go")])]), .object(["id": .string("words"), "component": .string("Text"), "text": .string("Go")]),
                .object(["id": .string("go"), "component": .string("Button"), "child": .string("words"), "action": .object(["event": .object(["name": .string("is"), "context": .object(["is": one["call"] ?? .null])])])])
            ])
            let body: Json = .object(["surfaceId": .string("main"), "catalogId": basic, "components": components, "dataModel": file["data"] ?? .null])
            runner.renderer.receive(Json.object(["version": .string("1.0"), "createSurface": body]).written)
            #expect(runner.sent.isEmpty, "\(one.written) \(runner.sent)")
            _ = try runner.act(.object(["on": .string("main"), "operate": .object(["id": .string("go"), "op": .string("invoke")])]))
            let message = try #require(runner.sent.first, "\(one.written)").0
            if let error = one["error"] {
                #expect(message["error"]?["message"] == error.value && message["error"]?["code"] == "EXECUTION_ERROR", "\(one.written) \(message)")
            } else {
                #expect(alike(message["action"]?["context"]?["is"].map { Json($0) }, one["gives"]), "\(one.written) \(message)")
            }
        }
    }

    @Test func patterns() throws {
        let file = try Contract.read("a2ui/cases/patterns.json"), patterns = try #require(file["patterns"]?.list), none = try #require(file["none"]?.names)
        #expect(patterns.count == 39 && none.count == 41)
        for one in patterns {
            let written = one["pattern"]?.text ?? "", pattern = try Pattern(written)
            for kind in ["found", "not_found"] {
                let texts = one[kind]?.names ?? [], works = (one["work"]?[kind]?.list ?? []).compactMap(\.number)
                #expect(texts.count == works.count, "\(written)")
                for (text, takes) in zip(texts, works) {
                    let takes = Int(takes)
                    var much = 10_000_000, just = takes, less = takes - 1
                    #expect(try pattern.isFound(in: text, work: &much) == (kind == "found"), "\(written) \(kind) in \(text)")
                    #expect(10_000_000 - much == takes, "\(written) in \(text) takes \(10_000_000 - much) and not \(takes)")
                    // Alike everywhere, to the last one: with just as much it is looked for, and with one less it isn't
                    #expect(try pattern.isFound(in: text, work: &just) == (kind == "found") && just == 0, "\(written) in \(text)")
                    #expect(throws: Pattern.Bad.self, "\(written) in \(text)") { try pattern.isFound(in: text, work: &less) }
                    #expect(less == 0, "\(written) in \(text)")
                }
            }
        }
        for one in none { #expect(throws: Pattern.Bad.self, "\(one)") { try Pattern(one) } }
    }
}
