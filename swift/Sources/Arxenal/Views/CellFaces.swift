import ArxenalMath
import SwiftUI

/// One lit pad. It takes a finger as soon as that comes down, and several fingers take several.
struct LitPad: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var size = CGSize.zero
    let model: any CellDrawing
    let index: Int
    /// What is written in it.
    var label = ""
    /// Without an amount there is no bar, and it is as bright as it gets.
    var hasAmount = true
    var isPale = false
    /// It is only held, and lit by that.
    var isMomentary = false
    /// What the app calls its amount, where that can have a mark.
    var amountPart: String?
    /// Nothing of it can be changed, while what it is in can be.
    var isDim = false

    var body: some View {
        let isHeld = model.isHeld(at: index), held = (hasAmount || isMomentary) && isHeld, hasAmount = hasAmount && !isMomentary, state = state(isHeld)
        let colors = behind.cell(model.tone, own: state.color, on: state.on, amount: hasAmount ? state.amount : 1, skin: theme.skin), shape = theme.shape(most: 14), line = theme.tiny ? 1 : max(1, theme.px(2))
        ZStack {
            shape.fill(colors.fill.color)
            shape.strokeBorder(colors.line.color, lineWidth: line)
            if held { shape.inset(by: line).strokeBorder(colors.ring.color, lineWidth: theme.px(5, tiny: 1)) }
            if hasAmount, !state.isEmpty { AmountBar(amount: state.amount, isTwoSided: model.isTwoSided, colors: colors).padding(theme.px(8, tiny: 1)).frame(maxHeight: .infinity, alignment: .bottom) }
            if !label.isEmpty, !theme.tiny { Line(label, .small, colors.ink).minimumScaleFactor(0.5).padding(.horizontal, theme.px(6)).padding(.bottom, theme.px(10)) }
        }
        .opacity(isPale ? 0.45 : 1)
        .dim(model, unless: !isDim)
        .overlay(alignment: .bottom) {
            if let amountPart, hasAmount, model.mark(ofPart: amountPart) != nil {          // Also while there is none, and as strong where it is dim
                Color.clear.frame(height: theme.px(8, tiny: 2)).marked(model, amountPart, SkinShape(corners: .fixed(theme.skin.controlRound > 0 ? theme.px(4, tiny: 1) : 0)), onLight: state.on)
                    .padding(.vertical, theme.px(3, tiny: 0)).padding(theme.px(8, tiny: 1)).allowsHitTesting(false)
            }
        }
        .onGeometryChange(for: CGSize.self) { $0.size } action: { size = $0 }
        .contentShape(Rectangle())
        .fingers { finger in
            switch finger.phase {
            case .came: model.fingerCame(finger.number, on: index)
            case .moved: break
            case .went: model.fingerWent(finger.number, meant: CGRect(origin: .zero, size: size).insetBy(dx: -8, dy: -8).contains(finger.place))
            case .lost: model.fingerWent(finger.number, meant: false)
            }
        }
        .stop(model, index, shape)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.name(of: index)))
        .accessibilityValue(Text(verbatim: model.words(at: index)))
        .accessibilityAddTraits(state.on ? [.isButton, .isSelected] : .isButton)
        .accessibilityAction { model.stage?.tap(model, stop: index) }
        .modifier(Amounts(isOn: hasAmount) { model.changeByHand(index, by: $0) })
        .animation(theme.motion(.quick), value: state)
    }

    private func state(_ isHeld: Bool) -> CellState {
        var one = model.states.indices.contains(index) ? model.states[index] : CellState()
        if isMomentary { (one.on, one.amount) = (isHeld, 0) }
        return one
    }

    /// For who can't hold it down and turn meanwhile.
    private struct Amounts: ViewModifier {
        let isOn: Bool
        let change: @MainActor (Int) -> Void
        func body(content: Content) -> some View {
            if isOn {
                content.accessibilityAdjustableAction { direction in
                    switch direction {
                    case .increment: change(1)
                    case .decrement: change(-1)
                    @unknown default: break
                    }
                }
            } else {
                content
            }
        }
    }
}

/// How much, as a bar.
struct AmountBar: View {
    @Environment(\.arxTheme) private var theme
    let amount: Double
    let isTwoSided: Bool
    let colors: CellColors

    var body: some View {
        let high = theme.px(8, tiny: 2)
        Canvas { [theme, amount, isTwoSided, colors] context, size in
            let bar = CellModel.bar(amount, twoSided: isTwoSided), y = size.height / 2, round = theme.skin.controlRound >= 30 ? high / 2 : 0
            if !theme.oneBit { context.box(CGRect(x: 0, y: y - high / 2, width: size.width, height: high), round, colors.rest) }
            if amount != 0 {
                let wide = max(theme.px(4, tiny: 1), (bar.upperBound - bar.lowerBound) * size.width)
                context.box(CGRect(x: min(bar.lowerBound * size.width, size.width - wide), y: y - high / 2, width: wide, height: high), round, colors.bar)
            }
            if isTwoSided { context.line(CGPoint(x: size.width / 2, y: 0), CGPoint(x: size.width / 2, y: size.height), max(1, theme.px(2)), colors.bar) }
        }
        .frame(height: high + theme.px(6, tiny: 0))
        .accessibilityHidden(true)
    }
}

struct CellFace: View {
    @Environment(\.arxTheme) private var theme
    let model: CellModel

    var body: some View {
        let options = model.options, side = options.size > 0 ? Double(options.size) : theme.size(Sizes.cellSide), high = options.height > 0 ? Double(options.height) : side
        LitPad(model: model, index: 0, label: model.label, isMomentary: options.momentary, amountPart: "amount", isDim: !model.canUse(0)).frame(width: model.width == .natural ? side : nil, height: high).width(model.width)
    }
}

struct CellGridFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: CellGridModel

    var body: some View {
        let rows = model.rows, columns = model.columns, most = model.options.size > 0 ? Double(model.options.size) : theme.size(Sizes.cellInAGrid), gap = theme.size(Sizes.cellGap), at = model.inView
        let named: ([Choice]) -> Bool = { all in !theme.tiny && all.contains { !$0.label.isEmpty || $0.icon != nil } }
        VStack(spacing: theme.px(4, tiny: 1)) {
            if !model.label.isEmpty {
                TrackHead(label: at.map(model.name) ?? model.label, value: at.map { model.state($0).isEmpty ? ArxWords.cellOff : model.percent($0) } ?? "", strong: model.inHand != nil)
            }
            if model.stops == 0 {
                Line(ArxWords.none, .small, behind.muted)
            } else {
                Grid(horizontalSpacing: gap, verticalSpacing: gap) {
                    if named(columns) {
                        GridRow {
                            if named(rows) { Color.clear.frame(width: 0, height: 0) }
                            ForEach(Array(columns.enumerated()), id: \.element.id) { x, one in Name(one: one, isHere: at.map { $0 % columns.count == x } ?? false).frame(maxWidth: 1.5 * most) }
                        }
                    }
                    ForEach(Array(rows.enumerated()), id: \.element.id) { y, row in
                        GridRow {
                            if named(rows) { Name(one: row, isHere: at.map { $0 / columns.count == y } ?? false).gridColumnAlignment(.trailing) }
                            ForEach(Array(columns.enumerated()), id: \.element.id) { x, _ in
                                LitPad(model: model, index: y * columns.count + x).frame(maxWidth: 1.5 * most).frame(height: most)
                            }
                        }
                    }
                }
            }
        }
        .width(model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label))
    }

    /// What a row or a column is called.
    private struct Name: View {
        @Environment(\.arxTheme) private var theme
        @Environment(\.arxBehind) private var behind
        let one: Choice
        let isHere: Bool

        var body: some View {
            let color = isHere ? behind.text : behind.muted
            Group { if let icon = one.icon { IconView(icon, theme.icon(.small), color) } else { Line(one.label, .small, color).minimumScaleFactor(0.6) } }.accessibilityHidden(true)
        }
    }
}
