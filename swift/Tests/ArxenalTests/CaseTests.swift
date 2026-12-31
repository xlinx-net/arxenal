import Foundation
import ArxenalMath
import SwiftUI
import Testing
@testable import Arxenal

/// A clock that only goes when a test says so.
@MainActor final class SlowClock {
    private(set) var now = Duration.zero
    private var waiting: [(until: Duration, go: CheckedContinuation<Void, Never>)] = []

    func wait(_ time: Duration) async {
        let until = now + time
        await withCheckedContinuation { waiting.append((until, $0)) }
    }

    /// Lets everything run that doesn't wait for the clock.
    func settle() async { for _ in 0..<30 { await Task.yield() } }

    /// Time goes by, and whatever waits for a moment on the way runs at that moment.
    func pass(_ time: Duration) async {
        await settle()
        let end = now + time
        while let next = waiting.map(\.until).min(), next <= end {
            now = max(now, next)
            ring()
            for _ in 0..<4 { await Task.yield() }
        }
        now = end
        await settle()
    }

    /// Time goes by, and nothing runs meanwhile: the program is busy.
    func stall(_ time: Duration) async {
        now += time
        ring()
        await settle()
    }

    private func ring() {
        let due = waiting.filter { $0.until <= now }
        waiting.removeAll { $0.until <= now }
        due.forEach { $0.go.resume() }
    }
}

/// A stage as the C++ kit wrote the catalogue's files with: round, 466 by 466.
@MainActor func catalogueStage(_ clock: SlowClock = SlowClock()) -> Stage {
    Stage(metrics: Metrics(size: CGSize(width: 466, height: 466), shape: .round, scale: 1), sleep: { await clock.wait($0) }, clock: { clock.now })
}

extension ArxValue {
    /// The names in an object.
    var keys: [String] { if case .object(let all) = self { Array(all.keys) } else { list?.compactMap { $0["name"]?.text } ?? [] } }
}

/// Numbers with as many digits as those of the files, which are floats.
func shortened(_ value: ArxValue) -> ArxValue {
    switch value {
    case .number(let number): .number(tidy(number))
    case .array(let all): .array(all.map(shortened))
    case .object(let all): .object(all.mapValues(shortened))
    default: value
    }
}

/// As text, which says more when two aren't the same.
func json(_ value: ArxValue?) -> String {
    let value = value.map(shortened)
    let encoder = JSONEncoder()
    encoder.outputFormatting = [.sortedKeys, .withoutEscapingSlashes]
    return value.flatMap { try? encoder.encode($0) }.map { String(decoding: $0, as: UTF8.self) } ?? "nothing"
}

/// What isn't there, where `#require` can't be in another one.
func need<T>(_ value: T?) throws -> T {
    guard let value else { throw FactoryError.missing("\(T.self)") }
    return value
}

// MARK: - The stage

/// Does what cases/stage.json says, and tells how it is after that.
@MainActor final class StageRunner {
    struct Told: Equatable { var id: String, call: String, with: [ArxValue] }

    let clock = SlowClock()
    let stage: Stage
    private var told: [Told] = []
    private var keys: [String: String] = [:]
    private var answers: [ObjectIdentifier: [String]] = [:]
    private var dialogs: [String: [String]] = [:]
    /// What the app does as soon as it is called in this step.
    private var inside: ArxValue?
    /// What that finger came down on, which may be gone since then.
    private var isOn: String?
    /// What a finger still drags, and where that finger is on its way.
    private var pulling: [String: Double] = [:]
    /// The finger that is down now: where it is, in shares of what it came down on, and what its view does once it goes. `meant`: it lifted, and wasn't taken away. The view has this also when what it
    /// is on is gone.
    private struct Down {
        var id: String
        var at = CGPoint.zero
        var gone: @MainActor (_ meant: Bool) -> Void
    }
    private var down: Down?
    /// Tab holds a value at once here, so that its arrows change it (rule 12). The original's only goes there, and a case has that.
    private var isHeldByTab = false

    /// It comes up, or the system takes it, whatever is under it by now.
    private func end(meant: Bool) {
        let was = down
        (down, isOn, pulling) = (nil, nil, [:])
        stage.fingerWent(7)
        was?.gone(meant)
    }

    /// A finger on any place of a component, as its view tells of it.
    private func point(_ with: ArxValue) throws {
        func place(_ name: String) -> CGPoint? { (with[name]?.list?.compactMap(\.number)).flatMap { $0.count == 2 ? CGPoint(x: $0[0], y: $0[1]) : nil } }
        let one = try component(with["id"]), from = try #require(place("from")), to = place("to"), isMouse = with["mouse"] == true, theme = stage.theme
        let begin = down?.id == one.id ? down?.at ?? from : from
        if down == nil { stage.fingerCame(7, on: one, isMouse: isMouse) }
        /// Goes there in ten steps, if it goes anywhere.
        func go(_ step: (CGPoint) -> Void) {
            guard let to else { return }
            for index in 1...10 { step(CGPoint(x: begin.x + (to.x - begin.x) * Double(index) / 10, y: begin.y + (to.y - begin.y) * Double(index) / 10)) }
        }
        func tap(_ tapped: () -> Void) {
            end(meant: true)
            tapped()
        }
        switch one {
        case let one as DialModel:
            let size = Double(one.options.size)
            func at(_ place: CGPoint) -> CGPoint { CGPoint(x: place.x * size, y: place.y * size) }
            let isOn = DialShape(isRing: one.options.letsThrough && !one.options.endless).has(at(begin), in: CGSize(width: size, height: size)), start = DialFace.share(at: at(begin), size)
            guard to != nil, isOn, let start else { return tap { if isOn { one.tapped(at: start) } else { stage.tapBeside() } } }
            if down == nil { down = Down(id: one.id) { _ in one.dropped() } }
            go { if let there = DialFace.share(at: at($0), size), abs(there - one.fraction(one.value)) < 0.5 { one.drag(from: start, to: there) } }
        case let one as PadModel:
            let head = theme.size(Sizes.sliderHead), side = theme.size(Sizes.padSide), inset = theme.px(20)
            if down == nil { down = Down(id: one.id) { _ in one.dragEnded() } }
            go { place in
                if one.drags() { one.byHand { one.reached((place.x * side - inset) / (side - 2 * inset), 1 - (place.y * (head + side) - head - inset) / (side - 2 * inset)) } }
            }
        case let one as ReorderListModel:
            func row(_ place: CGPoint) -> Int { clamp(0, Int(place.y * Double(one.items.count)), one.items.count - 1) }
            if down == nil { down = Down(id: one.id) { _ in one.drop() } }
            let first = row(begin)
            go { one.drag(first, over: row($0)) }
        case let one as PianoRollModel:
            if down == nil, one.grab(.view) { down = Down(id: one.id, at: from) { one.dropped(meant: $0) } }
            let first = down?.at ?? from          // Its view counts from where it came down, also after it rested
            go { one.drag(quarters: ($0.x - first.x) * one.shown, notes: 0) }
            if with["stays"] == true { return }
        case let one as CardHandModel:
            let wide = 354.0, card = Double(one.options.size), spread = CardHandFace.Spread(isFan: one.options.fan, count: one.cards.count, card: card, wide: wide, room: theme.px(26), gap: theme.px(8))
            let head = theme.size(Sizes.sliderHead), at = CGPoint(x: from.x * wide, y: from.y * (head + spread.high + theme.px(6)) - head)
            let on = one.cards.indices.reversed().first { spread.isOn(at, spread.lies($0, up: one.markedStop == $0 ? 0.5 * spread.room : 0)) }
            return tap { if let on { stage.tap(one, stop: on) } else { stage.tapBeside() } }
        default: return tap { stage.tap(one) }
        }
        if with["stays"] == true { down?.at = to ?? from } else { end(meant: true) }
    }

    init(_ one: ArxValue) throws {
        stage = catalogueStage(clock)
        stage.dialTurnsOnly = one["stage"]?["dial_turns_only"] == true
        if let dial = one["stage"]?["dial"]?.text { stage.dial = try #require(DialKind(rawValue: dial)) }
        try put(one["options"])
    }

    /// The same in the options of whatever is in there.
    private static func meantInside(_ value: ArxValue) -> ArxValue {
        switch value {
        case .array(let all): .array(all.map(meantInside))
        case .object(let all): .object(all.mapValues(meantInside))
        default: meant(value)
        }
    }

    private func put(_ entries: ArxValue?) throws {
        _ = try Factory.page(entries.map(Self.meantInside)?.list ?? [], on: stage) { [weak self] event in self?.hear(event) }
        for case let dialog as DialogModel in stage.scopes.compactMap(\.overlay) { dialogs[dialog.id] = dialog.children.map(\.id) }
    }

    /// The answers of a dialog are buttons in C++, and call back themselves.
    private func hear(_ event: ArxEvent) {
        var one = Told(id: event.id, call: event.event, with: event.arguments)
        let path = event.event.split(separator: ".")
        if path.count == 3, path[0] == "buttons", let index = Int(path[1]), let ids = dialogs[event.id], ids.indices.contains(index) {
            one = Told(id: ids[index], call: String(path[2]), with: event.arguments)
        } else if path.count == 2, path[0] == "list" {         // What the list of a chooser calls
            one.call = String(path[1])
        }
        told.append(one)
        guard let what = inside else { return }
        inside = nil
        #expect(throws: Never.self) { try meanwhile(what) }
    }

    /// These words stand for the numbers.
    private static func meant(_ value: ArxValue) -> ArxValue { value == "nan" ? .number(.nan) : value == "infinity" ? .number(.infinity) : value }

    /// What an app does in the middle of being called, before its callback returns.
    private func meanwhile(_ what: ArxValue) throws {
        if let with = what["open"] { try put(with) }
        if let with = what["remove"] { try component(with).remove() }
        if let with = what["set"] { try Factory.change(component(with["id"]), try #require(with["option"]?.text), to: Self.meant(try need(with["to"]))) }
    }

    private func moment(_ with: ArxValue) -> Duration? { with["at"]?.number.map { .milliseconds($0) } }

    /// A finger on one place, as the views tell of it.
    private func finger(_ with: ArxValue) throws {
        let one = try component(with["id"]), stop = whole(with["stop"]?.number ?? 0), down = with["down"] == true
        if !down, let on = isOn, on != one.id { return stage.fingerWent(7) }           // It came down on something else, so it presses nothing here
        isOn = down ? one.id : nil
        self.down = down ? Down(id: one.id) { meant in (one as? any CellDrawing)?.fingerWent(7, meant: meant) } : nil
        if down { stage.fingerCame(7, on: one) } else { stage.fingerWent(7) }
        switch one {
        case is HoldToConfirmModel: if down { stage.pushByHand(one) } else { stage.pressUp() }
        case let keys as KeysModel:
            let box = keys.box(stop - keys.places.count)
            if down { keys.fingerCame(7, at: box.left + box.width / 2, box.isBlack ? 0.3 : 0.8) } else { keys.fingerWent(7, meant: true) }
        case let one as any CellDrawing: if down { one.fingerCame(7, on: stop) } else { one.fingerWent(7, meant: true) }
        case let one as any FieldDrawing & PlainText where !(one is TagFieldModel) && one.nonePlace != stop:         // As a tap on the line does
            if !down, !one.isTyping {
                stage.focus(one)
                one.startTyping(caret: Letters.count(one.typed))
            }
        case let one as HexFieldModel: if !down { one.tappedBeside(stop) }
        case let one as CodeFieldModel: if !down { one.tappedBeside(stop) }
        case let one as ColorPickerModel where one.isSquare: if !down { one.tapHolds { one.reached(0.5, 0.5) } }         // In the middle of it
        default: if !down { stage.tap(one, stop: stop) }
        }
    }

    /// A finger on the way of a slide or of a value.
    private func pull(_ one: Component, to share: Double, stays: Bool) throws {
        let from = pulling[one.id] ?? 0         // It comes down at the beginning, and goes on from where it is
        if down == nil { stage.fingerCame(7, on: one) }
        pulling[one.id] = stays ? share : nil
        down = stays ? Down(id: one.id) { meant in
            (one as? SlideToConfirmModel)?.dropped(byHand: meant)
            (one as? SliderModel)?.dropped()
            (one as? RangeSliderModel)?.dragEnded()
        } : nil
        defer { if !stays { stage.fingerWent(7) } }
        switch one {
        case let one as SlideToConfirmModel:
            one.drag(to: share)
            if !stays { one.dropped(byHand: true) }
        case let one as SliderModel:
            for step in 1...10 { one.drag(from: 0, to: from + (share - from) * Double(step) / 10) }
            if !stays { one.dropped() }
        case let one as RangeSliderModel:
            for step in 1...10 { one.drag(from: 0, to: from + (share - from) * Double(step) / 10) }
            if !stays { one.dragEnded() }
        default: Issue.record("Nobody knows how to pull \(one.id)")
        }
    }

    private func component(_ id: ArxValue?) throws -> Component { try #require(id?.text.flatMap { stage.component($0) }, "\(String(describing: id))") }

    /// Where an operation led.
    private var led: ArxValue = [:]

    /// What `operate` or the dial's back answered.
    private func act(_ what: ArxValue) async throws -> ArxValue? {
        guard case .object(let all) = what, let (name, with) = all.first else { return nil }
        switch name {
        case "turn": stage.turn(try #require(with.number.flatMap { Int(exactly: $0) }))
        case "press": stage.press()
        case "press_down": stage.pressDown(at: moment(with))
        case "press_up": stage.pressUp(at: moment(with))
        case "stall": await clock.stall(.milliseconds(try #require(with.number)))
        case "tab": for _ in 0..<whole(try #require(with.number)) { #expect(stage.tab()) }
        case "return":
            if stage.enter() { break }
            stage.pressDown()
            stage.pressUp()
        case "finger": try finger(with)
        case "pull": try pull(component(with["id"]), to: try #require(with["to"]?.number), stays: with["stays"] == true)
        case "drag":
            let one = try #require(try component(with["id"]) as? SlideToConfirmModel)
            for share in with["through"]?.list?.compactMap(\.number) ?? [] { one.drag(to: share) }
            one.dropped(byHand: true)
        case "rows":
            let one = try component(with["id"]), rows = try #require(with["rows"]?.number)
            for step in 1...2 { (one as? WheelModel)?.pulled(by: rows * Double(step) / 2); (one as? ListModel)?.pulled(by: rows * Double(step) / 2) }
            await clock.pass(.milliseconds(with["rests"]?.number ?? 0))
            (one as? WheelModel)?.dropped(meant: true)
            (one as? ListModel)?.dropped(meant: true)
        case "type": for letter in Letters.all(try #require(with.text)) { try field().enter(letter) }
        case "backspace": for _ in 0..<whole(try #require(with.number)) { try field().erase() }
        case "paste": try field().paste(try #require(with.text))
        case "call": try call(component(with["id"]), try #require(with["method"]?.text), with["with"]?.list ?? [])
        case "back": return .bool(stage.back())
        case "tap": stage.tapBeside()
        case "point": try point(with)
        case "lift": end(meant: true)
        case "lost": end(meant: false)
        case "click": stage.click(try component(with["id"]), stop: whole(with["stop"]?.number ?? 0))
        case "slide_off":
            let one = try component(with["id"])         // The finger is somewhere else when it lifts, so nothing says that it tapped
            stage.fingerCame(7, on: one)
            stage.fingerWent(7)
        case "way":
            let one = try #require(try component(with["id"]) as? FaderModel), from = try #require(with["from"]?.number), to = try #require(with["to"]?.number)
            // The first tenth only says that it drags, and doesn't tap: there as here, where a view waits for some points
            var last = from
            for (leg, next) in ((with["over"]?.list?.compactMap(\.number) ?? []) + [to]).enumerated() {
                for step in (leg == 0 ? 2 : 1)...10 { one.drag(from: from, to: last + (next - last) * Double(step) / 10) }
                last = next
            }
            one.dropped()
        case "touch":
            let finger = SurfaceFinger(id: whole(try #require(with["finger"]?.number)), x: with["x"]?.number ?? 0, y: with["y"]?.number ?? 0, pressure: with["pressure"]?.number, speed: with["speed"]?.number)
            switch (try component(with["id"]), with["is"]) {
            case (let one as MpeKeysModel, "down"): one.fingerDown(finger)
            case (let one as MpeKeysModel, "move"): one.fingerMove(finger)
            case (let one as MpeKeysModel, _): one.fingerUp(finger.id, speed: finger.speed)
            case (let one as XyzSurfaceModel, "down"): one.fingerDown(finger)
            case (let one as XyzSurfaceModel, "move"): one.fingerMove(finger)
            case (let one as XyzSurfaceModel, _): one.fingerUp(finger.id, speed: finger.speed)
            default: Issue.record("Nobody knows how to touch it")
            }
        case "wait": await clock.pass(.milliseconds(try #require(with.number)))
        case "set":
            var options = [try #require(with["option"]?.text): Self.meant(try need(with["to"]))]
            if case .object(let also) = with["also"] { options.merge(also) { $1 } }
            try Factory.change(component(with["id"]), options)
        case "remove": try component(with).remove()
        case "open": try put(with)
        case "add":
            let page = try component(with["to"])
            for case .object(var entry) in try #require(with["entries"]?.list) {
                let name = try #require(entry.removeValue(forKey: "component")?.text)
                try Factory.add(name, entry, to: stage, in: page) { [weak self] in self?.hear($0) }
            }
        case "page":
            stage.newPage()
            stage.scopes[0].roots.forEach { $0.remove() }
            try put(with)
        case "remember_key": keys[try #require(with.text)] = stage.registry.key
        case "operate":
            guard case .object(var operation) = with else { return nil }
            if let key = operation["key"]?.text { operation["key"] = .string(try #require(keys[key])) }
            let answer = stage.registry.answer(.object(operation))
            led = ArxValue.object([:].merging(answer.at.map { ["at": ArxValue($0)] } ?? [:]) { $1 }.merging(answer.mark.map { ["mark": $0.data] } ?? [:]) { $1 })
            return .string(answer.outcome.name)
        default: Issue.record("Nobody knows how to do \(name)")
        }
        return nil
    }

    /// What a real keyboard is for in this step: the field that `into` names, wherever the dial is (313).
    private func field() throws -> any Entering { try #require(try component(into) as? any Entering) }
    private var into: ArxValue?

    /// The app calls a method.
    private func call(_ one: Component, _ method: String, _ with: [ArxValue]) throws {
        switch (one, method) {
        case (let log as LogViewModel, "add"): log.add(try #require(with.first?.text))
        case (let pad as PinPadModel, "wrong"): pad.wrong()
        case (let pad as PinPadModel, "right"): pad.right()
        case (let pad as PinPadModel, "unlock"): pad.unlock()
        case (let pad as PadModel, "nudge"): pad.nudge(x: whole(try #require(with.first?.number)), y: whole(try #require(with.last?.number)))
        case (let cell as CellModel, "nudge"): cell.nudge(whole(try #require(with.first?.number)))
        case (let slider as SliderModel, "reset"): slider.reset()
        case (let fader as FaderModel, "reset"): fader.reset()
        case (let number as NumberModel, "reset"): number.reset()
        case (let one as ToggleModel, "reset"): one.reset()
        case (let one as SegmentedModel, "reset"): one.reset()
        case (let one as WheelModel, "reset"): one.reset()
        case (let cell as CellModel, "set"): cell.set(on: with[0] == true, amount: try #require(with[1].number))
        case (let pad as PadModel, "set"): pad.set(x: try #require(with[0].number), y: try #require(with[1].number))
        case (let cell as CellModel, "use_hold"): cell.useHold()
        case (let cell as CellModel, "reset_amount"): cell.resetAmount()
        case (let field as XyFieldModel, "choose"): #expect(field.choose(x: with[0].text ?? "", y: with[1].text ?? "") == (with[0] != with[1]))
        case (let field as XyFieldModel, "nudge"): field.nudge(x: whole(try #require(with[0].number)), y: whole(try #require(with[1].number)))
        case (let surface as XyzSurfaceModel, "light"): #expect(surface.light(with[0].text ?? "", with[1] == true))
        case (let roll as PianoRollModel, "set_view"): roll.setView(zoom: try #require(with[0].number), view: try #require(with[1].number), zoomNotes: try #require(with[2].number), viewNotes: whole(try #require(with[3].number)))
        case (let pile as CardPileModel, "set"): pile.set(whole(try #require(with[0].number)), top: with[1].text ?? "", faceUp: with[2] == true)
        case (let card as PlayingCardModel, "set_card"): card.setCard(with[0].text ?? "", faceUp: with[1] == true)
        case (let transport as TransportModel, "tap"): transport.tap(at: whole(try #require(with.first?.number)))
        case (let clips as ClipGridModel, "set_state"): #expect(clips.setState(track: with[0].text ?? "", scene: with[1].text ?? "", try #require(ClipState(rawValue: with[2].text ?? ""))))
        case (let wave as WaveformModel, "set_mark"): #expect(wave.setMark(with[0].text ?? "", try #require(with[1].number)))
        case (let transport as TransportModel, "set_tempo"): transport.setTempo(try #require(with.first?.number))
        case (let one as EnvelopeModel, "set"): #expect(one.set(with[0].text ?? "", time: with[1].number, level: with[2].number))
        case (let one as EnvelopeModel, "reset"): one.reset()
        case (let one as RangeSliderModel, "set"): one.set(low: try #require(with[0].number), high: try #require(with[1].number))
        case (let strip as MixerStripModel, "set_mute"): strip.setMute(with.first == true)
        case (let strip as MixerStripModel, "set_clip"): strip.setClip(left: with.first == true, right: with.last == true)
        case (let meter as StereoMeterModel, "set_clip"): meter.setClip(left: with.first == true, right: with.last == true)
        case (let strip as MixerStripModel, "control_at"): strip.controlAt(with.first?.number)
        case (let roll as PianoRollModel, "set_snap"): roll.setSnap(try #require(with.first?.number))
        case (let one as UnseenFieldModel, "was_taken"): one.wasTaken(mark: with.first?.text ?? "")
        case (let field as any TestedField, "set_unknown"): field.setUnknown()
        case (let field as any TestedField, "clear"): field.clear()
        // In all cases it is a day beyond an end, and nothing changes
        case (let calendar as CalendarModel, "set"): #expect(!calendar.set(try #require(with.first?.text.flatMap { ArxDate($0) })))
        case (_, "assign"): one.assign(to: try #require(with.first?.text))
        default: Issue.record("Nobody knows how to call \(method)")
        }
    }

    func run(_ steps: [ArxValue], _ name: String) async throws {
        var key = stage.registry.key
        // Which of a list are chosen is said in the cases that are about that
        let hasChosen = steps.contains { $0["offers"]?.list?.contains { $0["chosen"] != nil } == true }
        for (index, step) in steps.enumerated() {
            let here = "\(name), step \(index): \(json(step["do"]))"
            told = []
            (inside, led, into) = (step["inside"], [:], step["into"])
            let before = stage.registry.seq
            var gave: ArxValue?
            if let what = step["do"] { gave = try await act(what) }
            await clock.settle()
            #expect(gave == step["gives"] || step["gives"] == nil, "\(here) gives")
            let focus = stage.focused.map { ArxValue.object(["id": .string($0.id), "stop": .number(Double(stage.focusedStop)), "shown": .bool(stage.showsFocus)]) }
            #expect(json(focus ?? .null) == json(step["focus"]), "\(here) focus")
            if step["do"]?["tab"] != nil, stage.isHeld { isHeldByTab = true }
            if !stage.isHeld || step["held"] == true { isHeldByTab = false }
            #expect(ArxValue.bool(stage.isHeld) == step["held"] || isHeldByTab, "\(here) held")
            if let marked = step["marked"] { #expect(ArxValue.bool(stage.marksFocus) == marked, "\(here) marked") }
            let marks = stage.all.compactMap { one in one.partMarked.map { (one.id, ArxValue.object(["part": .string($0.part), "held": .bool($0.held)])) } }
            #expect(json(.object(Dictionary(uniqueKeysWithValues: marks))) == json(step["marks"] ?? [:]), "\(here) marks")
            // How far it is on the ways between two places comes of whole pixels there
            let isTouch = ["touch", "way"].contains { step["do"]?[$0] != nil } || told.contains { $0.with.first?["finger"] != nil }
            var wanted = step["told"]?.list?.map { Told(id: $0["id"]?.text ?? "", call: $0["call"]?.text ?? "", with: $0["with"]?.list ?? []) } ?? []
            // How wide the notes of a roll are drawn is up to each platform
            let isLook = told.contains { $0.call == "on_view" }
            if step["do"]?["pull"] != nil || step["do"]?["point"]?["to"] != nil { (told, wanted) = (told.suffix(1), wanted.suffix(1)) }       // Of what is told on its way only the last counts
            #expect(inside == nil, "\(here): nobody was called")
            #expect(led == step["led_to"] ?? [:], "\(here) led to \(led)")
            if let noticed = step["noticed"] { #expect(.bool(stage.registry.seq != before) == noticed, "\(here) noticed") }
            let knobs = stage.all.compactMap { ($0 as? DialModel).flatMap { $0.options.endless && $0.parent == nil ? ($0.id, ArxValue.number($0.knob)) : nil } }
            if !knobs.isEmpty { #expect(json(.object(Dictionary(uniqueKeysWithValues: knobs))) == json(step["places"]), "\(here) places") }
            #expect(told.map(\.id) == wanted.map(\.id) && told.map(\.call) == wanted.map(\.call) && Self.alike(.array(told.flatMap(\.with)), .array(wanted.flatMap(\.with)), isLook ? 0.25 : isTouch ? 0.02 : nil), "\(here) told \(told)")
            let refused = stage.all.compactMap { one in (one as? any Refusing)?.refused.map { (one.id, ArxValue.string($0.id)) } }
            #expect(json(.object(Dictionary(uniqueKeysWithValues: refused))) == json(step["refused"] ?? [:]), "\(here) refused")
            #expect((stage.registry.key != key) == (step["another_key"] == true), "\(here) another key")
            key = stage.registry.key
            #expect(stage.registry.entered == step["entered"]?.text ?? "", "\(here) entered")
            #expect(json(.array(stage.registry.list().map { Self.offer($0, withChosen: hasChosen) })) == json(step["offers"]), "\(here) offers \(json(.array(stage.registry.list().map { Self.offer($0, withChosen: hasChosen) }))) FOR \(json(step["offers"]))")
        }
    }

    /// The same, but for the last digit of a number: the recorder has less of them.
    static func alike(_ a: ArxValue, _ b: ArxValue, _ apart: Double? = nil) -> Bool {
        switch (a, b) {
        // What a finger did is compared to a share of the way, and a bend to a twentieth of a semitone
        case (.number(let a), .number(let b)): a == b || abs(a - b) <= max(1e-6 * max(abs(a), abs(b)), a.rounded() == a && b.rounded() == b ? 0 : apart ?? 0)
        case (.array(let a), .array(let b)): a.count == b.count && zip(a, b).allSatisfy { alike($0, $1, apart) }
        case (.object(let a), .object(let b)): a.count == b.count && a.allSatisfy { name, value in b[name].map { alike(value, $0, name == "bend" ? 0.05 : apart) } ?? false }
        default: a == b
        }
    }

    /// What matters of an affordance, as the cases have it. `chosen` is in those that are about that.
    static func offer(_ one: Affordance) -> ArxValue { offer(one, withChosen: false) }
    static func offer(_ one: Affordance, withChosen: Bool) -> ArxValue {
        var all: [String: ArxValue] = ["id": .string(one.id), "kind": .string(one.kind.rawValue), "label": .string(one.label)]
        if !one.enabled { all["enabled"] = false }
        if !one.whyDisabled.isEmpty { all["why"] = .string(one.whyDisabled) }
        if let why = one.whyNot { all["why_not"] = .string(why.id) }
        if one.changed { all["changed"] = true }
        if !one.now.isEmpty { all["now"] = .string(one.now) }
        if let confirm = one.confirm { all["confirm"] = .string(confirm.rawValue) }
        if !one.readFirst.isEmpty { all["read_first"] = .string(one.readFirst) }
        if one.learning { all["learning"] = true }
        if !one.assigned.isEmpty { all["assigned"] = .string(one.assigned) }
        if one.held { all["held"] = true }
        if one.passing { all["passing"] = true }
        switch one.kind {
        case .action: break
        case .toggle:
            all["on"] = one.isKnown ? .bool(one.on) : .null
            if let standard = one.standardOn { all["default"] = .bool(standard) }
        case .range:
            (all["value"], all["min"], all["max"]) = (one.isKnown ? .number(one.value) : .null, .number(one.min), .number(one.max))
            if let steps = one.steps { (all["steps"], all["at"]) = (ArxValue(steps), one.at.map { ArxValue($0) } ?? .null) }
            if let standard = one.standard { all["default"] = .number(standard) }
            if let says = one.says { all["says"] = .string(says) }
            if let control = one.control { all["control"] = .number(control) }
            if one.mustReach { all["takes_hold"] = "pickup" }
        case .reading:
            all["value"] = !one.isKnown ? .null : one.text.isEmpty ? .number(one.value) : .string(one.text)
            if !one.unit.isEmpty { all["unit"] = .string(one.unit) }
        case .choice:
            all["items"] = .array(one.items.map { .string($0.id) })
            if let set = one.items.first(where: \.chosen) { all["selected"] = .string(set.id) }
            if !one.standardItem.isEmpty { all["default"] = .string(one.standardItem) }
            all["focused"] = one.focused.map { .number(Double($0)) } ?? .null
        case .list:
            all["items"] = .array(one.items.map { .string($0.id) })
            if withChosen, one.items.contains(where: \.chosen) { all["chosen"] = .array(one.items.filter(\.chosen).map { .string($0.id) }) }
            all["focused"] = one.focused.map { .number(Double($0)) } ?? .null
        }
        return .object(all)
    }
}

@MainActor @Suite struct StageCases {
    nonisolated static let all: [ArxValue] = (try? Catalogue.read("../catalogue/cases/stage.json"))?["cases"]?.list ?? []

    @Test func theyAreThere() { #expect(Self.all.count == 264) }

    @Test(arguments: all.compactMap { $0["name"]?.text }) func stageCase(_ name: String) async throws {
        let one = try #require(Self.all.first { $0["name"]?.text == name })
        try await StageRunner(one).run(try #require(one["steps"]?.list), one["name"]?.text ?? "")
    }
}

// MARK: - Pages

@MainActor @Suite struct PageCases {
    nonisolated static let all: [ArxValue] = (try? Catalogue.pages()) ?? []

    @Test func theyAreThere() { #expect(Self.all.count == 70) }

    /// Without what counts up, which is up to each platform.
    private func comparable(_ document: ArxValue?) -> ArxValue? {
        guard case .object(var all) = document else { return nil }
        all["seq"] = nil
        all["contexts"] = .array((all["contexts"]?.list ?? []).map { context in
            guard case .object(var one) = context else { return context }
            one["key"] = one["key"]?.text.map { .string(String($0.prefix { $0 != "#" })) }
            return .object(one)
        })
        return .object(all)
    }

    @Test(arguments: all.compactMap { $0["name"]?.text }) func page(_ name: String) throws {
        let page = try #require(Self.all.first { $0["name"]?.text == name }), stage = catalogueStage()
        try Factory.page(try #require(page["options"]?.list), on: stage)
        for step in page["after"]?.list ?? [] {
            if let operation = step["operate"] { #expect(stage.registry.operate(operation).name == step["gives"]?.text, "\(name)") }
            if let call = step["call"] {
                let one = try #require(call["id"]?.text.flatMap { stage.component($0) })
                #expect(call["method"] == "type")
                if let text = one as? TextFieldModel { text.type() } else { try #require(one as? SecretFieldModel).type() }
            }
        }
        let title = page["affordances"]?["title"]?.text ?? "", groups = try (page["groups"]?.list ?? []).map { one in
            guard case .object(let has) = one["has"] else { throw FactoryError.missing("has") }
            return PageSection(id: one["id"]?.text ?? "", label: one["label"]?.text ?? "", has: has.compactMapValues(\.text))
        }
        #expect(json(comparable(stage.registry.document(.init(app: name, title: title, groups: groups)))) == json(comparable(page["affordances"])), "\(name)")
        #expect(json(.object(stage.registry.more.mapValues { .object($0) })) == json(page["more"]), "\(name) more")
        let reads = stage.all.filter { !$0.reads.isEmpty && !($0.parent is MixerStripModel) }.map { ($0.id, ArxValue.string($0.reads)) }
        #expect(json(.object(Dictionary(uniqueKeysWithValues: reads))) == json(page["reads"] ?? [:]), "\(name) reads")
        try dial(page["dial"], on: stage, name)
    }

    /// Where turning goes, from the first to the last.
    private func dial(_ wanted: ArxValue?, on stage: Stage, _ name: String) throws {
        func here() -> String? { stage.focused.map { "\($0.id)/\(stage.focusedStop + 1)" } }
        #expect(here() == wanted?["starts_at"]?.text, "\(name) starts")
        if let held = wanted?["held"] { #expect(held == .bool(stage.isHeld), "\(name) held") }
        stage.letGo()
        if stage.focused == nil { stage.press() }
        for _ in 0..<300 where !stage.isHeld { stage.turn(-1) }
        var stops: [String] = []
        while let now = here(), now != stops.last {
            stops.append(now)
            if !stage.isHeld { stage.turn(1) }      // Held, it is the only one, which a turn takes at once
        }
        #expect(stops == wanted?["stops"]?.list?.compactMap(\.text), "\(name)")
    }

    @Test func everyComponentIsOnOne() throws {
        func names(_ value: ArxValue) -> [String] {
            switch value {
            case .array(let all): all.flatMap(names)
            case .object(let all): (all["component"]?.text.map { [$0] } ?? []) + all.values.flatMap(names)
            default: []
            }
        }
        #expect(Set(Self.all.compactMap { $0["options"] }.flatMap(names)) == Set(Factory.names))
    }
}

// MARK: - Components with rules

/// How the cases of a component are told to its model: they have all values as texts.
@MainActor struct Subject {
    let model: Component
    let set: (String) -> Bool
    let value: () -> String
    let whyNot: (String) -> Reason?
    /// The name of the option that has its value.
    let option: String

    /// `data` is `with` in a file, and `told` hears the callbacks.
    init(_ name: String, _ data: [String: ArxValue], told: @escaping @MainActor (ArxEvent) -> Void = { _ in }) throws {
        let model = try Factory.make(name, data, told: told)
        self.model = model
        option = "value"
        switch model {
        case let one as Ipv4FieldModel: (set, value, whyNot) = ({ one.setValue($0) }, { one.value }, one.whyNot(_:))
        case let one as Ipv6FieldModel: (set, value, whyNot) = ({ one.setValue($0) }, { one.value }, one.whyNot(_:))
        case let one as PrefixFieldModel: (set, value, whyNot) = ({ one.setText($0) }, { one.value?.description ?? "" }, one.whyNot(_:))
        case let one as MaskFieldModel: (set, value, whyNot) = ({ one.setValue($0) }, { one.value }, one.whyNot(_:))
        case let one as CidrFieldModel: (set, value, whyNot) = ({ one.setValue($0) }, { one.value }, one.whyNot(_:))
        case let one as PortFieldModel: (set, value, whyNot) = ({ one.setText($0) }, { one.value?.description ?? "" }, one.whyNot(_:))
        case let one as MacFieldModel: (set, value, whyNot) = ({ one.setValue($0) }, { one.value }, one.whyNot(_:))
        case let one as HostFieldModel: (set, value, whyNot) = ({ one.setValue($0) }, { one.value }, one.whyNot(_:))
        case let one as ColorFieldModel: (set, value, whyNot) = ({ one.setValue($0) }, { one.value }, one.whyNot(_:))
        case let one as HexFieldModel: (set, value, whyNot) = ({ one.setValue($0) }, { one.value }, one.whyNot(_:))
        case let one as CodeFieldModel: (set, value, whyNot) = ({ one.setValue($0) }, { one.value }, one.whyNot(_:))
        case let one as NoteFieldModel: (set, value, whyNot) = ({ one.put($0) }, { one.value?.description ?? "" }, one.whyNot(_:))
        case let one as TextFieldModel: (set, value, whyNot) = ({ one.setValue($0) }, { one.value }, one.whyNot(_:))
        case let one as SearchFieldModel: (set, value, whyNot) = ({ one.setValue($0) }, { one.value }, one.whyNot(_:))
        case let one as DateFieldModel: (set, value, whyNot) = ({ one.setValue($0) }, { one.value }, one.whyNot(_:))
        case let one as TimeFieldModel: (set, value, whyNot) = ({ one.setValue($0) }, { one.value }, one.whyNot(_:))
        case let one as DateRangeModel: (set, value, whyNot) = ({ one.setValue($0) }, { one.value }, one.whyNot(_:))
        case let one as DurationFieldModel:         // A text, as others set it
            (set, value, whyNot) = ({ text in
                guard one.whyNot(text) == nil else { return false }
                one.hold(text)
                return true
            }, { one.value?.description ?? "" }, one.whyNot(_:))
        case let one as GradientFieldModel: (set, value, whyNot) = ({ one.setValue($0) }, { one.value }, one.whyNot(_:))
        case let one as SecretFieldModel: (set, value, whyNot) = ({ one.setValue($0) }, { one.value }, one.whyNot(_:))
        case let one as ChannelsModel: (set, value, whyNot) = ({ one.setValue($0) }, { one.value }, one.whyNot(_:))
        case let one as ColorWellModel: (set, value, whyNot) = ({ one.setValue($0) }, { one.value }, one.whyNot(_:))
        case let one as SwatchesModel: (set, value, whyNot) = ({ one.choose($0) }, { one.value }, one.whyNot(_:))
        case let one as AlphaSliderModel:
            (set, value, whyNot) = ({
                guard one.whyNot($0) == nil, let percent = Int($0.replacing("%", with: "")) else { return false }
                one.setValue(percent)
                return true
            }, { String(one.value) }, one.whyNot(_:))
        case let one as ColorPickerModel:
            (set, value, whyNot) = ({
                guard let read = RGBA.read($0) else { return false }
                one.setRGBA(read.color.value)
                return true
            }, { RGBA(one.rgba).rgbaText }, { _ in nil })
        default: throw FactoryError.unknownComponent(name)
        }
    }

    /// The app says that this is in it now, whether it is a value or not.
    func say(_ text: String) throws {
        if let one = model as? NoteFieldModel, Int(text) == nil { one.holdValue(text); return }
        if let one = model as? DurationFieldModel, Int(text) == nil { one.holdValue(text); return }       // Its option is a number
        try Factory.change(model, option, to: model is PrefixFieldModel || model is PortFieldModel || model is DurationFieldModel || model is NoteFieldModel ? text.isEmpty ? "" : .number(Double(text) ?? .nan) : .string(text))
    }

    /// What is in it, also if it isn't whole.
    var has: String { (model as? CodeFieldModel)?.entered ?? value() }
    var field: (any TestedField)? { model as? any TestedField }

    /// How a value looks: for some with what it is written as on the screen, and for texts as others see them.
    var shown: String {
        switch model {
        case let one as PrefixFieldModel: one.written
        case let one as NoteFieldModel: one.text
        case is CodeFieldModel, is SecretFieldModel: model.affordances[0].label
        case let one as AlphaSliderModel: one.words
        case let one as DurationFieldModel: one.said
        default: value()
        }
    }
}

/// What the cases need of any field, whatever its options are.
@MainActor protocol TestedField: Entering {
    var refused: Reason? { get }
    var aside: String { get }
    func whyNot() -> Reason?
    func setUnknown()
    func clear()
}
extension FieldModel: TestedField {}

@MainActor @Suite struct ComponentCases {
    nonisolated static let names = ["ipv4_field", "ipv6_field", "prefix_field", "mask_field", "cidr_field", "port_field", "mac_field", "host_field", "color_field", "alpha_slider", "channels",
                                    "swatches", "color_well", "color_picker", "text_field", "secret_field", "search_field", "code_field", "hex_field",
                                    "date_field", "date_range", "time_field", "duration_field", "gradient_field", "note_field"]
    /// The files that have cases of a kind, so that none is left out because nobody knows it.
    nonisolated static func files(with kind: String) -> [String] {
        let directory = Catalogue.directory.appending(path: "cases")
        let files = (try? FileManager.default.contentsOfDirectory(at: directory, includingPropertiesForKeys: nil)) ?? []
        return files.filter { $0.pathExtension == "json" }.map { $0.deletingPathExtension().lastPathComponent }.filter { name in
            guard let file = try? Catalogue.read("../catalogue/cases/\(name).json") else { return true }
            guard file["component"] != nil else { return false }
            return ([file] + (file["with"]?.list ?? [])).contains { $0[kind] != nil }
        }.sorted()
    }

    private func file(_ name: String) throws -> ArxValue { try Catalogue.read("../catalogue/cases/\(name).json") }
    private func object(_ value: ArxValue?) -> [String: ArxValue] { if case .object(let all) = value { all } else { [:] } }

    /// The cases of a file, and those that it has with other options besides its own.
    private func groups(_ file: ArxValue) -> [(options: [String: ArxValue], cases: ArxValue)] {
        let own = object(file["options"])
        return [(own, file)] + (file["with"]?.list ?? []).map { (own.merging(object($0["options"])) { $1 }, $0) }
    }

    /// Says how many there were, once all were done.
    private func count(_ file: ArxValue, _ kinds: [String], _ name: String) {
        print("Tried \(groups(file).map { group in kinds.map { group.cases[$0]?.list?.count ?? 0 }.reduce(0, +) }.reduce(0, +)) \(name) cases")
    }

    /// A stage with the component and another control after it. The dial is on its first place.
    private func staged(_ subject: Subject, start: String?) throws -> Stage {
        let stage = catalogueStage()
        stage.add(subject.model)
        stage.add(ButtonModel(ButtonOptions(label: "After")))
        if let start { #expect(subject.set(start), "\(start) can't be set") }
        stage.turn(to: subject.model)
        return stage
    }

    private func go(_ steps: [ArxValue], on stage: Stage) {
        for step in steps {
            if let turn = step["turn"]?.number { stage.turn(whole(turn)) } else { stage.press() }
        }
    }

    @Test(arguments: names) func component(_ name: String) throws {
        let file = try file(name)
        for (options, with) in groups(file) {
            let here = "\(name) \(options)"
            for value in with["valid"]?.list?.compactMap(\.text) ?? [] {
                let one = try Subject(name, options)
                #expect(one.whyNot(value) == nil && one.set(value), "\(here): \(value)")
            }
            for wrong in with["invalid"]?.list ?? [] {
                let one = try Subject(name, options), value = try #require(wrong["value"]?.text), before = one.value()
                #expect(one.whyNot(value)?.id == wrong["why"]?.text, "\(here): \(value)")
                #expect(!one.set(value) && one.value() == before, "\(here): \(value)")
                // Others can't set it either, and nobody hears of it
                var heard = 0
                let other = try Subject(name, options.merging(["on_change": true]) { $1 }) { _ in heard += 1 }
                let stage = catalogueStage()
                stage.add(other.model)
                let kind = other.model.affordances[0].kind, id = other.model.affordances[0].id
                let gave = stage.registry.operate(id, kind == .list ? .select(option: value) : .write(value))
                let refused: [Outcome] = name == "secret_field" ? [.unsupported] : kind == .list ? [.unknownOption] : [.badArguments]
                if !(kind == .list && value.isEmpty) { #expect(refused.contains(gave) && heard == 0 && other.value() == before, "\(here): \(value) gave \(gave)") }
            }
            for shown in with["shown"]?.list ?? [] {
                let one = try Subject(name, options)
                #expect(one.set(try #require(shown["value"]?.text)) && one.shown == shown["shows"]?.text, "\(here): \(shown) but \(one.shown)")
            }
            for dial in with["dial"]?.list ?? [] {
                let one = try Subject(name, options), stage = try staged(one, start: dial["start"]?.text)
                go(dial["steps"]?.list ?? [], on: stage)
                #expect(Letters.same(one.value(), dial["value"]?.text ?? ""), "\(here): \(dial) but \(one.value())")
            }
        }
        count(file, ["valid", "invalid", "shown", "dial"], "component")
    }

    /// Every kind of case in a file is one that is done here. A new one is found out.
    @Test func nothingInTheFilesIsLeftOut() throws {
        let known: Set<String> = ["component", "options", "valid", "invalid", "shown", "dial", "with", "says", "layouts", "items", "typing", "holds", "asides"]
        for name in Self.files(with: "component") {
            let file = try file(name)
            for with in [file] + (file["with"]?.list ?? []) { #expect(Set(with.keys).isSubset(of: known), "\(name)") }
        }
        #expect(Set(Self.files(with: "valid")).isSubset(of: Self.names) && Set(Self.files(with: "dial")).isSubset(of: Self.names))
    }

    /// What the app says is in it, valid or not, at the start and later.
    @Test(arguments: files(with: "holds")) func holds(_ name: String) throws {
        let file = try file(name)
        for (options, with) in groups(file) {
            for one in with["holds"]?.list ?? [] {
                let subject = try Subject(name, options), field = try #require(subject.field), value = try #require(one["value"]?.text)
                #expect(subject.set(one["before"]?.text ?? "") || name == "time_field")         // With other seconds than it has only the app can say it
                try subject.say(try #require(one["before"]?.text))
                try subject.say(value)
                #expect(Letters.same(subject.has, one["has"]?.text ?? "") && field.whyNot()?.id == one["why"]?.text, "\(name) \(options): \(one) but \(subject.has), \(field.whyNot()?.id ?? "fine")")
            }
        }
        count(file, ["holds"], "holds")
    }

    /// Across from the label, with the dial on a place or elsewhere.
    @Test(arguments: files(with: "asides")) func asides(_ name: String) throws {
        let file = try file(name)
        for (options, with) in groups(file) {
            for one in with["asides"]?.list ?? [] {
                let subject = try Subject(name, options.merging(object(one["options"])) { $1 }), stage = catalogueStage()
                stage.add(subject.model)
                try subject.say(try #require(one["value"]?.text))
                if let on = one["on"]?.number { stage.turn(to: subject.model, stop: whole(on)) }
                #expect(subject.field?.aside == one["words"]?.text, "\(name): \(one)")
            }
        }
        count(file, ["asides"], "asides")
    }

    /// What a keyboard that is really there makes of a field, and what is pasted.
    @Test(arguments: files(with: "typing")) func typing(_ name: String) throws {
        let file = try file(name)
        for (options, with) in groups(file) {
            for one in with["typing"]?.list ?? [] {
                var done: [ArxValue] = []
                let data = options.merging(["code_field", "text_field"].contains(name) ? ["on_done": true] : [:]) { $1 }
                let subject = try Subject(name, data) { if $0.event == "on_done" { done += $0.arguments } }, field = try #require(subject.field), here = "\(name) \(data): \(one)"
                let stage = catalogueStage()
                stage.add(subject.model)
                stage.add(ButtonModel(ButtonOptions(label: "After")))
                try subject.say(try #require(one["start"]?.text))
                stage.focus(subject.model, stop: whole(one["at"]?.number ?? 0), hold: true)
                for key in one["keys"]?.list ?? [] {
                    if let text = key["type"]?.text { for letter in Letters.all(text) { #expect(stage.typed(Character(letter))) } }
                    if let times = key["backspace"]?.number { for _ in 0..<whole(times) { #expect(stage.typed("\u{7F}")) } }
                    if let text = key["paste"]?.text { #expect(stage.pasted(text)) }
                }
                #expect(Letters.same(subject.has, one["value"]?.text ?? ""), "\(here) but \(subject.has)")
                #expect(stage.focused === subject.model && Double(stage.focusedStop) == one["on"]?.number, "\(here) but on \(stage.focusedStop)")
                #expect(stage.isHeld || field is any PlainText || !subject.model.holds, "\(here) isn't held")
                #expect(field.refused?.id == one["why"]?.text && (field.refused == nil || field.aside == field.refused?.words), "\(here) but \(field.refused?.id ?? "nothing")")
                if let wanted = one["done"] { #expect(ArxValue.array(done) == wanted, "\(here) done \(done)") }
            }
        }
        count(file, ["typing"], "typing")
    }

    @Test func aNetworkInAList() throws {
        for one in try #require(try file("network_row")["says"]?.list) {
            let row = try #require(try Factory.make("network_row", object(one["options"])) as? NetworkRowModel), stage = catalogueStage()
            stage.add(row)
            #expect(Double(row.bars) == one["bars"]?.number && .bool(row.inUse) == one["in_use"] && Double(row.stops) == one["stops"]?.number, "\(one)")
            #expect(json(stage.registry.list().first.map(StageRunner.offer) ?? .null) == json(one["offers"]), "\(one)")
        }
    }

    @Test func whatFollowsFromAddresses() throws {
        for one in try file("cidr_field")["says"]?.list ?? [] {
            let field = CidrFieldModel(CidrFieldOptions(value: one["value"]?.text ?? ""))
            #expect([field.network, field.firstHost, field.lastHost, field.broadcast, field.hosts] == ["network", "first_host", "last_host", "broadcast", "hosts"].map { one[$0]?.text ?? "" })
            #expect(Double(field.prefix) == one["prefix"]?.number)
        }
        for one in try file("prefix_field")["says"]?.list ?? [] { #expect(PrefixFieldModel(PrefixFieldOptions(value: .number(Int(one["value"]?.text ?? "") ?? -1))).note == one["mask"]?.text) }
        for one in try file("port_field")["says"]?.list ?? [] { #expect(PortFieldModel(PortFieldOptions(value: .number(Int(one["value"]?.text ?? "") ?? 0), names: true)).note == one["name"]?.text) }
        for one in try file("host_field")["says"]?.list ?? [] { #expect(HostFieldModel(HostFieldOptions(value: one["value"]?.text ?? "")).kind.rawValue == one["kind"]?.text) }
        for one in try file("mac_field")["says"]?.list ?? [] {
            let field = MacFieldModel(MacFieldOptions(value: one["value"]?.text ?? ""))
            #expect(.bool(field.isLocal) == one["is_local"] && .bool(field.isMulticast) == one["is_multicast"])
        }
        for one in try file("signal")["says"]?.list ?? [] {
            let options = SignalOptions(dbm: whole(one["dbm"]?.number ?? 0), share: one["share"]?.number ?? 0)
            #expect(Double(SignalModel(options).bars) == one["bars"]?.number, "\(one)")
            #expect(Double(NetworkRowModel(NetworkRowOptions(dbm: options.dbm, share: options.share)).bars) == one["bars"]?.number)
        }
    }

    @Test func whatFollowsFromDates() throws {
        let says = try file("date_range")["says"]?.list ?? []
        #expect(says.count >= 3)
        for one in says { #expect(Double(DateRangeModel(DateRangeOptions(value: one["value"]?.text ?? "")).dayCount) == one["days"]?.number, "\(one)") }
        // What a countdown and a stopwatch show and say of so many milliseconds
        let shown = try file("dates")["shown"]?.list ?? []
        #expect(shown.count >= 10)
        for one in shown {
            let ms = whole(one["ms"]?.number ?? 0), said = one["read"]?.text ?? ""
            let left = CountdownModel(CountdownOptions(length: ms, running: false)), gone = StopwatchModel(StopwatchOptions(elapsed: ms, running: false))
            #expect(left.time == one["left"]?.text && gone.time == one["gone"]?.text && gone.reads == said + ", paused", "\(one) but \(gone.reads)")
            #expect(StopwatchModel(StopwatchOptions(elapsed: ms, running: false, tenths: true)).time == one["gone_with_tenths"]?.text, "\(one)")
        }
    }

    @Test func whatFollowsFromColours() throws {
        let channels = try file("channels")
        for with in [channels] + (channels["with"]?.list ?? []) {
            for one in with["says"]?.list ?? [] {
                let made = try #require(try Factory.make("channels", object(with["options"])) as? ChannelsModel)
                #expect(made.setValue(one["value"]?.text ?? "") && (0..<made.trackCount).map { Double(made.channel($0)) } == one["channels"]?.list?.compactMap(\.number))
            }
        }
        for with in try file("color_picker")["with"]?.list ?? [] {
            for one in with["says"]?.list ?? [] {
                let subject = try Subject("color_picker", object(with["options"]))
                #expect(subject.set(one["value"]?.text ?? "") && subject.value() == one["value"]?.text)
                let ranges = subject.model.affordances.map { ArxValue.object(["id": .string($0.id), "value": .number($0.value), "max": .number($0.max)]) }
                #expect(ArxValue.array(ranges) == one["ranges"], "\(one)")
            }
        }
        let swatches = try file("swatches"), made = try #require(try Factory.make("swatches", object(swatches["options"])) as? SwatchesModel)
        for one in swatches["says"]?.list ?? [] {
            #expect(made.use(one["use"]?.text ?? "") && made.value == one["value"]?.text && made.remembered == one["remembered"]?.list?.compactMap(\.text), "\(one)")
        }
    }

    @Test(arguments: ["text_field", "code_field"]) func whenItIsDone(_ name: String) throws {
        let file = try file(name)
        for one in file["says"]?.list ?? [] {
            var done: [ArxValue] = []
            let subject = try Subject(name, object(file["options"]).merging(["on_done": true]) { $1 }) { done += $0.arguments }
            go(one["steps"]?.list ?? [], on: try staged(subject, start: one["start"]?.text))
            #expect(subject.value() == one["value"]?.text && ArxValue.array(done) == one["done"], "\(name): \(one)")
        }
    }

    @Test func whatAListShowsWhileItIsSearched() throws {
        let file = try file("search_field")
        for one in file["says"]?.list ?? [] {
            let stage = catalogueStage()
            let list = try #require(try Factory.add("list", ["title": "Rooms", "items": try need(file["items"])], to: stage) as? ListModel)
            let field = try #require(try Factory.add("search_field", ["list": .string(list.id)], to: stage) as? SearchFieldModel)
            #expect(field.setValue(one["value"]?.text ?? ""))
            #expect((0..<list.count).map { list.item($0).label } == one["shows"]?.list?.compactMap(\.text), "\(one)")
        }
    }

    @Test func whatAKeyboardTypes() throws {
        for one in try file("keyboard")["says"]?.list ?? [] {
            var typed: [ArxValue] = []
            let stage = catalogueStage(), keys = try Factory.add("keyboard", ["on_key": true], to: stage) { typed += $0.arguments }
            for key in one["keys"]?.list?.compactMap(\.text) ?? [] { #expect(stage.registry.operate(keys.id, .select(option: key)) == .done, "\(key)") }
            #expect(ArxValue.array(typed) == one["typed"], "\(one)")
        }
    }

    @Test func ids() throws {
        let file = try file("ids")
        for one in file["from_label"]?.list ?? [] { #expect(Words.id(one["label"]?.text ?? "") == one["id"]?.text, "\(one)") }
        for one in file["on_a_stage"]?.list ?? [] {
            let stage = catalogueStage(), page = try #require(try Factory.page(try need(one["options"]?.list), on: stage))
            #expect(page.children.map(\.id) == one["ids"]?.list?.compactMap(\.text), "\(one)")
        }
        for one in file["items"]?.list ?? [] {
            let stage = catalogueStage(), wanted = one["ids"]?.list?.compactMap(\.text)
            let list = try Factory.add("list", ["title": "A", "items": try #require(one["items"])], to: stage)
            #expect(list.affordances[0].items.map(\.id) == wanted, "\(one)")
            let tabs = try Factory.add("tabs", ["label": "B", "choices": try #require(one["items"])], to: stage)
            #expect(tabs.affordances[0].items.map(\.id) == wanted, "\(one)")
        }
        for (name, id) in object(file["fixed"]) {
            let stage = catalogueStage()
            stage.add(ButtonModel(ButtonOptions(label: "About")))
            #expect(try Factory.add(name, least(name), to: stage).id == id.text, "\(name)")
        }
        for (name, endings) in object(file["endings"]) {
            #expect(try Factory.make(name, most(name)).endings.filter { !$0.isEmpty } == endings.list?.compactMap(\.text), "\(name)")
        }
    }

    /// The least that a component can be made with, for those that can't do without.
    private func least(_ name: String) throws -> [String: ArxValue] {
        let one = try #require(try Catalogue.components().first { $0["name"]?.text == name })
        var values: [String: ArxValue] = [:]
        for option in one["options"]?.list ?? [] where option["required"] == true {
            let kind = option["type"]?.text ?? ""
            values[option["name"]?.text ?? ""] = kind == "icon" ? "heart" : kind == "int" ? 1 : kind == "callback" ? true : kind == "enum" ? option["values"]?.list?.first ?? "" : kind == "component" ? "about" : kind.hasPrefix("list") ? [] : ""
        }
        return values
    }
    /// With one and two of what has ids of its own, and everything that can be offered.
    private func most(_ name: String) throws -> [String: ArxValue] {
        let one: ArxValue = [["id": "one"]], two: ArxValue = [["id": "two"]]
        let more: [String: ArxValue] = switch name {
        case "cell_grid": ["rows": one, "columns": two]
        case "clip_grid": ["tracks": one, "scenes": two, "on_scene": true, "on_stop": true]
        case "step_sequencer": ["steps": 2, "amounts": true, "on_length": true]
        case "xyz_surface": ["mode": "pads"]
        case "piano_roll": ["notes": [["id": "one", "note": 60, "at": 0], ["id": "two", "note": 60, "at": 1]]]
        default: [:]
        }
        return try least(name).merging(more) { $1 }
    }

    @Test func reasons() throws {
        let all = try file("reasons")["reasons"]?.list ?? []
        #expect(all.count == Reason.all.count && all.allSatisfy { one in Reason.all.contains { $0.id == one["id"]?.text && $0.words == one["words"]?.text } })
        #expect(Reason("not_a_port").words == "Not a port" && Reason.words("something else") == "Not valid")
        Reason.translate = { $0 == "not_a_port" ? "Kein Port" : nil }
        defer { Reason.translate = nil }
        #expect(PortFieldModel().whyNot("x")?.words == "Kein Port" && MaskFieldModel().whyNot("x")?.words == "Not a subnet mask")
    }
}
