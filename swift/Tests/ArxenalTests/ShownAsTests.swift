import ArxenalMath
import Foundation
import Testing
@testable import Arxenal

/// What a device is told of controls that an app wants to look like a component, or several of them like one: cases/shown_as.json.
@Suite struct ShownAsTests {
    @Test func theCases() throws {
        let file = try Catalogue.read("../catalogue/cases/shown_as.json"), asked = try #require(file["asked"]?.list), together = try #require(file["together"]?.list)
        #expect(asked.count == 35 && together.count == 42)
        for one in asked { #expect(json(ShownAs.gets(control: try #require(one["control"]), device: try #require(one["device"]))) == json(one["gets"]), "\(one["name"]?.text ?? "")") }
        for one in together { #expect(json(ShownAs.gets(page: try #require(one["page"]), device: try #require(one["device"]))) == json(one["gets"]), "\(one["name"]?.text ?? "")") }
        let typed = try #require(file["typed"]?.list)
        #expect(typed.count == 101)
        for one in typed { #expect(json(ShownAs.gets(field: try #require(one["field"]), device: try #require(one["device"]))) == json(one["gets"]), "\(one["name"]?.text ?? "")") }
        #expect(ShownAs.version == 18 && ArxCatalogue.version == 18)
    }

    /// What a device reads without the table: how many options each takes, and which of them can show that none is chosen (288).
    @Test func howManyOptionsAndNone() {
        let choices = ["segmented": 7, "bottom_bar": 7, "radio": 256, "tabs": 256, "wheel": 256]
        #expect(choices.allSatisfy { ArxCatalogue.most[$0.key] == $0.value && ShownAs.table["components"]?[$0.key]?["kind"] == "choice" })
        #expect(ArxCatalogue.none == ["segmented": 4, "radio": 4, "tabs": 4, "bottom_bar": 5])
        #expect(ShownAs.gets(control: ["kind": "choice", "options": 3, "selected": .null, "shown_as": ["component": "bottom_bar"]], device: ["arxenal": 4, "components": ["bottom_bar": [:]]])["shown_as"] == .null)
        // An app from before says neither, and nothing is another for it
        #expect(ShownAs.gets(control: ["kind": "choice", "shown_as": ["component": "wheel"]], device: ["arxenal": 16, "components": ["wheel": [:]]])["shown_as"] != .null)
    }

    /// One range by itself, for who draws them one after the other.
    @Test func oneRangeAsAPart() {
        #expect(ShownAs.fits(["min": 0, "max": 255, "step": 1], as: "red", of: "channels"))
        #expect(!ShownAs.fits(["min": 0, "max": 100, "step": 1], as: "red", of: "channels"))
        #expect(!ShownAs.fits(["min": 0, "max": 255, "step": 1, "has_says": true], as: "red", of: "channels"))           // It needs the value itself
        #expect(ShownAs.fits(["min": 0, "max": 1, "steps": 200, "has_says": true], as: "attack", of: "envelope"))
        #expect(!ShownAs.fits(["min": 0, "max": 1, "steps": 200, "has_says": true], as: "attack", of: "envelope", version: 12))
        #expect(!ShownAs.fits(["min": 0, "max": 1], as: "none", of: "envelope") && !ShownAs.fits(["min": 0, "max": 1], as: "low", of: "none"))
    }

    /// A length of time as it goes from one program to another, and what isn't written like that.
    @Test func aLengthOfTimeIsAText() {
        for (seconds, text) in [(0, "0:00:00"), (60, "0:01:00"), (5400, "1:30:00"), (360_000, "100:00:00"), (8_639_999, "2399:59:59")] {
            #expect(LengthForm.value(ofSeconds: seconds) == text && LengthForm.seconds(ofValue: text) == seconds)
        }
        for text in ["", "5400", "1:30", "01:30:00", "1:60:00", "1:3:00", "2400:00:00", "99999999999999999999:00:00", "-1:00:00", "1:30:00:00"] { #expect(LengthForm.seconds(ofValue: text) == nil, "\(text)") }
        // An app that says more than anybody could count is told of no component, and nothing falls over
        let huge: ArxValue = ["type": "duration", "value": "99999999999999999999:00:00", "limits": ["max": "0:01:00"], "shown_as": ["component": "duration_field"]]
        #expect(ShownAs.gets(field: huge, device: ["arxenal": 15, "enters": ["duration"], "components": ["duration_field": [:]]])["shown_as"] == .null)
    }

    /// What comes of what somebody enters where a device draws the whole field: the half of it that is the kit's. The other half is an engine's.
    @MainActor @Test func whatSomebodyEnters() throws {
        let all = try #require(try Catalogue.read("../catalogue/cases/shown_as.json")["entered"]?.list)
        #expect(all.count == 65)
        for one in all {
            let name = one["name"]?.text ?? "", entered = try #require(one["entered"]), kit = try #require(one["kit"]), field = try #require(one["field"])
            let component = try #require(entered["component"]?.text), from = try #require(entered["from"]?.text), typed = try #require(entered["typed"]?.text)
            guard component != "clock" else {           // It has no reason to give
                let clock = ClockModel(ClockOptions(time: from))
                #expect(clock.set(typed) == (kit["takes"] != nil), "\(name)")
                continue
            }
            switch component {
            case "scale_chooser":
                let scale = ScaleChooserModel(ScaleChooserOptions(label: "Field")), stage = catalogueStage()
                stage.add(scale)
                #expect(stage.registry.operate("field", .write(from)) == .done && scale.value == from && stage.registry.operate("field", .write(typed)) == .done && scale.value == kit["takes"]?.text, "\(name)")
                continue
            case "calendar":            // It has no reason to give either
                let days = CalendarModel(CalendarOptions(date: ArxDate(from).map { .day($0) }, allowEmpty: field["limits"]?["empty"] == true, last: field["limits"]?["last"]?.text ?? ""))
                #expect(days.value == from && days.set(typed.isEmpty ? .empty : ArxDate(typed).map { .day($0) }) == (kit["takes"] != nil) && days.value == kit["takes"]?.text ?? from, "\(name)")
                continue
            case "unseen_field":        // What it was entered from is the mark, and the one that the app is told
                var told: [String] = []
                let text = UnseenFieldModel(UnseenFieldOptions(label: "Field", entered: true, mark: from, onDone: { text, was, _ in told += [text, was] })), stage = catalogueStage()
                stage.add(text)
                #expect(text.setValue(typed), "\(name)")
                stage.focus(text, hold: true)
                #expect(stage.enter() && told == [kit["takes"]?.text ?? "", from], "\(name): \(told)")
                if let others = kit["others"]?.text { #expect(stage.registry.list().first?.label == others && !stage.registry.json(.init(app: "a")).contains(typed), "\(name)") }
                continue
            default: break
            }
            // As whoever draws it makes the component: with those limits, and what is in it is a text in the one form of the type
            var options: [String: ArxValue] = ["label": "Field"], isEmpty = false, isLength = component == "duration_field"
            if case .object(let limits) = field["limits"] ?? [:] {
                for (limit, value) in limits {
                    switch limit {
                    case "empty": isEmpty = value == true
                    case "max" where component == "note_field": options["max"] = value.text.flatMap(Double.init).map { .number($0) }
                    default: options[limit] = isLength ? value.text.flatMap(LengthForm.seconds(ofValue:)).map { ArxValue($0) } ?? value : value
                    }
                }
            }
            options["allow_empty"] = .bool(isEmpty)
            if ["text_field", "search_field"].contains(component) { options["max_length"] = 200 }
            let subject = try Subject(component, options), stage = catalogueStage()
            func value() -> String { isLength ? Int(subject.value()).map(LengthForm.value(ofSeconds:)) ?? "" : subject.value() }
            stage.add(subject.model)
            try subject.say(isLength ? String(try #require(LengthForm.seconds(ofValue: from))) : from)
            #expect(value() == from, "\(name)")
            let isTaken = subject.set(typed)
            if let takes = kit["takes"]?.text { #expect(isTaken && value() == takes && subject.whyNot(typed) == nil, "\(name): \(value())") } else {
                #expect(!isTaken && value() == from && subject.whyNot(typed)?.id == kit["why"]?.text, "\(name): \(subject.whyNot(typed)?.id ?? "fine")")
            }
            if let says = kit["says"]?.text {           // Somebody else has changed it meanwhile
                let before = value()
                (subject.model as? ColorFieldModel)?.setNow(field["value"]?.text ?? "")
                #expect(subject.field?.aside == says && value() == before, "\(name)")
            }
            if let others = kit["others"]?.text { #expect(stage.registry.list().first?.label == others && !stage.registry.json(.init(app: "a")).contains(typed), "\(name)") }
        }
    }
}
