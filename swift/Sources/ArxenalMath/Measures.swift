import Foundation

// What sensors measure: the units it is written in, where a value lies, and how it changes. Nothing here asks a sensor or a clock.

/// One way to write a quantity. The first of a quantity has the factor 1.
public struct MeasureUnit: Hashable, Sendable, Identifiable {
    /// Its id, the same in every language.
    public var id: String
    /// What is written after a number.
    public var label: String
    /// One of these is so many of the first unit, and none of these is so much of it.
    public var conversion: Conversion
    /// How exact it is written if nobody says it.
    public var step: Double

    /// Makes one.
    public init(id: String, label: String, factor: Double = 1, offset: Double = 0, step: Double = 1) {
        self.id = id
        self.label = label
        conversion = Conversion(factor: factor, offset: offset)
        self.step = step
    }

    /// A value of the first unit in this one, to a whole number of steps. 0 is the step of the unit.
    public func shown(_ value: Double, step: Double = 0) -> Double { Measures.rounded(conversion.fromBase(value), to: step > 0 ? step : self.step) }

    /// The same as a text, with as many digits as the step has.
    public func text(_ value: Double, step: Double = 0, withLabel: Bool = true) -> String {
        numberText(shown(value, step: step), step: step > 0 ? step : self.step, unit: withLabel ? label : "")
    }
}

extension Quantity {
    /// The unit with this id, or the first.
    public func unit(_ id: String = "") -> MeasureUnit { units.first { $0.id == id } ?? units[0] }
}

/// What a number counts as.
public enum Measures {
    /// A part of a scale, with `from` in it and `to` not.
    public struct Span: Hashable, Sendable {
        /// Where it begins.
        public var from: Double
        /// Where it ends.
        public var to: Double

        /// Makes one.
        public init(from: Double, to: Double) {
            self.from = from
            self.to = to
        }
    }

    /// What a sensor said at some time.
    public struct Sample: Hashable, Sendable {
        /// Seconds since anything, the same for all.
        public var at: Int
        /// What it was.
        public var value: Double

        /// Makes one.
        public init(at: Int, value: Double) {
            self.at = at
            self.value = value
        }
    }

    /// To a whole number of steps, and from the middle between two away from 0: 2.5 is 3, and -2.5 is -3. What is meant are the decimal numbers that somebody wrote, so
    /// 273.15 to a tenth is 273.2, though no float is exactly that. What is written and what a value counts as both go by this, so that they can't say different things.
    public static func rounded(_ value: Double, to step: Double) -> Double {
        guard step > 0, value.isFinite, step.isFinite else { return value }
        let each = tidy(step), steps = value / each
        // As far as a few floats are from each other there, and never so far that somebody could mean something else
        let unsure = min(1e-4 + abs(steps) * 4e-7, 0.01), all = (abs(steps) + unsure + 0.5).rounded(.down) * each
        return all == 0 ? 0 : precise(steps < 0 ? -all : all, digits: 15)
    }

    /// Which one a value is in. What is below all of them belongs to the lowest, and what is above all to the highest. Nothing between two of them.
    public static func among(_ spans: [Span], _ value: Double) -> Int? {
        guard value.isFinite else { return nil }
        if let inside = spans.firstIndex(where: { value >= $0.from && value < $0.to }) { return inside }
        guard let lowest = spans.indices.min(by: { spans[$0].from < spans[$1].from }), let highest = spans.indices.max(by: { spans[$0].to < spans[$1].to }) else { return nil }
        return value < spans[lowest].from ? lowest : value >= spans[highest].to ? highest : nil
    }

    /// How much it changed in the last so many seconds, up to the last sample. The value back then is taken from the two around that time. Nothing if they don't go
    /// back that far, or aren't in order.
    public static func change(_ samples: [Sample], in seconds: Int) -> Double? {
        guard samples.count > 1, seconds > 0, let last = samples.last, samples.allSatisfy({ $0.value.isFinite }), zip(samples, samples.dropFirst()).allSatisfy({ $0.at < $1.at }) else { return nil }
        let then = last.at - seconds
        guard let at = samples.dropLast().lastIndex(where: { $0.at <= then }) else { return nil }
        let before = samples[at], after = samples[at + 1]
        let share = Double(then - before.at) / Double(after.at - before.at)
        return last.value - (before.value + (after.value - before.value) * share)
    }
}

/// How many digits after the point a step needs to be exact, up to six. Three if none are enough.
package func digits(of step: Double) -> Int {
    guard step.isFinite else { return 0 }
    var rest = abs(step)
    for digits in 0...6 {
        let whole = rest.rounded()
        if rest == 0 || whole > 0 && abs(rest - whole) <= rest * 1e-6 { return digits }
        rest *= 10
    }
    return 3
}

/// What is written in place of a number that nobody knows.
package let unknownNumber = "--"

/// As exact as its step is, though not on a step of it: 482 g is that also where one goes by 5. What isn't a number isn't known, and never written as if it were one.
package func numberText(_ value: Double, step: Double, unit: String = "") -> String {
    guard value.isFinite else { return unknownNumber }
    let digits = digits(of: step)
    return String(format: "%.\(digits)f", Measures.rounded(value, to: pow(10, -Double(digits)))) + spaced(unit: unit)
}

/// A unit as it stands after a number: 50%, 21°C, but 38 µT and 5 min.
package func spaced(unit: String) -> String { (unit.first.map { "%°′″".contains($0) } ?? true ? "" : " ") + unit }
