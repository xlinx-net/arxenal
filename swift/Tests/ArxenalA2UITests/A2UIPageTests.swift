import Foundation
import Testing
@testable import Arxenal
@testable import ArxenalA2UI

/// Every page of the catalogue, said by an agent: the same components with the same options, and the same offers but for their ids. And the tables that the renderer goes by.
@MainActor @Suite struct A2UIPages {
    nonisolated static let pages: [Json] = {
        let all = (try? FileManager.default.contentsOfDirectory(at: Contract.directory.appending(path: "pages"), includingPropertiesForKeys: nil)) ?? []
        return all.filter { $0.pathExtension == "json" }.sorted { $0.path < $1.path }.compactMap { try? JsonReader.read(Data(contentsOf: $0)) }
    }()
    /// Those that have one root. What has a search beside a list has none.
    nonisolated static let withARoot = pages.filter { ($0["options"]?.list?.count ?? 0) == 1 || $0["options"]?.list?.first?["component"] == .string("page") }

    nonisolated static func pascal(_ name: String) -> String { name.split(separator: "_").map { $0.prefix(1).uppercased() + $0.dropFirst() }.joined() }

    /// A page as A2UI's flat list of components, as `as_surface()` in tools/a2ui.py has it.
    struct Surfaced {
        var made: [Json] = []
        var ids: [String: String] = [:]
        private var count = 0

        init(_ entries: [Json]) {
            var number = 0
            func name(_ all: [Json]) {
                for one in all {
                    if let id = one["id"]?.text ?? one["label"]?.text?.lowercased() { ids[id] = "c\(number)" }
                    number += 1
                    name(one["children"]?.list ?? [])
                    for page in one["pages"]?.list ?? [] { name(page["children"]?.list ?? []) }
                }
            }
            name(entries)
            if let first = entries.first { _ = add(first, over: Array(entries.dropFirst())) }
        }

        private mutating func add(_ entry: Json, over: [Json]? = nil) -> Json {
            let name = entry["component"]?.text ?? "", id = over == nil ? "c\(count)" : "root"
            count += 1
            var fields = said(entry, Tables.shared.components[name]?.properties ?? [])
            (fields["id"], fields["component"]) = (.string(id), .string(A2UIPages.pascal(name)))
            let children = (entry["children"]?.list ?? []).map { add($0) } + (over ?? []).map { add($0) }
            if entry["children"] != nil || !children.isEmpty { fields["children"] = .array(children) }
            if let pages = entry["pages"]?.list { fields["pages"] = .array(pages.map { page in .object(["label": page["label"] ?? .null, "children": .array((page["children"]?.list ?? []).map { add($0) })]) }) }
            made.append(.object(fields))
            return .string(id)
        }

        private func said(_ given: Json, _ properties: [Property]) -> Fields {
            var made = Fields()
            for (name, value) in given.fields ?? [:] {
                guard let property = properties.first(where: { $0.option == name }) else { continue }
                made[property.key] = switch (property.kind, value) {
                case (_, .null): .object(["@path": .string("/unknown")])
                case (.action, .bool(true)): .object(["event": .object(["name": .string(name)])])
                case (.component, .string(let id)): .string(ids[id] ?? id)
                case (.records, .array(let all)): .array(all.map { .object(said($0, property.fields)) })
                case (.options, _): .object(said(value, Tables.shared.components[property.of]?.properties ?? []))
                default: value
                }
            }
            return made
        }
    }

    /// Null for a field without data is one that nobody has filled in yet, and not one that nobody knows (309): as if it were left out.
    private func asAnAgentMeansIt(_ entry: Json) -> Json {
        guard var fields = entry.fields else { return entry }
        for one in Tables.shared.components[entry["component"]?.text ?? ""]?.properties ?? [] where !one.nullable && one.option.flatMap({ fields[$0] }) == .null { fields[one.option ?? ""] = nil }
        if let children = entry["children"]?.list { fields["children"] = .array(children.map(asAnAgentMeansIt)) }
        return .object(fields)
    }

    /// Without ids and without what a renderer adds to keep what a person changes.
    private func plain(_ entry: Json, _ wanted: Json?) -> Json {
        var made = Fields()
        for (name, value) in entry.fields ?? [:] {
            guard !["id", "about", "transport"].contains(name), !name.hasPrefix("on_") || wanted?[name] != nil, !(entry["component"] == .string("countdown") && name == "on_done") else { continue }
            if entry["component"] == .string("chooser"), name == "list" { continue }
            switch name {
            case "children": if value != .array([]) { made[name] = .array((value.list ?? []).enumerated().map { plain($1, wanted?[name]?.at([String($0)])) }) }
            case "pages": made[name] = .array((value.list ?? []).enumerated().map { index, page in
                .object(["label": page["label"] ?? .null, "children": .array((page["children"]?.list ?? []).enumerated().map { plain($1, wanted?[name]?.at([String(index), "children", String($0)])) })])
            })
            default: made[name] = value
            }
        }
        return .object(made)
    }

    @Test func theyAreThere() { #expect(Self.pages.count == 70 && Self.withARoot.count == 68) }

    @Test(arguments: withARoot.compactMap { $0["name"]?.text }) func aPageAsAnAgentSaysIt(_ name: String) throws {
        let options = try #require(Self.pages.first { $0["name"]?.text == name }?["options"]?.list).map(asAnAgentMeansIt), runner = A2UIRunner(.object(["pictures": .array([.string("")])]))
        let written = try #require(Self.pages.first { $0["name"]?.text == name }?["options"]?.list)
        let body: Json = .object(["surfaceId": .string("main"), "catalogId": .string(try #require(Tables.shared.catalogs["arxenal"])), "components": .array(Surfaced(written).made)])
        runner.renderer.receive(Json.object(["version": .string("1.0"), "createSurface": body]).written)
        #expect(runner.sent.isEmpty, "\(name) \(runner.sent)")
        let shown = (runner.renderer.entries(of: "main") ?? []).map { Json($0.data) }
        let (ours, theirs) = (Json.array(shown.enumerated().map { plain($1, options.indices.contains($0) ? options[$0] : nil) }), Json.array(options.map { plain($0, $0) }))
        #expect(alike(ours, theirs), "\(name) \(ours.written) FOR \(theirs.written)")

        // The same page made by the factory offers the same
        let stage = Stage(metrics: Metrics(size: CGSize(width: 466, height: 466), shape: .round, scale: 1), sleep: { _ in try await Task.sleep(for: .seconds(1_000_000)) }, clock: { .zero })
        try Factory.page(options.map(\.value), on: stage)
        func offers(_ stage: Stage?) -> [Affordance] { (stage?.registry.list() ?? []).map { one in
            var one = one
            (one.id, one.chooseFrom, one.together) = ("", "", "")
            return one
        } }
        let made = offers(runner.stages.surface("main")?.stage), wanted = offers(stage)
        #expect(made.map(\.label) == wanted.map(\.label) && made.map(\.kind) == wanted.map(\.kind), "\(name) \(made.map(\.label)) FOR \(wanted.map(\.label))")
        for (one, other) in zip(made, wanted) where one != other { Issue.record("\(name) \(one) FOR \(other)") }
    }

    // MARK: The tables

    @Test func theyHaveWhatTheCatalogHas() throws {
        let catalog = try #require(Contract.read("a2ui/arxenal.catalog.json")["components"]?.fields), ours = Tables.shared.components
        #expect(catalog.count == ours.count && ours.count == 157)
        for (name, one) in catalog {
            let properties = try #require(Tables.shared.byName[name].flatMap { ours[$0]?.properties }, "\(name)"), parts = [one] + (one["allOf"]?.list ?? [])
            let wanted = Set(parts.flatMap { $0["properties"]?.fields?.names ?? [] } + (parts.contains { $0["$ref"] != nil } ? ["@checks"] : [])).subtracting(["component"])
            #expect(Set(properties.map(\.key)) == wanted, "\(name)")
            #expect(Set(properties.filter(\.required).map(\.key)) == Set(parts.flatMap { $0["required"]?.names ?? [] }).subtracting(["component"]), "\(name)")
        }
    }

    @Test func whatIsWrittenIsThere() {
        for (name, writes) in Tables.shared.writes {
            let properties = Tables.shared.components[name]?.properties ?? []
            #expect(!properties.isEmpty, "\(name)")
            for write in writes {
                let on = properties.first { $0.option == write.on }, into = properties.first { $0.option == write.into }, known = write.into.isEmpty ? properties : into?.fields ?? []
                #expect(on?.kind == .action, "\(name).\(write.on)")
                for (option, arg) in write.puts + write.place { #expect(known.contains { $0.option == option } && on?.args.contains(arg) == true, "\(name).\(write.on) \(option)") }
                for option in write.options { #expect(properties.contains { $0.option == option }, "\(name) \(option)") }
            }
        }
        #expect(Set(Tables.shared.icons.values).allSatisfy { ArxIcon(named: $0) != nil })
        #expect(Set(Tables.shared.closes.keys).union(Tables.shared.secret.keys).union(Tables.shared.fillsTheScreen).isSubset(of: Tables.shared.components.keys))
    }
}
