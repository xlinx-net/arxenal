import Foundation

// What envelopes, waves and spectra look like, as numbers. cases/shapes.json of the catalogue holds it.

/// One stage of an envelope: it goes from the level before it to its own.
public struct StageShape: Hashable, Sendable {
    /// In milliseconds. Nothing: it lasts as long as the note is held.
    public var time: Double?
    /// Where it ends, from 0 to 1. Nothing: at that of the next one that has one, as a decay ends at the sustain.
    public var level: Double?
    /// 0 is straight, up to 1 quick at first and then slower, and down to -1 the other way.
    public var curve: Double

    /// Makes one.
    public init(time: Double? = nil, level: Double? = nil, curve: Double = 0) {
        self.time = time.flatMap { $0.isFinite ? $0 : nil }
        self.level = level.flatMap { $0.isFinite ? $0 : nil }
        self.curve = curve.isFinite ? curve : 0
    }
}

/// How the stages of an envelope are drawn.
public enum EnvelopeShape {
    /// What one stage has of the picture, in shares of it: to the right and upwards.
    public struct Span: Hashable, Sendable {
        /// Where it begins.
        public var fromX: Double, fromY: Double
        /// Where it ends.
        public var toX: Double, toY: Double
    }

    /// What a stage with a time takes at least of its room, so that there are never two handles at one place.
    public static let least = 0.15
    /// What one takes that lasts.
    public static let held = 1.0

    /// Where a stage ends, wherever that comes from.
    public static func level(of index: Int, in stages: [StageShape]) -> Double {
        min(max(stages.dropFirst(max(0, index)).lazy.compactMap(\.level).first ?? 0, 0), 1)
    }

    /// How far it is on its way to its level after this share of its time, as a capacitor is charged.
    public static func bend(_ share: Double, curve: Double) -> Double {
        let at = min(max(share, 0), 1), k = 6 * min(max(curve, -1), 1)
        return abs(k) < 1e-3 ? at : (1 - exp(-k * at)) / (1 - exp(-k))
    }

    private static func room(_ stages: [StageShape]) -> Double {
        let timed = Double(stages.count { $0.time != nil })
        return 1 / max(1e-6, timed + held * (Double(stages.count) - timed))
    }

    /// Where each stage is. `share` says how far on its way a time is, of this stage.
    public static func spans(_ stages: [StageShape], share: (_ ms: Double, _ stage: Int) -> Double) -> [Span] {
        let room = room(stages)
        var x = 0.0, y = 0.0
        return stages.indices.map { index in
            let one = stages[index], wide = room * (one.time.map { least + (1 - least) * share($0, index) } ?? held), to = level(of: index, in: stages)
            let span = Span(fromX: x, fromY: one.time == nil ? to : y, toX: x + wide, toY: to)      // What lasts is on its level all the time
            (x, y) = (x + wide, to)
            return span
        }
    }

    /// The other way: where on the way of its time a stage is that is so wide.
    public static func share(ofWidth width: Double, in stages: [StageShape]) -> Double { min(max((width / room(stages) - least) / (1 - least), 0), 1) }

    /// How high the picture is at a share of its width.
    public static func height(at x: Double, stages: [StageShape], spans: [Span]) -> Double {
        guard let index = spans.firstIndex(where: { x <= $0.toX }) ?? spans.indices.last else { return 0 }
        let span = spans[index]
        guard span.toX > span.fromX else { return span.toY }
        return span.fromY + (span.toY - span.fromY) * bend((x - span.fromX) / (span.toX - span.fromX), curve: stages[index].curve)
    }
}

/// Numbers as short as they can be said.
public enum ShortText {
    /// "8.6 ms", "398 ms", "1.20 s".
    public static func time(_ ms: Double) -> String {
        ms < 9.95 ? numberText(ms, step: 0.1, unit: "ms") : ms < 999.5 ? numberText(ms, step: 1, unit: "ms") : numberText(ms / 1000, step: ms < 9995 ? 0.01 : 0.1, unit: "s")
    }
    /// "440 Hz", "8.1 kHz".
    public static func frequency(_ hz: Double) -> String { hz < 999.5 ? numberText(hz, step: 1, unit: "Hz") : numberText(hz / 1000, step: 0.1, unit: "kHz") }
}

/// One turn of an oscillator, or of what changes slowly.
public enum WaveShape: String, CaseIterable, Hashable, Sendable {
    /// Nothing.
    case none
    case sine, triangle, saw
    /// A saw that falls.
    case sawDown = "saw_down"
    case square

    /// From -1 to 1. `phase` is in turns: 1.25 is as 0.25.
    public func value(at phase: Double) -> Double {
        let t = phase - phase.rounded(.down)
        return switch self {
        case .none: 0
        case .sine: sin(t * 2 * .pi)
        case .triangle: t < 0.25 ? 4 * t : t < 0.75 ? 2 - 4 * t : 4 * t - 4
        case .saw: 2 * t - 1
        case .sawDown: 1 - 2 * t
        case .square: t < 0.5 ? 1 : -1
        }
    }

    /// So many samples of so many turns.
    public func samples(_ count: Int, turns: Double = 1) -> [Double] { (0..<max(0, count)).map { value(at: turns * Double($0) / Double(count)) } }
}

/// What is drawn of many numbers beside each other.
public enum Samples {
    /// The lowest and the highest in a part of a picture.
    public struct Column: Hashable, Sendable {
        /// The lowest.
        public var low: Double
        /// The highest.
        public var high: Double

        /// Makes one.
        public init(low: Double, high: Double) {
            self.low = low
            self.high = high
        }
    }

    /// Between two places, both in samples: 1.5 is in the middle between the second and the third. What isn't a number is 0.
    public static func column(_ samples: [Double], from: Double, to: Double) -> Column {
        guard !samples.isEmpty else { return Column(low: 0, high: 0) }
        func sample(_ index: Int) -> Double { samples[index].isFinite ? samples[index] : 0 }
        let last = samples.count - 1, begin = min(max(from, 0), Double(last)), end = min(max(to, begin), Double(last))
        func between(_ place: Double) -> Double {
            let before = Int(place.rounded(.down))
            return sample(before) + (sample(min(last, before + 1)) - sample(before)) * (place - Double(before))
        }
        var low = min(between(begin), between(end)), high = max(between(begin), between(end)), index = Int(begin.rounded(.up))
        while Double(index) <= end {
            low = min(low, sample(index))
            high = max(high, sample(index))
            index += 1
        }
        return Column(low: low, high: high)
    }

    /// Of as many columns between two shares of all samples. So no peak is lost, however many samples there are.
    public static func columns(_ samples: [Double], from: Double = 0, to: Double = 1, count: Int) -> [Column] {
        guard !samples.isEmpty, count > 0 else { return [] }
        let last = Double(samples.count - 1), begin = min(max(from, 0), 1) * last, end = min(max(to, 0), 1) * last
        return (0..<count).map { column(samples, from: begin + (end - begin) * Double($0) / Double(count), to: begin + (end - begin) * Double($0 + 1) / Double(count)) }
    }

    /// The first that is at or above this after one below. 0 if there is none.
    public static func firstRise(_ samples: [Double], through: Double) -> Int { samples.indices.dropFirst().first { samples[$0 - 1] < through && samples[$0] >= through } ?? 0 }
}

/// How loud each frequency is.
public enum SpectrumShape {
    /// The frequency of a level. `even`: they are as many Hz from each other, as a Fourier transform has them. Otherwise as many times.
    public static func frequency(of level: Int, count: Int, even: Bool, low: Double, high: Double) -> Double {
        let share = count > 1 ? Double(level) / Double(count - 1) : 0
        return even || low <= 0 ? low + (high - low) * share : low * pow(high / low, share)
    }

    /// Levels as they are drawn, so that ten times as much is as far everywhere.
    public static func columns(_ levels: [Double], even: Bool, low: Double, high: Double, count: Int) -> [Samples.Column] {
        guard even, low > 0, high > low else { return Samples.columns(levels, count: count) }
        guard !levels.isEmpty, count > 0 else { return [] }
        let times = high / low
        func place(_ share: Double) -> Double { (pow(times, share) - 1) / (times - 1) * Double(levels.count - 1) }
        return (0..<count).map { Samples.column(levels, from: place(Double($0) / Double(count)), to: place(Double($0 + 1) / Double(count))) }
    }
}
