import Arxenal
import ArxenalMath
import Foundation

/// What is wrong with a message, and where.
struct Problem {
    let code: String
    let path: String
    let wrong: Wrong
}

/// Words for what something has to be.
func what(_ id: String, _ values: [String: String] = [:]) -> String { filled(Tables.shared.what[id] ?? id, values) }

/// An id is an identifier, as the specification has it.
func isID(_ value: Json?) -> Bool {
    guard let all = value?.text?.unicodeScalars, let first = all.first else { return false }
    return (first.properties.isXIDStart || first == "_") && all.dropFirst().allSatisfy(\.properties.isXIDContinue)
}
func isColor(_ text: String) -> Bool {
    let all = Array(text.utf8)
    return (all.count == 7 || all.count == 9) && all[0] == UInt8(ascii: "#") && all.dropFirst().allSatisfy { (0x30...0x39).contains($0) || (0x61...0x66).contains($0 | 0x20) }
}
func isIcon(_ name: Json?) -> Bool { name?.text.flatMap { ArxIcon(named: $0) } != nil }
/// Points of a scale, before anybody knows the range that they are for.
func isPoints(_ value: Json?) -> Bool {
    guard let all = value?.list else { return false }
    let points = all.compactMap { one in one["at"]?.number.flatMap { at in one["value"]?.number.map { ScalePoint(at: at, value: $0) } } }
    return points.count == all.count && RangeScale.points(points).fits(min: points.first?.value ?? 0, max: points.last?.value ?? 0)
}
func isScale(_ value: Json?) -> Bool { value == .string("even") || value == .string("log") || isPoints(value) }

/// Whether what an agent sends is what A2UI's schemas and the two catalogs say, before anything is done with it.
struct Checker {
    private(set) var problems: [Problem] = []
    /// The catalog of the surface, for calls that don't say theirs.
    var catalog: String?

    init(catalog: String? = nil) { self.catalog = catalog }

    mutating func add(_ path: String, _ wrong: Wrong, code: String = "VALIDATION_FAILED") { problems.append(Problem(code: code, path: path.isEmpty ? "/" : path, wrong: wrong)) }
    mutating func wrong(_ path: String, _ id: String, _ values: [String: String] = [:]) { add(path, Wrong("wrong", ["what": what(id, values)])) }

    private static func step(_ name: String) -> String { path(of: [name]) }

    /// One of the pieces that several messages have.
    @discardableResult private mutating func piece(_ value: Json?, _ path: String, _ name: String) -> Bool { object(value, path, Tables.shared.pieces[name] ?? []) }

    /// An object that has only what is named, and all that has to be there. True if all is well.
    @discardableResult mutating func object(_ value: Json?, _ path: String, _ properties: [Property]) -> Bool {
        guard let all = value?.fields else {
            wrong(path, "object")
            return false
        }
        let before = problems.count
        for (name, one) in all {
            if let property = properties.first(where: { $0.key == name }) {
                self.value(one, property, path + Self.step(name))
            } else if name.utf8.first == UInt8(ascii: "@") {
                add(path + Self.step(name), Wrong("reserved", ["name": name]), code: "INVALID_RESERVED_KEY")
            } else {
                add(path + Self.step(name), Wrong("unknown_property", ["name": name]))
            }
        }
        for property in properties where property.required && !all.has(property.key) { add(path + Self.step(property.key), Wrong("missing", ["name": property.key])) }
        return problems.count == before
    }

    /// A path or a call. False if it is neither.
    private mutating func dynamic(_ value: Json, _ path: String, calls: Bool = true) -> Bool {
        guard let all = value.fields else { return false }
        if all.has("@path") {
            piece(value, path, "path")
            return true
        }
        guard calls, all.has("@call") else { return false }
        call(value, path)
        return true
    }

    mutating func call(_ value: Json, _ path: String) {
        guard let name = value["@call"]?.text else { return wrong(path + "/@call", "string") }
        guard name != "@index" else {
            piece(value, path, "index")
            return
        }
        let own = value["catalogId"], id = own.map(text(of:)) ?? catalog
        guard own == nil || own?.text != nil else { return wrong(path + "/catalogId", "string") }
        guard let catalog = Tables.shared.catalog(id) else {
            return add(path + (own == nil ? "/@call" : "/catalogId"), id.map { Wrong("no_catalog", ["name": $0]) } ?? Wrong("no_default_catalog"), code: "CATALOG_NOT_FOUND")
        }
        guard catalog == .basic, let args = Tables.shared.functions[name] else { return add(path + "/@call", Wrong("no_function", ["name": name])) }
        object(value, path, (Tables.shared.pieces["call"] ?? []).map { one in
            var one = one
            if one.kind == .args { one.fields = args }          // What this function takes
            return one
        })
    }

    private mutating func list(_ value: Json, _ path: String, least: Int = 0, _ each: (inout Checker, Json, String) -> Void) {
        guard let all = value.list, all.count >= least else { return wrong(path, least > 0 ? "list_from" : "list", ["n": String(least)]) }
        for (index, one) in all.enumerated() { each(&self, one, "\(path)/\(index)") }
    }

    mutating func value(_ value: Json, _ property: Property, _ path: String) {
        func isTexts(_ value: Json) -> Bool { value.list?.allSatisfy { $0.text != nil } == true }
        func isWhole(_ value: Json) -> Bool { value.number.map { $0 == $0.rounded() } == true }
        switch property.kind {
        case .string, .picture: if value.text == nil, !dynamic(value, path) { wrong(path, "string") }
        case .color: if let text = value.text { if !isColor(text) { wrong(path, "color") } } else if !dynamic(value, path) { wrong(path, "color") }
        case .number, .whole: if value.number == nil, !(property.canBeNone && value.text == ""), !dynamic(value, path) { wrong(path, "number") }
        case .bool:
            if case .bool = value { return }
            if !dynamic(value, path) { wrong(path, "bool") }
        case .strings: if !isTexts(value), !dynamic(value, path) { wrong(path, "strings") }
        case .bools: list(value, path, least: property.least ?? 0) { $0.value($1, Property("", .bool), $2) }
        case .numbers: if !dynamic(value, path, calls: false) { list(value, path) { if $1.number == nil, !($1 == .null && property.holes) { $0.wrong($2, "number") } } }
        case .wholes: if !dynamic(value, path, calls: false) { list(value, path) { if !isWhole($1) { $0.wrong($2, "whole") } } }
        case .rows: if !dynamic(value, path, calls: false) { list(value, path) { if !isTexts($1) { $0.wrong($2, "strings") } } }
        case .records: if !dynamic(value, path, calls: false) { list(value, path) { $0.object($1, $2, property.fields) } }
        case .plainRecords: list(value, path, least: property.least ?? 0) { $0.object($1, $2, property.fields) }
        case .options: object(value, path, Tables.shared.components[property.of]?.properties ?? [])
        case .args: object(value, path, property.fields)
        case .enum: if value.text.map(property.values.contains) != true { wrong(path, "one_of", ["all": property.values.joined(separator: ", ")]) }
        case .enums: list(value, path) { $0.value($1, Property("", .enum, values: property.values), $2) }
        case .width: if !(isWhole(value) && value.number ?? 0 >= 1), value != .string("natural"), value != .string("fill") { wrong(path, "width") }
        case .icon: if !isIcon(value), !dynamic(value, path, calls: false) { wrong(path, "icon") }
        case .basicIcon:
            if value.fields?.has("svgPath") == true {
                piece(value, path, "svg")
            } else if value.text.map({ Tables.shared.icons[$0] != nil || Tables.shared.otherIcons.contains($0) }) != true, !dynamic(value, path, calls: false) {
                wrong(path, "icon")
            }
        case .scale: if !isScale(value), !dynamic(value, path, calls: false) { wrong(path, "scale") }
        case .component, .child: if !isID(value) { wrong(path, "id") }
        case .children:
            if value.fields != nil {
                piece(value, path, "children_from_a_list")
            } else if value.list?.allSatisfy(isID) != true {
                wrong(path, "children")
            }
        case .action: action(value, path)
        case .checks: list(value, path) { $0.piece($1, $2, "check") }
        case .condition: if !dynamic(value, path) { wrong(path, "condition") }
        case .any: if value.fields != nil, !dynamic(value, path) { plain(value, path) }
        case .values:
            guard let all = value.fields else { return wrong(path, "object") }
            for (name, one) in all { deep(one, path + Self.step(name)) }        // Paths and calls also further in
        case .plainString: if value.text == nil { wrong(path, "string") }
        case .plainBool: if case .bool = value {} else { wrong(path, "bool") }
        case .plainNumber: if value.number == nil { wrong(path, "number") }
        case .plainInt: if !isWhole(value) || value.number ?? 0 < property.least.map(Double.init) ?? -.infinity { wrong(path, property.least == nil ? "whole" : "whole_from", ["n": String(property.least ?? 0)]) }
        case .object: if value.fields == nil { wrong(path, "object") }
        case .metadata, .accessibility, .indexArgs: piece(value, path, property.kind.rawValue)
        case .components: list(value, path, least: 1) { _, _, _ in }           // Each is looked at by itself, as the others are taken without it
        case .anything: break
        }
    }

    /// Names with one @ are reserved, and @@ stands for one.
    private mutating func plain(_ value: Json, _ path: String) {
        for (name, _) in value.fields ?? [:] {
            let start = Array(name.unicodeScalars.prefix(2))
            if start.first == "@", start.count < 2 || start[1] != "@" { add(path + Self.step(name), Wrong("reserved", ["name": name]), code: "INVALID_RESERVED_KEY") }
        }
    }

    private mutating func deep(_ value: Json, _ path: String) {
        if let all = value.list {
            for (index, one) in all.enumerated() { deep(one, "\(path)/\(index)") }
        } else if let all = value.fields, !dynamic(value, path) {
            plain(value, path)
            for (name, one) in all { deep(one, path + Self.step(name)) }
        }
    }

    private mutating func action(_ value: Json, _ path: String) {
        guard let all = value.fields, all.count == 1, let (name, one) = all.first(where: { _ in true }), name == "event" || name == "functionCall" else { return wrong(path, "action") }
        if name == "event" {
            piece(one, path + "/event", "event")
        } else if one.fields == nil {
            wrong(path + "/functionCall", "object")
        } else {
            call(one, path + "/functionCall")
        }
    }
}
