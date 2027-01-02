import ArxenalMath
import SwiftUI

/// A colour, and what is written on it.
public struct Role: Hashable, Sendable {
    /// The colour itself.
    public var color: ArxRGB
    /// Text and icons on it.
    public var on: ArxRGB

    /// Makes a pair.
    public init(color: ArxRGB, on: ArxRGB) {
        self.color = color
        self.on = on
    }
}

/// The colours of a skin, by what they are for.
public struct Colors: Hashable, Sendable {
    /// Behind everything.
    public var background: Role
    /// Cards and sheets.
    public var surface: Role
    /// Controls, and what lies on a surface.
    public var raised: Role
    /// What matters most.
    public var primary: Role
    /// What went well.
    public var success: Role
    /// What needs care.
    public var warning: Role
    /// What can't be undone.
    public var danger: Role
    /// Text of less importance.
    public var muted: ArxRGB
    /// Borders and dividers.
    public var outline: ArxRGB
    /// What the dial is on.
    public var focus: ArxRGB
    /// The part of a track that nothing is on.
    public var trackEmpty: ArxRGB
}

/// What a skin looks like: the same values on every platform.
///
/// To write your own, copy one and change its shapes, or read one with ``init(from:)`` that the catalogue's exporter wrote. That works
/// out all colours that a control can have on each ground, so changing ``colors`` alone isn't enough.
public struct Skin: Hashable, Sendable, Identifiable {
    /// How boxes are drawn.
    public enum Surface: String, Sendable { case flat, hairline, paper, chunky, glow, ink }
    /// How the way of a slider is drawn.
    public enum Track: String, Sendable { case solid, thin, segments, hatched }
    /// How the handle of a slider is drawn.
    public enum Thumb: String, Sendable { case round, ring, bar, square }
    /// How the focus of the dial is marked.
    public enum FocusMark: String, Sendable { case ring, corners, glow }

    /// How the states of any control show.
    public struct States: Hashable, Sendable {
        /// How the focus is marked.
        public var focus: FocusMark
        /// Whether what the dial holds is also filled softly.
        public var heldFills: Bool
        /// Percent toward the text's colour under a finger.
        public var pressedMix: Int
        /// Percent. 0 draws a pattern over what is disabled instead.
        public var disabledOpa: Int
    }

    /// How long things take, in milliseconds.
    public struct Motion: Hashable, Sendable {
        /// Presses and switches.
        public var quick: Int
        /// Values and the focus.
        public var normal: Int
        /// What comes and goes over the screen.
        public var slow: Int
        /// Whether things go a little too far and come back.
        public var springy: Bool
    }

    /// Its id in the catalogue.
    public var id: String
    /// Its name for people.
    public var name: String
    /// Its colours.
    public var colors: Colors
    /// All colours on the background, on a surface and on what is raised.
    public var grounds: [Ground]
    /// Those that are the same on everything.
    public var anywhere: Anywhere
    /// How boxes are drawn.
    public var surface: Surface
    /// How tracks are drawn.
    public var track: Track
    /// How handles are drawn.
    public var thumb: Thumb
    /// How states show.
    public var states: States
    /// Corners of controls: percent of a full pill.
    public var controlRound: Int
    /// Corners of cards, on a screen of 466 pixels.
    public var cardRadius: Int
    /// Borders and icons, on a screen of 466 pixels.
    public var stroke: Int
    /// How thick tracks are, on a screen of 466 pixels.
    public var trackWidth: Int
    /// Percent. Below 100 is tighter.
    public var density: Int
    /// Small labels in capitals.
    public var capitals: Bool
    /// How long things take.
    public var motion: Motion

    /// Only black and white, without motion.
    public var oneBit: Bool { surface == .ink }
    /// Whether its page is dark: white reads better on it than black.
    public var isDark: Bool { colors.background.color.contrast(with: 0xFFFFFF) >= colors.background.color.contrast(with: 0) }

    /// The colours on this ground, or on the background if it isn't one of its grounds.
    func ground(_ color: ArxRGB) -> Ground { grounds.first { $0.color == color } ?? grounds.first ?? Ground() }

    /// The first pair of its colours that is hard to read, or nothing. For the tests of your own skins.
    public var hardToRead: String? {
        let c = colors
        let pairs: [(String, ArxRGB, ArxRGB, Double)] = [
            ("background", c.background.on, c.background.color, 4.5), ("surface", c.surface.on, c.surface.color, 4.5),
            ("background's text on surface", c.background.on, c.surface.color, 4.5),
            ("background's text on raised", c.background.on, c.raised.color, 4.5),
            ("raised", c.raised.on, c.raised.color, 4.5), ("primary", c.primary.on, c.primary.color, 4.5),
            ("success", c.success.on, c.success.color, 4.5), ("warning", c.warning.on, c.warning.color, 4.5),
            ("danger", c.danger.on, c.danger.color, 4.5), ("muted on background", c.muted, c.background.color, 4.5),
            ("muted on surface", c.muted, c.surface.color, 4.5), ("focus", c.focus, c.background.color, 3)
        ]
        return pairs.first { $0.1.contrast(with: $0.2) < $0.3 }?.0
    }
}

/// The shape of the screen that a stage fills.
public enum ScreenShape: Hashable, Sendable {
    case rectangle, round
}

/// What the hand has to work with.
public enum ArxInput: Hashable, Sendable {
    /// A finger or a pointer, and maybe a dial too.
    case touchAndDial
    /// Only a dial. Controls can then be as small as is readable.
    case dialOnly
}

/// What the screen and the hand need: sizes, the shape of the screen, touch or not, motion or not.
public struct Metrics: Hashable, Sendable {
    /// The screen's size in points.
    public var size: CGSize
    /// Whether the screen is a circle.
    public var shape: ScreenShape
    /// Touch and dial, or only a dial.
    public var input: ArxInput
    /// Off for whoever doesn't want motion.
    public var animate: Bool
    /// How large things are. The skins and components were drawn for 466 pixels, where it is 1.
    public var scale: Double
    /// The whole screen, while a keyboard takes some of it. How large things are goes by that, so that nothing shrinks when it comes.
    var beforeKeys: CGSize?
    /// What the stage is a part of, such as the page of an app that draws the rest itself. How large things are goes by that, and only its width and height are the stage's own.
    public private(set) var page: CGSize?
    /// How much larger or smaller text is than usual, as the person set it.
    public var textScale: Double = 1
    /// Whether the person asked for more contrast: then lines are stronger.
    public var moreContrast = false

    /// What fits a screen of this size. A scale can be given; otherwise it is one that suits a hand on such a screen.
    public init(size: CGSize, shape: ScreenShape = .rectangle, input: ArxInput = .touchAndDial, animate: Bool = true, scale: Double? = nil) {
        self.size = size
        self.shape = shape
        self.input = input
        self.animate = animate
        let side = Double(min(size.width, size.height))
        // Points are as large on every Apple screen, so things grow little with it: 44 points for a finger from a phone on
        self.scale = scale ?? (side < Sizes.tinyBelow ? side / Sizes.designedFor : side < 300 ? clamp(0.45, side / 330, 0.7) : clamp(0.7, side / 560, 0.76))
    }

    /// A stage that is a part of a page, such as one control in an app that draws the rest itself, and no small screen: it is never tiny because it is low. It has the sizes of the screen that its page is
    /// on, and only its own width and height. It isn't round.
    ///
    /// - Parameters:
    ///   - size: How much room it has, in points.
    ///   - page: How large the screen is that its page is on.
    public init(size: CGSize, partOf page: CGSize, input: ArxInput = .touchAndDial, animate: Bool = true, scale: Double? = nil) {
        self.init(size: page, input: input, animate: animate, scale: scale)
        (self.size, self.page) = (size, page)
    }

    /// Whether the screen is a circle.
    public var round: Bool { shape == .round }
    /// The shorter one of what all sizes go by.
    var side: Double { min((page ?? beforeKeys ?? size).width, (page ?? beforeKeys ?? size).height) }
    /// The shorter side of the stage itself: how large something can be that takes all the room there is.
    var room: Double { min((beforeKeys ?? size).width, (beforeKeys ?? size).height) }
    /// Whether it is less than 128 points on its short side. Then there is less around things, and there are fewer words.
    public var tiny: Bool { side < Sizes.tinyBelow }
    /// How high a line of a tiny screen is. Four of them fit one of 64 points.
    private var row: Double { clamp(Sizes.tinyRowLeast, (side * Sizes.tinyRowShare).rounded(.down), Sizes.tinyRowMost) }

    /// So many pixels of a screen of 466, on this one. Each is whole by itself, before anything is worked out from it: so a column on a screen of 390 is 354 and not 353.2, and lines lie on whole points.
    public func px(_ at466: Double) -> Double { at466 <= 0 ? 0 : max(1, (at466 * scale).rounded()) }

    /// The width that can be seen in all rows between these two.
    public func freeWidth(_ top: Double, _ bottom: Double) -> Double {
        guard round else { return size.width }
        let radius = side / 2
        let far = max(abs(top - size.height / 2), abs(bottom - size.height / 2))
        return far >= radius ? 0 : 2 * (radius * radius - far * far).squareRoot()
    }

    /// How wide a column can be so that its rows are whole over most of the screen, and can be read.
    public var column: Double { round ? (side * Sizes.roundColumn).rounded() : tiny ? size.width - 2 * Sizes.tinyBesideColumn : min(size.width - 2 * pad, px(700)) }

    /// Between things that belong together.
    public var gap: Double { tiny ? Sizes.tinyGap : px(Sizes.gap) }
    /// Inside cards.
    public var pad: Double { tiny ? Sizes.tinyPad : px(Sizes.pad) }
    var thumb: Double { tiny ? Sizes.tinyThumb : px(Sizes.thumb) }

    func control(_ size: ArxSize) -> Double {
        if tiny { return row + Sizes.tinyControlBeyondRow[size] }
        return input == .dialOnly ? (px(Sizes.control[size]) * 0.85).rounded() : px(Sizes.control[size])
    }

    func font(_ face: Face) -> Double {
        guard tiny else { return face.size * scale * (face == .display ? min(textScale, 1.3) : face == .title ? min(textScale, 2) : textScale) }
        return Sizes.tinyText * clamp(1, textScale, 1.25)
    }

    func icon(_ size: ArxSize) -> Double { tiny ? Sizes.tinyIcon[size] : px(Sizes.icon[size]) }

    /// How the keys of a keyboard fit on it.
    var keys: KeyShape { tiny ? .tiny : round ? .round : .wide }
}

/// The size of a part of a component.
struct PartSize: Sendable {
    /// On a screen of 466.
    let pixels: Double
    /// On a tiny one, as it is.
    let tiny: Double
    /// There it is so much more than capitals are high.
    let andCapitals: Bool
}

/// A size for each of the three.
struct Three: Sendable {
    let small, medium, large: Double
    subscript(size: ArxSize) -> Double { size == .small ? small : size == .medium ? medium : large }
}

enum Face {
    case small, text, title, display

    var size: Double {
        switch self {
        case .small: Sizes.smallText
        case .text: Sizes.textText
        case .title: Sizes.titleText
        case .display: Sizes.displayText
        }
    }
}

/// A skin on a screen: everything that drawing needs to know.
struct Theme: Hashable, Sendable {
    var skin: Skin
    var metrics: Metrics

    var colors: Colors { skin.colors }
    var oneBit: Bool { skin.oneBit }
    /// Text so much larger than usual that things may have to go below each other.
    var hasLargeText: Bool { !metrics.tiny && metrics.textScale > 1.2 }
    /// The largest sizes of the system, where a label and its value stand below each other if they don't fit.
    var hasVeryLargeText: Bool { !metrics.tiny && metrics.textScale > 2 }
    /// The same, or a screen as small as that of a watch.
    var isCrowded: Bool { hasLargeText || !metrics.tiny && metrics.side < 300 }
    /// Skins that draw lines where others fill.
    var lines: Bool { skin.surface == .hairline || skin.surface == .ink || skin.surface == .glow }

    var tiny: Bool { metrics.tiny }
    func px(_ at466: Double) -> Double { metrics.px(at466) }
    /// The same, with so many points on a tiny screen, where a share of it would be too little or too much.
    func px(_ at466: Double, tiny: Double) -> Double { metrics.tiny ? tiny : metrics.px(at466) }
    /// The size of a part of a component.
    func size(_ part: PartSize) -> Double { tiny ? part.tiny + (part.andCapitals ? fontSize(.small) * Sizes.tinyCapitals / Sizes.tinyText : 0) : px(part.pixels) }
    func control(_ size: ArxSize) -> Double { (metrics.control(size) * Double(skin.density) / 100).rounded(.down) }
    func icon(_ size: ArxSize) -> Double { metrics.icon(size) * max(1, min(metrics.textScale, 1.6)) }
    var stroke: Double { px(Double(skin.stroke), tiny: Sizes.tinyBorder) }
    var cardRadius: Double { px(Double(skin.cardRadius), tiny: skin.cardRadius > 0 ? 2 : 0) }
    func controlRadius(_ height: Double) -> Double { height * Double(skin.controlRound) / 200 }
    var wordsGap: Double { px(Sizes.wordsGap, tiny: Sizes.tinyWordsGap) }
    var trackWidth: Double { px(Double(skin.trackWidth), tiny: Sizes.tinyTrackWidth) }
    /// The lower edge of the chunky surface.
    var edge: Double { skin.surface == .chunky && !tiny ? px(6) : 0 }

    func fontSize(_ face: Face) -> Double { metrics.font(face) }

    func font(_ face: Face) -> Font { .system(size: fontSize(face)) }

    func tone(_ tone: Tone) -> Role {
        switch tone {
        case .primary: colors.primary
        case .neutral: colors.raised
        case .success: colors.success
        case .warning: colors.warning
        case .danger: colors.danger
        }
    }

    /// Small labels, as the skin writes them.
    func label(_ text: String) -> String { skin.capitals ? text.uppercased() : text }

    enum Pace { case quick, normal, slow }

    /// Nothing when nothing should move.
    func motion(_ pace: Pace) -> Animation? {
        let ms = pace == .quick ? skin.motion.quick : pace == .normal ? skin.motion.normal : skin.motion.slow
        guard metrics.animate, ms > 0 else { return nil }
        let seconds = Double(ms) / 1000
        return skin.motion.springy ? .spring(duration: seconds, bounce: 0.35) : .easeOut(duration: seconds)
    }

    var moves: Bool { metrics.animate && skin.motion.normal > 0 }

    static let standard = Theme(skin: .graphite, metrics: Metrics(size: CGSize(width: 390, height: 700)))
}

extension Sequence where Element == Skin {
    /// The first that is as dark or as light as the system, or else the first.
    public func fit(dark: Bool) -> Skin? { first { $0.isDark == dark } ?? first { _ in true } }
}
