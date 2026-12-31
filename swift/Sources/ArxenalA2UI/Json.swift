import Arxenal
import Foundation

/// JSON whose objects keep the order of their names: an agent hears of what is wrong in the order in which it wrote it, and an object as a text is as it came.
enum Json: Hashable, Sendable {
    case null
    case bool(Bool)
    case number(Double)
    case string(String)
    case array([Json])
    case object(Fields)

    subscript(_ name: String) -> Json? { fields?[name] }
    var fields: Fields? { if case .object(let all) = self { all } else { nil } }
    var text: String? { if case .string(let text) = self { text } else { nil } }
    var number: Double? { if case .number(let number) = self { number } else { nil } }
    var list: [Json]? { if case .array(let all) = self { all } else { nil } }
    var isTrue: Bool { self == .bool(true) }
}

/// What is in an object. Two are the same if they have the same, in any order.
struct Fields: Hashable, Sendable, Sequence, ExpressibleByDictionaryLiteral {
    private(set) var names: [String] = []
    private var values: [String: Json] = [:]

    init() {}
    init(dictionaryLiteral elements: (String, Json)...) { for (name, value) in elements { self[name] = value } }

    var count: Int { names.count }
    var isEmpty: Bool { names.isEmpty }
    func has(_ name: String) -> Bool { values[name] != nil }

    subscript(_ name: String) -> Json? {
        get { values[name] }
        set {
            let isNew = values.updateValue(newValue ?? .null, forKey: name) == nil
            if newValue == nil {
                values[name] = nil
                if !isNew { names.removeAll { $0 == name } }
            } else if isNew {
                names.append(name)
            }
        }
    }

    func makeIterator() -> AnyIterator<(name: String, value: Json)> {
        var rest = names.makeIterator()
        return AnyIterator { rest.next().map { ($0, values[$0] ?? .null) } }
    }

    static func == (one: Fields, other: Fields) -> Bool { one.values == other.values }
    func hash(into hasher: inout Hasher) { hasher.combine(values) }
}

// MARK: - As a text

/// A number as JavaScript writes it: the shortest that reads as the same number.
func written(_ value: Double) -> String {
    guard value.isFinite else { return value.isNaN ? "NaN" : value < 0 ? "-Infinity" : "Infinity" }
    guard value != 0 else { return "0" }
    // Swift's has the same digits, and other rules for where the point goes
    let parts = "\(value.magnitude)".split(separator: "e")
    let halves = parts[0].split(separator: ".", omittingEmptySubsequences: false)
    let fraction = halves.count > 1 && halves[1] != "0" ? String(halves[1]) : ""
    var digits = String(halves[0]) + fraction, point = halves[0].count + (parts.count > 1 ? Int(parts[1]) ?? 0 : 0)
    while digits.hasPrefix("0") {
        digits.removeFirst()
        point -= 1
    }
    while digits.hasSuffix("0") { digits.removeLast() }
    let sign = value < 0 ? "-" : "", count = digits.count
    switch point {
    case count...21 where count <= point: return sign + digits + String(repeating: "0", count: point - count)
    case 1...21: return sign + digits.prefix(point) + "." + digits.dropFirst(point)
    case -5...0: return sign + "0." + String(repeating: "0", count: -point) + digits
    default:
        let power = point - 1
        return sign + digits.prefix(1) + (count > 1 ? "." + digits.dropFirst() : "") + "e" + (power < 0 ? "-" : "+") + String(abs(power))
    }
}

extension Json {
    /// Without spaces, as JavaScript writes it.
    var written: String {
        var out = ""
        write(to: &out)
        return out
    }

    private func write(to out: inout String) {
        switch self {
        case .null: out += "null"
        case .bool(let value): out += value ? "true" : "false"
        case .number(let value): out += value.isFinite ? ArxenalA2UI.written(value) : "null"
        case .string(let text): Self.write(text, to: &out)
        case .array(let all):
            out += "["
            for (index, one) in all.enumerated() {
                if index > 0 { out += "," }
                one.write(to: &out)
            }
            out += "]"
        case .object(let all):
            out += "{"
            for (index, one) in all.enumerated() {
                if index > 0 { out += "," }
                Self.write(one.name, to: &out)
                out += ":"
                one.value.write(to: &out)
            }
            out += "}"
        }
    }

    private static func write(_ text: String, to out: inout String) {
        out += "\""
        for one in text.unicodeScalars {
            switch one {
            case "\"": out += "\\\""
            case "\\": out += "\\\\"
            case "\n": out += "\\n"
            case "\r": out += "\\r"
            case "\t": out += "\\t"
            case "\u{8}": out += "\\b"
            case "\u{C}": out += "\\f"
            case _ where one.value < 0x20: out += "\\u00" + (one.value < 16 ? "0" : "") + String(one.value, radix: 16)
            default: out.unicodeScalars.append(one)
            }
        }
        out += "\""
    }
}

// MARK: - To and from the kit's

extension Json {
    /// Names come in the order of the alphabet, as nobody knows another one.
    init(_ value: ArxValue) {
        switch value {
        case .null: self = .null
        case .bool(let value): self = .bool(value)
        case .number(let value): self = .number(value)
        case .string(let value): self = .string(value)
        case .array(let all): self = .array(all.map(Json.init))
        case .object(let all):
            var fields = Fields()
            for name in all.keys.sorted() { fields[name] = all[name].map(Json.init) }
            self = .object(fields)
        }
    }

    var value: ArxValue {
        switch self {
        case .null: .null
        case .bool(let value): .bool(value)
        case .number(let value): .number(value)
        case .string(let value): .string(value)
        case .array(let all): .array(all.map(\.value))
        case .object(let all): .object(Dictionary(all.map { ($0.name, $0.value.value) }) { $1 })
        }
    }
}

// MARK: - Measuring

enum TooMuch { case deep, many }

/// Whether something is deeper than that, or has more values in it. It stops counting there, and never calls itself, as nobody knows yet how deep it is.
func measure(_ value: ArxValue, deepest: Int, most: Int) -> TooMuch? {
    var open = [(value, 0)], count = 0
    while let (now, depth) = open.popLast() {
        if depth > deepest { return .deep }
        count += 1
        if count > most { return .many }
        switch now {
        case .array(let all): open += all.map { ($0, depth + 1) }
        case .object(let all): open += all.values.map { ($0, depth + 1) }
        default: break
        }
    }
    return nil
}
func measure(_ value: Json, deepest: Int, most: Int) -> TooMuch? {
    var open = [(value, 0)], count = 0
    while let (now, depth) = open.popLast() {
        if depth > deepest { return .deep }
        count += 1
        if count > most { return .many }
        switch now {
        case .array(let all): open += all.map { ($0, depth + 1) }
        case .object(let all): open += all.map { ($0.value, depth + 1) }
        default: break
        }
    }
    return nil
}

// MARK: - Reading

/// Reads JSON. What is deeper than it may be is passed over without going in, however deep it is, and only `isTooDeep` tells.
struct JsonReader {
    struct NoJson: Error {}
    private let bytes: [UInt8]
    private var at = 0
    /// How deep something can be: that of a message is 0.
    let deepest: Int
    private(set) var isTooDeep = false

    init(_ data: some Sequence<UInt8>, deepest: Int = 500) {
        bytes = Array(data)
        self.deepest = deepest
        if bytes.starts(with: [0xEF, 0xBB, 0xBF]) { at = 3 }
    }

    static func read(_ data: some Sequence<UInt8>) throws -> Json {
        var reader = JsonReader(data)
        let one = try reader.value(0)
        guard reader.isAtEnd else { throw NoJson() }
        return one
    }

    /// One message after the other: those in a list, and others that stand beside each other. For each, what it is and whether something in it is too deep.
    mutating func messages(_ each: (Json, Bool) -> Void) throws {
        while !isAtEnd {
            if bytes[at] == UInt8(ascii: "[") {
                at += 1
                if take("]") { continue }
                repeat { try message(each) } while take(",")
                guard take("]") else { throw NoJson() }
            } else {
                try message(each)
                _ = take(",")
            }
        }
    }
    private mutating func message(_ each: (Json, Bool) -> Void) throws {
        isTooDeep = false
        let one = try value(0)
        each(one, isTooDeep)
    }

    private mutating func skip() { while at < bytes.count, [0x20, 0x0A, 0x0D, 0x09].contains(bytes[at]) { at += 1 } }
    private var isAtEnd: Bool {
        mutating get {
            skip()
            return at >= bytes.count
        }
    }
    private mutating func take(_ sign: Unicode.Scalar) -> Bool {
        skip()
        guard at < bytes.count, bytes[at] == UInt8(ascii: sign) else { return false }
        at += 1
        return true
    }
    private mutating func word(_ word: StaticString, _ value: Json) throws -> Json {
        for i in 0..<word.utf8CodeUnitCount {
            guard at < bytes.count, bytes[at] == word.utf8Start[i] else { throw NoJson() }
            at += 1
        }
        return value
    }

    private mutating func value(_ depth: Int) throws -> Json {
        skip()
        guard at < bytes.count else { throw NoJson() }
        switch bytes[at] {
        case UInt8(ascii: "{"), UInt8(ascii: "["):
            guard depth <= deepest else {
                isTooDeep = true
                try pass()
                return .null
            }
            return bytes[at] == UInt8(ascii: "{") ? try object(depth) : try array(depth)
        case UInt8(ascii: "\""): return .string(try string())
        case UInt8(ascii: "t"): return try word("true", .bool(true))
        case UInt8(ascii: "f"): return try word("false", .bool(false))
        case UInt8(ascii: "n"): return try word("null", .null)
        default: return .number(try number())
        }
    }

    /// Past everything up to the bracket that ends this one.
    private mutating func pass() throws {
        var open: [UInt8] = []
        while at < bytes.count {
            switch bytes[at] {
            case UInt8(ascii: "\""):
                _ = try string()
                continue
            case UInt8(ascii: "{"): open.append(UInt8(ascii: "}"))
            case UInt8(ascii: "["): open.append(UInt8(ascii: "]"))
            case UInt8(ascii: "}"), UInt8(ascii: "]"): guard open.popLast() == bytes[at] else { throw NoJson() }
            default: break
            }
            at += 1
            if open.isEmpty { return }
        }
        throw NoJson()
    }

    private mutating func array(_ depth: Int) throws -> Json {
        at += 1
        var all: [Json] = []
        if take("]") { return .array(all) }
        repeat { all.append(try value(depth + 1)) } while take(",")
        guard take("]") else { throw NoJson() }
        return .array(all)
    }

    private mutating func object(_ depth: Int) throws -> Json {
        at += 1
        var all = Fields()
        if take("}") { return .object(all) }
        repeat {
            skip()
            guard at < bytes.count, bytes[at] == UInt8(ascii: "\"") else { throw NoJson() }
            let name = try string()
            guard take(":") else { throw NoJson() }
            all[name] = try value(depth + 1)
        } while take(",")
        guard take("}") else { throw NoJson() }
        return .object(all)
    }

    private mutating func number() throws -> Double {
        let from = at
        func isDigit(_ at: Int) -> Bool { at < bytes.count && (0x30...0x39).contains(bytes[at]) }
        if at < bytes.count, bytes[at] == UInt8(ascii: "-") { at += 1 }
        guard isDigit(at) else { throw NoJson() }
        if bytes[at] == UInt8(ascii: "0") { at += 1 } else { while isDigit(at) { at += 1 } }
        if at < bytes.count, bytes[at] == UInt8(ascii: ".") {
            at += 1
            guard isDigit(at) else { throw NoJson() }
            while isDigit(at) { at += 1 }
        }
        if at < bytes.count, bytes[at] | 0x20 == UInt8(ascii: "e") {
            at += 1
            if at < bytes.count, bytes[at] == UInt8(ascii: "+") || bytes[at] == UInt8(ascii: "-") { at += 1 }
            guard isDigit(at) else { throw NoJson() }
            while isDigit(at) { at += 1 }
        }
        guard let value = Double(String(decoding: bytes[from..<at], as: UTF8.self)) else { throw NoJson() }
        return value
    }

    private mutating func string() throws -> String {
        at += 1
        var out: [UInt8] = []
        while at < bytes.count {
            let one = bytes[at]
            at += 1
            switch one {
            case UInt8(ascii: "\""): return String(decoding: out, as: UTF8.self)
            case 0..<0x20: throw NoJson()
            case UInt8(ascii: "\\"):
                guard at < bytes.count else { throw NoJson() }
                let next = bytes[at]
                at += 1
                switch next {
                case UInt8(ascii: "\""), UInt8(ascii: "\\"), UInt8(ascii: "/"): out.append(next)
                case UInt8(ascii: "b"): out.append(8)
                case UInt8(ascii: "f"): out.append(12)
                case UInt8(ascii: "n"): out.append(10)
                case UInt8(ascii: "r"): out.append(13)
                case UInt8(ascii: "t"): out.append(9)
                case UInt8(ascii: "u"): out += Array(String(Character(try escaped())).utf8)
                default: throw NoJson()
                }
            default: out.append(one)
            }
        }
        throw NoJson()
    }

    private mutating func unit() throws -> UInt32 {
        guard at + 4 <= bytes.count, bytes[at..<at + 4].allSatisfy({ UInt8(ascii: "0")...UInt8(ascii: "9") ~= $0 || UInt8(ascii: "a")...UInt8(ascii: "f") ~= $0 | 0x20 }),
              let unit = UInt32(String(decoding: bytes[at..<at + 4], as: UTF8.self), radix: 16) else { throw NoJson() }
        at += 4
        return unit
    }
    /// A letter in one or two halves. Half a one can't be in a text here, and becomes the sign for that.
    private mutating func escaped() throws -> Unicode.Scalar {
        let first = try unit()
        guard (0xD800...0xDFFF).contains(first) else { return Unicode.Scalar(first) ?? "\u{FFFD}" }
        guard first < 0xDC00, at + 1 < bytes.count, bytes[at] == UInt8(ascii: "\\"), bytes[at + 1] == UInt8(ascii: "u") else { return "\u{FFFD}" }
        let before = at
        at += 2
        let second = try unit()
        guard (0xDC00...0xDFFF).contains(second) else {
            at = before
            return "\u{FFFD}"
        }
        return Unicode.Scalar(0x10000 + (first - 0xD800) << 10 + (second - 0xDC00)) ?? "\u{FFFD}"
    }
}
