import ArxenalMath
import SwiftUI

/// The model of a slider.
@MainActor @Observable public final class SliderModel: RangedModel<SliderOptions> {
    /// Makes a slider.
    public init(_ options: SliderOptions = SliderOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
    }

    override func given(_ new: SliderOptions, before old: SliderOptions) {
        super.given(new, before: old)
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    /// While nobody knows the value, or the app has no words for it: that. Otherwise nothing, as the platform says the value itself.
    override public var reads: String { isKnown && !written.isEmpty ? "" : readsControl }

    override func view(_ content: AnyView?) -> AnyView { AnyView(SliderFace(model: self)) }
}

/// The model of a fader: a slider that stands, with a cap to hold it by.
@MainActor @Observable public final class FaderModel: RangedModel<FaderOptions> {
    /// How large it is as a part of something else, if nobody says.
    @ObservationIgnored var shortSize: PartSize?
    /// Makes a fader.
    public init(_ options: FaderOptions = FaderOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
    }

    override func given(_ new: FaderOptions, before old: FaderOptions) {
        super.given(new, before: old)
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    override func leftControl(at: Double) { if !isGone { calls.onControl?(at) } }

    /// From when on the control in the hand has the value.
    public var takesHold: TakesHold { options.takesHold }
    /// Another way for that. It counts from now on, and not for what a hand did before. What it has it keeps.
    public func setTakesHold(_ how: TakesHold) { setTakesHold(how: how) { options.takesHold = $0 } }

    /// That nobody knows the value, or while the control in the hand has to reach it, where that is and which way it has to go. Otherwise nothing.
    override public var reads: String { readsControl }

    /// A line beside its way, and what is written there.
    struct Tick: Hashable {
        var value: Double
        var text: String
        var isMark: Bool
    }

    /// Its marks, and the numbers of its ruler, as many as have room. Marks come first. `length` is how high its way is, and `line` how high small capitals are.
    func ticks(length: Double, line: Double, brief: Bool) -> [Tick] {
        guard !brief else { return way.marks.map { Tick(value: $0.value, text: "", isMark: true) } }
        let apart = line * 22 / 14 / Swift.max(1, length)
        var all: [Tick] = []
        func isFree(_ value: Double) -> Bool { all.allSatisfy { $0.text.isEmpty || abs(fraction($0.value) - fraction(value)) >= apart } }
        func number(_ value: Double) -> String {
            let says = saying(value)
            return says.isEmpty ? way.text(value) : says
        }
        for mark in way.marks {
            all.append(Tick(value: mark.value, text: isFree(mark.value) ? mark.word.isEmpty && options.ruler ? number(mark.value) : mark.word : "", isMark: true))
        }
        guard options.ruler else { return all }
        for value in way.ruled(most: Int(length / (line * 36 / 14))) where isFree(value) { all.append(Tick(value: value, text: number(value), isMark: false)) }
        return all
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(FaderFace(model: self)) }
}

/// The model of an arc dial.
@MainActor @Observable public final class DialModel: RangedModel<DialOptions> {
    /// How large it is as a part of something else, if nobody says.
    @ObservationIgnored var shortSize: PartSize?
    /// How far the knob of an endless one was turned, in degrees clockwise from the top. No value that the app sets changes it.
    public private(set) var knob = 0.0
    /// Where the finger was that turns an endless one, how far that brought it on its way, and the value that came of it.
    @ObservationIgnored private var finger: (angle: Double, share: Double, value: Double)?

    /// Makes a dial.
    public init(_ options: DialOptions = DialOptions()) { super.init(options, id: options.id, label: options.label) }

    /// From when on the control in the hand has the value.
    public var takesHold: TakesHold { options.takesHold }
    /// Another way for that. It counts from now on, and not for what a hand did before. What it has it keeps.
    public func setTakesHold(_ how: TakesHold) { setTakesHold(how: how) { options.takesHold = $0 } }

    /// That nobody knows the value, or while the control in the hand has to reach it, where that is and which way it has to go. Otherwise nothing.
    override public var reads: String { readsControl }

    /// For each step as far as the ring goes for one, also where there is no further, or a mark holds it: that is what the hand did.
    override func turned(_ steps: Int) {
        if options.endless { knob = Orientation.around(knob + Double(steps) * Gap.sweep / Double(way.count)) }
        super.turned(steps)
    }

    /// A finger turns an endless one, from wherever the value is, so nothing jumps. The angles are in degrees clockwise from the top.
    func follow(from start: Double, to angle: Double) {
        let from = finger ?? (start, fraction(value), value)
        if finger == nil { beginDrag(from: from.share) }
        guard isDragged else { return }
        let by = Orientation.turn(from: from.angle, to: angle)      // The shorter way
        knob = Orientation.around(knob + by)
        guard isKnown else {        // As with turns: there is nothing to go on from
            finger = (angle, from.share, value)
            return
        }
        // The app may have said another one meanwhile
        let share = clamp(0, (from.value == value ? from.share : fraction(value)) + by / Gap.sweep, 1)
        drag(from: share, to: share)
        finger = (angle, share, value)
    }

    override func dropped() {
        finger = nil
        super.dropped()
    }

    override func given(_ new: DialOptions, before old: DialOptions) {
        super.given(new, before: old)
        relabel(new.label, before: old.label)
    }

    override var letsFingersThrough: Bool { options.letsThrough }
    override func isDrawn(at place: CGPoint) -> Bool { (stopFrames[0] ?? frame).map { DialShape(isRing: !options.endless).has(CGPoint(x: place.x - $0.minX, y: place.y - $0.minY), in: $0.size) } ?? true }
    override func view(_ content: AnyView?) -> AnyView { AnyView(DialFace(model: self)) }
}

/// The model of a number between a minus and a plus.
@MainActor @Observable public final class NumberModel: RangedModel<NumberOptions> {
    /// Makes a number.
    public init(_ options: NumberOptions = NumberOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
    }

    override func given(_ new: NumberOptions, before old: NumberOptions) {
        super.given(new, before: old)
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    /// While nobody knows the value, or the app has no words for it: that. Otherwise nothing, as the platform says the value itself.
    override public var reads: String { isKnown && !written.isEmpty ? "" : readsControl }

    override func view(_ content: AnyView?) -> AnyView { AnyView(NumberFace(model: self)) }
}

/// The model of a rating.
@MainActor @Observable public final class RatingModel: RangedModel<RatingOptions> {
    /// Makes a rating.
    public init(_ options: RatingOptions = RatingOptions()) { super.init(options, id: options.id, label: options.label) }

    override var unnamed: String { "rating" }

    override func given(_ new: RatingOptions, before old: RatingOptions) {
        super.given(new, before: old)
        relabel(new.label, before: old.label)
    }

    /// Its label, or what it is.
    var called: String { label.isEmpty ? ArxWords.rating : label }
    /// A range, from no star to all of them.
    override public var affordances: [Affordance] {
        super.affordances.map { given in
            var one = given
            one.label = called
            return one
        }
    }

    /// The same star again takes it away.
    func tapped(star: Int) {
        put(Double(star) == value ? Double(star - 1) : Double(star))
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(RatingFace(model: self)) }
}

extension RangeSliderOptions {
    /// Its ends. What isn't a number is what it would be without one.
    var least: Double { min.isFinite ? min : 0 }
    var most: Double { Swift.max(least, max.isFinite ? max : Swift.max(least, 100)) }
}

/// The model of a range slider: from one number to another.
@MainActor @Observable public final class RangeSliderModel: OptionsComponent<RangeSliderOptions> {
    /// Where it starts.
    public private(set) var low: Double
    /// Where it ends.
    public private(set) var high: Double
    /// Which of the two the dial moves.
    private(set) var movesHigh = false

    /// Makes a range slider.
    public init(_ options: RangeSliderOptions = RangeSliderOptions()) {
        (low, high) = Self.kept(options.low, options.high, options)
        super.init(options, id: options.id, label: options.label, width: options.width)
    }

    override var standing: [Double] { [low, high] }
    override func agree(with options: RangeSliderOptions, on names: Set<String>) {
        set(low: names.contains("low") ? options.low : low, high: names.contains("high") ? options.high : high)
    }

    /// Between its ends. What isn't a number is what it was `before`, or the end if there was nothing before.
    private static func kept(_ low: Double, _ high: Double, _ options: RangeSliderOptions, before: (low: Double, high: Double)? = nil) -> (low: Double, high: Double) {
        let least = clamp(options.least, low.isFinite ? low : before?.low ?? options.least, max(options.least, options.most))
        return (least, clamp(least, high.isFinite ? high : before?.high ?? options.most, max(least, options.most)))
    }

    override func given(_ new: RangeSliderOptions, before old: RangeSliderOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.low != old.low || new.high != old.high || new.min != old.min || new.max != old.max {
            let was = Self.kept(old.low, old.high, old)
            set(low: new.low != old.low || low == was.low && old.low.isFinite ? new.low : low, high: new.high != old.high || high == was.high && old.high.isFinite ? new.high : high)
        }
    }

    private var step: Double { options.step > 0 && options.step.isFinite ? options.step : 1 }

    /// Sets both from code. Doesn't call `onChange`.
    public func set(low: Double, high: Double) {
        // What a finger has goes by the finger, and the other one is kept on its side of that
        let (least, most): (Double, Double)
        if waits(0, { [weak self] in if let self { set(low: low, high: self.high) } }) {
            (least, most) = (self.low, clamp(self.low, high.isFinite ? high : self.high, Swift.max(self.low, options.most)))
        } else if waits(1, { [weak self] in if let self { set(low: self.low, high: high) } }) {
            (least, most) = (clamp(options.least, low.isFinite ? low : self.low, self.high), self.high)
        } else {
            (least, most) = Self.kept(low, high, options, before: (self.low, self.high))
        }
        guard least != self.low || most != self.high else { return }
        self.low = least
        self.high = most
        changed()
    }

    /// A finger drags the one that is nearer to where it came down.
    func drag(from start: Double, to share: Double) {
        if grip == nil, drags() { take(high: isNearerHigh(start)) }
        guard drags() else { return }
        fingerHas(movesHigh ? 1 : 0)
        put(high: movesHigh, value(at: share))
    }

    func value(at share: Double) -> Double { options.least + (options.most - options.least) * share }

    /// True if the app was told, whatever it made of that.
    @discardableResult func put(high second: Bool, _ value: Double) -> Bool {
        guard value.isFinite, can(high: second) else { return false }
        let stepped = fitted(value, min: options.least, max: options.most, step: step)
        let new = second ? max(low, stepped) : min(high, stepped)
        guard new != (second ? high : low) else { return false }
        if second { high = new } else { low = new }
        changed()
        outdated(second ? 1 : 0)
        if !isGone { calls.onChange?(low, high) }
        return true
    }

    func take(high second: Bool) {
        if second != movesHigh { movesHigh = second }
    }

    func fraction(_ value: Double) -> Double {
        options.most > options.least ? clamp(0, (value - options.least) / (options.most - options.least), 1) : 0
    }

    /// Whether one of the two can be changed now.
    func can(high second: Bool) -> Bool { off(second ? "high" : "low") == nil }
    override func hasUse(ofPart part: Int) -> Bool { can(high: part == 1) }
    override func canUse(_ stop: Int) -> Bool { can(high: false) || can(high: true) }
    override func partsChanged() { if isHeld, !can(high: movesHigh) { stage?.letGo() } }

    /// Which of the two is nearer to a place on the track, of those that can be changed.
    func isNearerHigh(_ fraction: Double) -> Bool {
        guard can(high: false), can(high: true) else { return !can(high: false) }
        let there = options.least + (options.most - options.least) * fraction
        return abs(there - high) < abs(there - low) || there > high
    }

    override func hasPart(_ part: String) -> Bool { part == "low" || part == "high" }
    private var ends: ClosedRange<Double> { options.least...max(options.least, options.most) }
    /// The app's own words for one of the two.
    private func own(high second: Bool) -> String? { second ? ask(calls.highSays, high, ends: ends) : ask(calls.lowSays, low, ends: ends) }
    override var wordsNow: [String?] { [own(high: false), own(high: true)] }
    /// Other words for the lower end. Words are for the value that they name, so it doesn't matter whether they are said before it or after it. Nothing: the kit writes its number.
    public func setLowSays(_ says: (@MainActor (Double) -> String)?) {
        (options.lowSays, calls.lowSays) = (says, says)
        saysAnew()
    }
    /// The same for the upper one.
    public func setHighSays(_ says: (@MainActor (Double) -> String)?) {
        (options.highSays, calls.highSays) = (says, says)
        saysAnew()
    }

    /// What stands across from its label: "80 Hz - 3.6 kHz", or "to 3.6 kHz" while there are no words for the lower end.
    public var words: String {
        // Beside words of the app's a number has its unit, as they have theirs
        let isPlain = options.lowSays == nil && options.highSays == nil
        let low = own(high: false) ?? Words.number(low, step: step, unit: isPlain ? "" : options.unit), high = own(high: true) ?? Words.number(high, step: step, unit: options.unit)
        guard low.isEmpty || high.isEmpty else { return ArxWords.lowToHigh(low: low, high: high) }
        return low.isEmpty && high.isEmpty ? "" : low.isEmpty ? ArxWords.onlyTo(value: high) : ArxWords.onlyFrom(value: low)
    }
    /// One of the two for who doesn't see it.
    func spoken(high second: Bool) -> String { Words.heard(own(high: second) ?? Words.number(second ? high : low, step: step, unit: options.unit)) }

    override var endings: [String] { ["", "-low", "-high"] }
    override var stops: Int { 1 }
    override var holds: Bool { canUse(0) }
    override var growsUpward: Bool { true }
    override func turned(_ steps: Int) { put(high: movesHigh, (movesHigh ? high : low) + Double(steps) * step) }
    override func taken() { take(high: !can(high: false)) }

    override var hasSeveralParts: Bool { true }
    override func nextPart() -> Bool {
        guard !movesHigh, can(high: true) else { return false }
        movesHigh = true
        return true             // The second press is for the second number, the third lets go
    }

    /// Two ranges. Each ends where the other is.
    override public var affordances: [Affordance] {
        [false, true].map { second in
            var one = about(.range)
            one.id += second ? "-high" : "-low"
            let name = heardName(second ? "high" : "low", or: ""), all = called(.range)
            one.label = !name.isEmpty ? ArxWords.labelAndPart(label: all, part: name) : second ? ArxWords.to(label: all) : ArxWords.from(label: all)
            one.value = second ? high : low
            one.min = second ? low : options.least
            one.max = second ? options.most : high
            one.step = step
            one.unit = options.unit
            one.says = own(high: second)
            say(second ? "high" : "low", of: &one)
            return one
        }
    }

    /// Sets or nudges one of the two.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        let second = id == self.id + "-high"
        switch operation {
        case .set(let value):
            guard value.isFinite else { return .badArguments }
            put(high: second, value)
        case .nudge(let delta):
            return put(high: second, (second ? high : low) + Double(delta) * step) ? .done : .noEffect
        case .write: return .badArguments
        default: return .unsupported
        }
        return .done
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(RangeSliderFace(model: self)) }
}

// MARK: - To look at

/// The model of a progress bar.
@MainActor @Observable public final class ProgressModel: OptionsComponent<ProgressOptions> {
    /// How far along it is, from 0 to 1.
    public private(set) var value: Double

    /// Makes a progress bar.
    public init(_ options: ProgressOptions = ProgressOptions()) {
        value = options.value.isFinite ? clamp(0, options.value, 1) : 0
        super.init(options, id: "", label: options.label, width: options.width)
    }

    override func given(_ new: ProgressOptions, before old: ProgressOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.value != old.value { set(new.value) }
    }

    /// Says how far along it is, from 0 to 1. What isn't a number changes nothing.
    public func set(_ value: Double) { if value.isFinite { self.value = clamp(0, value, 1) } }
    /// Its name, and how far along it is.
    override public var reads: String { ArxWords.labelAndValue(label: label.isEmpty ? ArxWords.progress : label, value: Words.percent(value)) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(ProgressFace(model: self)) }
}

/// The model of a progress ring.
@MainActor @Observable public final class ProgressRingModel: OptionsComponent<ProgressRingOptions> {
    /// How far along it is, from 0 to 1.
    public private(set) var value: Double

    /// Makes a progress ring.
    public init(_ options: ProgressRingOptions = ProgressRingOptions()) {
        value = options.value.isFinite ? clamp(0, options.value, 1) : 0
        super.init(options, id: "", label: "")
    }

    override func given(_ new: ProgressRingOptions, before old: ProgressRingOptions) {
        if new.value != old.value { set(new.value) }
    }

    /// Says how far along it is, from 0 to 1. What isn't a number changes nothing.
    public func set(_ value: Double) { if value.isFinite { self.value = clamp(0, value, 1) } }
    /// Changes the words in the middle. Without any it is the percentage.
    public func setText(_ text: String) { options.text = text }
    /// The words in the middle.
    var words: String { options.text.isEmpty ? Words.percent(value) : options.text }
    /// What is in its middle.
    override public var reads: String { ArxWords.labelAndValue(label: ArxWords.progress, value: words) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(ProgressRingFace(model: self)) }
}

/// The model of a gauge.
@MainActor @Observable public final class GaugeModel: OptionsComponent<GaugeOptions> {
    /// What was measured. If it isn't a number it isn't known.
    public private(set) var value: Double
    /// Whether there is anything to show.
    public var isKnown: Bool { value.isFinite }

    /// Makes a gauge.
    public init(_ options: GaugeOptions = GaugeOptions()) {
        value = options.value
        super.init(options, id: "", label: options.label)
    }

    override func given(_ new: GaugeOptions, before old: GaugeOptions) {
        relabel(new.label, before: old.label)
        if new.value != old.value { set(new.value) }
    }

    /// Changes what was measured.
    public func set(_ value: Double) { self.value = value }
    var words: String { Words.number(value, step: options.step, unit: options.unit) }
    /// Its name, and what was measured.
    override public var reads: String {
        let says = isKnown ? words : ArxWords.notKnown
        return label.isEmpty ? says : ArxWords.labelAndValue(label: label, value: says)
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(GaugeFace(model: self)) }
}

/// The model of a spinner.
@MainActor @Observable public final class SpinnerModel: OptionsComponent<SpinnerOptions> {
    /// Makes a spinner.
    public init(_ options: SpinnerOptions = SpinnerOptions()) { super.init(options, id: "", label: "") }
    override func view(_ content: AnyView?) -> AnyView { AnyView(SpinnerFace(size: options.size)) }
}

/// The model of a skeleton.
@MainActor @Observable public final class SkeletonModel: OptionsComponent<SkeletonOptions> {
    /// Makes a skeleton.
    public init(_ options: SkeletonOptions) { super.init(options, id: "", label: "", width: options.width) }
    override func given(_ new: SkeletonOptions, before old: SkeletonOptions) { rewidth(new.width, before: old.width) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(SkeletonFace(model: self)) }
}

/// The model of a stat: one large value with its name.
@MainActor @Observable public final class StatModel: OptionsComponent<StatOptions> {
    /// Makes a stat.
    public init(_ options: StatOptions = StatOptions()) {
        super.init(options, id: "", label: options.label, width: options.width)
    }

    override func given(_ new: StatOptions, before old: StatOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    /// Changes the value, and how it changed.
    public func set(_ value: String, change: String = "", changeTone: Tone = .success) {
        options.value = value
        options.change = change
        options.changeTone = changeTone
    }
    /// Another arrow, or none.
    public func setTrend(_ trend: Trend) { options.trend = trend }

    /// Its name, the value and how that changed.
    override public var reads: String {
        let change = options.change, says = change.isEmpty || options.trend == .none ? change : options.trend == .up ? ArxWords.upBy(change: change) : ArxWords.downBy(change: change)
        return ArxWords.joined([label, options.value.isEmpty ? "" : options.value + Words.after(unit: options.unit), says])
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(StatFace(model: self)) }
}

/// The model of a sparkline.
@MainActor @Observable public final class SparklineModel: OptionsComponent<SparklineOptions> {
    /// Makes a sparkline.
    public init(_ options: SparklineOptions = SparklineOptions()) { super.init(options, id: "", label: options.label, width: options.width) }
    override func given(_ new: SparklineOptions, before old: SparklineOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    /// How many values somebody knew, from which to which, the last one, and how many nobody knew.
    override public var reads: String { Words.named(label, Words.said(options.values, step: options.step, unit: options.unit)) }
    /// Marks another value, by its number from 0, or the last with -1.
    public func mark(_ index: Int) { options.marked = index }

    /// Changes all values. One that is nothing is a hole: nobody knew it then.
    public func set(_ values: [Double?]) { options.values = values }

    /// Adds a value at the end, or a hole, and takes away the first.
    public func push(_ value: Double?) {
        options.values = options.values.dropFirst() + [value]
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(SparklineFace(model: self)) }
}
