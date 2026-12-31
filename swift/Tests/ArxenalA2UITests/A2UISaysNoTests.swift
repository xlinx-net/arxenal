import ArxenalMath
import Foundation
import SwiftUI
import Testing
@testable import Arxenal
@testable import ArxenalA2UI

/// What a binding does: whenever what a person can change of it is another, it hears again what the app has.
@MainActor private protocol Bindable: Component {
    var standing: [Double] { get }
    func hears(_ options: OptionReader, _ names: Set<String>) throws
    func isGiven(_ options: OptionReader, _ names: Set<String>) throws
}
extension OptionsComponent: Bindable {
    fileprivate func hears(_ options: OptionReader, _ names: Set<String>) throws { agree(with: try Options(from: options), on: names) }
    /// As a view does that is made with others: ``ComponentHost``.
    fileprivate func isGiven(_ options: OptionReader, _ names: Set<String>) throws {
        let new = try Options(from: options)
        if new != self.options { take(new) } else { hand(new) }
        agree(with: new, on: names)
    }
}

/// An app that says no (279 to 283). Every component of the pages that a hand can change, and an app that answers each callback with what is so: what was there before, or something that neither had said. It says that
/// inside of the callback, once the hand is off again, or by a binding. Afterwards the component is one that is made from what the app said, and the app was told of nothing that it said itself.
@MainActor @Suite struct A2UISaysNo {
    enum Way: CaseIterable { case atOnce, later, other, bound, boundToOther }

    /// The options that a callback changes, by the table that the renderer goes by.
    static func written(_ name: String) -> Set<String> {
        (Tables.shared.writes[name] ?? []).reduce(into: name == "now_playing" ? ["transport"] : []) { all, one in         // Its buttons are options in one of its own
            all.formUnion(one.options)
            if !one.optionNamedBy.isEmpty { all.formUnion(["start", "loop_from", "loop_to", "end"]) }
        }
    }

    /// What the option with its value is called.
    static func value(_ name: String) -> String { name == "calendar" ? "date" : "value" }

    /// One component on a stage, with an app.
    @MainActor final class App {
        let name: String
        let stage: Stage
        let beside: ButtonModel
        private(set) var one: Component!
        let options: [String: ArxValue], says: [String: ArxValue], way: Way
        private(set) var times = 0, again = 0, doneWithIt = 0
        private var isAnswering = false, hasAnswered = false
        private var stood: [Double] = []
        /// What whoever asked for it was told.
        var gave = Outcome.done

        init(_ name: String, _ options: [String: ArxValue], says: [String: ArxValue], _ way: Way) throws {
            (self.name, self.options, self.says, self.way) = (name, options, says, way)
            stage = Stage(metrics: Metrics(size: CGSize(width: 466, height: 466), shape: .round, animate: false, scale: 1), sleep: { _ in try await Task.sleep(for: .seconds(1_000_000)) }, clock: { .zero })
            beside = stage.add(ButtonModel(ButtonOptions(label: "Beside")))
            one = try Factory.add(name, options, to: stage) { [weak self] in self?.told($0) }
            if let carousel = one as? CarouselModel { for label in ["Hall", "Attic", "Yard"] { carousel.addPage(label) } }
            stood = (one as? any Bindable)?.standing ?? []
        }

        private func told(_ event: ArxEvent) {
            if hasAnswered, event.event == "on_done" { doneWithIt += 1 }
            times += 1
            if isAnswering { again += 1 }
            guard way == .atOnce || way == .other, !isAnswering else { return }
            // Saying the same is no answer to it: then somebody is done with it as ever
            if event.event == "on_change", !(event.arguments.first == says[A2UISaysNo.value(name)] || name == "unseen_field" && event.arguments.first == "" && says["entered"] == false) { hasAnswered = true }
            answer()
        }
        func answer() {
            guard !one.isGone else { return }
            isAnswering = true
            #expect(throws: Never.self) { try Factory.say(one, says, saying: A2UISaysNo.written(name), aid: Factory.Aid()) }
            isAnswering = false
        }
        /// What the views do between one thing and the next.
        func draw() {
            guard way == .bound || way == .boundToOther, !one.isGone, let one = one as? any Bindable else { return }
            isAnswering = true
            defer { isAnswering = false }
            let reader = OptionReader(values: says, path: "", owner: .init(name: name), stage: stage, told: nil), names = A2UISaysNo.written(name)
            for _ in 0..<3 {
                if way == .boundToOther, times > 0 { #expect(throws: Never.self) { try one.isGiven(reader, names) } } else if one.standing != stood { #expect(throws: Never.self) { try one.hears(reader, names) } }
                stood = one.standing
            }
        }
    }

    struct Try {
        let name: String
        let does: @MainActor (App) -> Void
    }

    /// What an app says that knows better than both: each option that a callback changes with something else in it.
    static func others(_ name: String, _ options: [String: ArxValue]) -> [String: ArxValue] {
        let texts: [String: ArxValue] = ["ipv4_field": "10.9.8.7", "ipv6_field": "fe80::7", "cidr_field": "10.9.0.0/16", "mask_field": "255.255.0.0", "mac_field": "02:00:00:00:00:07", "host_field": "nas.home.arpa", "color_field": "#336697",
            "channels": "#336697", "color_well": "#336697", "gradient_field": "#112233, #445566", "text_field": "Anna", "secret_field": "horse", "search_field": "Anna", "code_field": "8822", "hex_field": "010203040506", "date_field": "2026-11-05",
            "date_picker": "2027-03-17", "calendar": "2027-04-07", "date_range": "2026-11-05/2026-11-07", "time_field": "05:06:07"]
        var all = options
        for option in written(name) {
            switch options[option] {
            case .bool(let on): all[option] = .bool(!on)
            case .number(let number): all[option] = .number(number + (number < 2 ? 1 : -1))
            default: if let text = texts[name], option == "value" || option == "date" { all[option] = text }
            }
        }
        return all
    }

    /// All that a hand and others can do to it, each by itself.
    static func tries(_ like: App) -> [Try] {
        var all: [Try] = []
        for one in like.stage.registry.list() where one.id != "beside" {
            func add(_ name: String, _ operation: ArxOperation) { all.append(Try(name: "\(one.id) \(name)") { $0.gave = $0.stage.registry.operate(one.id, operation) }) }
            switch one.kind {
            case .range:
                for at in [0, 0.3, 1] { add("set \(at)", .set(one.min + (one.max - one.min) * at)) }
                add("nudge -1", .nudge(-1))
                add("nudge 1", .nudge(1))
            case .toggle: add("flip", .flip(on: !one.on))
            default:
                for item in one.items { add("choose \(item.id)", one.kind == .choice ? .choose(item.id) : .select(option: item.id)) }
                for list in ["choices", "items"] {
                    for (index, item) in (like.options[list]?.list ?? []).enumerated() { add("invoke with the number \(index)", .invoke(option: item["id"]?.text ?? Words.id(item["label"]?.text ?? item.text ?? ""))) }
                }
                for text in ["", "7", "2026-12-24", "#336698", "10.1.2.3", "fe80::1", "10.0.0.0/8", "Zoe", "12:34:56:78:9a:bc", "C#3", "255.255.0.0", "5:00", "color-2"] { add("invoke \(text)", .invoke(option: text)) }
                add("write 7", .write("7"))
                add("write none", .write(""))
            }
        }
        for stop in 0..<min(like.one.stops, 24) {
            func add(_ name: String, _ does: @escaping @MainActor (App) -> Void) { all.append(Try(name: "stop \(stop) \(name)", does: does)) }
            add("pressed") { $0.stage.focus($0.one, stop: stop); $0.stage.press() }
            add("tapped") { $0.stage.tap($0.one, stop: stop) }
            for steps in [1, -1, 2] { add("pressed, and another one of what opens by \(steps)") { $0.stage.focus($0.one, stop: stop); $0.stage.press(); $0.stage.turn(steps); $0.stage.press() } }
            for steps in [1, -2] {
                add("held and turned by \(steps)") { $0.stage.focus($0.one, stop: stop, hold: true); $0.stage.turn(steps) }
                add("held, the next part, and turned by \(steps)") { $0.stage.focus($0.one, stop: stop, hold: true); $0.stage.press(); if $0.stage.isHeld { $0.stage.turn(steps) } }
                add("turned while it is down by \(steps)") { $0.stage.focus($0.one, stop: stop); $0.stage.pressDown(); $0.stage.turn(steps); $0.stage.pressUp() }
            }
            if like.one is any Entering {
                for text in ["1", "a"] { add("typed \(text)") { $0.stage.focus($0.one, stop: stop, hold: true); ($0.one as? any Entering)?.enter(text) } }
                add("erased") { $0.stage.focus($0.one, stop: stop, hold: true); ($0.one as? any Entering)?.erase() }
                add("typed, and Enter") { $0.stage.focus($0.one, stop: stop, hold: true); ($0.one as? any Entering)?.enter("1"); $0.stage.enter() }
            }
            for to in [CGPoint(x: 0.9, y: 0.2), CGPoint(x: 0.1, y: 0.8), CGPoint(x: 0.7, y: 0.5)] {
                add("dragged to \(to.x), \(to.y)") { app in drag(app, stop, to: to) }
                add("dragged to \(to.x), \(to.y) and taken away") { app in drag(app, stop, to: to, meant: false) }
            }
        }
        return all
    }

    /// A finger on one place of it, in five steps, as the views tell of it. What an app says meanwhile waits.
    private static func drag(_ app: App, _ stop: Int, to: CGPoint, meant: Bool = true) {
        let one = app.one!, stage = app.stage
        stage.fingerCame(7, on: one)
        func go(_ step: (CGPoint) -> Void) {
            for index in 1...5 {
                step(CGPoint(x: 0.5 + (to.x - 0.5) * Double(index) / 5, y: 0.5 + (to.y - 0.5) * Double(index) / 5))
                app.draw()
            }
        }
        switch one {
        case let one as SliderModel: go { one.drag(from: 0.5, to: $0.x) }; one.dropped()
        case let one as FaderModel: go { one.drag(from: 0.5, to: $0.x) }; one.dropped()
        case let one as DialModel: go { one.drag(from: 0.5, to: $0.x) }; one.dropped()
        case let one as RangeSliderModel: go { one.drag(from: 0.5, to: $0.x) }; one.dragEnded()
        case let one as EnvelopeModel: go { one.drag(stop, to: $0) }; one.dragEnded()
        case let one as WaveformModel: go { one.drag(stop, to: $0.x) }; one.dragEnded()
        case let one as XyFieldModel: go { at in if one.drags() { one.reached(at.x, at.y) } }; one.dropped()
        case let one as PadModel: go { at in if one.drags() { one.byHand { one.reached(at.x, at.y) } } }; one.dragEnded()
        case let one as WheelModel: go { one.pulled(by: ($0.x - 0.5) * 5) }; one.dropped(meant: meant)
        case let one as ListModel: go { one.pulled(by: ($0.x - 0.5) * 5) }; one.dropped(meant: meant)
        case let one as ReorderListModel: go { one.drag(stop, over: Int($0.x * Double(max(1, one.items.count)))) }; one.drop()
        case let one as GradientFieldModel: go { at in if one.drags(stop) { one.byHand { one.move(stop, to: Float(at.x)) } } }; one.dragEnded()
        case let one as ColorPickerModel where one.isSquare: go { at in if one.drags() { one.reached(at.x, at.y) } }; one.dragEnded()
        case let one as TimePickerModel:
            let part = one.asked[stop % one.asked.count]
            go { one.pulled(part, by: ($0.x - 0.5) * 5) }
            one.dropped(part, meant: meant)
        case let one as PianoRollModel:
            guard let note = one.all.first, one.grab(.body, note.id) else { break }
            go { one.drag(quarters: ($0.x - 0.5) * 4, notes: Int(($0.y - 0.5) * 8)) }
            one.dropped(meant: meant)
        case let one as any CellDrawing:
            one.fingerCame(7, on: stop)
            app.draw()
            one.fingerWent(7, meant: meant)
        case let one as XyzSurfaceModel:
            one.fingerDown(SurfaceFinger(id: 7, x: 0.5, y: 0.5))
            go { one.fingerMove(SurfaceFinger(id: 7, x: $0.x, y: $0.y)) }
            one.fingerUp(7)
        case let one as any TrackDrawing:
            go { at in if one.drags(stop) { one.byHand { one.fingerHas(stop); one.put(stop, whole(at.x * Double(one.most(of: stop)))) } } }
            one.dragEnded()
        default: break
        }
        stage.fingerWent(7)
    }

    /// Options as the renderer has them, with every callback that there is.
    static func entry(_ name: String) throws -> [String: ArxValue] {
        let entry = try #require(A2UISet.longest[name]), runner = A2UIRunner(.object(["pictures": .array([.string("")])]))
        let body: Json = .object(["surfaceId": .string("main"), "catalogId": .string(try #require(Tables.shared.catalogs["arxenal"])), "components": .array(A2UIPages.Surfaced([entry]).made)])
        runner.renderer.receive(Json.object(["version": .string("1.0"), "createSurface": body]).written)
        #expect(runner.sent.isEmpty, "\(name) \(runner.sent)")
        let root = try #require(runner.renderer.entries(of: "main")?.first), one = root.component == name ? root : try #require(root.children?.first)
        guard case .object(var options) = Json.object(one.options).value else { return [:] }
        for key in ["learning", "disabled", "disabled_parts", "called"] { options[key] = nil }
        for property in Tables.shared.components[name]?.properties ?? [] where property.kind == .action { if let option = property.option, options[option] == nil { options[option] = true } }
        if let value = ["duration_field": 5400, "note_field": 61, "prefix_field": 22][name] { options["value"] = .number(Double(value)) }       // One that will do
        // A field that may have none has a place for it (291)
        if Tables.shared.components[name]?.properties.contains(where: { $0.option == "allow_empty" }) == true { (options["allow_empty"], options["required"]) = (true, nil) }
        if name == "unseen_field" { (options["entered"], options["value"]) = (true, "") }
        // What a list is without is said
        let said = written(name)
        for write in Tables.shared.writes[name] ?? [] where !write.into.isEmpty && said.contains(write.into) && options[write.into] == nil && !write.without.isEmpty { options[write.into] = .array(write.without.map { Json.object($0).value }) }
        return options
    }

    /// What it offers, what it reads out, and the places of the dial.
    static func seen(_ app: App) -> [String] { A2UISet.seen(app.stage) }

    private static var done = (components: 0, tries: 0, answers: 0)
    nonisolated static let names = Tables.shared.writes.keys.filter { $0 != "drawer" }.sorted()          // A drawer is gone once somebody went somewhere

    @Test(arguments: names) func anAppThatSaysNo(_ name: String) throws {
        if let only = A2UISet.only, !only.contains(name) { return }
        let options = try Self.entry(name)
        try look(name, options, better: Self.others(name, options), isLast: options["allow_empty"] == nil)
        guard options["allow_empty"] != nil else { return }
        // An app that says that there is none, or that it doesn't know it any more, and one that had either before
        let none = options.merging(name == "unseen_field" ? ["entered": false] : [Self.value(name): ""]) { $1 }, unknown = options.merging([name == "unseen_field" ? "entered" : Self.value(name): .null]) { $1 }
        try look(name, options, better: none, isLast: false)
        try look(name, options, better: unknown, isLast: false)
        try look(name, none, better: options, isLast: false)
        try look(name, unknown, better: none, isLast: true)
    }

    private func look(_ name: String, _ options: [String: ArxValue], better: [String: ArxValue], isLast: Bool) throws {
        let like = try App(name, options, says: options, .atOnce), tries = Self.tries(like)
        let made = try [options, better].map { Self.seen(try App(name, $0, says: $0, .later)) }
        var isTold = false, count = 0, answers = 0, looked = 0
        for one in tries {
            for way in Way.allCases {
                let isOther = way == .other || way == .boundToOther, app = try App(name, options, says: isOther ? better : options, way), here = "\(name), \(one.name), \(way)"
                one.does(app)
                app.draw()
                #expect(app.again == 0, "\(here) SAYS it was told what it said")
                (count, answers) = (count + 1, answers + app.times)
                guard app.times > 0 else { continue }
                isTold = true
                #expect(app.gave == .done, "\(here) SAYS it gave \(app.gave)")
                if way == .later { app.answer() }
                app.draw()
                // Enter, and a press on the last place, are a person who means what is there
                let isMeant = one.name.contains("Enter") || one.name.contains("what opens")
                if !isMeant {
                    app.stage.letGo()
                    app.stage.turn(to: app.beside)
                    #expect(app.doneWithIt == 0, "\(here) SAYS it was done with what the app had answered")
                }
                while app.stage.isCovered, app.stage.back() {}
                app.stage.letGo()
                app.stage.turn(to: app.beside)
                app.draw()
                let is_ = Self.seen(app), would = made[isOther ? 1 : 0]
                #if os(macOS)
                // And every pixel of it, where nothing is another that no app is told: which tool of a roll is on, and a picture that somebody looks at more closely. A colour that an app says is in whole numbers,
                // and no value that it says turns the knob of an endless dial
                looked += 1
                if A2UISet.isThorough || looked % 40 == 0, is_ == would, !one.name.contains("what opens"), !(name == "piano_roll" && one.name.contains("while it is down")), !(name == "color_picker" && isOther),
                   !(["dial", "mixer_strip"].contains(name) && one.name.contains("turned")) {
                    let made = try App(name, isOther ? better : options, says: options, .later)
                    made.stage.turn(to: made.beside)
                    try autoreleasepool {
                        let ours = A2UISet.Look(app.stage, [app.beside, app.one]), theirs = A2UISet.Look(made.stage, [made.beside, made.one])
                        defer { (ours.end(), theirs.end()) }
                        try ours.isLike(theirs, "\(here) LOOKS")
                    }
                }
                #endif
                if is_ != would { Issue.record("\(here) SAYS \(zip(is_, would).first { $0 != $1 }.map(A2UISet.apart) ?? "\(is_.count) things and not \(would.count)")") }
            }
        }
        #expect(isTold, "\(name) told nothing")
        Self.done = (Self.done.components + (isLast ? 1 : 0), Self.done.tries + count, Self.done.answers + answers)
        if isLast, Self.done.components == Self.names.count { print("An app that says no: \(Self.done.components) components, \(Self.done.tries) tries, \(Self.done.answers) callbacks answered") }
    }

    @Test func theyAreMany() { #expect(Self.names.count > 60) }
}
