import ArxenalMath
import SwiftUI

/// A label, and across from it a value in any colour.
private struct ChartHead: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let label: String
    let value: String
    let color: ArxRGB

    var body: some View {
        let label = Line(label, .text, behind.text).frame(maxWidth: .infinity, alignment: .leading), value = Line(value, .text, color).monospacedDigit().minimumScaleFactor(0.6).layoutPriority(1)
        Group {
            if theme.hasVeryLargeText { LabelAndValue(gap: theme.metrics.gap, stacks: true) { label; value } } else { HStack(spacing: theme.metrics.gap) { label; value } }
        }
        .frame(minHeight: theme.size(Sizes.sliderHead))
    }
}

/// Where things are in the picture of a chart of a size.
private struct ChartPlace {
    let size: CGSize
    let count: Int
    let isBars: Bool
    /// Its numbers, from the lowest on.
    let marks: [(value: Double, words: String)]
    let box: CGRect
    /// How far a line is from the sides.
    private let inset: Double

    @MainActor init(_ model: any ChartDrawing, _ size: CGSize, _ theme: Theme) {
        let scale = model.lines.first?.scale ?? Series.Scale(), small = theme.fontSize(.small), hasNames = model.points.contains { !$0.label.isEmpty }
        (self.size, count, isBars, inset) = (size, model.points.count, model.isBars, theme.px(8, tiny: 1))
        guard !theme.tiny else {
            marks = []
            box = CGRect(x: 1, y: 0, width: max(1, size.width - 2), height: max(1, size.height))
            return
        }
        let lines = scale.step > 0 ? min(10, max(0, whole((scale.high - scale.low) / scale.step))) : 0
        // With a scale for each line a number would be true for one of them only. Then there is a line where all of them end
        let marks = (model.isApart ? [0, lines] : Array(0...lines)).map { index in
            let value = scale.low + scale.step * Double(index)
            return (value: value, words: model.isApart ? "" : Words.number(value, step: scale.step))
        }
        self.marks = marks
        // Digits are all equally wide, so there is no need to measure them, and a finger finds the same places
        let wide = model.isApart ? 0 : Double(marks.map(\.words.count).max() ?? 0) * small * 0.64 + theme.px(12), above = small * 0.4 + theme.px(2)
        let below = hasNames ? small * 1.2 + theme.px(8) : 0
        box = CGRect(x: wide, y: above, width: max(1, size.width - wide - theme.px(8)), height: max(1, size.height - 2 * above - below))
    }

    func x(_ index: Int) -> Double {
        if isBars { return box.minX + box.width * (2 * Double(index) + 1) / Double(max(2, 2 * count)) }
        return count < 2 ? box.midX : box.minX + inset + (box.width - 2 * inset) * Double(index) / Double(count - 1)
    }
    func y(_ value: Double, _ scale: Series.Scale) -> Double { box.maxY - scale.share(of: value) * box.height }
}

struct ChartFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var size = CGSize.zero
    let model: any ChartDrawing

    var body: some View {
        let hasNames = model.points.contains { !$0.label.isEmpty }, picture = model.height > 0 ? Double(model.height) : theme.size(Sizes.chartPicture)
        let place = ChartPlace(model, size, theme), first = place.x(0), last = place.x(max(0, model.points.count - 1)), room = theme.px(14, tiny: 2)
        VStack(spacing: 0) {
            ChartHead(label: model.label, value: model.aside(brief: theme.tiny), color: model.point < 0 ? behind.muted : model.looksHeld ? behind.text(.primary) : behind.text)
                .contentShape(Rectangle())
                .onTapGesture { model.stage?.tap(model) }
            ChartPicture(points: model.points, lines: model.lines, point: model.point, isFilled: model.isFilled, tone: model.tone, isHeld: model.looksHeld, place: place)
                .frame(height: picture + (hasNames && !theme.tiny ? theme.fontSize(.small) * 1.2 + theme.px(8) : 0))
                .onGeometryChange(for: CGSize.self) { $0.size } action: { size = $0 }
                .overlay(alignment: .leading) {
                    Color.clear.frame(width: max(1, last - first + 2 * room))
                        .modifier(AlongTrack(model: model, width: last - first + 2 * room, inset: room) { _, at in
                            if model.drags() { model.byHand { model.reached(at) } }
                        } tapped: { at in
                            model.tapHolds { model.byHand { model.reached(at) } }
                        } ended: { model.dragEnded() })
                        .offset(x: first - room)
                }
                .leftToRight()
            if model.hasSeries { ChartLegend(model: model).padding(.top, theme.px(12, tiny: 3)) }
        }
        .padding(.horizontal, theme.px(8, tiny: 0))
        .width(model.width == .natural ? .fill : model.width)
        .stop(model, 0, theme.shape(most: 24))
        .adjusts(model.reads, model.words(of: model.point)) { by in model.byHand { model.turned(by) } }
    }
}

extension Ground {
    /// The colour of one of several lines: its tone, or by its place among them, as the parts of a donut have theirs.
    fileprivate func line(_ index: Int, _ line: ChartLine, _ theme: Theme) -> ArxRGB { line.tone.map(mark) ?? part(index, theme) }
}

/// What each of several lines is, how it is drawn, and its value at the point that the chart is on.
private struct ChartLegend: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: any ChartDrawing

    var body: some View {
        VStack(spacing: 0) {
            ForEach(Array(model.lines.enumerated()), id: \.offset) { index, line in
                HStack(spacing: theme.px(12, tiny: 3)) {
                    Canvas { [theme, behind] context, size in
                        let color = behind.line(index, line, theme), stroke = LineStroke.of(index), y = size.height / 2
                        context.stroke([CGPoint(x: 0, y: y), CGPoint(x: size.width, y: y)], stroke, theme.px(4, tiny: 1), color, theme)
                        context.dot(stroke.dot, CGPoint(x: size.width / 2, y: y), theme.px(6, tiny: 1), color, behind: behind.color)
                    }
                    .frame(width: theme.px(56, tiny: 13))
                    Line(line.name, .small, behind.muted).frame(maxWidth: .infinity, alignment: .leading)
                    if model.point >= 0 { Line(line.text(model.point, read: false), .small, behind.text).monospacedDigit().minimumScaleFactor(0.6).layoutPriority(1) }
                }
                .frame(minHeight: theme.fontSize(.small) * (theme.tiny ? 1 : 1.2) + theme.px(6, tiny: 1))
            }
        }
        .leftToRight()
        .accessibilityHidden(true)          // The points say all of it
    }
}

/// The scale, the points and the words below.
private struct ChartPicture: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let points: [ChartPoint]
    let lines: [ChartLine]
    let point: Int
    let isFilled: Bool
    let tone: Tone
    let isHeld: Bool
    let place: ChartPlace

    var body: some View {
        Canvas { [theme, behind, points, lines, point, isFilled, tone, isHeld, place] context, _ in
            guard !points.isEmpty else { return }
            guard let first = lines.first else { return }
            if !theme.tiny { Self.scale(context, place, points, first.scale, point, theme, behind) }
            if place.isBars {
                Self.bars(context, place, first, point, tone, theme, behind)
            } else {
                Self.lines(context, place, lines, point, isFilled, tone, isHeld, theme, behind)
            }
        }
        .accessibilityHidden(true)
    }

    private static func scale(_ context: GraphicsContext, _ place: ChartPlace, _ points: [ChartPoint], _ scale: Series.Scale, _ point: Int, _ theme: Theme, _ behind: Ground) {
        func words(_ text: String, _ color: ArxRGB) -> GraphicsContext.ResolvedText {
            context.resolve(Text(verbatim: text).font(theme.font(.small).monospacedDigit()).foregroundStyle(color.color))
        }
        // Large letters have no room at each of them
        let apart = place.marks.count > 1 ? abs(place.y(place.marks[1].value, scale) - place.y(place.marks[0].value, scale)) : 0, every = apart > 0 ? max(1, Int((theme.fontSize(.small) * 1.1 / apart).rounded(.up))) : 1
        for mark in place.marks.enumerated().filter({ $0.offset % every == 0 }).map(\.element) {
            let y = place.y(mark.value, scale)
            context.line(CGPoint(x: place.box.minX, y: y), CGPoint(x: place.box.maxX, y: y), 1, behind.dividingLine)
            context.draw(words(mark.words, behind.muted), at: CGPoint(x: place.box.minX - theme.px(10), y: y), anchor: .trailing)
        }
        // The first and the last, and the one that it is on if there is room for it between them
        var taken: [CGRect] = []
        for index in [point, 0, points.count - 1] where points.indices.contains(index) && !points[index].label.isEmpty {
            let text = words(points[index].label, index == point ? behind.text : behind.muted), wide = text.measure(in: CGSize(width: place.size.width, height: 100))
            let x = clamp(0, place.x(index) - wide.width / 2, max(0, place.size.width - wide.width)), rect = CGRect(origin: CGPoint(x: x, y: place.size.height - wide.height), size: wide)
            guard !taken.contains(where: { $0.insetBy(dx: -theme.px(10), dy: 0).intersects(rect) }) else { continue }
            context.draw(text, in: rect)
            taken.append(rect)
        }
    }

    private static func lines(
        _ context: GraphicsContext, _ place: ChartPlace, _ lines: [ChartLine], _ point: Int, _ isFilled: Bool, _ tone: Tone, _ isHeld: Bool, _ theme: Theme, _ behind: Ground
    ) {
        let thick = theme.px(4, tiny: 1)
        for (index, line) in lines.enumerated() {
            let color = behind.line(index, line, theme), stroke = LineStroke.of(index)
            // From one hole to the next, and never through one. What stands alone between two is a dot
            for piece in Series.pieces(line.values) {
                let way = piece.map { CGPoint(x: place.x($0), y: place.y(line.values[$0] ?? 0, line.scale)) }
                guard way.count > 1 else {
                    context.dot(stroke.dot, way[0], max(1, thick * 0.75), color, behind: behind.color)
                    continue
                }
                if isFilled, !theme.oneBit {
                    var area = Path()
                    area.addLines([CGPoint(x: way[0].x, y: place.box.maxY)] + way + [CGPoint(x: way[way.count - 1].x, y: place.box.maxY)])
                    context.fill(area, with: .color(behind.area(tone).color))
                }
                context.stroke(way, stroke, thick, color, theme)
            }
        }
        let x = place.x(point), dot = theme.px(8, tiny: 1)
        if isHeld || !theme.tiny {
            context.line(CGPoint(x: x, y: place.box.minY), CGPoint(x: x, y: place.box.maxY), max(1, theme.px(2, tiny: 1)), isHeld ? behind.focus : behind.dividingLine)
        }
        for (index, line) in lines.enumerated() {
            guard line.values.indices.contains(point), let value = line.values[point], value.isFinite else { continue }
            let there = CGPoint(x: x, y: place.y(value, line.scale))
            context.disc(there, dot + theme.px(3, tiny: 0), behind.color)
            context.dot(LineStroke.of(index).dot, there, dot, behind.line(index, line, theme), behind: behind.color)
        }
    }

    private static func bars(_ context: GraphicsContext, _ place: ChartPlace, _ line: ChartLine, _ point: Int, _ tone: Tone, _ theme: Theme, _ behind: Ground) {
        let box = place.box, each = box.width / Double(line.values.count), gap = each < 2 ? 0 : max(1, each / 4), zero = place.y(0, line.scale), color = behind.mark(tone)
        for (index, value) in line.values.enumerated() {
            guard let value, value.isFinite else { continue }
            let y = place.y(value, line.scale), high = max(abs(zero - y), theme.px(2, tiny: 1))
            // One of nothing stands on the line, as those that go up do
            let bar = CGRect(x: box.minX + Double(index) * each + gap / 2, y: value < 0 ? zero : zero - high, width: max(1, each - gap), height: high)
            if theme.oneBit, index != point, bar.width > 2, bar.height > 2 {
                context.stroke(Path(bar.insetBy(dx: 0.5, dy: 0.5)), with: .color(color.color), lineWidth: 1)
            } else {
                let radius = min(theme.controlRadius(bar.width), theme.px(6), bar.height / 2)
                context.fill(Path(roundedRect: bar, cornerRadius: radius), with: .color((index == point ? color : behind.pastBar(tone)).color))
            }
        }
    }
}

struct LevelMeterFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: LevelMeterModel

    var body: some View {
        let high = theme.size(Sizes.levelMeterHeight), more = theme.px(5, tiny: 1), wide = theme.px(4, tiny: 1)
        VStack(spacing: 0) {
            ChartHead(label: model.label, value: model.words, color: behind.text)
            TrackBar(from: 0, to: model.share(model.value), color: theme.oneBit ? 0xFFFFFF : behind.mark(model.tone(at: model.value)), high: high)
                .overlay {
                    if let peak = model.mark {
                        GeometryReader { space in
                            RoundedRectangle(cornerRadius: wide / 2).fill((theme.oneBit ? 0xFFFFFF : behind.mark(model.tone(at: peak))).color)
                                .frame(width: wide, height: high + 2 * more)
                                .offset(x: clamp(0, model.share(peak) * space.size.width - wide, max(0, space.size.width - wide)), y: -more)
                        }
                    }
                }
                .leftToRight()
                .padding(.vertical, more + 1)
        }
        .width(model.width == .natural ? .fill : model.width)
        .animation(theme.motion(.quick), value: model.value)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.reads))
    }
}

struct RangeBarFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: RangeBarModel

    var body: some View {
        let options = model.options, isKnown = model.value.isFinite, isInside = model.isInside || !isKnown, tone = isInside ? options.tone : options.outside, thumb = theme.size(Sizes.rangeBarValue)
        VStack(spacing: theme.px(6, tiny: 0)) {
            ChartHead(label: model.label, value: model.words(model.value), color: isInside || theme.oneBit ? behind.text : behind.text(tone))
            GeometryReader { space in
                ZStack(alignment: .leading) {
                    Canvas { [theme, behind, low = model.share(options.low), high = model.share(options.high), tone = options.tone] context, size in
                        Self.draw(context, size, thumb, low, high, tone, theme, behind)
                    }
                    Circle().fill((theme.oneBit ? 0xFFFFFF : behind.mark(tone)).color).padding(theme.px(4, tiny: 1))
                        .background { Circle().fill((theme.oneBit ? 0 : behind.color).color).overlay { if theme.oneBit { Circle().strokeBorder(.white, lineWidth: 1) } } }
                        .frame(width: thumb, height: thumb)
                        .offset(x: model.share(model.value) * max(1, space.size.width - thumb))
                        .opacity(isKnown ? 1 : 0)
                }
            }
            .leftToRight()
            .frame(height: thumb)
            .animation(theme.motion(.normal), value: model.value)
            if !theme.tiny {
                RangeEnds(low: Words.number(options.low, step: options.step), high: Words.number(options.high, step: options.step),
                          from: model.share(options.low), to: model.share(options.high), inset: thumb / 2)
            }
        }
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.reads))
    }

    private static func draw(_ context: GraphicsContext, _ size: CGSize, _ thumb: Double, _ low: Double, _ high: Double, _ tone: Tone, _ theme: Theme, _ behind: Ground) {
        let thick = theme.size(Sizes.rangeBarHeight), radius = theme.controlRadius(thick)
        let box = CGRect(x: thumb / 2, y: (size.height - thick) / 2, width: max(1, size.width - thumb), height: thick)
        if theme.oneBit {
            context.line(CGPoint(x: box.minX, y: box.midY), CGPoint(x: box.maxX, y: box.midY), 1, 0xFFFFFF)
        } else {
            context.fill(Path(roundedRect: box, cornerRadius: radius), with: .color(theme.colors.trackEmpty.color))
        }
        let usual = CGRect(x: box.minX + low * box.width, y: box.minY, width: max(1, (high - low) * box.width), height: thick)
        context.fill(Path(roundedRect: usual, cornerRadius: min(radius, usual.width / 2)), with: .color((theme.oneBit ? 0xFFFFFF : behind.mark(tone)).color))
    }
}

/// The two ends of what is usual, below them. If they are too near to each other they are one.
private struct RangeEnds: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let low: String
    let high: String
    let from: Double
    let to: Double
    let inset: Double

    var body: some View {
        Canvas { [theme, behind, low, high, from, to, inset, both = ArxWords.lowToHigh(low: low, high: high)] context, size in
            func words(_ text: String) -> (text: GraphicsContext.ResolvedText, wide: Double) {
                let made = context.resolve(Text(verbatim: text).font(theme.font(.small).monospacedDigit()).foregroundStyle(behind.muted.color))
                return (made, made.measure(in: CGSize(width: size.width, height: 100)).width)
            }
            func draw(_ one: (text: GraphicsContext.ResolvedText, wide: Double), _ middle: Double) {
                context.draw(one.text, at: CGPoint(x: clamp(0, middle - one.wide / 2, max(0, size.width - one.wide)), y: size.height / 2), anchor: .leading)
            }
            let way = size.width - 2 * inset, left = inset + from * way, right = inset + to * way, first = words(low), second = words(high)
            if right - second.wide / 2 > left + first.wide / 2 + theme.px(8) {
                draw(first, left)
                draw(second, right)
            } else {
                draw(words(both), (left + right) / 2)
            }
        }
        .frame(height: theme.fontSize(.small) * 1.2)
    }
}
