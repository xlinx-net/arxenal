import ArxenalMath
import SwiftUI
import Testing
@testable import Arxenal

/// What came with the ninth round and no file of the catalogue holds: what apps get wrong with it, what a hand does, and what nobody may be told.
@MainActor @Suite struct NinthRoundTests {
    private let clock = SlowClock()
    private let stage: Stage
    private let heard = Heard()

    init() { stage = catalogueStage(clock) }
    private func offered(_ id: String) -> Affordance? { stage.registry.list().first { $0.id == id } }
    private func at(_ id: Int, _ x: Double, _ y: Double = 0.2, _ pressure: Double? = nil) -> SurfaceFinger { SurfaceFinger(id: id, x: x, y: y, pressure: pressure) }

    // MARK: Choices, and what is put back

    /// One with more than a document has room for is a list, and so is one with nothing in it.
    @Test func whatIsAChoice() {
        stage.add(WheelModel(WheelOptions(label: "Few", count: 100, item: { String($0) })))
        stage.add(WheelModel(WheelOptions(label: "Many", count: 257, item: { String($0) })))
        let none = stage.add(SegmentedModel(SegmentedOptions(label: "None", resetTo: "a")))
        #expect(offered("few")?.kind == .choice && offered("many")?.kind == .list && offered("none")?.kind == .list)
        #expect(stage.registry.operate("many", .choose("3")) == .unsupported && stage.registry.operate("many", .select(option: "3")) == .done && stage.registry.operate("few", .choose("3")) == .done)
        none.reset()
        #expect(none.chosen == -1)
        none.setChoices(["A", "B"])
        none.reset()
        #expect(none.chosen == 0 && offered("none")?.standardItem == "a" && offered("none")?.kind == .choice)
        #expect(stage.registry.more["few"] == nil)          // Which is set is in its state
    }

    /// Something of the app's own that is a choice hears of it as it did before.
    @Test func anOwnChoiceIsSelected() {
        final class Own: AffordanceSource {
            var got: ArxOperation?
            var affordances: [Affordance] {
                var one = Affordance(id: "own", label: "Own", kind: .choice)
                (one.items, one.total) = ([AffordanceItem(id: "a", label: "A", chosen: true)], 1)
                return [one]
            }
            func operate(_ id: String, _ operation: ArxOperation) -> Outcome { got = operation; return .done }
        }
        let own = Own()
        stage.registry.add(own)
        #expect(stage.registry.operate(["id": "own", "op": "choose", "option": "a"]) == .done && own.got == .select(option: "a"))
        let state = stage.registry.document(.init(app: "a"))["affordances"]?.list?.first
        #expect(state?["kind"] == "choice" && state?["state"]?["selected"] == "a")
    }

    // MARK: Fingers

    /// Not known is nothing, and never 0, also if the system says 0 of a screen that can't tell.
    @Test func aPressureThatNobodyKnows() {
        #expect(Finger.pressure(force: 0, most: 0, isMeasured: false) == nil && Finger.pressure(force: 0, most: 6.7, isMeasured: false) == nil && Finger.pressure(force: 1, most: 0, isMeasured: true) == nil)
        #expect(Finger.pressure(force: 0, most: 6, isMeasured: true) == 0 && Finger.pressure(force: 3, most: 6, isMeasured: true) == 0.5 && Finger.pressure(force: 9, most: 6, isMeasured: true) == 1 && Finger.pressure(force: .nan, most: 6, isMeasured: true) == nil)
        var notes: [MPENote] = []
        let keys = stage.add(MpeKeysModel(MpeKeysOptions(label: "Keys", onStart: { notes.append($0) }, onMove: { notes.append($0) })))
        keys.fingerDown(at(1, 0.1))
        keys.fingerMove(at(1, 0.1, 0.2, 0.4))
        keys.fingerMove(at(1, 0.1, 0.2, .nan))
        #expect(notes.map(\.pressure) == [nil, 0.4, nil])
    }

    /// Ten at once, each a note with a channel of its own, and each ends once, whatever goes on.
    @Test func tenFingersOnAKeybed() {
        var playing: [Int: MPENote] = [:], ended = 0
        let keys = stage.add(MpeKeysModel(MpeKeysOptions(label: "Keys", from: 36, to: 96, onStart: { one in
            #expect(playing[one.finger] == nil && !playing.values.contains { $0.channel == one.channel })
            playing[one.finger] = one
        }, onEnd: { one in
            #expect(playing.removeValue(forKey: one.finger)?.channel == one.channel)
            ended += 1
        })))
        for finger in 1...10 { keys.fingerDown(at(finger, Double(finger) / 11)) }
        #expect(playing.count == 10 && keys.sounding.map(\.finger) == Array(1...10))
        keys.fingerDown(at(3, 0.9))                     // The same number again: it went up, and nobody said so
        #expect(playing.count == 10 && ended == 1)
        keys.setOctave(1)
        keys.fingerUp(1, speed: 1)
        keys.fingerUp(1)
        #expect(ended == 2)
        keys.remove()
        #expect(playing.isEmpty && ended == 11)
        keys.fingerDown(at(1, 0.5))
        #expect(playing.isEmpty)
    }

    /// An app that takes the keys away as soon as it hears a note.
    @Test func keysThatGoWhileTheyAreStruck() {
        var said: [String] = []
        var keys: MpeKeysModel?
        let one = stage.add(MpeKeysModel(MpeKeysOptions(label: "Keys", onStart: { _ in said.append("start"); keys?.remove() }, onEnd: { _ in said.append("end") })))
        keys = one
        one.fingerDown(at(1, 0.5))
        #expect(said == ["start", "end"] && one.sounding.isEmpty)
        var touches: [String] = [], surface: XyzSurfaceModel?
        let two = stage.add(XyzSurfaceModel(XyzSurfaceOptions(label: "Pads", onStart: { _ in touches.append("start"); surface?.setMode(.faders) }, onEnd: { _ in touches.append("end") }, onFader: { id, _ in touches.append(id) })))
        surface = two
        two.fingerDown(at(1, 0.1))
        #expect(touches == ["start", "end"] && two.touches.isEmpty)
    }

    /// A pad whose row is taken away while a hand has it was told of, so its end is told, too, by the names that it had.
    @Test func aHeldPadWhoseRowGoes() {
        let grid = stage.add(CellGridModel(CellGridOptions(label: "Grid", rows: ["A", "B"], columns: ["X"], onHold: { [heard] in heard("\($0) \($1) \($2)") })))
        grid.fingerCame(1, on: 0)
        grid.setNames(rows: ["B"], columns: ["X"])
        grid.fingerWent(1, meant: true)
        #expect(heard.all == ["a x true", "a x false"])
    }

    /// Between two pads there is none, once whoever draws it says how wide that is.
    @Test func betweenTwoPads() {
        let surface = stage.add(XyzSurfaceModel(XyzSurfaceOptions(label: "Pads", columns: 2, rows: 1, onStart: { [heard] in heard($0.on) })))
        surface.gap = CGSize(width: 0.02, height: 0)
        for x in [0.495, 0.505, 0.4, 0.6] { surface.fingerDown(at(Int(x * 1000), x)) }
        #expect(heard.all == ["pad-1", "pad-2"])
    }

    // MARK: Faders

    @Test func aFingerThatIsTakenOffAHollowCap() {
        let fader = stage.add(FaderModel(FaderOptions(label: "Volume", value: 70, pickup: 20, onChange: { [heard] in heard("\($0)") }, onControl: { [heard] in heard("at \($0)") })))
        fader.drag(from: 0.2, to: 0.4)
        stage.dialog(DialogOptions(title: "Low battery"))
        fader.drag(from: 0.2, to: 0.9)
        fader.dropped()
        #expect(heard.all.isEmpty && fader.value == 70)         // It let go of nothing: something took it
    }

    // MARK: A roll

    private func lead(_ notes: [RollNote], tools: Bool = true, _ told: @escaping @MainActor (RollEdit) -> Void) -> PianoRollModel {
        stage.add(PianoRollModel(PianoRollOptions(label: "Lead", notes: notes, length: 8, snap: 0.5, velocities: true, tools: tools, onEdit: told)))
    }
    private let three = [RollNote(id: "a", note: 60, at: 0), RollNote(id: "b", note: 62, at: 1), RollNote(id: "c", note: 64, at: 2)]

    /// However often a finger moves, it is one edit, and putting back what was before undoes it.
    @Test func aDragIsOneEdit() {
        var edits: [RollEdit] = []
        let roll = lead(three) { edits.append($0) }
        roll.select(["a", "b"])
        #expect(roll.grab(.body, "a"))
        for step in 1...20 { roll.drag(quarters: Double(step) / 10, notes: step / 10) }
        #expect(edits.isEmpty)
        roll.dropped(meant: true)
        #expect(edits.count == 1 && edits[0].ids == ["a", "b"] && edits[0].before == Array(three[0...1]) && roll.notes.first { $0.id == "a" } == RollNote(id: "a", note: 62, at: 2))
        roll.setNotes(roll.notes.map { one in edits[0].before.first { $0.id == one.id } ?? one })
        #expect(roll.notes == three && edits.count == 1)
        // Back to where it was is no edit
        #expect(roll.grab(.end, "c"))
        roll.drag(quarters: 1, notes: 0)
        roll.drag(quarters: 0, notes: 0)
        roll.dropped(meant: true)
        #expect(edits.count == 1)
    }

    /// Both ends, how hard, and what a finger goes around.
    @Test func whatAFingerDoesInARoll() {
        var edits: [RollEdit] = []
        let roll = lead(three) { edits.append($0) }
        #expect(roll.grab(.start, "b"))
        roll.drag(quarters: 0.5, notes: 3)
        roll.dropped(meant: true)
        #expect(edits.last?.after == [RollNote(id: "b", note: 62, at: 1.5, length: 0.5)])       // Its end stays, and its pitch
        #expect(roll.grab(.velocity, "c"))
        roll.drag(quarters: 0, notes: 0, level: 0.5)
        roll.dropped(meant: true)
        #expect(edits.last?.after.first?.velocity == 64 && roll.selected == ["c"])
        #expect(!roll.grab(.view))                  // All of it shows, so that is for the page
        #expect(roll.grab(.around))
        roll.dropped(meant: true, around: ["a", "b"])
        #expect(roll.selected == ["c", "a", "b"] && edits.count == 2)
        // They keep their distances, and go as far as the first of them can
        #expect(roll.grab(.body, "b"))
        roll.drag(quarters: -5, notes: 0)
        roll.dropped(meant: true)
        #expect(roll.notes.map(\.at) == [0, 1.5, 2] && edits.count == 2)
    }

    /// An app that limits what it is told, in the middle of a drag: what it says isn't the person's doing.
    @Test func anAppThatSaysSomethingElseMeanwhile() {
        var edits: [RollEdit] = []
        let roll = lead(three) { edits.append($0) }
        #expect(roll.grab(.body, "c"))
        roll.drag(quarters: 1, notes: 0)
        roll.setNotes(roll.notes)                   // Only what it was told
        roll.drag(quarters: 2, notes: 0)
        roll.dropped(meant: true)
        #expect(edits.count == 1 && edits[0].before == [three[2]])
        #expect(roll.grab(.body, "c"))
        roll.drag(quarters: 0.5, notes: 0)
        roll.setNotes(three)                        // It doesn't have it. That waits for the finger, and counts after the edit is told
        #expect(roll.notes != three)
        roll.dropped(meant: true)
        #expect(edits.count == 2 && edits[1].ids == ["c"] && roll.notes == three)
    }

    /// All notes that are named are changed, or none, and nobody hears of a try that failed.
    @Test func allOrNone() {
        var edits = 0
        let roll = lead(three) { _ in edits += 1 }
        for wrong in ["a: at +1, note", "a b: note C3", "a: length 0", "a: velocity 0", "a: note C9", "a: at 0", "a: at +1e3", ": at +1", "a", "", "a: size 3", "a:  ,"] {
            #expect(stage.registry.operate("lead-change", .invoke(option: wrong)) == .badArguments, "\(wrong)")
        }
        #expect(stage.registry.operate("lead-change", .invoke(option: "a none: length 2")) == .unknownOption && stage.registry.operate("lead-split", .invoke(option: "a none")) == .unknownOption && stage.registry.operate("lead-remove", .invoke(option: "a none")) == .unknownOption)
        #expect(roll.notes == three && edits == 0)
        #expect(stage.registry.operate("lead-change", .invoke(option: "a b: length -5")) == .done && roll.notes.map(\.length) == [0.5, 0.5, 1] && edits == 1)      // It never removes one
        #expect(stage.registry.operate("lead-a-at", .set(1)) == .unknown && stage.registry.operate("lead-zoom", .set(.nan)) == .badArguments)
    }

    /// While somebody has a note, what another program does belongs to that.
    @Test func twoAtOnce() {
        var edits: [RollEdit] = []
        let roll = lead(three) { edits.append($0) }
        stage.focus(roll, stop: 0, hold: true)
        stage.turn(1)
        #expect(stage.registry.operate("lead-add", .invoke(option: "G3 5 1 90")) == .done && edits.isEmpty)
        stage.press()
        stage.letGo()
        #expect(edits.count == 1 && edits[0].ids == ["a", "note-1"])
        #expect(!roll.split(["a", "none"]) && roll.split(["a"], at: 1) && edits.count == 2)
    }

    // MARK: A puck

    /// Without anything to be for it is there all the same, and can't be moved.
    @Test func aFieldForNothing() {
        let field = stage.add(XyFieldModel(XyFieldOptions(onChange: { [heard] in heard("\($0) \($1)") })))
        stage.focus(field, hold: true)
        stage.turn(3)
        field.nudge(x: 1, y: 1)
        #expect(heard.all.isEmpty && field.x.isEmpty && offered("xy-x")?.enabled == false && stage.registry.operate("xy-x", .set(3)) == .noEffect)
        field.setTargets([XyTarget(label: "Only", value: 5)])
        #expect(field.x == "only" && field.y.isEmpty && offered("xy-x")?.label == "Field, Only" && offered("xy-y")?.enabled == false)
    }

    /// What a person made of a target that no axis is for any more stays.
    @Test func otherTargets() {
        let field = stage.add(XyFieldModel(XyFieldOptions(label: "Timbre", targets: [XyTarget(label: "A"), XyTarget(label: "B"), XyTarget(label: "C", value: 7)])))
        #expect(stage.registry.operate("timbre-x", .set(40)) == .done && stage.registry.operate("timbre-x-target", .invoke(option: "c")) == .done)
        #expect(field.value(of: "a") == 40 && offered("timbre-x")?.value == 7 && field.place.x == 0.07)
        field.setTargets([XyTarget(label: "B", value: 9), XyTarget(label: "D")])
        #expect(field.x == "d" && field.y == "b" && field.value(of: "b") == 9 && field.value(of: "a") == nil)
        #expect(!field.set("a", 3) && field.set("d", .nan) && field.value(of: "d") == 0)
    }

    // MARK: Cards

    /// No id that the kit makes says which card it is, whatever comes and goes, and none is used for another.
    @Test func idsSayNothing() {
        let hand = stage.add(CardHandModel(CardHandOptions(cards: ["QH", "9S", "QH"].map { HandCard(card: $0) })))
        #expect(hand.cards.map(\.id) == ["card-1", "card-2", "card-3"])
        hand.setCards(["QH", "9S"].map { HandCard(card: $0) })
        #expect(hand.cards.map(\.id) == ["card-1", "card-2"])
        hand.setCards(["2C", "9S"].map { HandCard(card: $0) })
        #expect(hand.cards.map(\.id) == ["card-4", "card-2"])
        hand.setCards([HandCard(id: "x", card: "2C"), HandCard(id: "x", card: "3C")])
        #expect(hand.cards.map(\.id) == ["x", "x-2"])
    }

    @Test func oneGoesForTheOther() {
        let hand = stage.add(CardHandModel(CardHandOptions(label: "Hand", cards: [HandCard(id: "a", card: "2S"), HandCard(id: "b", card: "3S")], picks: true, most: 1, onPick: { [heard] in heard($0.joined()) })))
        for id in ["a", "b"] { #expect(stage.registry.operate("hand", .select(option: id)) == .done) }
        stage.tap(hand, stop: 1)
        #expect(heard.all == ["a", "b", ""] && hand.refused == nil && offered("hand-put-back")?.enabled == false)
    }

    /// Everything that can be read of what lies face down: not which card it is, nor a letter or a word of it.
    static func secrets(_ card: String) -> [String] {
        guard case .of(let suit, _)? = PlayingCard(card), let one = PlayingCard(card) else { return [card] }
        return [CardWords.name(card), ArxWords.words("suit_" + suit.rawValue), "\"\(card)\"", ArxWords.words("rank_" + one.rankID) + " of"]
    }

    @Test func whatLiesFaceDownIsNeverTold() {
        let hidden = ["QH", "10S", "KD"]
        stage.add(PlayingCardModel(PlayingCardOptions(card: hidden[0], label: "Trump", faceUp: false, onPress: {})))
        stage.add(CardHandModel(CardHandOptions(label: "Hand", cards: [HandCard(card: hidden[1], faceUp: false), HandCard(card: "2C")], picks: true, picked: ["card-1"])))
        stage.add(CardPileModel(CardPileOptions(label: "Stock", count: 3, top: hidden[2], onPress: {})))
        func all() -> String { stage.registry.json(.init(app: "a", chosen: true)) + json(.object(stage.registry.more.mapValues { .object($0) })) + stage.all.map { "\($0.reads) \($0.label) \($0.id) \($0.moreToHear)" }.joined() }
        for step in 0..<6 {
            let said = all()
            for secret in hidden.flatMap(Self.secrets) { #expect(!said.contains(secret), "\(secret) after \(step) turns") }
            stage.turn(1)
        }
        #expect(all().contains("Two of clubs"))         // What can be seen is told
        #expect(SeenCard("QH", faceUp: false) == .back && SeenCard("10S", faceUp: false) == SeenCard("QH", faceUp: false) && SeenCard("no", faceUp: true) == .place)
    }

    /// How they lie: the outer ones whole, and a finger on what one sees.
    @Test func howAHandLies() {
        for isFan in [true, false] {
            for count in [1, 2, 7, 13, 30] {
                let spread = CardHandFace.Spread(isFan: isFan, count: count, card: 90, wide: 340, room: 20, gap: 6), all = (0..<count).map { spread.lies($0, up: 0) }
                for one in all {
                    let turned = abs(one.turned) * .pi / 180, half = 45 * cos(turned) + 63 * sin(turned)
                    #expect(one.x - half >= -1 && one.x + half <= 341 && one.y + 63 * cos(turned) + 45 * sin(turned) <= spread.high + 1 && spread.isOn(CGPoint(x: one.x, y: one.y), one), "\(isFan) \(count)")
                }
                #expect(zip(all, all.dropFirst()).allSatisfy { $0.x < $1.x })
            }
        }
    }
}

#if os(macOS)
/// The new ones on a stage that is drawn.
@MainActor @Suite struct NinthRoundSeenTests {
    /// Whatever the system would read out of a view, all the way down.
    static func read(_ one: Any?, _ into: inout [String], _ depth: Int = 0) {
        guard depth < 40, let one = one as? NSObject else { return }
        func text(_ name: String) -> Any? { one.responds(to: Selector(name)) ? one.perform(Selector(name))?.takeUnretainedValue() : nil }
        for name in ["accessibilityLabel", "accessibilityValue", "accessibilityIdentifier", "accessibilityTitle", "accessibilityHelp", "accessibilityRoleDescription", "accessibilityValueDescription"] { let found = text(name); if let text = found as? String ?? (found as? NSAttributedString)?.string, !text.isEmpty { into.append(text) } }
        for child in text("accessibilityChildren") as? [Any] ?? [] { read(child, &into, depth + 1) }
    }

    /// How many tests read just now: they run beside each other, and the system has one switch for all.
    private static var readers = 0
    static func reads(_ on: Bool) {
        readers += on ? 1 : -1
        _ = NSApplication.shared.perform(NSSelectorFromString("accessibilitySetValue:forAttribute:"), with: NSNumber(value: readers > 0), with: "AXEnhancedUserInterface")
    }

    /// Not in the tree that a screen reader or a test gets, either.
    @Test func whatLiesFaceDownIsNotInTheTree() async throws {
        let hidden = ["QH", "10S", "KD"]
        let shown = Shown(size: CGSize(width: 466, height: 900)) {
            ArxPage(title: "Table") {
                ArxPlayingCard(card: hidden[0], label: "Trump", faceUp: false, onPress: {})
                ArxPlayingCard(card: hidden[0], faceUp: false)
                ArxCardHand(label: "Hand", cards: [HandCard(card: hidden[1], faceUp: false), HandCard(card: "2C")])
                ArxCardPile(label: "Stock", count: 9, top: hidden[2], onPress: {})
            }
        }
        try await shown.until("they are there") { shown.stage.component("stock")?.frame != nil }
        try await shown.settle()
        // The system builds the tree only for somebody who reads it
        Self.reads(true)
        defer { Self.reads(false) }
        try await shown.settle()
        var all: [String] = []
        Self.read(shown.window.contentView, &all)
        let said = all.joined(separator: "\n")
        #expect(all.contains { $0.contains("Two of clubs") }, "The tree wasn't there: \(all.count)")       // Or this would say nothing
        for secret in hidden.flatMap(NinthRoundTests.secrets) + hidden { #expect(!said.contains(secret), "\(secret)") }
    }

    /// And one doesn't see it: two that lie face down look the same.
    @Test func allBacksAreAlike() async throws {
        var pictures: Set<Data> = []
        for card in ["QH", "10S", "JOKER"] {
            let shown = Shown(size: CGSize(width: 200, height: 260)) { ArxPlayingCard(card: card, faceUp: false) }
            try await shown.settle()
            pictures.insert(try shown.picture())
        }
        #expect(pictures.count == 1)
    }

    /// Notes over their keys on the screen, which nobody measures.
    @Test func lanesLieOverTheirKeys() async throws {
        let shown = Shown(size: CGSize(width: 466, height: 700)) { ArxPage(gap: 0) { ArxNoteLanes(notes: [LaneNote(note: 61, at: 1)], from: 48, to: 72); ArxKeys(from: 48, to: 72, leastOctave: 0, mostOctave: 0) } }
        try await shown.until("they are there") { shown.stage.component("keys")?.stopFrames.count == 25 }
        try await shown.settle()
        let lanes = try #require(shown.stage.component("lanes") as? NoteLanesModel), around = try #require(lanes.frame), span = try #require(lanes.span(of: lanes.notes[0])), key = try #require(shown.stage.component("keys")?.stopFrames[13])
        #expect(abs(around.minX + (span.left + span.width / 2) * around.width - key.midX) < 1)
    }

    @MainActor @Observable final class State {
        var targets = [XyTarget(id: "a", value: 10), XyTarget(id: "b", value: 20)]
        var picked = ["a"]
        var faders = [SurfaceFader(id: "f")]
        var notes = [RollNote(id: "n", note: 60, at: 0)]
    }

    /// An app that keeps the values, and one that lets nobody change them.
    @Test func whatTheAppKeeps() async throws {
        struct Page: View {
            @Bindable var state: State
            var body: some View {
                ArxPage {
                    ArxXyField(label: "Mine", targets: $state.targets, canChoose: false)
                    ArxXyField(label: "Fixed", targets: [XyTarget(id: "a", value: 10), XyTarget(id: "b", value: 20)], canChoose: false)
                    ArxXyzSurface(label: "Sends", mode: .faders, faders: $state.faders)
                    ArxCardHand(label: "Hand", cards: [HandCard(id: "a", card: "2S"), HandCard(id: "b", card: "3S")], picks: true, picked: $state.picked)
                    ArxPianoRoll(label: "Roll", notes: $state.notes)
                }
            }
        }
        let state = State(), shown = Shown(size: CGSize(width: 466, height: 900)) { Page(state: state) }, all = shown.stage.registry
        try await shown.until("they are there") { shown.stage.component("roll") != nil }
        #expect(all.operate("mine-x", .set(50)) == .done && all.operate("fixed-x", .set(50)) == .done && all.operate("sends-f", .set(0.5)) == .done && all.operate("hand", .select(option: "b")) == .done && all.operate("roll-n-pitch", .set(62)) == .done)
        #expect(state.targets[0].value == 50 && state.faders[0].value == 0.5 && state.picked == ["a", "b"] && state.notes[0].note == 62)
        try await shown.until("what nobody follows goes back") { (shown.stage.component("fixed") as? XyFieldModel)?.value(of: "a") == 10 }
        state.targets[1].value = 5
        try await shown.until("it follows the app") { (shown.stage.component("mine") as? XyFieldModel)?.value(of: "b") == 5 }
        #expect((shown.stage.component("mine") as? XyFieldModel)?.value(of: "a") == 50)
    }
}
#endif
