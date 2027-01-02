import Foundation
import ArxenalMath
import SwiftUI
import Testing
@testable import Arxenal

/// All that the kit says itself comes from the catalogue, can be said in another language, and never makes an id. One after the other, as they all change the words.
@MainActor @Suite(.serialized) struct WordTests {
    private static let overlays: Set<String> = ["dialog", "sheet", "popover", "chooser", "drawer", "toast", "hint"]

    @Test func theyAreThoseOfTheCatalogue() throws {
        let file = try Catalogue.read("../catalogue/cases/words.json"), theirs = try #require(file["words"]?.list)
        #expect(theirs.count == ArxWords.all.count && theirs.count == 568, "\(theirs.count)")
        for (ours, theirs) in zip(ArxWords.all, theirs) {
            #expect(ours == ArxWord(id: theirs["id"]?.text ?? "", words: theirs["words"]?.text ?? "", one: theirs["one"]?.text, used: theirs["used"]?.text ?? "", isOnlyReadOut: theirs["read_out"] == true))
        }
        for one in try #require(file["filled_in"]?.list) {
            guard case .object(let with) = one["with"] else { throw FactoryError.missing("with") }
            #expect(ArxWords.words(one["id"]?.text ?? "", with.compactMapValues(\.text)) == one["gives"]?.text, "\(one)")
        }
        #expect(file["for_many"] == ArxValue(ArxWords.forMany))
        #expect(ArxWords.joined(["Outside", "", "7 C", "+2"]) == "Outside, 7 C, +2" && ArxWords.joined([]).isEmpty && ArxWords.joined(["", "One"]) == "One")
        #expect(ArxWords.sentences(["Rain at noon", "Take a coat."]) == "Rain at noon. Take a coat." && ArxWords.sentences(["Delete it?", "", "It is gone."]) == "Delete it? It is gone.")
        #expect(ArxWords.filled("{a} {b} {c} {", ["a": "{b}", "b": "x"]) == "{b} x {c} {")
    }

    /// What is between quotes in a line, without what is put into it. What is between quotes in there comes by itself.
    static func literals(_ line: String) -> [String] {
        var done: [String] = [], open: [(text: String, depth: Int)] = [], isInside = false, rest = line[...]
        while let letter = rest.popFirst() {
            if isInside {
                switch letter {
                case "\\" where rest.first == "(":
                    rest.removeFirst()
                    open[open.count - 1].depth = 1
                    isInside = false
                case "\\": if let next = rest.popFirst() { open[open.count - 1].text.append(next) }
                case "\"":
                    done.append(open.removeLast().text)
                    isInside = false
                default: open[open.count - 1].text.append(letter)
                }
            } else if letter == "\"" {
                open.append(("", 0))
                isInside = true
            } else if letter == "/", rest.first == "/", open.isEmpty {
                break
            } else if !open.isEmpty, letter == "(" || letter == ")" {
                open[open.count - 1].depth += letter == "(" ? 1 : -1
                if open[open.count - 1].depth == 0 {
                    open[open.count - 1].text.append("(")
                    isInside = true
                }
            }
        }
        return done
    }

    @Test func literalsAreFound() {
        #expect(Self.literals(#"a("x \(b ? "y z" : "(\(c(1)))") w", "\"q\"") // "no""#) == ["y z", "(()", "x ( w", "\"q\""])
    }

    /// Whatever is between quotes in the source, but for the gallery, which is an app and has words of its own.
    @Test func nothingIsSaidInTheSource() throws {
        let sources = URL(filePath: #filePath).deletingLastPathComponent().appending(path: "../../Sources").standardizedFileURL
        let files = try #require(FileManager.default.enumerator(at: sources, includingPropertiesForKeys: nil)).compactMap { $0 as? URL }.filter { $0.pathExtension == "swift" }
        #expect(files.count > 30)
        // What is wrong with the data that somebody wrote is for that person, and names are the same in every language
        let allowed: [String: [String]] = [
            "Factory.swift": ["There is no", "can't be left out", "has to be", "can only be opened on a stage", "the name of an icon", "or a number", "left out: a picture", "the id of a component", "a list of", "one of ",
                              "some of ", "an object", "a text", "a number", "a whole number", "true or false", "a day such as", "a colour such as", "a list", "objects with the name", "the data of",
                              "The skin ", "make its file again"],
            "Reason.swift": ["ArxReasons"], "ArxWords.swift": ["ArxWords"],       // Tables of the app
            "Ground.swift": ["one of: ", "a colour such as", "a whole number", "a name that the kit knows", "true or false", "ten colours", "a list with a skin in it"],
            "Theme.swift": ["background's text on", "muted on "],            // For the tests of a skin
            "Net.swift": ["Telnet", "Syslog", "DNS over TLS", "Home Assistant", "MQTT over TLS", "Printer"],
            "Typing.swift": ["SecretFieldOptions(label", "UnseenFieldOptions(label", "not set", "not known"]                       // What a debugger shows
        ]
        let drawn = try Regex(#"\bText\(""#)
        let english = try Regex(#"[A-Z][a-z]{2,}|\b[a-z]{2,}[ ,]+[a-z]{2,}|\b(?:part|group|byte|box|letter|hosts?|found)\b [\\(]"#)
        let sentence = try Regex(#"[A-Za-z]{2,}[ ,]+[a-z]{2,}"#)
        for file in files where !file.path.contains("/Generated/") && !["Gallery.swift", "SoundSamples.swift", "SurfaceSamples.swift"].contains(file.lastPathComponent) {
            // Single words in there are names that an agent writes, such as "Button" and "surfaceId". All that is said to it or to a person comes from the contract
            let name = file.lastPathComponent, english = file.path.contains("/ArxenalA2UI/") ? sentence : english
            for (number, line) in try String(contentsOf: file, encoding: .utf8).components(separatedBy: "\n").enumerated() where !line.trimmingCharacters(in: .whitespaces).hasPrefix("//") {
                #expect(line.firstMatch(of: drawn) == nil, "\(name):\(number + 1) draws a text that nobody can translate")
                for text in Self.literals(line) where text.firstMatch(of: english) != nil {
                    #expect(allowed[name]?.contains { text.contains($0) } == true, "\(name):\(number + 1) says \"\(text)\"")
                }
            }
        }
    }

    /// Runs something while every word is its id in brackets.
    private func inBrackets(_ test: () throws -> Void) rethrows {
        ArxWords.translate = { id, _ in "\u{27E8}\(id)\u{27E9}" }
        defer { ArxWords.translate = nil }
        try test()
    }

    /// The same pages with other words have the same ids.
    @Test func noIdIsMadeFromAWord() throws {
        func ids(_ page: ArxValue) throws -> [[String]] {
            let stage = catalogueStage()
            try Factory.page(try #require(page["options"]?.list), on: stage)
            return [stage.all.map(\.id), stage.registry.list().flatMap { [$0.id, $0.chooseFrom] + $0.items.map(\.id) }, stage.registry.contexts.map(\.id)]
        }
        for page in try Catalogue.pages() {
            let before = try ids(page)
            try inBrackets {
                let after = try ids(page)
                #expect(after == before, "\(page["name"]?.text ?? "")")
            }
        }
    }

    /// Without any label, what a thing is called is all from the words, and its id is that of the catalogue all the same.
    @Test func whatHasNoLabelIsCalledByAWord() throws {
        guard case .object(let fixed) = try Catalogue.read("../catalogue/cases/ids.json")["fixed"] else { throw FactoryError.missing("fixed") }
        for component in try Catalogue.components() {
            let name = try #require(component["name"]?.text)
            guard let id = fixed[name]?.text else { continue }
            var data: [String: ArxValue] = [:]
            for option in component["options"]?.list ?? [] where option["required"] == true {
                let kind = option["type"]?.text ?? ""
                data[option["name"]?.text ?? ""] = kind == "icon" ? "heart" : kind == "int" ? 1 : kind == "callback" ? true : kind == "enum" ? option["values"]?.list?.first ?? "" : kind.hasPrefix("list") ? [] : ""
            }
            if ["card", "network_row"].contains(name) { data["on_press"] = true }
            if name == "alert" { data["can_close"] = true }
            if ["hold_to_confirm", "slide_to_confirm", "read_first", "combo_box"].contains(name) { continue }       // They have no word of their own for a label
            if name == "tree" { data["nodes"] = [] }
            if name == "now_playing" { (data["seconds"], data["on_seek"]) = (10, true) }
            if name == "transport" { (data["on_previous"], data["on_next"]) = (true, true) }
            try inBrackets {
                let stage = catalogueStage(), one = try Factory.add(name, data, to: stage)
                #expect(one.id == id, "\(name)")
                guard !Self.overlays.contains(name) else { return }
                for offered in one.affordances {
                    for said in [offered.label] + offered.items.map(\.label) where !said.isEmpty {
                        #expect(said.hasPrefix("\u{27E8}") || Letters.count(said) == 1 || said.hasPrefix("#"), "\(name): \(said)")
                    }
                }
                guard let field = one as? any FieldDrawing else { return }
                #expect(field.what.hasPrefix("\u{27E8}") && (0..<field.stops).allSatisfy { field.partName($0).hasPrefix("\u{27E8}") }, "\(name)")
            }
        }
    }

    /// Words that are the default of an option are those of the app's language, too.
    @Test func defaultsAreTranslated() throws {
        #expect(ComboBoxOptions().hint == "Choose" && SelectOptions().hint == "Choose" && SearchFieldOptions().placeholder == "Search")
        try inBrackets {
            #expect(SelectOptions().hint == "\u{27E8}choose\u{27E9}")
            let field = try Factory.make("search_field") as? SearchFieldModel
            #expect(field?.options.placeholder == "\u{27E8}search\u{27E9}")
            #expect(CalendarModel(CalendarOptions(date: .day(ArxDate(year: 2026, month: 5, day: 1)))).monthName == "\u{27E8}may\u{27E9}")
        }
        #expect(CalendarModel(CalendarOptions(date: .day(ArxDate(year: 2026, month: 5, day: 1)))).affordances[0].items[0].label == "1 May")
    }

    /// A language with other forms than English, by a function and by a table of the app, which the system reads.
    @Test func otherLanguagesHaveOtherForms() throws {
        ArxWords.translate = { id, count in id == "hosts" ? count == "1" ? "{n} a" : count == "2" ? "{n} b" : "{n} c" : nil }
        defer { ArxWords.translate = nil }
        #expect(ArxWords.hosts(n: "2") == "2 b" && ArxWords.hosts(n: "254") == "254 c" && ArxWords.found(n: "3") == "3 found")
        // What isn't a number is asked for as a large one, and said as it is
        nonisolated(unsafe) var asked: [String] = []
        ArxWords.translate = { id, count in
            asked.append(count ?? "")
            return id == "joined" ? "{after} / {before}" : nil
        }
        #expect(ArxWords.hosts(n: "2^64") == "2^64 hosts" && ArxWords.back == "Back" && asked == ["100", ""])
        #expect(ArxWords.joined(["a", "b", "c"]) == "c / b / a")
        // What Xcode makes of a String Catalog such as Translations/ArxWords.xcstrings
        let bundle = FileManager.default.temporaryDirectory.appending(path: "ArxWords-\(UUID().uuidString).bundle"), language = bundle.appending(path: "en.lproj")
        try FileManager.default.createDirectory(at: language, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: bundle) }
        let forms: [String: Any] = ["hosts": ["NSStringLocalizedFormatKey": "%1$#@n@", "n": ["NSStringFormatSpecTypeKey": "NSStringPluralRuleType", "NSStringFormatValueTypeKey": "lld", "one": "one: {n}", "other": "many: {n}"]]]
        try PropertyListSerialization.data(fromPropertyList: forms, format: .xml, options: 0).write(to: language.appending(path: "ArxWords.stringsdict"))
        try PropertyListSerialization.data(fromPropertyList: ["alpha_percent": "{n}% da"], format: .xml, options: 0).write(to: language.appending(path: "ArxWords.strings"))
        let own = try #require(Bundle(url: bundle))
        func found(_ id: String, _ count: String?) -> String? { ArxWords.inCatalog(id, table: "ArxWords", count: count, of: own) }
        #expect(found("hosts", "1") == "one: {n}" && found("hosts", "7") == "many: {n}" && found("hosts", "2^64") == "many: {n}")
        #expect(found("alpha_percent", nil) == "{n}% da" && found("back", nil) == nil)
    }

    /// The String Catalogs for apps have every word and every reason.
    @Test func thereIsSomethingToTranslate() throws {
        for (name, ids) in [("ArxWords", ArxWords.all.map(\.id)), ("ArxReasons", Reason.all.map(\.id))] {
            guard case .object(let all) = try Catalogue.read("Translations/\(name).xcstrings")["strings"] else { throw FactoryError.missing(name) }
            #expect(Set(all.keys) == Set(ids))
        }
    }
}
