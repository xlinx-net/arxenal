import SwiftUI

// Drawing with a theme. Every component goes through this, so a skin only has to be understood here.

extension EnvironmentValues {
    @Entry var arxTheme = Theme.standard
    /// What a component is on, with all colours that go on it.
    @Entry var arxBehind = Ground()
    /// Rises when a view hands in new callbacks, for components that ask theirs for what they draw.
    @Entry var arxEdition = 0
    /// What is in here is dim, and draws itself so, as the mark that somebody else gave it isn't.
    @Entry var arxDims = false
}

// MARK: - Boxes

/// A box with the corners of the skin.
struct SkinShape: InsettableShape {
    enum Corners { case percent(Int, most: Double), fixed(Double), circle }

    var corners: Corners
    /// How far it goes beyond what its corners are for.
    var grown = 0.0
    var inset = 0.0

    func path(in rect: CGRect) -> Path {
        let high = rect.height - 2 * grown
        var radius = switch corners {
        case .percent(let percent, let most): min(high * Double(percent) / 200, most)
        case .fixed(let radius): radius
        case .circle: Double.infinity
        }
        if radius > 0 { radius += grown }
        let inner = rect.insetBy(dx: inset, dy: inset)
        guard inner.width > 0, inner.height > 0 else { return Path() }
        radius = clamp(0, radius - inset, min(inner.width, inner.height) / 2)
        return Path(roundedRect: inner, cornerRadius: radius, style: .circular)
    }

    func inset(by amount: CGFloat) -> SkinShape {
        var one = self
        one.inset += amount
        return one
    }

    func grown(by amount: Double) -> SkinShape {
        var one = self
        one.grown += amount
        return one
    }
}

extension Theme {
    /// The corners of a control, but no more than so many pixels of a screen of 466.
    func shape(most: Double = .infinity) -> SkinShape {
        SkinShape(corners: .percent(skin.controlRound, most: most.isFinite ? px(most) : .infinity))
    }
    var cardShape: SkinShape { SkinShape(corners: .fixed(cardRadius)) }
    var circle: SkinShape { SkinShape(corners: .circle) }
    /// How far the mark of the focus goes beyond a control.
    var focusReach: Double { px(skin.states.focus == .glow ? 18 : 10, tiny: 2) }
}

private struct BoxStyle: ViewModifier {
    @Environment(\.arxTheme) private var theme
    let look: Look
    let shape: SkinShape

    func body(content: Content) -> some View {
        let edge = look.deep ? theme.edge : 0, down = look.pushed ? edge : 0
        content
            .offset(y: down)
            .padding(.bottom, edge)
            .background {
                if edge > 0, look.filled {
                    shape.fill((look.edge ?? look.fill).color)
                }
                face.padding(.bottom, edge).offset(y: down)
            }
    }

    @ViewBuilder private var face: some View {
        let filled = shape.fill(look.filled ? look.fill.color : .clear)
            .overlay { if look.border > 0 { shape.strokeBorder(look.line.color, lineWidth: look.border) } }
        // A shadow is below what lies on something, and a glow around what shines
        if let shade = theme.skin.anywhere.shade, !theme.tiny, shade.color == nil ? look.shines : look.deep && look.filled && !look.pushed {
            filled.compositingGroup().shadow(color: (shade.color ?? look.fill).color.opacity(Double(shade.percent) / 100), radius: theme.px(Double(shade.width)) / 2, y: theme.px(Double(shade.down)))
        } else {
            filled
        }
    }
}

extension View {
    /// Draws a box behind it. Its lower edge, if the skin has one, is added to the height.
    func box(_ look: Look, _ shape: SkinShape) -> some View { modifier(BoxStyle(look: look, shape: shape)) }
}

// MARK: - Words and icons

struct Line: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.minimumScaleFactor) private var least
    let face: Face
    let text: String
    let color: ArxRGB
    let lines: Int

    init(_ text: String, _ face: Face, _ color: ArxRGB, lines: Int = 1) {
        self.text = text
        self.face = face
        self.color = color
        self.lines = lines
    }

    var body: some View {
        Text(verbatim: text).font(theme.font(face)).foregroundStyle(color.color).lineLimit(lines).multilineTextAlignment(lines > 1 ? .leading : .center)
            // Larger than twice its size only where there is room for that: smaller is better than cut
            .minimumScaleFactor(min(least, 2 / max(2, theme.metrics.tiny ? 2 : theme.metrics.textScale)))
    }
}

struct IconView: View {
    @Environment(\.arxTheme) private var theme
    let icon: ArxIcon
    let size: Double
    let color: ArxRGB
    var heavy = false

    init(_ icon: ArxIcon, _ size: Double, _ color: ArxRGB, heavy: Bool = false) {
        self.icon = icon
        self.size = size
        self.color = color
        self.heavy = heavy
    }

    var body: some View {
        let weight: Font.Weight = switch theme.skin.stroke {
        case ..<3: heavy ? .semibold : .regular
        case 3: heavy ? .bold : .semibold
        default: heavy ? .heavy : .bold
        }
        Image(systemName: icon.symbol)
            .font(.system(size: size * 0.72, weight: weight))
            .foregroundStyle(color.color)
            .frame(width: size, height: size)
            .flipsForRightToLeftLayoutDirection([.chevronLeft, .chevronRight, .arrowLeft, .arrowRight].contains(icon))
            .accessibilityHidden(true)
    }
}

// MARK: - Arcs

/// Degrees clockwise from the top.
func point(on center: CGPoint, _ radius: Double, _ degrees: Double) -> CGPoint {
    let angle = degrees * .pi / 180
    return CGPoint(x: center.x + sin(angle) * radius, y: center.y - cos(angle) * radius)
}

/// The angle of a place around a middle, in degrees clockwise from the top.
func angle(of place: CGPoint, around center: CGPoint) -> Double {
    let angle = atan2(place.x - center.x, center.y - place.y) * 180 / .pi
    return angle < 0 ? angle + 360 : angle
}

extension GraphicsContext {
    func arc(_ center: CGPoint, _ radius: Double, _ width: Double, _ from: Double, _ to: Double, _ color: ArxRGB, round: Bool = false) {
        guard to - from >= 0.1, radius > width / 2 else { return }
        var path = Path()
        if to - from >= 359.9 {
            path.addEllipse(in: CGRect(x: center.x - radius, y: center.y - radius, width: 2 * radius, height: 2 * radius).insetBy(dx: width / 2, dy: width / 2))
        } else {
            path.addArc(center: center, radius: radius - width / 2, startAngle: .degrees(from - 90), endAngle: .degrees(to - 90), clockwise: false)
        }
        stroke(path, with: .color(color.color), style: StrokeStyle(lineWidth: width, lineCap: round ? .round : .butt))
    }

    func line(_ from: CGPoint, _ to: CGPoint, _ width: Double, _ color: ArxRGB, round: Bool = false) {
        var path = Path()
        path.move(to: from)
        path.addLine(to: to)
        stroke(path, with: .color(color.color), style: StrokeStyle(lineWidth: width, lineCap: round ? .round : .butt))
    }

    func disc(_ center: CGPoint, _ radius: Double, _ color: ArxRGB) {
        fill(Path(ellipseIn: CGRect(x: center.x - radius, y: center.y - radius, width: 2 * radius, height: 2 * radius)), with: .color(color.color))
    }

    func arcTrack(_ theme: Theme, _ center: CGPoint, _ radius: Double, _ width: Double, start: Double, sweep: Double, from: Double, to: Double, _ color: ArxRGB) {
        switch theme.skin.track {
        case .segments:
            let count = Swift.max(6, Int(2 * .pi * radius * sweep / 360 / theme.px(13, tiny: 5)))
            for index in 0...(sweep >= 360 ? count - 1 : count) {
                let at = Double(index) / Double(count), angle = start + sweep * at
                let lit = to > from && at >= from - 0.001 && at <= to + 0.001
                line(point(on: center, radius, angle), point(on: center, radius - width, angle), theme.px(7, tiny: 2), lit ? color : theme.colors.trackEmpty)
            }
        case .hatched:
            let stroke = theme.px(2, tiny: 1)
            arc(center, radius, stroke, start, start + sweep, color)
            arc(center, radius - width + stroke, stroke, start, start + sweep, color)
            if sweep < 360 {
                for angle in [start, start + sweep] {
                    line(point(on: center, radius, angle), point(on: center, radius - width, angle), stroke, color)
                }
            }
            arc(center, radius, width, start + sweep * from, start + sweep * to, color)
        default:
            let round = theme.skin.controlRound >= 30
            arc(center, radius, width, start, start + sweep, theme.colors.trackEmpty, round: round)
            arc(center, radius, width, start + sweep * from, start + sweep * to, color, round: round)
        }
    }
}

/// The arc that leaves a gap at the bottom.
enum Gap {
    static let start = 225.0, sweep = 270.0
}

/// The arc of a dial, a ring or a position, on its way to where it goes.
struct ArcTrack: View, Animatable {
    @Environment(\.arxTheme) private var theme
    var from: Double
    var to: Double
    let width: Double
    let start: Double
    let sweep: Double
    let color: ArxRGB
    /// How far it stays inside its place, so that a thumb fits.
    var spare = 0.0

    nonisolated var animatableData: AnimatablePair<Double, Double> {
        get { AnimatablePair(from, to) }
        set { (from, to) = (newValue.first, newValue.second) }
    }

    var body: some View {
        Canvas { [theme, from, to, width, start, sweep, color, spare] context, size in
            context.arcTrack(theme, CGPoint(x: size.width / 2, y: size.height / 2), min(size.width, size.height) / 2 - spare, width,
                             start: start, sweep: sweep, from: clamp(0, from, 1), to: clamp(0, to, 1), color)
        }
    }
}

// MARK: - Tracks

/// The way of a slider or a progress bar, on its way to where it goes.
struct TrackBar: View, Animatable {
    @Environment(\.arxTheme) private var theme
    var from: Double
    var to: Double
    let color: ArxRGB
    /// Left out, it is as high as the skin says.
    var high: Double?

    nonisolated var animatableData: AnimatablePair<Double, Double> {
        get { AnimatablePair(from, to) }
        set { (from, to) = (newValue.first, newValue.second) }
    }

    var body: some View {
        Canvas { [theme, color] context, size in
            let from = clamp(0, self.from, 1), to = clamp(from, self.to, 1), wide = size.width, high = size.height
            let empty = theme.colors.trackEmpty
            func fill(_ rect: CGRect, _ radius: Double, _ color: ArxRGB) {
                context.fill(Path(roundedRect: rect, cornerRadius: min(radius, rect.width / 2), style: .circular), with: .color(color.color))
            }
            switch theme.skin.track {
            case .segments:
                let count = max(1, Int(wide / theme.px(12, tiny: 4))), each = wide / Double(count)
                for index in 0..<count {
                    let middle = (Double(index) + 0.5) / Double(count)
                    fill(CGRect(x: Double(index) * each, y: 0, width: each * 2 / 3, height: high), 1, to > from && middle >= from && middle <= to ? color : empty)
                }
            case .hatched:
                let line = theme.px(2, tiny: 1)
                context.stroke(Path(CGRect(x: 0, y: 0, width: wide, height: high).insetBy(dx: line / 2, dy: line / 2)), with: .color(theme.colors.outline.color), lineWidth: line)
                fill(CGRect(x: wide * from, y: 0, width: wide * (to - from), height: high), 0, color)
            default:
                let radius = theme.skin.controlRound >= 30 ? high / 2 : 1
                fill(CGRect(x: 0, y: 0, width: wide, height: high), radius, empty)
                guard to > from else { return }
                // Never smaller than its round end
                let least = from <= 0 ? min(high, wide) : 0
                fill(CGRect(x: wide * from, y: 0, width: max(least, wide * (to - from)), height: high), radius, color)
            }
        }
        .frame(height: high ?? theme.trackWidth)
        .accessibilityHidden(true)
    }
}

/// The handle of a slider.
struct ThumbView: View {
    @Environment(\.arxTheme) private var theme
    let color: ArxRGB

    var body: some View {
        let size = theme.metrics.thumb, colors = theme.colors
        ZStack {
            switch theme.skin.thumb {
            case .round:
                if let shade = theme.skin.anywhere.thumbShade, !theme.tiny {
                    Circle().fill(shade.color.color.opacity(Double(shade.percent) / 100)).offset(y: theme.px(Double(shade.down)))
                }
                Circle().fill(.white)
                if theme.skin.surface == .chunky { Circle().fill(color.color).frame(width: size / 3, height: size / 3) }
            case .ring:
                Circle().fill(color.color)
                Circle().fill(colors.surface.color.color).padding(theme.px(5, tiny: 2))
            case .bar:
                RoundedRectangle(cornerRadius: theme.px(2))
                    .fill((theme.skin.surface == .glow ? colors.focus : colors.background.on).color)
                    .frame(width: size / 3)
            case .square:
                Rectangle().fill(colors.background.color.color).frame(width: size * 2 / 3)
                Rectangle().fill(colors.background.on.color).frame(width: size * 2 / 3).padding(theme.stroke)
                Rectangle().fill(colors.background.color.color).frame(width: size * 2 / 3 - 2 * theme.stroke).padding(.vertical, 2 * theme.stroke)
            }
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}

/// Turns while something is being done.
struct SpinnerDrawing: View {
    @Environment(\.arxTheme) private var theme
    let size: Double
    let color: ArxRGB

    var body: some View {
        // Without motion it steps, so that it still says that something is going on
        TimelineView(.animation(minimumInterval: theme.moves ? nil : 0.25)) { [theme, color] time in
            let seconds = time.date.timeIntervalSinceReferenceDate
            let turn = theme.moves ? seconds.truncatingRemainder(dividingBy: 1) : (seconds * 4).rounded(.down).truncatingRemainder(dividingBy: 8) / 8
            Canvas { context, size in
                let radius = min(size.width, size.height) / 2, center = CGPoint(x: size.width / 2, y: size.height / 2)
                let width = max(theme.tiny ? 1 : 1.5, radius / (theme.skin.surface == .chunky ? 3 : 5))
                guard theme.skin.track == .segments || theme.oneBit else {
                    context.arc(center, radius, width, turn * 360, turn * 360 + 270, color, round: theme.skin.controlRound >= 30)
                    return
                }
                for index in 0..<8 {        // Steps, as in a terminal
                    let age = around(Int(turn * 8) - index, 8)
                    var one = context
                    one.opacity = theme.oneBit ? (age > 4 ? 0 : 1) : Double(100 - age * 11) / 100
                    one.line(point(on: center, radius, Double(index) * 45), point(on: center, radius * 0.55, Double(index) * 45), width, color)
                }
            }
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}

// MARK: - The focus and what else shows on any control

private struct CornerMarks: Shape {
    let arm: Double

    func path(in rect: CGRect) -> Path {
        var path = Path()
        for (x, inX) in [(rect.minX, 1.0), (rect.maxX, -1.0)] {
            for (y, inY) in [(rect.minY, 1.0), (rect.maxY, -1.0)] {
                path.move(to: CGPoint(x: x + inX * arm, y: y))
                path.addLine(to: CGPoint(x: x, y: y))
                path.addLine(to: CGPoint(x: x, y: y + inY * arm))
            }
        }
        return path
    }
}

struct FocusMark: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let shape: SkinShape
    let held: Bool
    /// Beside what has it there is no room, so it lies on the edge of that.
    let isInside: Bool
    /// It lies in something that is lit. With two colours it is dark there, as white on white is nothing.
    var isOnLight = false

    var body: some View {
        let edge = isInside && theme.oneBit ? theme.px(5, tiny: 1) : 0
        mark.padding(edge).background {
            // With two colours what has it may be white up to its edge, so the mark lies inside of that, on a dark line of its own
            if edge > 0 { shape.inset(by: theme.px(2, tiny: 0)).strokeBorder(.black, lineWidth: 3 * theme.px(3, tiny: 1)) }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    private var mark: some View {
        let color = isOnLight && theme.oneBit ? Color.black : behind.focus.color, glow = theme.skin.anywhere.focusGlow
        let gap = theme.px(Sizes.focusGap, tiny: Sizes.tinyFocusGap), width = held ? theme.px(Sizes.focusWidthHeld, tiny: Sizes.tinyFocusWidthHeld) : theme.px(Sizes.focusWidth, tiny: Sizes.tinyFocusWidth), out = isInside ? 0 : gap + width, line = theme.px(3, tiny: 1)
        return Group {
            switch theme.skin.states.focus {
            case .ring:
                shape.grown(by: out).strokeBorder(color, lineWidth: width)
            case .glow:
                shape.grown(by: out).strokeBorder(color, lineWidth: theme.px(Double((held ? glow?.lineHeld : glow?.line) ?? 2), tiny: 1))
                    .shadow(color: (glow?.color ?? 0).color.opacity(theme.tiny ? 0 : Double((held ? glow?.percentHeld : glow?.percent) ?? 0) / 100),
                            radius: theme.px(Double((held ? glow?.widthHeld : glow?.width) ?? 0)) / 2)
            case .corners:
                if held {
                    Rectangle().strokeBorder(color, lineWidth: line)
                } else {
                    CornerMarks(arm: theme.px(16, tiny: 4)).stroke(color, lineWidth: line).padding(line / 2)
                }
            }
        }
        .padding(-out)
    }
}

/// Whether less room is left between something and an edge of the stage than the mark takes, so that a part of it would be cut off. In a page there is always room above and below, as that scrolls.
private struct Tightness: Sendable {
    let room: Double
    let isScrolled: Bool
    let stage: CGSize

    @MainActor init(_ model: Component, _ theme: Theme) {
        room = theme.tiny ? 0 : theme.px(Sizes.focusGap) + theme.px(Sizes.focusWidthHeld)
        isScrolled = sequence(first: model) { $0.parent }.contains { $0 is PageModel }
        stage = theme.metrics.size
    }
    func isTight(_ frame: CGRect) -> Bool {
        let beside = min(frame.minX, stage.width - frame.maxX), over = min(frame.minY, stage.height - frame.maxY)
        return (isScrolled ? beside : min(beside, over)) < room - 0.5
    }
}

/// The mark of a part that isn't a whole place of the dial, or has none of its own: only what somebody else gives.
private struct PartMark: ViewModifier {
    @Environment(\.arxTheme) private var theme
    let model: Component
    let part: String
    let shape: SkinShape
    let isOnLight: Bool
    @State private var isTight = false

    func body(content: Content) -> some View {
        let held = model.mark(ofPart: part)
        content
            .overlay {
                if let held {
                    FocusMark(shape: shape, held: held, isInside: isTight, isOnLight: isOnLight)
                        .onGeometryChange(for: Bool.self) { [needs = Tightness(model, theme)] in needs.isTight($0.frame(in: .named(StageSpace.name))) } action: { isTight = $0 }
                }
            }
            .zIndex(held == nil ? 0 : 1)
    }
}

/// Along the line of a field that one of its two ways goes: across for the first, upright for the second. It lies inside of the field.
struct WayMark: View {
    @Environment(\.arxTheme) private var theme
    let model: Component
    /// What the app calls it. Nothing: there is none.
    let part: String?
    let isUpright: Bool
    /// Where the line is, in the field.
    let at: CGPoint

    var body: some View {
        GeometryReader { space in
            if let part, let held = model.mark(ofPart: part) {
                let half = theme.px(6, tiny: 2), room = theme.px(Sizes.focusGap, tiny: Sizes.tinyFocusGap) + theme.px(Sizes.focusWidthHeld, tiny: Sizes.tinyFocusWidthHeld) + theme.px(2, tiny: 0)
                let size = CGSize(width: isUpright ? 2 * half : max(0, space.size.width - 2 * room), height: isUpright ? max(0, space.size.height - 2 * room) : 2 * half)
                FocusMark(shape: SkinShape(corners: .fixed(theme.skin.controlRound > 0 ? half : 0)), held: held, isInside: false)
                    .frame(width: size.width, height: size.height)
                    .position(x: isUpright ? at.x : space.size.width / 2, y: isUpright ? space.size.height / 2 : at.y)
            }
        }
        .allowsHitTesting(false)
    }
}

private struct StopMark: ViewModifier {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: Component
    let stop: Int
    let shape: SkinShape
    let marked: Bool
    @Environment(\.arxDims) private var dims
    /// Less room is left to an edge of the stage than the mark takes, so a part of it would be cut off.
    @State private var isTight = false

    func body(content: Content) -> some View {
        let mark = model.mark(at: stop), focused = mark != nil, held = mark == true && marked
        content
            .modifier(Dim(isDim: dims))
            .background {
                if held, model.looksHeld, let fill = behind.held {
                    let by = theme.focusReach / 2
                    shape.grown(by: by).fill(fill.color).padding(-by)
                }
            }
            .overlay {
                if focused, marked { FocusMark(shape: shape, held: held, isInside: isTight) }
            }
            .zIndex(focused ? 1 : 0)
            .onGeometryChange(for: CGRect.self) { $0.frame(in: .named(StageSpace.name)) } action: { [weak model] frame in
                model?.stopFrames[stop] = frame
            }
            .onGeometryChange(for: Bool.self) { [needs = Tightness(model, theme)] in needs.isTight($0.frame(in: .named(StageSpace.name))) } action: { isTight = $0 }
            .animation(theme.motion(.quick), value: focused)
    }
}

enum StageSpace {
    static let name = "arx.stage"
}

extension View {
    /// Marks the place of a stop: draws the focus there, and says where it is. What shows the focus itself isn't `marked`.
    func stop(_ model: Component, _ stop: Int = 0, _ shape: SkinShape, marked: Bool = true) -> some View {
        modifier(StopMark(model: model, stop: stop, shape: shape, marked: marked))
    }

    /// The mark that somebody else gives a part, around something that isn't a whole place of the dial.
    func marked(_ model: Component, _ part: String, _ shape: SkinShape, onLight: Bool = false) -> some View {
        modifier(PartMark(model: model, part: part, shape: shape, isOnLight: onLight))
    }

    func width(_ width: ArxWidth, _ alignment: Alignment = .center) -> some View {
        modifier(WidthStyle(width: width, alignment: alignment))
    }

    /// Lines over it, for skins that can't make it paler.
    func veiled(_ veiled: Bool, _ color: ArxRGB) -> some View {
        overlay {
            if veiled {
                Canvas { context, size in context.veil(CGRect(origin: .zero, size: size), color) }
                .allowsHitTesting(false)
            }
        }
    }
}

/// What a hand holds of several has a ring around it, as far from it as there is room to the sides of the stage.
struct HeldRing: View {
    @Environment(\.arxTheme) private var theme
    @State private var room = Double.infinity
    let color: ArxRGB
    /// How far out it goes.
    let reach: Double

    var body: some View {
        Color.clear
            .onGeometryChange(for: Double.self) { [wide = theme.metrics.size.width] space in
                let frame = space.frame(in: .named(StageSpace.name))
                return min(frame.minX, wide - frame.maxX)
            } action: { room = $0 }
            .overlay { Circle().strokeBorder(color.color, lineWidth: theme.px(3, tiny: 1)).padding(-min(reach, max(0, room))) }
            .allowsHitTesting(false)
    }
}

// MARK: - One part that can't be changed

private struct Dim: ViewModifier {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let isDim: Bool

    func body(content: Content) -> some View {
        let opacity = theme.skin.states.disabledOpa
        // As a whole, or the seams of what is drawn of many pieces would show
        if isDim { content.compositingGroup().opacity(opacity > 0 ? Double(opacity) / 100 : 1).veiled(opacity == 0, behind.color) } else { content }
    }
}

extension View {
    /// A part that can't be changed now, while others can: as strong as the skin draws what is disabled. Not where all of it is, as that is drawn so as a whole.
    func dim(_ model: Component?, unless can: Bool) -> some View { modifier(Dim(isDim: !can && model?.canBeUsed == true)) }

    /// To who doesn't see it: that one of several parts can't be changed, and why.
    func speaks(of one: Affordance) -> some View { disabled(!one.enabled).modifier(MoreToHear(words: one.whyDisabled)) }
}

extension GraphicsContext {
    /// Draws a part, dim if it can't be changed. `ground` is what is behind it, and `box` what the lines of a skin go over that can't make anything paler.
    func part(_ can: Bool, in box: CGRect, _ theme: Theme, on ground: ArxRGB, _ draw: (GraphicsContext) -> Void) {
        let opacity = theme.skin.states.disabledOpa
        var one = self
        if !can, opacity > 0 { one.opacity *= Double(opacity) / 100 }
        draw(one)
        guard !can, opacity == 0 else { return }
        veil(box, ground)
    }

    /// Lines over something, for skins that can't make it paler. Rows over a thin line would hide all of it or nothing, by where it lies, so that gets gaps along it.
    func veil(_ box: CGRect, _ ground: ArxRGB) {
        if box.height < 6, box.width > box.height {
            for x in stride(from: box.minX + 1.5, to: box.maxX, by: 3) { fill(Path(CGRect(x: x, y: box.minY, width: min(1.5, box.maxX - x), height: box.height)), with: .color(ground.color)) }
        } else {
            for y in stride(from: box.minY, to: box.maxY, by: 3) { fill(Path(CGRect(x: box.minX, y: y, width: box.width, height: 1.5)), with: .color(ground.color)) }
        }
    }
}

private struct WidthStyle: ViewModifier {
    let width: ArxWidth
    let alignment: Alignment

    func body(content: Content) -> some View {
        switch width {
        case .natural: content
        case .fill: content.frame(maxWidth: .infinity, alignment: alignment)
        case .points(let points): content.frame(width: points, alignment: alignment)
        }
    }
}

#if os(watchOS)
extension Stage {
    /// Where nobody else says that a finger came and went.
    fileprivate func pressed(_ one: Component, _ stop: Int, _ down: Bool) {
        let number = ObjectIdentifier(one).hashValue &+ stop
        if down { fingerCame(number, on: one) } else { fingerWent(number) }
    }
}
#endif

/// Something to press, drawn by what it is given: whether a finger is on it.
struct PressStyle<Drawn: View>: ButtonStyle {
    @ViewBuilder let drawn: (Bool) -> Drawn

    func makeBody(configuration: Configuration) -> some View {
        drawn(configuration.isPressed).contentShape(Rectangle())
    }
}

/// A stop of a component as a button of the system, so that everything that can press buttons can press it.
struct StopButton<Drawn: View>: View {
    let model: Component
    var stop = 0
    let label: String
    @ViewBuilder let drawn: (Bool) -> Drawn

    var body: some View {
        Button(label) { model.stage?.tap(model, stop: stop) }
            .buttonStyle(PressStyle { pressed in
                #if os(watchOS)
                drawn(pressed).onChange(of: pressed) { model.stage?.pressed(model, stop, pressed) }
                #else
                drawn(pressed)
                #endif
            })
            .accessibilityLabel(Text(verbatim: label))
    }
}
