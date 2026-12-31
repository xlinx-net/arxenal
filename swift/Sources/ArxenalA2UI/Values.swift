import Foundation

/// Why something can't be worked out: an id of `errors` in the contract, and what goes into its words.
struct Wrong: Error {
    let id: String
    let values: [String: String]
    init(_ id: String, _ values: [String: String] = [:]) { (self.id, self.values) = (id, values) }
    static func argument(_ name: String, of function: String, _ what: String) -> Wrong { Wrong("argument", ["name": name, "function": function, "what": Tables.shared.what[what] ?? what]) }
}

// MARK: - From one kind to another

/// A value as a text.
func text(of value: Json?) -> String {
    switch value {
    case nil, .null: ""
    case .bool(let value): value ? "true" : "false"
    case .number(let value): written(value)
    case .string(let text): text
    case let value?: value.written
    }
}

/// A value as yes or no.
func isYes(_ value: Json?) -> Bool {
    switch value {
    case .bool(let value): value
    case .number(let value): value != 0 && !value.isNaN
    case .string(let text): text.lowercased() == "true"
    case .object(let all): all["valid"]?.isTrue == true
    default: false
    }
}

/// A value as a number, if it is one or a text that is written as one.
func number(of value: Json?) -> Double? {
    switch value {
    case .number(let value): value.isFinite ? value : nil
    case .string(let text): written(asNumber: text)
    default: nil
    }
}

/// The system's own reads more, such as "0x10", "inf" and "nan".
private func written(asNumber text: String) -> Double? {
    let all = text.unicodeScalars.drop(while: \.properties.isWhitespace), word = Array(all.reversed().drop(while: \.properties.isWhitespace).reversed())
    var at = 0
    func digits() -> Int {
        let from = at
        while at < word.count, ("0"..."9").contains(word[at]) { at += 1 }
        return at - from
    }
    func isSign() -> Bool { at < word.count && (word[at] == "+" || word[at] == "-") }
    if isSign() { at += 1 }
    var count = digits()
    if at < word.count, word[at] == "." {
        at += 1
        count += digits()
    }
    guard count > 0 else { return nil }
    if at < word.count, word[at] == "e" || word[at] == "E" {
        at += 1
        if isSign() { at += 1 }
        guard digits() > 0 else { return nil }
    }
    guard at == word.count, let value = Double(String(String.UnicodeScalarView(word))), value.isFinite else { return nil }
    return value
}

/// Letters are code points, on every platform.
func letters(in text: String) -> Int { text.unicodeScalars.count }

// MARK: - Places in the data

/// The names on the way to a place, from the root of the data.
typealias Way = [String]

/// Names that a program in JavaScript would trip over. No platform takes them, so that all are the same.
private let never: Set<String> = ["__proto__", "constructor", "prototype"]

/// `scope`: where what has no slash at its beginning is. Slashes are looked for among the code points, as one with an accent on it would be another letter to Swift.
func way(to path: String, in scope: Way = []) throws -> Way {
    let isWhole = path.utf8.first == UInt8(ascii: "/")
    var names: Way = []
    for part in path.unicodeScalars.split(separator: "/") {
        var name = String.UnicodeScalarView(), rest = part.makeIterator()
        while let one = rest.next() {
            guard one == "~" else {
                name.append(one)
                continue
            }
            switch rest.next() {
            case "0": name.append("~")
            case "1": name.append("/")
            default: throw Wrong("path", ["name": path])
            }
        }
        names.append(String(name))
    }
    if path == "." { names = [] }
    guard !names.contains(where: never.contains) else { throw Wrong("path", ["name": path]) }
    return isWhole ? names : scope + names
}

/// The same as a path.
func path(of way: Way) -> String {
    way.map { "/" + String($0.unicodeScalars.reduce(into: String.UnicodeScalarView()) { $0.append(contentsOf: $1 == "~" ? "~0".unicodeScalars : $1 == "/" ? "~1".unicodeScalars : String($1).unicodeScalars) }) }.joined()
}

/// Its place in a list, if a name is one.
private func place(_ name: String) -> Int? {
    let all = Array(name.utf8)
    guard !all.isEmpty, all.count < 10, all.allSatisfy({ (0x30...0x39).contains($0) }), all.count == 1 || all[0] != 0x30 else { return nil }
    return Int(name)
}

extension Json {
    /// What is in a place, if anything is.
    func at(_ way: some Sequence<String>) -> Json? {
        var now = self
        for name in way {
            switch now {
            case .array(let all):
                guard let place = place(name), place < all.count else { return nil }
                now = all[place]
            case .object(let all):
                guard let one = all[name] else { return nil }
                now = one
            default: return nil
            }
        }
        return now
    }

    /// The same with something else in one place. Null takes it away, and leaves a hole in a list.
    func putting(_ value: Json, at way: ArraySlice<String>, highest: Int, whole: Way) throws -> Json {
        guard let name = way.first else { return value }
        let rest = way.dropFirst()
        switch self {
        case .array(var all):
            guard let at = place(name), at <= highest else { throw Wrong("path", ["name": path(of: whole)]) }
            guard value != .null || at < all.count else { return self }
            while all.count <= at { all.append(.null) }
            all[at] = try all[at].putting(value, at: rest, highest: highest, whole: whole)
            return .array(all)
        case .object(var all):
            let before = all[name]
            if value == .null, before == nil { return self }
            all[name] = value == .null && rest.isEmpty ? nil : try (before ?? .null).putting(value, at: rest, highest: highest, whole: whole)
            return .object(all)
        case .null:
            guard value != .null else { return self }
            return try (place(name) != nil ? Json.array([]) : .object([:])).putting(value, at: way, highest: highest, whole: whole)
        default: throw Wrong("path", ["name": path(of: whole)])         // Nothing can be in a text or a number
        }
    }
}
