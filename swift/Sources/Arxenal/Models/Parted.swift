import ArxenalMath
import SwiftUI

/// One of several things that are one component to a person: a stage of an envelope, a mark of a waveform, a button or a number of a transport.
struct Piece: Equatable {
    enum Kind: Equatable {
        case action
        case toggle(Bool)
        case range(Way, Double)
    }

    /// What it adds to the id of the whole.
    var ending: String
    var kind: Kind
    var unit = ""
    /// What it is put back to.
    var standard: Double?
    /// It goes back to that when a hand lets go. Whoever has it does that, and this only says so.
    var isSprung = false
    /// Whether it can be used at all.
    var isEnabled = true
    var isPrimary = false
    /// To others as well. From somewhere else some would come too late.
    var isForOthers = true
    /// What the app calls it where it says that it can't be changed: `attack`. Left out, it is its ending without the hyphen.
    var name = ""

    var way: Way? { if case .range(let way, _) = kind { way } else { nil } }
    var value: Double? { if case .range(_, let value) = kind { value } else { nil } }
    var isOn: Bool { kind == .toggle(true) }
}

extension Array {
    /// The one at this number, if there is one. A view that is drawn once more before it goes may still ask for one that went.
    subscript(there index: Int) -> Element? { indices.contains(index) ? self[index] : nil }
}

/// What several such things are to whatever draws and reads them.
@MainActor protocol PiecesDrawing: Component {
    var pieces: [Piece] { get }
    /// The place of the dial that it is at.
    func stop(of piece: Int) -> Int?
    func name(of piece: Int) -> String
    func written(_ piece: Int) -> String
    /// The same for who doesn't see it, for whom something has to be there.
    func heard(_ piece: Int) -> String
    /// Whether it can be changed now, as far as that goes by it alone.
    func can(_ piece: Int) -> Bool
    /// Why not, if somebody said so.
    func whyNot(_ piece: Int) -> String
    func changeByHand(_ piece: Int, by steps: Int)
    func pressByHand(_ piece: Int)
}

/// What they share. The dial goes from place to place, and at one with several values each press goes on to the next. To others each part is an affordance of its own.
@MainActor @Observable public class PartedModel<Options: ControlOptions>: OptionsComponent<Options>, PiecesDrawing {
    private(set) var pieces: [Piece] = []
    /// Which of them are at each place for the dial, in the order in which a press goes through them.
    private(set) var places: [[Int]] = []
    /// Which one of its place the dial changes.
    private var turn = 0
    /// The direction in which the dial came to the mark that it is on.
    @ObservationIgnored private var leaving = 0

    // What each kind of it says about itself

    /// What a part is called to others.
    func name(of piece: Int) -> String { "" }
    /// Where a value can go, beside what the others have.
    func kept(_ value: Double, for piece: Int) -> Double { value }
    /// What is written in place of its number, or nothing.
    func says(_ value: Double, for piece: Int) -> String { "" }
    /// The app's own words for its value. Nothing: it has none at all, and the kit writes its number. Empty: it has some, and none for this value.
    func own(_ piece: Int) -> String? { nil }
    /// A person, or another program, changed it: the app has to hear of it.
    func changed(_ piece: Int) {}
    func pressed(_ piece: Int) {}

    /// What each has now, from what the app said. The dial stays on its place, by what is there.
    func set(_ pieces: [Piece], places: [[Int]]? = nil) {
        let places = places ?? pieces.indices.map { [$0] }, before = self.places.map { $0.first.map { self.pieces[$0].ending } }
        let hand = inHand.map { self.pieces[$0] }
        guard pieces != self.pieces || places != self.places else { return }
        // A hand has a part by its number, which is another one's now
        let isOther = pieces.map(\.ending) != self.pieces.map(\.ending)
        if isOther, !self.pieces.isEmpty { handsGone() }
        if hand?.value != pieces.first(where: { $0.ending == hand?.ending })?.value { leaving = 0 }
        (self.pieces, self.places) = (pieces, places)
        let now = places.map { $0.first.map { pieces[$0].ending } }
        if before != now { stage?.stops(of: self) { at in before.indices.contains(at) ? now.firstIndex(of: before[at]) : nil } }
        changed()
    }

    // MARK: What can't be changed now

    private func partName(_ piece: Int) -> String {
        guard pieces.indices.contains(piece) else { return "" }
        return pieces[piece].name.isEmpty ? String(pieces[piece].ending.dropFirst()) : pieces[piece].name
    }
    func can(_ piece: Int) -> Bool { pieces.indices.contains(piece) && pieces[piece].isEnabled && off(partName(piece)) == nil }
    /// The app says nothing against it. One that there is nothing for isn't dim.
    func isFree(_ piece: Int) -> Bool { off(partName(piece)) == nil }
    func whyNot(_ piece: Int) -> String { off(partName(piece))?.why ?? "" }
    override func hasUse(ofPart part: Int) -> Bool { can(part) }
    /// A place that nothing can be for is still one. Only where the app says of all that is there that it can't be changed the dial passes by.
    override func canUse(_ stop: Int) -> Bool { !places.indices.contains(stop) || places[stop].contains(where: isFree) }
    override func partsChanged() {
        guard let hand = inHand, !isFree(hand), let stage else { return }
        // A finger is for two of them, and goes on with the other one
        let place = places[stage.focusedStop]
        if let other = place.indices.first(where: { hasHand(place[$0]) && can(place[$0]) }) { (turn, leaving) = (other, 0) } else { stage.letGo() }
    }
    /// The one that the app calls so.
    func piece(named part: String) -> Int? { part.isEmpty ? nil : pieces.indices.first { partName($0) == part } }
    override func hasPart(_ part: String) -> Bool { piece(named: part) != nil }
    override func stop(ofPart part: String) -> Int? { piece(named: part).flatMap(stop) }
    /// The first from there on, of the place that the dial is on, that the app says nothing against. As many as there are if there is none.
    private func usable(from turn: Int) -> Int {
        guard let stage, places.indices.contains(stage.focusedStop) else { return turn }
        let place = places[stage.focusedStop]
        return place.indices.first { $0 >= turn && isFree(place[$0]) } ?? place.count
    }

    func index(_ ending: String) -> Int? { pieces.firstIndex { $0.ending == ending } }
    func value(_ ending: String) -> Double? { index(ending).flatMap { pieces[$0].value } }
    func stop(of piece: Int) -> Int? { places.firstIndex { $0.contains(piece) } }

    // MARK: The dial

    override var stops: Int { places.count }
    private func isRange(_ place: Int) -> Bool { places.indices.contains(place) && places[place].first.map { pieces[$0].way != nil } ?? false && places[place].contains(where: isFree) }
    override var holds: Bool {
        guard let stage, stage.focused === self else { return places.indices.contains(where: isRange) }
        return isRange(stage.focusedStop)
    }
    override var growsUpward: Bool { true }

    /// The one that turning changes now.
    var inHand: Int? {
        guard isHeld, let stage, places.indices.contains(stage.focusedStop) else { return nil }
        let place = places[stage.focusedStop]
        return place.isEmpty ? nil : place[clamp(0, turn, place.count - 1)]
    }
    /// The one to show beside the label: what is in the hand, or else what the dial is on.
    var inView: Int? { partMarked.flatMap { piece(named: $0.part) } ?? seenInHand ?? markedStop.flatMap { places.indices.contains($0) ? places[$0].first : nil } }
    /// The one in the hand, if that shows, or that which somebody else holds.
    var seenInHand: Int? { partMarked.map { $0.held ? piece(named: $0.part) : nil } ?? (looksHeld ? inHand : nil) }

    override func taken() { (turn, leaving) = (usable(from: 0), 0) }
    override func released() { leaving = 0 }
    override var hasSeveralParts: Bool { stage.map { $0.focused === self && places.indices.contains($0.focusedStop) && places[$0.focusedStop].count > 1 } ?? false }
    override func nextPart() -> Bool {
        leaving = 0
        turn = usable(from: turn + 1)
        return stage.map { places.indices.contains($0.focusedStop) && turn < places[$0.focusedStop].count } ?? false
    }
    override func turned(_ steps: Int) {
        guard let index = inHand, let way = pieces[index].way, let value = pieces[index].value else { return }
        let to = way.turned(value, by: steps, leaving: leaving)
        leaving = to.leaving
        put(index, to.value)
    }
    override func activate(_ stop: Int) {
        if places.indices.contains(stop), let first = places[stop].first { press(first) }
    }

    /// A finger took this one.
    func take(_ piece: Int) -> Bool {
        guard can(piece), let place = stop(of: piece), drags(place) else { return false }
        turn = places[place].firstIndex(of: piece) ?? 0
        return true
    }

    // MARK: What is done with them

    func press(_ piece: Int) {
        guard can(piece) else { return }
        switch pieces[piece].kind {
        case .toggle(let on):
            pieces[piece].kind = .toggle(!on)
            changed()
            if !isGone { changed(piece) }
        case .action: if !isGone { pressed(piece) }
        case .range: break
        }
    }

    /// As a person does: it is told. False if that is what it has.
    @discardableResult func put(_ piece: Int, _ wanted: Double) -> Bool {
        guard can(piece), let way = pieces[piece].way, let before = pieces[piece].value else { return false }
        let value = way.kept(kept(wanted, for: piece), or: before)
        guard abs(value - before) > (way.isScaled ? 0 : way.step * 1e-3) else { return false }
        pieces[piece].kind = .range(way, value)
        changed()
        outdated(piece)
        if !isGone { changed(piece) }
        return true
    }


    func written(_ piece: Int) -> String {
        guard let one = pieces[there: piece], let way = one.way, let value = one.value else { return "" }
        if let own = own(piece) { return own }
        let says = says(value, for: piece)
        return says.isEmpty ? way.text(value, unit: one.unit) : says
    }
    func heard(_ piece: Int) -> String { pieces[there: piece]?.way == nil ? "" : Words.heard(written(piece)) }
    override var wordsNow: [String?] { pieces.indices.map(own) }

    // For who doesn't see it
    func changeByHand(_ piece: Int, by steps: Int) {
        byHand { if let one = pieces[there: piece], let way = one.way, let value = one.value { put(piece, way.moved(value, by: steps)) } }
    }
    func pressByHand(_ piece: Int) {
        if let one = pieces[there: piece], one.way == nil, let place = stop(of: piece) { stage?.tap(self, stop: place) }
    }

    // MARK: For others

    override var isTogether: Bool { true }
    override var endings: [String] { [""] + pieces.map(\.ending) }

    /// Each of its parts.
    override public var affordances: [Affordance] { pieces.indices.filter { pieces[$0].isForOthers }.map(offer) }

    private func offer(_ index: Int) -> Affordance {
        let piece = pieces[index]
        var one: Affordance
        switch piece.kind {
        case .action: one = about(.action)
        case .toggle(let on):
            one = about(.toggle)
            (one.on, one.primary) = (on, piece.isPrimary)
        case .range(let way, let value):
            one = about(.range)
            one.go(by: way, at: value)
            let says = says(value, for: index)
            (one.unit, one.says) = (piece.unit, own(index) ?? (says.isEmpty ? nil : says))
            (one.sprung, one.passing) = (piece.isSprung, piece.isSprung)
            if let standard = piece.standard {
                one.standard = piece.isSprung ? way.kept(standard, or: way.min) : way.taken(standard, or: way.min)
                if way.isScaled { one.standardAt = way.at(standard) }
            }
        }
        one.id += piece.ending
        one.label = name(of: index)
        one.enabled = one.enabled && piece.isEnabled
        say(partName(index), of: &one)
        return one
    }

    /// Uses one of its parts.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard id.hasPrefix(self.id), let index = index(String(id.dropFirst(self.id.count))) else { return .unknown }
        switch pieces[index].kind {
        case .action:
            guard case .invoke(let option) = operation else { return .unsupported }
            guard (option ?? "").isEmpty else { return .badArguments }
            press(index)
            return .done
        case .toggle(let on): return operation.switches(on) { press(index) }
        case .range(let way, let value):
            switch operation {
            case .nudge(let delta): return put(index, way.moved(value, by: delta)) ? .done : .noEffect
            case .set, .go:
                guard let asked = operation.asked(on: way) else { return .badArguments }
                put(index, way.taken(asked, or: value))
                return .done
            case .write: return .badArguments
            default: return .unsupported
            }
        }
    }
}
