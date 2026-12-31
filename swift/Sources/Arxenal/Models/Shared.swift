import ArxenalMath
import SwiftUI

// What several components share

// MARK: - On or off

/// Options of something that is on or off.
public protocol TogglingOptions: ArxOptions {
    /// Whether it is on at first. Nothing: nobody knows it.
    var startsOn: Bool? { get }
    /// What is called when a person switched it.
    var told: (@MainActor (Bool) -> Void)? { get set }
    /// What it is put back to.
    var resetTo: Bool? { get }
    /// It is of the moment.
    var passing: Bool { get }
}

// What only some have
extension TogglingOptions {
    /// Nobody said it.
    public var resetTo: Bool? { nil }
    /// It stays what it is.
    public var passing: Bool { false }
}

extension ToggleOptions: TogglingOptions {
    /// Whether it is on at first.
    public var startsOn: Bool? { on }
    /// What is called when a person used it.
    public var told: (@MainActor (Bool) -> Void)? { get { onChange } set { onChange = newValue } }
}

extension CheckboxOptions: TogglingOptions {
    /// Whether it is on at first.
    public var startsOn: Bool? { on }
    /// What is called when a person used it.
    public var told: (@MainActor (Bool) -> Void)? { get { onChange } set { onChange = newValue } }
}

extension ChipOptions: TogglingOptions {
    /// Whether it is on at first.
    public var startsOn: Bool? { on }
    /// What is called when a person used it.
    public var told: (@MainActor (Bool) -> Void)? { get { onChange } set { onChange = newValue } }
}

extension AccordionOptions: TogglingOptions {
    /// Whether it is on at first.
    public var startsOn: Bool? { open }
    /// What is called when a person used it.
    public var told: (@MainActor (Bool) -> Void)? { get { onChange } set { onChange = newValue } }
}

/// Something that is on or off.
@MainActor @Observable public class TogglingModel<Options: TogglingOptions>: OptionsComponent<Options> {
    /// Whether it is on. False as well while nobody knows it.
    public private(set) var isOn = false
    /// Whether anybody knows how it is. If not it is neither on nor off.
    public private(set) var isKnown = true

    override init(_ options: Options, id: String, label: String, width: ArxWidth = .natural) {
        super.init(options, id: id, label: label, width: width)
        (isOn, isKnown) = (options.startsOn ?? false, options.startsOn != nil)
    }

    /// Switches it from code. Doesn't call `onChange`.
    public func setOn(_ on: Bool) {
        guard on != isOn || !isKnown else { return }
        (isOn, isKnown) = (on, true)
        changed()
    }

    /// Nobody knows any more how it is, until somebody says it. Only for what can say so: a switch.
    func forget() {
        guard isKnown else { return }
        (isOn, isKnown) = (false, false)
        changed()
    }
    /// What the app says that it is, or that nobody knows it.
    private func say(_ on: Bool?) { if let on { setOn(on) } else { forget() } }

    /// A person, or somebody who asked for it, says which way: calls back if it is another one.
    private func land(_ on: Bool) {
        guard on != isOn || !isKnown else { return }
        setOn(on)
        calls.told?(on)
    }

    /// Switches it over as if someone pressed it, and calls `onChange`. Does nothing while nobody knows how it is, as nothing says what the other way is.
    public func flip() { if isKnown { land(!isOn) } }

    /// Puts it back to `resetTo`, as if a person did it.
    public func reset() { if let to = options.resetTo { land(to) } }

    /// Replaces the callback.
    public func onChange(_ told: (@MainActor (Bool) -> Void)?) {
        calls.told = told
    }

    override var standing: [Double] { isKnown ? [isOn ? 1 : 0] : [] }
    override func agree(with options: Options, on names: Set<String>) { say(options.startsOn) }

    override func given(_ new: Options, before old: Options) {
        if new.startsOn != old.startsOn { say(new.startsOn) }
    }

    override var stops: Int { 1 }
    override func activate(_ stop: Int) { flip() }

    /// A toggle.
    override public var affordances: [Affordance] {
        var one = about(.toggle)
        (one.on, one.isKnown, one.standardOn, one.passing) = (isOn, isKnown, options.resetTo, options.passing)
        return [one]
    }

    /// Flips or sets it.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        operation.switches(isKnown ? isOn : nil) { land($0) }
    }
}

extension ArxOperation {
    /// What comes of it for something that is on or off. It has to say which way, and if that is so already nothing happens.
    @MainActor func switches(_ isOn: Bool, _ flip: () -> Void) -> Outcome { switches(.some(isOn)) { _ in flip() } }

    /// The same where nobody may know how it is. Then either way is another one.
    @MainActor func switches(_ isOn: Bool?, _ land: (Bool) -> Void) -> Outcome {
        let wanted: Bool? = switch self {
        case .flip(let on): on
        case .set(1): true
        case .set(0): false
        default: nil
        }
        switch self {
        case .flip, .set, .write: break
        default: return .unsupported
        }
        guard let wanted else { return .badArguments }
        if wanted != isOn { land(wanted) }
        return .done
    }
}

// MARK: - One of a few

/// Options of something that shows a few choices.
public protocol ChoosingOptions: ArxOptions {
    /// What there is to choose from.
    var all: [Choice] { get }
    /// Which one is chosen at first.
    var starts: Int { get }
    /// What is called when a person chose one.
    var told: (@MainActor (Int) -> Void)? { get set }
    /// The id of the one that it is put back to.
    var resetTo: String { get }
}

extension ChoosingOptions {
    /// Nobody said it.
    public var resetTo: String { "" }
}

extension SegmentedOptions: ChoosingOptions {
    /// What there is to choose from.
    public var all: [Choice] { choices }
    /// Where it is at first.
    public var starts: Int { chosen }
    /// What is called when a person used it.
    public var told: (@MainActor (Int) -> Void)? { get { onChange } set { onChange = newValue } }
}

extension RadioOptions: ChoosingOptions {
    /// What there is to choose from.
    public var all: [Choice] { choices }
    /// Where it is at first.
    public var starts: Int { chosen }
    /// What is called when a person used it.
    public var told: (@MainActor (Int) -> Void)? { get { onChange } set { onChange = newValue } }
}

extension TabsOptions: ChoosingOptions {
    /// What there is to choose from.
    public var all: [Choice] { choices }
    /// Where it is at first.
    public var starts: Int { chosen }
    /// What is called when a person used it.
    public var told: (@MainActor (Int) -> Void)? { get { onChange } set { onChange = newValue } }
}

extension BreadcrumbOptions: ChoosingOptions {
    /// What there is to choose from.
    public var all: [Choice] { path }
    /// Where it is at first.
    public var starts: Int { -1 }
    /// What is called when a person used it.
    public var told: (@MainActor (Int) -> Void)? { get { onChange } set { onChange = newValue } }
}

extension [Choice] {
    /// Each with an id of its own, made from its label if it has none.
    var named: [Choice] {
        let ids = Words.unique(enumerated().map { Words.item(id: $1.id, label: $1.label, $0) })
        return zip(self, ids).map { choice, id in
            var one = choice
            one.id = id
            return one
        }
    }
}

extension [Choice] {
    /// Where one of others is among these, by its id. Nothing if it is gone.
    func moved(from others: [Choice], _ index: Int) -> Int? {
        others.indices.contains(index) ? firstIndex { $0.id == others[index].id } : nil
    }
}

/// One of a few, all of them visible. Each can have the focus, and a press chooses it.
@MainActor @Observable public class ChoosingModel<Options: ChoosingOptions>: OptionsComponent<Options> {
    /// The index of the chosen one. -1 for none.
    public private(set) var chosen = -1
    /// What there is to choose from.
    public private(set) var choices: [Choice] = []
    /// What was said to be chosen before there was anything to choose from.
    @ObservationIgnored private var waits: Int?

    override init(_ options: Options, id: String, label: String, width: ArxWidth = .natural) {
        super.init(options, id: id, label: label, width: width)
        choices = options.all.named
        start(at: options.starts)
    }

    private func start(at index: Int) {
        chosen = choices.indices.contains(index) ? index : -1
        waits = choices.isEmpty && index >= 0 ? index : nil
    }

    /// Chooses one from code. -1, or one that isn't there, chooses none. Doesn't call `onChange`.
    public func choose(_ index: Int) {
        let before = chosen
        start(at: index)
        if chosen != before { changed() }
    }

    /// Puts it back to `resetTo`, as if a person did it. Does nothing if that isn't there.
    public func reset() {
        guard let to = choices.firstIndex(where: { $0.id == options.resetTo }), to != chosen else { return }
        choose(to)
        calls.told?(to)
    }

    /// One of them is what is set. Otherwise they are only gone through.
    var setsOne: Bool { true }

    /// Other choices, or the same in another order. What is chosen and where the dial is stay, by their ids. If what was chosen is gone, none is. If
    /// what the dial was on is gone, it stays at that number, and what was meant for the one before is refused. Doesn't call back.
    public func setChoices(_ choices: [Choice]) {
        let before = self.choices
        self.choices = choices.named
        if let waits, before.isEmpty {
            start(at: waits)
        } else {
            chosen = self.choices.moved(from: before, chosen) ?? -1
        }
        stage?.stops(of: self) { self.choices.moved(from: before, $0) }
        changed()
    }

    /// Replaces the callback.
    public func onChange(_ told: (@MainActor (Int) -> Void)?) {
        calls.told = told
    }

    override var standing: [Double] { [Double(chosen)] }
    override func agree(with options: Options, on names: Set<String>) { choose(options.starts) }

    override func given(_ new: Options, before old: Options) {
        if new.all != old.all { setChoices(new.all) }
        if new.starts != old.starts { choose(new.starts) }
    }

    override var stops: Int { choices.count }

    override func activate(_ stop: Int) {
        guard choices.indices.contains(stop) else { return }
        choose(stop)
        calls.told?(stop)       // Also when it was chosen already
    }

    /// The one that its list says is focused. -1 for none.
    private var pointed: Int {
        let at = focusedStop ?? chosen
        return at < choices.count ? at : -1
    }

    /// Its choices, and which of them is set.
    override public var affordances: [Affordance] {
        var one = about(.list)
        one.items = choices.enumerated().map { AffordanceItem(id: $1.id, label: $1.label, chosen: setsOne && $0 == chosen) }        // In one that only leads somewhere nothing is chosen, whoever went there
        one.total = choices.count
        one.focused = pointed >= 0 ? pointed : nil
        if setsOne { one.sets(standard: options.resetTo) }
        return [one]
    }

    /// Moves the focus in it, or chooses one.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        switch operation {
        case .move(let delta):
            guard !choices.isEmpty else { return .noEffect }
            let to = clamp(0, pointed + clamp(-choices.count, delta, choices.count), choices.count - 1)
            return focus(to)
        case .focus(let index):
            return focus(index ?? -1)
        case .select(let option):
            guard !choices.isEmpty else { return .noEffect }
            guard let at = option.flatMap({ $0.isEmpty ? nil : $0 }).map({ id in choices.firstIndex { $0.id == id } }) ?? pointed, at >= 0 else { return .unknownOption }
            activate(at)
            return .done
        default:
            return .unsupported
        }
    }

    private func focus(_ index: Int) -> Outcome {
        guard choices.indices.contains(index) else { return .badArguments }
        guard index < stops else { return .noEffect }       // The last part of a path is in the list, and not for the dial
        stage?.turn(to: self, stop: index)
        changed()
        return .done
    }
}

// MARK: - A number

/// Options of a number between two others.
public protocol RangedOptions: ArxOptions {
    /// Where it is at first. Nothing, or what isn't a number: nobody knows it.
    var starts: Double? { get }
    /// What it is between.
    var ends: (min: Double, max: Double) { get }
    /// How far a step goes.
    var each: Double { get }
    /// What it counts.
    var counts: String { get }
    /// What is called when a person changed it.
    var told: (@MainActor (Double) -> Void)? { get set }
    /// Values that matter.
    var marks: [RangeMark] { get set }
    /// Which values its whole steps have.
    var scale: RangeScale? { get }
    /// How many whole steps there are on a scale.
    var steps: Int { get }
    /// What it is put back to.
    var defaultValue: Double? { get }
    /// Asked what to write in place of the number and its unit.
    var says: (@MainActor (Double) -> String)? { get set }
    /// The number means nothing to a person, so nothing is written for a value that has no words.
    var onlySays: Bool { get set }
    /// Where what is lit begins.
    var fill: FillFrom { get }
    /// Or at this value.
    var fillFrom: Double? { get }
    /// It goes back when a hand lets go of it.
    var sprung: Bool { get }
    /// Where the control in the hand stands, if that can't be moved for the value.
    var pickup: Double? { get }
    /// From when on that has the value.
    var takesHold: TakesHold { get }
    /// Every control has to reach the value first, whatever anybody has chosen for it.
    var mustReach: Bool { get set }
    /// It is of the moment.
    var passing: Bool { get }
}

// What only some have
extension RangedOptions {
    /// Values that matter.
    public var marks: [RangeMark] { get { [] } set {} }
    /// It has none.
    public var scale: RangeScale? { nil }
    /// It has none.
    public var steps: Int { 0 }
    /// Nobody said it.
    public var defaultValue: Double? { nil }
    /// The number is written.
    public var says: (@MainActor (Double) -> String)? { get { nil } set {} }
    /// It does.
    public var onlySays: Bool { get { false } set {} }
    /// From 0 on.
    public var fill: FillFrom { .zero }
    /// From nowhere else.
    public var fillFrom: Double? { nil }
    /// It stays where it is.
    public var sprung: Bool { false }
    /// There is none.
    public var pickup: Double? { nil }
    /// Nothing takes hold of it.
    public var takesHold: TakesHold { .pickup }
    /// Nobody asks for it.
    public var mustReach: Bool { get { false } set {} }
    /// It stays what it is.
    public var passing: Bool { false }

    /// How it goes from the lowest to the highest.
    var way: Way { Way(min: ends.min, max: ends.max, step: each, scale: scale, steps: steps, marks: marks.map(\.wanted)) }
}

extension RangeMark {
    var wanted: Way.Wanted { .init(value: value, at: at, word: word) }
}

/// Options that have their value, their ends, their step and their unit under these names.
public protocol PlainRangedOptions: RangedOptions {
    /// Its lower end.
    var min: Double { get }
    /// Its upper end.
    var max: Double { get }
    /// How far a step goes.
    var step: Double { get }
    /// What it counts.
    var unit: String { get }
    /// Called when a person changed it.
    var onChange: (@MainActor (_ value: Double) -> Void)? { get set }
}

extension PlainRangedOptions {
    /// What it is between.
    public var ends: (min: Double, max: Double) { (min, max) }
    /// How far a step goes.
    public var each: Double { step }
    /// What it counts.
    public var counts: String { unit }
    /// What is called when a person used it.
    public var told: (@MainActor (Double) -> Void)? { get { onChange } set { onChange = newValue } }
}

extension SliderOptions: PlainRangedOptions {
    /// Where it is at first.
    public var starts: Double? { value }
}
extension FaderOptions: PlainRangedOptions {
    /// Where it is at first.
    public var starts: Double? { value }
}
extension DialOptions: PlainRangedOptions {
    /// Where it is at first.
    public var starts: Double? { value }
}
extension NumberOptions: PlainRangedOptions {
    /// Where it is at first.
    public var starts: Double? { value }
}

extension RatingOptions: RangedOptions {
    /// Where it is at first.
    public var starts: Double? { Double(value) }
    /// What it is between.
    public var ends: (min: Double, max: Double) { (0, Double(max)) }
    /// How far a step goes.
    public var each: Double { 1 }
    /// What it counts.
    public var counts: String { "" }
    /// What is called when a person used it.
    public var told: (@MainActor (Double) -> Void)? {
        get {
            guard let onChange else { return nil }
            return { value in onChange(Int(value)) }
        }
        set {
            guard let newValue else { return onChange = nil }
            onChange = { value in newValue(Double(value)) }
        }
    }
}

/// The nearest step between two ends.
func fitted(_ value: Double, min: Double, max: Double, step: Double) -> Double { Way(min: min, max: max, step: step).fit(value) }

extension ArxOperation {
    /// The value that a `set` asks for on this way. Nothing if it makes no sense there. A value that is sent is taken as it is, also if it lies between two steps of a scale: only
    /// turns and fingers go by steps.
    func asked(on way: Way) -> Double? {
        switch self {
        case .set(let value) where value.isFinite: way.isScaled ? way.kept(value, or: value) : value
        case .go(let at) where way.isScaled: way.value(at: at)
        default: nil
        }
    }
}

extension Affordance {
    /// What a range says of its way, and where it is on that.
    mutating func go(by way: Way, at value: Double) {
        (self.value, min, max, step, marks) = (value, way.min, way.max, way.step, way.marks)
        if way.isScaled { (scale, steps, at) = (way.scale.scale, way.steps, way.at(value)) }
    }
}

/// A number between two others. The dial changes it once it is held.
@MainActor @Observable public class RangedModel<Options: RangedOptions>: OptionsComponent<Options> {
    /// Where it is. The lowest value while nobody knows it.
    public private(set) var value = 0.0
    /// Whether anybody knows the value. If not it is no 0: it can be set, and not turned.
    public private(set) var isKnown = true
    /// How it goes from the lowest to the highest, with a scale or without one.
    public private(set) var way = Way(min: 0, max: 0)
    /// What it counts.
    public private(set) var unit = ""
    /// Where the control in the hand stands, if there is one.
    private var hand = Pickup()
    /// The direction in which the dial came to the mark that it is on: one more step that way leaves it.
    @ObservationIgnored private var leaving = 0
    /// Nobody has changed the value since the options said it. So with other ends what they said counts again.
    @ObservationIgnored private var isAsGiven = true
    /// A finger moves it, so nothing glides.
    private(set) var isDragged = false
    /// What that finger has is the hollow cap, and not the value.
    @ObservationIgnored private var dragsControl = false

    override init(_ options: Options, id: String, label: String, width: ArxWidth = .natural) {
        super.init(options, id: id, label: label, width: width)
        way = options.way
        unit = options.counts
        // What isn't a number was never said by anybody, so it isn't the lowest one
        (value, isKnown) = (way.kept(options.starts ?? .nan, or: way.min), options.starts?.isFinite == true)
        if let at = options.pickup { if followsHand { _ = hand.moved(to: at, on: way, value: known, takesHold: holdWay) } else { hand.lies(at: at, on: way, value: known) } }
    }
    /// The value, if anybody knows it.
    private var known: Double? { isKnown ? value : nil }

    /// Its lower end.
    public var min: Double { way.min }
    /// Its upper end.
    public var max: Double { way.max }
    /// How far a step goes. With a scale it says nothing.
    public var step: Double { way.step }
    /// The step that it is on, from 0. If the value lies between two it is the nearest one. Nothing without a scale, or while nobody knows the value.
    public var at: Int? { way.isScaled && isKnown ? way.at(value) : nil }

    /// The value on its way to a new one. Views animate by themselves, so it is where it goes.
    public var shown: Double { value }

    /// Everything that changes the value comes through here.
    private func go(to value: Double) {
        (self.value, isKnown) = (value, true)
        hand.valueIs(value, on: way)
        changed()
    }

    /// Sets it from code, between its ends. It is taken as it is, also between two steps of a scale. What isn't a number changes nothing. Doesn't call `onChange`.
    public func setValue(_ value: Double) {
        guard value.isFinite, !waits(0, { [weak self] in self?.setValue(value) }) else { return }
        let value = way.kept(value, or: self.value)
        guard value != self.value || !isKnown else { return }
        (leaving, isAsGiven) = (0, false)
        go(to: value)
    }

    /// Nobody knows the value any more. A control in the hand that has it keeps it. Only for what can say so: ``PlainRangedOptions``.
    func forgetValue() {
        guard !waits(0, { [weak self] in self?.forgetValue() }), isKnown else { return }
        (value, isKnown, leaving) = (way.min, false, 0)
        changed()
    }
    /// What the app says that it is, or that nobody knows it.
    private func say(_ value: Double?) {
        if let value { setValue(value) } else { forgetValue() }
        isAsGiven = value?.isFinite != false
    }

    /// Another value and, at once, where the control in the hand stands, such as after others were recalled. The value is this one, and the control begins there: it didn't go past the
    /// value on its way, so it has it only if it stands on it. Doesn't call `onChange`.
    public func setValue(_ value: Double, control: Double?) {
        guard !waits(0, { [weak self] in self?.setValue(value, control: control) }) else { return }
        setValue(value)
        hand.forget()
        controlAt(control)
    }

    /// Goes to a step of a range with a scale, as far as there are any. Doesn't call `onChange`. Without a scale it does nothing.
    public func go(toStep step: Int) {
        if way.isScaled { setValue(way.value(at: step)) }
    }

    /// Changes its ends and its step. The value stays between them.
    public func setRange(min: Double, max: Double, step: Double) { take(way: Way(min: min, max: max, step: step, scale: options.scale, steps: options.steps, marks: options.marks.map(\.wanted))) }

    /// Other values that matter.
    public func setMarks(_ marks: [RangeMark]) {
        options.marks = marks
        take(way: Way(min: min, max: max, step: step, scale: options.scale, steps: options.steps, marks: marks.map(\.wanted)))
    }

    /// Another function that says what to write in place of the number and its unit. Call it as well when the same one would answer something else. `only`: as the option `onlySays`, or as it was.
    public func setSays(_ says: (@MainActor (Double) -> String)?, only: Bool? = nil) {
        (options.says, calls.says) = (says, says)
        if let only { (options.onlySays, calls.onlySays) = (only, only) }
        saysAnew()
    }

    private func take(way: Way) {
        self.way = way
        leaving = 0
        hand.letGo()            // It is another way
        guard isKnown else {
            value = way.min
            return changed()
        }
        go(to: way.kept(value, or: way.min))
    }

    /// Changes it by so many steps, as if someone turned, but for marks: those hold only a dial.
    /// Nothing while nobody knows the value, as nothing says what one step more would be.
    public func nudge(_ steps: Int) { if isKnown { land(way.moved(value, by: steps)) } }

    /// Replaces the callback.
    public func onChange(_ told: (@MainActor (Double) -> Void)?) { calls.told = told }

    /// A person, or somebody who asked for it, set it to exactly this: calls back if it is another one.
    private func land(_ value: Double, leaving: Int = 0) {
        self.leaving = leaving
        guard value.isFinite, value != self.value || !isKnown else { return }
        isAsGiven = false
        go(to: value)
        outdated()
        if !isGone { calls.told?(value) }
    }

    /// From a finger or the dial, to the nearest step.
    func put(_ value: Double) {
        if value.isFinite { land(way.fit(value)) }
    }

    /// Where a value is drawn, from 0 to 1.
    func fraction(_ value: Double) -> Double { way.place(of: value) }
    func value(at fraction: Double) -> Double { way.under(share: fraction) }
    /// What is written in place of a number and its unit, or nothing.
    func saying(_ value: Double) -> String { ask(calls.says, value, ends: way.ends) ?? "" }
    func words(_ value: Double) -> String {
        let says = saying(value)
        return says.isEmpty && !options.onlySays ? way.text(value, unit: unit) : says
    }
    /// The same to hear, where something has to be there: no number of ours, and no percentage of the system's.
    private func heard(_ value: Double) -> String { Words.heard(words(value)) }
    /// What others get of that: its words, nothing where they are to write the number, or no words where nobody is to.
    private var said: String? {
        let says = isKnown ? saying(value) : ""
        return !isKnown || says.isEmpty && !options.onlySays ? nil : says
    }
    override var wordsNow: [String?] { [said] }
    /// The value as it is written, or `--`.
    var written: String { isKnown ? words(value) : unknownText }
    /// The same to hear.
    var spoken: String { isKnown ? heard(value) : ArxWords.notKnown }
    /// The longest that can be written here.
    var widest: String {
        var all = [words(max), words(min)]
        if way.isScaled { all += [words(way.value(at: 1)), words(way.value(at: way.steps - 1))] }
        if options.onlySays { all += [way.text(max, unit: unit), way.text(min, unit: unit)] }        // So that nothing moves while there are no words
        if calls.says != nil { all += (0...10).map { words(way.under(share: Double($0) / 10)) } }
        return all.reduce("") { $1.count > $0.count ? $1 : $0 }
    }
    /// What is lit of its track.
    var filled: ClosedRange<Double> { !isKnown ? 0...0 : way.lit(value, fill: options.fill, from: options.fillFrom) }

    // MARK: Back to where it was

    /// What it is put back to, if anybody said that.
    private var standard: Double? { options.defaultValue.flatMap { $0.isFinite ? way.taken($0, or: way.min) : nil } }
    /// Where a spring rests: exactly there, also if no step is.
    private var rest: Double { way.kept(options.defaultValue ?? 0, or: way.kept(0, or: way.min)) }
    /// Puts it back to its default, as if a person did it.
    public func reset() {
        if let standard { land(standard) }
    }

    // MARK: A control in the hand that stands somewhere else

    /// Whether that may change it: not while this is disabled, hidden or covered. No finger gets there then either.
    private var followsHand: Bool { canBeUsed && isOffered && stage?.onTop(self) ?? true }
    /// From when on it has the value: where a jump would do harm it always has to reach that.
    private var holdWay: TakesHold { options.mustReach ? .pickup : options.takesHold }

    override func covered() { lost() }
    /// It is disabled, hidden or covered, and has to be moved again after that.
    override func lost() {
        hand.letGo()
        hand.valueIs(known, on: way)
    }

    /// The control in the hand was moved, as the app hears it. From when on the value follows that, `takesHold` says. While this is disabled, hidden or covered it changes nothing, and has to be moved
    /// again after that. Nothing: there is none any more.
    public func controlAt(_ at: Double?) {
        guard let at, at.isFinite else {
            hand.forget()
            changed()
            return
        }
        guard followsHand else {
            hand.lies(at: at, on: way, value: known)
            return changed()
        }
        if hand.moved(to: at, on: way, value: known, takesHold: holdWay) {
            let to = hand.target(on: way)
            (value, isKnown, leaving) = (to, true, 0)
            changed()
            outdated()
            if !isGone { calls.told?(to) }
        } else {
            changed()
        }
    }

    /// Another way for it to take hold. It counts from now on, and not for what a hand did before. What it has it keeps.
    func setTakesHold(how: TakesHold, _ keep: (TakesHold) -> Void) {
        guard how != options.takesHold else { return }
        keep(how)
        changed()
    }

    /// Where it stands and which way it has to go, while it has to reach the value.
    var control: (at: Double, up: Bool)? {
        let way = hand.way(on: self.way, to: known, takesHold: holdWay)
        guard way != 0, let at = hand.at else { return nil }
        return (self.way.fit(at), way > 0)
    }

    var controlWords: String { control.map { $0.up ? ArxWords.controlUp(value: heard($0.at)) : ArxWords.controlDown(value: heard($0.at)) } ?? "" }
    override var moreToHear: String { ArxWords.sentences([controlWords, super.moreToHear]) }

    /// What somebody hears while nobody knows the value, or while the control in the hand has to reach it: where that is, and which way it has to go.
    var readsControl: String {
        guard isKnown else { return label.isEmpty ? ArxWords.notKnown : ArxWords.labelAndValue(label: label, value: ArxWords.notKnown) }
        guard !controlWords.isEmpty || words(value).isEmpty else { return "" }
        let says = ArxWords.joined([heard(value), controlWords])
        return label.isEmpty ? says : ArxWords.labelAndValue(label: label, value: says)
    }

    // MARK: Fingers

    /// Whether the control in the hand is something that a finger can take: only where it has to reach the value.
    private var showsControl: Bool { hand.at != nil && isKnown && holdWay == .pickup }

    /// A finger drags it from there. While the control in the hand has to reach the value, the finger moves that, and the value only from where it reaches it on. Otherwise it drags the value itself.
    func drag(from start: Double, to share: Double) {
        beginDrag(from: start)
        guard isDragged, drags() else { return }
        if hand.at == nil || !isKnown { dragsControl = false }          // There is nothing left of what it took, and it doesn't come back to that
        guard dragsControl else {
            fingerHas()
            return land(way.under(share: share))
        }
        if hand.has { fingerHas() }
        controlAt(way.under(share: share))
        if hand.has { fingerHas() }           // Before that it is only the hollow cap, and no value yet
    }

    /// What it has is what it took, until it lifts: a value that it only just set is no reason to change to the control.
    func beginDrag(from start: Double) {
        guard grip == nil, drags() else { return }
        (isDragged, dragsControl) = (true, showsControl)
        if dragsControl {               // It jumps to the finger, which isn't going past the value
            hand.forget()
            controlAt(way.under(share: start))
        }
    }

    /// The finger went. What it does after it lost this one is for nobody.
    func dropped() {
        let dragged = isDragged && dragsControl
        (isDragged, dragsControl) = (false, false)
        dragEnded { was in
            if was, dragged, let control { leftControl(at: control.at) }
            if was, options.sprung, isHeld { stage?.letGo() }
        }
    }

    /// It dragged the control, and let go of it before that had reached the value.
    func leftControl(at: Double) {}

    /// A finger tapped it there. A tap holds nothing for long enough to move a spring.
    func tapped(at share: Double?) {
        tapHolds { [self] in if let share, !options.sprung { byHand { land(way.under(share: share)) } } }
    }

    override func interrupted() { (isDragged, dragsControl) = (false, false) }
    override var springs: Bool { options.sprung }

    // MARK: For the kit

    override var standing: [Double] { isKnown ? [value] : [] }
    override func agree(with options: Options, on names: Set<String>) {
        if names.contains("value") { say(options.starts) }
        if names.contains("pickup") { controlAt(options.pickup) }
    }

    /// Its way first, then the value on that, and then where the control in the hand stands beside that value: one by one they would mean something else in between.
    override func given(_ new: Options, before old: Options) {
        if new.way != old.way { take(way: new.way) }
        unit = new.counts
        let before = known
        if new.starts != old.starts || isAsGiven && new.way != old.way { say(new.starts) }
        if new.pickup != old.pickup {
            if isKnown, known != before { hand.forget() }        // Another value came with it, so the control stands there and didn't go past this one
            controlAt(new.pickup)
        }
    }

    override var stops: Int { 1 }
    override var holds: Bool { true }
    override var growsUpward: Bool { true }
    override func turned(_ steps: Int) {
        guard isKnown else { return }
        let to = way.turned(value, by: steps, leaving: leaving)
        land(to.value, leaving: to.leaving)
    }
    override func released() {
        leaving = 0
        if options.sprung, isKnown { land(rest) }       // While nobody set it there is nothing that would go back
    }

    /// A range.
    override public var affordances: [Affordance] {
        var one = about(.range)
        one.go(by: way, at: value)
        (one.isKnown, one.mustReach) = (isKnown, options.mustReach)
        (one.unit, one.says, one.sprung, one.control) = (unit, said, options.sprung, control?.at)
        if !isKnown { one.at = nil }
        one.passing = options.passing || options.sprung         // It is back as soon as nobody holds it
        if let standard = options.sprung ? rest : standard {
            one.standard = standard
            if way.isScaled { one.standardAt = way.at(standard) }
        }
        return [one]
    }

    /// Sets or nudges it.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        switch operation {
        case .set, .go:
            guard let asked = operation.asked(on: way) else { return .badArguments }
            if way.isScaled { land(asked) } else if !isKnown || asked != tidy(value) { put(asked) }     // What it is already may be between two steps, and stays
            return .done
        case .nudge(let delta):
            guard isKnown, way.moved(value, by: delta) != value else { return .noEffect }
            nudge(delta)
            return .done
        case .write:
            return .badArguments
        default:
            return .unsupported
        }
    }
}

// What a slider, a fader, a dial and a number have, and stars don't
extension RangedModel where Options: PlainRangedOptions {
    /// Nobody knows the value any more. A control in the hand that has it keeps it. Doesn't call `onChange`.
    public func setUnknown() { forgetValue() }
    /// Whether every control has to reach the value first, also those of others.
    public var mustReach: Bool { options.mustReach }
    /// The same from now on. What a control in the hand has it keeps.
    public func setMustReach(_ must: Bool) {
        guard must != options.mustReach else { return }
        options.mustReach = must
        changed()
    }
}

// What a view gives again only counts if it is something else than before
extension Component {
    func relabel(_ new: String, before old: String) {
        if new != old { setLabel(new) }
    }

    func rewidth(_ new: ArxWidth, before old: ArxWidth) {
        if new != old { setWidth(new) }
    }
}
