import Foundation
import Testing
@testable import Arxenal

/// What comes of a file of skins that an app reads while it runs: cases/skin_files.json of the catalogue, which all platforms read.
/// That each skin has the colours of its file is in `CatalogueTests`.
@Suite struct SkinFileTests {
    private func cases() throws -> ArxValue { try Catalogue.read("../catalogue/cases/skin_files.json") }
    private func text(_ value: ArxValue) throws -> String { String(decoding: try JSONEncoder().encode(value), as: UTF8.self) }
    private func skins(_ path: ArxValue?) throws -> [ArxValue] { try #require(try Catalogue.read("../catalogue/" + (path?.text ?? ""))["skins"]?.list) }

    /// With something else at that place, or with nothing there.
    private func with(_ value: ArxValue, _ path: ArraySlice<String>, _ instead: ArxValue?) -> ArxValue {
        guard case .object(var all) = value, let name = path.first else { return value }
        all[name] = path.count == 1 ? instead : all[name].map { with($0, path.dropFirst(), instead) }
        return .object(all)
    }

    @Test func filesAreRead() throws {
        for one in try #require(cases()["read"]?.list) {
            let all = try skins(one["file"]), wanted = one["skins"]?.list?.compactMap(\.text)
            let given = try Skin.all(json: try text(one["only"]?.number.map { all[Int($0)] } ?? ["skins": .array(all)]))
            #expect(given.map(\.id) == wanted, "\(one["name"]?.text ?? "")")
            #expect(try given == all.filter { wanted?.contains($0["id"]?.text ?? "") == true }.map { try Skin(from: $0) })
        }
    }

    /// What a system decides about a skin: cases/system.json, which all platforms read.
    @Test func theSystemSaysWhichForm() throws {
        for one in try #require(Catalogue.read("../catalogue/cases/system.json")["form"]?.list) {
            let all = try Skin.all(json: try text(["skins": .array(try skins(one["file"]))]))
            let given = one["skins"]?.list?.compactMap { id in all.first { $0.id == id.text } } ?? []
            #expect(given.count == one["skins"]?.list?.count)
            #expect(given.fit(dark: true)?.id == one["dark"]?.text && given.fit(dark: false)?.id == one["light"]?.text, "\(one["name"]?.text ?? "")")
        }
    }

    @Test func moreContrastIsAsInTheCatalogue() throws {
        let places: [String: KeyPath<Ground, ArxRGB>] = [
            "text": \.text, "muted": \.muted, "outline": \.outline, "outline_faint": \.outlineFaint, "outline_faintest": \.outlineFaintest, "dividing_line": \.dividingLine, "picker_line": \.pickerLine,
            "cell.off.line": \.cellOff.line,
        ]
        let more = try #require(Catalogue.read("../catalogue/cases/system.json")["more_contrast"])
        guard case .object(let same) = more["as"] else { Issue.record("no colours"); return }
        for skin in Skin.all {
            for ground in skin.grounds {
                let strong = ground.stronger
                for (path, other) in same { #expect(strong[keyPath: try #require(places[path])] == ground[keyPath: try #require(places[other.text ?? ""])], "\(skin.id): \(path)") }
                let boxes = ["card": strong.card, "controls.soft.neutral.normal": strong.control(.soft, .neutral)]
                for path in try #require(more["lined"]?.list).compactMap(\.text) {
                    let box = try #require(boxes[path])
                    #expect(box.fill == nil || box.line == ground.outline, "\(skin.id): \(path)")
                }
                // The line between two white keys is on them, and not on the ground
                #expect(strong.keys.line == ground.keys.line)
            }
        }
    }

    @Test func whatIsWrongIsSaid() throws {
        let cases = try cases(), all = try skins(cases["file"]), at = Int(try #require(cases["changed"]?.number))
        for one in try #require(cases["refused"]?.list) {
            var changed = all
            changed[at] = with(all[at], try #require(one["at"]?.text).split(separator: ".").map(String.init)[...], one["value"])
            let error = #expect(throws: FactoryError.self, "\(one["name"]?.text ?? "")") { try Skin.all(json: try text(["skins": .array(changed)])) }
            let said = error?.description ?? "", wanted = one["refused"]
            #expect(said.contains("\"\(wanted?["skin"]?.text ?? "?")\"") && said.contains(wanted?["wrong"]?.text ?? "?"), "\(one["name"]?.text ?? ""): \(said)")
        }
        for text in try #require(cases["no_skins"]?.list).compactMap(\.text) { #expect(throws: (any Error).self, "\(text)") { try Skin.all(json: text) } }
    }
}
