import ArxenalMath
import SwiftUI

// Large numbers with words around them, a vessel, and how a whole is divided

/// A label in small letters over a large number, all of it in the middle.
private struct Centered<Content: View>: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let label: String
    @ViewBuilder let content: Content

    var body: some View {
        VStack(spacing: theme.px(4, tiny: 2)) {
            if !label.isEmpty { Line(theme.label(label), .small, behind.muted) }
            content
        }
        .frame(maxWidth: .infinity)
    }
}

struct AltimeterFace: View {
    @Environment(\.arxBehind) private var behind
    let model: AltimeterModel

    var body: some View {
        SensorFrame(model: model, isMiddle: true) {
            Centered(label: model.label) {
                LargeNumber(number: model.number, unit: model.unitLabel, isMiddle: true)
                if model.part == nil { Line(model.referenceWords, .small, behind.muted).minimumScaleFactor(0.7) }
            }
        }
    }
}

struct ScaleFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: ScaleModel

    var body: some View {
        SensorFrame(model: model, isMiddle: true) {
            Centered(label: model.label) {
                LargeNumber(number: model.number, unit: model.unitLabel, isMuted: !model.options.stable, isMiddle: true)
                Text(verbatim: Words.sentence(model.note)).font(theme.font(.small)).foregroundStyle((model.isTooHeavy ? behind.text(.danger) : behind.muted).color)
                    .multilineTextAlignment(.center).lineLimit(theme.tiny ? 2 : 1).minimumScaleFactor(0.7)
            }
        }
    }
}

struct PowerMeterFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: PowerMeterModel

    var body: some View {
        let cells = model.cells, across = model.columns(tiny: theme.tiny), rows = stride(from: 0, to: cells.count, by: across).map { Array(cells[$0..<min($0 + across, cells.count)]) }
        SensorFrame(model: model) {
            VStack(alignment: .leading, spacing: theme.px(8, tiny: 2)) {
                if !model.label.isEmpty { Line(model.label, .text, behind.text) }
                ForEach(rows.indices, id: \.self) { row in
                    HStack(spacing: theme.px(10, tiny: 2)) {
                        ForEach(0..<across, id: \.self) { column in
                            if column > 0 { Rectangle().fill((rows[row].indices.contains(column) ? behind.dividingLine : behind.color).color).frame(width: max(1, theme.px(2, tiny: 1))) }
                            Group { if rows[row].indices.contains(column) { cell(rows[row][column]) } else { Color.clear.frame(height: 1) } }.frame(maxWidth: .infinity, alignment: .leading)
                        }
                    }
                    .fixedSize(horizontal: false, vertical: true)
                }
            }
        }
    }

    private func cell(_ one: PowerMeterModel.Cell) -> some View {
        VStack(alignment: .leading, spacing: theme.px(3, tiny: 1)) {
            Line(Words.sentence(one.name), .small, behind.muted).minimumScaleFactor(0.7)
            HStack(alignment: .firstTextBaseline, spacing: theme.px(5, tiny: 2)) {
                Line(one.number.isEmpty ? unknownText : one.number, theme.tiny ? .small : model.options.block ? .title : .text, one.number.isEmpty ? behind.muted : behind.text).monospacedDigit().minimumScaleFactor(0.5)
                if !one.number.isEmpty { Line(one.unit, .small, behind.muted).layoutPriority(1) }
            }
            .leftToRight()
        }
        .padding(.vertical, theme.px(4, tiny: 0))
    }
}

struct PositionFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: PositionModel

    var body: some View {
        let fix = model.options.fix, known = model.isKnown, dot = theme.px(12, tiny: 4)
        SensorFrame(model: model) {
            VStack(alignment: .leading, spacing: theme.px(8, tiny: 2)) {
                Line(model.label.isEmpty ? ArxWords.position : model.label, .text, behind.text)
                HStack(spacing: theme.px(8, tiny: 2)) {     // The words beside its colour, so that it isn't only that
                    let color = fix == .unknown ? behind.muted : behind.mark(fix == .none ? .warning : .success)
                    if theme.oneBit, fix == .unknown || fix == .none { Circle().strokeBorder(.white, lineWidth: 1).frame(width: dot, height: dot) } else { Circle().fill(color.color).frame(width: dot, height: dot) }
                    small(Words.sentence(model.fixWords))
                }
                ForEach([true, false], id: \.self) { north in
                    Line(model.place(north: north), theme.tiny ? .small : .title, known ? behind.text : behind.muted).monospacedDigit().minimumScaleFactor(0.5)
                }
                if !model.moving.isEmpty { small(model.moving) }
            }
        }
    }

    private func small(_ words: String) -> some View {
        Text(verbatim: words).font(theme.font(.small)).foregroundStyle(behind.muted.color).lineLimit(theme.tiny ? 2 : 1).minimumScaleFactor(0.7)
    }
}

struct PresenceFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: PresenceModel

    var body: some View {
        let isThere = model.isThere, size = theme.tiny ? 2 * theme.fontSize(.small) + 3 : theme.px(76), fill = theme.oneBit ? 0xFFFFFF : behind.mark(.success)
        let first = model.label.isEmpty ? Words.sentence(model.state) : model.label, state = model.label.isEmpty ? "" : model.state
        SensorFrame(model: model) {
            HStack(spacing: theme.px(18, tiny: 4)) {
                ZStack {
                    if isThere { Circle().fill(fill.color) } else { Circle().strokeBorder(behind.outline.color, lineWidth: theme.px(3, tiny: 1)) }
                    IconView(.person, theme.tiny ? 11 : theme.icon(.medium), isThere ? behind.presenceIcon : behind.muted)
                }
                .frame(width: size, height: size)
                VStack(alignment: .leading, spacing: theme.px(4, tiny: 2)) {
                    Line(first, theme.tiny ? .small : .text, behind.text)
                    ForEach(theme.tiny ? [state, model.since] : [ArxWords.joined([state, model.since])], id: \.self) { words in
                        if !words.isEmpty { Line(Words.sentence(words), .small, behind.muted).minimumScaleFactor(0.7) }
                    }
                }
            }
        }
    }
}

struct TankFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: TankModel

    var body: some View {
        let options = model.options, high = options.height > 0 ? Double(options.height) : theme.size(Sizes.sensorsVessel), wide = min(high * 0.7, theme.metrics.column / 3), tick = options.marks.isEmpty ? 0 : theme.px(10, tiny: 3)
        let at = model.at, tone = model.tone
        SensorFrame(model: model) {
            HStack(spacing: theme.px(24, tiny: 6)) {
                HStack(spacing: theme.px(5, tiny: 2)) {
                    Instrument(a: at.at) { [theme, behind] context, size, values in
                        Self.draw(context, size, wide, at.isKnown ? values.0 / 100 : nil, options.marks.map { $0.at / 100 }, tone, theme, behind)
                    }
                    .follows(at, theme.motion(.slow))
                    .frame(width: wide + tick)
                    if !options.marks.isEmpty { words(options.marks, high).fixedSize(horizontal: true, vertical: false) }
                }
                .leftToRight()
                .frame(height: high)
                VStack(alignment: .leading, spacing: theme.px(4, tiny: 2)) {
                    if !model.label.isEmpty { Line(theme.label(model.label), .small, behind.muted) }
                    LargeNumber(number: model.number, unit: "%")
                    ForEach([model.note, model.amount], id: \.self) { words in
                        if !words.isEmpty { Line(Words.sentence(words), .small, behind.muted).minimumScaleFactor(0.6) }
                    }
                }
            }
        }
    }

    /// Beside their lines, within the height of the vessel.
    private func words(_ marks: [TankMark], _ high: Double) -> some View {
        let inset = 2 * theme.px(4, tiny: 1), half = theme.fontSize(.small) * 0.6
        return ZStack(alignment: .topLeading) {
            ForEach(marks.indices, id: \.self) { index in
                let y = high - inset - clamp(0, marks[index].at / 100, 1) * (high - 2 * inset)
                Line(marks[index].label, .small, behind.muted).frame(height: 2 * half).offset(y: clamp(0, y - half, max(0, high - 2 * half)))
            }
        }
        .frame(height: high, alignment: .topLeading)
    }

    private static func draw(_ context: GraphicsContext, _ size: CGSize, _ wide: Double, _ share: Double?, _ marks: [Double], _ tone: Tone, _ theme: Theme, _ behind: Ground) {
        let line = theme.px(4, tiny: 1), can = CGRect(x: 0, y: 0, width: wide, height: size.height), radius = min(theme.cardRadius, size.height / 5), inside = can.insetBy(dx: 2 * line, dy: 2 * line)
        func y(_ share: Double) -> Double { inside.maxY - clamp(0, share, 1) * inside.height }
        context.frame(can, radius, line, behind.outline)
        if let share, share > 0 {       // Its corners are those of the vessel, and what is in it is flat above
            var level = context
            level.clip(to: Path(roundedRect: inside, cornerRadius: max(0, radius - 2 * line)))
            let top = min(y(share), inside.maxY - theme.px(3, tiny: 1))
            level.box(CGRect(x: inside.minX, y: top, width: inside.width, height: inside.maxY - top), 0, theme.oneBit ? 0xFFFFFF : behind.mark(tone))
        }
        for mark in marks { context.line(CGPoint(x: wide, y: y(mark)), CGPoint(x: size.width, y: y(mark)), line, behind.outline) }
    }
}

struct PulseFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: PulseModel

    var body: some View {
        let isKnown = !model.rateNumber.isEmpty, heart = theme.tiny ? 11 : theme.icon(.large)
        SensorFrame(model: model) {
            VStack(alignment: .leading, spacing: theme.px(6, tiny: 2)) {
                if !model.label.isEmpty { Line(theme.label(model.label), .small, behind.muted) }
                HStack(alignment: .top, spacing: theme.px(14, tiny: 3)) {
                    IconView(.heart, heart, !isKnown ? behind.muted : theme.oneBit ? 0xFFFFFF : behind.mark(model.tone), heavy: isKnown).frame(height: theme.tiny ? nil : theme.fontSize(.display) * 0.9)
                    value(model.rateNumber, ArxWords.bpm, model.note)
                    if model.hasOxygen { value(model.oxygenNumber, "%", ArxWords.oxygen) }
                }
            }
        }
    }

    private func value(_ number: String, _ unit: String, _ words: String) -> some View {
        VStack(alignment: .leading, spacing: theme.px(4, tiny: 2)) {
            LargeNumber(number: number, unit: unit)
            Line(Words.sentence(words), .small, behind.muted).minimumScaleFactor(0.6)
        }
    }
}

// MARK: - A whole and its parts

extension Ground {
    /// The colours of parts by their place: ten of them, and then the same ones again.
    func part(_ index: Int, _ theme: Theme) -> ArxRGB { theme.oneBit || shares.isEmpty ? 0xFFFFFF : shares[index % shares.count] }
}

/// What each part is, in the order that they are drawn in.
private struct Legend: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let parts: [SharePart]

    var body: some View {
        VStack(spacing: theme.px(6, tiny: 2)) {
            ForEach(Array(parts.enumerated()), id: \.element.id) { index, part in
                HStack(spacing: theme.px(10, tiny: 3)) {
                    let side = theme.px(14, tiny: 5), shape = theme.shape()
                    Group { if theme.oneBit, index % 2 == 1 { shape.strokeBorder(.white, lineWidth: 1) } else { shape.fill(behind.part(index, theme).color) } }.frame(width: side, height: side)
                    Line(part.label, .small, behind.text).frame(maxWidth: .infinity, alignment: .leading)
                    Line(part.text, .small, behind.text).monospacedDigit().layoutPriority(1)
                    if !theme.tiny {
                        ZStack(alignment: .trailing) {
                            Line(Words.percent(1), .small, 0).hidden()
                            Line(part.percent, .small, behind.muted)
                        }
                        .monospacedDigit().fixedSize()
                    }
                }
            }
        }
    }
}

struct DonutFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: DonutModel

    var body: some View {
        let parts = model.shown, size = model.options.size > 0 ? Double(model.options.size) : theme.size(Sizes.sharesRing), all = model.all
        VStack(spacing: theme.px(16, tiny: 3)) {
            Canvas { [theme, behind] context, size in Self.draw(context, size, parts, all, theme, behind) }
                .aspectRatio(1, contentMode: .fit)
                .overlay {
                    GeometryReader { space in
                        VStack(spacing: theme.px(3)) {
                            ViewThatFits(in: .horizontal) {
                                sum(withUnit: true)
                                sum(withUnit: false)
                            }
                            if !model.label.isEmpty, !theme.tiny, space.size.width >= theme.px(130) { Line(theme.label(model.label), .small, behind.muted).minimumScaleFactor(0.5) }
                        }
                        .frame(width: space.size.width * 0.62)
                        .frame(width: space.size.width, height: space.size.height)
                    }
                }
                .frame(maxWidth: size)
            if model.options.legend, !parts.isEmpty { Legend(parts: parts) }
        }
        .width(model.width)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.reads))
    }

    private func sum(withUnit: Bool) -> some View { Line(model.sumText(withUnit: withUnit), theme.tiny ? .small : .text, behind.text).monospacedDigit().minimumScaleFactor(withUnit ? 0.8 : 0.4) }

    /// With one bit every other part is left empty between its edges.
    private static func draw(_ context: GraphicsContext, _ size: CGSize, _ parts: [SharePart], _ all: Double, _ theme: Theme, _ behind: Ground) {
        let middle = CGPoint(x: size.width / 2, y: size.height / 2), radius = size.width / 2 - 1, width = max(3, size.width * 0.13)
        if theme.oneBit {
            context.ring(middle, radius, 1, 0xFFFFFF)
            context.ring(middle, radius - width + 1, 1, 0xFFFFFF)
        } else {
            context.ring(middle, radius, width, theme.colors.trackEmpty)
        }
        guard all > 0 else { return }
        var from = 0.0
        for (index, part) in parts.enumerated() where part.value > 0 {
            let sweep = part.value / all * 360, gap = sweep < 359.9 ? min(theme.tiny ? 6 : 2, sweep / 2) : 0
            if !theme.oneBit || index % 2 == 0 { context.arc(middle, radius, width, from, from + sweep - gap, behind.part(index, theme)) }
            from += sweep
            if theme.oneBit { context.line(point(on: middle, radius, from), point(on: middle, radius - width, from), 1, 0xFFFFFF) }
        }
    }
}

struct UsageBarFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: UsageBarModel

    var body: some View {
        let parts = model.shown, all = model.all
        VStack(alignment: .leading, spacing: 0) {
            if !model.label.isEmpty {
                HStack(spacing: theme.metrics.gap) {
                    Line(model.label, .text, behind.text).frame(maxWidth: .infinity, alignment: .leading)
                    Line(model.headText, .text, behind.text).monospacedDigit().minimumScaleFactor(0.6).layoutPriority(1)
                }
                .frame(minHeight: theme.size(Sizes.sliderHead))
            }
            Canvas { [theme, behind] context, size in Self.draw(context, size, parts, all, theme, behind) }.frame(height: theme.size(Sizes.sharesBar))
            if model.options.legend, !parts.isEmpty { Legend(parts: parts).padding(.top, theme.px(16, tiny: 3)) }
        }
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.reads))
    }

    private static func draw(_ context: GraphicsContext, _ size: CGSize, _ parts: [SharePart], _ all: Double, _ theme: Theme, _ behind: Ground) {
        let box = CGRect(origin: .zero, size: size), radius = min(theme.controlRadius(size.height), theme.px(8)), gap = theme.px(3, tiny: 1)
        if theme.oneBit { context.frame(box, 0, 1, 0xFFFFFF) } else { context.box(box, radius, theme.colors.trackEmpty) }
        guard all > 0 else { return }
        var sum = 0.0
        for (index, part) in parts.enumerated() where part.value > 0 {
            let from = sum / all * size.width
            sum += part.value
            let to = sum / all * size.width
            if !theme.oneBit || index % 2 == 0 {
                context.box(CGRect(x: from, y: 0, width: max(1, to - from - (to < size.width - 0.5 ? gap : 0)), height: size.height), min(radius, theme.px(4)), behind.part(index, theme))
            } else {
                context.line(CGPoint(x: to - 0.5, y: 0), CGPoint(x: to - 0.5, y: size.height), 1, 0xFFFFFF)
            }
        }
    }
}

struct StatusDotFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let options: StatusDotOptions

    var body: some View {
        let size = theme.size(Sizes.statusDotDot), color = (theme.oneBit ? 0xFFFFFF : behind.mark(options.tone)).color
        HStack(spacing: theme.px(10, tiny: 3)) {
            Group { if options.hollow { Circle().strokeBorder(color, lineWidth: theme.px(3, tiny: 1)) } else { Circle().fill(color) } }.frame(width: size, height: size)
            if !options.text.isEmpty { Line(options.text, .text, behind.text) }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: options.text))
    }
}
