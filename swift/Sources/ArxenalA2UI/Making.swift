import Arxenal
import Foundation

/// While a surface is put together.
@MainActor final class Making {
    let surface: Surface
    var shown: [String: Shown] = [:]
    var lists: [String: Surface.Numbered] = [:]
    var over: [A2UIEntry] = []
    /// In the order in which they were found.
    private(set) var faults: [Surface.Fault] = []
    private(set) var told: Set<Surface.Fault> = []
    /// The names of what goes by something that a person typed.
    var typed: Set<String> = []
    /// Whether a component is there at all goes by what a person typed, so nothing is told of it, nor of what is in it.
    var isHushed = false

    init(_ surface: Surface) { self.surface = surface }
    func tell(_ fault: Surface.Fault) { if told.insert(fault).inserted { faults.append(fault) } }
    /// As if those after the first `count` hadn't been told.
    func hush(after count: Int) {
        isHushed = true
        for fault in faults[count...] {
            told.remove(fault)
            typed.insert(fault.name)
        }
        faults.removeSubrange(count...)
    }
}

/// A value of an option, with the callbacks that are in it: by where they are, and "" for the value itself.
struct Made {
    var json: Json
    var calls: [String: Callback] = [:]
    /// Of records: where each was in what the agent said, as those that are none are left out.
    var places: [Int] = []

    init(_ json: Json) { self.json = json }

    mutating func take(_ calls: [String: Callback], at name: String) { for (path, call) in calls { self.calls[path.isEmpty ? name : "\(name)/\(path)"] = call } }
}

extension Json {
    var isBinding: Bool { self["@path"]?.text != nil }
    var isCall: Bool { self["@call"]?.text != nil }
}

/// As an event tells it: names as A2UI has them.
func toAgent(_ value: Json) -> Json {
    switch value {
    case .array(let all): return .array(all.map(toAgent))
    case .object(let all):
        var made = Fields()
        for (name, one) in all { made[camel(name)] = toAgent(one) }
        return .object(made)
    default: return value
    }
}

// What is shown: all of it is worked out anew each time from the components and the data
extension A2UIRenderer {
    func make(_ surface: Surface) {
        var making = Making(surface), root: [A2UIEntry] = [], secrets: Set<Way>?
        // A place that becomes secret only now may be shown by what comes before that field. Then all is made once more
        while secrets != surface.secrets {
            secrets = surface.secrets
            startAnew()                         // What was made before that doesn't count
            making = Making(surface)
            root = build("root", .root, 1, making)
        }
        var all = root
        if let first = root.first, !(root.count == 1 && Tables.shared.fillsTheScreen.contains(first.component)) {
            var page = A2UIEntry("page", key: "page", edition: 0)
            // Several below each other that are the only things on a page need no column of their own
            page.children = root.count == 1 && first.component == "in_a_column" ? first.children ?? [] : root
            all = [page]
        }
        surface.entries = pointed(all + making.over, making)
        surface.shown = making.shown
        if surface.lists.count > limits.drawn {             // An agent that makes ever new lists in lists
            surface.last = surface.lists.values.reduce(surface.last) { max($0, $1.last) }
            surface.lists = [:]
        }
        surface.lists.merge(making.lists) { $1 }                                // One that isn't shown just now keeps its numbers
        // What was made from a list and is gone is another one if it comes again
        surface.own = surface.own.filter { making.shown[$0.key] != nil || !$0.key.utf8.contains(UInt8(ascii: "/")) }
        // Each once, for as long as it is so
        for fault in making.faults.filter({ !surface.told.contains($0) }).prefix(limits.errors) { tell(fault.code, surface.id, Wrong(fault.id, fault.values)) }
        // Whether that is right by now goes by what a person typed. To be told again after it would say so
        surface.told = making.told.union(surface.told.filter { making.typed.contains($0.name) })
    }

    /// Another message, or another thing that a person does.
    func startAnew() {
        (room, typedRoom) = (limits.patternsWork, limits.patternsWork)
        verdicts = [:]
    }

    /// Notes what goes by something that a person typed, whether it is right or wrong.
    private func wentBy(_ making: Making, _ name: String) { if isTouched || making.isHushed { making.typed.insert(name) } }

    private func tell(_ making: Making, _ code: String, _ id: String, _ values: [String: String]) {
        let fault = Surface.Fault(code: code, id: id, values: values)
        wentBy(making, fault.name)
        if !isTouched, !making.isHushed { making.tell(fault) }
    }
    private func tellWrong(_ making: Making, _ name: String, _ kind: String, _ values: [String: String] = [:]) {
        tell(making, "EXPRESSION_ERROR", "bound_wrong", ["name": name, "what": what(kind, values)])
    }
    /// Does it, or tells the agent why not and gives nothing.
    private func attempt<T>(_ making: Making, _ name: String, _ doing: () throws -> T?) -> T? {
        do { return try doing() } catch {
            tell(making, "EXPRESSION_ERROR", "bound", ["name": name, "why": (error as? Wrong).map(words) ?? ""])
            return nil
        }
    }

    func build(_ id: String, _ place: Place, _ depth: Int, _ making: Making) -> [A2UIEntry] {
        isTouched = false
        guard let said = making.surface.components[id] else { return [] }       // It may still come
        guard depth <= limits.depth else {
            tell(making, "RECURSION_LIMIT_EXCEEDED", "too_deep", ["name": id, "n": String(limits.depth)])
            return []
        }
        let key = place.ending.isEmpty ? id : "\(id)/\(place.ending)"
        guard making.shown[key] == nil else {
            tell(making, "INTEGRITY_ERROR", "twice", ["name": id])
            return []
        }
        guard making.shown.count < limits.drawn else {
            tell(making, "LIMIT_EXCEEDED", "too_many_drawn", ["n": String(limits.drawn)])
            return []
        }
        let one = Shown(key: key, place: place, said: said)
        making.shown[key] = one
        guard !making.surface.closed.contains(key) else { return [] }
        let made = said.arx.map { arx($0, one, depth, making) } ?? basic(one, depth, making)
        func isOver(_ entry: A2UIEntry) -> Bool { Tables.shared.components[entry.component]?.isOver == true }
        making.over += made.filter(isOver)
        return made.filter { !isOver($0) }
    }

    /// What is in something: those that are named, or one for each thing in a list.
    func inside(_ raw: Json?, _ one: Shown, _ depth: Int, _ making: Making, _ name: String) -> [A2UIEntry] {
        guard let id = raw?["componentId"]?.text, let path = raw?["path"]?.text else { return (raw?.names ?? []).flatMap { build($0, one.place, depth + 1, making) } }
        isTouched = false
        return attempt(making, name) {
            let found = try read(path, Context(making.surface, one))
            wentBy(making, name)
            guard let found, found != .null else { return [] }
            guard let list = found.list else {
                tellWrong(making, name, "list")
                return []
            }
            let at = try way(to: path, in: one.place.scope), things = Array(list.prefix(limits.drawn))          // More are never shown
            let ids = ownIDs(things) ?? numbered("\(name)/\(one.place.ending)", things, making)
            return ids.enumerated().flatMap { index, ending in
                build(id, Place(scope: at + [String(index)], ending: one.place.ending.isEmpty ? ending : "\(one.place.ending)-\(ending)", index: index), depth + 1, making)
            }
        } ?? []
    }

    /// Their own ids, if all have one and no two the same.
    private func ownIDs(_ things: [Json]) -> [String]? {
        let ids = things.compactMap { thing -> String? in
            guard let id = thing["id"], id.text != nil || id.number != nil else { return nil }
            let text = text(of: id)
            return (1...48).contains(text.utf8.count) && text.utf8.allSatisfy { (0x30...0x39).contains($0) || (0x61...0x7A).contains($0 | 0x20) || $0 == 0x5F || $0 == 0x2D } ? text : nil
        }
        return ids.count == things.count && Set(ids).count == ids.count ? ids : nil
    }

    /// Numbers for things without ids of their own. One that is the same in everything as one before is that one, wherever it is by now, and of the rest the first is the first that is left. A number
    /// that is gone isn't given again.
    private func numbered(_ list: String, _ things: [Json], _ making: Making) -> [String] {
        let before = making.lists[list] ?? making.surface.lists[list] ?? .init(last: making.surface.last)
        var left = Dictionary(grouping: before.numbers.indices, by: { before.things[$0] }).mapValues { $0[...] }, last = before.last
        let same = things.map { left[$0]?.popFirst().map { before.numbers[$0] } }, taken = Set(same.compactMap(\.self))
        var others = before.numbers.filter { !taken.contains($0) }[...]
        let numbers = same.map { number -> Int in
            if let number = number ?? others.popFirst() { return number }
            last += 1
            return last
        }
        making.lists[list] = .init(things: things, numbers: numbers, last: last)
        return numbers.map(String.init)
    }

    // MARK: One of the kit's

    private func arx(_ arx: String, _ one: Shown, _ depth: Int, _ making: Making) -> [A2UIEntry] {
        let surface = making.surface, said = one.said, raw = said.raw, own = surface.own[one.key], secret = Tables.shared.secret[arx], properties = said.properties
        var entry = A2UIEntry(arx, key: one.key, edition: said.edition)
        let told = making.faults.count, wasHushed = making.isHushed
        defer { making.isHushed = wasHushed }
        if Tables.shared.components[arx]?.hasID == true { entry.options["id"] = .string(one.place.id(said.id)) }
        name(&entry, one, making)
        for property in properties {
            guard let option = property.option else { continue }        // What is in it, and checks: below
            if property.kind == .action {
                if let action = raw[property.key], Tables.shared.nobodyDid[arx]?.contains(option) != true { call(&entry, option, callback(one, surface, option, property, action)) }
                continue
            }
            if option == secret, let path = raw[property.key]?["@path"]?.text {
                _ = attempt(making, "\(said.id).\(property.key)") { surface.secrets.insert(try way(to: path, in: one.place.scope)) }
            }
            var made: Made?
            if let own = own?[option] {
                made = own == .null ? nil : Made(own)
            } else {
                made = value(raw[property.key], property, "\(said.id).\(property.key)", option, one, making, sees: option == secret ? .all : .nothing)
                if property.required, isTouched, !making.isHushed { making.hush(after: told) }
                if property.kind == .records { made = withOwn(made, option, own) }
            }
            if let made {
                entry.options[option] = made.json
                for (path, call) in made.calls { entry.calls[path.isEmpty ? option : "\(option)/\(path)"] = call }
            } else if property.required {
                return []           // It comes once what it is bound to is there
            } else if property.nullable, raw.has(property.key) || own?[option] != nil {
                entry.options[option] = .null           // Nobody knows it, which isn't the same as not having said it
            }
        }
        // What a person changes is told in any case, as somebody has to keep it
        for write in Tables.shared.writes[arx] ?? [] where !entry.options.has(write.on) && (!write.onlyIfSaid || write.options.contains { raw.has(camel($0)) }) {
            if let property = properties.first(where: { $0.option == write.on }) { call(&entry, write.on, callback(one, surface, write.on, property)) }
        }
        if let closes = Tables.shared.closes[arx], !entry.options.has(closes), let property = properties.first(where: { $0.option == closes }) {
            call(&entry, closes, callback(one, surface, closes, property))
        }
        if properties.contains(where: { $0.kind == .children }) { entry.children = inside(raw["children"], one, depth, making, "\(said.id).children") }
        if properties.contains(where: { $0.key == "pages" }) {
            entry.pages = (raw["pages"]?.list ?? []).enumerated().map { index, page in
                .init(label: string(page["label"], "\(said.id).pages.\(index).label", one, making) ?? "", children: inside(page["children"], one, depth, making, "\(said.id).pages.\(index).children"))
            }
        }
        return raw.has("@checks") ? withChecks(entry, one, making) : [entry]
    }

    private func call(_ entry: inout A2UIEntry, _ option: String, _ call: @escaping Callback) {
        entry.options[option] = true
        entry.calls[option] = call
    }

    /// What an agent calls it for who doesn't see it.
    func name(_ entry: inout A2UIEntry, _ one: Shown, _ making: Making) {
        if let label = string(one.said.raw["@accessibility"]?["label"], "\(one.said.id).@accessibility.label", one, making), !label.isEmpty { entry.options["called"] = .string(label) }
    }

    /// A list with what a person changed in it.
    private func withOwn(_ made: Made?, _ option: String, _ own: [String: Json]?) -> Made? {
        guard let own else { return made }
        var all = made?.json.list ?? [], isChanged = false
        for (path, value) in own {
            let parts = path.split(separator: "/")
            // By its place in what the agent wrote: one before it that was left out can still come
            guard parts.count == 3, parts[0] == option, let place = Int(parts[1]), let at = made?.places.firstIndex(of: place), var fields = all[at].fields else { continue }
            fields[String(parts[2])] = value
            all[at] = .object(fields)
            isChanged = true
        }
        if let more = own["\(option)/+"]?.list {           // What a person added has none of these places
            all += more
            isChanged = true
        }
        guard isChanged else { return made }
        var now = made ?? Made(.null)
        now.json = .array(all)
        return now
    }

    // MARK: Checks

    /// Says what the checks find: where the component takes `validate` by that, and else in words below it.
    func withChecks(_ entry: A2UIEntry, _ one: Shown, _ making: Making) -> [A2UIEntry] {
        let found = check(one, making.surface, making)
        guard ["text_field", "secret_field", "unseen_field"].contains(entry.component) else { return [entry] + words(of: found, one) }
        let path = one.said.raw["value"]?["@path"]?.text, way = path.flatMap { path in try? way(to: path, in: one.place.scope) }
        var entry = entry
        entry.check = { [weak self, weak surface = making.surface] text in
            guard let self, let surface else { return Verdict(valid: true) }
            let key = "\(surface.made) \(one.key)"
            if let known = verdicts[key], known.text == text { return known.verdict }
            let before = (room, typedRoom)
            // Each question has all of it, or what one field is told would go by how much others had asked
            (room, typedRoom) = (limits.patternsWork, limits.patternsWork)
            let now = check(one, surface, nil, instead: way.map { ($0, .string(text)) }), verdict = Verdict(valid: now == nil, why: now ?? "")
            (room, typedRoom) = before
            verdicts[key] = (text, verdict)
            return verdict
        }
        return [entry]
    }
    /// Below something that takes no `validate`.
    func words(of found: String?, _ one: Shown) -> [A2UIEntry] {
        guard let found else { return [] }
        var text = A2UIEntry("text", key: one.key + "/check", edition: one.said.edition)
        text.options = ["text": .string(found), "muted": true]
        return [text]
    }

    /// What the first check that fails says, or nothing if all is well.
    func check(_ one: Shown, _ surface: Surface, _ making: Making?, instead: (Way, Json)? = nil) -> String? {
        var context = Context(surface, one, sees: .all)
        if let instead { context.instead = instead }
        isTouched = false
        defer { if let making { wentBy(making, "\(one.said.id).@checks") } }
        func said(_ all: String?...) -> String { all.lazy.compactMap(\.self).first { !$0.isEmpty } ?? functions.words["check"] ?? "" }
        for each in one.said.raw["@checks"]?.list ?? [] {
            let condition = each["condition"] ?? .null, message = each["message"]?.text
            do {
                let found = try find(condition, context), own = found?["message"]?.text
                if !isYes(found) { return condition.isBinding ? said(own, message) : said(message, own) }
            } catch {
                let why = (error as? Wrong).map(words) ?? ""
                if let making { tell(making, "EXPRESSION_ERROR", "bound", ["name": "\(one.said.id).@checks", "why": why]) }
                return said(message, why)
            }
        }
        return nil
    }

    // MARK: Values

    func string(_ raw: Json?, _ name: String, _ one: Shown, _ making: Making) -> String? { value(raw, Property("", .string), name, "", one, making)?.json.text }

    /// An option as the component takes it, or nothing where nobody said it. `name`: what the agent is told that it is. `isPlain`: it comes out of the data, where nothing is a path or a call.
    func value(_ raw: Json?, _ property: Property, _ name: String, _ option: String, _ one: Shown, _ making: Making, isPlain: Bool = false, sees: Sees = .nothing) -> Made? {
        guard let raw else { return nil }
        let surface = making.surface
        switch property.kind {
        case .options:
            return raw.fields.map { nested($0, property, name, option, one, making) }
        case .action:
            // One that comes out of the data was never looked at
            var checker = Checker(catalog: surface.catalogID)
            checker.value(raw, property, "")
            guard checker.problems.isEmpty else { return nil }
            var made = Made(true)
            made.calls[""] = callback(one, surface, option, property, raw)
            return made
        default: break
        }
        if !isPlain { isTouched = false }
        let isBound = isPlain || raw.isBinding || raw.isCall
        guard let found = isPlain ? raw : attempt(making, name, { try find(raw, Context(surface, one, sees: sees)) }) else {
            if !isPlain { wentBy(making, name) }
            return nil
        }
        if !isPlain { wentBy(making, name) }
        guard found != .null else { return nil }
        func bad(_ kind: String, _ values: [String: String] = [:]) -> Made? {
            tellWrong(making, name, kind, values)
            return nil
        }
        /// So many of them, and the agent hears that there were more.
        func some(_ all: [Json]) -> [Json] {
            if all.count > limits.items { tell(making, "LIMIT_EXCEEDED", "too_many_items", ["n": String(limits.items), "name": name]) }
            return Array(all.prefix(limits.items))
        }
        func words(_ value: Json) -> Json {
            let text = text(of: value)
            guard text.utf8.count > limits.text, letters(in: text) > limits.text else { return .string(text) }
            tell(making, "LIMIT_EXCEEDED", "too_long", ["n": String(limits.text), "name": name])
            return .string(String(text.unicodeScalars.prefix(limits.text)) + "\u{2026}")
        }
        func isOne(_ value: Json) -> Bool { value.text.map(property.values.contains) == true }
        /// The nearest, and up from the middle.
        func whole(_ number: Double) -> Json { .number((number + 0.5).rounded(.down)) }
        switch property.kind {
        case .string: return Made(words(found))
        case .color: return found.text.map(isColor) == true ? Made(found) : bad("color")
        case .picture:
            let address = text(of: found)
            if Tables.shared.pictures?.isFound(in: String(address.prefix(40))) == true || allowsPicture(address) { return Made(.string(address)) }
            tell(making, "NOT_ALLOWED", "picture", ["name": name])
            return nil
        case .number: return number(of: found).map { Made(.number($0)) } ?? bad("number")
        case .whole where property.canBeNone && found.text == "": return Made(found)           // There is none
        case .whole: return number(of: found).map { Made(whole($0)) } ?? bad("number")
        case .bool: return Made(.bool(isYes(found)))
        case .strings: return found.list.map { Made(.array(some($0).map(words))) } ?? bad("strings")
        case .numbers, .wholes:
            guard let all = found.list, all.allSatisfy({ $0.number != nil || ($0 == .null && property.holes) }) else { return bad("list") }
            return Made(found)          // A fraction among whole ones stays as it is, and the component takes the nearest
        case .rows:
            guard let all = found.list, all.allSatisfy({ $0.list != nil }) else { return bad("list") }
            return Made(.array(some(all).map { .array(some($0.list ?? []).map(words)) }))
        case .records:
            guard let all = found.list else { return bad("list") }
            var made = Made(.null), records: [Json] = []
            for (index, each) in some(all).enumerated() {
                guard let fields = each.fields else {
                    tellWrong(making, "\(name).\(index)", "object")
                    continue
                }
                let record = record(fields, property.fields, "\(name).\(index)", "\(option)/\(index)", one, making, isPlain: isBound)
                guard property.fields.allSatisfy({ !$0.required || record.json.fields?.has($0.option ?? $0.key) == true }) else { continue }
                made.take(record.calls, at: String(records.count))
                made.places.append(index)
                records.append(record.json)
            }
            made.json = .array(records)
            return made
        case .enum: return !isBound || isOne(found) ? Made(found) : bad("one_of", ["all": property.values.joined(separator: ", ")])
        case .enums: return !isBound || found.list?.allSatisfy(isOne) == true ? Made(found) : bad("one_of", ["all": property.values.joined(separator: ", ")])
        case .icon: return isIcon(found) ? Made(found) : bad("icon")
        case .scale: return isScale(found) ? Made(found) : bad("scale")
        default: return Made(found)         // A width and the id of another one: looked at when it came
        }
    }

    /// The options of a component that is a part of another one, such as the buttons of what is playing. What a person changes there is kept as well.
    private func nested(_ raw: Fields, _ property: Property, _ name: String, _ option: String, _ one: Shown, _ making: Making) -> Made {
        let all = (Tables.shared.components[property.of]?.properties ?? []).filter { $0.option != nil }
        var made = record(raw, all, name, option, one, making, isPlain: false), fields = made.json.fields ?? [:]
        for (path, value) in making.surface.own[one.key] ?? [:] {
            let parts = path.split(separator: "/")
            if parts.count == 2, parts[0] == option { fields[String(parts[1])] = value }
        }
        for write in Tables.shared.writes[property.of] ?? [] where !fields.has(write.on) && write.options.contains(where: { raw.has(camel($0)) }) {
            guard let property = all.first(where: { $0.option == write.on }) else { continue }
            fields[write.on] = true
            made.calls[write.on] = callback(one, making.surface, "\(option)/\(write.on)", property)
        }
        made.json = .object(fields)
        return made
    }

    private func record(_ raw: Fields, _ properties: [Property], _ name: String, _ option: String, _ one: Shown, _ making: Making, isPlain: Bool) -> Made {
        var made = Made(.null), fields = Fields()
        for property in properties {
            let given = raw[property.key], key = property.option ?? property.key
            if let value = value(given, property, "\(name).\(property.key)", "\(option)/\(key)", one, making, isPlain: isPlain) {
                fields[key] = value.json
                made.take(value.calls, at: key)
            } else if property.nullable, given != nil {
                fields[key] = .null
            }
        }
        made.json = .object(fields)
        return made
    }

    // MARK: Those that name another one

    /// They get what that one is called here. One that has to have it waits for it.
    private func pointed(_ all: [A2UIEntry], _ making: Making) -> [A2UIEntry] {
        all.compactMap { entry in
            var entry = entry
            entry.children = entry.children.map { pointed($0, making) }
            entry.pages = entry.pages.map { $0.map { .init(label: $0.label, children: pointed($0.children, making)) } }
            for property in Tables.shared.components[entry.component]?.properties ?? [] where property.kind == .component {
                guard let option = property.option, let id = entry.options[option]?.text else { continue }
                // The one in the same thing of a list if there is one, or else the one outside
                let ending = making.shown[entry.key]?.place.ending ?? "", keys = (ending.isEmpty ? [] : ["\(id)/\(ending)"]) + [id]
                guard let other = keys.lazy.compactMap({ making.shown[$0] }).first(where: { !making.surface.closed.contains($0.key) }) else {
                    if property.required { return nil }
                    entry.options[option] = nil
                    continue
                }
                entry.options[option] = .string(other.place.id(id))
                entry.points[option] = other.key
            }
            return entry
        }
    }

    // MARK: What a person changes

    func callback(_ one: Shown, _ surface: Surface, _ option: String, _ property: Property, _ action: Json? = nil) -> Callback {
        { [weak self, weak surface] given in
            guard let self, let surface else { return }
            person(one, on: surface) {
                let told = Dictionary(zip(property.args, given)) { $1 }, arx = one.said.arx ?? ""
                let parts = option.split(separator: "/", maxSplits: 1).map(String.init)
                if parts.count == 2, let part = one.said.properties.first(where: { $0.option == parts[0] }), part.kind == .options {
                    for write in Tables.shared.writes[part.of] ?? [] where write.on == parts[1] {
                        for (name, arg) in write.puts { self.keep(one, surface, "\(parts[0])/\(name)", one.said.raw[camel(parts[0])]?[camel(name)], told[arg] ?? .null) }
                    }
                }
                for write in Tables.shared.writes[arx] ?? [] where write.on == option { self.write(one, surface, write, told) }
                if Tables.shared.closes[arx] == option { surface.closed.insert(one.key) }
                guard let action else { return }
                let kept = Tables.shared.keepsToItself[arx], isKept = kept.map { $0.onlyWhile.map { one.said.raw[camel($0)]?.isTrue == true } ?? true } ?? false
                var says = Fields()
                for name in property.args where !(isKept && kept?.args.contains(name) == true) { if let value = told[name] { says[camel(name)] = toAgent(value) } }
                self.act(one, on: surface, action, says)
            }
        }
    }

    /// Keeps what a person changed: in the data where the agent bound it to that, and else here.
    func keep(_ one: Shown, _ surface: Surface, _ option: String, _ raw: Json?, _ value: Json) {
        if let path = raw?["@path"]?.text { put(toAgent(value), at: path, in: one.place.scope, on: surface, byPerson: true) } else { surface.own[one.key, default: [:]][option] = value }
    }

    private func write(_ one: Shown, _ surface: Surface, _ write: Write, _ told: [String: Json]) {
        let raw = one.said.raw
        func arg(_ name: String) -> Json { told[name] ?? .null }
        /// Where a list that the agent bound is.
        func way(of bound: Json?) -> Way? { (bound?["@path"]?.text).flatMap { try? ArxenalA2UI.way(to: $0, in: one.place.scope) } }
        if !write.optionNamedBy.isEmpty {
            let option = text(of: told[write.optionNamedBy])
            keep(one, surface, option, raw[camel(option)], arg(write.value))
        } else if let (option, id, isIn) = write.inOrOut {
            let rest = (now(one, surface, option)?.json.list ?? []).filter { $0 != told[id] }
            keep(one, surface, option, raw[camel(option)], .array(rest + (isYes(told[isIn]) ? [arg(id)] : [])))
        } else if let (option, ids) = write.orders {
            let now = now(one, surface, option), all = now?.json.list ?? [], known = self.ids(of: all, "item"), bound = raw[camel(option)], way = way(of: bound), whole = way.flatMap { surface.data.at($0) }?.list
            let ordered = arg(ids).names.map { id -> Json in
                guard let at = known.firstIndex(of: id) else { return .object(["id": .string(id)]) }
                let place = now?.places.indices.contains(at) == true ? now?.places[at] ?? at : at
                var each = (way == nil ? all[at] : whole.flatMap { $0.indices.contains(place) ? $0[place] : nil } ?? all[at]).fields ?? [:]
                each["id"] = .string(id)
                return .object(each)
            }
            if let way { put(.array(ordered), at: way, on: surface, byPerson: true) } else { keep(one, surface, option, bound, .array(ordered)) }
        } else if !write.into.isEmpty {
            let now = now(one, surface, write.into), all = now?.json.list ?? [], known = write.place.contains { $0.field == "id" } ? ids(of: all, write.into == "faders" ? "fader" : "item") : []
            let at = all.indices.first { index in
                write.place.allSatisfy { field, name in (field == "id" ? .string(known[index]) : all[index][field] ?? (field == "step" ? .number(1) : .string(""))) == told[name] }
            }
            let changes = write.fieldNamedBy.isEmpty ? write.puts.map { ($0.name, arg($0.arg)) } : [(text(of: told[write.fieldNamedBy]), arg(write.value))]
            let bound = raw[camel(write.into)], way = way(of: bound), whole = way == nil ? surface.own[one.key]?[write.into]?.list : nil
            if let records = whole ?? (all.isEmpty && !write.without.isEmpty ? write.without.map(Json.object) : nil) {
                // The component has some that nobody named. All of them are kept with the change, as with that one alone the others would be gone. From then on they are records as others
                keep(one, surface, write.into, bound, .array(records.map { record in
                    guard var fields = record.fields, write.place.allSatisfy({ fields[$0.field] == told[$0.arg] }) else { return record }
                    for (field, value) in changes { fields[field] = value }
                    return .object(fields)
                }))
            } else if let at {
                let places = now?.places ?? [], added = "\(write.into)/+"
                if way == nil, at >= places.count {         // One that a person added. It is kept with those
                    guard var more = surface.own[one.key]?[added]?.list, more.indices.contains(at - places.count), var fields = more[at - places.count].fields else { return }
                    for (field, value) in changes { fields[field] = value }
                    more[at - places.count] = .object(fields)
                    return keep(one, surface, added, nil, .array(more))
                }
                let place = places.indices.contains(at) ? places[at] : at
                for (field, value) in changes {
                    if let way {
                        put(toAgent(value), at: way + [String(place), camel(field)], on: surface, byPerson: true)
                    } else {
                        let said = bound?.list.flatMap { $0.indices.contains(place) ? $0[place] : nil }
                        keep(one, surface, "\(write.into)/\(place)/\(field)", said?[camel(field)], value)
                    }
                }
            } else if let adds = write.adds {
                var more = Fields()
                for (field, name) in write.place { more[field] = arg(name) }
                for (field, value) in adds { more[field] = value }
                for (field, value) in changes { more[field] = value }
                if let way {
                    put(toAgent(.object(more)), at: way + [String(surface.data.at(way)?.list?.count ?? 0)], on: surface, byPerson: true)
                } else {
                    keep(one, surface, "\(write.into)/+", nil, .array((surface.own[one.key]?["\(write.into)/+"]?.list ?? []) + [.object(more)]))
                }
            }
        } else {
            for (option, name) in write.puts { keep(one, surface, option, raw[camel(option)], arg(name)) }
        }
    }

    /// What a list of a component is now, as it is shown.
    private func now(_ one: Shown, _ surface: Surface, _ option: String) -> Made? {
        let own = surface.own[one.key]
        if let own = own?[option] { return Made(own) }
        guard let property = one.said.properties.first(where: { $0.option == option }) else { return nil }
        return withOwn(value(one.said.raw[property.key], property, "", option, one, Making(surface)), option, own)
    }

    private func ids(of all: [Json], _ what: String) -> [String] { Factory.ids(of: all.map { ($0["id"]?.text ?? "", $0["label"]?.text ?? "") }, called: what) }
}
