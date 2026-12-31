import Foundation

/// A colour with its alpha channel as a number and as text: 0xRRGGBBAA.
public struct RGBA: Hashable, Sendable {
    /// How one is written. The short ones have each digit once instead of twice: #fa0 is #ffaa00.
    public enum Form: String, CaseIterable, Hashable, Sendable {
        case rgb, rgba, rrggbb, rrggbbaa

        /// Whether it says how much of the colour there is.
        public var hasAlpha: Bool { self == .rgba || self == .rrggbbaa }
    }

    /// 0xRRGGBBAA
    public var value: UInt32

    /// Makes one from 0xRRGGBBAA.
    public init(_ value: UInt32) { self.value = value }

    /// Makes one from 0xRRGGBB, and an alpha from 0, clear, to 255, opaque.
    public init(rgb: UInt32, alpha: Int = 255) { value = rgb << 8 | UInt32(min(max(0, alpha), 255)) }

    /// Reads "#fa0", "#fa08", "#ffaa00" or "#ffaa0088", also without the # and in capitals. Without an alpha channel it is opaque.
    public static func read(_ text: String) -> (color: RGBA, form: Form)? {
        let digits = text.utf8.first == UInt8(ascii: "#") ? text.utf8.dropFirst() : text.utf8[...]
        let forms: [Int: Form] = [3: .rgb, 4: .rgba, 6: .rrggbb, 8: .rrggbbaa]
        guard let form = forms[digits.count] else { return nil }
        var all: UInt32 = 0
        for digit in digits {
            guard let value = hexValue(digit) else { return nil }
            all = digits.count <= 4 ? all << 8 | UInt32(value) * 17 : all << 4 | UInt32(value)
        }
        return (form.hasAlpha ? RGBA(all) : RGBA(rgb: all), form)
    }

    /// Without its alpha channel, 0xRRGGBB.
    public var rgb: UInt32 { value >> 8 }
    /// 0 is clear, 255 opaque.
    public var alpha: Int { Int(value & 255) }
    /// The same in percent, to the nearest.
    public var percent: Int { (alpha * 100 + 127) / 255 }

    /// The alpha of so many percent. The same percent comes of it.
    public static func alpha(percent: Int) -> Int { (min(max(0, percent), 100) * 255 + 50) / 100 }

    /// #rrggbb
    public var rgbText: String { "#" + hexText(rgb, digits: 6) }
    /// #rrggbbaa
    public var rgbaText: String { "#" + hexText(value, digits: 8) }
    /// #rrggbb, or #rrggbbaa if it isn't opaque.
    public var text: String { text(.rrggbb) }

    /// In small letters, with a #. What a form has no room for gets a longer one, so reading it again gives the same colour.
    public func text(_ form: Form) -> String {
        let long = form.hasAlpha || alpha != 255 ? rgbaText : rgbText
        let twice = value >> 4 & 0x0F0F0F0F == value & 0x0F0F0F0F
        guard form == .rgb || form == .rgba, twice else { return long }
        return "#" + String(long.dropFirst().enumerated().filter { $0.offset % 2 == 0 }.map(\.element))
    }

    /// One of its eight hex digits.
    public subscript(digit: Int) -> Int {
        get { Int(value >> UInt32(28 - 4 * min(max(0, digit), 7)) & 15) }
        set {
            let shift = UInt32(28 - 4 * min(max(0, digit), 7))
            value = value & ~(15 << shift) | UInt32(newValue & 15) << shift
        }
    }

    /// What is seen of it on an opaque ground, 0xRRGGBB.
    public func over(_ ground: UInt32) -> UInt32 {
        var out: UInt32 = 0
        for shift in [UInt32(0), 8, 16] {
            let seen = ((rgb >> shift & 255) * (value & 255) + (ground >> shift & 255) * (255 - (value & 255)) + 127) / 255
            out |= seen << shift
        }
        return out
    }
}

/// A colour by its hue and two more. The hue is in degrees from 0 up to 360, which is 0 again. The others go from 0 to 1.
public enum ColorSpace: String, CaseIterable, Hashable, Sendable {
    /// Red, green and blue, from 0 to 255.
    case rgb
    /// Hue, saturation and value.
    case hsv
    /// Hue, saturation and lightness.
    case hsl

    /// The three parts of a colour. A grey has hue 0, and no saturation.
    public func parts(of rgb: UInt32) -> [Double] {
        let all = [UInt32(16), 8, 0].map { Double(rgb >> $0 & 255) / 255 }
        guard self != .rgb else { return all.map { ($0 * 255).rounded() } }
        let most = max(all[0], all[1], all[2]), least = min(all[0], all[1], all[2]), span = most - least
        var hue = 0.0
        if span > 0 {
            let sixth = most == all[0] ? (all[1] - all[2]) / span : most == all[1] ? 2 + (all[2] - all[0]) / span : 4 + (all[0] - all[1]) / span
            hue = 60 * (sixth < 0 ? sixth + 6 : sixth)
        }
        if self == .hsv { return [hue, most > 0 ? span / most : 0, most] }
        let sum = most + least
        return [hue, span > 0 ? min(1, span / (sum <= 1 ? sum : 2 - sum)) : 0, sum / 2]
    }

    /// The colour of three parts, 0xRRGGBB. What is out of its range counts as its end, and a hue goes around.
    public func color(_ parts: [Double]) -> UInt32 {
        guard parts.count == 3 else { return 0 }
        func share(_ value: Double) -> Double { value > 0 ? min(value, 1) : 0 }
        func byte(_ value: Double) -> UInt32 { UInt32((value * 255 + 1e-7).rounded()) }        // Half a step is a step, as with floats
        if self == .rgb { return parts.reduce(0) { $0 << 8 | byte(share($1 / 255)) } }
        let s = share(parts[1]), x = share(parts[2])
        let reach = self == .hsv ? 0 : s * min(x, 1 - x), least = self == .hsv ? x * (1 - s) : x - reach, most = self == .hsv ? x : x + reach
        var hue = (parts[0].isFinite ? parts[0] : 0).truncatingRemainder(dividingBy: 360)
        if hue < 0 { hue += 360 }
        return [0.0, 120, 240].reduce(0) { all, at in       // 1 around its own hue, 0 on the other side
            let away = abs(hue - at), near = min(away, 360 - away)
            return all << 8 | byte(share(least + (most - least) * share(2 - near / 60)))
        }
    }
}

/// How light colours are to an eye, by WCAG.
public enum Reading {
    private static func light(_ rgb: UInt32) -> Double {
        func linear(_ shift: UInt32) -> Double {
            let x = Double(rgb >> shift & 255) / 255
            return x * (x * (x * 0.305306011 + 0.682171111) + 0.012522878)      // Close to sRGB's curve
        }
        return 0.2126 * linear(16) + 0.7152 * linear(8) + 0.0722 * linear(0) + 0.05
    }

    /// From 1 to 21. Text needs 4.5.
    public static func contrast(_ one: UInt32, _ other: UInt32) -> Double {
        let x = light(one), y = light(other)
        return max(x / y, y / x)
    }

    /// Black or white, whichever reads better on it.
    public static func ink(on rgb: UInt32) -> UInt32 { light(rgb) * light(rgb) < 1.05 * 0.05 ? 0xFFFFFF : 0 }
}
