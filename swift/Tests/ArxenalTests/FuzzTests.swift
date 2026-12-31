import Foundation
import ArxenalMath
import Testing
@testable import Arxenal

/// The same numbers for the same seed, so that whatever is found can be found again.
struct Dice: RandomNumberGenerator {
    private var state: UInt64
    init(_ seed: UInt64) { state = seed &* 0x9E37_79B9_7F4A_7C15 | 1 }
    mutating func next() -> UInt64 {
        state ^= state << 13
        state ^= state >> 7
        state ^= state << 17
        return state
    }
    mutating func below(_ count: Int) -> Int { count <= 0 ? 0 : Int(next() % UInt64(count)) }
    mutating func chance(_ percent: Int) -> Bool { below(100) < percent }
    mutating func one<T>(of all: [T]) -> T? { all.isEmpty ? nil : all[below(all.count)] }
}

/// A person with ten hands, other programs that say anything, and an app whose callbacks do whatever they like, on every page of the catalogue: so on every component.
///
/// It says the seed and the step of what it finds. `ARXENAL_FUZZ_SEEDS=200 swift test --filter FuzzTests` looks for longer, and
/// `ARXENAL_FUZZ_PAGE=house ARXENAL_FUZZ_SEED=32` does one of them again.
@MainActor final class Fuzz {
    let clock = SlowClock()
    let stage: Stage
    var dice: Dice
    private let name: String
    private let seed: UInt64
    private var step = 0
    private var log: [String] = []
    private var depth = 0
    /// The notes that began and didn't end yet, by who played them.
    private var notes: [String: Int] = [:]
    private var fingers: [Int: (one: Component, stop: Int)] = [:]
    private var isOver = false

    init(_ page: ArxValue, seed: UInt64) throws {
        (name, self.seed) = (page["name"]?.text ?? "", seed)
        dice = Dice(seed)
        stage = catalogueStage(clock)
        stage.dialTurnsOnly = seed % 4 == 1
        stage.keyboard = seed % 3 == 0 ? .arx : nil
        try Factory.page((page["options"]?.list ?? []).map(Self.asked), on: stage) { [weak self] in self?.heard($0) }
    }

    /// Those that say when a person is done with them are asked for it.
    private static let ends: Set<String> = ["ipv4_field", "ipv6_field", "cidr_field", "mac_field", "host_field", "port_field", "color_field", "color_well", "date_field", "date_picker", "calendar", "duration_field"]
    private static func asked(_ value: ArxValue) -> ArxValue {
        switch value {
        case .array(let all): return .array(all.map(asked))
        case .object(var all):
            all = all.mapValues(asked)
            if let name = all["component"]?.text, ends.contains(name) { all["on_done"] = true }
            return .object(all)
        default: return value
        }
    }

    private var here: String { "\(name), seed \(seed), step \(step): \(log.suffix(12).joined(separator: ", "))" }

    /// The app was called. Now and then it does something at once, before it returns.
    private func heard(_ event: ArxEvent) {
        for case .number(let number) in event.arguments { #expect(number.isFinite, "\(here) told \(event)") }
        if event.event == "on_note" {
            let note = "\(event.id) \(event.arguments.first?.number ?? -1)"
            notes[note, default: 0] += event.arguments.last == true ? 1 : -1
            #expect(notes[note] == 0 || notes[note] ?? 0 > 0, "\(here): \(note) ended without having begun")
        }
        // Nobody is done with what won't do, or with what isn't there any more
        if event.event == "on_done", Self.ends.contains(event.component) {
            let one = stage.component(event.id)
            #expect(one != nil && (one as? any TestedField)?.whyNot() == nil, "\(here): \(event.id) is done with \(event.arguments)")
        }
        // The same for what a finger plays or touches, and for what is held
        if ["on_start", "on_end", "on_hold"].contains(event.event), event.event != "on_start" || stage.component(event.id)?.data?.options["on_end"] == true {
            let begins = event.event == "on_start" || event.event == "on_hold" && event.arguments.last == true, places = event.arguments.dropLast().compactMap(\.text)
            let one = "\(event.id) \(event.arguments.first?["finger"]?.number ?? -1) \(places)"
            notes[one, default: 0] += begins ? 1 : -1
            #expect(notes[one] ?? 0 >= 0, "\(here): \(one) ended without having begun")
        }
        guard !isOver, depth < 3, dice.chance(35) else { return }
        depth += 1
        app()
        depth -= 1
    }

    private func note(_ what: String) { log.append(what) }
    private var some: Component? { dice.one(of: stage.all) }

    /// What an app does, whenever it likes.
    private func app() {
        switch dice.below(14) {
        case 0:
            guard let one = some else { return }
            note("remove \(one.id)")
            one.remove()
        case 1:
            guard let one = some else { return }
            note("disable \(one.id)")
            one.setEnabled(dice.chance(50), why: "Because")
        case 2:
            guard let one = some else { return }
            note("hide \(one.id)")
            one.setHidden(dice.chance(60))
        case 3:
            note("dialog")
            stage.dialog(DialogOptions(title: "Really?", buttons: [DialogButton(label: "Cancel", onPress: { [weak self] in self?.nested() }), DialogButton(label: "OK", onPress: { [weak self] in self?.nested() })],
                                       onClosed: { [weak self] in self?.nested() }))
        case 4:
            note("close")
            (stage.scopes.last?.overlay as? DialogModel)?.close()
        case 5:
            note("toast")
            stage.toast(ToastOptions(text: "Saved", action: dice.chance(50) ? "Undo" : "", onAction: { [weak self] in self?.nested() }, ms: dice.below(3000)))
        case 6:
            guard dice.chance(8) else { return }
            note("another page")
            stage.newPage()
            stage.scopes[0].roots.forEach { $0.remove() }
            _ = try? Factory.page([["component": "slider", "label": "Level", "on_change": true], ["component": "button", "label": "Next", "on_press": true]], on: stage) { [weak self] in self?.heard($0) }
        case 7, 8, 9: change()
        case 10:
            guard let one = some else { return }
            note("rename \(one.id)")
            one.setLabel(dice.one(of: ["", "A", String(repeating: "long ", count: 30), "\u{FC}ber"]) ?? "")
        case 11:
            guard let one = some else { return }
            note("learn \(one.id)")
            if dice.chance(50) { one.setLearning(true) } else { one.assign(to: "CC \(dice.below(128))") }
        case 12:
            guard let one = some else { return }
            let parts = ["hour", "second", "level", "mute", "pan", "on", "amount", "low", "x", "hue", "alpha", "monday", "attack", "sustain", "tempo", "cutoff"]
            note("part names of \(one.id)")
            one.setPartNames((0..<dice.below(4)).map { _ in PartName(part: dice.one(of: parts) ?? "", name: dice.chance(50) ? "Halten" : "", letter: dice.chance(50) ? "H" : "") })
            if let time = one as? TimePickerModel { time.setSecond(dice.chance(50) ? dice.below(99) : nil) }
        default:
            stage.metrics = Metrics(size: CGSize(width: [128, 300, 466][dice.below(3)], height: [64, 300, 466][dice.below(3)]), shape: dice.chance(50) ? .round : .rectangle)
        }
    }
    private func nested() {
        guard !isOver, depth < 3 else { return }
        depth += 1
        app()
        depth -= 1
    }

    /// Another value for one of the options of something that was made from data, sensible or not.
    private func change() {
        guard let one = some, let data = one.data, let options = try? Catalogue.components().first(where: { $0["name"]?.text == one.catalogueName })?["options"]?.list, let option = dice.one(of: options),
              let name = option["name"]?.text else { return }
        var value: ArxValue = switch option["type"]?.text {
        case "bool": .bool(dice.chance(50))
        case "float": .number([0, 1, -1, 50, 1e9, -1e9, .nan, .infinity, 0.3][dice.below(9)])
        case "int": .number([0, 1, -1, 3, 60, 127, 1000][dice.below(7)])
        case "string": .string(["", "A", "12", "10.0.0.1", "2026-12-29", String(repeating: "x", count: 200)][dice.below(6)])
        case "enum": dice.one(of: option["values"]?.list ?? []) ?? .null
        default: data.options[name] ?? .null
        }
        if option["nullable"] == true, dice.chance(20) { value = .null }        // Nobody knows it
        note("\(one.id).\(name) = \(json(value).prefix(30))")
        try? Factory.change(one, name, to: value)
    }

    /// Somebody else, who may be wrong about everything.
    private func others() {
        let all = stage.registry.list()
        guard let one = dice.chance(90) ? dice.one(of: all) : Affordance(id: "nobody", label: "", kind: .action) else { return }
        let item = dice.one(of: one.items)?.id
        let operation: ArxOperation = switch dice.below(13) {
        case 0: .invoke()
        case 1: .invoke(option: item ?? ["A", "a: at +1, note -40", "b c: length -9, velocity +200", "a b at 2", "note-1", "C3 1 1 90"][dice.below(6)])
        case 2: .set(dice.chance(20) ? .nan : Double(dice.below(200) - 50))
        case 3: .go(to: dice.below(400) - 100)
        case 4: .nudge(dice.below(9) - 4)
        case 5: .flip(on: [nil, true, false][dice.below(3)])
        case 6: .move(dice.below(2000) - 1000)
        case 7: .select(option: item)
        case 8: .focus(dice.below(300) - 2)
        case 12: .choose(item ?? "A")
        case 9: .write(["", "C#3 1 1", "10.0.0.1", "#fff", "12:30"][dice.below(5)])
        case 10: .confirm
        default: one.kind == .range ? .set(one.min + (one.max - one.min) * Double(dice.below(11)) / 10) : .invoke()
        }
        note("\(operation) of \(one.id)")
        stage.registry.operate(one.id, operation, in: dice.chance(90) ? nil : "old")
    }

    /// A finger: some hold on while others come.
    private func finger() {
        let number = dice.below(3)
        if let (one, stop) = fingers[number] {
            if dice.chance(50) { return drag(one, stop) }
            fingers[number] = nil
            let isMeant = dice.chance(85)
            note("finger \(number) up")
            stage.fingerWent(number)
            switch one {
            case let one as KeysModel: one.fingerWent(number, meant: isMeant)
            case let one as any CellDrawing: one.fingerWent(number, meant: isMeant)
            case is HoldToConfirmModel: if isMeant { stage.pressUp() } else { stage.takenAway(one) }
            case let one as SlideToConfirmModel: one.dropped(byHand: isMeant)
            case let one as PianoRollModel: one.dropped(meant: isMeant, around: dice.chance(50) ? one.all.map(\.id) : [])
            case let one as MpeKeysModel: one.lifted(number, meant: isMeant)
            case let one as XyzSurfaceModel: one.lifted(number, meant: isMeant)
            case let one as XyFieldModel: one.dropped()
            case let one as WheelModel: one.dropped(meant: isMeant)
            case let one as ListModel: one.dropped(meant: isMeant)
            case let one as SliderModel: one.dropped()
            case let one as FaderModel: one.dropped()
            default: one.dragEnded()
            }
            if isMeant, dice.chance(60) { stage.tap(one, stop: stop) }
        } else if let one = some {
            let stop = dice.below(max(1, one.stops))
            guard !fingers.values.contains(where: { $0.one === one }) || one is KeysModel || one is any CellDrawing || one is MpeKeysModel || one is XyzSurfaceModel else { return }
            fingers[number] = (one, stop)
            note("finger \(number) on \(one.id)/\(stop)")
            stage.fingerCame(number, on: one)
            switch one {
            case let one as KeysModel: one.fingerCame(number, at: Double(dice.below(100)) / 100, Double(dice.below(100)) / 100)
            case let one as any CellDrawing: one.fingerCame(number, on: stop)
            case is HoldToConfirmModel: stage.pushByHand(one)
            case let one as MpeKeysModel: one.fingerDown(touch(number))
            case let one as XyzSurfaceModel: one.fingerDown(touch(number))
            case let one as PianoRollModel:
                let grips: [PianoRollModel.Grip] = [.body, .start, .end, .velocity, .around, .view]
                if let note = dice.one(of: one.all), let grip = dice.one(of: grips) { _ = one.grab(grip, note.id) }
            default: break
            }
        }
    }

    /// Anywhere on it, and a little beside, as hard as may be.
    private func touch(_ number: Int) -> SurfaceFinger {
        SurfaceFinger(id: number, x: Double(dice.below(110) - 5) / 100, y: Double(dice.below(110) - 5) / 100, pressure: dice.chance(50) ? Double(dice.below(150)) / 100 : dice.chance(10) ? .nan : nil, speed: dice.chance(30) ? 0.5 : nil)
    }

    private func drag(_ one: Component, _ stop: Int) {
        let to = Double(dice.below(140) - 20) / 100
        note("drag \(one.id) to \(to)")
        switch one {
        case let one as KeysModel: one.fingerMoved(dice.below(3), to: to, 0.5)
        case let one as SliderModel: one.drag(from: 0.5, to: to)
        case let one as FaderModel: one.drag(from: 0.5, to: to)
        case let one as RangeSliderModel: one.drag(from: 0.5, to: to)
        case let one as SlideToConfirmModel: one.drag(to: to)
        case let one as EnvelopeModel: one.drag(stop, to: CGPoint(x: to, y: Double(dice.below(120)) / 100))
        case let one as WaveformModel: one.drag(stop, to: to)
        case let one as PianoRollModel: one.drag(quarters: to * 4, notes: dice.below(9) - 4, level: to)
        case let one as MpeKeysModel: one.fingerMove(touch(dice.below(3)))
        case let one as XyzSurfaceModel: one.fingerMove(touch(dice.below(3)))
        case let one as XyFieldModel: if one.drags() { one.reached(to, 1 - to) }
        case let one as WheelModel: one.pulled(by: to * 5)
        case let one as ListModel: one.pulled(by: to * 5)
        default: _ = one.drags(stop)
        }
    }

    private func person() async {
        switch dice.below(17) {
        case 0...4:
            let by = dice.below(9) - 4
            note("turn \(by)")
            stage.turn(by)
        case 5, 6:
            note("press")
            stage.press()
        case 7:
            note("down")
            stage.pressDown()
        case 8:
            note("up")
            stage.pressUp()
        case 9:
            note("back")
            _ = stage.back()
        case 10:
            note("beside")
            stage.tapBeside()
        case 11:
            let key = dice.one(of: Array("15aZ .:#-\u{7F}")) ?? "a"
            note("key \(key)")
            _ = stage.typed(key, isRepeated: dice.chance(20))
        case 12: _ = stage.tab(back: dice.chance(50))
        case 13: _ = stage.pasted(["10.0.0.1/24", "C4", "x", "#ff0000"][dice.below(4)])
        case 15:
            note("enter")
            if !stage.enter() { stage.press() }
        case 14:
            note("time")
            await clock.pass(.milliseconds(dice.below(1200)))
        default:
            guard let one = some, one.stops > 0 else { return }
            let stop = dice.below(one.stops)
            let isClick = dice.chance(30)
            note("\(isClick ? "click" : "tap") \(one.id)/\(stop)")
            if isClick { stage.click(one, stop: stop) } else { stage.tap(one, stop: stop) }
        }
    }

    /// What is always so, whatever happened.
    private func look() {
        let all = stage.registry.list(), ids = all.map(\.id)
        #expect(Set(ids).count == ids.count, "\(here): \(ids)")
        for one in all {
            #expect(!one.label.isEmpty && one.id.count <= 64, "\(here): \(one.id)")
            // A field shows also a value that won't do, and says why
            if one.kind == .range { #expect(one.value.isFinite && one.min.isFinite && one.max.isFinite && one.step.isFinite, "\(here): \(one.id)") }
            if one.kind == .range, !stage.all.contains(where: { $0 is any TestedField && one.id.hasPrefix($0.id + "-") }) { #expect(one.value >= one.min - 1e-6 && one.value <= one.max + 1e-6, "\(here): \(one.id) is \(one.value) of \(one.min)...\(one.max)") }
            if one.kind == .list || one.kind == .choice, let focused = one.focused { #expect(focused >= 0 && focused < max(1, one.total), "\(here): \(one.id)") }
        }
        if let one = stage.focused {
            #expect(one.stage === stage && stage.all.contains { $0 === one } && !one.isGone, "\(here): the dial is on \(one.id), which is gone")
            #expect(stage.focusedStop >= 0 && stage.focusedStop < max(1, one.stops), "\(here): the dial is on \(one.id)/\(stage.focusedStop) of \(one.stops)")
            if stage.isHeld { #expect(stage.reaches(one), "\(here): \(one.id) is held and can't be reached") }
        } else {
            #expect(!stage.isHeld, "\(here): nothing is held")
        }
        for one in stage.all { #expect(one.grip.map { $0.isLost || stage.reaches(one) } ?? true, "\(here): a finger still has \(one.id)") }
    }

    func run(_ steps: Int) async {
        for _ in 0..<steps {
            step += 1
            switch dice.below(20) {
            case 0...9: await person()
            case 10...14: finger()
            case 15...17: others()
            default: app()
            }
            look()
            if step % 20 == 0 {
                await clock.settle()
                let said = stage.registry.json(.init(app: "a")) + stage.all.map(\.reads).joined()
                #expect(said.firstRange(of: #/\b([nN]a[nN]|[iI]nf|[iI]nfinity)\b/#) == nil, "\(here)")
            }
        }
        // Whatever was played ends, also when all of it goes
        isOver = true
        stage.scopes.compactMap(\.overlay).forEach { $0.close() }
        stage.scopes[0].roots.forEach { $0.remove() }
        stage.notices.forEach { $0.remove() }
        await clock.pass(.seconds(10))
        #expect(notes.values.allSatisfy { $0 == 0 }, "\(name), seed \(seed): \(notes)")
        #expect(stage.focused == nil && !stage.isHeld && stage.registry.list().isEmpty, "\(name), seed \(seed)")
    }
}

@MainActor @Suite struct FuzzTests {
    nonisolated private static let pages: [ArxValue] = (try? Catalogue.pages()) ?? []
    nonisolated private static let environment = ProcessInfo.processInfo.environment
    nonisolated private static let seeds = UInt64(environment["ARXENAL_FUZZ_SEEDS"] ?? "") ?? 2
    /// Only one of them, to see again what it found.
    nonisolated private static let only = UInt64(environment["ARXENAL_FUZZ_SEED"] ?? "")

    @Test(arguments: pages.compactMap { $0["name"]?.text }) func anythingAtAll(_ name: String) async throws {
        let page = try #require(Self.pages.first { $0["name"]?.text == name })
        if let wanted = Self.environment["ARXENAL_FUZZ_PAGE"], wanted != name { return }
        for seed in Self.only.map({ $0...$0 }) ?? 1...Self.seeds { await (try Fuzz(page, seed: seed)).run(150) }
    }
}
