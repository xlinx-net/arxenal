import Foundation

// A value on its way from the lowest to the highest: where it is, where a step leads, and which values matter. cases/ranges.json of the catalogue holds it.

/// Where what is lit of a range begins.
public enum FillFrom: String, CaseIterable, Hashable, Sendable {
    /// At 0 if the range goes from below it to above it, and else at the lowest value.
    case zero
    /// At the lowest value, so that silence isn't lit.
    case start
    /// Nothing is lit.
    case none
}

/// The way of one range, with or without a scale.
public struct Way: Hashable, Sendable {
    /// A value that matters, before anybody looked where it is: by its value, or by its step on a range with a scale.
    public struct Wanted: Hashable, Sendable {
        /// The value.
        public var value: Double?
        /// Its step.
        public var at: Int?
        /// A word for it.
        public var word: String

        /// Makes one.
        public init(value: Double? = nil, at: Int? = nil, word: String = "") {
            self.value = value
            self.at = at
            self.word = word
        }
    }

    /// A value that matters, on its step.
    public struct Mark: Hashable, Sendable {
        /// The value.
        public var value: Double
        /// Its step, on a range with a scale.
        public var at: Int?
        /// A word for it.
        public var word: String
    }

    /// How far a step goes. With a scale it says nothing.
    public let step: Double
    /// How many whole steps go all the way. 0 without a scale.
    public let steps: Int
    /// What it goes by.
    public let scale: FittedScale
    /// From the lowest on. Two on one step are one.
    public private(set) var marks: [Mark] = []

    /// Makes one.
    ///
    /// - Parameters:
    ///   - min: The lowest value.
    ///   - max: The highest one.
    ///   - step: How far a step goes. 0 or less counts as 1.
    ///   - scale: Which values its whole steps have. Nothing: it has none, unless `steps` says that there is an even one.
    ///   - steps: How many whole steps there are on a scale. 0 is 200.
    ///   - marks: Values that matter.
    public init(min: Double, max: Double, step: Double = 1, scale: RangeScale? = nil, steps: Int = 0, marks: [Wanted] = []) {
        self.step = step > 0 && step.isFinite ? step : 1
        self.steps = scale == nil && steps <= 0 ? 0 : steps > 0 ? Swift.min(steps, FittedScale.mostSteps) : FittedScale.steps
        self.scale = FittedScale(self.steps > 0 ? scale ?? .even : .even, min: min, max: max)
        let placed = marks.compactMap(place(mark:)).enumerated().sorted { ($0.element.value, $0.offset) < ($1.element.value, $1.offset) }.map(\.element)
        for one in placed where isScaled ? self.marks.last?.at != one.at : self.marks.last?.value != one.value { self.marks.append(one) }
    }

    private func place(mark: Wanted) -> Mark? {
        let value = mark.value.flatMap { $0.isFinite ? $0 : nil }
        if isScaled, let at = mark.at {
            guard (0...steps).contains(at) else { return nil }
            // The ends are the ends, and the step goes before the value
            if let value, at > 0, at < steps, self.at(value) == at { return Mark(value: value, at: at, word: mark.word) }
            return Mark(value: scale.value(at: at, of: steps), at: at, word: mark.word)
        }
        guard let value, value >= min, value <= max else { return nil }
        guard isScaled else { return Mark(value: fit(value), at: nil, word: mark.word) }
        let at = at(value)
        return Mark(value: at > 0 && at < steps ? value : scale.value(at: at, of: steps), at: at, word: mark.word)
    }

    /// The lowest value.
    public var min: Double { scale.min }
    /// The highest one.
    public var max: Double { scale.max }
    /// Whether it goes by whole steps of a scale.
    public var isScaled: Bool { steps > 0 }
    /// How many steps go all the way.
    public var count: Int { isScaled ? steps : Swift.max(1, Int(Swift.min(tidy((max - min) / step), 1e9))) }

    /// Between its ends. What isn't a number is never taken for one: it is `otherwise`.
    public func kept(_ value: Double, or otherwise: Double) -> Double { value.isFinite ? Swift.min(Swift.max(value, min), max) : otherwise }
    /// What somebody else says that it is: with a scale as it is, also between two steps, and without one on a step.
    public func taken(_ value: Double, or otherwise: Double) -> Double { !value.isFinite ? otherwise : isScaled ? kept(value, or: otherwise) : fit(value) }
    /// How far on the way a value is.
    public func share(of value: Double) -> Double { scale.share(of: value) }
    /// Where a value is drawn: on its step, also one that lies between two.
    public func place(of value: Double) -> Double { isScaled ? Double(at(value)) / Double(steps) : share(of: value) }

    /// The nearest step, on a range with a scale.
    public func at(_ value: Double) -> Int { scale.step(of: value, in: steps) }
    /// The value of a step. One with a mark has the very value of that. The ends are always the ends.
    public func value(at step: Int) -> Double {
        if step > 0, step < steps, let mark = marks.first(where: { $0.at == step }) { return mark.value }
        return scale.value(at: step, of: steps)
    }

    /// Without a scale: how many steps from the lowest one.
    private func stepsTo(_ value: Double) -> Double { ((kept(value, or: min) - min) / step + 1e-5).rounded() }
    /// Counted from 0 where 0 is on a step, and multiplied once: so it is the number that somebody would write for it.
    private func value(on steps: Double) -> Double {
        let below = min / step, whole = below.rounded()
        let value = abs(below - whole) < 1e-6 * Swift.max(1, abs(below)) ? (whole + steps) * step : min + steps * step
        let kept = Swift.min(Swift.max(precise(value, digits: 15), min), max)
        return kept == 0 ? 0 : kept     // Not -0
    }

    /// To a step. What is beyond an end is that end, also if that is on none.
    public func fit(_ value: Double) -> Double { isScaled ? self.value(at: at(value)) : value >= max ? max : value <= min ? min : self.value(on: stepsTo(value)) }
    /// What a finger means at a share of the way.
    public func under(share: Double) -> Double {
        isScaled ? value(at: FittedScale.step(atShare: share, of: steps)) : fit(min + (max - min) * (share.isFinite ? Swift.min(Swift.max(share, 0), 1) : 0))
    }
    /// So many steps on, as far as there are any.
    public func moved(_ value: Double, by delta: Int) -> Double {
        guard !isScaled else { return self.value(at: FittedScale.nudged(at(value), by: delta, of: steps)) }
        // From between two steps, where an app or a spring may have put it, the first one goes to the nearest on that side
        let near = fit(value), isBetween = delta != 0 && value.isFinite && abs(near - value) > step * 1e-3 && (delta > 0) == (near > value)
        return self.value(on: stepsTo(value) + Double(delta) - (isBetween ? Double(delta.signum()) : 0))
    }

    /// The same by a dial. It stops on a mark, and one more step in the same direction goes on from it: `leaving` is that direction, or 0, and is kept from one turn
    /// to the next. So three steps one by one lead to where three at once do.
    public func turned(_ value: Double, by steps: Int, leaving: Int = 0) -> (value: Double, leaving: Int) {
        guard !marks.isEmpty, steps != 0 else { return (moved(value, by: steps), 0) }
        let by = steps.signum()
        var now = value, way = leaving
        for _ in 0..<Swift.min(abs(steps), 2 * count + 2 * marks.count + 2) {
            if way == by {
                way = 0         // The one more that it takes
                continue
            }
            way = 0
            var to = moved(now, by: by)
            let before = mark(at: now)
            for one in marks where one != before && (by > 0 ? one.value > now && one.value <= to : one.value < now && one.value >= to) {
                (to, way) = (one.value, by)
            }
            if to == now { break }      // Its end
            now = to
        }
        return (now, way)
    }

    /// The one that this value is on.
    public func mark(at value: Double) -> Mark? { marks.first { isScaled ? $0.at == at(value) : abs($0.value - value) <= step * 1e-3 } }

    /// What is lit while the value is there, in shares of the way. `from`, a value of its own, goes before `fill`, but not before none.
    public func lit(_ value: Double, fill: FillFrom, from: Double? = nil) -> ClosedRange<Double> {
        guard fill != .none else { return 0...0 }
        let begins = from.flatMap { $0.isFinite ? place(of: $0) : nil } ?? (fill == .zero && min < 0 && max > 0 ? place(of: 0) : 0), at = place(of: value)
        return Swift.min(at, begins)...Swift.max(at, begins)
    }

    /// The value as it is written: with a scale as exactly as it takes to tell it from the next step, and otherwise as exact as a step is.
    public func text(_ value: Double, unit: String = "") -> String {
        guard isScaled, value.isFinite else { return numberText(value, step: step, unit: unit) }
        let at = at(value), digits = FittedScale.digits(toTell: self.value(at: at < steps ? at + 1 : at - 1) - self.value(at: at))
        var text = String(format: "%.\(digits)f", Measures.rounded(value, to: pow(10, -Double(digits))))
        if digits > 0 {
            while text.last == "0" { text.removeLast() }
            if text.last == "." { text.removeLast() }
        }
        return text + spaced(unit: unit)
    }

    /// The numbers to write beside it: those of the points of its scale, powers of ten on a logarithmic one, or else round ones. At most so many.
    public func ruled(most: Int) -> [Double] {
        let count = Swift.max(2, most)
        switch scale.scale {
        case .points(let all):
            let every = (all.count + count - 1) / count
            return all.enumerated().filter { $0.offset % every == 0 }.map(\.element.value)
        case .log:
            var all: [Double] = []
            for times in [[1.0, 2, 5], [1, 3], [1]] {
                all = []
                var power = (log10(min) + 1e-9).rounded(.down)
                while pow(10, power) <= max {
                    all += times.map { tidy($0 * pow(10, power)) }.filter { $0 >= min * (1 - 1e-6) && $0 <= max * (1 + 1e-6) }
                    power += 1
                }
                if all.count <= count { break }
            }
            return all
        case .even:
            guard max > min else { return [min] }
            let round = Series.scale([min, max], fromZero: false, most: count)
            return (0...Swift.max(0, Int(((round.high - round.low) / round.step).rounded()))).map { Measures.rounded(round.low + Double($0) * round.step, to: round.step) }
                .filter { $0 >= min - round.step * 1e-3 && $0 <= max + round.step * 1e-3 }
        }
    }
}

/// From when on a control in the hand that has a place of its own has the value. While nobody knows the value it is always at once.
public enum TakesHold: String, CaseIterable, Hashable, Sendable {
    /// Once it reaches the value or goes past it. Until then the way there shows.
    case pickup
    /// As soon as a hand moves it: the value goes to where it is.
    case jump
    /// As soon as a hand moves it, and the value doesn't jump: it goes by a share of the way that is left.
    case scaled
}

/// A fader or a dial in the hand that can't be moved for the value, such as one without a motor after other values were recalled. Where it stands and what the value
/// is are two things then, and ``TakesHold`` says from when on the value follows it. `hands` in cases/ranges.json of the catalogue holds it, and a value that is nothing is one that nobody knows.
public struct Pickup: Hashable, Sendable {
    /// So far of its way a hand has to move it for `jump` and `scaled`. One at rest trembles, and hardware says by itself where it stands when it is plugged in.
    public static let touch = 0.02

    /// Where the way has its bend for `scaled`: where the control was taken, and where the value was then, in shares of the way.
    private struct Bend: Hashable {
        var at: Double
        var value: Double
    }

    /// Where it stands. Nothing if there is none.
    public private(set) var at: Double?
    /// Whether the value follows it.
    public private(set) var has = false
    /// Where it was when it last held nothing.
    private var rest: Double?
    /// Without one the control and the value are at the same place.
    private var bend: Bend?
    /// What the value was to be last, or was when it came to it.
    private var goal: Double?

    /// There is none yet.
    public init() {}

    /// Which way it has to go: 1 for up, -1 for down, and 0 if it has the value, isn't there, or has to go nowhere for it.
    public func way(on way: Way, to value: Double?, takesHold: TakesHold = .pickup) -> Int {
        guard let at, let value, !has, takesHold == .pickup else { return 0 }
        return way.fit(at) < way.fit(value) ? 1 : -1
    }

    /// What the value is to be while it has it.
    public func target(on way: Way) -> Double {
        guard let at else { return way.min }
        guard let bend else { return way.fit(at) }
        let share = way.share(of: at)
        return way.under(share: share > bend.at ? bend.value + (1 - bend.value) * (share - bend.at) / (1 - bend.at) : share < bend.at ? bend.value * share / bend.at : bend.value)
    }

    /// It is there now. True: the value is to be ``target(on:)``. Nothing is told of trembling within a step, nor where it only comes to the value: one between two steps counts as its nearest one, and stays as it is.
    public mutating func moved(to: Double, on way: Way, value: Double?, takesHold: TakesHold = .pickup) -> Bool {
        guard to.isFinite else { return false }
        let before = at, share = way.share(of: to)
        at = to
        if !has {
            guard reaches(from: before, to, on: way, value) || isTouched(share, on: way, value, takesHold) else { return false }
            (has, goal) = (true, value.map(way.fit))        // It is there already. What nobody knows isn't anywhere
        }
        if let bend, share <= 0 || share >= 1, share != bend.at { self.bend = nil }     // Both are at an end, and go together from there
        let next = target(on: way), isOther = next != goal
        goal = next
        return isOther
    }

    /// It is on the step of the value, or went past that. The first place that anybody knows of went past nothing.
    private func reaches(from before: Double?, _ to: Double, on way: Way, _ value: Double?) -> Bool {
        guard let value else { return false }
        let there = way.share(of: value)
        return way.fit(to) == way.fit(value) || before.map { (way.share(of: $0) - there) * (way.share(of: to) - there) <= 0 } ?? false
    }

    /// A hand moved it far enough to take it at once, if that is the way. Otherwise the place that this is counted from goes along.
    private mutating func isTouched(_ share: Double, on way: Way, _ value: Double?, _ takesHold: TakesHold) -> Bool {
        guard let rest, value == nil || takesHold != .pickup else {
            rest = at
            return false
        }
        let from = way.share(of: rest)
        guard abs(share - from) >= Self.touch - 1e-5 else { return false }      // 0.52 less 0.5 isn't quite 0.02
        if let value, takesHold == .scaled { bend = Bend(at: from, value: way.share(of: value)) }
        return true
    }

    /// The value came from somebody else. The control keeps it only where that is what it means. That nobody knows it any more is no reason to let go.
    public mutating func valueIs(_ value: Double?, on way: Way) {
        guard let value else { return }
        let step = way.fit(value)
        if has, step == goal { return }
        if has { letGo() }
        if let at, way.fit(at) == step { (has, goal) = (true, step) }
    }

    /// It is there now, and there is nothing that it may change: that is only remembered, and what it had it has no more. Where the value is, it has that.
    public mutating func lies(at: Double, on way: Way, value: Double?) {
        guard at.isFinite else { return }
        self.at = at
        letGo()
        valueIs(value, on: way)
    }

    /// It has to be moved again.
    public mutating func letGo() { (has, rest, bend) = (false, at, nil) }

    /// There is none any more.
    public mutating func forget() { self = Pickup() }
}
