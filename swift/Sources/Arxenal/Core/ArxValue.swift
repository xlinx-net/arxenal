import Foundation

/// A piece of JSON: what a component can be made from when an app, a file or an agent describes it as data.
public enum ArxValue: Hashable, Sendable {
    /// Nothing.
    case null
    /// True or false.
    case bool(Bool)
    /// A number.
    case number(Double)
    /// A text.
    case string(String)
    /// Several of them.
    case array([ArxValue])
    /// Several of them by name.
    case object([String: ArxValue])

    init(_ value: Bool) { self = .bool(value) }
    init(_ value: Int) { self = .number(Double(value)) }
    init(_ value: Double) { self = .number(value) }
    init(_ value: Double?) { self = value.map { .number($0) } ?? .null }
    init(_ value: String) { self = .string(value) }
    init(_ value: FieldNumber) { self = value.number.map { .number(Double($0)) } ?? .string("") }
    init(_ value: [String]) { self = .array(value.map { .string($0) }) }
    // As in data: what is as it would be anyway isn't said, and what isn't known isn't there
    init(_ value: RollEdit) { self = ["ids": ArxValue(value.ids), "before": ArxValue(value.before), "after": ArxValue(value.after)] }
    init(_ value: MPENote) {
        var all: [String: ArxValue] = ["finger": ArxValue(value.finger), "note": ArxValue(value.note), "channel": ArxValue(value.channel), "velocity": ArxValue(value.velocity), "bend": ArxValue(value.bend),
                                       "slide": ArxValue(value.slide), "lift": ArxValue(value.lift)]
        if let pressure = value.pressure { all["pressure"] = .number(pressure) }
        self = .object(all)
    }
    init(_ value: SurfaceTouch) {
        var all: [String: ArxValue] = ["finger": ArxValue(value.finger), "x": .number(value.x), "y": .number(value.y)]
        if !value.on.isEmpty { all["on"] = .string(value.on) }
        if value.note >= 0 { all["note"] = ArxValue(value.note) }
        if let pressure = value.pressure { all["pressure"] = .number(pressure) }
        if let speed = value.speed { all["speed"] = .number(speed) }
        self = .object(all)
    }
    init(_ value: SurfaceMode) { self = .string(value.rawValue) }
    init(_ value: [RollNote]) {
        let standard = RollNote().velocity
        self = .array(value.map { one in
            var all: [String: ArxValue] = ["id": .string(one.id), "note": ArxValue(one.note), "at": .number(one.at), "length": .number(one.length)]
            if one.velocity != standard { all["velocity"] = ArxValue(one.velocity) }
            return .object(all)
        })
    }
    init(_ value: ArxDate) { self = .string(value.description) }
    init(_ value: FieldDate) { self = .string(value.description) }
    init(_ value: ArxRGB) { self = .string(value.description) }

    /// Reads JSON.
    public init(json: Data) throws {
        self = try JSONDecoder().decode(ArxValue.self, from: json)
    }

    /// What is in an object under this name, if this is one.
    public subscript(_ name: String) -> ArxValue? {
        if case .object(let all) = self { all[name] } else { nil }
    }

    /// The text, if this is one.
    public var text: String? { if case .string(let text) = self { text } else { nil } }
    /// The number, if this is one.
    public var number: Double? { if case .number(let number) = self { number } else { nil } }
    /// What is in the array, if this is one.
    public var list: [ArxValue]? { if case .array(let list) = self { list } else { nil } }
}

extension ArxValue: Codable {
    /// Reads any JSON.
    public init(from decoder: any Decoder) throws {
        let one = try decoder.singleValueContainer()
        if one.decodeNil() {
            self = .null
        } else if let value = try? one.decode(Bool.self) {
            self = .bool(value)
        } else if let value = try? one.decode(Double.self) {
            self = .number(value)
        } else if let value = try? one.decode(String.self) {
            self = .string(value)
        } else if let value = try? one.decode([ArxValue].self) {
            self = .array(value)
        } else {
            self = .object(try one.decode([String: ArxValue].self))
        }
    }

    /// Writes it as JSON.
    public func encode(to encoder: any Encoder) throws {
        var one = encoder.singleValueContainer()
        switch self {
        case .null: try one.encodeNil()
        case .bool(let value): try one.encode(value)
        case .number(let value): try one.encode(value)
        case .string(let value): try one.encode(value)
        case .array(let value): try one.encode(value)
        case .object(let value): try one.encode(value)
        }
    }
}

extension ArxValue: ExpressibleByStringLiteral, ExpressibleByBooleanLiteral, ExpressibleByIntegerLiteral,
    ExpressibleByFloatLiteral, ExpressibleByArrayLiteral, ExpressibleByDictionaryLiteral, ExpressibleByNilLiteral {
    /// Makes one from a literal.
    public init(stringLiteral value: String) { self = .string(value) }
    /// Makes one from a literal.
    public init(booleanLiteral value: Bool) { self = .bool(value) }
    /// Makes one from a literal.
    public init(integerLiteral value: Int) { self = .number(Double(value)) }
    /// Makes one from a literal.
    public init(floatLiteral value: Double) { self = .number(value) }
    /// Makes one from a literal.
    public init(arrayLiteral elements: ArxValue...) { self = .array(elements) }
    /// Makes one from a literal.
    public init(dictionaryLiteral elements: (String, ArxValue)...) {
        self = .object(Dictionary(elements, uniquingKeysWith: { $1 }))
    }
    /// Makes one from a literal.
    public init(nilLiteral: ()) { self = .null }
}
