import Foundation

// Where keys lie, and MIDI Polyphonic Expression. Nothing here has a screen or sends anything: it is numbers that an app can send. cases/music.json of the catalogue holds it.

/// The keys from one note to another, across a width from 0 to 1. What draws keys, lets notes fall on them or bends between them goes by this, so with the same two notes they lie over
/// each other.
public struct Keybed: Hashable, Sendable {
    /// The lowest. One that is black gets the white one below it.
    public let from: Int
    /// The highest. One that is black gets the white one above it.
    public let to: Int
    /// How many white ones there are.
    public let whites: Int
    /// How wide a black one is, of a white one, and how far down it reaches.
    public static let black = 0.6

    /// Makes one.
    public init(from: Int = 48, to: Int = 72) {
        let low = min(max(0, from), Notes.count - 1), high = min(max(low, to), Notes.count - 1)
        self.from = Notes.isBlack(low) ? low - 1 : low
        self.to = Notes.isBlack(high) ? high + 1 : high
        whites = Self.whites(until: self.to + 1) - Self.whites(until: self.from)
    }

    /// How many keys there are.
    public var count: Int { to - from + 1 }

    /// From note 0 on.
    private static func whites(until note: Int) -> Int {
        let before = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6], inOctave = Notes.inOctave(note)
        return (note - inOctave) / 12 * 7 + before[inOctave]
    }

    /// How many white ones lie to the left of it. A black one lies over the edge there.
    public func before(_ note: Int) -> Int { Self.whites(until: note) - Self.whites(until: from) }
    /// Its middle, from 0 to 1. Also of notes beyond its ends, as if it went on.
    public func middle(_ note: Int) -> Double { (Double(before(note)) + (Notes.isBlack(note) ? 0 : 0.5)) / Double(max(1, whites)) }
    /// Its left edge and how wide it is.
    public func span(_ note: Int) -> (left: Double, width: Double) {
        let all = Double(max(1, whites)), left = Double(before(note))
        return Notes.isBlack(note) ? ((left - Self.black / 2) / all, Self.black / all) : (left / all, 1 / all)
    }

    /// Which note a finger is on: `up` from 0, the edge towards the player, to 1. The black ones are over the others. Nothing beside them.
    public func note(at x: Double, _ up: Double) -> Int? {
        guard x >= 0, x < 1, up >= 0, up <= 1 else { return nil }
        let at = x * Double(whites)
        var found: Int?
        for note in from...to {         // The black one over the right edge of a white one comes after it
            let left = Double(before(note))
            if Notes.isBlack(note) ? up >= 1 - Self.black && abs(at - left) <= Self.black / 2 : found == nil && at >= left && at < left + 1 { found = note }
        }
        return found
    }

    /// Which note that is, with what is between two of them. From one middle to the next it is straight, so 60.5 is halfway from C to C sharp. Of the 12 notes some lie farther from each
    /// other than others.
    public func pitch(at x: Double) -> Double {
        guard x.isFinite else { return Double(from) }
        let x = min(max(x, -1), 2)
        var note = from
        while note < to - 1, middle(note + 1) < x { note += 1 }
        // Before the middle of the first one it goes on as from the note below
        while to > from, middle(note) > x, note > from - 1 { note -= 1 }
        if to > from, note == to - 1, x > middle(to) { note = to }
        let low = middle(note), high = middle(note + 1)
        return Double(note) + (x - low) / (high - low)
    }
}

/// MIDI Polyphonic Expression: each note has a channel of its own, so that it can be bent, pressed and moved by itself. After the MIDI Association's M1-100-UM, version 1.1.
public enum MPE {
    /// Semitones that a note bends at most, if nobody says it.
    public static let bendRange = 48
    /// The same for a zone's manager.
    public static let managerBendRange = 2
    /// The most that one can say.
    public static let mostBend = 96
    /// The controller for up and down a key.
    public static let slideController = 74
    /// The middle of that, and a velocity that nobody measured.
    public static let middle = 64
    /// How far a step of a dial bends a note, in semitones.
    public static let dialed = 0.1

    /// Channels that belong together.
    public enum Zone: String, CaseIterable, Hashable, Sendable {
        /// From channel 1 up.
        case lower
        /// From channel 16 down.
        case upper

        /// The channel for what is of all its notes.
        public var manager: Int { self == .lower ? 1 : 16 }
    }

    /// How many channels for notes each zone has. 0: it isn't there.
    public struct Zones: Hashable, Sendable {
        /// Above channel 1.
        public private(set) var lower: Int
        /// Below channel 16.
        public private(set) var upper: Int

        /// Makes them.
        public init(lower: Int = 15, upper: Int = 0) {
            self.lower = min(max(0, lower), 15)
            self.upper = min(max(0, upper), 15)
        }

        /// As a receiver has them after the message for one: the newer one takes channels from the other.
        public func configured(_ zone: Zone, members: Int) -> Zones {
            let members = min(max(0, members), 15), other = zone == .lower ? upper : lower
            let left = members == 0 ? other : members >= 14 ? 0 : min(other, 14 - members)
            return zone == .lower ? Zones(lower: members, upper: left) : Zones(lower: left, upper: members)
        }

        /// The channels of its notes, from 1 to 16, from the one beside its manager on.
        public func members(_ zone: Zone) -> [Int] { zone == .lower ? (0..<lower).map { 2 + $0 } : (0..<upper).map { 15 - $0 } }
    }

    // MARK: Bytes, as they are sent

    private static func message(_ kind: Int, _ channel: Int, _ data: Int...) -> [UInt8] {
        [UInt8(kind | (min(max(channel, 1), 16) - 1))] + data.map { UInt8(min(max($0, 0), 127)) }
    }
    /// A registered parameter: controllers 101 and 100 choose it, and 6 sets it.
    private static func registered(_ channel: Int, _ parameter: Int, _ value: Int) -> [[UInt8]] {
        [message(0xB0, channel, 101, 0), message(0xB0, channel, 100, parameter), message(0xB0, channel, 6, value)]
    }

    /// Says how many channels a zone has.
    public static func configuration(_ zone: Zone, members: Int) -> [[UInt8]] { registered(zone.manager, 6, min(max(members, 0), 15)) }
    /// Says how far one channel bends. All members of a zone have to have the same.
    public static func setBendRange(channel: Int, semitones: Int) -> [[UInt8]] { registered(channel, 0, min(max(semitones, 0), mostBend)) }
    /// A note begins. Its velocity is from 1 to 127: 0 would be an end.
    public static func noteOn(channel: Int, note: Int, velocity: Int) -> [UInt8] { message(0x90, channel, note, max(1, velocity)) }
    /// It ends.
    public static func noteOff(channel: Int, note: Int, velocity: Int = middle) -> [UInt8] { message(0x80, channel, note, velocity) }
    /// It is bent.
    public static func bend(channel: Int, semitones: Double, range: Int = bendRange) -> [UInt8] {
        let all = value(ofBend: semitones, range: range)
        return message(0xE0, channel, all & 127, all >> 7)          // The lower seven bits come first
    }
    /// How hard it is pressed, from 0 to 1.
    public static func pressure(channel: Int, _ pressure: Double) -> [UInt8] { message(0xD0, channel, seven(pressure)) }
    /// Up and down its key, from 0 to 1.
    public static func slide(channel: Int, _ slide: Double) -> [UInt8] { message(0xB0, channel, slideController, seven(slide)) }

    private static func whole(_ number: Double) -> Int { Int((number + 0.5).rounded(.down)) }
    /// A bend in 14 bits: 8192 is none. Beyond the range it is its end.
    public static func value(ofBend semitones: Double, range: Int) -> Int {
        let range = min(max(range, 0), mostBend)
        guard range > 0, semitones.isFinite else { return 8192 }
        return min(max(whole(8192 + min(max(semitones, -Double(range)), Double(range)) / Double(range) * 8192), 0), 16383)
    }
    /// The other way.
    public static func semitones(ofBend value: Int, range: Int) -> Double { Double(min(max(value, 0), 16383) - 8192) / 8192 * Double(min(max(range, 0), mostBend)) }
    /// From 0 to 1 as 0 to 127.
    public static func seven(_ share: Double) -> Int { share.isFinite ? whole(min(max(share, 0), 1) * 127) : 0 }

    // MARK: Channels

    /// Which channel a new note gets, after appendix A.3: one that is free and had this note last, or else the one with the fewest notes, and of those the one that has been free for
    /// longest. It counts, and asks no clock.
    public struct Channels: Hashable, Sendable {
        private struct One: Hashable, Sendable {
            var channel: Int
            var notes = 0
            var last: Int?
            var freed = 0
        }
        private var all: [One]
        private var count = 0

        /// Makes them of the members of a zone.
        public init(_ members: [Int] = Zones().members(.lower)) { all = members.map { One(channel: $0) } }

        /// The channel of a note that begins. 0 without any member.
        public mutating func take(_ note: Int) -> Int {
            func had(_ one: One) -> Bool { one.notes == 0 && one.last == note }
            guard let best = all.indices.min(by: { a, b in
                let one = all[a], other = all[b]
                if had(one) != had(other) { return had(one) }
                return (one.notes, one.freed, a) < (other.notes, other.freed, b)
            }) else { return 0 }
            all[best].notes += 1
            all[best].last = note
            return all[best].channel
        }

        /// It ended.
        public mutating func giveBack(_ channel: Int, _ note: Int) {
            guard let at = all.firstIndex(where: { $0.channel == channel && $0.notes > 0 }) else { return }
            count += 1
            all[at].notes -= 1
            (all[at].last, all[at].freed) = (note, count)
        }

        /// How many notes it has now.
        public func sounding(_ channel: Int) -> Int { all.first { $0.channel == channel }?.notes ?? 0 }
    }

    // MARK: Fingers

    /// The bend of a finger that came down on this note at `began` and is at `x` now, in semitones. Where it came down that is 0, so nobody has to hit the middle of a key. What it was beside
    /// that is evened out on the way: from three semitones on, the middle of a key is that very note.
    public static func bend(on keys: Keybed, note: Int, began: Double, at x: Double) -> Double {
        let beside = min(max(keys.pitch(at: began) - Double(note), -1), 1), by = keys.pitch(at: x) - Double(note), far = abs(by)
        return by - beside * (far <= 1 ? 1 : far >= 3 ? 0 : (3 - far) / 2)
    }

    /// Its slide, from 0, the edge towards the player, to 1. `relative`: where it came down is the middle, and the ends are the ends.
    public static func slide(began: Double, at up: Double, relative: Bool) -> Double {
        let up = up.isFinite ? min(max(up, 0), 1) : 0.5
        guard relative else { return up }
        let began = began.isFinite ? min(max(began, 0), 1) : 0.5
        return up < began ? 0.5 * up / began : up > began ? 0.5 + 0.5 * (up - began) / (1 - began) : 0.5
    }
}
