import Arxenal
import Foundation

/// What may be seen of what is secret: nothing, only if just that is asked for, or all.
enum Sees { case nothing, ifAsked, all }

/// Where something is worked out.
struct Context {
    let surface: Surface
    let place: Place
    var catalog: CatalogName?
    var sees: Sees
    var byPerson = false
    /// For a text that isn't in the data yet.
    var instead: (way: Way, value: Json)?

    /// A call that doesn't say its catalog is from that of the surface, and never from that of the component which it is in.
    @MainActor init(_ surface: Surface, _ place: Place, sees: Sees = .nothing) {
        (self.surface, self.place, self.sees) = (surface, place, sees)
        catalog = Tables.shared.catalog(surface.catalogID)
    }
    @MainActor init(_ surface: Surface, _ one: Shown, sees: Sees = .nothing) { self.init(surface, one.place, sees: sees) }
}

// What a value, a path or a call comes to
extension A2UIRenderer {
    func read(_ path: String, _ context: Context) throws -> Json? {
        let way = try way(to: path, in: context.place.scope), surface = context.surface
        if !isTouched { isTouched = surface.typed.union(surface.secrets).contains { $0.starts(with: way) || way.starts(with: $0) } }
        if let instead = context.instead, instead.way == way { return instead.value }
        let found = surface.data.at(way)
        guard context.sees != .all, var seen = found else { return found }
        for secret in surface.secrets {
            if way.starts(with: secret) { return context.sees == .ifAsked && way == secret ? found : nil }
            let rest = secret.dropFirst(way.count)
            if secret.starts(with: way), seen.at(rest) != nil { seen = try seen.putting(.null, at: rest, highest: limits.index, whole: secret) }
        }
        return seen
    }

    func find(_ raw: Json, _ context: Context, depth: Int = 0) throws -> Json? {
        if let path = raw["@path"]?.text { return try read(path, context) }
        guard let name = raw["@call"]?.text else { return raw }
        var inside = context
        if let id = raw["catalogId"]?.text, let catalog = Tables.shared.catalog(id) { inside.catalog = catalog }
        let args = Dictionary((raw["args"]?.fields).map { $0.map { ($0.name, $0.value) } } ?? []) { $1 }
        return try work(name, args, inside, depth) { try self.find($0, $1, depth: depth + 1) }
    }

    private func work<Argument>(_ name: String, _ args: [String: Argument], _ context: Context, _ depth: Int, _ find: (Argument, Context) throws -> Json?) throws -> Json? {
        guard depth <= limits.depth else { throw Wrong("deep_message", ["n": String(limits.depth)]) }
        // A secret that is asked for is that value itself, and nothing that is made of it
        var inside = context
        if context.sees != .all { inside.sees = .nothing }
        if name == "@index" {
            guard let index = context.place.index else { throw Wrong("index") }
            return .number(Double(index) + (try args["offset"].flatMap { number(of: try find($0, inside)) } ?? 0))
        }
        guard context.catalog == .basic, let takes = Tables.shared.functions[name] else { throw Wrong("no_function", ["name": name]) }
        for one in takes where one.required && args[one.key] == nil { throw Wrong("missing", ["name": "\(name).\(one.key)"]) }
        if name == "formatString", let value = args["value"] { return .string(try fill(value, inside, depth, find)) }
        var given: [String: Json] = [:]
        for (key, arg) in args.sorted(by: { $0.key < $1.key }) {
            if key == "values", let all = (arg as? Json)?.list {
                given[key] = .array(try all.map { try self.find($0, inside, depth: depth + 1) ?? .null })
            } else {
                given[key] = try find(arg, inside)
            }
        }
        guard name == "openUrl" else { return try isTouched ? functions.work(name, given, room: &typedRoom) : functions.work(name, given, room: &room) }
        guard context.byPerson else { throw Wrong("by_a_person", ["name": name]) }
        let address = text(of: given["url"])
        guard let openURL, Tables.shared.links?.isFound(in: String(address.prefix(8)).lowercased()) == true else { throw Wrong("url") }
        openURL(address)
        return .null
    }

    /// Only what the agent wrote in the component is read as a template. What comes out of the data is words, whoever wrote those.
    private func fill<Argument>(_ value: Argument, _ context: Context, _ depth: Int, _ find: (Argument, Context) throws -> Json?) throws -> String {
        var template: String?
        if case .string(let text) = value as? Json { template = text } else if case .value(.string(let text)) = value as? Expression { template = text }
        guard let template else { return text(of: try find(value, context)) }
        return try Expression.read(template, deepest: limits.depth).map { text(of: try express($0, context, depth + 1)) }.joined()
    }

    private func express(_ one: Expression, _ context: Context, _ depth: Int) throws -> Json? {
        switch one {
        case .value(let value): value
        case .path(let path): try read(path, context)
        case .call(let name, let args): try work(name, args, context, depth) { try self.express($0, $1, depth + 1) }
        }
    }

    /// For what an event tells: also what is further in. Names that begin with @@ have one of them.
    func deep(_ raw: Json, _ context: Context) throws -> Json {
        switch raw {
        case .array(let all): return .array(try all.map { try deep($0, context) })
        case .object(let all):
            if raw["@path"]?.text != nil || raw["@call"]?.text != nil { return try find(raw, context) ?? .null }
            var made = Fields()
            for (name, one) in all { made[name.utf8.starts(with: "@@".utf8) ? String(name.unicodeScalars.dropFirst()) : name] = try deep(one, context) }
            return .object(made)
        default: return raw
        }
    }
}
