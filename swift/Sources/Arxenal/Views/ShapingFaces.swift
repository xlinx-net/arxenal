import ArxenalMath
import SwiftUI

extension View {
    /// Each part of it as something of its own to who doesn't see it: a value to change, a switch or a button. `place` says where that is.
    func parts(_ model: any PiecesDrawing, at place: @escaping (Int) -> UnitPoint) -> some View {
        overlay {
            GeometryReader { space in
                ForEach(Array(model.pieces.indices), id: \.self) { index in
                    let at = place(index)
                    Color.clear.frame(width: 44, height: 44)
                        .adjusts(model.name(of: index), model.heard(index)) { model.changeByHand(index, by: $0) }
                        .disabled(!model.can(index)).modifier(MoreToHear(words: model.whyNot(index)))
                        .accessibilityAction { if let stop = model.stop(of: index) { model.stage?.tap(model, stop: stop) } }
                        .position(x: at.x * space.size.width, y: at.y * space.size.height)
                }
            }
            .allowsHitTesting(false)
        }
    }
}

extension GraphicsContext {
    /// Points beside each other, one to the next.
    func drawn(_ points: [CGPoint], _ width: Double, _ color: ArxRGB, dash: [CGFloat] = []) {
        guard let first = points.first else { return }
        var path = Path()
        path.move(to: first)
        points.dropFirst().forEach { path.addLine(to: $0) }
        stroke(path, with: .color(color.color), style: StrokeStyle(lineWidth: width, lineCap: .round, lineJoin: .round, dash: dash))
    }
    /// What is below them, down to `low`.
    func area(below points: [CGPoint], to low: Double, _ color: ArxRGB) {
        guard let first = points.first, let last = points.last else { return }
        var path = Path()
        path.move(to: CGPoint(x: first.x, y: low))
        points.forEach { path.addLine(to: $0) }
        path.addLine(to: CGPoint(x: last.x, y: low))
        path.closeSubpath()
        fill(path, with: .color(color.color))
    }
    /// Upright lines from the lowest to the highest of each column.
    func columns(_ columns: [Samples.Column], each: Double, line: Double, y: (Double) -> Double, color: (Int) -> ArxRGB?) {
        for (index, one) in columns.enumerated() {
            guard let color = color(index) else { continue }
            let top = y(one.high) - line / 2
            fill(Path(CGRect(x: Double(index) * each, y: top, width: each, height: max(line, y(one.low) + line / 2 - top))), with: .color(color.color))
        }
    }
}

/// Points along the stages of an envelope, in shares of the picture, upwards. Straight ones have two, as many short lines are rough.
func alongEnvelope(_ stages: [StageShape], _ spans: [EnvelopeShape.Span]) -> [CGPoint] {
    zip(stages, spans).flatMap { stage, span in
        let count = stage.curve == 0 ? 1 : 24
        return (0...count).map { index in
            let share = Double(index) / Double(count)
            return CGPoint(x: span.fromX + (span.toX - span.fromX) * share, y: span.fromY + (span.toY - span.fromY) * EnvelopeShape.bend(share, curve: stage.curve))
        }
    }
}

/// The picture of an envelope alone: its line, and what is below it.
struct EnvelopePicture: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let stages: [StageShape]
    let spans: [EnvelopeShape.Span]
    let tone: Tone

    var body: some View {
        Canvas { [theme, behind, stages, spans, tone] context, size in
            let points = alongEnvelope(stages, spans).map { CGPoint(x: $0.x * size.width, y: (1 - $0.y) * size.height) }
            if !theme.oneBit { context.area(below: points, to: size.height, behind.area(tone)) }
            context.line(CGPoint(x: 0, y: size.height), CGPoint(x: size.width, y: size.height), theme.px(2, tiny: 1), behind.dividingLine)
            if !theme.tiny {
                for span in spans.dropLast() { context.drawn([CGPoint(x: span.toX * size.width, y: 0), CGPoint(x: span.toX * size.width, y: size.height)], 1, behind.dividingLine, dash: [5, 7]) }
            }
            context.drawn(points, theme.px(5, tiny: 1), behind.mark(tone))
        }
        .accessibilityHidden(true)
    }
}

struct EnvelopeFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var size = CGSize.zero
    @State private var held: Int?
    let model: EnvelopeModel

    var body: some View {
        let options = model.options, side = theme.px(16, tiny: 2), top = theme.px(12, tiny: 2), high = options.height > 0 ? Double(options.height) : theme.size(Sizes.chartPicture), spans = model.spans
        VStack(spacing: 0) {
            if !model.label.isEmpty || !theme.tiny { TrackHead(label: model.label, value: model.aside, strong: model.seenInHand != nil) }
            EnvelopePicture(stages: model.stages.shapes, spans: spans, tone: options.tone)
                .overlay { handles }
                .parts(model) { index in model.stop(of: index).map(model.handle).map { UnitPoint(x: $0.x, y: 1 - $0.y) } ?? .center }
                .onGeometryChange(for: CGSize.self) { $0.size } action: { size = $0 }
                .padding(EdgeInsets(top: top, leading: side, bottom: theme.px(2, tiny: 2), trailing: side))
                .contentShape(Rectangle())
                .onTapGesture(coordinateSpace: .local) { at in if let place = nearest(CGPoint(x: at.x - side, y: at.y - top)) { model.stage?.tap(model, stop: place) } }
                .dragged(takes: { nearest(CGPoint(x: $0.start.x - side, y: $0.start.y - top), most: theme.px(60, tiny: 12)).map(model.canUse) ?? false }) { drag in
                    if held == nil { held = nearest(CGPoint(x: drag.start.x - side, y: drag.start.y - top)) }
                    guard let held, size.width > 0, size.height > 0 else { return }
                    // From where the handle is, so that it doesn't jump to the finger
                    let from = model.dragStart ?? model.handle(held)
                    model.dragStart = from
                    model.drag(held, to: CGPoint(x: from.x + drag.way.width / size.width, y: from.y - drag.way.height / size.height))
                } ended: { _ in
                    (held, model.dragStart) = (nil, nil)
                    model.dragEnded()
                }
                .frame(height: high)
            if !theme.tiny { names(spans, side) }
        }
        .leftToRight()
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.reads))
    }

    /// The one to take hold of at a point of the picture. Where two are close the one that the dial is on goes first.
    private func nearest(_ at: CGPoint, most: Double = .infinity) -> Int? {
        func far(_ place: Int) -> Double {
            let handle = model.handle(place)
            return hypot(handle.x * size.width - at.x, (1 - handle.y) * size.height - at.y) - (model.markedStop == place ? theme.px(12) : 0)
        }
        return model.places.indices.min { far($0) < far($1) }.flatMap { far($0) <= most ? $0 : nil }
    }

    private var handles: some View {
        GeometryReader { space in
            let radius = theme.size(Sizes.tracksHandleRadius)
            ForEach(Array(model.places.indices), id: \.self) { place in
                let at = model.handle(place), color = behind.mark(model.options.tone), isHeld = model.mark(at: place) == true
                Circle().fill((isHeld ? color : behind.color).color).overlay { Circle().strokeBorder(color.color, lineWidth: theme.px(4, tiny: 1)) }
                    .frame(width: 2 * radius, height: 2 * radius)
                    .dim(model, unless: model.canUse(place))
                    .stop(model, place, SkinShape(corners: .percent(50, most: .infinity)))
                    .position(x: at.x * space.size.width, y: (1 - at.y) * space.size.height)
            }
        }
        .allowsHitTesting(false)
    }

    /// One that has no room, and all are letters: A D S R.
    private func names(_ spans: [EnvelopeShape.Span], _ side: Double) -> some View {
        let names = model.names, whole = zip(names, spans).allSatisfy { theme.wide($0) + theme.px(8) <= ($1.toX - $1.fromX) * size.width }
        return ZStack(alignment: .leading) {
            Line(" ", .small, 0).hidden()
            ForEach(Array((whole ? names : model.letters).enumerated()), id: \.offset) { index, name in
                let isHere = index == model.stageInView
                Line(name, .small, isHere ? behind.text : behind.muted).fixedSize().dim(model, unless: model.canChange(stage: index)).frame(width: 0)
                    .offset(x: (spans[index].fromX + spans[index].toX) / 2 * size.width)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, side)
        .padding(.top, theme.px(8))
        .accessibilityHidden(true)
    }
}

struct WaveformFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var size = CGSize.zero
    @State private var held: Int?
    let model: WaveformModel

    var body: some View {
        let options = model.options, side = theme.px(10, tiny: 2), high = options.height > 0 ? Double(options.height) : theme.size(Sizes.chartPicture)
        VStack(spacing: 0) {
            if !model.label.isEmpty || model.stops > 0 { TrackHead(label: model.label, value: model.aside, strong: model.seenInHand != nil) }
            picture
                .overlay { if model.drawn.isEmpty { Line(ArxWords.noPoints, .small, behind.muted) } }
                .overlay { grips }
                .parts(model) { index in UnitPoint(x: share(index), y: 0.5) }
                .onGeometryChange(for: CGSize.self) { $0.size } action: { size = $0 }
                .padding(.horizontal, side)
                .contentShape(Rectangle())
                .onTapGesture(coordinateSpace: .local) { at in if let mark = nearest(at.x - side) { model.stage?.tap(model, stop: mark) } else { model.stage?.tapBeside() } }
                .dragged(takes: { $0.isSideways && nearest($0.start.x - side, most: theme.px(48, tiny: 10)) != nil }) { drag in
                    if held == nil { held = nearest(drag.start.x - side) }
                    guard let held, size.width > 0 else { return }
                    let from = model.dragStart ?? share(held)
                    model.dragStart = from
                    model.drag(held, to: from + drag.way.width / size.width)
                } ended: { _ in
                    (held, model.dragStart) = (nil, nil)
                    model.dragEnded()
                }
                .frame(height: high)
        }
        .leftToRight()
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.reads))
    }

    private func share(_ index: Int) -> Double { model.pieces.indices.contains(index) ? clamp(0, model.share(of: model.pieces[index].value ?? 0), 1) : 0 }
    private func nearest(_ x: Double, most: Double = .infinity) -> Int? {
        func far(_ mark: Int) -> Double { abs(share(mark) * size.width - x) - (model.markedStop == mark ? theme.px(8) : 0) }
        return model.pieces.indices.min { far($0) < far($1) }.flatMap { far($0) <= most ? $0 : nil }
    }

    private var picture: some View {
        let options = model.options, length = model.length, zoom = model.zoom, from = model.viewStart / length, hand = model.seenInHand, head = options.playhead.flatMap { $0.isFinite ? model.share(of: clamp(0, $0, length)) : nil }
        let (start, end) = (model.mark("start"), model.mark("end")), (loopFrom, loopTo) = (model.mark("loop_from"), model.mark("loop_to")), samples = model.drawn
        let marks = zip(model.marks, model.pieces).map { (name: $0, at: model.share(of: $1.value ?? 0)) }, tone = options.tone, share: (Double) -> Double = { clamp(0, ($0 / length - from) * zoom, 1) }
        let loop = loopFrom.flatMap { from in loopTo.map { share(from)...max(share(from), share($0)) } }
        return Canvas { [theme, behind] context, size in
            let each = theme.px(2, tiny: 1), line = theme.px(3, tiny: 1), thick = theme.px(3, tiny: 1), half = (size.height - line) / 2 - (theme.tiny ? 0 : 4), flag = theme.px(11, tiny: 2)
            if let loop, !theme.oneBit { context.fill(Path(CGRect(x: loop.lowerBound * size.width, y: 0, width: (loop.upperBound - loop.lowerBound) * size.width, height: size.height)), with: .color(behind.area(tone).color)) }
            context.line(CGPoint(x: 0, y: size.height / 2), CGPoint(x: size.width, y: size.height / 2), 1, behind.dividingLine)
            let count = max(0, Int(size.width / each)), columns = Samples.columns(samples, from: from, to: from + 1 / zoom, count: count)
            context.columns(columns, each: each, line: line) { size.height / 2 - clamp(-1, $0, 1) * half } color: { index in
                let place = (from + Double(index) * each / size.width / zoom) * length, isPlayed = start.map { place >= $0 } ?? true && end.map { place < $0 } ?? true
                return isPlayed ? behind.mark(tone) : theme.oneBit && index % 2 == 1 ? nil : behind.outline
            }
            for (index, mark) in marks.enumerated() where (-0.01...1.01).contains(mark.at) {
                let isLoop = mark.name.hasPrefix("loop"), opens = mark.name == "start" || mark.name == "loop_from", x = mark.at * size.width, color = index == hand ? behind.focus : isLoop ? behind.mark(.warning) : behind.text
                context.line(CGPoint(x: x, y: 0), CGPoint(x: x, y: size.height), thick, color)
                // It shows to which side it opens
                var path = Path()
                path.move(to: CGPoint(x: x, y: isLoop ? size.height - flag : flag))
                path.addLine(to: CGPoint(x: x, y: isLoop ? size.height : 0))
                path.addLine(to: CGPoint(x: opens ? x + flag : x - flag, y: isLoop ? size.height : 0))
                path.closeSubpath()
                context.fill(path, with: .color(color.color))
            }
            if let head, (0...1).contains(head) { context.line(CGPoint(x: head * size.width, y: 0), CGPoint(x: head * size.width, y: size.height), thick, behind.mark(.danger)) }
        }
        .accessibilityHidden(true)
    }

    private var grips: some View {
        GeometryReader { space in
            ForEach(Array(model.pieces.indices), id: \.self) { index in
                Color.clear.frame(width: theme.px(18, tiny: 5), height: space.size.height).stop(model, index, theme.shape(most: 6)).position(x: share(index) * space.size.width, y: space.size.height / 2)
            }
        }
        .allowsHitTesting(false)
    }
}

struct ScopeFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: ScopeModel

    var body: some View {
        let options = model.options, samples = model.shown
        VStack(spacing: 0) {
            if !model.label.isEmpty { TrackHead(label: model.label, value: "", strong: false) }
            Canvas { [theme, behind] context, size in
                let each = theme.px(2, tiny: 1), line = theme.px(4, tiny: 1), room = size.height - line - 2, wide = theme.px(1, tiny: 1)
                if theme.tiny || theme.oneBit {
                    context.stroke(Path(CGRect(origin: .zero, size: size).insetBy(dx: 0.5, dy: 0.5)), with: .color(behind.dividingLine.color), lineWidth: 1)
                } else {
                    for index in 0...8 { let x = (size.width - 1) * Double(index) / 8 + 0.5; context.line(CGPoint(x: x, y: 0), CGPoint(x: x, y: size.height), wide, behind.dividingLine) }
                    for index in 0...4 { let y = (size.height - 1) * Double(index) / 4 + 0.5; context.line(CGPoint(x: 0, y: y), CGPoint(x: size.width, y: y), wide, behind.dividingLine) }
                }
                context.columns(Samples.columns(samples, count: max(0, Int(size.width / each))), each: each, line: line) { value in
                    size.height - 1 - line / 2 - Series.share(of: value, options.min, options.max) * room
                } color: { _ in behind.mark(options.tone) }
            }
            .overlay { if options.samples.isEmpty { Line(ArxWords.noPoints, .small, behind.muted) } }
            .frame(height: options.height > 0 ? Double(options.height) : theme.size(Sizes.chartPicture))
            .leftToRight()
        }
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.reads))
    }
}

struct SpectrumFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: SpectrumModel

    var body: some View {
        let options = model.options, ends = model.ends, way = Way(min: ends.low, max: ends.high, step: 1, scale: .log), tens = (1...12).map { pow(10, Double($0)) }.filter { $0 >= ends.low * 0.999 && $0 <= ends.high * 1.001 }
        VStack(spacing: 0) {
            if !model.label.isEmpty { TrackHead(label: model.label, value: "", strong: false) }
            Canvas { [theme, behind] context, size in
                let each = theme.px(3, tiny: 1), line = theme.px(3, tiny: 1), count = max(0, Int(size.width / each)), below = theme.tiny ? 0 : theme.fontSize(.small) + theme.px(9), high = size.height - below
                func points(_ levels: [Double]) -> [CGPoint] {
                    SpectrumShape.columns(levels, even: options.even, low: ends.low, high: ends.high, count: count).enumerated().map { index, one in
                        CGPoint(x: (Double(index) + 0.5) * each, y: high - 1 - Series.share(of: one.high, options.min, options.max) * (high - line - 1))
                    }
                }
                let top = points(options.levels.map { $0.isFinite ? $0 : options.min }), peaks = points(options.peaks.map { $0.isFinite ? $0 : options.min })
                if !theme.oneBit { context.area(below: top, to: high, behind.area(options.tone)) }
                for ten in tens { let x = way.share(of: ten) * (size.width - 1) + 0.5; context.line(CGPoint(x: x, y: 0), CGPoint(x: x, y: high), 1, behind.dividingLine) }
                context.line(CGPoint(x: 0, y: high - 1), CGPoint(x: size.width, y: high - 1), 1, behind.dividingLine)
                context.drawn(top, line, behind.mark(options.tone))
                context.drawn(peaks, max(1, line / 2), behind.muted, dash: theme.oneBit ? [2, 4] : [])
                guard !theme.tiny else { return }
                var end = -10.0
                for ten in tens {
                    let words = ten < 1000 ? Words.number(ten, step: 1) : Words.number(ten / 1000, step: 1) + "k", wide = theme.wide(words), left = clamp(0, way.share(of: ten) * size.width - wide / 2, max(0, size.width - wide))
                    guard left > end + 8 else { continue }
                    end = left + wide
                    context.draw(Text(verbatim: words).font(theme.font(.small)).foregroundStyle(behind.muted.color), at: CGPoint(x: left + wide / 2, y: size.height), anchor: .bottom)
                }
            }
            .overlay { if options.levels.isEmpty { Line(ArxWords.noPoints, .small, behind.muted) } }
            .frame(height: (options.height > 0 ? Double(options.height) : theme.size(Sizes.chartPicture)) + (theme.tiny ? 0 : theme.fontSize(.small) + theme.px(9)))
            .leftToRight()
        }
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.reads))
    }
}
