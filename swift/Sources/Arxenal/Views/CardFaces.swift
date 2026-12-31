import ArxenalMath
import SwiftUI

/// Where things lie on a card, in shares of its width and its height. Those of the lower half, and the lower corner, are turned around: a 6 and a 9 are told apart by that alone.
enum CardPlaces {
    /// The middles of the outermost signs.
    static let left = 0.34, right = 0.66, top = 0.17, low = 0.83
    /// The middle of the letter at its corner, and of the sign below. The same again at the other corner, upside down.
    static let indexX = 0.13, indexY = 0.12, indexSuit = 0.24

    /// One sign: its middle, how wide it is as a share of the width, and whether it stands on its head.
    struct Sign: Equatable {
        var x: Double, y: Double
        var size: Double
        var isTurned: Bool
    }
    /// The signs in the middle of a card from the ace to 10.
    static func signs(_ rank: Int) -> [Sign] {
        Decks.pips(rank).map { Sign(x: left + $0.x * (right - left), y: top + $0.y * (low - top), size: rank == 1 ? 0.42 : 0.185, isTurned: $0.isTurned) }
    }
}

extension CardSuit {
    /// Its shape around a middle, in a square with sides of 1. Each part by itself, as they lie over each other.
    var shapes: [Path] {
        func disc(_ x: Double, _ y: Double, _ r: Double) -> Path { Path(ellipseIn: CGRect(x: x - r, y: y - r, width: 2 * r, height: 2 * r)) }
        func triangle(_ x0: Double, _ y0: Double, _ x1: Double, _ y1: Double, _ x2: Double, _ y2: Double) -> Path {
            var path = Path()
            path.addLines([CGPoint(x: x0, y: y0), CGPoint(x: x1, y: y1), CGPoint(x: x2, y: y2)])
            path.closeSubpath()
            return path
        }
        func bar(_ left: Double, _ top: Double, _ right: Double, _ low: Double) -> Path { Path(CGRect(x: left, y: min(top, low), width: right - left, height: abs(low - top))) }
        /// `up`: -1 for a spade's, which stands on its head.
        func heart(_ up: Double, _ r: Double) -> [Path] {
            let far = (0.23 * 0.23 + 0.7 * 0.7).squareRoot(), angle = atan(0.23 / 0.7) + asin(r / far), side = (far * far - r * r).squareRoot() * sin(angle), level = 0.5 - (far * far - r * r).squareRoot() * cos(angle)
            return [disc(-0.23, up * -0.2, r), disc(0.23, up * -0.2, r), triangle(-side, up * level, side, up * level, 0, up * 0.5), triangle(-side, up * level, side, up * level, 0, up * (level - 0.3)),
                    bar(-0.23, up * -0.2, 0.23, up * level + 0.02 * up)]
        }
        return switch self {
        case .hearts: heart(1, 0.255)
        case .diamonds: [triangle(0, -0.52, 0.4, 0, -0.4, 0), triangle(0, 0.52, 0.4, 0, -0.4, 0), bar(-0.38, -0.03, 0.38, 0.03)]
        case .spades: heart(-1, 0.24) + [triangle(0, 0.05, 0.2, 0.5, -0.2, 0.5)]
        case .clubs: [disc(0, -0.26, 0.24), disc(-0.25, 0.1, 0.24), disc(0.25, 0.1, 0.24), bar(-0.12, -0.2, 0.12, 0.2), triangle(0, 0, 0.2, 0.5, -0.2, 0.5)]
        }
    }
}

/// What is seen of a card. One that lies face down says nothing to whoever draws it, so nothing of it can be read there.
enum SeenCard: Equatable {
    /// A place for one.
    case place
    case back
    case face(PlayingCard)

    /// One that lies face down has its back also without a code, as whoever passes it on takes that away.
    init(_ card: String, faceUp: Bool) { self = !CardWords.isCard(card, faceUp: faceUp) ? .place : PlayingCard(card).flatMap { faceUp ? .face($0) : nil } ?? .back }
}

/// One card, as wide as it is given and 7 to 5 high.
struct CardPicture: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let card: SeenCard
    let wide: Double
    /// Around it, if it has the dial or is picked.
    var edge: ArxRGB?
    var edgeWidth = 0.0

    nonisolated static func high(_ wide: Double) -> Double { wide * 7 / 5 }
    static func corner(_ wide: Double, _ theme: Theme) -> Double { theme.tiny ? 1 : max(2, wide * 0.075) }

    var body: some View {
        let around = edge == nil ? 0 : edgeWidth
        Canvas { [theme, behind, card, wide, edge] context, size in
            var context = context
            context.translateBy(x: size.width / 2, y: size.height / 2)
            Self.draw(context, card, wide, edge.map { ($0, around) }, theme, behind)
        }
        .frame(width: wide + 2 * around, height: Self.high(wide) + 2 * around)
        .frame(width: wide, height: Self.high(wide))        // What is around it takes no room
        .accessibilityHidden(true)
    }

    /// Around the middle of the context.
    static func draw(_ context: GraphicsContext, _ card: SeenCard, _ w: Double, _ edge: (color: ArxRGB, width: Double)?, _ theme: Theme, _ behind: Ground) {
        let look = behind.cards, h = high(w), radius = corner(w, theme), line = max(1, theme.px(2)), all = CGRect(x: -w / 2, y: -h / 2, width: w, height: h), inner = all.insetBy(dx: line, dy: line)
        if let edge {
            context.box(all.insetBy(dx: -edge.width, dy: -edge.width), radius + edge.width, edge.color)
            if theme.oneBit { context.box(all.insetBy(dx: 1 - edge.width, dy: 1 - edge.width), radius + edge.width - 1, 0) }        // Or white would run into white
        }
        guard card != .place else {
            context.box(all, radius, look.place)
            return context.box(inner, radius - line, behind.color)
        }
        context.box(all, radius, look.line)
        context.box(inner, max(0, radius - line), look.face)
        guard case .face(let card) = card else { return back(context, w, h, look, theme) }
        let ink = card.isRed ? look.red : look.black
        for flip in [1.0, -1] {             // The corners, each the right way up for who sits there
            var corner = context
            corner.scaleBy(x: flip, y: flip)
            let x = (CardPlaces.indexX - 0.5) * w, y = (CardPlaces.indexY - 0.5) * h
            guard case .of(let suit, let rank) = card else {
                star(corner, CGPoint(x: x, y: y), 0.1 * w, ink)
                continue
            }
            let letter = rank > 1 && rank < 11 ? String(rank) : ArxWords.words("rank_short_" + card.rankID)
            corner.draw(corner.resolve(Text(verbatim: letter).font(.system(size: w * (letter.count > 1 ? 0.155 : 0.19), weight: .bold)).foregroundStyle(ink.color)), at: CGPoint(x: x, y: y))
            sign(corner, suit, CGPoint(x: x, y: (CardPlaces.indexSuit - 0.5) * h), 0.145 * w, ink)
        }
        guard case .of(let suit, let rank) = card else { return cap(context, w, ink, theme.oneBit ? look.face : ink.toward(look.face, 0.45)) }
        if rank > 10 { return figure(context, suit, rank, w, h, line, ink, look) }
        for one in CardPlaces.signs(rank) { sign(context, suit, CGPoint(x: (one.x - 0.5) * w, y: (one.y - 0.5) * h), one.size * w, ink, isTurned: one.isTurned) }
    }

    private static func sign(_ context: GraphicsContext, _ suit: CardSuit, _ at: CGPoint, _ size: Double, _ ink: ArxRGB, isTurned: Bool = false) {
        var one = context
        one.translateBy(x: at.x, y: at.y)
        one.scaleBy(x: isTurned ? -size : size, y: isTurned ? -size : size)
        for path in suit.shapes { one.fill(path, with: .color(ink.color)) }
    }

    /// A field in the skin's colour with a lattice, the same whichever way it lies.
    private static func back(_ context: GraphicsContext, _ w: Double, _ h: Double, _ look: CardColors, _ theme: Theme) {
        let inset = theme.tiny ? 2 : 0.07 * w, wide = w - 2 * inset, high = h - 2 * inset, across = theme.tiny ? 2 : 4, down = theme.tiny ? 3 : 6
        context.box(CGRect(x: -wide / 2, y: -high / 2, width: wide, height: high), 0, look.back)
        for row in 0..<down {
            for column in 0..<across {
                let x = (Double(column) + 0.5) / Double(across) * wide - wide / 2, y = (Double(row) + 0.5) / Double(down) * high - high / 2, dx = theme.tiny ? 1 : wide / Double(across) * 0.34, dy = theme.tiny ? 1 : high / Double(down) * 0.34
                context.shape([CGPoint(x: x, y: y - dy), CGPoint(x: x + dx, y: y), CGPoint(x: x, y: y + dy), CGPoint(x: x - dx, y: y)], look.backMark)
            }
        }
    }

    /// Five points, for the corners of a joker.
    private static func star(_ context: GraphicsContext, _ at: CGPoint, _ r: Double, _ ink: ArxRGB) {
        context.shape((0..<10).map { point(on: at, $0 % 2 == 0 ? r : 0.42 * r, Double($0) * 36) }, ink)
    }
    /// A cap with three points and bells.
    private static func cap(_ context: GraphicsContext, _ w: Double, _ ink: ArxRGB, _ pale: ArxRGB) {
        let s = 0.62 * w
        func at(_ x: Double, _ y: Double) -> CGPoint { CGPoint(x: x * s, y: y * s) }
        for side in [-1.0, 1] {
            context.shape([at(side * 0.42, 0.18), at(0, 0.18), at(side * 0.52, -0.22)], ink)
            context.disc(at(side * 0.52, -0.24), 0.075 * s, ink)
        }
        context.shape([at(-0.24, 0.18), at(0.24, 0.18), at(0, -0.44)], pale)
        context.disc(at(0, -0.46), 0.075 * s, ink)
        context.box(CGRect(x: -0.42 * s, y: 0.18 * s, width: 0.84 * s, height: 0.14 * s), 0, ink)
    }

    /// A frame with a figure and its suit, and the same turned around.
    private static func figure(_ context: GraphicsContext, _ suit: CardSuit, _ rank: Int, _ w: Double, _ h: Double, _ line: Double, _ ink: ArxRGB, _ look: CardColors) {
        let left = (CardPlaces.left - 0.6) * w, top = (0.09 - 0.5) * h
        context.frame(CGRect(x: left, y: top, width: -2 * left, height: -2 * top), 0, line, ink)
        for flip in [1.0, -1] {
            var half = context
            half.scaleBy(x: flip, y: flip)
            sign(half, suit, CGPoint(x: left + 0.1 * w, y: top + 0.075 * h), 0.14 * w, ink)
            Self.half(half, rank, w, h, ink, look.face)
        }
        context.box(CGRect(x: left, y: -line / 2, width: -2 * left, height: line), 0, look.face)
    }
    /// From the middle of the card up: a head with what it wears.
    private static func half(_ context: GraphicsContext, _ rank: Int, _ w: Double, _ h: Double, _ ink: ArxRGB, _ pale: ArxRGB) {
        func at(_ x: Double, _ up: Double) -> CGPoint { CGPoint(x: x * w, y: -up * h) }
        func bar(_ left: Double, _ low: Double, _ right: Double, _ top: Double) { context.box(CGRect(x: left * w, y: -top * h, width: (right - left) * w, height: (top - low) * h), 0, ink) }
        context.shape([at(-0.21, 0), at(0.21, 0), at(0, 0.17)], ink)            // Shoulders
        bar(-0.21, 0, 0.21, 0.025)
        context.disc(at(0, 0.145), 0.09 * w, ink)                               // A face
        context.disc(at(0, 0.145), 0.068 * w, pale)
        switch rank {
        case 13:                    // Three points, and a beard
            bar(-0.115, 0.195, 0.115, 0.225)
            for x in [-0.08, 0, 0.08] { context.shape([at(x - 0.042, 0.222), at(x + 0.042, 0.222), at(x * 1.3, x == 0 ? 0.295 : 0.275)], ink) }
            context.shape([at(-0.06, 0.125), at(0.06, 0.125), at(0, 0.075)], ink)
        case 12:                    // A row of pearls, and hair at both sides
            bar(-0.1, 0.195, 0.1, 0.215)
            for x in [-0.09, -0.045, 0, 0.045, 0.09] { context.disc(at(x, 0.24 - abs(x) * 0.12), 0.024 * w, ink) }
            for x in [-0.1, 0.1] {
                context.disc(at(x, 0.12), 0.034 * w, ink)
                context.disc(at(x * 1.05, 0.085), 0.03 * w, ink)
            }
        default:                    // A flat cap with a feather
            bar(-0.115, 0.19, 0.115, 0.225)
            context.shape([at(0.03, 0.215), at(0.09, 0.215), at(0.17, 0.29)], ink)
            context.disc(at(-0.09, 0.207), 0.03 * w, ink)
        }
    }
}

extension Theme {
    /// How wide a card is.
    fileprivate func card(_ size: Int) -> Double { size > 0 ? Double(size) : self.size(Sizes.cardWidth) }
}

struct PlayingCardFace: View {
    @Environment(\.arxTheme) private var theme
    let model: PlayingCardModel

    var body: some View {
        let wide = theme.card(model.options.size), picture = CardPicture(card: SeenCard(model.card, faceUp: model.faceUp), wide: wide)
        if model.stops > 0 {
            PlainStop(model: model, stop: 0, label: model.reads, shape: SkinShape(corners: .fixed(CardPicture.corner(wide, theme)))) { _ in picture }
        } else {
            picture.accessibilityElement(children: .ignore).accessibilityLabel(Text(verbatim: model.reads))
        }
    }
}

// MARK: - A hand of them

struct CardHandFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var wide = 0.0
    let model: CardHandModel

    /// The middle of a card, and how far it is turned, in degrees clockwise.
    struct Lies: Equatable {
        var x: Double, y: Double, turned: Double
    }
    /// How the cards of a hand lie in a width. Those that are picked are half as far up as the one that the dial is on and that is picked, too.
    struct Spread {
        /// Degrees, of all of it at most, and from one card to the next.
        private static let fan = 44.0, each = 9.0
        /// From the middle of a card to the point around which they are turned, in heights of a card.
        private static let far = 2.1

        var isFan: Bool
        var count: Int
        /// How wide a card is, all of it, and how far one can be raised.
        var card: Double, wide: Double, room: Double
        var gap: Double

        func lies(_ index: Int, up: Double) -> Lies {
            let high = CardPicture.high(card), at = Double(index) - Double(count - 1) / 2, middle = room + high / 2
            guard isFan else {              // Beside each other, or over each other as far as that takes
                return Lies(x: wide / 2 + at * (count < 2 ? 0 : min(card + gap, (wide - card) / Double(count - 1))), y: middle - up, turned: 0)
            }
            let far = Self.far * high, most = 2 * asin(clamp(0, (wide - card * 1.25) / 2 / far, 1)) * 180 / .pi        // So that the outer ones are whole
            let turned = at * (count < 2 ? 0 : min(Self.each, min(Self.fan, most) / Double(count - 1))), angle = turned * .pi / 180
            return Lies(x: wide / 2 + sin(angle) * (far + up), y: middle + far - cos(angle) * (far + up), turned: turned)
        }
        /// The outer ones hang lower, and their corners lower still.
        var high: Double {
            let turned = isFan ? Self.fan / 2 * .pi / 180 : 0, high = CardPicture.high(card)
            return room + high + Self.far * high * (1 - cos(turned)) + card / 2 * sin(turned)
        }
        /// Whether a place is on a card that lies there.
        func isOn(_ at: CGPoint, _ one: Lies) -> Bool {
            let turned = one.turned * .pi / 180, dx = at.x - one.x, dy = at.y - one.y
            return abs(dx * cos(turned) + dy * sin(turned)) <= card / 2 && abs(dy * cos(turned) - dx * sin(turned)) <= CardPicture.high(card) / 2
        }
    }

    /// Where it takes a finger: everywhere, or only where its cards lie.
    private struct Taken: Shape {
        let all: [Lies]?
        let card: Double

        func path(in rect: CGRect) -> Path {
            guard let all else { return Path(rect) }
            var path = Path()
            let one = Path(CGRect(x: -card / 2, y: -CardPicture.high(card) / 2, width: card, height: CardPicture.high(card)))
            for lies in all { path.addPath(one, transform: CGAffineTransform(translationX: lies.x, y: lies.y).rotated(by: lies.turned * .pi / 180)) }
            return path
        }
    }

    private var spread: Spread { Spread(isFan: model.options.fan && !theme.tiny, count: max(1, model.cards.count), card: theme.card(model.options.size), wide: wide, room: theme.px(26, tiny: 6), gap: theme.px(8, tiny: 2)) }
    private func lies(_ index: Int, _ spread: Spread) -> Lies {
        let isPicked = model.cards.indices.contains(index) && model.picked.contains(model.cards[index].id)
        return spread.lies(index, up: (isPicked ? 0.5 * spread.room : 0) + (model.markedStop == index ? 0.5 * spread.room : 0))
    }

    var body: some View {
        let spread = spread, cards = model.cards
        VStack(spacing: 0) {
            if !model.label.isEmpty { TrackHead(label: model.label, value: model.aside, strong: false).frame(minHeight: theme.tiny ? nil : theme.size(Sizes.sliderHead)).allowsHitTesting(!model.options.letsThrough) }
            ZStack(alignment: .topLeading) {
                Color.clear
                if cards.isEmpty { CardPicture(card: .place, wide: spread.card).position(x: wide / 2, y: spread.room + CardPicture.high(spread.card) / 2) }
                if wide > 0 { ForEach(Array(cards.enumerated()), id: \.element.id) { index, one in card(one, index, lies(index, spread), spread) } }
            }
            .frame(height: spread.high + theme.px(6, tiny: 1))
            .onGeometryChange(for: Double.self) { $0.size.width } action: { wide = $0 }
            .contentShape(Taken(all: model.options.letsThrough ? cards.indices.map { lies($0, spread) } : nil, card: spread.card))
            .onTapGesture(coordinateSpace: .local) { at in
                // Each lies over the one before
                if let on = cards.indices.reversed().first(where: { spread.isOn(at, lies($0, spread)) }) { model.stage?.tap(model, stop: on) } else { model.stage?.tapBeside() }
            }
        }
        .leftToRight()
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label.isEmpty ? ArxWords.hand : model.label))
        .onChange(of: model.refused) { if let why = model.refused { AccessibilityNotification.Announcement(why.words).post() } }
    }

    private func card(_ one: HandCard, _ index: Int, _ at: Lies, _ spread: Spread) -> some View {
        let isHere = model.markedStop == index, isPicked = model.picked.contains(one.id)
        let edge: ArxRGB? = isHere ? (theme.oneBit ? 0xFFFFFF : behind.focus) : isPicked ? (theme.oneBit ? 0xFFFFFF : behind.mark(.primary)) : nil
        return CardPicture(card: SeenCard(one.card, faceUp: one.faceUp), wide: spread.card, edge: edge, edgeWidth: isHere ? theme.px(5, tiny: 2) : theme.px(4, tiny: 1))
            .stop(model, index, SkinShape(corners: .fixed(CardPicture.corner(spread.card, theme))), marked: false)          // It is raised, and has an edge of its own
            .rotationEffect(.degrees(at.turned))
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: CardWords.words(one.card, faceUp: one.faceUp)))
            .accessibilityAddTraits(isPicked ? [.isButton, .isSelected] : .isButton)
            .accessibilityAction { model.stage?.click(model, stop: index) }
            .position(x: at.x, y: at.y)
            .animation(theme.motion(.quick), value: at)
    }
}

// MARK: - A pile of them

struct CardPileFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: CardPileModel

    var body: some View {
        if model.stops > 0 { PlainStop(model: model, stop: 0, label: model.reads, shape: SkinShape(corners: .fixed(CardPicture.corner(theme.card(model.options.size), theme)))) { _ in pile } } else {
            pile.accessibilityElement(children: .ignore).accessibilityLabel(Text(verbatim: model.reads))
        }
    }

    private var words: String {
        let count = model.options.showsCount ? String(model.count) : ""
        return model.label.isEmpty || theme.tiny ? count.isEmpty ? model.label : count : count.isEmpty ? model.label : ArxWords.nameAndValue(name: model.label, value: count)
    }

    private var pile: some View {
        // More of them stand higher, up to a few edges. Those below look out at the top right
        let each = theme.px(3, tiny: 1), below = model.count > 20 ? 3 : model.count > 5 ? 2 : model.count > 1 ? 1 : 0, wide = theme.card(model.options.size), all = 3 * each
        // One that nobody named is a card all the same
        let top: SeenCard = model.count == 0 ? .place : PlayingCard(model.top) == nil || !model.faceUp ? .back : SeenCard(model.top, faceUp: true)
        return VStack(spacing: theme.px(8, tiny: 1)) {
            ZStack(alignment: .bottomLeading) {
                Color.clear
                ForEach(Array((0...below).reversed()), id: \.self) { index in CardPicture(card: index == 0 ? top : .back, wide: wide).offset(x: Double(index) * each, y: -Double(index) * each) }
            }
            .frame(width: wide + all, height: CardPicture.high(wide) + all)
            if !words.isEmpty { Line(words, .small, behind.muted).minimumScaleFactor(0.6) }
        }
    }
}
