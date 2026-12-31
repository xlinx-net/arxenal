// Text by its letters, keys to type it with, and bytes in hex.

/// Text by its letters. A letter is one code point: an e with its accent is one, and so is an emoji.
public enum Letters {
    /// Whether it is one line: without control characters.
    public static func isText(_ text: String) -> Bool {
        text.unicodeScalars.allSatisfy { $0.value >= 0x20 && !(0x7F...0x9F).contains($0.value) }
    }

    /// Without what isn't one line.
    public static func onlyText(_ text: String) -> String {
        var out = ""
        out.unicodeScalars.append(contentsOf: text.unicodeScalars.filter { isText(String($0)) })
        return out
    }

    /// Whether two texts have the same letters. Swift itself takes an é for the same as an e with an accent after it, and those are two.
    public static func same(_ one: String, _ other: String) -> Bool { one.unicodeScalars.elementsEqual(other.unicodeScalars) }

    /// How many there are.
    public static func count(_ text: String) -> Int { text.unicodeScalars.count }

    /// Each by itself.
    public static func all(_ text: String) -> [String] { text.unicodeScalars.map(String.init) }

    private static func joined(_ all: some Sequence<Unicode.Scalar>) -> String {
        var out = ""
        out.unicodeScalars.append(contentsOf: all)
        return out
    }

    /// The first so many.
    public static func first(_ text: String, _ count: Int) -> String { joined(text.unicodeScalars.prefix(max(0, count))) }

    /// With something put in before the letter at a place, or at the end.
    public static func inserting(_ letter: String, in text: String, at place: Int) -> String {
        first(text, place) + letter + joined(text.unicodeScalars.dropFirst(max(0, place)))
    }

    /// Without the letter at a place.
    public static func removing(at place: Int, from text: String) -> String {
        guard place >= 0 else { return text }
        return first(text, place) + joined(text.unicodeScalars.dropFirst(place + 1))
    }

    /// a to z in capitals. Nothing else changes.
    public static func upper(_ text: String) -> String {
        joined(text.unicodeScalars.map { (97...122).contains($0.value) ? Unicode.Scalar(UInt8($0.value) - 32) : $0 })
    }

    /// A to Z in small letters. Nothing else changes.
    public static func lower(_ text: String) -> String {
        joined(text.unicodeScalars.map { (65...90).contains($0.value) ? Unicode.Scalar(UInt8($0.value) + 32) : $0 })
    }

    /// Whether each word of what is wanted is somewhere in a text. Words are what is between spaces. Capitals and small letters are
    /// the same, for a to z only.
    public static func found(_ wanted: String, in text: String) -> Bool {
        let all = Array(upper(text).unicodeScalars)
        return upper(wanted).unicodeScalars.split(separator: " ").allSatisfy { word in
            all.indices.contains { all[$0...].starts(with: word) }
        }
    }

    /// The text after turning the wheel at one place by so many steps. The last letter and the free place after it can also have
    /// nothing in them: that is how a text gets longer and shorter. `most` is how many letters there may be.
    public static func turned(_ text: String, at place: Int, by steps: Int, wheel: String, most: Int) -> String {
        let all = Array(text.unicodeScalars), wheel = Array(wheel.unicodeScalars)
        let free = place >= all.count, last = place + 1 >= all.count
        guard !wheel.isEmpty, steps != 0, place >= 0, !(free && all.count >= most) else { return text }
        let places = wheel.count + (last ? 1 : 0)       // Nothing comes after the last one
        // One that the wheel doesn't have is before the first, and after the last
        let now = free ? wheel.count : wheel.firstIndex(of: all[place]) ?? (steps > 0 ? -1 : 0)
        let to = ArxenalMath.turned(now, by: steps, of: places)
        let next = to < wheel.count ? String(wheel[to]) : ""
        return free ? text + next : inserting(next, in: removing(at: place, from: text), at: place)
    }
}

/// What a keyboard has, and what the wheel of a dial has.
public enum KeyLayout: String, CaseIterable, Hashable, Sendable {
    /// Letters, numbers and signs.
    case text
    /// The same, with @, point and hyphen in place of the space.
    case email
    /// The same, with point, hyphen and slash in place of the space.
    case url
    /// 0 to 9, point and hyphen.
    case number
    /// 0 to 9 and a to f.
    case hex
    /// 0 to 9 and nothing else.
    case digits

    /// Whether it has letters, numbers and signs on pages of their own.
    public var hasPages: Bool { self == .text || self == .email || self == .url }

    /// All that it has, for a dial. The end is next to nothing: what a text of this kind goes on with.
    public var wheel: String {
        let words = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
        return switch self {
        case .text: words + ".,-_'\"!?@&()/:;+*=#$%<>[]{}\\|^~` "
        case .email: words + "-_+!#$%&'*/=?^`{|}~\"(),:;<>[]\\.@"
        case .url: words + "_~?&=%#+@!$'()*,;\"<>[]{}\\|^`:-/."
        case .number: "0123456789-."
        case .hex: "0123456789abcdef"
        case .digits: "0123456789"
        }
    }

    /// Whether it has a letter, on whichever page.
    public func has(_ letter: String) -> Bool { Letters.count(letter) == 1 && wheel.unicodeScalars.contains { String($0) == letter } }
}

/// One of the pages of a keyboard.
public enum KeyPage: String, CaseIterable, Hashable, Sendable {
    case letters, numbers, signs

    /// The one that comes after it.
    public var next: KeyPage { self == .letters ? .numbers : self == .numbers ? .signs : .letters }
}

/// How the keys of a keyboard are beside each other.
public enum KeyShape: String, CaseIterable, Hashable, Sendable {
    /// Ten beside each other, as on a typewriter.
    case wide
    /// Seven, by the alphabet: for a round screen.
    case round
    /// Thirteen, by the alphabet, in few rows.
    case tiny
}

/// A key.
public struct Key: Hashable, Sendable {
    /// What a press on it does.
    public enum Does: Hashable, Sendable {
        case type(String), shift, delete, page, done
    }

    /// What a press does.
    public var does: Does
    /// How wide it is, where a letter is 1.
    public var width = 1.0

    /// What others call it: the letter itself, or space, shift, delete, page and done.
    public var id: String {
        switch does {
        case .type(let letter): letter == " " ? "space" : letter
        case .shift: "shift"
        case .delete: "delete"
        case .page: "page"
        case .done: "done"
        }
    }

    /// The keys of a keyboard, row by row. There are as many rows on each page, so what is in the last one stays where it is.
    public static func rows(_ layout: KeyLayout, _ page: KeyPage, _ shape: KeyShape) -> [[Key]] {
        func types(_ letters: String) -> [Key] { letters.map { Key(does: .type(String($0))) } }
        func ends(_ letters: String, shift: Bool = false) -> [Key] {
            let width = shape == .wide || letters.isEmpty ? 1.5 : 1
            return (shift ? [Key(does: .shift, width: width)] : []) + types(letters) + [Key(does: .delete, width: width)]
        }
        let round = shape == .round, tiny = shape == .tiny
        let rows: [[Key]] = switch layout {
        case .digits: (tiny ? ["12345", "67890"] : ["123", "456", "789", "0"]).map(types)
        case .number: (tiny ? ["123456", "7890.-"] : ["123", "456", "789", ".0-"]).map(types)
        case .hex: (tiny ? ["01234567", "89abcdef"] : ["0123", "4567", "89ab", "cdef"]).map(types)
        default:
            switch page {
            case .letters:
                tiny ? ["abcdefghijklm", "nopqrstuvwxyz"].map(types)
                    : round ? ["abcdefg", "hijklmn", "opqrstu"].map(types) + [ends("vwxyz", shift: true)]
                    : ["qwertyuiop", "asdfghjkl"].map(types) + [ends("zxcvbnm", shift: true)]
            case .numbers:
                tiny ? ["1234567890-/:", ";()&@\".,?!'*+"].map(types)
                    : round ? ["1234567", "890-/:;", "()&@\".,"].map(types) + [ends("?!'*+=")]
                    : ["1234567890", "-/:;()&@\""].map(types) + [ends(".,?!'*+=")]
            case .signs:
                tiny ? ["#$%^_[]{}\\", "<>|~`="].map(types)
                    : round ? ["#$%^_", "[]{}\\", "<>|~`"].map(types) + [ends("")]
                    : ["#$%^_[]{}\\", "<>|~`"].map(types) + [ends("")]
            }
        }
        // What is in the last row isn't in the ones above it, so that no page has a key twice
        let last = low(layout, page, shape), there = Set(last.map(\.does))
        return rows.map { row in row.filter { if case .type = $0.does { !there.contains($0.does) } else { true } } } + [last]
    }

    /// The last row: what isn't a letter, a number or a sign.
    private static func low(_ layout: KeyLayout, _ page: KeyPage, _ shape: KeyShape) -> [Key] {
        let tiny = shape == .tiny, wide = shape == .wide
        guard layout.hasPages else { return [Key(does: .delete, width: tiny ? 3 : 1.4), Key(does: .done, width: tiny ? 3 : 1.4)] }
        let first = tiny ? (page == .letters ? [Key(does: .shift, width: 1.4)] : []) + [Key(does: .delete, width: 1.4)] : []
        let types = (layout == .text ? " " : layout == .email ? "@.-" : ".-/").map {
            Key(does: .type(String($0)), width: $0 == " " ? (wide ? 6.4 : tiny ? 3.6 : 2.2) : 1)
        }
        return first + [Key(does: .page, width: tiny ? 3.2 : 1.4)] + types + [Key(does: .done, width: tiny ? 2.4 : wide ? 2 : 1.4)]
    }

    /// How many letters fit beside each other.
    public static func across(_ layout: KeyLayout, _ shape: KeyShape) -> Int {
        shape == .tiny ? 13 : layout == .hex ? 4 : !layout.hasPages ? 3 : shape == .round ? 7 : 10
    }
}

/// Bytes, each as two hex digits.
public enum Octets {
    /// Reads so many bytes, in capitals or not. A colon, a hyphen or a space may be between bytes: the same one everywhere, at
    /// equal distances.
    public static func read(_ text: String, count: Int) -> [UInt8]? {
        let all = Array(text.utf8)
        var bytes: [UInt8] = [], separator: UInt8?, group = 0, since = 0, at = 0
        while at < all.count {
            if isSeparator(all[at]) {
                guard separator.map({ $0 == all[at] && since == group }) ?? (since > 0) else { return nil }
                separator = all[at]
                group = since
                since = 0
                at += 1
                continue
            }
            guard at + 1 < all.count, let high = hexValue(all[at]), let low = hexValue(all[at + 1]),
                  separator == nil || since < group, bytes.count < count else { return nil }
            bytes.append(high << 4 | low)
            since += 1
            at += 2
        }
        return bytes.count == count && (separator == nil || since > 0) ? bytes : nil
    }

    private static func isSeparator(_ letter: UInt8) -> Bool { letter == UInt8(ascii: ":") || letter == UInt8(ascii: "-") || letter == UInt8(ascii: " ") }

    /// Why a text isn't so many bytes: the id of a reason, or nothing if it is.
    public static func whyNot(_ text: String, count: Int) -> String? {
        guard read(text, count: count) == nil else { return nil }
        guard text.utf8.allSatisfy({ hexValue($0) != nil || isSeparator($0) }) else { return "not_hex" }
        return text.utf8.filter { hexValue($0) != nil }.count == 2 * count ? "wrong_separators" : "wrong_length"
    }

    /// In small letters, with something between every so many bytes.
    public static func text(_ bytes: [UInt8], separator: String = "", group: Int = 1) -> String {
        bytes.enumerated().map { ($0 > 0 && $0 % max(1, group) == 0 ? separator : "") + hexText(UInt32($1), digits: 2) }.joined()
    }

    /// Whether it is a hex digit.
    public static func isDigit(_ letter: String) -> Bool { letter.utf8.count == 1 && letter.utf8.first.flatMap(hexValue) != nil }
}
