import SwiftUI
import Testing
@testable import Arxenal

/// Every operation of every component answers what `operations` in the catalogue says, given exactly what it was `tried` with there, and changes something
/// only if that is `done`.
@MainActor @Suite struct OperationTests {
    /// What there is in a document without what counts up, and where the dial is.
    private func state(_ stage: Stage) -> String {
        json(.array(stage.registry.list().map(StageRunner.offer))) + json(.string("\(stage.focused?.id ?? "") \(stage.focusedStop) \(stage.isHeld)"))
    }

    /// A new stage with an entry on it, and the affordance that it is about. What a popover is about is a badge.
    private func made(_ entry: ArxValue, _ of: String) throws -> (Stage, String)? {
        let stage = catalogueStage()
        guard case .object(var options) = entry, let name = options.removeValue(forKey: "component")?.text else { throw FactoryError.missing("entry") }
        if options["about"] == "badge" { stage.add(BadgeModel()) }
        let one = try Factory.add(name, options, to: stage)
        let id = of.replacing("<id>", with: one.id).replacing("<transport.id>", with: entry["transport"]?["id"]?.text ?? "player")
        return stage.registry.list().contains { $0.id == id } ? (stage, id) : nil
    }

    @Test func everyOperationAnswersAsItSays() throws {
        let all = ["invoke", "set", "flip", "nudge", "move", "select", "focus", "blur", "confirm", "choose"], words = Set(try #require(Catalogue.read("../catalogue/components.json")["given"]).keys)
        var count = 0, there = 0
        for component in try Catalogue.components() {
            let name = try #require(component["name"]?.text)
            for of in component["operations"]?.list ?? [] {
                guard case .object(let takes) = of["takes"], case .object(let tried) = of["tried"], let entry = of["entry"], let id = of["of"]?.text else { throw FactoryError.missing("\(name)") }
                #expect(Set(takes.keys) == Set(all) && Set(tried.keys) == Set(all), "\(name)")
                for (op, answers) in takes {
                    guard case .object(let answers) = answers, case .object(let inputs) = tried[op] else { throw FactoryError.missing("\(name) \(op)") }
                    there += answers.count
                    #expect(Set(answers.keys) == Set(inputs.keys) && words.isSuperset(of: answers.keys), "\(name) \(op)")
                    for (given, wanted) in answers {
                        let here = "\(name) \(id): \(op) with \(given) \(json(inputs[given]))"
                        guard case .object(var operation) = inputs[given] else { throw FactoryError.missing(here) }
                        let (stage, id) = try #require(try made(entry, id), "\(here): it isn't there")
                        #expect(stage.registry.list().first { $0.id == id }?.kind.rawValue == of["kind"]?.text, "\(here)")
                        if let from = operation.removeValue(forKey: "from") { #expect(stage.registry.operate(["id": .string(id), "op": "set", "value": from]) == .done, "\(here)") }
                        if operation["key"] == "now" { operation["key"] = .string(stage.registry.key) }
                        (operation["id"], operation["op"]) = (.string(id), .string(op))
                        let before = state(stage), gave = stage.registry.operate(.object(operation)).name
                        #expect(.string(gave) == wanted, "\(here)")
                        if gave != "done" { #expect(state(stage) == before, "\(here) changed something") }
                        count += 1
                    }
                }
            }
        }
        #expect(count == there && count == 4842, "\(count) of \(there)")
        print("Operations tried: \(count) of \(there)")
    }
}
