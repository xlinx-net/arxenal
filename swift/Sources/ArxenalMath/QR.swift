// QR codes, as ISO/IEC 18004 describes them.

/// How much of a QR code may be unreadable.
public enum QRLevel: String, CaseIterable, Hashable, Sendable {
    /// About 7 percent.
    case low
    /// About 15 percent.
    case medium
    /// About 25 percent.
    case quartile
    /// About 30 percent.
    case high

    /// Its number in the standard.
    fileprivate var bits: Int { self == .low ? 1 : self == .medium ? 0 : self == .quartile ? 3 : 2 }
    /// Codewords of correction in each block and how many blocks there are, by version: table 9 of the standard.
    fileprivate var blocks: [(correction: Int, count: Int)] {
        switch self {
        case .low: [(7, 1), (10, 1), (15, 1), (20, 1), (26, 1), (18, 2), (20, 2), (24, 2), (30, 2), (18, 4)]
        case .medium: [(10, 1), (16, 1), (26, 1), (18, 2), (24, 2), (16, 4), (18, 4), (22, 4), (22, 5), (26, 5)]
        case .quartile: [(13, 1), (22, 1), (18, 2), (26, 2), (18, 4), (24, 4), (18, 6), (22, 6), (20, 8), (24, 8)]
        case .high: [(17, 1), (28, 1), (22, 2), (16, 4), (22, 4), (28, 4), (26, 5), (26, 6), (24, 8), (28, 8)]
        }
    }
}

/// A QR code. A text goes in as its bytes, whatever they are, into one of the ten smallest sizes. Left out are the larger ones, and the modes that pack
/// digits, capitals and Kanji closer.
public struct QRCode: Hashable, Sendable {
    /// From 1 to 10.
    public let version: Int
    /// How many dots at a side, without the four around it that have to stay empty.
    public let size: Int
    /// Which of the eight patterns lies over it.
    public let mask: Int
    private let dark: [Bool]

    /// Whether a dot is dark. Outside all are light.
    public subscript(x: Int, y: Int) -> Bool { x >= 0 && y >= 0 && x < size && y < size && dark[y * size + x] }
    /// Row by row, true for a dark one.
    public var dots: [Bool] { dark }

    /// The largest version that there is here: 57 dots at a side.
    public static let largest = 10
    private static let codewords = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346]

    private static func dataCodewords(_ version: Int, _ level: QRLevel) -> Int {
        let blocks = level.blocks[version - 1]
        return codewords[version - 1] - blocks.correction * blocks.count
    }

    /// How many bytes fit into a version.
    public static func mostBytes(_ version: Int, _ level: QRLevel) -> Int {
        (1...largest).contains(version) ? (dataCodewords(version, level) * 8 - 4 - lengthBits(version)) / 8 : 0
    }

    /// Bits for how long it is, after the four that say that these are bytes.
    private static func lengthBits(_ version: Int) -> Int { version < 10 ? 8 : 16 }

    /// Makes one. Nothing if the text is too long for the largest.
    ///
    /// - Parameters:
    ///   - text: What is in it.
    ///   - level: How much of it may be unreadable.
    ///   - version: How large it is. Left out, it is the smallest that it fits into.
    ///   - mask: Which pattern lies over it. Left out, it is the one that the rules of the standard find best, the first of equal ones.
    public init?(_ text: String, level: QRLevel = .medium, version: Int? = nil, mask: Int? = nil) {
        let bytes = Array(text.utf8), versions = version.map { $0...$0 } ?? 1...Self.largest
        guard let version = versions.first(where: { (1...Self.largest).contains($0) && bytes.count <= Self.mostBytes($0, level) }),
              mask.map({ (0...7).contains($0) }) ?? true else { return nil }
        var drawing = Drawing(version, level)
        drawing.fill(Self.woven(Self.data(bytes, version, level), version, level))
        let best = mask ?? (0...7).map { one in
            var tried = drawing
            tried.format(one)
            tried.mask(one)
            return (mask: one, hardness: tried.hardness)
        }.min { $0.hardness < $1.hardness }?.mask ?? 0
        drawing.format(best)
        drawing.mask(best)
        (self.version, size, self.mask, dark) = (version, drawing.size, best, drawing.dark)
    }

    // MARK: The parts that the standard has examples of

    private static func times(_ a: Int, _ b: Int) -> Int {
        var a = a, b = b, all = 0
        while b > 0 {
            if b & 1 == 1 { all ^= a }
            a = a << 1 ^ (a & 0x80 == 0 ? 0 : 0x11D)
            b >>= 1
        }
        return all
    }

    /// So many codewords of Reed-Solomon correction, over the field of 0x11D.
    public static func correction(_ data: [UInt8], count: Int) -> [UInt8] {
        guard count > 0 else { return [] }
        var generator = Array(repeating: 0, count: count), root = 1       // The factor before the highest power is 1, and left out
        generator[count - 1] = 1
        for _ in 0..<count {
            for index in generator.indices { generator[index] = times(generator[index], root) ^ (index + 1 < count ? generator[index + 1] : 0) }
            root = times(root, 2)
        }
        var rest = Array(repeating: 0, count: count)
        for one in data {
            let by = Int(one) ^ rest[0]
            rest = zip(rest.dropFirst() + [0], generator).map { $0 ^ times($1, by) }
        }
        return rest.map { UInt8($0 & 0xFF) }
    }

    /// What is left after dividing by a polynomial, behind the value itself.
    private static func withRest(_ value: Int, bits: Int, by: Int) -> Int {
        let rest = (0..<bits).reduce(value) { rest, _ in rest << 1 ^ (rest >> (bits - 1) & 1 == 1 ? by : 0) }
        return value << bits | (rest & ((1 << bits) - 1))
    }

    /// The 15 bits that say the level and the mask.
    public static func formatBits(_ level: QRLevel, mask: Int) -> Int { withRest(level.bits << 3 | mask, bits: 10, by: 0x537) ^ 0x5412 }
    /// The 18 bits that say the version, from 7 on.
    public static func versionBits(_ version: Int) -> Int { withRest(version, bits: 12, by: 0x1F25) }

    // MARK: What is in it

    /// Four bits that say that these are bytes, how many, the bytes, and what fills it up.
    private static func data(_ bytes: [UInt8], _ version: Int, _ level: QRLevel) -> [UInt8] {
        var all = Array(repeating: UInt8(0), count: dataCodewords(version, level)), at = 0
        func put(_ value: Int, _ bits: Int) {
            for bit in (0..<bits).reversed() {
                if value >> bit & 1 == 1 { all[at / 8] |= 0x80 >> UInt8(at % 8) }
                at += 1
            }
        }
        put(4, 4)
        put(bytes.count, lengthBits(version))
        for byte in bytes { put(Int(byte), 8) }
        at = min(at + 4, all.count * 8)
        for (index, place) in ((at + 7) / 8..<all.count).enumerated() { all[place] = index % 2 == 0 ? 0xEC : 0x11 }
        return all
    }

    /// In blocks, each with its correction, and then the first of each, the second of each, and so on.
    private static func woven(_ data: [UInt8], _ version: Int, _ level: QRLevel) -> [UInt8] {
        let blocks = level.blocks[version - 1], shorter = data.count / blocks.count, longer = data.count % blocks.count
        var parts: [[UInt8]] = [], from = 0
        for index in 0..<blocks.count {         // The longer ones come last
            let length = shorter + (index >= blocks.count - longer ? 1 : 0)
            parts.append(Array(data[from..<from + length]))
            from += length
        }
        return [parts, parts.map { correction($0, count: blocks.correction) }].flatMap { all in
            (0..<(all.map(\.count).max() ?? 0)).flatMap { index in all.compactMap { $0.indices.contains(index) ? $0[index] : nil } }
        }
    }
}

/// The dots while they are being set.
private struct Drawing {
    let level: QRLevel
    let size: Int
    var dark: [Bool]
    private var fixed: [Bool]

    /// With all that every code of this version has.
    init(_ version: Int, _ level: QRLevel) {
        self.level = level
        size = 17 + 4 * version
        dark = Array(repeating: false, count: size * size)
        fixed = dark
        for index in 0..<size {                 // The two lines that count the dots
            fix(6, index, index % 2 == 0)
            fix(index, 6, index % 2 == 0)
        }
        for (x, y) in [(3, 3), (size - 4, 3), (3, size - 4)] {
            for dy in -4...4 {
                for dx in -4...4 {
                    let away = max(abs(dx), abs(dy))
                    fix(x + dx, y + dy, away != 2 && away != 4)
                }
            }
        }
        // Where the middle of the small squares is
        let squares = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]][version - 1], last = size - 7
        for x in squares {
            for y in squares where !(x == 6 && y == 6 || x == 6 && y == last || x == last && y == 6) {
                for dy in -2...2 {
                    for dx in -2...2 { fix(x + dx, y + dy, max(abs(dx), abs(dy)) != 1) }
                }
            }
        }
        format(0)                               // Its place, for now
        guard version >= 7 else { return }
        for index in 0..<18 {
            let isDark = QRCode.versionBits(version) >> index & 1 == 1
            fix(size - 11 + index % 3, index / 3, isDark)
            fix(index / 3, size - 11 + index % 3, isDark)
        }
    }

    private mutating func fix(_ x: Int, _ y: Int, _ isDark: Bool) {
        guard x >= 0, y >= 0, x < size, y < size else { return }
        dark[y * size + x] = isDark
        fixed[y * size + x] = true
    }

    mutating func format(_ mask: Int) {
        let bits = QRCode.formatBits(level, mask: mask)
        for index in 0..<15 {
            let isDark = bits >> index & 1 == 1
            fix(8, index < 6 ? index : index < 8 ? index + 1 : size - 15 + index, isDark)
            fix(index < 8 ? size - 1 - index : index < 9 ? 7 : 14 - index, 8, isDark)
        }
        fix(8, size - 8, true)
    }

    /// In columns of two from the right, up and down, around all that is fixed.
    mutating func fill(_ codewords: [UInt8]) {
        var at = 0, right = size - 1
        while right >= 1 {
            if right == 6 { right -= 1 }
            for step in 0..<size {
                let y = (right + 1) & 2 == 0 ? size - 1 - step : step
                for x in [right, right - 1] where !fixed[y * size + x] {
                    dark[y * size + x] = at < codewords.count * 8 && codewords[at / 8] >> UInt8(7 - at % 8) & 1 == 1
                    at += 1
                }
            }
            right -= 2
        }
    }

    mutating func mask(_ which: Int) {
        for y in 0..<size {
            for x in 0..<size where !fixed[y * size + x] {
                let isTurned = switch which {
                case 0: (x + y) % 2 == 0
                case 1: y % 2 == 0
                case 2: x % 3 == 0
                case 3: (x + y) % 3 == 0
                case 4: (x / 3 + y / 2) % 2 == 0
                case 5: x * y % 2 + x * y % 3 == 0
                case 6: (x * y % 2 + x * y % 3) % 2 == 0
                default: ((x + y) % 2 + x * y % 3) % 2 == 0
                }
                if isTurned { dark[y * size + x].toggle() }
            }
        }
    }

    /// The standard's four rules for what is hard to read.
    var hardness: Int {
        let square = [true, false, true, true, true, false, true]
        var all = 0
        for isAcross in [true, false] {
            for line in 0..<size {
                let row = (0..<size).map { isAcross ? dark[line * size + $0] : dark[$0 * size + line] }
                var run = 0
                for index in row.indices {      // Five or more alike
                    run = index > 0 && row[index] == row[index - 1] ? run + 1 : 1
                    all += run == 5 ? 3 : run > 5 ? 1 : 0
                }
                // What looks like one of the large squares, with four light ones beside it. Outside all is light
                for index in 0...(size - 7) where row[index..<index + 7].elementsEqual(square) {
                    for beside in [index - 4..<index, index + 7..<index + 11] where beside.allSatisfy({ !row.indices.contains($0) || !row[$0] }) { all += 40 }
                }
            }
        }
        for y in 0..<size - 1 {
            for x in 0..<size - 1 {
                let here = dark[y * size + x]
                if here == dark[y * size + x + 1], here == dark[(y + 1) * size + x], here == dark[(y + 1) * size + x + 1] { all += 3 }
            }
        }
        let count = size * size, isDark = dark.lazy.filter { $0 }.count
        return all + 10 * (abs(isDark * 20 - count * 10) / count)       // Each five percent away from half
    }
}
