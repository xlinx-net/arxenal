import Foundation

// Numbers after each other, as a chart needs them, and numbers in one unit and in another.

/// Values after each other. One that is nothing, or no finite number, is a hole: nobody knew it then. It is in no scale, and no line goes through it. cases/series.json of the catalogue holds this.
public enum Series {
    /// What there is to say about them.
    public struct Summary: Hashable, Sendable {
        /// How many somebody knew.
        public var count: Int
        /// The least.
        public var low: Double
        /// The most.
        public var high: Double
        /// The last one that somebody knew.
        public var last: Double
        /// How many nobody knew.
        public var holes: Int
        /// The last of all is one of these, so nobody knows it now.
        public var endsInAHole: Bool

        /// Makes one.
        public init(count: Int, low: Double, high: Double, last: Double, holes: Int = 0, endsInAHole: Bool = false) {
            self.count = count
            self.low = low
            self.high = high
            self.last = last
            self.holes = holes
            self.endsInAHole = endsInAHole
        }
    }

    /// The ends of a scale, and how far apart its lines are.
    public struct Scale: Hashable, Sendable {
        /// Its lower end.
        public var low: Double
        /// Its upper end.
        public var high: Double
        /// Between two of its lines: 1, 2 or 5 times a power of ten.
        public var step: Double

        /// Makes one.
        public init(low: Double = 0, high: Double = 1, step: Double = 1) {
            self.low = low
            self.high = high
            self.step = step
        }

        /// Where a value is between its ends, from 0 to 1. Beyond an end is the end.
        public func share(of value: Double) -> Double { Series.share(of: value, low, high) }
    }

    /// Whether somebody knew it.
    private static func isKnown(_ value: Double?) -> Bool { value?.isFinite == true }

    /// How many there are, the least, the most and the last. Nothing if nobody knew any.
    public static func summary(_ values: [Double?]) -> Summary? {
        let all = values.compactMap { $0 }.filter(\.isFinite)
        guard let first = all.first, let last = all.last else { return nil }
        return Summary(count: all.count, low: all.reduce(first, min), high: all.reduce(first, max), last: last, holes: values.count - all.count, endsInAHole: !isKnown(values[values.count - 1]))
    }

    /// A line never spans fewer of the values' own steps than this.
    public static let leastSteps = 10

    /// From where to where a line goes that fills its height. With the values' own smallest step, as somebody said it, that is never less than ten of these, around the middle of what is known: 21.0 to 21.1
    /// in steps of 0.1 is nearly flat, and 15 to 25 isn't. Without a step it is as the values are, and nothing is guessed. Nothing if nobody knew any.
    public static func span(_ values: [Double?], leastStep: Double? = nil) -> (low: Double, high: Double)? {
        guard let all = summary(values) else { return nil }
        let least = leastStep.flatMap { $0.isFinite && $0 > 0 ? $0 * Double(leastSteps) : nil } ?? 0
        guard all.high - all.low < least else { return (all.low, all.high) }
        let middle = (all.low + all.high) / 2
        return (tidy(middle - least / 2), tidy(middle + least / 2))
    }

    /// What a line is drawn through, from one hole to the next, by the places of the values. One alone is a dot.
    public static func pieces(_ values: [Double?]) -> [ClosedRange<Int>] {
        values.indices.split { !isKnown(values[$0]) }.map { $0.startIndex...$0.endIndex - 1 }
    }

    /// The place of the first value that is drawn where there is so much room and each needs so much: the newest that fit. None are left out in between, and none become one.
    public static func newest(_ count: Int, room: Int, each: Int) -> Int { max(0, count - max(0, room) / max(1, each)) }

    /// Round ends around all of the values, with at most so many steps between them, and never less than two allowed. `fromZero` puts 0 on it, as bars
    /// need. Values that are all the same have a step below and one above them.
    public static func scale(_ values: [Double?], fromZero: Bool, most: Int = 4) -> Scale {
        guard let all = summary(values) else { return Scale() }
        var low = fromZero ? min(0, all.low) : all.low, high = fromZero ? max(0, all.high) : all.high
        if low == high {
            let step = low == 0 ? 1 : pow(10, (log10(abs(low)) + 1e-9).rounded(.down))
            if !fromZero { low -= step }
            high += step
        }
        let most = max(2, most)        // From below 0 to above it takes two
        // The smallest step that is round and enough
        var power = pow(10, log10((high - low) / Double(most)).rounded(.down) - 1)
        while power.isFinite, power > 0 {
            for step in [power, 2 * power, 5 * power] {
                let first = (low / step + 1e-6).rounded(.down) * step, last = (high / step - 1e-6).rounded(.up) * step
                if ((last - first) / step).rounded() <= Double(most) { return Scale(low: tidy(first), high: tidy(last), step: tidy(step)) }
            }
            power *= 10
        }
        return Scale(low: low, high: high, step: high - low)
    }

    /// Where a value is between two others, from 0 to 1. Beyond an end is the end.
    public static func share(of value: Double, _ low: Double, _ high: Double) -> Double {
        high > low && value.isFinite ? min(max(0, (value - low) / (high - low)), 1) : 0
    }

    /// Of so many points at equal distances, the first at 0 and the last at 1, the one that is nearest to a place.
    public static func nearest(_ share: Double, of count: Int) -> Int {
        count < 2 || !share.isFinite ? 0 : Int((min(max(0, share), 1) * Double(count - 1)).rounded())
    }
}

/// How one of several lines in a chart is drawn, so that many who can't go by colour can tell them apart.
public struct LineStroke: Hashable, Sendable {
    /// What stands where one of its points is alone, and on the point that the chart is on.
    public enum Dot: String, CaseIterable, Hashable, Sendable {
        /// A full circle.
        case disc
        /// A square.
        case square
        /// A triangle that points up.
        case triangle
        /// An open circle.
        case ring
    }

    /// So much line, so much of nothing, and so on, in pixels of a screen of 466. Empty: without a break.
    public let lengths: [Double]
    /// The same on a tiny screen.
    public let tiny: [Double]
    /// Its dot.
    public let dot: Dot

    /// Makes one.
    public init(lengths: [Double], tiny: [Double], dot: Dot) { (self.lengths, self.tiny, self.dot) = (lengths, tiny, dot) }

    /// Those of the first four lines.
    public static let all = [
        LineStroke(lengths: [], tiny: [], dot: .disc), LineStroke(lengths: [16, 10, 16, 10], tiny: [4, 2, 4, 2], dot: .square),
        LineStroke(lengths: [2, 9, 2, 9], tiny: [1, 2, 1, 2], dot: .triangle), LineStroke(lengths: [18, 8, 2, 8], tiny: [5, 2, 1, 2], dot: .ring)
    ]
    /// That of a line by its place among them. After the last of these it begins again.
    public static func of(_ line: Int) -> LineStroke { all[max(0, line) % all.count] }
}

/// Words that are too long for their place, and go by.
public enum GoingBy {
    /// How long they rest before they go, in milliseconds.
    public static let rest = 2000

    /// How far they have gone to the left, so many milliseconds after they were first there. They rest, go on until the same words, which follow after a gap, are where they began, and begin again. `words`, `gap`
    /// and what comes of it are points, and `each` is points in a second. Always worked out from the time, so a busy program isn't slower. `gone_by` in cases/motion.json of the catalogue holds it.
    public static func gone(after: Int, words: Int, gap: Int, each: Int) -> Int {
        let after = Int64(after), way = Int64(min(max(0, words), 1_000_000)) + Int64(min(max(0, gap), 1_000_000)), each = Int64(min(each, 1_000_000))
        guard after > 0, way > 0, each > 0 else { return 0 }
        let lasts = (way * 1000 + each - 1) / each, now = after % (Int64(rest) + lasts) - Int64(rest)
        return now <= 0 ? 0 : Int(now * each / 1000)
    }
}

/// With so many digits, but a whole number stays whole, however large it is: 12345678 isn't 12345680.
package func precise(_ value: Double, digits: Int) -> Double {
    guard value.isFinite, value != value.rounded() else { return value }
    return Double(String(format: "%.\(digits)g", value)) ?? value
}

/// As the other platforms have it, whose numbers have seven digits: 0.3 and not 0.30000000000000004. What is before the point is never cut.
package func tidy(_ value: Double, digits: Int = 7) -> Double {
    let size = abs(value)
    return precise(value, digits: size >= 1e13 ? 17 : size >= 1e6 ? max(digits, Int(log10(size)) + 3) : digits)
}

/// A way to write the same number: one of these is `factor` of the first unit, and none of these is `offset` of it. Beside °C, °F has 0.5555556
/// and -17.77778.
public struct Conversion: Hashable, Sendable {
    /// One of these is so many of the first unit.
    public var factor: Double
    /// None of these is so much of the first unit.
    public var offset: Double

    /// Makes one. Left out, it is the first unit itself.
    public init(factor: Double = 1, offset: Double = 0) {
        self.factor = factor.isFinite && factor != 0 ? factor : 1
        self.offset = offset.isFinite ? offset : 0
    }

    private var isNone: Bool { factor == 1 && offset == 0 }
    /// A number of these in the first unit. With two more digits than are written, so that it comes back as the same number.
    public func toBase(_ value: Double) -> Double { isNone ? value : tidy(value * factor + offset, digits: 9) }
    /// A number of the first unit in these.
    public func fromBase(_ value: Double) -> Double { isNone ? value : tidy((value - offset) / factor) }

    /// So many steps from there. From between two steps the first goes to the nearest one on that side: from 20.4 one up is 21, and one down 20.
    public static func stepped(_ value: Double, step: Double, by steps: Int) -> Double {
        let each = step > 0 ? step : 1, at = value / each, near = at.rounded()
        // Converted numbers are a little beside the step that they stand for
        let from = abs(at - near) < 1e-3 ? near : steps > 0 ? at.rounded(.down) : steps < 0 ? at.rounded(.up) : at
        return tidy((from + Double(steps)) * each)
    }
}
