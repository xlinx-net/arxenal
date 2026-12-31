import Foundation

/// The functions of A2UI's basic catalog. What each gives is in catalogue/a2ui/README.md, "Functions", and in cases/functions.json.
struct Functions {
    let language: String
    let words: [String: String]
    let limits: A2UILimits

    private func verdict(_ isValid: Bool, _ word: String, _ n: Json? = nil) -> Json {
        isValid ? .object(["valid": true]) : .object(["valid": false, "message": .string(filled(words[word] ?? "", ["n": text(of: n)]))])
    }

    /// Nothing if it takes more than there is for it. Then it has taken that and no more, and the others are looked for with the rest.
    private func isFound(_ pattern: Pattern, in text: String, room: inout Int) -> Bool? {
        let most = min(room, limits.patternWork)
        var left = most
        defer { room -= most - left }
        return try? pattern.isFound(in: text, work: &left)
    }

    /// Works one of them out. All that it takes was worked out before. `room`: how much may still be done for patterns. It is less after one.
    func work(_ name: String, _ given: [String: Json], room: inout Int) throws -> Json? {
        let value = given["value"], least = given["min"]?.number, most = given["max"]?.number
        switch name {
        case "required": return verdict(![nil, .null, .string(""), .array([])].contains(value), "required")
        case "email":
            guard let text = value?.text, letters(in: text) <= limits.matched, let email = Tables.shared.email else { return verdict(false, "email") }
            return verdict(isFound(email, in: text, room: &room) == true, "email")         // A pattern like any other
        case "regex":
            let text = ArxenalA2UI.text(of: value), wanted = ArxenalA2UI.text(of: given["pattern"])
            guard letters(in: wanted) <= limits.pattern, let pattern = try? Pattern(wanted, most: limits.patternSteps) else { throw Wrong("bad_pattern") }
            let fits = letters(in: text) <= limits.matched
            guard let isFound = isFound(pattern, in: fits ? text : "", room: &room) else { throw Wrong("bad_pattern") }
            return verdict(fits && isFound, "pattern")
        case "length":
            let count = Double(value?.text.map(letters(in:)) ?? value?.list?.count ?? 0)
            if let least, count < least { return verdict(false, "shortest", .number(least)) }
            return verdict(count <= most ?? .infinity, "longest", most.map(Json.number))
        case "numeric":
            guard let number = number(of: value) else { return verdict(false, "number") }
            if let least, number < least { return verdict(false, "least", .number(least)) }
            return verdict(number <= most ?? .infinity, "most", most.map(Json.number))
        case "and", "or":
            guard let all = given["values"]?.list else { throw Wrong.argument("values", of: name, "list") }         // Only a template can say that, or what a path leads to
            return .bool(name == "and" ? all.allSatisfy(isYes) : all.contains(where: isYes))
        case "not": return .bool(!isYes(value))
        case "formatNumber": return .string(try formatted(given, of: name))
        case "formatCurrency": return .string(try formatted(given, of: name, currency: text(of: given["currency"])))
        case "formatDate": return .string(try date(value, text(of: given["format"])))
        case "pluralize":
            guard let count = number(of: value) else { throw Wrong.argument("value", of: name, "number") }
            func form(_ name: String) -> Json? { given[name] == .null ? nil : given[name] }
            let exactly = count == 0 ? form("zero") : count == 1 ? form("one") : count == 2 ? form("two") : nil
            return .string(text(of: exactly ?? form(Plural.form(of: count, in: language)) ?? form("other")))
        default: throw Wrong("no_function", ["name": name])
        }
    }

    private func formatted(_ given: [String: Json], of function: String, currency: String? = nil) throws -> String {
        func isThere(_ name: String) -> Json? { given[name] == .null ? nil : given[name] }
        guard let value = number(of: given["value"]) else { throw Wrong.argument("value", of: function, "number") }
        let digits = isThere("decimals").map { number(of: $0) ?? -1 }
        if let digits { guard digits >= 0, digits <= 20, digits == digits.rounded() else { throw Wrong.argument("decimals", of: function, "digits") } }
        if let currency { guard currency.utf8.count == 3, currency.utf8.allSatisfy({ (0x61...0x7A).contains($0 | 0x20) }) else { throw Wrong.argument("currency", of: function, "currency") } }
        let format = NumberFormatter()
        format.locale = Locale(identifier: language)
        format.numberStyle = currency == nil ? .decimal : .currency
        if let currency { format.currencyCode = currency.uppercased() }
        if let digits { (format.minimumFractionDigits, format.maximumFractionDigits) = (Int(digits), Int(digits)) }
        format.roundingMode = .halfUp           // The middle goes away from 0
        format.usesGroupingSeparator = isThere("grouping").map(isYes) ?? true
        // By the digits that it is written with, so that 1.005 is in the middle
        let exact = NSDecimalNumber(string: written(value), locale: Locale(identifier: "en_US_POSIX"))
        return format.string(from: abs(value) < 1e30 && exact != NSDecimalNumber.notANumber ? exact : NSNumber(value: value)) ?? written(value)
    }

    // MARK: Dates

    private struct Moment { var year = 0, month = 0, day = 0, hour = 0, minute = 0, second = 0 }

    /// A date as it is written, in whatever zone that is.
    private func moment(_ value: Json?) -> Moment? {
        if case .number(let ms) = value {
            guard abs(ms) <= 8.64e15 else { return nil }
            let seconds = Int((ms.rounded(.towardZero) / 1000).rounded(.down)), days = Int((Double(seconds) / 86400).rounded(.down)), rest = seconds - days * 86400
            let (year, month, day) = Self.day(days)
            guard (0...9999).contains(year) else { return nil }
            return Moment(year: year, month: month, day: day, hour: rest / 3600, minute: rest / 60 % 60, second: rest % 60)
        }
        guard let text = value?.text, Self.dateForm?.isFound(in: text) == true else { return nil }
        let all = Array(text.utf8)
        func number(_ at: Int, _ count: Int) -> Int { at + count <= all.count ? Int(String(decoding: all[at..<at + count], as: UTF8.self)) ?? 0 : 0 }
        var one = Moment(year: number(0, 4), month: number(5, 2), day: number(8, 2))
        if all.count > 10 { (one.hour, one.minute) = (number(11, 2), number(14, 2)) }
        if all.count > 16, all[16] == UInt8(ascii: ":") { one.second = number(17, 2) }
        let isLeap = one.year % 4 == 0 && (one.year % 100 != 0 || one.year % 400 == 0)
        guard (1...12).contains(one.month), one.day >= 1, one.day <= [31, isLeap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][one.month - 1], one.hour < 24, one.minute < 60, one.second < 60 else { return nil }
        return one
    }
    private static let dateForm = try? Pattern(#"^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$"#)

    /// The day so many days after the first of 1970, and the other way round. Counted here, as everywhere in the kit, so it is the same on every platform.
    private static func day(_ days: Int) -> (Int, Int, Int) {
        let z = days + 719_468, era = (z >= 0 ? z : z - 146_096) / 146_097, dayOfEra = z - era * 146_097
        let yearOfEra = (dayOfEra - dayOfEra / 1460 + dayOfEra / 36_524 - dayOfEra / 146_096) / 365, dayOfYear = dayOfEra - (365 * yearOfEra + yearOfEra / 4 - yearOfEra / 100)
        let shifted = (5 * dayOfYear + 2) / 153, month = shifted < 10 ? shifted + 3 : shifted - 9
        return (yearOfEra + era * 400 + (month <= 2 ? 1 : 0), month, dayOfYear - (153 * shifted + 2) / 5 + 1)
    }
    /// UTC with milliseconds and a Z.
    static func timestamp(_ date: Date) -> String {
        let ms = Int((date.timeIntervalSince1970 * 1000).rounded()), days = Int((Double(ms) / 86_400_000).rounded(.down)), rest = ms - days * 86_400_000, (year, month, day) = day(days)
        func padded(_ number: Int, _ count: Int) -> String { String(repeating: "0", count: max(0, count - String(number).count)) + String(number) }
        return "\(padded(year, 4))-\(padded(month, 2))-\(padded(day, 2))T\(padded(rest / 3_600_000, 2)):\(padded(rest / 60000 % 60, 2)):\(padded(rest / 1000 % 60, 2)).\(padded(rest % 1000, 3))Z"
    }
    private static func weekday(_ one: Moment) -> Int {
        let year = one.month < 3 ? one.year - 1 : one.year, shifts = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4]
        return ((year + year / 4 - year / 100 + year / 400 + shifts[one.month - 1] + one.day) % 7 + 7) % 7
    }

    private func date(_ value: Json?, _ format: String) throws -> String {
        guard let one = moment(value) else { throw Wrong("date") }          // Without what it is: that may be what a person typed
        let names = DateFormatter()
        names.calendar = Calendar(identifier: .gregorian)
        names.locale = Locale(identifier: language)
        func two(_ number: Int) -> String { number < 10 ? "0\(number)" : String(number) }
        let twelve = one.hour % 12 == 0 ? 12 : one.hour % 12
        let parts: [(String, () -> String)] = [
            ("yyyy", { String(repeating: "0", count: max(0, 4 - String(one.year).count)) + String(one.year) }), ("yy", { two(one.year % 100) }),
            ("MMMM", { names.monthSymbols[one.month - 1] }), ("MMM", { names.shortMonthSymbols[one.month - 1] }), ("MM", { two(one.month) }), ("M", { String(one.month) }),
            ("EEEE", { names.weekdaySymbols[Self.weekday(one)] }), ("E", { names.shortWeekdaySymbols[Self.weekday(one)] }), ("dd", { two(one.day) }), ("d", { String(one.day) }),
            ("HH", { two(one.hour) }), ("H", { String(one.hour) }), ("hh", { two(twelve) }), ("h", { String(twelve) }), ("mm", { two(one.minute) }), ("ss", { two(one.second) }),
            ("a", { one.hour < 12 ? names.amSymbol : names.pmSymbol })
        ]
        var out = "", rest = Array(format.unicodeScalars)[...]
        while let first = rest.first {
            if first == "'" {
                out += Self.quoted(&rest)
            } else if let part = parts.first(where: { name, _ in rest.starts(with: name.unicodeScalars) || name.hasPrefix("y") && rest.starts(with: name.uppercased().unicodeScalars) }) {
                rest.removeFirst(part.0.count)
                out += part.1()
            } else {
                out.unicodeScalars.append(rest.removeFirst())
            }
        }
        return out
    }
    /// What stands from a quote to the last one that can end it: two in it are one of them. Two alone are one, and so is one that nothing ends.
    private static func quoted(_ rest: inout ArraySlice<Unicode.Scalar>) -> String {
        var text = String.UnicodeScalarView(), found: (end: Int, text: String.UnicodeScalarView)?, at = rest.startIndex + 1
        while at < rest.endIndex {
            if rest[at] == "'" {
                found = (at, text)
                guard at + 1 < rest.endIndex, rest[at + 1] == "'" else { break }
                at += 1
            }
            text.append(rest[at])
            at += 1
        }
        let start = rest.startIndex
        rest = rest[((found?.end ?? start) + 1)...]
        guard let found, found.end > start + 1 else { return "'" }
        return String(found.text)
    }
}

/// Which form of a word a number takes. The system only says so for texts that are in an app, so the rules that most languages have are here, as Unicode's CLDR has them. Any other language goes by those of English.
enum Plural {
    static func form(of value: Double, in language: String) -> String {
        let n = abs(value), isWhole = n == n.rounded() && n < 1e15, i = isWhole ? Int(n) : Int(min(n, 1e15)), ten = i % 10, hundred = i % 100
        switch Locale(identifier: language).language.languageCode?.identifier ?? "en" {
        case "ja", "zh", "yue", "ko", "vi", "th", "id", "ms", "lo", "my": return "other"
        case "fr", "pt", "hy": return i < 2 ? "one" : "other"
        case "hi", "bn", "gu", "kn", "fa", "am", "zu": return i == 0 || n == 1 ? "one" : "other"
        case "es", "tr", "hu", "el", "bg", "da", "nb", "nn", "no", "ka", "az", "kk", "uz", "sq", "ta", "te", "ml", "mr": return n == 1 ? "one" : "other"
        case "ru", "uk", "be":
            guard isWhole else { return "other" }
            return ten == 1 && hundred != 11 ? "one" : (2...4).contains(ten) && !(12...14).contains(hundred) ? "few" : "many"
        case "sr", "hr", "bs":
            guard isWhole else { return "other" }
            return ten == 1 && hundred != 11 ? "one" : (2...4).contains(ten) && !(12...14).contains(hundred) ? "few" : "other"
        case "pl":
            guard isWhole else { return "other" }
            return i == 1 ? "one" : (2...4).contains(ten) && !(12...14).contains(hundred) ? "few" : "many"
        case "cs", "sk": return !isWhole ? "many" : i == 1 ? "one" : (2...4).contains(i) ? "few" : "other"
        case "sl": return !isWhole || hundred == 3 || hundred == 4 ? "few" : hundred == 1 ? "one" : hundred == 2 ? "two" : "other"
        case "lt":
            guard isWhole else { return "many" }
            return (11...19).contains(hundred) || ten == 0 ? "other" : ten == 1 ? "one" : "few"
        case "lv": return isWhole && (ten == 0 || (11...19).contains(hundred)) ? "zero" : isWhole && ten == 1 ? "one" : "other"
        case "ro": return isWhole && i == 1 ? "one" : !isWhole || i == 0 || (1...19).contains(hundred) ? "few" : "other"
        case "ar":
            guard isWhole else { return "other" }
            return i == 0 ? "zero" : i == 1 ? "one" : i == 2 ? "two" : (3...10).contains(hundred) ? "few" : hundred >= 11 ? "many" : "other"
        case "he": return isWhole && i == 1 || !isWhole && i == 0 ? "one" : isWhole && i == 2 ? "two" : "other"
        default: return isWhole && i == 1 ? "one" : "other"
        }
    }
}

// MARK: - Expressions

/// What is in `${...}` of a `formatString`.
indirect enum Expression {
    case value(Json)
    case path(String)
    case call(String, [String: Expression])

    /// Reads "Hello ${/name}" into its parts.
    static func read(_ template: String, deepest: Int) throws -> [Expression] {
        var reader = Reader(all: Array(template.unicodeScalars), template: template, deepest: deepest)
        return try reader.read()
    }

    private struct Reader {
        let all: [Unicode.Scalar]
        let template: String
        let deepest: Int
        var at = 0

        private var bad: Wrong { Wrong("expression", ["name": template]) }
        private var now: Unicode.Scalar? { at < all.count ? all[at] : nil }
        private func isNext(_ what: String) -> Bool { all[at...].starts(with: what.unicodeScalars) }
        private mutating func skip() { while let now, now.properties.isWhitespace { at += 1 } }
        private mutating func expect(_ what: String) throws {
            skip()
            guard isNext(what) else { throw bad }
            at += what.unicodeScalars.count
        }

        mutating func read() throws -> [Expression] {
            var found: [Expression] = [], words = String.UnicodeScalarView()
            while let now {
                if isNext("\\${") {
                    words.append(contentsOf: "${".unicodeScalars)
                    at += 3
                } else if isNext("${") {
                    if !words.isEmpty { found.append(.value(.string(String(words)))) }
                    words = .init()
                    at += 2
                    found.append(try expression(0))
                    try expect("}")
                } else {
                    words.append(now)
                    at += 1
                }
            }
            return words.isEmpty ? found : found + [.value(.string(String(words)))]
        }

        private func name() -> String {
            var end = at
            if end < all.count, all[end] == "@" { end += 1 }
            guard end < all.count, all[end].properties.isXIDStart || all[end] == "_" else { return "" }
            while end < all.count, all[end].properties.isXIDContinue { end += 1 }
            return String(String.UnicodeScalarView(all[at..<end]))
        }

        private mutating func expression(_ depth: Int) throws -> Expression {
            guard depth <= deepest else { throw bad }
            skip()
            if isNext("${") {
                at += 2
                let inside = try expression(depth + 1)
                try expect("}")
                return inside
            }
            if let quote = now, quote == "'" || quote == "\"" { return .value(.string(try quoted(quote))) }
            let name = name(), after = at + name.unicodeScalars.count
            if !name.isEmpty, after < all.count, all[after] == "(" {
                at = after + 1
                return .call(name, try arguments(depth))
            }
            var word = String.UnicodeScalarView()
            while let now, !now.properties.isWhitespace, !",(){}'\"$:".unicodeScalars.contains(now) {
                word.append(now)
                at += 1
            }
            guard !word.isEmpty else { throw bad }
            switch String(word) {
            case "true": return .value(true)
            case "false": return .value(false)
            case "null": return .value(.null)
            case let word: return number(of: .string(word)).map { .value(.number($0)) } ?? .path(word)
            }
        }

        private mutating func quoted(_ quote: Unicode.Scalar) throws -> String {
            var words = String.UnicodeScalarView()
            at += 1
            while let now, now != quote {
                if now == "\\" { at += 1 }
                guard let letter = self.now else { throw bad }
                words.append(letter)
                at += 1
            }
            guard now == quote else { throw bad }
            at += 1
            return String(words)
        }

        private mutating func arguments(_ depth: Int) throws -> [String: Expression] {
            var args: [String: Expression] = [:]
            skip()
            while now != ")" {
                skip()
                let arg = name()
                guard !arg.isEmpty, !arg.hasPrefix("@") else { throw bad }
                at += arg.unicodeScalars.count
                try expect(":")
                args[arg] = try expression(depth + 1)
                skip()
                if now == "," { at += 1 } else if now != ")" { throw bad }
            }
            at += 1
            return args
        }
    }
}

extension Json: ExpressibleByBooleanLiteral {
    init(booleanLiteral value: Bool) { self = .bool(value) }
}

// MARK: - A text without marks

/// The marks of Markdown, which the kit has no looks for.
enum Marks {
    /// The text without them, and whether all of it was a heading.
    static func off(_ text: String) -> (words: String, isTitle: Bool) {
        let lines = text.unicodeScalars.split(separator: "\n", omittingEmptySubsequences: false).map(Array.init)
        let without = lines.map { line -> String in
            var line = line
            if let count = heading(line) { line = Array(line[count...].drop { $0 == " " }) }
            let inner = line.prefix { $0 == " " }.count
            if inner <= 9, line.count > inner + 1, "-*+".unicodeScalars.contains(line[inner]), line[inner + 1] == " " {
                line = line[..<inner] + ["\u{2022}", " "] + line[(inner + 1)...].drop { $0 == " " }
            }
            return String(String.UnicodeScalarView(plain(line, 0)))
        }
        return (without.joined(separator: "\n"), lines.count == 1 && heading(lines[0]) != nil)
    }

    private static func heading(_ line: [Unicode.Scalar]) -> Int? {
        let count = line.prefix { $0 == "#" }.count
        return (1...6).contains(count) && line.count > count && line[count] == " " ? count : nil
    }

    private static let marks = ["**", "__", "*", "_", "`"].map { Array($0.unicodeScalars) }

    /// From left to right. Each ends at the next one like it, or is no mark, so a text that means to make it long takes no longer.
    private static func plain(_ line: [Unicode.Scalar], _ depth: Int) -> [Unicode.Scalar] {
        func find(_ what: [Unicode.Scalar], from: Int) -> Int? {
            guard from <= line.count - what.count else { return nil }
            return (from...(line.count - what.count)).first { line[$0..<$0 + what.count].elementsEqual(what) }
        }
        func isInWord(_ at: Int) -> Bool { line.indices.contains(at) && [.uppercaseLetter, .lowercaseLetter, .titlecaseLetter, .modifierLetter, .otherLetter, .decimalNumber, .letterNumber, .otherNumber].contains(line[at].properties.generalCategory) }
        var made: [Unicode.Scalar] = [], at = 0, none: Set<[Unicode.Scalar]> = []         // Marks that don't come again
        let middle: [Unicode.Scalar] = ["]", "("]
        var between = -1, bracket = -1
        while at < line.count {
            let link = line[at] == "[" ? 1 : line[at] == "!" && at + 1 < line.count && line[at + 1] == "[" ? 2 : 0
            if link > 0, !none.contains(middle) {
                // Where they are is looked for once for all that stands before it
                if between < at { between = find(middle, from: at) ?? .max }
                if bracket < at { bracket = find(["]"], from: at) ?? .max }
                if between < .max, let end = find([")"], from: between) {
                    if between == bracket {
                        made += line[(at + link)..<between]
                        at = end + 1
                        continue
                    }
                } else {
                    none.insert(middle)
                }
            }
            let mark = marks.first { line[at...].starts(with: $0) }
            if let mark, !none.contains(mark) {
                let from = at + mark.count
                if let end = find(mark, from: from) {
                    if end > from, line[from] != " ", line[end - 1] != " ", !(mark[0] == "_" && (isInWord(at - 1) || isInWord(end + mark.count))) {
                        made += mark == ["`"] || depth > 3 ? Array(line[from..<end]) : plain(Array(line[from..<end]), depth + 1)
                        at = end + mark.count
                        continue
                    }
                } else {
                    none.insert(mark)
                }
            }
            let step = mark?.count ?? 1
            made += line[at..<at + step]
            at += step
        }
        return made
    }
}
