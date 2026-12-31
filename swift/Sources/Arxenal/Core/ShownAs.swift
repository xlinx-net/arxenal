import ArxenalMath
import Foundation

/// What an app may ask for when it wants a control on another device to look like one of the kit's components, or several of them to be one, or has a value of a type: `shown_as.json` of the catalogue, and what comes of asking. A device
/// that draws such controls holds to it, so that all of them draw the same things alike. It is all or plain: whatever doesn't fit is drawn as the plain controls that it is.
public enum ShownAs {
    /// The file, as the catalogue has it.
    public static let table: ArxValue = {
        guard let url = Bundle.module.url(forResource: "shown_as", withExtension: "json"), let data = try? Data(contentsOf: url), let all = try? ArxValue(json: data) else { preconditionFailure("shown_as.json") }
        return all
    }()
    /// The catalogue that this kit has, for a device to say.
    public static let version = ArxCatalogue.version

    private static let mostLetters = 32         // Of a word, such as the name of a card

    private static func object(_ value: ArxValue?) -> [String: ArxValue] { if case .object(let all) = value { all } else { [:] } }
    private static func version(_ value: ArxValue?) -> Double { value?["since"]?.number ?? .infinity }

    // MARK: One control

    private static func fits(_ option: ArxValue, _ value: ArxValue) -> Bool {
        if option["type"] == "bool" { if case .bool = value { return true } else { return false } }
        guard let word = value.text, (1...mostLetters).contains(word.unicodeScalars.count) else { return false }
        return option["type"] == "word" || option["type"]?.list?.contains(value) == true
    }

    /// Of what was asked for, what the component has as a look, and the device knows.
    private static func known(_ asked: [String: ArxValue], _ options: ArxValue?, _ version: Double) -> [String: ArxValue] {
        var found = asked.filter { name, value in options?[name].map { self.version($0) <= version && fits($0, value) } ?? false }
        if asked["face_up"] == false { found["card"] = nil }        // Which one it is nobody says, also if the app did
        return found
    }

    /// What a device is told of a control for which an app asked to be shown as a component.
    ///
    /// - Parameters:
    ///   - control: Its `kind`, what was asked for as `shown_as`, and of a list its `items`, what was asked for each, and `total`. Of a choice how many `options` it has, and `selected`, null while none is
    ///     chosen or nobody knows which.
    ///   - device: The version of the catalogue that it has as `arxenal`, and the `components` that it draws, by name.
    /// - Returns: `shown_as`, null if it shows the plain kind, and of a list its `items` and how many can be shown `at_once`. Whether the names of a choice fit only the device can say, with
    ///   ``ArxSegmented/fits(_:width:skin:metrics:)`` and its like.
    public static func gets(control: ArxValue, device: ArxValue) -> ArxValue {
        let asked = object(control["shown_as"]), items = control["items"]?.list ?? [], name = asked["component"]?.text ?? "", kind = control["kind"], version = device["arxenal"]?.number ?? 0
        var plain: [String: ArxValue] = ["shown_as": .null]
        if kind == "list" { plain["items"] = .array(items.map { _ in .null }) }
        guard let one = table["components"]?[name], let drawn = device["components"]?[name], one["kind"] == kind else { return .object(plain) }
        let most = one["most"]?.number ?? 0, room = min(drawn["items"]?.number ?? most, most), total = control["total"]?.number ?? Double(items.count)
        if kind == "list", one["window"] != true, total > room { return .object(plain) }
        if kind == "choice", let options = control["options"]?.number {
            guard options > 0, options <= room else { return .object(plain) }                                       // There are too many
            if control["selected"] == .null, Self.version(one["none"]) > version { return .object(plain) }           // It would show one as if it were chosen
        }
        var found: [String: ArxValue] = ["shown_as": .object(["component": .string(name)].merging(known(asked, one["options"], version)) { $1 })]
        guard kind == "list" else { return .object(found) }
        found["items"] = .array(items.map { each in
            let looks = known(object(each), one["item"], version)
            return looks.isEmpty ? .null : .object(looks)
        })
        found["at_once"] = .number(min(total, room))
        return .object(found)
    }

    // MARK: Several that are one

    /// Whether steps so large go in there a whole number of times.
    private static func goes(_ ends: Double, by each: Double) -> Bool {
        let times = each > 0 ? ends / each : 0
        return times >= 1 - 1e-6 && abs(times - times.rounded()) < 1e-6
    }

    /// Whether a component can draw this range as that part, without writing a number that isn't so.
    ///
    /// - Parameters:
    ///   - way: What the range says of itself: `min`, `max`, `step` or `steps`, `scale`, `unit`, and `has_says` if the app has words of its own for it.
    ///   - part: The part's name, such as "attack".
    ///   - component: The component's name.
    ///   - others: The ways of the other parts, by their names, as one may have to be the same as another.
    ///   - version: The catalogue that the device has.
    public static func fits(_ way: ArxValue, as part: String, of component: String, beside others: [String: ArxValue] = [:], version: Int = ShownAs.version) -> Bool {
        guard let part = table["together"]?[component]?["parts"]?[part] else { return false }
        return fits(way, part, others, Double(version))
    }
    private static func fits(_ way: ArxValue, _ part: ArxValue, _ others: [String: ArxValue], _ version: Double) -> Bool {
        let takesWords = part["says"].map { self.version($0) <= version } ?? false
        if let other = part["same_as"]?.text.flatMap({ others[$0] }), ["min", "max", "step", "steps", "scale", "unit"].contains(where: { way[$0] != other[$0] }) { return false }
        if way["has_says"] == true { return takesWords }                // It is a place then, whatever its ends are
        guard let ends = part["ends"]?.list else { return way["steps"] == nil || takesWords }       // With a scale it is a place, and the device makes its words of the value and the unit
        let unit = way["unit"] ?? ""
        guard way["steps"] == nil, let min = way["min"], let max = way["max"], ends.contains(.array([min, max])), unit == part["unit"] ?? unit else { return false }
        return part["takes_step"] == true || goes(part["step"]?.number ?? 0, by: way["step"]?.number ?? 1)
    }

    /// Whether these controls are the component: each is a part of it, of the right kind and once, none is missing that has to be there, all are in one section, and each range is one that it can draw. One
    /// alone isn't several.
    private static func isWhole(_ one: ArxValue, _ its: [ArxValue], _ version: Double) -> Bool {
        let said = its.compactMap { $0["part"]?.text }, parts = object(one["parts"])
        guard its.count >= 2, said.count == its.count, Set(said).count == said.count, Set(its.map { $0["group"] ?? .null }).count == 1 else { return false }
        guard zip(said, its).allSatisfy({ name, control in parts[name].map { $0["kind"] == control["kind"] && self.version($0) <= version } ?? false }) else { return false }
        let ways = Dictionary(zip(said, its).compactMap { name, control in control["way"].map { (name, $0) } }) { $1 }
        guard ways.allSatisfy({ name, way in parts[name].map { fits(way, $0, ways, version) } ?? false }) else { return false }
        return parts.allSatisfy { name, part in part["optional"] == true || said.contains(name) }
    }

    /// What a device is told of a page on which several controls are one thing. Of one that it isn't told of it has the controls, as ever.
    ///
    /// - Parameters:
    ///   - page: `together`, each with its `id` and what it asks for as `shown_as`, and the `controls`, each with its `id` and `kind`, and with `together`, `part`, `way`, `group` and `can_change` where it
    ///     has them.
    ///   - device: As for ``gets(control:device:)``.
    /// - Returns: `together` with those that the device draws, and the `controls`. One that nobody can change now is `dim`.
    public static func gets(page: ArxValue, device: ArxValue) -> ArxValue {
        let controls = page["controls"]?.list ?? [], version = device["arxenal"]?.number ?? 0
        var told = controls.map { control -> [String: ArxValue] in
            var one: [String: ArxValue] = ["id": control["id"] ?? .null]
            if control["can_change"] == false { one["dim"] = true }
            return one
        }
        var found: [ArxValue] = []
        for whole in page["together"]?.list ?? [] {
            let asked = object(whole["shown_as"]), name = asked["component"]?.text ?? "", id = whole["id"] ?? .null, its = controls.indices.filter { controls[$0]["together"] == id }
            guard let one = table["together"]?[name], device["components"]?[name] != nil, isWhole(one, its.map { controls[$0] }, version) else { continue }
            found.append(["id": id, "shown_as": .object(["component": .string(name)].merging(known(asked, one["options"], version)) { $1 })])
            for at in its { (told[at]["together"], told[at]["part"]) = (id, controls[at]["part"]) }
        }
        return ["together": .array(found), "controls": .array(told.map { .object($0) })]
    }

    // MARK: A value that has a type

    /// Numbers by how large they are, also those of a time and of a length of time, and dates as they are written. Digits are compared as they are, as nobody says how many there are.
    private static func isInOrder(_ one: String, _ other: String) -> Bool {
        func numbers(_ text: String) -> [String]? {
            let all = text.split(separator: ":", omittingEmptySubsequences: false)
            guard all.allSatisfy({ !$0.isEmpty && $0.utf8.allSatisfy { (48...57).contains($0) } }) else { return nil }
            return all.map { String($0.drop { $0 == "0" }) }
        }
        guard let a = numbers(one), let b = numbers(other) else { return numbers(one) != nil || numbers(other) == nil && one <= other }
        for (a, b) in zip(a, b) where a != b { return (a.utf8.count, a) < (b.utf8.count, b) }
        return a.count <= b.count
    }

    /// Whether it is written as a value of this type, which always is a text. Letters are code points.
    private static func isWritten(_ value: ArxValue?, _ one: ArxValue) -> Bool {
        guard let text = value?.text else { return false }
        guard !text.isEmpty else { return one["empty"] == true }
        guard let form = one["form"]?.text, let pattern = try? Regex(form).matchingSemantics(.unicodeScalar), (try? pattern.wholeMatch(in: text)) != nil else { return false }
        return Double(text.unicodeScalars.count) <= one["most_letters"]?.number ?? .infinity
    }

    /// Whether the component has a way to show it at all: a value, that there is none, which is the empty text, or that nobody knows it, which is null or no value.
    private static func isThere(_ one: ArxValue, _ value: ArxValue?, _ version: Double) -> Bool {
        guard let value, value != .null else { return self.version(one["unknown"]) <= version }
        return value != "" || one["empty"] == true && self.version(one["takes"]?["empty"] ?? one) <= version
    }

    /// A time of a day in seconds. One without seconds is on the minute, only to compare it.
    private static func seconds(_ time: ArxValue?) -> Int? { time?.text.flatMap { TimeOfDay($0) }?.seconds }

    /// Whether a component goes by this word with what the field says of it, on a device of that round.
    private static func goesBy(_ take: ArxValue, _ limit: ArxValue, _ version: Double) -> Bool {
        guard self.version(take) <= version else { return false }
        guard let known = take["type"]?.list else { return true }
        return known.contains(limit) || self.version(take["more"]) <= version && take["more"]?["type"]?.list?.contains(limit) == true
    }

    /// Of bytes there are always as many as the field says, or as its value has: without either nobody knows how many to draw.
    private static func hasAsMany(_ one: ArxValue, _ asked: [String: ArxValue], _ value: String) -> Bool {
        guard one["type"] == "bytes" else { return true }
        let has = Double(value.utf8.count / 2), wanted = asked["bytes"]?.number
        return has > 0 ? wanted ?? has == has : wanted ?? 0 > 0
    }

    /// Whether the component can show what this field has, and lets nobody enter what the field says won't do.
    private static func canBe(_ one: ArxValue, _ field: ArxValue, _ version: Double) -> Bool {
        guard (one["only_if"] == "private") == isPrivate(field) else { return false }          // A private one says only that there is one, and no other component can show that
        var asked = one["edits"] == true ? object(field["limits"]) : [:]           // One that only shows it goes by none
        if field["alpha"] == true { asked["alpha"] = true }
        for (word, limit) in asked { guard let take = one["takes"]?[word], goesBy(take, limit, version) else { return false } }
        let value = field["value"], text = value?.text ?? "", hasOne = value != nil && value != .null && value != "", hasMark = (field["mark"] ?? .null) != .null
        let ends = ["first", "last", "min", "max"].compactMap { asked[$0] }, own: ArxValue = one["ends"].map { ["form": $0] } ?? one
        guard ends.allSatisfy({ isWritten($0, own) }), !hasOne || isWritten(value, one), isThere(one, value, version) || hasMark else { return false }
        if one["begins_with_one"] == true {         // It would show one of its own, or the nearest day that will do
            if value == "", asked["empty"] != true { return false }
            if hasOne, one["type"] == "date" {
                if let first = (asked["first"] ?? one["without_first"])?.text, text < first { return false }
                if let last = (asked["last"] ?? one["without_last"])?.text, last < text { return false }
            }
        }
        guard hasAsMany(one, asked, text) else { return false }
        if field["type"] == "prefix", let length = Int(text), length > (asked["version"] == 6 ? 128 : 32) { return false }
        let texts = (ends + (hasOne ? [value ?? .null] : [])).compactMap(\.text)
        if field["type"] == "duration" {        // It would be shown without its seconds
            let step = whole(asked["step"]?.number ?? 1)
            guard texts.allSatisfy({ LengthForm.seconds(ofValue: $0).map { $0 % max(1, step) == 0 } ?? false }) else { return false }
        }
        if field["type"] == "time", one["edits"] == true {
            // Its seconds would go, or some would come
            if hasOne, let step = asked["step"]?.number, (text.filter { $0 == ":" }.count == 2) != (step < 60) { return false }
            // A night, which isn't a time of one day: nothing would do
            if let first = seconds(asked["first"]), let last = seconds(asked["last"]), last < first { return false }
        }
        return texts.allSatisfy { text in one["least"]?.text.map { isInOrder($0, text) } ?? true && one["most"]?.text.map { isInOrder(text, $0) } ?? true }
    }
    /// A text whose value never comes to the device: only that there is one, and its mark.
    private static func isPrivate(_ field: ArxValue) -> Bool { field["private"] == true }

    /// Whether rows of numbers have all of the value. A time with seconds needs one for them: none opens that would lose them.
    private static func hasRows(_ one: ArxValue, _ field: ArxValue) -> Bool {
        guard let rows = one["rows"]?.text else { return false }
        let hasSeconds = field["type"] == "time" && (field["value"]?.text?.filter { $0 == ":" }.count ?? 0) == 2
        return !hasSeconds || table["together"]?[rows]?["parts"]?["second"] != nil
    }

    /// What a device is told of a field: one value of a type, such as a colour, an address or a date. A value is always a text, in the one form that its type has: ``LengthForm/value(ofSeconds:)`` writes a length
    /// of time.
    ///
    /// - Parameters:
    ///   - field: Its `type` and `value`, which is the empty text for none and left out for one that nobody knows, `says` if the app has words for that, its `limits`, `alpha`, `enabled`, and what was asked for as `shown_as`. A text that
    ///     is `private` has no value, and a `mark` if there is one. An app that says the value all the same is wrong, and nobody is told of it.
    ///   - device: As for ``gets(control:device:)``, and the types that somebody can enter there as a whole as `enters`.
    /// - Returns: `row`, the words in a plain row; `enter`, how somebody changes it there: "whole", in "rows" of numbers, or not at all; `field`, its value and limits for a device that takes or draws them; and
    ///   `shown_as`. Of a type that nobody here knows only the app's words go on, never the value, which could be a secret. Nothing is mended on the way.
    public static func gets(field: ArxValue, device: ArxValue) -> ArxValue {
        let those = object(table["typed"]).filter { $0.value["type"] == field["type"] }, says = field["says"] ?? .null
        guard !those.isEmpty else { return ["row": says, "enter": .null, "field": .null, "shown_as": .null] }
        var field = field
        if isPrivate(field), field["value"] != "", case .object(var all) = field {          // That there is none may be known
            all["value"] = nil
            field = .object(all)
        }
        let version = device["arxenal"]?.number ?? 0, can = field["enabled"] != false, isWhole = can && device["enters"]?.list?.contains(field["type"] ?? .null) == true
        let asked = object(field["shown_as"]), name = asked["component"]?.text ?? ""
        var shown: ArxValue = .null
        // Where somebody can enter it, a component that only shows it is none for it
        if let one = those[name], device["components"]?[name] != nil, self.version(one) <= version, one[isWhole ? "edits" : "shows"] == true, canBe(one, field, version) {
            shown = .object(["component": .string(name)].merging(known(asked, one["options"], version)) { $1 })
        }
        let row = says != .null ? says : field["value"] == "" ? .null : field["value"] ?? .null
        let enter: ArxValue = isWhole ? "whole" : can && !isPrivate(field) && those.values.contains { [field] in hasRows($0, field) } ? "rows" : .null
        return ["row": row, "enter": enter, "field": isWhole || shown != .null ? .object(object(field).filter { ["type", "value", "alpha", "private", "mark", "limits"].contains($0.key) }) : .null, "shown_as": shown]
    }
}
