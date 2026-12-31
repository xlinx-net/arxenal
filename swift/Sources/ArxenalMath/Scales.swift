import Foundation

// A range whose steps don't all lie as far from each other, such as 20 Hz to 20 kHz: whole steps, and the value that each has. Nothing here knows a component or
// a screen, so a program that speaks of the same ranges can go by it, too. cases/scales.json of the catalogue holds it.

/// A place on the way of a scale that is given by points, and its value.
public struct ScalePoint: Hashable, Sendable {
    /// How far on the way it is, from 0 to 1.
    public var at: Double
    /// The value there.
    public var value: Double

    /// Makes one.
    public init(at: Double, value: Double) {
        self.at = at
        self.value = value
    }
}

/// Which values the steps of a range have.
public enum RangeScale: Hashable, Sendable {
    /// As far from one to the next everywhere.
    case even
    /// Ten times as much is as far everywhere, for frequencies and lengths of time. Only with a lowest value above 0.
    case log
    /// Straight between these. They rise in both, the first is at 0 and the last at 1, and their values are the two ends.
    case points([ScalePoint])

    /// Whether a range between these ends can have it.
    public func fits(min: Double, max: Double) -> Bool {
        switch self {
        case .even: min < max
        case .log: min < max && min > 0
        case .points(let all):
            all.count > 1 && all.first?.at == 0 && all.last?.at == 1 && all.allSatisfy { $0.at.isFinite && $0.value.isFinite }
                && zip(all, all.dropFirst()).allSatisfy { $0.at < $1.at && $0.value < $1.value }
        }
    }
}

/// A scale for one range. What can't be is even.
public struct FittedScale: Hashable, Sendable {
    /// How many whole steps there are if nobody says it.
    public static let steps = 200
    static let mostSteps = 1_000_000

    /// What it goes by.
    public let scale: RangeScale
    /// The lowest value. With points it is that of the first.
    public let min: Double
    /// The highest one.
    public let max: Double

    /// Makes one for a range between two values.
    public init(_ scale: RangeScale, min: Double, max: Double) {
        if case .points(let all) = scale, scale.fits(min: min, max: max), let first = all.first, let last = all.last {
            (self.scale, self.min, self.max) = (scale, first.value, last.value)
            return
        }
        let low = min.isFinite ? min : 0
        (self.min, self.max) = (low, max.isFinite && max > low ? max : low)
        self.scale = scale == .log && low > 0 ? .log : .even
    }

    private func around(_ points: [ScalePoint], _ isBefore: (ScalePoint) -> Bool) -> (ScalePoint, ScalePoint) {
        let next = points.indices.dropFirst().first { isBefore(points[$0]) } ?? points.count - 1
        return (points[next - 1], points[next])
    }

    /// How far on the way a value is, from 0 to 1. Beyond an end is that end.
    public func share(of value: Double) -> Double {
        guard max > min, !value.isNaN else { return 0 }
        let inside = Swift.min(Swift.max(value, min), max)
        switch scale {
        case .even: return (inside - min) / (max - min)
        case .log: return Foundation.log(inside / min) / Foundation.log(max / min)
        case .points(let all):
            let (before, after) = around(all) { inside <= $0.value }
            return before.at + (after.at - before.at) * (inside - before.value) / (after.value - before.value)
        }
    }

    /// The value at a share of the way.
    public func value(ofShare share: Double) -> Double {
        guard share > 0 else { return min }
        guard share < 1 else { return max }
        switch scale {
        case .even: return min + (max - min) * share
        case .log: return min * pow(max / min, share)
        case .points(let all):
            let (before, after) = around(all) { share <= $0.at }
            return before.value + (after.value - before.value) * (share - before.at) / (after.at - before.at)
        }
    }

    /// The value of a step, from 0 to `steps`. It has nine digits, as many as the 32 bits of other platforms take to be told from their neighbours.
    public func value(at step: Int, of steps: Int) -> Double {
        let value = value(ofShare: steps > 0 ? Double(Swift.min(Swift.max(step, 0), steps)) / Double(steps) : 0)
        // Where it goes through 0 it is that, and not what is left over from adding
        return abs(value) < (max - min) * 1e-9 ? 0 : tidy(value, digits: 9)
    }

    /// The step that is nearest to a value, on the way. What is beyond an end is that end.
    public func step(of value: Double, in steps: Int) -> Int { Self.step(atShare: share(of: value), of: steps) }

    /// The step nearest to a share of the way. In the middle between two it is the lower one, also where nobody can write that middle exactly.
    public static func step(atShare share: Double, of steps: Int) -> Int {
        guard !share.isNaN else { return 0 }
        return Swift.max(0, Int((Swift.min(Swift.max(share, 0), 1) * Double(Swift.max(0, steps)) - 0.5 - 1e-5).rounded(.up)))
    }

    /// So many steps on, as far as there are any.
    public static func nudged(_ step: Int, by delta: Int, of steps: Int) -> Int {
        let to = step.addingReportingOverflow(delta)
        return Swift.min(Swift.max(to.overflow ? (delta > 0 ? steps : 0) : to.partialValue, 0), Swift.max(0, steps))
    }

    /// How many digits after the point it takes to tell two numbers from each other that are so far apart: at most six.
    public static func digits(toTell apart: Double) -> Int {
        (0..<6).first { pow(10, -Double($0)) <= abs(apart) * (1 + 1e-6) } ?? 6
    }

    /// For loudness in dB, with more room near 0 than far below: 0 dB is at four fifths of the way from -60 to 6. The kit's own, as every maker has another one.
    public static func levels(min: Double, max: Double) -> RangeScale {
        let points = [ScalePoint(at: 0, value: -60), .init(at: 0.2, value: -30), .init(at: 0.55, value: -10), .init(at: 0.8, value: 0), .init(at: 1, value: 6)]
        func share(_ value: Double) -> Double {
            let next = points.indices.dropFirst().first { value <= points[$0].value } ?? points.count - 1, before = points[next - 1], after = points[next]
            return before.at + (value - before.value) * (after.at - before.at) / (after.value - before.value)
        }
        guard min.isFinite, max.isFinite, min < max else { return .even }
        let from = share(min), to = share(max)
        let inside = points.filter { $0.value > min && $0.value < max }.map { ScalePoint(at: tidy(($0.at - from) / (to - from), digits: 9), value: $0.value) }
        return .points([ScalePoint(at: 0, value: min)] + inside + [ScalePoint(at: 1, value: max)])
    }
}
