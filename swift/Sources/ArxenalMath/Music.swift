import Foundation

// Notes, scales, levels, tempo, bars, and the values of MIDI. Nothing here asks a clock, and nothing knows a component. cases/music.json of the catalogue holds it, and
// the original says where each formula is from.

/// What the note with the number 60 is called. Makers differ.
public enum MiddleC: String, CaseIterable, Hashable, Sendable {
    /// C3, as with Ableton Live, Logic Pro and Cubase.
    case c3
    /// C4, in scientific pitch notation.
    case c4

    fileprivate var below: Int { self == .c4 ? 1 : 2 }
}

/// Notes by their numbers in MIDI, from 0 to 127.
public enum Notes {
    /// How many there are.
    public static let count = 128
    /// Hz, of note 69.
    public static let concertPitch = 440.0

    /// How high a note is, in Hz. Half a note is 50 cents.
    public static func frequency(_ note: Double, reference: Double = concertPitch) -> Double { reference * pow(2, (note - 69) / 12) }
    /// The other way. Nothing if that isn't above 0.
    public static func note(ofFrequency hz: Double, reference: Double = concertPitch) -> Double? { hz > 0 && reference > 0 && hz.isFinite ? 69 + 12 * log2(hz / reference) : nil }
    /// How far it is from one frequency to another: 100 to the next note.
    public static func cents(from: Double, to: Double) -> Double? { from > 0 && to > 0 ? 1200 * log2(to / from) : nil }
    /// The note that this is nearest to, and how many cents beside it. Nothing beyond the notes that there are.
    public static func nearest(toFrequency hz: Double, reference: Double = concertPitch) -> (note: Int, cents: Double)? {
        guard let at = note(ofFrequency: hz, reference: reference), at >= -0.5, at < Double(count) - 0.5 else { return nil }
        let note = min(max(Int((at + 0.5).rounded(.down)), 0), count - 1)
        return (note, cents(from: frequency(Double(note), reference: reference), to: hz) ?? 0)
    }

    /// From 0, which is C, to 11.
    public static func inOctave(_ note: Int) -> Int { (note % 12 + 12) % 12 }
    /// -2 for note 0 where note 60 is C3.
    public static func octave(of note: Int, middle: MiddleC = .c3) -> Int { (note - inOctave(note)) / 12 - middle.below }
    /// The number of a note in an octave. It may be one that there isn't.
    public static func note(_ inOctave: Int, octave: Int, middle: MiddleC = .c3) -> Int { (octave + middle.below) * 12 + inOctave }
    /// Whether it is a black key.
    public static func isBlack(_ note: Int) -> Bool { [1, 3, 6, 8, 10].contains(inOctave(note)) }

    private static let sharps = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
    private static let flats = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]
    /// Without its octave, always with these letters: what people read has words of its own.
    public static func letter(_ note: Int, flats: Bool = false) -> String { (flats ? Self.flats : sharps)[inOctave(note)] }
    /// "C#3", or "Db3". The same in every language.
    public static func name(_ note: Int, middle: MiddleC = .c3, flats: Bool = false) -> String { letter(note, flats: flats) + String(octave(of: note, middle: middle)) }

    /// Reads "C#3", "db3", "F♯-1", "Cb4" and "61". Nothing for what isn't a note from 0 to 127.
    public static func parse(_ text: String, middle: MiddleC = .c3) -> Int? {
        func fits(_ note: Int) -> Int? { (0..<count).contains(note) ? note : nil }
        func number(_ text: Substring) -> Int? { (1...3).contains(text.unicodeScalars.count) && text.unicodeScalars.allSatisfy { (48...57).contains($0.value) } ? Int(text) : nil }
        if let number = number(text[...]) { return fits(number) }
        let fromC: [Character: Int] = ["c": 0, "d": 2, "e": 4, "f": 5, "g": 7, "a": 9, "b": 11]
        guard let first = text.first, first.isASCII, let base = fromC[Character(first.lowercased())] else { return nil }
        var rest = text.dropFirst(), sign = 0
        if let next = rest.first, let by = ["#": 1, "♯": 1, "b": -1, "♭": -1][next] {
            sign = by
            rest = rest.dropFirst()
        }
        let isBelow = rest.first == "-"
        guard let octave = number(isBelow ? rest.dropFirst() : rest) else { return nil }
        // Cb4 is the B below C4, so the octave is that of the letter
        return fits(note(base, octave: isBelow ? -octave : octave, middle: middle) + sign)
    }
}

/// Which notes a scale has from its root on.
public enum ScaleMode: String, CaseIterable, Hashable, Sendable {
    case major, minor, dorian, phrygian, lydian, mixolydian, locrian
    case harmonicMinor = "harmonic_minor"
    case melodicMinor = "melodic_minor"
    case majorPentatonic = "major_pentatonic"
    case minorPentatonic = "minor_pentatonic"
    case blues
    case wholeTone = "whole_tone"
    case chromatic

    /// How far they are from the root, in semitones.
    public var notes: [Int] {
        switch self {
        case .major: [0, 2, 4, 5, 7, 9, 11]
        case .minor: [0, 2, 3, 5, 7, 8, 10]
        case .dorian: [0, 2, 3, 5, 7, 9, 10]
        case .phrygian: [0, 1, 3, 5, 7, 8, 10]
        case .lydian: [0, 2, 4, 6, 7, 9, 11]
        case .mixolydian: [0, 2, 4, 5, 7, 9, 10]
        case .locrian: [0, 1, 3, 5, 6, 8, 10]
        case .harmonicMinor: [0, 2, 3, 5, 7, 8, 11]
        case .melodicMinor: [0, 2, 3, 5, 7, 9, 11]
        case .majorPentatonic: [0, 2, 4, 7, 9]
        case .minorPentatonic: [0, 3, 5, 7, 10]
        case .blues: [0, 3, 5, 6, 7, 10]
        case .wholeTone: [0, 2, 4, 6, 8, 10]
        case .chromatic: Array(0..<12)
        }
    }

    /// Whether a note is in it, in whichever octave.
    public func has(_ note: Int, root: Int) -> Bool { notes.contains(Notes.inOctave(Notes.inOctave(note) - Notes.inOctave(root))) }
    /// Its notes from a root, from 0, which is C, to 11, in their order.
    public func notes(from root: Int) -> [Int] { (0..<12).filter { has($0, root: root) } }
}

/// How loud something is.
public enum Loudness {
    /// Of an amplitude. 0 is minus infinity.
    public static func decibels(ofGain gain: Double) -> Double { gain > 0 ? 20 * log10(gain) : -.infinity }
    /// The other way.
    public static func gain(ofDecibels level: Double) -> Double { pow(10, level / 20) }
}

/// How long a note is.
public struct NoteLength: Hashable, Sendable {
    /// Which part of a whole one: 4 is a quarter.
    public var part: Int
    /// Each adds half of what the last one added.
    public var dots: Int
    /// Three in the time of two.
    public var isTriplet: Bool

    /// Makes one.
    public init(part: Int, dots: Int = 0, isTriplet: Bool = false) {
        self.part = part
        self.dots = dots
        self.isTriplet = isTriplet
    }

    /// How many quarters that is.
    public var quarters: Double { 4 / Double(max(1, part)) * (2 - pow(0.5, Double(min(max(dots, 0), 10)))) * (isTriplet ? 2.0 / 3 : 1) }
}

/// Beats in a bar, and which part of a whole note each is: 6 and 8 for 6/8.
public struct Meter: Hashable, Sendable {
    /// How many beats a bar has.
    public var beats: Int
    /// The note below the line.
    public var unit: Int

    /// Makes one.
    public init(beats: Int = 4, unit: Int = 4) {
        self.beats = beats
        self.unit = unit
    }

    /// Ticks in a beat, if a quarter has `resolution`.
    public func ticksInBeat(resolution: Int = MusicTime.resolution) -> Int { max(1, max(1, min(resolution, 1 << 40)) * 4 / max(1, unit)) }
    /// Ticks in a bar.
    public func ticksInBar(resolution: Int = MusicTime.resolution) -> Int { ticksInBeat(resolution: resolution) * max(1, min(beats, 1 << 16)) }
}

/// Bars and beats from 1, ticks from 0. The bar before the first is 0.
public struct MusicPlace: Hashable, Sendable {
    /// Which bar.
    public var bar: Int
    /// Which beat in it.
    public var beat: Int
    /// Which tick of that.
    public var tick: Int

    /// Makes one.
    public init(bar: Int, beat: Int, tick: Int = 0) {
        self.bar = bar
        self.beat = beat
        self.tick = tick
    }

    /// Where so many ticks are.
    public init(ticks: Int, in meter: Meter = Meter(), resolution: Int = MusicTime.resolution) {
        let beat = meter.ticksInBeat(resolution: resolution), bar = meter.ticksInBar(resolution: resolution)
        let bars = Int((Double(ticks) / Double(bar)).rounded(.down)), rest = ticks - bars * bar
        self.init(bar: bars + 1, beat: rest / beat + 1, tick: rest % beat)
    }

    /// The other way.
    public func ticks(in meter: Meter = Meter(), resolution: Int = MusicTime.resolution) -> Int {
        ((bar - 1) * max(1, meter.beats) + beat - 1) * meter.ticksInBeat(resolution: resolution) + tick
    }

    /// "3.2.120", or "3.2" without the ticks.
    public func text(ticks: Bool = true) -> String { "\(bar).\(beat)" + (ticks ? ".\(tick)" : "") }
}

/// Lengths of notes as time. A tempo is so many quarters in a minute.
public enum MusicTime {
    /// Ticks in a quarter, if nobody says it.
    public static let resolution = 480

    /// How long so many quarters are, in milliseconds.
    public static func milliseconds(ofQuarters quarters: Double, tempo: Double) -> Double { tempo > 0 ? quarters * 60000 / tempo : 0 }
    /// The other way.
    public static func quarters(ofMilliseconds ms: Double, tempo: Double) -> Double { ms * max(0, tempo) / 60000 }
    /// How long so many ticks are, in milliseconds.
    public static func milliseconds(ofTicks ticks: Int, tempo: Double, resolution: Int = resolution) -> Double {
        milliseconds(ofQuarters: Double(ticks) / Double(max(1, resolution)), tempo: tempo)
    }
}

/// A tempo from taps. Here time is the subject, and who calls says when each was: it asks no clock.
public struct TempoTaps: Hashable, Sendable {
    /// How many taps count: the last ones.
    public static let most = 8
    /// In milliseconds. After a longer pause it begins anew, so 30 is the slowest.
    public static let pause = 2000.0
    private var at: [Double] = []

    /// Nobody tapped yet.
    public init() {}

    /// The tempo from the second tap on: the mean of the time between them, so that one that is a little off counts little.
    public mutating func tap(at ms: Double) -> Double? {
        guard ms.isFinite else { return nil }
        if let last = at.last, ms <= last || ms - last > Self.pause { at = [] }
        at = (at + [ms]).suffix(Self.most)
        guard at.count > 1, let first = at.first else { return nil }
        return 60000 * Double(at.count - 1) / (ms - first)
    }

    /// The next one is the first again.
    public mutating func forget() { at = [] }
}

/// Values of MIDI, by how many bits they have: 7, 14, 16 or 32.
public enum MIDIValue {
    /// To more bits or to fewer, by the MIDI Association's own way (M2-115-U, Min-Center-Max): the lowest, the middle and the highest stay what they are. For controllers,
    /// velocity, pressure and pitch bend, not for registered controllers from 0 to 31, which are only shifted.
    public static func scaled(_ value: UInt64, from: Int, to: Int) -> UInt64 {
        let more = to - from
        guard from >= 1, to >= 1, from <= 32, to <= 32, more != 0 else { return value }
        guard more > 0 else { return value >> UInt64(-more) }
        guard from > 1 else { return value > 0 ? (1 << UInt64(to)) - 1 : 0 }        // On is all of it
        var all = value << UInt64(more)
        guard value > 1 << UInt64(from - 1) else { return all }
        let repeated = from - 1                                                     // All but the highest bit fill what is below, again and again
        var rest = value & ((1 << UInt64(repeated)) - 1)
        rest = more > repeated ? rest << UInt64(more - repeated) : rest >> UInt64(repeated - more)
        while rest > 0 {
            all |= rest
            rest >>= UInt64(repeated)
        }
        return all
    }
}
