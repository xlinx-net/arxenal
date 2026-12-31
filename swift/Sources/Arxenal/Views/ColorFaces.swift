import ArxenalMath
import SwiftUI

/// What shows through where a colour isn't opaque: squares of two greys.
enum Chequers {
    static let light: UInt32 = 0xF2F2F2
    static let dark: UInt32 = 0xA6A6A6
    static func size(_ theme: Theme) -> Double { theme.px(9, tiny: 2) }
}

extension GraphicsContext {
    func chequers(_ rect: CGRect, _ theme: Theme) {
        let each = Chequers.size(theme), one = theme.oneBit
        fill(Path(rect), with: .color(ArxRGB(one ? 0 : Chequers.light).color))
        var dark = Path()
        for (row, y) in stride(from: rect.minY, to: rect.maxY, by: each).enumerated() {
            for (column, x) in stride(from: rect.minX, to: rect.maxX, by: each).enumerated() where (row + column) % 2 == 1 {
                dark.addRect(CGRect(x: x, y: y, width: min(each, rect.maxX - x), height: min(each, rect.maxY - y)))
            }
        }
        fill(dark, with: .color(ArxRGB(one ? 0xFFFFFF : Chequers.dark).color))
    }
}

extension RGBA {
    var color: Color { ArxRGB(rgb).color.opacity(Double(alpha) / 255) }
}

/// A colour to look at, over chequers if something shows through. Black and white only write what it is.
struct SwatchDrawing: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let color: RGBA
    let shape: SkinShape
    var words = true
    /// Around it. Left out, it is a line that only helps.
    var line: ArxRGB?

    var body: some View {
        if theme.oneBit {
            ZStack {
                Rectangle().fill(.black)
                if words { Line(color.text, .small, 0xFFFFFF).minimumScaleFactor(0.5).padding(.horizontal, 2) }
            }
            .overlay(alignment: .bottom) {
                if color.alpha < 255 || !words {        // How much of it there is
                    Canvas { [theme, share = Double(color.alpha) / 255] context, size in
                        context.chequers(CGRect(origin: .zero, size: size), theme)
                        context.fill(Path(CGRect(x: 0, y: 0, width: size.width * share, height: size.height)), with: .color(.white))
                    }
                    .containerRelativeHeight(words ? 0.25 : 1)
                }
            }
            .overlay { Rectangle().strokeBorder(.white, lineWidth: theme.px(2, tiny: 1)) }
        } else {
            Canvas { [theme, color] context, size in
                let all = CGRect(origin: .zero, size: size)
                if color.alpha < 255 { context.chequers(all, theme) }
                context.fill(Path(all), with: .color(color.color))
            }
            .clipShape(shape)
            .overlay { shape.strokeBorder((line ?? behind.outlineFaint).color, lineWidth: max(1, theme.px(2))) }
        }
    }
}

extension View {
    /// A share of the height of what it is put over.
    fileprivate func containerRelativeHeight(_ share: Double) -> some View {
        GeometryReader { space in frame(height: space.size.height * share).frame(maxHeight: .infinity, alignment: .bottom) }
    }
}

/// The handle on a track, an arc or a square of colours.
struct ColorHandle: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    /// Without what is around it.
    let size: Double
    let color: ArxRGB
    let isHeld: Bool

    var body: some View {
        ZStack {
            Circle().fill(ArxRGB(theme.oneBit ? 0 : 0x101010).color).padding(-theme.px(5, tiny: 1))
            Circle().fill(.white).padding(-theme.px(3, tiny: 0))
            if !theme.oneBit { Circle().fill(color.color).padding(theme.px(1)) }
            if isHeld { HeldRing(color: behind.focus, reach: theme.px(9, tiny: 2)) }
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}

/// A band of colours with a handle on it. One that is higher than wide goes from the bottom up. Its values begin where its round end is over.
struct ColorBand: View {
    @Environment(\.arxTheme) private var theme
    let colors: TrackColors
    /// Where the handle is, from 0 to 1.
    let at: Double
    let fill: ArxRGB
    let isHeld: Bool
    var upright = false

    var body: some View {
        GeometryReader { space in
            let long = upright ? space.size.height : space.size.width, thick = upright ? space.size.width : space.size.height
            let end = Self.end(thick, theme), there = end + clamp(0, at, 1) * (long - 2 * end)
            Canvas { [theme, colors, upright] context, size in Self.draw(context, size, theme, colors, upright) }
                .clipShape(theme.skin.controlRound >= 30 ? AnyShape(Capsule()) : AnyShape(RoundedRectangle(cornerRadius: end)))
            ColorHandle(size: 2 * theme.size(Sizes.tracksHandleRadius), color: fill, isHeld: isHeld)
                .position(x: upright ? thick / 2 : there, y: upright ? long - there : thick / 2)
        }
    }

    private static func end(_ thick: Double, _ theme: Theme) -> Double { theme.skin.controlRound >= 30 ? thick / 2 : min(theme.px(3), thick / 2) }

    /// Under a finger, from 0 to 1.
    static func share(_ place: Double, _ long: Double, _ thick: Double, _ theme: Theme) -> Double {
        let end = end(thick, theme)
        return clamp(0, (place - end) / max(1, long - 2 * end), 1)
    }

    private static func draw(_ context: GraphicsContext, _ size: CGSize, _ theme: Theme, _ colors: TrackColors, _ upright: Bool) {
        let all = CGRect(origin: .zero, size: size), end = end(min(size.width, size.height), theme)
        guard !theme.oneBit else { return drawOneBit(context, size, theme, colors, upright) }
        let steps: [Color] = switch colors {
        case .hues: [0xFF0000, 0xFFFF00, 0x00FF00, 0x00FFFF, 0x0000FF, 0xFF00FF, 0xFF0000].map { ArxRGB($0).color }
        case .alpha(let rgb): [ArxRGB(rgb).color.opacity(0), ArxRGB(rgb).color]
        case .blend(let all): all.map { ArxRGB($0).color }
        }
        if case .alpha = colors { context.chequers(all, theme) }
        let from = upright ? CGPoint(x: 0, y: size.height - end) : CGPoint(x: end, y: 0), to = upright ? CGPoint(x: 0, y: end) : CGPoint(x: size.width - end, y: 0)
        context.fill(Path(all), with: .linearGradient(Gradient(colors: steps), startPoint: from, endPoint: to))
    }

    /// Something white that covers it more and more, or the marks of a scale.
    private static func drawOneBit(_ context: GraphicsContext, _ size: CGSize, _ theme: Theme, _ colors: TrackColors, _ upright: Bool) {
        let all = CGRect(origin: .zero, size: size), line = theme.px(2, tiny: 1), long = upright ? size.height : size.width, thick = upright ? size.width : size.height
        context.fill(Path(all), with: .color(.black))
        if colors == .hues {
            for index in 0...12 {
                let at = Double(index) * (long - line) / 12, high = index % 2 == 0 ? thick : thick / 2
                context.fill(Path(upright ? CGRect(x: thick - high, y: long - at - line, width: high, height: line) : CGRect(x: at, y: thick - high, width: line, height: high)), with: .color(.white))
            }
        } else {
            if case .alpha = colors { context.chequers(all, theme) }
            var path = Path()
            path.addLines(upright ? [CGPoint(x: thick, y: long), CGPoint(x: thick, y: 0), CGPoint(x: 0, y: 0)] : [CGPoint(x: 0, y: thick), CGPoint(x: long, y: thick), CGPoint(x: long, y: 0)])
            path.closeSubpath()
            context.fill(path, with: .color(.white))
        }
        context.stroke(Path(all.insetBy(dx: line / 2, dy: line / 2)), with: .color(.white), lineWidth: line)
    }
}

// MARK: - Tracks

/// A label with a value across from it, over tracks or swatches.
private struct ColorHead: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let label: String
    let words: String
    var swatch: RGBA?

    var body: some View {
        HStack(spacing: theme.px(12, tiny: 2)) {
            Line(label, .text, behind.text).frame(maxWidth: .infinity, alignment: .leading)
            Line(words, .text, behind.text).monospacedDigit().layoutPriority(1)
            if let swatch, !theme.oneBit { SwatchDrawing(color: swatch, shape: theme.shape(most: 12)).frame(width: theme.px(44, tiny: 10), height: theme.px(34, tiny: 8)) }
        }
        .frame(minHeight: theme.size(Sizes.tracksHead))
    }
}

/// One line with a letter, a band and its number.
private struct TrackLine: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var wide = 0.0
    let letter: String?
    let number: String
    let colors: TrackColors
    let at: Double
    let fill: ArxRGB
    var isHeld = false
    /// What it is a part of, and its name there, where all of the lines are one place of the dial.
    var part: (of: Component, name: String)?
    /// That can't be changed now. The mark is as strong there as elsewhere.
    var isDim = false
    /// Which track of which component it is.
    let on: (model: Component, track: Int)
    /// A finger came, tapped, or moved to a place from 0 to 1.
    let touched: (Double, _ tap: Bool) -> Void
    let ended: () -> Void

    var body: some View {
        let high = theme.size(Sizes.tracksHeight)
        HStack(spacing: theme.px(18, tiny: 4)) {
            if let letter { Line(letter, .text, behind.text).dim(part?.of, unless: !isDim).frame(width: theme.fontSize(.text) * 0.75, alignment: .leading) }
            ColorBand(colors: colors, at: at, fill: fill, isHeld: isHeld)
                .frame(height: high)
                .dim(part?.of, unless: !isDim)
                .modifier(IfPart(part: part?.name, model: part?.of, shape: theme.shape()))
                .onGeometryChange(for: Double.self) { $0.size.width } action: { wide = $0 }
                .padding(.vertical, theme.px(10, tiny: 1))
                .modifier(AlongTrack(model: on.model, key: "track-\(on.track)", width: wide, inset: theme.skin.controlRound >= 30 ? high / 2 : theme.px(3)) { touched($1, false) } tapped: { touched($0, true) } ended: { ended() })
                .leftToRight()
            if letter != nil { Line(number, .small, behind.text).monospacedDigit().dim(part?.of, unless: !isDim).frame(width: theme.fontSize(.small) * 2.1, alignment: .trailing) }
        }
        .padding(.horizontal, theme.px(12, tiny: 1))
        .frame(minHeight: theme.size(Sizes.tracksRow))
    }
}

struct TracksFace: View {
    @Environment(\.arxTheme) private var theme
    let model: any TrackDrawing
    let width: ArxWidth

    var body: some View {
        VStack(spacing: theme.px(6, tiny: 0)) {
            if !model.label.isEmpty { ColorHead(label: model.label, words: model.words).padding(.horizontal, theme.px(12, tiny: 0)) }
            ForEach(0..<model.trackCount, id: \.self) { track in
                let most = model.most(of: track), value = model.value(of: track)
                TrackLine(letter: model.letter(of: track), number: String(value), colors: model.colors(of: track), at: Double(value) / Double(max(1, most)), fill: ArxRGB(model.fill(of: track)), on: (model, track)) { at, tap in
                    let go: @MainActor () -> Void = { model.byHand { model.fingerHas(track); model.put(track, whole(at * Double(most))) } }
                    if tap { model.tapHolds(track, then: go) } else if model.drags(track) { go() }
                } ended: { model.dragEnded() }
                .dim(model, unless: model.canUse(track))
                .stop(model, track, theme.shape(most: 16))
                .adjusts(model.called(track), "\(value)" + model.unit(of: track)) { by in
                    model.byHand { model.turn(track, by: by) }
                }
                .speaks(of: model.affordances[there: track] ?? Affordance(id: "", label: "", kind: .range))
            }
        }
        .width(width == .natural ? .fill : width)
        .frame(maxWidth: width == .natural ? theme.metrics.column : nil)
    }
}

// MARK: - Swatches and wells

struct SwatchesFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: SwatchesModel

    var body: some View {
        VStack(alignment: .leading, spacing: theme.metrics.gap) {
            if !model.label.isEmpty { Line(model.label, .text, behind.text).padding(.horizontal, theme.px(4, tiny: 0)).frame(minHeight: theme.size(Sizes.swatchesHead)) }
            if model.fixed > 0 { colors(0..<model.fixed) }
            if model.fixed > 0, model.all.count > model.fixed { Rectangle().fill(theme.colors.outline.color).frame(height: max(1, theme.px(2))) }
            if model.all.count > model.fixed { colors(model.fixed..<model.all.count) }       // The last ones have a row of their own
        }
        .width(model.width == .natural ? .natural : model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label.isEmpty ? ArxWords.colors : model.label))
    }

    private func colors(_ range: Range<Int>) -> some View {
        let clear = model.all.contains { $0.color.alpha < 255 }, side = theme.size(Sizes.swatchesSide), wide = theme.oneBit ? theme.fontSize(.small) * (clear ? 5.8 : 4.6) : side
        // From the start, so that both groups begin below each other
        return StartFlow(gap: theme.size(Sizes.swatchesGap)) {
            ForEach(range, id: \.self) { index in one(index).frame(width: wide, height: theme.oneBit ? max(side, theme.fontSize(.small) * 1.4) : side) }
        }
    }

    @ViewBuilder private func one(_ index: Int) -> some View {
        if let one = model.all[there: index] { drawn(index, one) }
    }
    private func drawn(_ index: Int, _ one: SwatchesModel.One) -> some View {
        let isOn = index == model.chosen, shape = theme.shape()
        return StopButton(model: model, stop: index, label: one.name.isEmpty ? one.color.text : one.name) { pressed in
            if theme.oneBit, isOn {         // The other way around
                Rectangle().fill(.white).overlay { Line(one.color.text, .small, 0).minimumScaleFactor(0.5) }
            } else {
                SwatchDrawing(color: one.color, shape: shape)
                    .overlay { if isOn { IconView(.check, theme.icon(.small), ArxRGB(Reading.ink(on: one.color.over(0xCCCCCC))), heavy: true) } }
                    .padding(pressed ? theme.px(3) : 0)
            }
        }
        .stop(model, index, shape)
        .accessibilityAddTraits(isOn ? .isSelected : [])
    }
}

/// Things beside each other from the start on, in as many lines as they need.
private struct StartFlow: Layout {
    let gap: Double

    private func places(_ subviews: Subviews, _ width: Double) -> (all: [CGPoint], size: CGSize) {
        var at = CGPoint.zero, line = 0.0, most = 0.0, all: [CGPoint] = []
        for one in subviews {
            let size = one.sizeThatFits(.unspecified)
            if at.x > 0, at.x + size.width > width { at = CGPoint(x: 0, y: at.y + line + gap); line = 0 }
            all.append(at)
            at.x += size.width + gap
            line = max(line, size.height)
            most = max(most, at.x - gap)
        }
        return (all, CGSize(width: most, height: at.y + line))
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize { places(subviews, proposal.width ?? .infinity).size }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for (one, place) in zip(subviews, places(subviews, bounds.width + 0.5).all) {
            one.place(at: CGPoint(x: bounds.minX + place.x, y: bounds.minY + place.y), proposal: .unspecified)
        }
    }
}

struct ColorWellFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: ColorWellModel

    var body: some View {
        let shape = SkinShape(corners: .percent(theme.skin.controlRound, most: theme.cardRadius)), high = theme.control(.medium) + theme.px(4, tiny: 0)
        HStack(spacing: theme.px(8, tiny: 0)) {
            StopButton(model: model, label: model.heardName) { pressed in
                HStack(spacing: theme.px(12, tiny: 3)) {
                    Line(model.label, .text, behind.text).frame(maxWidth: .infinity, alignment: .leading)
                    swatch.frame(width: theme.oneBit ? theme.fontSize(.small) * (model.color.alpha < 255 ? 5.8 : 4.6) : theme.px(64, tiny: 16), height: high - theme.px(24, tiny: 2))
                }
                .padding(.horizontal, theme.px(18, tiny: 2))
                .frame(minHeight: high)
                .background { if pressed { shape.fill(behind.rowPressed.color) } }
            }
            .stop(model, 0, shape)
            .accessibilityValue(Text(verbatim: model.heardValue))
            if model.allowsEmpty { NoneButton(model: model, stop: model.hasNonePlace ? 1 : nil, name: model.heardName, high: high - theme.px(6, tiny: 2)) }
        }
        .overlay(alignment: .bottom) {
            if model.isFollowed, model.markedStop == nil, !theme.tiny {
                Rectangle().fill(behind.dividingLine.color).frame(height: 1).padding(.horizontal, theme.px(18)).allowsHitTesting(false)
            }
        }
        .width(model.width == .natural ? .fill : model.width)
    }

    /// Without a colour it is empty, and not one that can't be seen. Hyphens are in it where nobody knows it.
    @ViewBuilder private var swatch: some View {
        let shape = theme.shape(most: 14)
        if model.there.hasOne {
            SwatchDrawing(color: model.color, shape: shape)
        } else {
            shape.strokeBorder(behind.outline.color, lineWidth: theme.tiny ? 1 : max(2, theme.stroke))
                .overlay { if !model.isKnown { Line(unknownText, .small, behind.text) } }
        }
    }
}

// MARK: - The picker

struct ColorPickerFace: View {
    @Environment(\.arxTheme) private var theme
    let model: ColorPickerModel

    var body: some View {
        Group {
            switch model.options.layout {
            case .ring: RingPicker(model: model)
            case .square: SquarePicker(model: model)
            case .sliders: SliderPicker(model: model)
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.label.isEmpty ? ArxWords.color : model.label))
        .speaksInParts(beside: false) {
            ForEach(model.asked, id: \.self) { part in
                Color.clear.adjusts(model.called(part), "\(model.value(of: part))" + model.unit(of: part)) { by in
                    model.byHand { model.turn(part, by: by) }
                }
                .speaks(of: model.affordances[model.asked.firstIndex(of: part) ?? 0])
            }
        }
    }
}

extension ColorPickerModel {
    fileprivate func holds(_ part: Part) -> Bool { looksHeld && self.part == part }
    fileprivate func name(of part: Part) -> String { kind(of: part).rawValue }
    fileprivate var pure: ArxRGB { Self.color(hue: hue, light: 50) }
    fileprivate var seen: ArxRGB { ArxRGB(RGBA(rgba).over(Chequers.light)) }
    /// How wide it is: what the app said, or what the screen has room for.
    fileprivate func size(_ theme: Theme) -> Double {
        let given = Double(options.size)
        return given > 0 ? given : max(theme.px(200), min(theme.metrics.room - 2 * theme.px(30, tiny: 1), theme.px(440)))
    }
    /// What the dial sets while it is held.
    fileprivate func words(brief: Bool = false) -> String {
        let part = partShown
        let name = brief ? letter(of: part) : written(part)
        return (name.isEmpty ? "" : name + " ") + "\(value(of: part))" + unit(of: part)
    }
}

/// The hue around, and the others on arcs in it, at the same distance from the middle.
private struct RingPicker: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    /// Nothing is in the middle.
    @State private var grip: ColorPickerModel.Part?
    let model: ColorPickerModel

    private var arcs: [ColorPickerModel.Part] { Array(model.asked.dropFirst()) }
    private var sweep: Double { arcs.count == 1 ? Gap.sweep : 360 / Double(arcs.count) - 32 }
    private func start(_ arc: Int) -> Double { arcs.count == 1 ? Gap.start : 196 + Double(arc) * 360 / Double(arcs.count) }

    var body: some View {
        let size = model.size(theme), ring = theme.tiny ? 5 : size / 11, outer = hues(size, ring) + ring / 2, inner = outer - ring - theme.px(28) * less(size), thin = theme.px(12), core = inner - thin - theme.px(40) * less(size)
        ZStack {
            Canvas { [theme, arcs, sweep, behind, colors = arcs.map(colors)] context, _ in
                Self.draw(context, size, outer, ring, theme)
                guard !theme.tiny else { return }
                for arc in arcs.indices { Self.draw(context, CGPoint(x: size / 2, y: size / 2), inner, thin, start(arc), sweep, colors[arc], theme, behind) }
            }
            handle(Double(model.hue), outer - ring / 2, ring * 1.24, model.pure, .hue)
            if !theme.tiny {
                ForEach(arcs.indices, id: \.self) { arc in
                    handle(start(arc) + sweep * Double(model.value(of: arcs[arc])) / 100, inner - thin / 2, ring * 1.24, arcs[arc] == .alpha ? model.seen : model.color, arcs[arc])
                }
            }
            middle(max(0, core))
        }
        .frame(width: size, height: size)
        .contentShape(Circle())
        .onTapGesture(coordinateSpace: .local) { place in
            model.tapHolds { reach(place, size, part(at: place, size, ring), first: true) }
        }
        .dragged(4) { part(at: $0.start, size, ring).map(model.can) ?? false } moved: { drag in
            guard let here = grip ?? part(at: drag.start, size, ring), model.drags() else { return }
            if grip == nil { reach(drag.start, size, here, first: true) }
            grip = here
            reach(drag.now, size, here, first: false)
        } ended: { _ in
            grip = nil
            model.dragEnded()
        }
        .stop(model, 0, theme.circle)
    }

    /// From nothing of it to all. How light it is goes from black over the colour to white.
    private func colors(_ part: ColorPickerModel.Part) -> [RGBA] {
        (0..<24).map { index in
            let share = Double(2 * index + 1) / 48
            return part == .alpha ? RGBA(rgb: model.color.value, alpha: Int((255 * share).rounded())) : RGBA(rgb: model.color(with: part, 100 * share).value)
        }
    }

    /// A small one has less around everything.
    private func less(_ size: Double) -> Double { theme.tiny ? 1 : min(1, size / theme.px(280)) }
    /// How far from its middle the hues are. The handle lies inside of the picker, with the line around it while it is held.
    private func hues(_ size: Double, _ ring: Double) -> Double { theme.tiny ? (size - ring) / 2 : size / 2 - 0.62 * ring - theme.px(8) * less(size) - theme.px(3) / 2 }

    private static func draw(_ context: GraphicsContext, _ size: Double, _ radius: Double, _ ring: Double, _ theme: Theme) {
        let middle = CGPoint(x: size / 2, y: size / 2)
        if theme.oneBit {
            for turn in stride(from: 0.0, to: 360, by: 6) {
                let long = turn.truncatingRemainder(dividingBy: 30) == 0
                context.line(point(on: middle, radius, turn), point(on: middle, radius - ring / (long ? 1 : 2), turn), theme.px(long ? 4 : 2, tiny: 1), 0xFFFFFF)
            }
        } else {
            for turn in stride(from: 0, to: 360, by: 3) {       // A little further than its own part, so that no gap shows
                context.arc(middle, radius, ring, Double(turn), Double(turn) + 3.6, ColorPickerModel.color(hue: turn + 1, light: 50))
            }
        }
    }

    private static func draw(
        _ context: GraphicsContext, _ middle: CGPoint, _ radius: Double, _ thin: Double, _ start: Double, _ sweep: Double, _ colors: [RGBA], _ theme: Theme, _ behind: Ground
    ) {
        for (index, color) in colors.enumerated() {
            let from = start + sweep * Double(index) / Double(colors.count), to = start + sweep * Double(index + 1) / Double(colors.count), over = index + 1 < colors.count ? 0.6 : 0
            if theme.oneBit {
                context.arc(middle, radius, max(1, thin * Double(index + 1) / Double(colors.count)), from, to, 0xFFFFFF)
            } else if color.alpha == 255 {
                context.arc(middle, radius, thin, from, to + over, ArxRGB(color))
            } else {
                context.arc(middle, radius, thin / 2, from, to + over, ArxRGB(color.over(index % 2 == 0 ? Chequers.light : Chequers.dark)))
                context.arc(middle, radius - thin / 2, thin / 2, from, to + over, ArxRGB(color.over(index % 2 == 0 ? Chequers.dark : Chequers.light)))
            }
        }
    }

    private func handle(_ turn: Double, _ radius: Double, _ size: Double, _ color: ArxRGB, _ part: ColorPickerModel.Part) -> some View {
        ColorHandle(size: size, color: color, isHeld: model.holds(part)).dim(model, unless: model.can(part))
            .padding(-theme.px(2, tiny: 0)).marked(model, model.name(of: part), theme.circle).padding(theme.px(2, tiny: 0))          // Around it and the lines that it has
            .offset(x: sin(turn * .pi / 180) * radius, y: -cos(turn * .pi / 180) * radius)
    }

    @ViewBuilder private func middle(_ core: Double) -> some View {
        let ink = theme.oneBit ? 0xFFFFFF : ArxRGB(Reading.ink(on: RGBA(model.rgba).over(0xCCCCCC)))
        if theme.tiny {
            if !model.options.emptyMiddle {
                let part = model.partShown        // Its number is all that there is of an arc, so that has the mark
                Line(model.isLamp ? "\(model.value(of: part))" : model.words(brief: true), .small, behind.text)
                    .modifier(IfPart(part: part == .hue ? nil : model.name(of: part), model: model, shape: theme.shape(most: 0)))
            }
        } else {
            Group { if theme.oneBit { Color.clear } else { SwatchDrawing(color: RGBA(model.rgba), shape: theme.circle, line: behind.pickerLine) } }
                .overlay { if !model.options.emptyMiddle { words(ink, core) } }
                .frame(width: 2 * core, height: 2 * core)
        }
    }

    /// What has no room there as a whole isn't written: three dots after a few letters say nothing.
    @ViewBuilder private func words(_ ink: ArxRGB, _ core: Double) -> some View {
        if model.isLamp {
            if theme.oneBit {
                // Nothing is drawn around it, so it has all the room to the arc
                WholeWords(name: "", value: "\(model.hue)\u{B0}", largest: .title, ink: ink).frame(width: 2 * core, height: 2 * core)
            } else {
                WholeWords(name: model.label, value: "", ink: ink).frame(width: core * 1.6, height: core * 1.2)
            }
        } else {
            let isHeld = model.looksHeld, part = model.part
            Group {
                if isHeld { WholeWords(name: model.written(part), value: "\(model.value(of: part))" + model.unit(of: part), ink: ink) } else {
                    WholeWords(name: model.label, value: theme.oneBit ? RGBA(model.rgba).text : "", largest: theme.oneBit ? .small : .text, ink: ink)
                }
            }
            .frame(width: core * 1.8, height: theme.px(60))
        }
    }

    private func part(at place: CGPoint, _ size: Double, _ ring: Double) -> ColorPickerModel.Part? {
        let away = hypot(place.x - size / 2, place.y - size / 2), edge = theme.tiny ? size / 2 - ring - theme.px(12) : hues(size, ring) - ring / 2 - theme.px(12) * less(size)
        if away > edge { return .hue }
        guard !theme.tiny, away > edge - theme.px(62) * less(size) else { return nil }
        let turn = (angle(of: place, around: CGPoint(x: size / 2, y: size / 2)) + 180).truncatingRemainder(dividingBy: 360)
        return arcs[clamp(0, Int(turn * Double(arcs.count) / 360), arcs.count - 1)]
    }

    private func reach(_ place: CGPoint, _ size: Double, _ part: ColorPickerModel.Part?, first: Bool) {
        guard let part, model.can(part) else { return }
        model.byHand {
            model.take(part)
            model.fingerHas(part.rawValue)
            var turn = angle(of: place, around: CGPoint(x: size / 2, y: size / 2))
            guard let arc = arcs.firstIndex(of: part) else { return model.put(.hue, whole(turn)) }
            let before = arcs.count == 1 ? 45 : (360 - sweep) / 2         // The end that is nearer
            turn -= start(arc)
            while turn < -before { turn += 360 }
            while turn >= 360 - before { turn -= 360 }
            let value = whole(clamp(0, turn / sweep, 1) * 100)
            // Not across the gap from one end to the other
            if first || abs(value - model.value(of: part)) < 50 { model.put(part, value) }
        }
    }
}

/// A mark around what is a part only sometimes.
private struct IfPart: ViewModifier {
    let part: String?
    let model: Component?
    let shape: SkinShape
    func body(content: Content) -> some View { if let part, let model { content.marked(model, part, shape) } else { content } }
}

/// A name, a value, or both in a place where they have to be whole: first smaller letters, then a name in two lines, and then nothing. A value goes before the name of what it is of.
struct WholeWords: View {
    @Environment(\.arxTheme) private var theme
    let name: String
    let value: String
    var largest = Face.text
    let ink: ArxRGB

    /// A name in two lines, whole words in both. The first one has as many as it can take.
    static func halves(_ name: String) -> [(String, String)] {
        let words = name.split(separator: " ", omittingEmptySubsequences: false).map(String.init)
        return (1..<max(1, words.count)).reversed().map { (words[..<$0].joined(separator: " "), words[$0...].joined(separator: " ")) }.filter { !$0.0.isEmpty && !$0.1.isEmpty }
    }

    /// What can be written, the best of them first: one or two lines, each with its letters.
    private var all: [[(words: String, face: Face)]] {
        let faces: [Face] = largest == .title ? [.title, .text, .small] : largest == .small ? [.small] : [.text, .small]
        guard value.isEmpty else { return faces.flatMap { face in (name.isEmpty ? [] : [[(name, Face.small), (value, face)]]) + [[(value, face)]] } }
        guard !name.isEmpty else { return [] }
        return faces.map { [(name, $0)] } + faces.flatMap { face in Self.halves(name).map { [($0.0, face), ($0.1, face)] } }
    }

    var body: some View {
        let all = all
        ViewThatFits(in: [.horizontal, .vertical]) {
            ForEach(all.indices, id: \.self) { index in VStack(spacing: 0) { ForEach(all[index].indices, id: \.self) { line(all[index][$0].words, all[index][$0].face) } } }
            Color.clear.frame(width: 0, height: 0)
        }
    }
    private func line(_ text: String, _ face: Face) -> some View { Line(text, face, ink).monospacedDigit().fixedSize() }
}

/// Saturation and value on a square, with a bar for the hue beside it, and one for alpha.
private struct SquarePicker: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var grip: ColorPickerModel.Part?
    let model: ColorPickerModel

    var body: some View {
        let size = model.size(theme), side = size * (theme.tiny ? 0.5 : 0.56), bar = max(5, size * 0.085), gap = max(3, size * 0.04)
        VStack(spacing: theme.px(22, tiny: 2)) {
            if !model.label.isEmpty, !theme.tiny { Line(model.label, .text, behind.text) }
            HStack(spacing: gap) {
                square.frame(width: side, height: side)
                upright(.hue, .hues, model.pure).frame(width: bar, height: side)
                if model.asked.contains(.alpha) { upright(.alpha, .alpha(model.color.value), model.seen).frame(width: bar, height: side) }
            }
            .padding(theme.px(14, tiny: 1))
            .stop(model, 0, theme.shape(most: 16))
            HStack(spacing: theme.px(12)) {
                if !theme.oneBit, !theme.tiny { SwatchDrawing(color: RGBA(model.rgba), shape: theme.shape(most: 12)).frame(width: theme.px(44), height: theme.px(34)) }
                Line(model.looksHeld ? model.words(brief: theme.tiny) : RGBA(model.rgba).text, theme.tiny ? .small : .text, behind.text).monospacedDigit()
            }
        }
        .frame(width: size)
    }

    private var square: some View {
        GeometryReader { space in
            let size = space.size, x = model.exactSaturation / 100 * size.width, y = (1 - model.exactThird / 100) * size.height
            let holds = model.holds(.saturation) || model.holds(.third)
            Canvas { [theme, pure = ArxRGB(ColorSpace.hsv.color([model.exactHue, 1, 1]))] context, size in
                let all = Path(CGRect(origin: .zero, size: size)), corner = CGPoint.zero
                if theme.oneBit {
                    context.fill(all, with: .color(.black))
                    context.stroke(all, with: .color(.white), lineWidth: theme.px(4, tiny: 2))
                } else {
                    context.fill(all, with: .linearGradient(Gradient(colors: [.white, pure.color]), startPoint: corner, endPoint: CGPoint(x: size.width, y: 0)))
                    context.fill(all, with: .linearGradient(Gradient(colors: [.black.opacity(0), .black]), startPoint: corner, endPoint: CGPoint(x: 0, y: size.height)))
                }
            }
            if holds {      // Along which way it goes
                let line = theme.px(3, tiny: 1), across = model.part == .saturation
                Rectangle().fill((theme.oneBit ? 0xFFFFFF : model.color.inkOn).color).frame(width: across ? size.width : line, height: across ? line : size.height)
                    .position(x: across ? size.width / 2 : x, y: across ? y : size.height / 2)
            }
            ColorHandle(size: theme.tiny ? 4 : theme.px(28), color: model.color, isHeld: holds).dim(model, unless: model.can(.saturation) || model.can(.third)).position(x: x, y: y)
            WayMark(model: model, part: model.name(of: .saturation), isUpright: false, at: CGPoint(x: x, y: y))
            WayMark(model: model, part: model.name(of: .third), isUpright: true, at: CGPoint(x: x, y: y))
            Color.clear.contentShape(Rectangle()).modifier(reaching { model.reached($0.x / max(1, size.width), 1 - $0.y / max(1, size.height)) })
        }
    }

    private func upright(_ part: ColorPickerModel.Part, _ colors: TrackColors, _ fill: ArxRGB) -> some View {
        ColorBand(colors: colors, at: Double(model.value(of: part)) / Double(model.most(of: part)), fill: fill, isHeld: model.holds(part), upright: true)
            .dim(model, unless: model.can(part))
            .marked(model, model.name(of: part), theme.shape())
            .overlay {
                GeometryReader { space in
                    Color.clear.contentShape(Rectangle()).modifier(reaching { place in
                        guard model.can(part) else { return }
                        model.byHand {
                            model.take(part)
                            model.fingerHas(part.rawValue)
                            model.put(part, whole(ColorBand.share(space.size.height - place.y, space.size.height, space.size.width, theme) * Double(model.most(of: part))))
                        }
                    })
                }
            }
    }

    private func reaching(_ go: @escaping (CGPoint) -> Void) -> Reaching {
        Reaching(tapped: { place in model.tapHolds { go(place) } }, moved: { if model.drags() { go($0) } }, ended: { model.dragEnded() })
    }
}

/// Where a finger is, tapped or dragged in any direction.
private struct Reaching: ViewModifier {
    @Environment(Stage.self) private var stage: Stage?
    let tapped: (CGPoint) -> Void
    let moved: (CGPoint) -> Void
    let ended: () -> Void

    func body(content: Content) -> some View {
        content
            .onTapGesture(coordinateSpace: .local, perform: tapped)
            .dragged(2, takes: { _ in true }) { drag in
                stage?.fingerIsTaken = true
                moved(drag.now)
            } ended: { _ in
                stage?.fingerIsTaken = false
                ended()
            }
    }
}

/// A track for each of its parts. All of them are one place for the dial.
private struct SliderPicker: View {
    @Environment(\.arxTheme) private var theme
    let model: ColorPickerModel

    var body: some View {
        VStack(spacing: 0) {
            ColorHead(label: model.label, words: RGBA(model.rgba).text, swatch: RGBA(model.rgba)).padding(.horizontal, theme.px(12, tiny: 1))
            ForEach(model.asked, id: \.self) { part in
                let most = Double(model.most(of: part)), value = model.value(of: part)
                TrackLine(letter: model.letter(of: part), number: String(value), colors: colors(part), at: Double(value) / most, fill: part == .hue ? model.pure : part == .alpha ? model.seen : model.color, isHeld: model.holds(part), part: (model, model.name(of: part)), isDim: !model.can(part), on: (model, part.rawValue)) { at, tap in
                    guard model.can(part) else { return }
                    let go: @MainActor () -> Void = {
                        model.byHand {
                            model.take(part)
                            model.fingerHas(part.rawValue)
                            model.put(part, whole(at * most))
                        }
                    }
                    if tap { model.tapHolds(then: go) } else if model.drags() { go() }
                } ended: { model.dragEnded() }
            }
        }
        .frame(width: model.options.size > 0 ? Double(model.options.size) : theme.metrics.column)
        .stop(model, 0, theme.shape(most: 16))
    }

    private func colors(_ part: ColorPickerModel.Part) -> TrackColors {
        switch part {
        case .hue: .hues
        case .alpha: .alpha(model.color.value)
        default: .blend([0, 50, 100].map { model.color(with: part, $0).value })
        }
    }
}
