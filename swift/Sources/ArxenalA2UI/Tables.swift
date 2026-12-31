import Foundation

/// What the contract says as data: catalogue/a2ui/renderer.json, and what each component takes. Scripts/generate.py puts both into Resources/a2ui.json.
struct Property: Sendable {
    enum Kind: String {
        // What the kit's components take, and A2UI's basic catalog
        case string, number, whole, bool, strings, numbers, wholes, rows, records, options, `enum`, enums, width, icon, color, picture, scale, component, action, checks
        case child, children, bools, any
        case plainString = "plain_string", plainNumber = "plain_number", plainInt = "plain_int", plainBool = "plain_bool", plainRecords = "plain_records", basicIcon = "basic_icon"
        // Of messages
        case args, condition, values, object, metadata, accessibility, indexArgs = "index_args", components, anything
    }

    var key: String
    var kind: Kind
    /// What the kit calls it. Nothing for what isn't an option of a component.
    var option: String?
    var required = false
    /// Null in it is that nobody knows it.
    var nullable = false
    /// A number that can also be the empty text, which is none.
    var canBeNone = false
    /// Null among the numbers is a hole.
    var holes = false
    var values: [String] = []
    var fields: [Property] = []
    var least: Int?
    /// The component whose options these are.
    var of = ""
    /// What a callback tells, by the names of the catalogue.
    var args: [String] = []

    init(_ key: String, _ kind: Kind, required: Bool = false, values: [String] = [], fields: [Property] = []) {
        (self.key, self.kind, self.required, self.values, self.fields) = (key, kind, required, values, fields)
    }

    fileprivate init(_ data: Json) {
        self.init(data["key"]?.text ?? "", Kind(rawValue: data["type"]?.text ?? "") ?? .anything, required: data["required"]?.isTrue == true, values: data["values"]?.names ?? [],
                  fields: (data["fields"]?.list ?? []).map(Property.init))
        option = data["option"]?.text
        nullable = data["nullable"]?.isTrue == true
        canBeNone = data["can_be_none"]?.isTrue == true
        holes = data["holes"]?.isTrue == true
        least = data["least"]?.number.map { Int($0) }
        of = data["of"]?.text ?? ""
        args = data["args"]?.names ?? []
    }
}

/// What of a component a callback changes.
struct Write: Sendable {
    let on: String
    /// An option, or a field with `into`, and the argument that it is now.
    let puts: [(name: String, arg: String)]
    let into: String
    let place: [(field: String, arg: String)]
    let adds: Fields?
    /// The records that the component has where the list says none. A change to one of them keeps all of them.
    let without: [Fields]
    let fieldNamedBy: String
    let optionNamedBy: String
    let value: String
    let inOrOut: (option: String, id: String, isIn: String)?
    let orders: (option: String, ids: String)?
    let onlyIfSaid: Bool

    fileprivate init(_ data: Json) {
        func pairs(_ name: String) -> [(String, String)] { (data[name]?.fields).map { $0.map { ($0.name, $0.value.text ?? "") } } ?? [] }
        on = data["on"]?.text ?? ""
        (puts, place) = (pairs("puts"), pairs("where"))
        into = data["into"]?.text ?? ""
        adds = data["adds"]?.fields
        without = (data["without"]?.list ?? []).compactMap(\.fields)
        fieldNamedBy = data["field_named_by"]?.text ?? ""
        optionNamedBy = data["option_named_by"]?.text ?? ""
        value = data["value"]?.text ?? ""
        inOrOut = data["in_or_out"].map { ($0["option"]?.text ?? "", $0["id"]?.text ?? "", $0["in"]?.text ?? "") }
        orders = data["orders"].map { ($0["option"]?.text ?? "", $0["ids"]?.text ?? "") }
        onlyIfSaid = data["only_if_said"]?.isTrue == true
    }

    /// The options that it changes. For one that is named by an argument nobody knows before.
    var options: [String] { (into.isEmpty ? puts.map(\.name) : [into]) + [inOrOut?.option, orders?.option].compactMap(\.self) }
}

enum CatalogName: String, Sendable { case arxenal, basic }

/// How much there can be at most: `limits` in catalogue/a2ui/renderer.json. An app can say lower ones.
public struct A2UILimits: Hashable, Sendable {
    /// Surfaces of one renderer.
    public var surfaces: Int
    /// Components that a surface keeps, also those that aren't shown.
    public var components: Int
    /// Components that a surface shows, with those made from lists.
    public var drawn: Int
    /// How deep components are in each other, and calls.
    public var depth: Int
    /// Things in a list of texts or records.
    public var items: Int
    /// Letters of a text.
    public var text: Int
    /// Values in the data of a surface.
    public var values: Int
    /// How deep a message is.
    public var messageDepth: Int
    /// Values in a message.
    public var messageValues: Int
    /// The highest place in a list of the data.
    public var index: Int
    /// Faults that are told for one message, and as many for what can't be shown.
    public var errors: Int
    /// Letters of a pattern.
    public var pattern: Int
    /// Letters of a text that a pattern is looked for in.
    public var matched: Int
    /// Steps of a pattern once its counts are written out.
    public var patternSteps: Int
    /// How much is done to look for one pattern in one text.
    public var patternWork: Int
    /// How much is done for all patterns of one drawing of a surface. What a person does before that has as much, and so has each question that a field asks, and what goes by something that a person typed.
    public var patternsWork: Int

    /// Those of the contract, the highest that there are.
    public static let standard = Tables.shared.limits

    fileprivate init(_ data: Json?) {
        func limit(_ name: String) -> Int { data?[name]?.number.map { Int($0) } ?? 0 }
        (surfaces, components, drawn, depth, items) = (limit("surfaces"), limit("components"), limit("drawn"), limit("depth"), limit("items"))
        (text, values, messageDepth, messageValues) = (limit("text"), limit("values"), limit("message_depth"), limit("message_values"))
        (index, errors, pattern, matched) = (limit("index"), limit("errors"), limit("pattern"), limit("matched"))
        (patternSteps, patternWork, patternsWork) = (limit("pattern_steps"), limit("pattern_work"), limit("patterns_work"))
    }

    /// No higher than those of the contract, and none below 0.
    var lowered: A2UILimits {
        var one = self
        let most = Self.standard
        for limit in [\Self.surfaces, \.components, \.drawn, \.depth, \.items, \.text, \.values, \.messageDepth, \.messageValues, \.index, \.errors, \.pattern, \.matched, \.patternSteps, \.patternWork, \.patternsWork] {
            one[keyPath: limit] = max(0, min(one[keyPath: limit], most[keyPath: limit]))
        }
        return one
    }
}

/// All of it, read once.
struct Tables: Sendable {
    struct OfComponent: Sendable {
        let name: String
        let properties: [Property]
        let isOver: Bool
        let hasID: Bool
    }

    static let shared: Tables = {
        guard let url = Bundle.module.url(forResource: "a2ui", withExtension: "json"), let data = try? Data(contentsOf: url), let all = try? JsonReader.read(data) else {
            preconditionFailure("a2ui.json")            // It is a part of this package
        }
        return Tables(all)
    }()

    let catalogs: [String: String]
    let limits: A2UILimits
    let fillsTheScreen: Set<String>
    let secret: [String: String]
    let keepsToItself: [String: (args: [String], onlyWhile: String?)]
    let nobodyDid: [String: [String]]
    let closes: [String: String]
    let pictures: Pattern?
    let links: Pattern?
    let email: Pattern?
    let words: [String: String]
    let errors: [String: String]
    let what: [String: String]
    let writes: [String: [Write]]
    let icons: [String: String]
    /// Icons that A2UI's basic catalog names and the kit has none for.
    let otherIcons: Set<String>
    /// The body of each message.
    let messages: [String: [Property]]
    /// What is in more than one of them.
    let pieces: [String: [Property]]
    let basic: [String: [Property]]
    let functions: [String: [Property]]
    let components: [String: OfComponent]
    /// The kit's names by those of A2UI: `IconButton`.
    let byName: [String: String]

    private init(_ all: Json) {
        func table<T>(_ name: String, _ make: (Json) -> T) -> [String: T] { Dictionary((all[name]?.fields).map { $0.map { ($0.name, make($0.value)) } } ?? []) { $1 } }
        func texts(_ name: String) -> [String: String] { table(name) { $0.text ?? "" } }
        func properties(_ data: Json) -> [Property] { (data.list ?? []).map(Property.init) }
        catalogs = texts("catalogs")
        limits = A2UILimits(all["limits"])
        fillsTheScreen = Set(all["fills_the_screen"]?.names ?? [])
        secret = texts("secret")
        keepsToItself = table("keeps_to_itself") { ($0["args"]?.names ?? [], $0["while"]?.text) }
        nobodyDid = table("nobody_did", \.names)
        closes = texts("closes")
        (pictures, links, email) = (all["pictures"]?.text.flatMap { try? Pattern($0) }, all["links"]?.text.flatMap { try? Pattern($0) }, all["email"]?.text.flatMap { try? Pattern($0) })
        (words, errors, what) = (texts("words"), texts("errors"), texts("what"))
        writes = table("writes") { ($0.list ?? []).map(Write.init) }
        icons = texts("icons")
        otherIcons = Set(all["icons_without_a_picture"]?.names ?? [])
        (messages, pieces) = (table("messages", properties), table("pieces", properties))
        basic = table("basic", properties)
        functions = table("functions", properties)
        let made = Dictionary((all["components"]?.fields).map { $0.map { name, one in
            (name, OfComponent(name: name, properties: properties(one["properties"] ?? .null), isOver: one["over"]?.isTrue == true, hasID: one["has_id"]?.isTrue == true))
        } } ?? []) { $1 }
        components = made
        byName = Dictionary(made.keys.map { ($0.split(separator: "_").map { $0.prefix(1).uppercased() + $0.dropFirst() }.joined(), $0) }) { $1 }
    }

    func catalog(_ id: String?) -> CatalogName? { id.flatMap { id in catalogs.first { $0.value == id } }.flatMap { CatalogName(rawValue: $0.key) } }
}

extension Json {
    /// The texts in a list.
    var names: [String] { (list ?? []).compactMap(\.text) }
}

/// `value_format` is `valueFormat`.
func camel(_ name: String) -> String {
    let parts = name.split(separator: "_")
    return (parts.first.map(String.init) ?? "") + parts.dropFirst().map { $0.prefix(1).uppercased() + $0.dropFirst() }.joined()
}

/// `{name}` is where something goes in. What goes in isn't looked at again.
func filled(_ words: String, _ values: [String: String]) -> String {
    var out = "", rest = words[...]
    while let open = rest.firstIndex(of: "{") {
        out += rest[..<open]
        guard let close = rest[open...].firstIndex(of: "}"), let value = values[String(rest[rest.index(after: open)..<close])] else {
            out += "{"
            rest = rest[rest.index(after: open)...]
            continue
        }
        out += value
        rest = rest[rest.index(after: close)...]
    }
    return out + rest
}
