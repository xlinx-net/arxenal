import ArxenalMath
import SwiftUI

extension GraphicsContext {
    /// What marks a point of a line: each of several has another form.
    func dot(_ dot: LineStroke.Dot, _ at: CGPoint, _ radius: Double, _ color: ArxRGB, behind: ArxRGB) {
        switch dot {
        case .disc: disc(at, radius, color)
        case .square: fill(Path(CGRect(x: at.x - radius, y: at.y - radius, width: 2 * radius, height: 2 * radius)), with: .color(color.color))
        case .triangle:
            var path = Path()
            path.addLines([CGPoint(x: at.x, y: at.y - radius - 1), CGPoint(x: at.x + radius + 1, y: at.y + radius), CGPoint(x: at.x - radius - 1, y: at.y + radius)])
            path.closeSubpath()
            fill(path, with: .color(color.color))
        case .ring:
            disc(at, radius, behind)
            let line = max(1, radius / 2)
            stroke(Path(ellipseIn: CGRect(x: at.x - radius, y: at.y - radius, width: 2 * radius, height: 2 * radius).insetBy(dx: line / 2, dy: line / 2)), with: .color(color.color), lineWidth: line)
        }
    }

    /// Straight on through these points, with the lines and gaps of a stroke in turn. They go on from one point to the next.
    func stroke(_ way: [CGPoint], _ stroke: LineStroke, _ width: Double, _ color: ArxRGB, _ theme: Theme) {
        var path = Path()
        path.addLines(way)
        let dash = theme.tiny ? stroke.tiny : stroke.lengths.map { theme.px($0) }
        self.stroke(path, with: .color(color.color), style: StrokeStyle(lineWidth: width, lineCap: dash.isEmpty ? .round : .butt, lineJoin: .round, dash: dash.map { CGFloat($0) }))
    }

    /// Values as one line from one side of a place to the other. Nothing is drawn where nobody knew one, and one alone is a dot. `marked` has the mark.
    func values(_ values: [Double?], leastStep: Double?, marked: Int, in place: CGRect, _ color: ArxRGB, _ theme: Theme, _ behind: Ground) {
        guard let span = Series.span(values, leastStep: leastStep) else { return }
        let dot = theme.px(7, tiny: 1), thick = theme.px(4, tiny: 1), area = place.insetBy(dx: dot + 1, dy: dot + 1), high = max(span.high - span.low, 0.0001)
        func point(_ index: Int) -> CGPoint {
            CGPoint(x: values.count < 2 ? area.midX : area.minX + area.width * Double(index) / Double(values.count - 1), y: area.maxY - ((values[index] ?? span.low) - span.low) / high * area.height)
        }
        for piece in Series.pieces(values) {
            if piece.count > 1 { stroke(piece.map(point), .of(0), thick, color, theme) } else { disc(point(piece.lowerBound), max(0.5, thick * 0.75), color) }
        }
        if !theme.tiny, values.indices.contains(marked), values[marked]?.isFinite == true {
            disc(point(marked), dot, color)
            disc(point(marked), dot / 2, behind.color)
        }
    }
}

struct ReadingFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: ReadingModel

    var body: some View {
        let row = theme.tiny ? theme.fontSize(.text) + 4 : theme.control(.small)
        ViewThatFits(in: .horizontal) {
            if !model.options.past.isEmpty { words(row, withLine: true) }
            VStack(spacing: 0) {
                words(row, withLine: false)
                if !model.options.past.isEmpty { line.frame(maxWidth: .infinity).frame(height: row) }
            }
        }
        .width(model.width)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.reads))
        .accessibilityAddTraits(.isStaticText)
    }

    private func words(_ row: Double, withLine: Bool) -> some View {
        HStack(spacing: theme.wordsGap) {
            if !model.label.isEmpty || model.width != .natural { Line(model.label, .text, behind.muted).frame(maxWidth: model.width == .natural ? nil : .infinity, alignment: .leading) }
            if withLine { line.frame(width: theme.px(110, tiny: 24)) }
            Line(model.text, .text, model.isKnown ? behind.text : behind.muted).monospacedDigit().minimumScaleFactor(0.6).layoutPriority(1)
        }
        .frame(height: row)
        .leftToRight()
    }

    /// The newest values that have room. None are left out in between, and none become one.
    private var line: some View {
        Canvas { [theme, behind, options = model.options] context, size in
            let first = Series.newest(options.past.count, room: Int(size.width), each: max(1, whole(theme.px(3, tiny: 1)))), newest = Array(options.past.dropFirst(first))
            context.values(newest, leastStep: options.leastStep, marked: newest.count - 1, in: CGRect(origin: .zero, size: size).insetBy(dx: 0, dy: theme.px(6, tiny: 0)), behind.mark(options.tone), theme, behind)
        }
        .frame(maxHeight: .infinity)
    }
}

struct MarqueeFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: MarqueeModel

    private var words: Line { Line(model.options.text, theme.tiny ? .small : model.options.title ? .title : .text, model.options.muted ? behind.muted : behind.text) }

    var body: some View {
        let moves = model.isMoving
        // Those that stand still are cut, and those that go by are whole, also while they rest
        words
            .width(model.width, model.options.align.frame)
            .opacity(moves ? 0 : 1)
            .overlay(alignment: .leading) {
                if moves {
                    TimelineView(.animation(minimumInterval: 1.0 / 60)) { _ in
                        HStack(spacing: model.gap) {
                            words
                            words
                        }
                        .fixedSize()
                        .offset(x: -Double(model.gone))
                    }
                } else {
                    let _ = model.gone          // They begin anew after this
                }
            }
            .leftToRight()
            .clipped()
            .onGeometryChange(for: Double.self) { $0.size.width } action: { [weak model] wide in model?.room = wide }
            .background { words.fixedSize().hidden().onGeometryChange(for: Double.self) { $0.size.width } action: { [weak model] wide in model?.length = wide } }
            // One text, which never changes while they move
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: model.reads))
            .accessibilityAddTraits(.isStaticText)
    }
}
