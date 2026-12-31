import Foundation
import SwiftUI
import Testing
@testable import Arxenal
@testable import ArxenalA2UI

/// What is set is what would be made (262). Every component of the pages by itself, as an agent says it, with each of its options taken away and put back, and each list in it empty. After each of these, and after everything
/// that others can do to it, it offers what one offers that is made anew from what the renderer has: whatever only the component knows is gone the next time that something else makes it anew.
@MainActor @Suite struct A2UISet {
    /// Each component as the pages have it, once for each set of options that one has there.
    nonisolated static let entries: [(name: String, entry: Json)] = {
        var all: [(name: String, entry: Json)] = [], known: Set<[String]> = []
        func find(_ entries: [Json]) {
            for one in entries {
                let name = one["component"]?.text ?? ""
                if known.insert([name] + (one.fields?.names.sorted() ?? [])).inserted { all.append((name, one)) }
                find(one["children"]?.list ?? [])
                for page in one["pages"]?.list ?? [] { find(page["children"]?.list ?? []) }
            }
        }
        for page in A2UIPages.pages { find(page["options"]?.list ?? []) }
        return all
    }()
    nonisolated static let names = Set(entries.map(\.name)).sorted()

    /// Everything that somebody could tell apart without looking: what it offers, what it reads out, and the places of the dial.
    static func seen(_ stage: Stage) -> [String] {
        func plain(_ one: Affordance) -> String {
            var one = one
            one.focused = nil               // The dial may be elsewhere
            // A colour of a gradient has the number that it got when it came, so that its id stays when another comes before it. One that is made anew numbers them from the first
            if let at = one.id.range(of: "-color-") { one.id = String(one.id[..<at.upperBound]) }
            // A line that arrives has the next number, also after all others went
            if one.id == "root", let first = one.items.first, first.id.hasPrefix("line-") { for at in one.items.indices { one.items[at].id = "line-\(at)" } }
            // The same for a card that has no id of its own
            for at in one.items.indices where one.items[at].id.hasPrefix("card-") { one.items[at].id = "card-\(at)" }
            if one.id.hasSuffix("-colors") { for at in one.items.indices where one.items[at].id.hasPrefix("color-") { one.items[at].id = "color" } }
            return "\(one)"
        }
        return stage.registry.list().map(plain) + ["more \(json(stage.registry.more))"] + stage.all.map { one in
            "\(type(of: one)) \(one.reads) \((0..<one.stops).map { one.canUse($0) }) \((one as? any Refusing)?.refused?.id ?? "") \(one.isUnsent) \(one.elsewhere)"
        }
    }
    private static func json(_ more: [String: [String: ArxValue]]) -> String { Json(.object(more.mapValues { .object($0) })).written.replacing(/-color-[0-9]+/, with: "-color") }

    /// Some have a state that is told only if the agent asked for it, such as the octave of keys: the renderer doesn't know that, and one that is new begins anew. The same for the middle of a date, and for what is finer in the
    /// component than on its way.
    private func hasItsOwn(_ entry: A2UIEntry) -> Bool {
        if entry.component != "time_picker", (Tables.shared.writes[entry.component] ?? []).contains(where: { $0.onlyIfSaid && !entry.options.has($0.on) }) { return true }
        if entry.component == "date_field", let value = entry.options["value"]?.text, value.count != 10 { return true }
        // A colour as text has no hue while it is black, white or grey
        if entry.component == "channels", let space = entry.options["space"]?.text, space != "rgb" { return true }
        return ["now_playing", "color_picker"].contains(entry.component) || (entry.children ?? []).contains(where: hasItsOwn) || (entry.pages ?? []).flatMap(\.children).contains(where: hasItsOwn)
    }

    private func isAsNew(_ runner: A2UIRunner, _ here: String) -> Bool {
        guard !(runner.renderer.entries(of: "main") ?? []).contains(where: hasItsOwn), let stage = runner.stages.surface("main")?.stage else { return true }
        let anew = A2UIStages(runner.renderer) { _ in
            Stage(metrics: Metrics(size: CGSize(width: 466, height: 466), shape: .round, scale: 1), sleep: { _ in try await Task.sleep(for: .seconds(1_000_000)) }, clock: { .zero })
        }
        guard let other = anew.surface("main")?.stage, !entriesThatClosed(stage) else { return true }
        let (is_, would) = (Self.seen(stage), Self.seen(other))
        guard is_ != would else { return true }
        let differ = zip(is_, would).first { $0 != $1 }.map(Self.apart) ?? "\(is_.count) things but anew \(would.count)"
        Issue.record("\(here): \(differ)")
        return false
    }

    /// Only where the two differ, with what is before that.
    static func apart(_ one: String, _ other: String) -> String {
        let same = zip(one, other).prefix { $0 == $1 }.count
        func part(_ text: String) -> String { String(text.prefix(60)) + " … " + String(text.dropFirst(max(0, same - 50)).prefix(150)) }
        return "\(part(one)) BUT ANEW \(part(other))"
    }

    /// Something that covers the screen or says a word for a moment is gone once somebody used it.
    private func entriesThatClosed(_ stage: Stage) -> Bool { stage.all.isEmpty }

    private func operations(_ one: Affordance) -> [ArxOperation] {
        switch one.kind {
        case .range: [0, 0.5, 1].map { .set(one.min + (one.max - one.min) * $0) } + [.nudge(-1), .nudge(1)]
        case .toggle: [.flip(on: true), .flip(on: false)]
        case .choice, .list: one.items.last.map { [one.kind == .choice ? .choose($0.id) : .select(option: $0.id)] } ?? []
        case .action: [.write("7"), .write(""), .invoke()]
        case .reading: []
        }
    }

    /// ARXENAL_SET_ALL=1: every way, and not only the ones that are quick.
    nonisolated static let isThorough = ProcessInfo.processInfo.environment["ARXENAL_SET_ALL"] != nil

    /// The same entry with each option taken away, with each list in it empty, and with others: each number and each switch at another value, also far beyond its ends, and each word that is one of a few another
    /// of these, also where the entry says nothing of it, and so in the first record of each list.
    static func ways(_ name: String, _ root: Json) -> [(what: String, root: Json, isOther: Bool)] {
        var all: [(what: String, root: Json, isOther: Bool)] = [("", root, false)]
        func with(_ key: String, _ value: Json?, _ what: String, isOther: Bool = false) {
            var other = root.fields ?? [:]
            other[key] = value
            all.append((what, .object(other), isOther))
        }
        for (key, value) in root.fields ?? [:] where !["id", "component", "children", "pages"].contains(key) {
            with(key, nil, " without \(key)")
            if value.list?.isEmpty == false { with(key, .array([]), " with an empty \(key)") }
        }
        func values(_ property: Property, _ now: Json?) -> [Json] {
            if now?.fields != nil { return [] }             // A path or a call
            // None, and what can't be shown at all
            let none: [Json] = property.canBeNone ? [.string("")] : [], texts: [Json] = property.key == "value" || property.key == "date" ? [.string(""), .string("?"), .string("12")].filter { $0 != now } : []
            switch property.kind {
            case .string: return texts
            case .bool, .plainBool: return now.map { [.bool(!$0.isTrue)] } ?? [.bool(true), .bool(false)]
            case .number, .plainNumber, .whole, .plainInt: return [1, -1, 30].map { .number((now?.number ?? 0) + $0) } + (now == nil ? [] : [.number(0)]) + none
            case .enum: return property.values.map(Json.string).filter { $0 != now }
            case .color: return [.string("#13A45B")]
            default: return []
            }
        }
        for property in Tables.shared.components[name]?.properties ?? [] {
            let now = root[property.key]
            for value in values(property, now) { with(property.key, value, " with \(property.key) \(value.written)", isOther: true) }
            // Nobody knows it: nothing is where it is bound to
            if property.nullable, now?.fields == nil { with(property.key, .object(["@path": .string("/unknown")]), " with \(property.key) that nobody knows", isOther: true) }
            guard property.kind == .records, let list = now?.list, let first = list.first?.fields else { continue }
            for field in property.fields {
                for value in values(field, first[field.key]) {
                    var one = first
                    one[field.key] = value
                    with(property.key, .array([.object(one)] + list.dropFirst()), " with the first of \(property.key) \(field.key) \(value.written)", isOther: true)
                }
            }
        }
        return all
    }

    @Test func theyAreAll() { #expect(Self.names.count == 157 && Self.entries.count > 300) }

    @Test(arguments: names) func whatIsSetIsWhatWouldBeMade(_ name: String) throws {
        if let only = Self.only, !only.contains(name) { return }
        for (_, entry) in Self.entries where entry["component"] == .string(name) { try look(name, entry) }
    }

    private func look(_ name: String, _ entry: Json) throws {
        let said = A2UIPages.Surfaced([entry]).made
        let at = try #require(said.firstIndex { $0["id"] == .string("root") }), catalog = Json.string(try #require(Tables.shared.catalogs["arxenal"]))
        func send(_ runner: A2UIRunner, _ root: Json, makes: Bool) {
            var all = said, body: Fields = ["surfaceId": .string("main")]
            all[at] = root
            if makes { body["catalogId"] = catalog }
            body["components"] = .array(all)
            runner.renderer.receive(Json.object(["version": .string("1.0"), makes ? "createSurface" : "updateComponents": .object(body)]).written)
        }
        for (what, root, isOther) in Self.ways(name, said[at]) {
            // How much time has gone goes by when it began to count, and not only by what the clock says
            if name == "countdown" || name == "stopwatch", what.hasPrefix(" with at ") { continue }
            let runner = A2UIRunner(.object(["pictures": .array([.string("")])]))
            send(runner, root, makes: true)
            guard runner.sent.isEmpty, let stage = runner.stages.surface("main")?.stage else { continue }       // It has to be there, and the agent was told so
            // Only set, and nobody did anything
            let only = A2UIRunner(.object(["pictures": .array([.string("")])]))
            send(only, root, makes: true)
            send(only, said[at], makes: false)
            if isAsNew(only, "\(name)\(what), and at once with it") {
                send(only, root, makes: false)
                _ = isAsNew(only, "\(name)\(what), and at once so again")
            }
            // And as it was, after it was so for a while
            let back = A2UIRunner(.object(["pictures": .array([.string("")])]))
            for (index, now) in [said[at], root, said[at]].enumerated() { send(back, now, makes: index == 0) }
            _ = isAsNew(back, "\(name)\(what) for a while")
            // All that others can do as well, with other values too, takes ten minutes
            if isOther, !Self.isThorough { continue }
            let knowsMore = (runner.renderer.entries(of: "main") ?? []).contains(where: hasItsOwn)
            var isFine = isAsNew(runner, "\(name)\(what), made")
            for one in stage.registry.list() {
                for operation in operations(one) where isFine {
                    // What opened is no part of it: whoever makes it anew has it closed
                    while stage.isCovered, Tables.shared.components[name]?.isOver != true, stage.back() {}
                    guard stage.registry.list().contains(where: { $0.id == one.id }) else { continue }
                    let gave = stage.registry.operate(one.id, operation)
                    while stage.isCovered, Tables.shared.components[name]?.isOver != true, stage.back() {}
                    isFine = isAsNew(runner, "\(name)\(what), \(one.id) \(operation) gave \(gave)")
                }
            }
            guard isFine, !knowsMore else { continue }
            send(runner, said[at], makes: false)
            guard isAsNew(runner, "\(name)\(what), and then with it") else { continue }
            send(runner, root, makes: false)
            _ = isAsNew(runner, "\(name)\(what), and then so again")
        }
    }

    /// ARXENAL_SET_ONLY=button,row: only these.
    nonisolated static let only = ProcessInfo.processInfo.environment["ARXENAL_SET_ONLY"].map { $0.split(separator: ",").map(String.init) }

    #if os(macOS)
    // MARK: And every pixel

    /// Of each component the entry that says most.
    nonisolated static let longest: [String: Json] = entries.reduce(into: [:]) { all, one in if (all[one.name]?.written.count ?? 0) < one.entry.written.count { all[one.name] = one.entry } }

    /// It looks like one that is made from the same (285), where nobody was at it. ARXENAL_SET_LOOK=<directory> puts both pictures there where they aren't the same.
    @Test(arguments: names) func andItLooksSo(_ name: String) throws {
        if ["spinner", "skeleton", "marquee"].contains(name) { return }             // What moves on it goes by the time
        if let only = Self.only, !only.contains(name) { return }
        let entry = try #require(Self.longest[name]), said = A2UIPages.Surfaced([entry]).made, at = try #require(said.firstIndex { $0["id"] == .string("root") })
        let catalog = Json.string(try #require(Tables.shared.catalogs["arxenal"]))
        let seen = A2UIRunner(.object(["pictures": .array([.string("")])]))
        func send(_ root: Json, makes: Bool) {
            var all = said, body: Fields = ["surfaceId": .string("main")]
            all[at] = root
            if makes { body["catalogId"] = catalog }
            body["components"] = .array(all)
            seen.renderer.receive(Json.object(["version": .string("1.0"), makes ? "createSurface" : "updateComponents": .object(body)]).written)
        }
        send(said[at], makes: true)
        let look = Look(seen.stages)
        defer { look.end() }
        // All of them take a quarter of an hour, so without ARXENAL_SET_ALL it is every tenth, and each empty list
        for (number, (what, root, _)) in Self.ways(name, said[at]).enumerated() where Self.isThorough || number % 10 == name.utf8.count % 10 || what.contains(" with an empty ") {
            if name == "toast", what == " with ms 0" { continue }              // It is gone at once
            if name == "countdown" || name == "stopwatch", what.hasPrefix(" with at ") { continue }      // Time has gone by
            if name == "chooser", what.hasPrefix(" with radial ") { continue }                             // The list has the dial, and so the ring shows where that is
            if root["loading"]?.isTrue == true { continue }                      // With a spinner in it
            for (now, how) in [(root, "drawn"), (said[at], "and as it was, drawn")] {
                seen.sent = []
                send(now, makes: false)
                guard seen.sent.isEmpty, seen.stages.surface("main")?.stage.all.isEmpty == false else { continue }
                try look.isAsNew(seen.renderer, "\(name)\(what), \(how)")
            }
        }
    }

    /// A surface in a window that nobody sees, and beside it the same one made anew.
    @MainActor final class Look {
        let window: UnseenWindow
        /// Takes the views away as well: with thousands of them at once SwiftUI ends the program.
        func end() {
            window.end()
            window.contentView = nil
        }
        private static let to = ProcessInfo.processInfo.environment["ARXENAL_SET_LOOK"].map { URL(filePath: $0) }

        init(_ stages: A2UIStages) { window = Self.window(A2UISurfaceView(stages, "main", shape: .round, scale: 1)) }
        init(_ stage: Stage, _ all: [Component]) { window = Self.window(StageView(stage, shape: .round, scale: 1) { VStack { ForEach(all, id: \.identity) { ComponentView($0) } } }) }

        private static func window(_ view: some View) -> UnseenWindow {
            let size = CGRect(x: 0, y: 0, width: 466, height: 466)
            let host = NSHostingView(rootView: view.environment(\.displayScale, 1).frame(width: 466, height: 466).transaction { $0.disablesAnimations = true })
            host.frame = size
            return UnseenWindow(host)
        }
        private static func picture(_ window: NSWindow) throws -> NSBitmapImageRep {
            let host = try #require(window.contentView)
            RunLoop.main.run(until: Date())
            host.layoutSubtreeIfNeeded()
            let image = try #require(NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: 466, pixelsHigh: 466, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0))
            host.cacheDisplay(in: host.bounds, to: image)
            return image
        }
        private static func bytes(_ image: NSBitmapImageRep) -> Data { image.bitmapData.map { Data(bytes: $0, count: image.bytesPerRow * image.pixelsHigh) } ?? Data() }

        func isAsNew(_ renderer: A2UIRenderer, _ here: String) throws {
            try autoreleasepool {
                let anew = A2UIStages(renderer) { _ in Stage(sleep: { _ in try await Task.sleep(for: .seconds(1_000_000)) }, clock: { .zero }) }, other = Look(anew)
                defer { other.end() }
                try isLike(other, here)
            }
        }
        func isLike(_ other: Look, _ here: String) throws {
            let other = other.window
            // What a view does comes a few turns later, so they have that long to be the same
            var (is_, would) = (try Self.picture(window), try Self.picture(other)), last = Data(), calm = 0
            for _ in 0..<40 where Self.bytes(is_) != Self.bytes(would) && calm < 6 {
                (is_, would) = (try Self.picture(window), try Self.picture(other))
                let now = Self.bytes(is_) + Self.bytes(would)
                calm = now == last ? calm + 1 : 0
                last = now
            }
            guard Self.bytes(is_) != Self.bytes(would) else { return }
            let (a, b) = (Self.bytes(is_), Self.bytes(would)), wide = is_.bytesPerRow
            let differ = a.indices.filter { a[$0] != b[$0] }, xs = differ.map { $0 % wide / 4 }, ys = differ.map { $0 / wide }, most = differ.map { abs(Int(a[$0]) - Int(b[$0])) }.max() ?? 0
            // Edges of what lies between two pixels can come out a shade apart
            guard most > 3 else { return }
            if let to = Self.to {
                let name = here.replacing("/", with: "_").replacing(" ", with: "_")
                try? is_.representation(using: .png, properties: [:])?.write(to: to.appending(path: name + ".is.png"))
                try? would.representation(using: .png, properties: [:])?.write(to: to.appending(path: name + ".new.png"))
            }
            Issue.record("\(here): \(Set(zip(xs, ys).map { $0 * 1000 + $1 }).count) pixels are others by up to \(most), from \(xs.min() ?? 0), \(ys.min() ?? 0) to \(xs.max() ?? 0), \(ys.max() ?? 0)")
        }
    }
    #endif
}
