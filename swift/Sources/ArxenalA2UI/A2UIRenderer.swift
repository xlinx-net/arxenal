import Arxenal
import Foundation

/// Takes the messages of an agent that speaks A2UI 1.0, and keeps its surfaces: what is on each as components of the kit, and the data that they are bound to. It draws nothing: that is
/// ``A2UIStages``. One renderer is for one agent.
///
/// It sends nothing over a network, and waits for nothing. Hand in what comes with ``receive(_:)-(String)``, and send on what `send` is called with.
@MainActor public final class A2UIRenderer {
    let limits: A2UILimits
    let functions: Functions
    let allowsPicture: @MainActor (String) -> Bool
    let openURL: (@MainActor (String) -> Void)?
    private let send: @MainActor (ArxValue, ArxValue?) -> Void
    private let now: @MainActor () -> Date
    var surfaces: [String: Surface] = [:]
    private var order: [String] = []
    private var out: [(ArxValue, ArxValue?)] = []
    private var isSending = false
    private var isTelling = false
    private var changes: [Bool] = []
    private var listeners: [(Bool) -> Void] = []
    private var made = 0
    private var editions = 0
    /// What is being worked out goes by something that a person typed, or by a secret. What is wrong with it then isn't told: an agent that asks cleverly could read by that what is there.
    var isTouched = false
    /// How much may still be done for patterns: for those that go by nothing that is hidden, and for those that go by what a person typed. If they had one
    /// sum, an agent could read by another pattern that ran out how much there was to do for what was typed. A drawing has all of it, what a person does before it has, and so has each question that a field asks.
    var room: Int, typedRoom: Int
    /// What was said to a field that asked, until anything changes: the same question costs nothing.
    var verdicts: [String: (text: String, verdict: Verdict)] = [:]

    /// Makes one.
    ///
    /// - Parameters:
    ///   - allowsPicture: Whether a picture may be loaded from an address. Whoever has that hears of it, and it can have in it what somebody typed. Those in a message itself are always shown.
    ///   - openURL: Opens an address for a person, only one that begins with http:// or https://. Without it none is opened.
    ///   - language: Of numbers and dates that an agent lets write.
    ///   - words: Others for what the renderer says itself to a person, by the ids of `words` in catalogue/a2ui/renderer.json.
    ///   - limits: Lower ones than ``A2UILimits/standard``.
    ///   - now: The clock of the `timestamp` of an action. Nothing else goes by it.
    ///   - send: Called for each message to the agent, in order, after everything is as the message says, and beside it the data that goes along: a `a2uiRendererDataModel`, to be put wherever the
    ///     transport has a place for it. It may call ``receive(_:)-(String)``.
    public init(
        allowsPicture: @escaping @MainActor (String) -> Bool = { _ in false }, openURL: (@MainActor (String) -> Void)? = nil, language: String = "en", words: [String: String] = [:], limits: A2UILimits = .standard,
        now: @escaping @MainActor () -> Date = { Date() }, send: @escaping @MainActor (_ message: ArxValue, _ dataModel: ArxValue?) -> Void
    ) {
        self.limits = limits.lowered
        functions = Functions(language: language, words: Tables.shared.words.merging(words) { $1 }, limits: self.limits)
        (room, typedRoom) = (self.limits.patternsWork, self.limits.patternsWork)
        (self.allowsPicture, self.openURL, self.now, self.send) = (allowsPicture, openURL, now, send)
    }

    /// What this can show, for `a2uiRendererCapabilities` wherever the transport has a place for that. The catalogs stand in the order in which they are preferred.
    public static let capabilities: ArxValue = ["1.0": ["supportedCatalogIds": .array([CatalogName.arxenal, .basic].compactMap { Tables.shared.catalogs[$0.rawValue] }.map { .string($0) })]]

    // MARK: What there is

    /// The ids of the surfaces, in the order in which they were made.
    public var surfaceIDs: [String] { order }

    /// What is on a surface: a page and what is open over it, or nothing yet. Nil if there is none with this id.
    public func entries(of surfaceID: String) -> [A2UIEntry]? { surfaces[surfaceID]?.entries }

    /// Calls this after each change, before anything goes to the agent, and says whether a person caused it.
    func listen(_ listener: @escaping (Bool) -> Void) { listeners.append(listener) }

    // MARK: What the agent says

    /// Takes a message, or several: in a list, or one after the other as lines. What is wrong with one goes to the agent.
    public func receive(_ text: String) { receive(Data(text.utf8)) }

    /// The same as it comes from a transport.
    public func receive(_ data: Data) {
        // The body of a message and its ids are looked at in any case
        var reader = JsonReader(data, deepest: max(3, limits.messageDepth))
        do {
            try reader.messages { message, isTooDeep in receive(message, isTooDeep: isTooDeep) }
        } catch {
            receive(.null)
        }
    }

    /// Takes a message, or a list of them, that was read already. The names in it have no order any more, so what is wrong with it is told by the alphabet. Give the text if you have it.
    public func receive(_ message: ArxValue) {
        for one in message.list ?? [message] {
            let tooMuch = measure(one, deepest: max(3, limits.messageDepth), most: limits.messageValues)
            // What is too much isn't turned into anything. Only whose it is matters
            guard tooMuch == nil else {
                let body = (try? kinds(one).first).flatMap { one[$0] }
                refuse(tooMuch, body?["surfaceId"]?.text ?? "")
                settle(byPerson: false)
                continue
            }
            receive(Json(one), isTooDeep: false)
        }
    }
    private func kinds(_ message: ArxValue) throws -> [String] { if case .object(let all) = message { all.keys.filter { $0 != "version" }.sorted() } else { [] } }

    private func receive(_ message: Json, isTooDeep: Bool = false) {
        take(message, isTooDeep: isTooDeep)
        settle(byPerson: false)
    }

    /// Once all is as it is now: to who draws it, and then to the agent.
    func settle(byPerson: Bool) {
        changes.append(byPerson)
        guard !isTelling else { return }            // Whoever draws it did something by that, such as end a note. They hear of it after this
        isTelling = true
        while !changes.isEmpty {
            let byPerson = changes.removeFirst()
            for listener in listeners { listener(byPerson) }
        }
        isTelling = false
        guard !isSending else { return }            // The app does something while it is told. What comes of that goes after the rest
        isSending = true
        while !out.isEmpty {
            let (message, along) = out.removeFirst()
            send(message, along)
        }
        isSending = false
    }

    // MARK: What the agent hears

    func post(_ kind: String, _ body: ArxValue, along: ArxValue? = nil) { out.append((["version": "1.0", kind: body], along)) }

    func words(_ wrong: Wrong) -> String { filled(Tables.shared.errors[wrong.id] ?? wrong.id, wrong.values) }

    func tell(_ code: String, _ surfaceID: String, _ wrong: Wrong, path: String? = nil) {
        var error: [String: ArxValue] = ["code": .string(code), "surfaceId": .string(surfaceID), "message": .string(words(wrong))]
        if let path { error["path"] = .string(path) }
        post("error", .object(error))
    }
    private func refuse(_ problems: [Problem], _ surfaceID: String) { for one in problems.prefix(limits.errors) { tell(one.code, surfaceID, one.wrong, path: one.path) } }
    private func refuse(_ tooMuch: TooMuch?, _ surfaceID: String) {
        switch tooMuch {
        case .deep: tell("RECURSION_LIMIT_EXCEEDED", surfaceID, Wrong("deep_message", ["n": String(limits.messageDepth)]))
        case .many: tell("LIMIT_EXCEEDED", surfaceID, Wrong("too_large", ["n": String(limits.messageValues)]))
        case nil: break
        }
    }

    // MARK: A message

    private func take(_ message: Json, isTooDeep: Bool) {
        let all = message.fields, kinds = (all?.names ?? []).filter { $0 != "version" }, kind = kinds.first ?? "", body = all?[kind] ?? .null
        let surfaceID = body["surfaceId"]?.text ?? "", tooMuch = isTooDeep ? .deep : measure(message, deepest: limits.messageDepth, most: limits.messageValues)
        guard tooMuch == nil else { return self.refuse(tooMuch, surfaceID) }
        func refuse(_ path: String, _ id: String) { tell("VALIDATION_FAILED", surfaceID, Wrong(id), path: path) }
        guard let all else { return refuse("/", "not_an_object") }
        guard all["version"] == .string("1.0") else { return refuse("/version", "version") }
        guard kinds.count == 1, let properties = Tables.shared.messages[kind] else { return refuse("/", "kind") }
        var checker = Checker()
        let isFine = checker.object(body, "", properties)
        switch kind {
        case "callRendererFunction", "agentFunctionResponse": return answer(kind, body, checker.problems)
        case _ where !isFine: return self.refuse(checker.problems, surfaceID)
        case "createSurface": return create(surfaceID, body)
        case "deleteSurface":
            surfaces[surfaceID] = nil
            order.removeAll { $0 == surfaceID }
            return
        default: break
        }
        guard let surface = surfaces[surfaceID] else { return tell("INTEGRITY_ERROR", surfaceID, Wrong("no_surface", ["name": surfaceID])) }
        if kind == "updateComponents" { take(body["components"]?.list ?? [], on: surface) } else { put(body["value"] ?? .null, at: body["path"]?.text ?? "", on: surface, byPerson: false) }
        make(surface)
    }

    /// No function of the two catalogs can be called by an agent, and none of an agent is called from here.
    private func answer(_ kind: String, _ body: Json, _ problems: [Problem]) {
        guard let id = body["functionCallId"]?.text else { return self.refuse(problems, "") }
        func fault(_ wrong: Wrong) -> ArxValue { ["code": "INVALID_FUNCTION_CALL", "message": .string(words(wrong))] }
        func refuse(_ wrong: Wrong) { post("error", ["code": "INVALID_FUNCTION_CALL", "functionCallId": .string(id), "message": .string(words(wrong))]) }
        guard kind == "callRendererFunction" else { return refuse(Wrong("no_call", ["name": id])) }
        if let first = problems.first { return refuse(first.wrong) }
        guard let name = body["callFunction"]?["@call"]?.text else { return refuse(Wrong("missing", ["name": "@call"])) }
        guard let catalogID = body["callFunction"]?["catalogId"]?.text else { return refuse(Wrong("missing", ["name": "catalogId"])) }
        let catalog = Tables.shared.catalog(catalogID), isThere = name == "@index" || catalog == .basic && Tables.shared.functions[name] != nil
        let why = catalog == nil ? Wrong("no_catalog", ["name": catalogID]) : Wrong(isThere ? "agent_call" : "no_function", ["name": name])
        post("rendererFunctionResponse", ["functionCallId": .string(id), "error": fault(why)])
    }

    private func create(_ id: String, _ body: Json) {
        let catalogID = body["catalogId"]?.text
        guard surfaces[id] == nil else { return tell("INTEGRITY_ERROR", id, Wrong("surface_there", ["name": id])) }
        if let catalogID, Tables.shared.catalog(catalogID) == nil { return tell("CATALOG_NOT_FOUND", id, Wrong("no_catalog", ["name": catalogID]), path: "/catalogId") }
        guard surfaces.count < limits.surfaces else { return tell("LIMIT_EXCEEDED", id, Wrong("too_many_surfaces", ["n": String(limits.surfaces)])) }
        made += 1
        let surface = Surface(id: id, made: made, catalogID: catalogID, sendsData: body["sendDataModel"]?.isTrue == true)
        surfaces[id] = surface
        order.append(id)
        if let data = body["dataModel"] { put(data, at: "", on: surface, byPerson: false) }
        take(body["components"]?.list ?? [], on: surface)
        make(surface)
    }

    // MARK: Its components

    /// Each by itself, in order. One that won't do is as if it hadn't been sent, and the others are taken.
    private func take(_ all: [Json], on surface: Surface) {
        var problems: [Problem] = [], isFull = false
        for (index, raw) in all.enumerated() {
            let path = "/components/\(index)"
            var checker = Checker(catalog: surface.catalogID)
            let said = component(raw, on: surface, path, &checker)
            problems += checker.problems
            guard let said else { continue }
            guard surface.components[said.id] != nil || surface.components.count < limits.components else {
                if !isFull { problems.append(Problem(code: "LIMIT_EXCEEDED", path: path, wrong: Wrong("too_many_components", ["n": String(limits.components)]))) }
                isFull = true
                continue
            }
            surface.components[said.id] = said
            // What the agent says goes before what a person changed and it has no place for, and what was closed opens again
            func isIts(_ key: String) -> Bool { key.utf8.prefix { $0 != UInt8(ascii: "/") }.elementsEqual(said.id.utf8) }
            surface.own = surface.own.filter { !isIts($0.key) }
            surface.closed = surface.closed.filter { !isIts($0) }
        }
        refuse(problems, surface.id)
    }

    /// What every component has beside what its catalog says. Its id was looked at by then.
    private static let every: [Property] = (Tables.shared.pieces["every_component"] ?? []).map { $0.key == "id" ? Property("id", .anything) : $0 }

    private func component(_ raw: Json, on surface: Surface, _ path: String, _ checker: inout Checker) -> Said? {
        guard let all = raw.fields else {
            checker.wrong(path, "object")
            return nil
        }
        let own = all["@catalogId"]
        guard let name = all["component"]?.text, own == nil || own?.text != nil else {
            if all["component"]?.text == nil { checker.wrong(path + "/component", "string") }
            if own != nil, own?.text == nil { checker.wrong(path + "/@catalogId", "string") }
            return nil
        }
        if !isID(all["id"]) { checker.wrong(path + "/id", "id") }
        let catalogID = own?.text ?? surface.catalogID
        guard let catalog = Tables.shared.catalog(catalogID) else {
            checker.add(path + (own == nil ? "/component" : "/@catalogId"), catalogID.map { Wrong("no_catalog", ["name": $0]) } ?? Wrong("no_default_catalog"), code: "CATALOG_NOT_FOUND")
            return nil
        }
        let arx = catalog == .arxenal ? Tables.shared.byName[name] : nil
        guard let properties = arx.flatMap({ Tables.shared.components[$0]?.properties }) ?? (catalog == .basic ? Tables.shared.basic[name] : nil) else {
            checker.add(path + "/component", Wrong("no_component", ["name": name]))
            return nil
        }
        checker.object(raw, path, Self.every + properties)
        guard checker.problems.isEmpty, let id = all["id"]?.text else { return nil }
        editions += 1
        let said = Said(id: id, name: name, catalog: catalog, arx: arx, properties: properties, raw: all, edition: editions)
        for (child, at) in said.children {
            if surface.leads(from: child, to: id) {
                checker.add(path + at, Wrong("circle", ["name": id]))
            } else if surface.components[child]?.arx == "page" {
                checker.add(path + at, Wrong("parent"), code: "UNALLOWED_PARENT")
            }
        }
        if arx == "page", id != "root", surface.components.values.contains(where: { one in one.id != id && one.children.contains { $0.id == id } }) {
            checker.add(path + "/component", Wrong("parent"), code: "UNALLOWED_PARENT")
        }
        return checker.problems.isEmpty ? said : nil
    }

    // MARK: Its data

    /// Puts something into the data, and tells the agent if that can't be.
    func put(_ value: Json, at path: String, in scope: Way = [], on surface: Surface, byPerson: Bool) {
        do { put(value, at: try way(to: path, in: scope), on: surface, byPerson: byPerson) } catch { tell("DATA_ERROR", surface.id, error as? Wrong ?? Wrong("path", ["name": path])) }
    }
    func put(_ value: Json, at way: Way, on surface: Surface, byPerson: Bool) {
        do {
            let after = way.isEmpty ? (value == .null ? .object([:]) : value) : try surface.data.putting(value, at: way[...], highest: limits.index, whole: way)
            switch measure(after, deepest: limits.messageDepth, most: limits.values) {
            case .deep: return tell("LIMIT_EXCEEDED", surface.id, Wrong("deep_message", ["n": String(limits.messageDepth)]))
            case .many: return tell("LIMIT_EXCEEDED", surface.id, Wrong("too_many_values", ["n": String(limits.values)]))
            case nil: break
            }
            surface.data = after
            if byPerson { surface.typed.insert(way) } else { surface.typed = surface.typed.filter { !$0.starts(with: way) } }
        } catch {
            tell("DATA_ERROR", surface.id, error as? Wrong ?? Wrong("path", ["name": path(of: way)]))
        }
    }

    // MARK: What a person does

    /// Does something for a person, and nothing if what they had before them isn't there any more. One that they just closed may still tell what they closed it with.
    func person(_ one: Shown, on surface: Surface, _ doing: () -> Void) {
        guard surfaces[surface.id] === surface, surface.shown[one.key]?.said.edition == one.said.edition else { return }
        startAnew()
        doing()
        make(surface)
        settle(byPerson: true)
    }

    /// What the agent wants to happen then. `told`: what the component says about it.
    func act(_ one: Shown, on surface: Surface, _ action: Json, _ told: Fields = [:]) {
        var context = Context(surface, one)
        context.byPerson = true
        do {
            if let call = action["functionCall"] {
                _ = try find(call, context)
                return
            }
            let event = action["event"]
            var asking = context
            asking.sees = .ifAsked
            var all = told
            for (name, value) in try deep(event?["context"] ?? .object([:]), asking).fields ?? [:] { all[name] = value }
            var sent: [String: ArxValue] = [
                "name": event?["name"]?.value ?? .null, "surfaceId": .string(surface.id), "sourceComponentId": .string(one.said.id), "timestamp": .string(Functions.timestamp(now())), "context": Json.object(all).value
            ]
            if let words = event?["userMessage"] { sent["userMessage"] = .string(text(of: try find(words, context))) }
            if let id = Tables.shared.catalogs[one.said.catalog.rawValue], id != surface.catalogID { sent["catalogId"] = .string(id) }
            post("action", .object(sent), along: along())
        } catch {
            tell("EXECUTION_ERROR", surface.id, Wrong("bound", ["name": one.said.id, "why": (error as? Wrong).map(words) ?? ""]))
        }
    }

    /// The data of all surfaces that were made to send it, without what is secret.
    private func along() -> ArxValue? {
        let all = order.compactMap { surfaces[$0] }.filter(\.sendsData)
        guard !all.isEmpty else { return nil }
        return ["version": "1.0", "surfaces": .object(Dictionary(all.map { ($0.id, ((try? read("/", Context($0, .root))) ?? .object([:])).value) }) { $1 })]
    }
}

// MARK: - A surface

/// A component as the agent said it.
struct Said {
    let id: String
    let name: String
    let catalog: CatalogName
    /// As the catalogue calls it, or nothing for one of A2UI's basic catalog.
    let arx: String?
    let properties: [Property]
    let raw: Fields
    let edition: Int

    /// The components that it is made of, and where it says so.
    var children: [(id: String, path: String)] { Self.children(raw, properties) }
    private static func children(_ raw: Fields, _ properties: [Property]) -> [(id: String, path: String)] {
        properties.flatMap { property -> [(id: String, path: String)] in
            let value = raw[property.key], path = "/" + property.key
            switch property.kind {
            case .child: return value?.text.map { [($0, path)] } ?? []
            case .children: return value?["componentId"]?.text.map { [($0, path + "/componentId")] } ?? (value?.names ?? []).enumerated().map { ($1, "\(path)/\($0)") }
            case .plainRecords: return (value?.list ?? []).enumerated().flatMap { index, one in children(one.fields ?? [:], property.fields).map { ($0.id, "\(path)/\(index)\($0.path)") } }
            default: return []
            }
        }
    }
}

/// Where in the data a component is, if it is made from a list.
struct Place {
    var scope: Way = []
    var ending = ""
    var index: Int?
    static let root = Place()
    /// What a component is called in this place.
    func id(_ id: String) -> String { ending.isEmpty ? id : "\(id)-\(ending)" }
}

/// One that is shown now.
struct Shown {
    let key: String
    let place: Place
    let said: Said
}

@MainActor final class Surface {
    /// The things of a list and their numbers.
    struct Numbered {
        var things: [Json] = []
        var numbers: [Int] = []
        /// The highest that was ever given.
        var last = 0
    }
    struct Fault: Hashable {
        let code: String
        let id: String
        let values: [String: String]
        /// What it is about.
        var name: String { values["name"] ?? "" }
    }

    let id: String
    /// Another one for each that was made, also with the same id.
    let made: Int
    let catalogID: String?
    let sendsData: Bool
    var data = Json.object([:])
    var components: [String: Said] = [:]
    /// What a person changed and nothing in the data has a place for: by the key of the component, and then by the option.
    var own: [String: [String: Json]] = [:]
    var closed: Set<String> = []
    /// Where in the data something secret is.
    var secrets: Set<Way> = []
    /// Where in the data a person put something, and the agent nothing since.
    var typed: Set<Way> = []
    /// The numbers of what is made from lists, by the lists.
    var lists: [String: Numbered] = [:]
    /// The highest number of a list that was forgotten. None of them is given again.
    var last = 0
    /// What the agent was told is wrong, and still is.
    var told: Set<Fault> = []
    var shown: [String: Shown] = [:]
    var entries: [A2UIEntry] = []

    init(id: String, made: Int, catalogID: String?, sendsData: Bool) { (self.id, self.made, self.catalogID, self.sendsData) = (id, made, catalogID, sendsData) }

    /// Whether one is in another, by way of those that are there.
    func leads(from: String, to id: String) -> Bool {
        var open = [from], seen: Set<String> = []
        while let one = open.popLast() {
            if one == id { return true }
            if seen.insert(one).inserted { open += components[one]?.children.map(\.id) ?? [] }
        }
        return false
    }
}
