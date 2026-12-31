import ArxenalMath
import SwiftUI

// Lit pads, one or a grid of them, or the steps of a pattern. A press switches one, and it keeps its amount. While it is held down, by the dial, a key or a finger, turning changes the
// amount, and then letting go doesn't switch it. So what a press was for follows from what was done meanwhile, and never from how long it took

/// What one lit pad has.
struct CellState: Hashable, Sendable {
    var on = false
    var amount = 0.0
    /// The app says that somebody has it.
    var isKept = false
    var color: ArxRGB?
    /// Whether there is anything to say of it.
    var isEmpty: Bool { !on && amount == 0 }
}

/// What others and a dial get of an amount.
struct AmountForm {
    var isTwoSided = false
    var step = 0.05
    var marks: [RangeMark] = []
    var standard: Double?
    var ending = "-amount"

    var each: Double { step > 0 && step <= 1 ? step : 0.05 }
    var way: Way { Way(min: isTwoSided ? -1 : 0, max: 1, step: each, marks: marks.map(\.wanted)) }
    /// What it adds to the id of its pad. Never nothing, or both would have the same.
    var suffix: String { ending.isEmpty ? "-amount" : ending }
}

/// What lit pads are to whatever draws them.
@MainActor protocol CellDrawing: Component {
    var states: [CellState] { get }
    var tone: Tone { get }
    var isTwoSided: Bool { get }
    func isHeld(at index: Int) -> Bool
    func name(of index: Int) -> String
    func words(at index: Int) -> String
    func percent(_ index: Int) -> String
    func fingerCame(_ finger: Int, on index: Int)
    func fingerWent(_ finger: Int, meant: Bool)
    func changeByHand(_ index: Int, by steps: Int)
}

/// What a cell, a grid of them and the steps of a pattern share.
@MainActor @Observable public class CelledModel<Options: ControlOptions>: OptionsComponent<Options>, CellDrawing {
    /// Which hand has which one, and whether its amount was changed meanwhile. The dial and a key are no finger.
    private struct Hand {
        var finger: Int?
        var index: Int
        var isUsed = false
        /// It turned the amount, so that goes by it from then on. Who has turned nothing has nothing.
        var hasAmount = false
    }

    private(set) var states: [CellState] = []
    /// The last one at the end.
    private var hands: [Hand] = []
    /// The dial came to a mark in this direction.
    @ObservationIgnored private var leaving = 0

    // What each kind of it says about itself
    var tone: Tone { .primary }
    var isTwoSided: Bool { form.isTwoSided }
    var form: AmountForm { AmountForm() }
    /// Its id is that of the whole with this behind it.
    func ending(at index: Int) -> String { "" }
    func name(of index: Int) -> String { label }
    func tell(on: Bool, at index: Int) {}
    func tell(amount: Double, at index: Int) {}
    func tell(held: Bool, at index: Int) {}
    /// Whether a person can switch one now, and change its amount.
    func canSwitch(_ index: Int) -> Bool { true }
    func canAmount(_ index: Int) -> Bool { true }
    /// The app's own words for the amount of one. Nothing: it has none at all, and the kit writes percent. Empty: it has some, and none for this one.
    func own(_ index: Int) -> String? { nil }
    /// Which of them hands have.
    var taken: [Int] { hands.map(\.index) }
    /// All of it for a binding, before the app hears what was changed.
    func keep() {}
    /// It was switched, and nobody has heard of it yet.
    func switched(_ one: inout CellState) {}

    // MARK: What each has

    func state(_ index: Int) -> CellState { states.indices.contains(index) ? states[index] : CellState() }
    var step: Double { form.each }
    func fit(_ amount: Double, twoSided: Bool? = nil) -> Double { amount.isFinite ? clamp(twoSided ?? isTwoSided ? -1 : 0, amount, 1) : 0 }
    /// Whether a hand has it, or the app says that somebody keeps it.
    func isHeld(at index: Int) -> Bool { state(index).isKept || hands.contains { $0.index == index } }
    /// The one that a hand has.
    var inHand: Int? { hands.last?.index }
    /// The one to name beside the label.
    var inView: Int? { inHand ?? markedStop.flatMap { states.indices.contains($0) ? $0 : nil } }
    func percent(_ index: Int) -> String { own(index).map(Words.heard) ?? Words.number(state(index).amount * 100, step: step * 100, unit: "%") }
    /// "on, 40%", or "off, 40% kept".
    func words(at index: Int) -> String {
        let one = state(index), says = one.isEmpty ? ArxWords.cellOff : one.on ? ArxWords.cellOn(amount: percent(index)) : ArxWords.cellKept(amount: percent(index))
        return ArxWords.joined([says, isHeld(at: index) ? ArxWords.held : ""])
    }

    /// The app says what they have.
    func put(_ new: [CellState]) {
        // The amount of one that a hand holds goes by that
        let new = new.enumerated().map { index, one in
            guard states.indices.contains(index), waits(index, { [weak self] in self?.say(amount: one.amount, at: index) }) else { return one }
            var one = one
            one.amount = states[index].amount
            return one
        }
        guard new != states else { return }
        states = new
        changed()
    }

    private func say(amount: Double, at index: Int) {
        guard states.indices.contains(index), states[index].amount != amount else { return }
        states[index].amount = amount
        changed()
    }

    /// Others in another order. What a hand has and the dial go where theirs went, before anybody looks whether they are there.
    func rearrange(_ new: [CellState], hands moved: (Int) -> Int?, dial: (Int) -> Int?, ends: [Int: @MainActor () -> Void] = [:]) {
        let ended = hands.compactMap { moved($0.index) == nil ? ends[$0.index] : nil }
        // What the app said of them was for the places that they had
        handsGone()
        handsMoved(moved)
        for hand in hands where hand.hasAmount { handHas(hand.index) }
        states = new
        stage?.stops(of: self, moved: dial)
        changed()
        for end in ended where !isGone { end() }        // Each that was told of ends, also if its pad is gone
    }

    // MARK: What is done with them

    private func flip(_ index: Int) {
        guard states.indices.contains(index), canSwitch(index) else { return }
        states[index].on.toggle()
        switched(&states[index])
        let on = states[index].on
        changed()
        guard !isGone else { return }
        keep()
        tell(on: on, at: index)
    }

    @discardableResult private func put(_ wanted: Double, at index: Int) -> Bool {
        let amount = fit(wanted)
        guard states.indices.contains(index), canAmount(index), states[index].amount != amount else { return false }
        states[index].amount = amount
        changed()
        outdated(index)
        guard !isGone else { return true }
        keep()
        tell(amount: amount, at: index)
        return true
    }

    /// Whoever changes the amount of one that a hand has did what that is held for, wherever the turning came from. Then letting go doesn't switch it.
    @discardableResult func nudge(at index: Int, by steps: Int) -> Bool {
        guard steps != 0 else { return false }
        use(index)
        leaving = 0
        return put(form.way.moved(state(index).amount, by: clamp(-1_000_000, steps, 1_000_000)), at: index)
    }
    /// The same by a dial, which stops on a mark.
    func dialed(at index: Int, by steps: Int) {
        guard steps != 0, states.indices.contains(index) else { return }
        use(index)
        for at in hands.indices where hands[at].index == index { hands[at].hasAmount = true }
        if hands.contains(where: { $0.index == index }) { handHas(index) }
        let to = form.way.turned(state(index).amount, by: steps, leaving: leaving)
        leaving = to.leaving
        put(to.value, at: index)
    }
    /// What it is put back to, as if a person did it.
    func resetAmount(at index: Int) { if let standard = form.standard, standard.isFinite { put(standard, at: index) } }

    /// What a hand holds one for was something else, such as a fader that was moved meanwhile. Letting go of it neither switches nor presses it then.
    public func useHold() { if let last = hands.indices.last { hands[last].isUsed = true } }

    private func use(_ index: Int) {
        for at in hands.indices where hands[at].index == index { hands[at].isUsed = true }
    }

    /// Both ends of a press at once, as who doesn't see the screen has it.
    override func activate(_ stop: Int) { flip(stop) }

    /// For who can't hold it down and turn meanwhile.
    func changeByHand(_ index: Int, by steps: Int) { byHand { nudge(at: index, by: steps) } }

    // MARK: Hands

    override var hearsBothEnds: Bool { true }
    override var turnsWhileDown: Bool { true }
    override var growsUpward: Bool { !hands.isEmpty }

    private func take(_ finger: Int?, _ index: Int) {
        letGo(finger)
        // Letting go may have called the app, which may have taken it away
        guard !isGone, states.indices.contains(index), !hands.contains(where: { $0.finger == finger }) else { return }
        leaving = 0
        hands.append(Hand(finger: finger, index: index))
        changed()
        if !isGone { tell(held: true, at: index) }
    }

    /// It isn't held any more. Gives the hand that had it.
    @discardableResult private func letGo(_ finger: Int?) -> Hand? {
        guard let at = hands.firstIndex(where: { $0.finger == finger }) else { return nil }
        let hand = hands.remove(at: at)
        if !hands.contains(where: { $0.index == hand.index && $0.hasAmount }) { handGone(hand.index) }
        if finger != nil, !hands.contains(where: { $0.finger != nil }) { stage?.keepDown(self, false) }
        changed()
        if !isGone { tell(held: false, at: hand.index) }
        return hand
    }

    override func pushed(_ down: Bool) {
        if down {
            take(nil, stage?.focusedStop ?? 0)
        } else if let hand = letGo(nil), !hand.isUsed, stage?.reaches(self) == true {
            activate(hand.index)
        }
    }

    /// Any number that whoever sees the fingers gives them.
    func fingerCame(_ finger: Int, on index: Int) {
        guard let stage, stage.reaches(self), states.indices.contains(index), canUse(index) else { return }
        stage.keepDown(self, true)
        take(finger, index)
    }

    /// `meant`: it went up there, and wasn't taken away by the system. Then it switches the pad, unless its amount was changed.
    func fingerWent(_ finger: Int, meant: Bool) {
        guard let hand = letGo(finger), !hand.isUsed, meant, let stage, stage.focus(self, stop: hand.index) else { return }
        activate(hand.index)
    }

    override func interrupted() {
        while let hand = hands.last {
            let before = hands.count
            letGo(hand.finger)
            guard hands.count < before else { return }
        }
    }

    override func turned(_ steps: Int) {
        guard let hand = hands.last else { return }
        dialed(at: hand.index, by: steps)
    }

    /// After others came or went before them: where each is now, or nothing if it is gone.
    private func handsMoved(_ to: (Int) -> Int?) {
        hands = hands.compactMap { hand in
            to(hand.index).map {
                var one = hand
                one.index = $0
                return one
            }
        }
    }

    // MARK: For others

    override var isTogether: Bool { true }

    /// The switch of one, and its amount.
    func offer(_ index: Int, withAmount: Bool = true) -> [Affordance] {
        let one = state(index), name = name(of: index)
        var on = about(.toggle)
        on.id += ending(at: index)
        // The kit has no word for the switch: it is what the whole is called
        let switchName = heardName("on", or: "")
        (on.label, on.on, on.held) = (switchName.isEmpty ? name : ArxWords.labelAndPart(label: name, part: switchName), one.on, isHeld(at: index))
        guard withAmount else { return [on] }
        var amount = about(.range)
        amount.id += amountEnding(at: index)
        amount.label = ArxWords.labelAndPart(label: name, part: heardName("amount", or: ArxWords.partAmount))
        amount.go(by: form.way, at: one.amount)
        amount.says = own(index)
        amount.standard = form.standard.flatMap { $0.isFinite ? fit($0) : nil }
        return [on, amount]
    }
    func amountEnding(at index: Int) -> String { ending(at: index) + form.suffix }

    func operate(at index: Int, isAmount: Bool, _ operation: ArxOperation) -> Outcome {
        guard isAmount else { return operation.switches(state(index).on) { flip(index) } }
        switch operation {
        case .nudge(let delta): return nudge(at: index, by: delta) ? .done : .noEffect
        case .set(let value) where value.isFinite:
            use(index)
            leaving = 0
            put(form.way.fit(value), at: index)
            return .done
        case .set, .go, .write: return .badArguments
        default: return .unsupported
        }
    }
}

extension CellDrawing {
    /// Where the bar of an amount is lit, in shares of its way. Less than nothing goes the other way from the middle.
    static func bar(_ amount: Double, twoSided: Bool) -> ClosedRange<Double> {
        guard twoSided else { return 0...clamp(0, amount, 1) }
        let end = 0.5 + clamp(-1, amount, 1) / 2
        return min(0.5, end)...max(0.5, end)
    }
}

// MARK: - One

/// The model of a lit pad: off or on, with an amount that it keeps either way.
@MainActor @Observable public final class CellModel: CelledModel<CellOptions> {
    /// Makes a lit pad.
    public init(_ options: CellOptions = CellOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
        put([read(options)])
    }

    private func read(_ options: CellOptions) -> CellState { CellState(on: options.on, amount: fit(options.amount), isKept: options.held, color: options.color) }

    override func given(_ new: CellOptions, before old: CellOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        var one = state(0)
        if new.on != old.on { one.on = new.on }
        if new.amount != old.amount || new.twoSided != old.twoSided { one.amount = fit(new.amount) }
        (one.isKept, one.color) = (new.held == old.held ? one.isKept : new.held, new.color)
        put([one])
    }
    override var standing: [Double] { [isOn ? 1 : 0, amount] }
    override func agree(with options: CellOptions, on names: Set<String>) {
        set(on: names.contains("on") ? options.on : isOn, amount: names.contains("amount") ? options.amount : amount)
    }

    override var unnamed: String { "cell" }
    override var tone: Tone { options.tone }
    override var form: AmountForm { AmountForm(isTwoSided: options.twoSided, step: options.step, marks: options.amountMarks, standard: options.amountResetTo, ending: options.amountEnding) }
    override func name(of index: Int) -> String { label.isEmpty ? ArxWords.cell : label }

    /// Whether it is on.
    public var isOn: Bool { state(0).on }
    /// How much.
    public var amount: Double { state(0).amount }
    /// Whether a hand has it, or the app says that somebody keeps it.
    public var isTaken: Bool { isHeld(at: 0) }

    /// Both. Doesn't call back. What isn't a number changes nothing.
    public func set(on: Bool, amount: Double) {
        var one = state(0)
        (one.on, one.amount) = (on, amount.isFinite ? fit(amount) : one.amount)
        put([one])
    }

    /// Somebody keeps it, or not any more, as the app says.
    public func setHeld(_ held: Bool) {
        var one = state(0)
        one.isKept = held
        put([one])
    }

    /// A person at a dial of its own for the amount went so many steps. The focus stays where it is.
    public func nudge(_ steps: Int) { if !options.momentary { dialed(at: 0, by: steps) } }
    /// Puts the amount back to `amountResetTo`, as if a person did it.
    public func resetAmount() { if !options.momentary { resetAmount(at: 0) } }

    override func tell(on: Bool, at index: Int) { calls.onChange?(on) }
    override func tell(amount: Double, at index: Int) { calls.onAmount?(amount) }
    override func tell(held: Bool, at index: Int) { calls.onHold?(held) }

    /// One that is momentary is only pressed. That is told once its hold was, and only if that wasn't for something else.
    override func activate(_ stop: Int) { if options.momentary { if stop == 0, canSwitch(0), !isGone { calls.onPress?() } } else { super.activate(stop) } }
    override func canSwitch(_ index: Int) -> Bool { off("on") == nil }
    override func canAmount(_ index: Int) -> Bool { off("amount") == nil }
    /// One whose switch can't be used still has its amount.
    override func canUse(_ stop: Int) -> Bool { canSwitch(0) || !options.momentary && canAmount(0) }
    override func own(_ index: Int) -> String? { ask(calls.amountSays, state(index).amount, ends: form.way.ends) }
    override var wordsNow: [String?] { [own(0)] }
    /// Other words for the amount. Words are for the value that they name, so it doesn't matter whether they are said before it or after it. Nothing: the kit writes percent.
    public func setAmountSays(_ says: (@MainActor (Double) -> String)?) {
        (options.amountSays, calls.amountSays) = (says, says)
        saysAnew()
    }
    override func words(at index: Int) -> String { options.momentary ? isTaken ? ArxWords.held : ArxWords.notHeld : super.words(at: index) }

    override var stops: Int { 1 }
    override var turnsWhileDown: Bool { !options.momentary && canAmount(0) }
    override func hasUse(ofPart part: Int) -> Bool { canAmount(0) }
    /// With nothing left that a hand could do there it isn't held any more either, and wasn't pressed.
    override func partsChanged() { if !canUse(0) { interrupted() } }
    override func hasPart(_ part: String) -> Bool { part == "on" || part == "amount" && !options.momentary }
    override func stop(ofPart part: String) -> Int? { part == "on" ? 0 : nil }
    override var isTogether: Bool { !options.momentary }
    override var endings: [String] { options.momentary ? [""] : ["", form.suffix] }
    /// Its switch and its amount. One that is momentary is an action that says whether it is held.
    override public var affordances: [Affordance] {
        guard options.momentary else {
            var all = offer(0)
            for (index, part) in ["on", "amount"].enumerated() { say(part, of: &all[index]) }
            return all
        }
        var one = about(.action)
        (one.label, one.held) = (name(of: 0), isTaken)
        say("on", of: &one)
        return [one]
    }
    /// Uses one of them.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome { options.momentary ? pressed(operation) : operate(at: 0, isAmount: id != self.id, operation) }
    /// What it has.
    override public var reads: String { ArxWords.labelAndValue(label: name(of: 0), value: words(at: 0)) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(CellFace(model: self)) }
}

// MARK: - A grid

/// The model of rows and columns of lit pads. Each is known by the ids of its row and its column, and never by its number.
@MainActor @Observable public final class CellGridModel: CelledModel<CellGridOptions> {
    /// The names of its rows, each with its id.
    public private(set) var rows: [Choice]
    /// The same of its columns.
    public private(set) var columns: [Choice]
    @ObservationIgnored private var ends: [String] = []
    /// For a binding: what all of them have, whenever a person changed one.
    @ObservationIgnored var kept: (@MainActor ([GridCell]) -> Void)?

    /// Makes a grid.
    public init(_ options: CellGridOptions = CellGridOptions()) {
        (rows, columns) = (options.rows.named, options.columns.named)
        super.init(options, id: options.id, label: options.label, width: options.width)
        name()
        put(read(options.cells))
    }

    private var count: Int { rows.count * columns.count }
    private func place(_ index: Int) -> (row: String, column: String) { (rows[index / columns.count].id, columns[index % columns.count].id) }
    private func find(_ row: String, _ column: String) -> Int? {
        rows.firstIndex { $0.id == row }.flatMap { y in columns.firstIndex { $0.id == column }.map { y * columns.count + $0 } }
    }
    /// A row "a" with a column "b-c" isn't a row "a-b" with a column "c", so two that would have the same id get a number.
    private func name() {
        ends = Words.unique(["", form.suffix].flatMap { amount in (0..<count).map { index in "-\(place(index).row)-\(place(index).column)\(amount)" } })
    }
    private func read(_ cells: [GridCell], twoSided: Bool? = nil) -> [CellState] {
        var all = Array(repeating: CellState(), count: count), said: Set<Int> = []
        // Of two for the same pad the first counts, as everywhere: what a person changes is kept there, too
        for one in cells { if let at = find(one.row, one.column), said.insert(at).inserted { all[at] = CellState(on: one.on, amount: fit(one.amount, twoSided: twoSided), isKept: one.held, color: one.color) } }
        return all
    }

    override func given(_ new: CellGridOptions, before old: CellGridOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        let isOther = new.rows != old.rows || new.columns != old.columns
        // Those that a person has changed since the app said what they are
        var theirs: Set<[String]> = []
        if isOther || new.twoSided != old.twoSided {
            let was = read(old.cells, twoSided: old.twoSided)
            theirs = Set(states.indices.filter { states[$0] != was[$0] }.map { [place($0).row, place($0).column] })
        }
        if isOther { setNames(rows: new.rows, columns: new.columns) }
        if new.cells != old.cells { setCells(new.cells) } else if isOther || new.twoSided != old.twoSided {
            let said = read(new.cells)          // One may have its place only now, and what it was said to be with it
            put(states.enumerated().map { index, one in
                guard theirs.contains([place(index).row, place(index).column]) else { return said[index] }
                var one = one
                one.amount = fit(one.amount)
                return one
            })
        }
    }
    override var standing: [Double] { states.flatMap { [$0.on ? 1 : 0, $0.amount] } }
    override func agree(with options: CellGridOptions, on names: Set<String>) { if names.contains("cells") { setCells(options.cells) } }

    override var unnamed: String { "grid" }
    override var tone: Tone { options.tone }
    override var form: AmountForm { AmountForm(isTwoSided: options.twoSided, step: options.step, marks: options.amountMarks, standard: options.amountResetTo, ending: options.amountEnding) }
    /// What tells that one isn't held any more, by the names that it has now.
    private func lettingGo(of index: Int) -> @MainActor () -> Void {
        let at = place(index)
        return { [weak self] in self?.calls.onHold?(at.row, at.column, false) }
    }
    override func ending(at index: Int) -> String { ends[index] }
    override func amountEnding(at index: Int) -> String { ends[count + index] }
    override func name(of index: Int) -> String {
        guard (0..<count).contains(index) else { return "" }
        let row = rows[index / columns.count], column = columns[index % columns.count]
        return ArxWords.labelAndPart(label: row.label.isEmpty ? row.id : row.label, part: column.label.isEmpty ? column.id : column.label)
    }

    /// Those that are on, are kept, or have an amount or a colour.
    public var cells: [GridCell] {
        states.enumerated().compactMap { index, one in
            guard one != CellState() else { return nil }
            let at = place(index)
            return GridCell(row: at.row, column: at.column, on: one.on, amount: one.amount, color: one.color, held: one.isKept)
        }
    }
    /// All of them: one that isn't named is off. Doesn't call back.
    public func setCells(_ cells: [GridCell]) { put(read(cells)) }

    /// Others, or the same in another order. Each cell stays what it is and the dial stays on its own, by the ids. If that is gone it stays at the number, and its context gets
    /// another key.
    public func setNames(rows: [Choice], columns: [Choice]) {
        let before = (0..<count).map { (state: state($0), at: place($0)) }, ends = Dictionary(taken.map { ($0, lettingGo(of: $0)) }) { $1 }
        (self.rows, self.columns) = (rows.named, columns.named)
        name()
        var all = Array(repeating: CellState(), count: count)
        for one in before { if let at = find(one.at.row, one.at.column) { all[at] = one.state } }
        func now(_ index: Int) -> Int? { before.indices.contains(index) ? find(before[index].at.row, before[index].at.column) : nil }
        rearrange(all, hands: now, dial: now, ends: ends)
    }

    /// A person at a dial of its own for the amounts went so many steps for this cell.
    public func nudge(row: String, column: String, by steps: Int) { if let at = find(row, column) { dialed(at: at, by: steps) } }
    /// The number of the place that a hand has, from 0.
    public var heldByHand: Int? { inHand }

    override func keep() { kept?(cells) }
    override func tell(on: Bool, at index: Int) { if (0..<count).contains(index) { calls.onChange?(place(index).row, place(index).column, on) } }
    override func tell(amount: Double, at index: Int) { if (0..<count).contains(index) { calls.onAmount?(place(index).row, place(index).column, amount) } }
    override func tell(held: Bool, at index: Int) { if (0..<count).contains(index) { calls.onHold?(place(index).row, place(index).column, held) } }

    override var stops: Int { count }
    override var endings: [String] { [""] + ends }
    /// For each cell, row by row, its switch and its amount.
    override public var affordances: [Affordance] { (0..<count).flatMap { offer($0) } }
    /// Uses one of them.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard id.hasPrefix(self.id), let at = ends.firstIndex(of: String(id.dropFirst(self.id.count))) else { return .unknown }
        return operate(at: at % max(1, count), isAmount: at >= count, operation)
    }
    /// Only those that have something to say, as there may be many.
    override public var reads: String {
        let all = states.indices.filter { !state($0).isEmpty || isHeld(at: $0) }.map { ArxWords.labelAndValue(label: name(of: $0), value: words(at: $0)) }
        let says = all.isEmpty ? ArxWords.allOff : ArxWords.joined(all)
        return label.isEmpty ? says : ArxWords.labelAndValue(label: label, value: says)
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(CellGridFace(model: self)) }
}
