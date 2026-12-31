import ArxenalMath
import SwiftUI

// What the arithmetic of the kit calls them is what the options do, too

/// What a keyboard has, and what the wheel of a dial has.
public typealias KeyLayout = ArxenalMath.KeyLayout
/// One of the pages of a keyboard.
public typealias KeyPage = ArxenalMath.KeyPage
/// Which parts a colour is set by.
public typealias ColorSpace = ArxenalMath.ColorSpace
/// What the text of a host is.
public typealias HostKind = ArxenalMath.HostKind
/// A day of the calendar.
public typealias ArxDate = ArxenalMath.ArxDate
/// The order in which a date is shown and typed.
public typealias DateOrder = ArxenalMath.DateOrder
/// How much of a QR code may be unreadable.
public typealias QRLevel = ArxenalMath.QRLevel
/// How degrees of latitude and longitude are written.
public typealias PlaceForm = ArxenalMath.PlaceForm
/// Which values the steps of a range have.
public typealias RangeScale = ArxenalMath.RangeScale
/// From when on a control in the hand has the value.
public typealias TakesHold = ArxenalMath.TakesHold
/// A place on the way of a scale that is given by points, and its value.
public typealias ScalePoint = ArxenalMath.ScalePoint
/// Where what is lit of a range begins.
public typealias FillFrom = ArxenalMath.FillFrom
/// What note 60 is called.
public typealias MiddleC = ArxenalMath.MiddleC
/// One turn of an oscillator, or of what changes slowly.
public typealias WaveShape = ArxenalMath.WaveShape

/// Which keys of a piano have their name on them.
public enum KeyNames: String, CaseIterable, Hashable, Sendable {
    /// None of them.
    case none
    /// Each C.
    case c
    /// All.
    case all
}

/// What a clip does.
public enum ClipState: String, CaseIterable, Hashable, Sendable {
    /// There is none.
    case empty
    case stopped
    /// It waits to play.
    case queued
    case playing
    case recording
}

/// Which hand is to play a note.
public enum LaneHand: String, CaseIterable, Hashable, Sendable {
    /// Nobody said it.
    case none
    case left, right
}

/// What became of a note that comes down on the keys, as the app says.
public enum LaneState: String, CaseIterable, Hashable, Sendable {
    case waiting
    /// It is to be played now.
    case due
    /// It was played.
    case hit
    /// It wasn't.
    case missed
}

/// What is on a surface for fingers.
public enum SurfaceMode: String, CaseIterable, Hashable, Sendable {
    /// Rows and columns of them, which light.
    case pads
    /// Beside each other.
    case faders
    /// Eight places as large as they matter.
    case drums
    /// Nothing.
    case free
}

/// A finger as a platform hears of it: any number at once, each with a number of its own from when it comes down until it is gone, and with its pressure where the hardware gives one.
public struct SurfaceFinger: Hashable, Sendable {
    /// Its own number, as long as it is down. Below 0 are the kit's own.
    public var id: Int
    /// To the right, from 0 to 1.
    public var x: Double
    /// Up from the edge towards the player, from 0 to 1.
    public var y: Double
    /// From 0 to 1. Nothing: the hardware doesn't say, and that isn't 0.
    public var pressure: Double?
    /// How fast it came down, from 0 to 1. Nothing: nobody measured it.
    public var speed: Double?

    /// Makes one.
    public init(id: Int, x: Double, y: Double, pressure: Double? = nil, speed: Double? = nil) {
        (self.id, self.x, self.y, self.pressure, self.speed) = (id, x, y, pressure, speed)
    }
    /// The dial, which plays as one.
    static let dial = -2
}

/// What a message of MIDI is.
public enum MIDIEventKind: String, CaseIterable, Hashable, Sendable {
    case noteOn = "note_on"
    case noteOff = "note_off"
    case polyPressure = "poly_pressure"
    case control, program, pressure, bend, clock, start, `continue`, stop, sysex, other
}

/// Which IPv4 addresses are valid.
public enum AddressKind: String, CaseIterable, Hashable, Sendable {
    /// All of them.
    case any
    /// What one device can have: not 0.x.x.x nor 224.0.0.0 and above, and with a prefix not the first and the last of its network.
    case host
    /// 10.x.x.x, 172.16.x.x to 172.31.x.x and 192.168.x.x.
    case `private`
}

/// Which addresses a prefix is for.
public enum AddressFamily: String, CaseIterable, Hashable, Sendable {
    /// 0 to 32.
    case v4
    /// 0 to 128.
    case v6

    /// The longest prefix.
    var most: Int { self == .v4 ? 32 : 128 }
}

/// How a colour picker is laid out.
public enum PickerLayout: String, CaseIterable, Hashable, Sendable {
    /// The hue around, the others on arcs in it.
    case ring
    /// Saturation and value on a square, with a bar for the hue beside it, and one for alpha.
    case square
    /// A track for each.
    case sliders
}

/// How wide a component is.
public enum ArxWidth: Hashable, Sendable {
    /// As wide as what is in it.
    case natural
    /// As wide as what it is in.
    case fill
    /// So many points.
    case points(Double)
}

/// How strongly a control is drawn.
public enum Variant: String, CaseIterable, Hashable, Sendable {
    case solid, soft, outline, ghost
}

/// What something is about, as a colour of the skin.
public enum Tone: String, CaseIterable, Hashable, Sendable {
    case primary, neutral, success, warning, danger
}

/// How large a control is.
public enum ArxSize: String, CaseIterable, Hashable, Sendable {
    case small, medium, large
}

/// Which way something went.
public enum Trend: String, CaseIterable, Hashable, Sendable {
    /// Nothing is said about it.
    case none
    case up, down
}

/// What is at the end of a row.
public enum Trailing: String, CaseIterable, Hashable, Sendable {
    case none, chevron, `switch`, check
}

/// What a skeleton holds the place of.
public enum SkeletonShape: String, CaseIterable, Hashable, Sendable {
    case line, circle, box
}

/// Where words are in their place.
public enum ArxAlign: String, CaseIterable, Hashable, Sendable {
    case left, center, right

    var text: TextAlignment { self == .left ? .leading : self == .right ? .trailing : .center }
    var frame: Alignment { self == .left ? .leading : self == .right ? .trailing : .center }
}

// MARK: The units of what sensors measure. Their labels and factors are in ``Quantity``

/// What a temperature is written in.
public enum TemperatureUnit: String, CaseIterable, Hashable, Sendable {
    /// Degrees Celsius, Fahrenheit, and Kelvin.
    case c, f, k
}

/// What a pressure is written in.
public enum PressureUnit: String, CaseIterable, Hashable, Sendable {
    /// Hectopascals, kilopascals, and inches and millimetres of mercury.
    case hpa, kpa, inhg, mmhg
}

/// What a length is written in.
public enum LengthUnit: String, CaseIterable, Hashable, Sendable {
    /// Metres, centimetres, feet and inches.
    case m, cm, ft, `in`
}

/// What a speed is written in.
public enum SpeedUnit: String, CaseIterable, Hashable, Sendable {
    /// Metres per second, kilometres and miles per hour, and knots.
    case ms, kmh, mph, kn
}

/// What a weight is written in.
public enum MassUnit: String, CaseIterable, Hashable, Sendable {
    /// Grams, kilograms, ounces and pounds.
    case g, kg, oz, lb
}

/// What an amount of something liquid is written in.
public enum VolumeUnit: String, CaseIterable, Hashable, Sendable {
    /// Litres, cubic metres, and the gallons of the U.S. and of Britain.
    case l, m3, gal, impgal
}

/// What energy is written in.
public enum EnergyUnit: String, CaseIterable, Hashable, Sendable {
    /// Watt hours, kilowatt hours and kilojoules.
    case wh, kwh, kj
}

/// What three axes are of.
public enum AxesKind: String, CaseIterable, Hashable, Sendable {
    /// In m/s².
    case acceleration
    /// In degrees per second.
    case rotation
    /// In microteslas.
    case magnetism

    var quantity: Quantity { self == .acceleration ? .acceleration : self == .rotation ? .rotation : .magnetism }
}

/// What a sensor for the quality of air measures.
public enum AirKind: String, CaseIterable, Hashable, Sendable {
    /// Carbon dioxide, in parts per million.
    case co2
    /// An index of what evaporates.
    case voc
    /// Particles up to 2.5 µm, in µg/m³.
    case particles
}

/// What a sensor for light measures.
public enum LightKind: String, CaseIterable, Hashable, Sendable {
    /// Illuminance.
    case lux
    /// The global solar UV index.
    case uv
}

/// One of the values of a power meter.
public enum PowerPart: String, CaseIterable, Hashable, Sendable {
    case voltage, current, power, energy
}

/// What a satellite receiver says about where it is.
public enum PlaceFix: String, CaseIterable, Hashable, Sendable {
    /// Nothing yet.
    case unknown
    /// It is looking for satellites.
    case none
    /// It knows where it is, but not how high.
    case two
    /// That, too.
    case three
}

/// Where a drawer comes from.
public enum DrawerSide: String, CaseIterable, Hashable, Sendable {
    case left, right
}

/// A picture, given by the app.
public struct ArxPicture: Equatable, Sendable {
    /// What is drawn, scaled to fill its place.
    public var image: Image

    /// Makes one from an image.
    public init(_ image: Image) {
        self.image = image
    }
}

/// A colour without transparency, as the skins and the catalogue have them.
public struct ArxRGB: Hashable, Sendable, ExpressibleByIntegerLiteral, CustomStringConvertible {
    /// Red, green and blue, eight bits each: 0xRRGGBB.
    public var value: UInt32

    /// Makes one from 0xRRGGBB.
    public init(_ value: UInt32) {
        self.value = value & 0xFFFFFF
    }

    /// Makes one from 0xRRGGBB.
    public init(integerLiteral value: UInt32) {
        self.init(value)
    }

    /// Reads "#RRGGBB".
    public init?(_ text: String) {
        guard text.count == 7, text.hasPrefix("#"), let value = UInt32(text.dropFirst(), radix: 16) else { return nil }
        self.init(value)
    }

    /// "#RRGGBB"
    public var description: String { String(format: "#%06X", value) }

    /// The same colour for SwiftUI.
    public var color: Color {
        Color(.sRGB, red: Double(value >> 16) / 255, green: Double(value >> 8 & 0xFF) / 255, blue: Double(value & 0xFF) / 255)
    }
}

extension Choice: ExpressibleByStringLiteral {
    /// A choice with only a label: `choices: ["Day", "Week"]`.
    public init(stringLiteral label: String) {
        self.init(label: label)
    }
}

/// 24 of 24 is 0, and -1 is 23.
func around(_ index: Int, _ count: Int) -> Int { turned(index, by: 0, of: count) }

func clamp<T: Comparable>(_ low: T, _ value: T, _ high: T) -> T {
    max(low, min(value, high))
}

/// A whole number from one that may be anything, also not finite.
func whole(_ value: Double) -> Int {
    value.isFinite ? Int(clamp(-1e9, value.rounded(), 1e9)) : 0
}

// MARK: - Words

enum Words {
    /// "Living room" becomes living-room.
    static func id(_ label: String) -> String {
        var id: [UInt8] = []
        let dash = UInt8(ascii: "-")
        for letter in label.utf8 {
            let lower = (65...90).contains(letter) ? letter + 32 : letter
            if (97...122).contains(lower) || (48...57).contains(lower) || lower == dash || lower == UInt8(ascii: "_") {
                id.append(lower)
            } else if let last = id.last, last != dash {
                id.append(dash)
            }
            if id.count == 48 { break }     // Leaves room for a number and what components add
        }
        while id.last == dash { id.removeLast() }
        return String(decoding: id, as: UTF8.self)
    }

    /// An id that is made of several can get too long. Then it ends with a hash of all of it, as what makes two different is often at their end.
    static func fitted(_ id: String) -> String {
        guard id.utf8.count > 64 else { return id }
        let hash = id.utf8.reduce(UInt32(2_166_136_261)) { ($0 ^ UInt32($1)) &* 16_777_619 }      // FNV-1a
        var start = "", room = 55
        for letter in id.unicodeScalars {       // Never half of one
            room -= String(letter).utf8.count
            guard room >= 0 else { break }
            start.unicodeScalars.append(letter)
        }
        let digits = String(hash, radix: 16)
        return start + "-" + String(repeating: "0", count: 8 - digits.count) + digits
    }

    /// Each of them once: the second "intro" is "intro-2".
    static func unique(_ ids: [String], besides others: Set<String> = []) -> [String] {
        var taken = others
        return ids.map { unique($0, &taken) }
    }

    static func unique(_ wanted: String, _ taken: inout Set<String>) -> String {
        var id = wanted, number = 2
        while !taken.insert(id).inserted {
            id = "\(wanted)-\(number)"
            number += 1
        }
        return id
    }

    /// The id of something in a list: its own, or one made from its label or its place.
    static func item(id: String, label: String, _ index: Int, _ what: String = "item") -> String {
        let id = id.isEmpty ? self.id(label) : id
        return id.isEmpty ? "\(what)-\(index + 1)" : id
    }

    /// As many digits after the point as the step has: 0.5 gives 21.5.
    static func number(_ value: Double, step: Double, unit: String = "") -> String { numberText(value, step: step, unit: unit) }

    /// A unit as it stands after a number: 50%, 21°C, but 38 µT and 5 min.
    static func after(unit: String) -> String { spaced(unit: unit) }

    /// What a chart shows: how many values somebody knew, from which to which, the last one, and how many nobody knew. If the last of all is one of those, nobody knows how it is now.
    @MainActor static func said(_ values: [Double?], step: Double, unit: String) -> String {
        guard let all = Series.summary(values) else { return values.isEmpty ? ArxWords.noPoints : ArxWords.notKnown }
        func number(_ value: Double) -> String { self.number(value, step: step, unit: unit) }
        let points = ArxWords.points(n: String(all.count), low: number(all.low), high: number(all.high), last: all.endsInAHole && all.count > 1 ? ArxWords.notKnown : number(all.last))
        return ArxWords.joined([points, all.holes > 0 ? ArxWords.pointsUnknown(n: String(all.holes)) : ""])
    }

    /// What has no words is said to be not known.
    @MainActor static func heard(_ says: String) -> String { says.isEmpty ? ArxWords.notKnown : says }

    /// Something after its name, if it has one.
    @MainActor static func named(_ label: String, _ says: String) -> String { label.isEmpty ? says : ArxWords.labelAndValue(label: label, value: says) }

    static func percent(_ value: Double) -> String { number((value * 100).rounded(), step: 1, unit: "%") }

    /// A share of a way with so many steps, as exactly as these are: 45%, and with more than a hundred 44.5%. 0 is as many as a scale has.
    static func place(_ share: Double, steps: Int) -> String { number(share * 100, step: (steps > 0 ? steps : FittedScale.steps) > 100 ? 0.1 : 1, unit: "%") }

    /// Ada Byron is AB.
    static func initials(_ name: String) -> String {
        name.split(separator: " ").prefix(2).compactMap(\.first).map(String.init).joined().uppercased()
    }

    /// 3:05
    static func clock(_ seconds: Double) -> String {
        let all = max(0, Int(seconds.isFinite ? min(seconds, 1e9) : 0))
        return "\(all / 60):" + (all % 60 < 10 ? "0" : "") + "\(all % 60)"
    }
}
