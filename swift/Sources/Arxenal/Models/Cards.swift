import ArxenalMath
import SwiftUI

// Playing cards. None of them moves a card: a press asks, and what lies where is what the app says next. What lies face down is never told, not to others and not in words

enum CardWords {
    /// "Queen of hearts".
    static func name(_ card: String) -> String {
        guard let card = PlayingCard(card) else { return ArxWords.cardNone }
        return switch card {
        case .joker(let red): red ? ArxWords.cardJokerRed : ArxWords.cardJoker
        case .of(let suit, _): ArxWords.cardName(rank: ArxWords.words("rank_" + card.rankID), suit: ArxWords.words("suit_" + suit.rawValue))
        }
    }
    /// Whoever passes on a card that lies face down takes its code away, so without one it is a card all the same. A code that nothing has is a place for one, and so is none on what lies face up.
    static func isCard(_ card: String, faceUp: Bool) -> Bool { PlayingCard(card) != nil || card.isEmpty && !faceUp }
    /// What others hear of one: not which it is, if it can't be seen.
    static func words(_ card: String, faceUp: Bool) -> String { !isCard(card, faceUp: faceUp) ? ArxWords.cardNone : faceUp ? ArxWords.cardUp(card: name(card)) : ArxWords.cardDown }
}

/// The model of one playing card, drawn from shapes. A suit is told by its shape, and never by a colour alone.
@MainActor @Observable public final class PlayingCardModel: OptionsComponent<PlayingCardOptions> {
    /// Which one it is: "QH", "10S", "JOKER" or "JOKER-RED". Whoever asks this is the app, which knows it.
    public private(set) var card: String
    /// Whether it can be seen.
    public private(set) var faceUp: Bool

    /// Makes one.
    public init(_ options: PlayingCardOptions = PlayingCardOptions()) {
        (card, faceUp) = (options.card, options.faceUp)
        super.init(options, id: options.id, label: options.label)
    }
    override var unnamed: String { "card" }

    override func given(_ new: PlayingCardOptions, before old: PlayingCardOptions) {
        relabel(new.label, before: old.label)
        setCard(new.card != old.card ? new.card : card, faceUp: new.faceUp != old.faceUp ? new.faceUp : faceUp)
    }

    /// Another one, or turned over.
    public func setCard(_ card: String, faceUp: Bool) {
        guard (card, faceUp) != (self.card, self.faceUp) else { return }
        (self.card, self.faceUp) = (card, faceUp)
        changed()
    }

    override var stops: Int { options.onPress == nil ? 0 : 1 }
    override func activate(_ stop: Int) { calls.onPress?() }
    /// Only if it can be pressed, by what it says.
    override public var affordances: [Affordance] {
        guard options.onPress != nil else { return [] }
        var one = about(.action)
        one.label = reads
        return [one]
    }
    /// Presses it.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome { pressed(operation) }

    /// Which one it is, if it can be seen.
    override public var reads: String {
        let says = CardWords.words(card, faceUp: faceUp)
        return label.isEmpty ? says : ArxWords.labelAndValue(label: label, value: says)
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(PlayingCardFace(model: self)) }
}

/// The model of the cards that somebody holds, as a fan or in a row. The dial goes from one to the next, which is raised, and a press plays it or picks it. A card is known by its id and never by
/// its place, so the dial stays on it when others come or go.
@MainActor @Observable public final class CardHandModel: OptionsComponent<CardHandOptions>, Refusing {
    /// What it has, from left to right, each with its id.
    public private(set) var cards: [HandCard] = []
    /// The ids of those that are picked, from left to right.
    public private(set) var picked: [String] = []
    /// Why what a person just did came to nothing: no more can be picked.
    public private(set) var refused: Reason?
    /// Ids that the kit gave.
    @ObservationIgnored private var ours: Set<String> = []
    @ObservationIgnored private var count = 0

    /// Makes one.
    public init(_ options: CardHandOptions = CardHandOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
        cards = named(options.cards)
        picked = there(options.picked)
    }
    override var unnamed: String { "hand" }
    override var letsFingersThrough: Bool { options.letsThrough }
    override func isDrawn(at place: CGPoint) -> Bool { stopFrames.contains { $0.key < stops && $0.value.contains(place) } }

    /// One without an id is the same as before if that card was there without one, so that the others keep theirs when it is played. It never goes by its place, and its id doesn't say which
    /// card it is. Those that lie face down, or did, keep theirs only as long as they lie in their order: after a shuffle an id that went along would say where each of them is.
    private func named(_ given: [HandCard]) -> [HandCard] {
        var taken = Set(given.map(\.id)), now: Set<String> = []
        let was = given.map { one -> Int? in
            guard one.id.isEmpty, let at = cards.firstIndex(where: { $0.card == one.card && ours.contains($0.id) && !taken.contains($0.id) }) else { return nil }
            taken.insert(cards[at].id)
            return at
        }
        func isHidden(_ at: Int) -> Bool { was[at].map { !given[at].faceUp || !cards[$0].faceUp } ?? false }
        let hidden = given.indices.filter(isHidden).compactMap { was[$0] }, isShuffled = zip(hidden, hidden.dropFirst()).contains { $0 > $1 }
        let all = given.enumerated().map { at, one in
            guard one.id.isEmpty else { return one }
            var one = one
            if let before = was[at], !(isShuffled && isHidden(at)) { one.id = cards[before].id } else {
                repeat {
                    count += 1
                    one.id = "card-\(count)"
                } while taken.contains(one.id)
            }
            taken.insert(one.id)
            now.insert(one.id)
            return one
        }
        ours = now
        return zip(all, Words.unique(all.map(\.id))).map { one, id in       // Two that the app called the same are two
            var one = one
            one.id = id
            return one
        }
    }
    /// Of these those that there are, as many as can be.
    private func there(_ ids: [String], most: Int? = nil) -> [String] {
        let all = cards.map(\.id).filter(ids.contains), most = most ?? options.most
        return most > 0 ? Array(all.prefix(most)) : all
    }

    override func given(_ new: CardHandOptions, before old: CardHandOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        let isSaid = picked == there(old.picked, most: old.most)
        if new.cards != old.cards { setCards(new.cards) }
        if new.picked != old.picked || isSaid { pick(new.picked) } else if new.most != old.most { pick(picked) }
    }
    override var standing: [Double] { cards.map { picked.contains($0.id) ? 1 : 0 } }
    override func agree(with options: CardHandOptions, on names: Set<String>) {
        if names.contains("cards") { setCards(options.cards) }
        if names.contains("picked") { pick(options.picked) }
    }

    /// Others. The dial stays on its card, by the id, and those that are gone aren't picked any more.
    public func setCards(_ cards: [HandCard]) {
        let before = self.cards, next = named(cards)
        guard next != before else { return }
        self.cards = next
        picked = there(picked)
        stage?.stops(of: self) { at in before.indices.contains(at) ? next.firstIndex { $0.id == before[at].id } : nil }
        changed()
    }
    /// Those with these ids are picked. Doesn't call `onPick`.
    public func pick(_ ids: [String]) {
        let next = there(ids)
        guard next != picked else { return }
        picked = next
        changed()
    }

    /// By a person or another program. False if it is so already, or no more can be.
    private func set(_ id: String, picked wanted: Bool) -> Bool {
        guard picked.contains(id) != wanted else { return false }
        var ids = picked
        if wanted, options.most == 1 { ids = [] }           // One goes for the other
        if wanted, options.most > 0, ids.count >= options.most {
            refused = Reason("too_many")
            return false
        }
        if wanted { ids.append(id) } else { ids.removeAll { $0 == id } }
        refused = nil
        pick(ids)
        if !isGone { calls.onPick?(picked) }
        return true
    }

    /// One for each card.
    override var stops: Int { cards.count }
    override func left() { refused = nil }
    override func stopReached(_ stop: Int) { refused = nil }
    override func activate(_ stop: Int) {
        guard cards.indices.contains(stop) else { return }
        let id = cards[stop].id
        if options.picks { _ = set(id, picked: !picked.contains(id)) } else { calls.onPlay?(id) }
    }

    private var called: String { label.isEmpty ? ArxWords.hand : label }
    override var isTogether: Bool { options.picks }
    override var endings: [String] { options.picks ? ["", "-put-back"] : [""] }

    /// The list of its cards, and with `picks` what puts one back. One that lies face down is called that, and nothing more.
    override public var affordances: [Affordance] {
        var one = about(.list)
        one.label = called
        one.items = cards.map { AffordanceItem(id: $0.id, label: CardWords.words($0.card, faceUp: $0.faceUp), chosen: picked.contains($0.id)) }
        (one.total, one.focused) = (cards.count, focusedStop)
        guard options.picks else { return [one] }
        var back = about(.action)
        back.id += "-put-back"
        back.label = ArxWords.labelAndPart(label: called, part: ArxWords.partPutBack)
        back.enabled = back.enabled && !picked.isEmpty
        return [one, back]
    }

    /// Goes to a card, plays or picks one, or puts it back.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard id == self.id else {
            guard case .invoke(let option) = operation else { return .unsupported }
            guard let option, !option.isEmpty else { return .badArguments }
            return !cards.contains { $0.id == option } ? .unknownOption : set(option, picked: false) ? .done : .noEffect
        }
        let now = focusedStop
        guard case .select(let option) = operation else {
            if case .move(let delta) = operation, let now, clamp(0, now + clamp(-stops, delta, stops), stops - 1) == now { return .noEffect }
            return operateStops(operation, focused: now) { self.cards[$0].id }
        }
        guard !cards.isEmpty else { return .noEffect }
        guard let at = (option ?? "").isEmpty ? now : cards.firstIndex(where: { $0.id == option }) else { return .unknownOption }
        guard options.picks else {
            activate(at)
            return .done
        }
        return picked.contains(cards[at].id) || set(cards[at].id, picked: true) ? .done : .noEffect        // Picking it twice is picking it
    }

    /// Those that can be seen, which of them are picked, and how many lie face down.
    override public var reads: String {
        let up = cards.filter(\.faceUp).map { ArxWords.joined([CardWords.name($0.card), picked.contains($0.id) ? ArxWords.cardPicked : ""]) }, down = cards.count - up.count
        let all = up + (down > 0 ? [ArxWords.cardsDown(n: String(down))] : [])
        return ArxWords.labelAndValue(label: called, value: all.isEmpty ? ArxWords.cards(n: "0") : ArxWords.sentences(all))
    }
    /// Across from its label.
    var aside: String {
        if let refused { return refused.words }
        guard let at = markedStop, cards.indices.contains(at) else { return ArxWords.cards(n: String(cards.count)) }
        return cards[at].faceUp ? CardWords.name(cards[at].card) : CardWords.words(cards[at].card, faceUp: false)
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(CardHandFace(model: self)) }
}

/// The model of cards on top of each other: the one on top, and how many there are. An empty one is a place for some, and can be pressed, too.
@MainActor @Observable public final class CardPileModel: OptionsComponent<CardPileOptions> {
    /// How many there are.
    public private(set) var count: Int
    private(set) var top: String
    private(set) var faceUp: Bool

    /// Makes one.
    public init(_ options: CardPileOptions = CardPileOptions()) {
        (count, top, faceUp) = (max(0, options.count), options.top, options.faceUp)
        super.init(options, id: options.id, label: options.label)
    }
    override var unnamed: String { "pile" }

    override func given(_ new: CardPileOptions, before old: CardPileOptions) {
        relabel(new.label, before: old.label)
        set(new.count != old.count ? new.count : count, top: new.top != old.top ? new.top : top, faceUp: new.faceUp != old.faceUp ? new.faceUp : faceUp)
    }

    /// All of it.
    public func set(_ count: Int, top: String, faceUp: Bool) {
        let count = max(0, count)
        guard (count, top, faceUp) != (self.count, self.top, self.faceUp) else { return }
        (self.count, self.top, self.faceUp) = (count, top, faceUp)
        changed()
    }

    override var stops: Int { options.onPress == nil ? 0 : 1 }
    override func activate(_ stop: Int) { calls.onPress?() }
    /// Only if it can be pressed, by what it says.
    override public var affordances: [Affordance] {
        guard options.onPress != nil else { return [] }
        var one = about(.action)
        one.label = reads
        return [one]
    }
    /// Presses it.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome { pressed(operation) }

    /// How many there are, and the one on top if that can be seen.
    override public var reads: String {
        let says = count == 0 ? ArxWords.pileEmpty : ArxWords.joined([ArxWords.cards(n: String(count)), faceUp && PlayingCard(top) != nil ? ArxWords.cardOnTop(card: CardWords.name(top)) : ArxWords.pileDown])
        return ArxWords.labelAndValue(label: label.isEmpty ? ArxWords.pile : label, value: says)
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(CardPileFace(model: self)) }
}
