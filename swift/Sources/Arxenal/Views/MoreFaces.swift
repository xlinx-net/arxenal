import ArxenalMath
import SwiftUI

// MARK: - More to show

struct QrCodeFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @Environment(\.displayScale) private var pixels
    let model: QrCodeModel

    var body: some View {
        let given = Double(model.options.size), side = given > 0 ? given : theme.px(240, tiny: min(62, theme.metrics.size.height - 2))
        VStack(spacing: theme.px(12)) {
            // Dark on light in every skin, as many readers need it so
            RoundedRectangle(cornerRadius: theme.tiny ? 0 : min(theme.cardRadius, side / 16)).fill(.white)
                .overlay {
                    if let code = model.code {
                        Canvas { [code, pixels] context, size in Self.draw(context, size, code, pixels) }
                    } else {
                        Text(verbatim: Reason.words("too_long")).font(theme.font(.small)).foregroundStyle(.black).multilineTextAlignment(.center).padding(theme.px(8, tiny: 2))
                    }
                }
                .frame(width: side, height: side)
            if !model.label.isEmpty, !theme.tiny { Line(model.label, .small, behind.muted) }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.reads))
        .accessibilityAddTraits(.isImage)
    }

    /// Each dot is a whole number of pixels, or the edges blur.
    private static func draw(_ context: GraphicsContext, _ size: CGSize, _ code: QRCode, _ pixels: Double) {
        let across = Double(code.size), all = size.width * pixels, each = max(1, (all / (across + 8)).rounded(.down)), from = ((all - each * across) / 2).rounded(.down)
        var dark = Path()
        for y in 0..<code.size {
            var x = 0
            while x < code.size {           // Dark ones beside each other in one go
                var run = 0
                while code[x + run, y] { run += 1 }
                if run > 0 {
                    dark.addRect(CGRect(x: (from + Double(x) * each) / pixels, y: (from + Double(y) * each) / pixels, width: Double(run) * each / pixels, height: each / pixels))
                }
                x += run + 1
            }
        }
        context.fill(dark, with: .color(.black), style: FillStyle(antialiased: false))
    }
}

/// The label over a box, as large as others' heads.
private struct BoxLabel: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let label: String

    var body: some View {
        if !label.isEmpty { Line(label, .text, behind.text).frame(maxWidth: .infinity, minHeight: theme.size(Sizes.sliderHead), alignment: .leading) }
    }
}

struct LogViewFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: any LogDrawing

    var body: some View {
        var look = theme.cardLook(on: behind)
        look.deep = false
        let pitch = theme.fontSize(.small) * (theme.tiny ? 1.1 : 1.3), ground = look.filled ? theme.on(look.fill) : behind, pad = theme.size(Sizes.linesPad), last = model.last
        let first = max(0, last - model.rows + 1)
        return VStack(spacing: 0) {
            BoxLabel(label: model.label)
            VStack(alignment: .leading, spacing: 0) {
                ForEach(0..<model.rows, id: \.self) { row in
                    let index = first + row, isThere = model.lines.indices.contains(index)
                    Line(isThere ? model.lines[index] : "", .small, index == model.count - 1 ? look.ink : ground.muted)
                        .frame(maxWidth: .infinity, minHeight: pitch, maxHeight: pitch, alignment: .leading)
                }
            }
            .overlay { if model.count == 0 { Line(ArxWords.noPoints, .small, ground.muted) } }
            .padding(pad)
            .box(look, theme.cardShape)
            .contentShape(Rectangle())
            .onTapGesture { model.stage?.tap(model) }
            .pulls(model.stage, pitch: pitch) { model.pull.pulled(model, by: $0, ends: nil) } dropped: { model.pull.dropped(model, meant: $0) { model.turned($0) } }
            .overlay(alignment: .bottomTrailing) { if model.unseen > 0 { badge(ground).padding(theme.px(10, tiny: 1)) } }
            .stop(model, 0, theme.cardShape)
        }
        .width(model.width == .natural ? .fill : model.width)
        .adjusts(model.affordances[0].label, ArxWords.sentences(model.seen)) { by in model.byHand { model.turned(by) } }
        .accessibilityAction { model.byHand { model.toEnd() } }
    }

    /// How many are new. A tap on it goes there.
    private func badge(_ ground: Ground) -> some View {
        var look = theme.controlLook(.solid, .primary, behind: ground)
        look.deep = false
        look.shines = false
        return HStack(spacing: theme.px(6)) {
            if !theme.tiny { IconView(.chevronDown, theme.icon(.small) * 0.8, look.ink, heavy: true) }
            Line(model.unseenWords, .small, look.ink)
        }
        .padding(.horizontal, theme.px(12, tiny: 3))
        .padding(.vertical, theme.px(5, tiny: 1))
        .box(look, theme.shape())
        .onTap(of: model, "new") { _ in
            model.tapHolds { model.byHand { model.toEnd() } }
        }
    }
}

struct KeyValuesFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: KeyValuesModel

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            if !model.label.isEmpty { Line(model.label, .text, behind.text).padding(.bottom, theme.px(10, tiny: 2)).accessibilityAddTraits(.isHeader) }
            ForEach(model.rows, id: \.id) { row in
                // What has no room beside its name goes below it
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: theme.wordsGap) {
                        Line(row.label, .small, behind.muted).fixedSize()
                        Spacer(minLength: 0)
                        Line(row.value, .small, behind.text).fixedSize()
                    }
                    VStack(alignment: .leading, spacing: theme.px(4, tiny: 1)) {
                        Line(row.label, .small, behind.muted)
                        WholeValue(text: row.value, color: behind.text)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                .padding(.vertical, theme.px(6, tiny: 1))
                .overlay(alignment: .top) { if row.id != model.rows.first?.id, !theme.tiny { Rectangle().fill(behind.dividingLine.color).frame(height: 1) } }
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(verbatim: KeyValuesModel.words(row)))
            }
        }
        .width(model.width == .natural ? .fill : model.width, .leading)
        .accessibilityElement(children: .contain)
    }
}

struct CodeBlockFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: CodeBlockModel

    /// How high a row is.
    static func line(_ theme: Theme) -> Double { (theme.fontSize(.small) * (theme.tiny ? 1.1 : 1.3)).rounded(.up) }

    var body: some View {
        var look = theme.cardLook(on: behind)
        look.deep = false
        let ground = look.filled ? theme.on(look.fill) : behind, rows = model.options.rows, high = Self.line(theme)
        return VStack(spacing: 0) {
            BoxLabel(label: model.label)
            Group {
                if rows > 0 {
                    ScrolledText(scroller: model.scroller, hasWay: false, saw: { model.scroller.saw(offset: $0, high: $1, room: $2) }) { text(look.ink, ground.muted, high) }
                        .id(model.edition)
                        .frame(height: Double(rows) * high)
                } else {
                    text(look.ink, ground.muted, high)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(theme.size(Sizes.linesPad))
            .box(look, theme.cardShape)
            .environment(\.arxBehind, ground)
            .contentShape(Rectangle())
            .onTapGesture { model.stage?.tap(model) }
            .onlyIf(model.stops > 0) { $0.stop(model, 0, theme.cardShape) }
        }
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.reads))
    }

    private func text(_ ink: ArxRGB, _ muted: ArxRGB, _ high: Double) -> some View {
        let lines = model.lines, size = theme.fontSize(.small) * 0.92, font = Font.system(size: size, design: .monospaced)
        let between = max(0, high - size * 1.193)          // Also a line that goes on in the next row has rows that are as high
        return VStack(alignment: .leading, spacing: 0) {
            ForEach(lines.indices, id: \.self) { index in
                HStack(alignment: .firstTextBaseline, spacing: theme.px(12, tiny: 3)) {
                    if model.options.numbers {
                        ZStack(alignment: .trailing) {
                            Text(verbatim: String(repeating: "0", count: String(lines.count).count)).hidden()
                            Text(verbatim: "\(index + 1)").foregroundStyle(muted.color)
                        }
                    }
                    Text(verbatim: lines[index].isEmpty ? " " : lines[index]).foregroundStyle(ink.color).lineSpacing(between).fixedSize(horizontal: false, vertical: true)
                }
                .font(font)
                .padding(.vertical, between / 2)
            }
        }
    }
}

extension View {
    /// Something done to a view only in some cases. In the others it is another view, which begins anew.
    @ViewBuilder func onlyIf(_ isSo: Bool, _ change: (Self) -> some View) -> some View {
        if isSo { change(self) } else { self }
    }
}

struct BadgeRowFace: View {
    @Environment(\.arxTheme) private var theme
    let model: BadgeRowModel

    var body: some View {
        let align = model.options.align
        FlowLayout(gap: theme.px(10, tiny: 2), align: align == .left ? .leading : align == .right ? .trailing : .center) {
            ForEach(Array(model.shown.enumerated()), id: \.offset) { BadgeFace(options: $1) }
        }
        .width(model.width)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.reads))
    }
}

struct StepProgressFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: StepProgressModel

    var body: some View {
        let steps = model.options.steps, isOver = model.isOver, high = theme.size(Sizes.stepProgressHeight)
        if !steps.isEmpty {
            VStack(spacing: 0) {
                HStack(spacing: theme.metrics.gap) {
                    Line(isOver ? ArxWords.allDone : steps[model.step], .text, behind.text).frame(maxWidth: .infinity, alignment: .leading)
                    if !isOver { Line(theme.tiny ? "\(model.step + 1)/\(steps.count)" : model.stepWords, .small, behind.muted).layoutPriority(1) }
                }
                .frame(minHeight: theme.size(Sizes.sliderHead))
                HStack(spacing: theme.size(Sizes.stepProgressGap)) {
                    ForEach(steps.indices, id: \.self) { index in
                        TrackBar(from: 0, to: clamp(0, Double(model.step) + model.value - Double(index), 1), color: theme.oneBit ? 0xFFFFFF : behind.mark(isOver ? .success : model.options.tone), high: high)
                    }
                }
                .padding(.vertical, theme.px(4, tiny: 1))
            }
            .width(model.width == .natural ? .fill : model.width)
            .animation(theme.motion(.normal), value: Double(model.step) + model.value)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: model.reads))
        }
    }
}
