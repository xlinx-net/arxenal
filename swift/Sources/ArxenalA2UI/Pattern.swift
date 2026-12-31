/// The patterns of A2UI's `regex`: whether one is found in a text. It goes through the text once with all that could still match, and never back, so no pattern of an agent can take long. That is
/// why it isn't the system's, and why it is the same on every platform: catalogue/a2ui/README.md, "Functions".
struct Pattern: Sendable {
    struct Bad: Error {}

    /// How many steps a pattern may have once its counts are written out, with what looks ahead in it. An app can say fewer.
    static let mostSteps = 5000

    private indirect enum Node: Sendable {
        case letter(Letters)
        case all([Node])
        case one([Node])
        case times(Node, least: Int, most: Int?)
        case place(Place)
        case ahead(Node, isNot: Bool, number: Int)

        /// It matches nothing, however often it is counted.
        var isNothing: Bool {
            switch self {
            case .all(let of): of.allSatisfy(\.isNothing)
            case .times(let of, _, let most): most == 0 || of.isNothing
            default: false
            }
        }
    }
    private enum Place: Sendable { case start, end, edge, inside }

    /// Which letters will do.
    private struct Letters: Sendable {
        var ranges: [ClosedRange<UInt32>] = []
        var isNot = false
        /// Those in a class that are what isn't in others, such as \D.
        var others: [Letters] = []
        /// As many as are written in it: a letter, a range and one such as \w are one each, whatever lies in them. That is what looking at it counts.
        var parts = 1
        func has(_ code: UInt32) -> Bool { (ranges.contains { $0.contains(code) } || others.contains { $0.has(code) }) != isNot }

        static let digit = Letters(ranges: [48...57])
        static let word = Letters(ranges: [48...57, 65...90, 97...122, 95...95])
        static let space = Letters(ranges: [9...13, 32...32, 0xA0...0xA0, 0x1680...0x1680, 0x2000...0x200A, 0x2028...0x2029, 0x202F...0x202F, 0x205F...0x205F, 0x3000...0x3000, 0xFEFF...0xFEFF])
        static let notLineEnd = Letters(ranges: [10...10, 13...13, 0x2028...0x2029], isNot: true)
        var not: Letters { Letters(ranges: ranges, isNot: !isNot, others: others, parts: parts) }
        static func just(_ code: UInt32) -> Letters { Letters(ranges: [code...code]) }
    }

    private let node: Node
    private let looks: Int
    private let most: Int

    /// Reads one. `most`: how many steps it may have.
    init(_ pattern: String, most: Int = mostSteps) throws {
        self.most = most
        var reader = Reader(all: Array(pattern.unicodeScalars))
        node = try reader.read()
        looks = reader.looks
        // So that it is refused when it is read, and not only once there is a text
        _ = try Way(node, looks, letters: [], most: most, work: .max)
    }

    /// Whether it is found anywhere in the text. For the kit's own patterns, which are short.
    func isFound(in text: String) -> Bool {
        var work = Int.max
        return (try? isFound(in: text, work: &work)) ?? false
    }

    /// The same for one of an agent. `work`: how much may still be done. It is less afterwards by what this took, and if that is more than there is this throws and has taken all of it. It is counted alike on
    /// all platforms, to the last one, or a surface near the limit had a fault on one of them and none on the next ("Patterns" in catalogue/a2ui/README.md):
    ///  - one for each step that is laid but the end, and what looks ahead once for all its copies;
    ///  - one for each step that is come to at a place in the text, the end as well, up to the first place where that is come to. What looks ahead goes through all places, from the last;
    ///  - at a place with a letter after it, for each letter or class that is come to as many as are written in it. Not where the end was come to.
    func isFound(in text: String, work: inout Int) throws -> Bool {
        do {
            var way = try Way(node, looks, letters: text.unicodeScalars.map(\.value), most: most, work: work)
            let isFound = try way.places(isFirstEnough: true).contains(true)
            work = way.work
            return isFound
        } catch {
            work = 0
            throw error
        }
    }

    // MARK: Reading

    private struct Reader {
        let all: [Unicode.Scalar]
        var at = 0
        var looks = 0

        private var now: Unicode.Scalar? { at < all.count ? all[at] : nil }
        private mutating func take(_ what: String) -> Bool {
            let wanted = Array(what.unicodeScalars)
            guard all[at...].starts(with: wanted) else { return false }
            at += wanted.count
            return true
        }
        private mutating func next() throws -> Unicode.Scalar {
            guard let now else { throw Bad() }
            at += 1
            return now
        }

        mutating func read() throws -> Node {
            let all = try either(isAhead: false)
            guard now == nil else { throw Bad() }
            return all
        }
        private mutating func either(isAhead: Bool) throws -> Node {
            var of = [try row(isAhead: isAhead)]
            while take("|") { of.append(try row(isAhead: isAhead)) }
            return of.count == 1 ? of[0] : .one(of)
        }
        private mutating func row(isAhead: Bool) throws -> Node {
            var of: [Node] = []
            while let now, now != "|", now != ")" { of.append(try item(isAhead: isAhead)) }
            return .all(of)
        }
        private mutating func item(isAhead: Bool) throws -> Node {
            let one = try single(isAhead: isAhead)
            guard let (least, most) = try count() else { return one }
            switch one {
            case .place, .ahead: throw Bad()
            default: break
            }
            _ = take("?")       // Whether it takes few or many only matters for what was matched, and nobody asks that
            return .times(one, least: least, most: most)
        }
        private mutating func count() throws -> (Int, Int?)? {
            if take("*") { return (0, nil) }
            if take("+") { return (1, nil) }
            if take("?") { return (0, 1) }
            guard take("{") else { return nil }
            let least = try number(), most = take(",") ? (now == "}" ? nil : try number()) : least
            guard take("}"), most ?? least >= least else { throw Bad() }
            return (least, most)
        }
        private mutating func number() throws -> Int {
            var count = 0, has = false
            while let digit = now, ("0"..."9").contains(digit) {
                at += 1
                (count, has) = (count * 10 + Int(digit.value - 48), true)
                guard count <= Pattern.mostSteps else { throw Bad() }
            }
            guard has else { throw Bad() }
            return count
        }
        private mutating func single(isAhead: Bool) throws -> Node {
            let letter = try next()
            switch letter {
            case ".": return .letter(.notLineEnd)
            case "^": return .place(.start)
            case "$": return .place(.end)
            case "[": return .letter(try letters())
            case "(": return try group(isAhead: isAhead)
            case "\\": return take("b") ? .place(.edge) : take("B") ? .place(.inside) : .letter(try escaped(isInClass: false).letters)
            case "*", "+", "?", "{", "}", "]": throw Bad()
            default: return .letter(.just(letter.value))
            }
        }
        private mutating func group(isAhead: Bool) throws -> Node {
            let isNot = take("?!"), looks = isNot || take("?=")
            guard !(looks && isAhead), looks || take("?:") || now != "?" else { throw Bad() }
            let of = try either(isAhead: isAhead || looks)
            guard take(")") else { throw Bad() }
            guard looks else { return of }
            self.looks += 1
            return .ahead(of, isNot: isNot, number: self.looks - 1)
        }

        /// After a backslash. `code` is there where it is one letter.
        private mutating func escaped(isInClass: Bool) throws -> (letters: Letters, code: UInt32?) {
            let letter = try next()
            switch letter {
            case "d": return (.digit, nil)
            case "D": return (.digit.not, nil)
            case "w": return (.word, nil)
            case "W": return (.word.not, nil)
            case "s": return (.space, nil)
            case "S": return (.space.not, nil)
            default:
                let code = try code(of: letter, isInClass: isInClass)
                return (.just(code), code)
            }
        }
        private mutating func code(of letter: Unicode.Scalar, isInClass: Bool) throws -> UInt32 {
            switch letter {
            case "t": return 9
            case "n": return 10
            case "v": return 11
            case "f": return 12
            case "r": return 13
            case "0" where !(now.map { ("0"..."9").contains($0) } ?? false): return 0
            case "x": return try hex(2)
            case "u":
                guard take("{") else { return try hex(4) }
                var digits = ""
                while now != "}" { digits.unicodeScalars.append(try next()) }
                at += 1
                guard !digits.isEmpty, digits.unicodeScalars.allSatisfy(\.properties.isASCIIHexDigit), let code = UInt32(digits, radix: 16), code <= 0x10FFFF else { throw Bad() }
                return code
            case "b" where isInClass: return 8
            case "-" where isInClass: return letter.value
            case _ where "^$\\.*+?()[]{}|/".unicodeScalars.contains(letter): return letter.value
            default: throw Bad()
            }
        }
        private mutating func hex(_ count: Int) throws -> UInt32 {
            var code: UInt32 = 0
            for _ in 0..<count {
                guard let digit = UInt32(String(try next()), radix: 16) else { throw Bad() }
                code = code * 16 + digit
            }
            return code
        }
        private mutating func letters() throws -> Letters {
            var made = Letters(parts: 0)
            made.isNot = take("^")
            func one(_ reader: inout Reader) throws -> (letters: Letters, code: UInt32?) {
                let letter = try reader.next()
                return letter == "\\" ? try reader.escaped(isInClass: true) : (.just(letter.value), letter.value)
            }
            while !take("]") {
                let from = try one(&self)
                made.parts += 1
                if now == "-", at + 1 >= all.count || all[at + 1] != "]" {
                    at += 1
                    let to = try one(&self)
                    guard let first = from.code, let last = to.code, first <= last else { throw Bad() }
                    made.ranges.append(first...last)
                } else {
                    made.others.append(from.letters)
                }
            }
            return made
        }
    }

    // MARK: Going through a text

    private enum Step {
        case done
        case letter(Letters, to: Int)
        case both(Int, Int)
        case place(Place, to: Int)
        /// Only where this was found.
        case found([Bool], to: Int)
    }

    /// The steps through a text for a pattern. `isBack`: from its end to its beginning.
    private struct Way {
        private var steps: [Step] = [.done]
        private var start = 0
        private let letters: [UInt32]
        private let isBack: Bool
        /// How many steps there are in all, also in what looks ahead.
        private var count = 1
        /// Where each of those that look ahead would match. That is the same wherever it is written out once more.
        private var ahead: [[Bool]?]
        private let most: Int
        /// How much may still be done.
        private(set) var work: Int

        init(_ node: Node, _ looks: Int, letters: [UInt32], most: Int, work: Int, isBack: Bool = false, after count: Int = 1) throws {
            (self.letters, self.isBack, self.count, ahead, self.most, self.work) = (letters, isBack, count, Array(repeating: nil, count: looks), most, work)
            start = try lay(node, before: 0)
        }

        private mutating func take(_ much: Int) throws {
            work -= much
            guard work >= 0 else { throw Bad() }
        }

        private mutating func add(_ step: Step) throws -> Int {
            guard count < most else { throw Bad() }
            count += 1
            try take(1)
            steps.append(step)
            return steps.count - 1
        }

        /// Lays it before the step `to`, and gives where it begins.
        private mutating func lay(_ node: Node, before to: Int) throws -> Int {
            guard !node.isNothing else { return to }
            switch node {
            case .letter(let letters): return try add(.letter(letters, to: to))
            case .all(let of): return try (isBack ? of : of.reversed()).reduce(to) { try lay($1, before: $0) }
            case .one(let of):
                var starts: [Int] = []
                for one in of { starts.append(try lay(one, before: to)) }
                return try starts.dropFirst().reduce(starts[0]) { try add(.both($0, $1)) }
            case .times(let of, let least, let most):
                var after = to
                if let most {
                    for _ in least..<max(least, most) {
                        let one = try lay(of, before: after)
                        after = try add(.both(one, to))
                    }
                } else {
                    let loop = try add(.both(0, to))
                    steps[loop] = .both(try lay(of, before: loop), to)
                    after = loop
                }
                for _ in 0..<least {
                    let one = try lay(of, before: after)
                    if one == after { break }       // There is nothing in it, however often: `((){5000}){5000}` would never end
                    after = one
                }
                return after
            case .place(let place): return try add(.place(place, to: to))
            case .ahead(let of, let isNot, let number):
                if ahead[number] == nil {
                    // Where in the text it would match, found once for all places by going back from the end
                    var way = try Way(of, 0, letters: letters, most: most, work: work, isBack: true, after: count)
                    ahead[number] = try way.places().map { $0 != isNot }
                    (count, work) = (way.count, way.work)
                }
                return try add(.found(ahead[number] ?? [], to: to))
            }
        }

        private func isAt(_ what: Place, _ place: Int) -> Bool {
            func isWord(_ at: Int) -> Bool { letters.indices.contains(at) && Letters.word.has(letters[at]) }
            return switch what {
            case .start: place == 0
            case .end: place == letters.count
            case .edge: isWord(place - 1) != isWord(place)
            case .inside: isWord(place - 1) == isWord(place)
            }
        }

        /// For each place in the text whether it can be come to, if it begins anywhere.
        mutating func places(isFirstEnough: Bool = false) throws -> [Bool] {
            var found = Array(repeating: false, count: letters.count + 1), seen = Array(repeating: -1, count: steps.count), now: [Int] = [], open: [Int] = [], looked: [(Letters, to: Int)] = []
            for i in 0...letters.count {
                let place = isBack ? letters.count - i : i, letter = i < letters.count ? letters[isBack ? place - 1 : place] : nil
                open = now + [start]
                now.removeAll(keepingCapacity: true)
                looked.removeAll(keepingCapacity: true)
                while let at = open.popLast() {
                    guard seen[at] != i else { continue }
                    seen[at] = i
                    try take(1)
                    switch steps[at] {
                    case .done: found[place] = true
                    case .both(let one, let other):
                        open.append(one)
                        open.append(other)
                    case .place(let what, let to): if isAt(what, place) { open.append(to) }
                    case .found(let places, let to): if places[place] { open.append(to) }
                    case .letter(let letters, let to): looked.append((letters, to))
                    }
                }
                // All that is come to at a place counts first. Then this may be the last one, and no letter is looked at any more
                if isFirstEnough, found[place] { return found }
                guard let letter else { continue }
                for (letters, to) in looked {
                    try take(letters.parts)
                    if letters.has(letter) { now.append(to) }
                }
            }
            return found
        }
    }
}
