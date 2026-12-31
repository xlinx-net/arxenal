// Playing cards without a screen: which there are, a shuffle that is the same each time for the same seed, and where the signs of each lie. cases/cards.json of the catalogue holds it.

/// The four suits.
public enum CardSuit: String, CaseIterable, Hashable, Sendable {
    case spades, hearts, diamonds, clubs

    /// Whether it is one of the red ones.
    public var isRed: Bool { self == .hearts || self == .diamonds }
    fileprivate var letter: String { self == .spades ? "S" : self == .hearts ? "H" : self == .diamonds ? "D" : "C" }
}

/// Which card it is.
public enum PlayingCard: Hashable, Sendable {
    /// One of a suit. Its rank is from 1, the ace, to 13, the king.
    case of(CardSuit, rank: Int)
    /// A joker, black or red.
    case joker(red: Bool)

    /// Whether it is red.
    public var isRed: Bool {
        switch self {
        case .of(let suit, _): suit.isRed
        case .joker(let red): red
        }
    }

    private static let letters = [1: "A", 11: "J", 12: "Q", 13: "K"]
    /// "QH", "10S", "JOKER" or "JOKER-RED": short, and the same in every language.
    public var code: String {
        switch self {
        case .of(let suit, let rank): (Self.letters[rank] ?? String(rank)) + suit.letter
        case .joker(let red): red ? "JOKER-RED" : "JOKER"
        }
    }

    private static let all = Dictionary(uniqueKeysWithValues: (Decks.deck() + [.joker(red: false), .joker(red: true)]).map { ($0.code, $0) })
    /// Reads such a code, also in small letters. Nothing for anything else.
    public init?(_ code: String) {
        guard let one = Self.all[code.uppercased()] else { return nil }
        self = one
    }

    /// The id of its rank: "ace", "2" to "10", "jack", "queen", "king", or "joker".
    public var rankID: String {
        switch self {
        case .joker: "joker"
        case .of(_, let rank): [1: "ace", 11: "jack", 12: "queen", 13: "king"][rank] ?? String(rank)
        }
    }
}

/// Decks, and how they are shuffled.
public enum Decks {
    /// Spades, hearts, diamonds and clubs, each from the ace to the king, and then the jokers, black and red by turns. `copies` of all of it, one after the other.
    public static func deck(jokers: Int = 0, copies: Int = 1) -> [PlayingCard] {
        let one = CardSuit.allCases.flatMap { suit in (1...13).map { PlayingCard.of(suit, rank: $0) } } + (0..<min(max(0, jokers), 100)).map { .joker(red: $0 % 2 == 1) }
        return (0..<min(max(1, copies), 100)).flatMap { _ in one }
    }

    /// Which place each comes from: Fisher and Yates' way, from the last on. Whoever calls hands in the seed, and no clock does.
    public static func shuffled(_ count: Int, seed: UInt32) -> [Int] {
        var all = Array(0..<max(0, count)), dice = SeededDice(seed: seed)
        for index in all.indices.dropFirst().reversed() { all.swapAt(index, dice.below(index + 1)) }
        return all
    }
    /// The same cards in the order of this seed.
    public static func shuffle(_ cards: [PlayingCard], seed: UInt32) -> [PlayingCard] { shuffled(cards.count, seed: seed).map { cards[$0] } }

    /// A sign on a card, in shares of the part that has them: to the right and down.
    public struct Pip: Hashable, Sendable {
        /// To the right.
        public var x: Double
        /// Down.
        public var y: Double
        /// Upside down: those of the lower half.
        public var isTurned: Bool { y > 0.5 + 1e-3 }
    }

    /// Where the signs of a rank from 1 to 10 lie, as on every deck of the English pattern: from the top, and from the left. None for others.
    public static func pips(_ rank: Int) -> [Pip] {
        func both(_ rows: [Double]) -> [Pip] { rows.flatMap { [Pip(x: 0, y: $0), Pip(x: 1, y: $0)] } }
        func middle(_ rows: [Double]) -> [Pip] { rows.map { Pip(x: 0.5, y: $0) } }
        let four = [0, 1.0 / 3, 2.0 / 3, 1]
        let all: [Pip] = switch rank {
        case 1: middle([0.5])
        case 2: middle([0, 1])
        case 3: middle([0, 0.5, 1])
        case 4: both([0, 1])
        case 5: both([0, 1]) + middle([0.5])
        case 6: both([0, 0.5, 1])
        case 7: both([0, 0.5, 1]) + middle([0.25])
        case 8: both([0, 0.5, 1]) + middle([0.25, 0.75])
        case 9: both(four) + middle([0.5])
        case 10: both(four) + middle([1.0 / 6, 5.0 / 6])
        default: []
        }
        return all.sorted { ($0.y, $0.x) < ($1.y, $1.x) }
    }
}

/// Numbers from a seed: xorshift with 32 bits, by G. Marsaglia, 2003. The same on every platform. They are for a game among friends, and not for money: 32 bits give 4294967296 orders, and a
/// deck has far more.
public struct SeededDice: Hashable, Sendable {
    /// What a seed of 0 stands for, as that would never change.
    public static let inPlaceOfZero: UInt32 = 2_463_534_242
    private var now: UInt32

    /// Makes them.
    public init(seed: UInt32) { now = seed == 0 ? Self.inPlaceOfZero : seed }

    /// From 1 on, with all 32 bits.
    public mutating func next() -> UInt32 {
        now ^= now << 13
        now ^= now >> 17
        now ^= now << 5
        return now
    }

    /// From 0 to one less than this, each as likely. What is beyond the last whole number of times is thrown again, or the first few would be likelier.
    public mutating func below(_ count: Int) -> Int {
        guard count > 1 else { return 0 }
        let many = UInt32(clamping: count), end = UInt32.max - UInt32.max % many
        var one = next() - 1
        while one >= end { one = next() - 1 }
        return Int(one % many)
    }
}
