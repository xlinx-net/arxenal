import ArxenalMath
import SwiftUI

// Days of the week, and a date on wheels

struct WeekdaysFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var wide = 0.0
    let model: WeekdaysModel

    var body: some View {
        let gap = theme.px(3, tiny: 1), each = min(theme.tiny ? 13 : theme.control(.medium), max(1, (wide > 0 ? wide : theme.metrics.column) / 7 - 2 * gap)), shape = theme.shape()
        VStack(alignment: .leading, spacing: 0) {
            if !model.label.isEmpty { Line(model.label, .text, behind.text).padding(.leading, theme.px(4, tiny: 0)).frame(minHeight: theme.size(Sizes.sliderHead)) }
            HStack(spacing: 0) {
                ForEach(0..<7, id: \.self) { place in
                    let isOn = model.isOn(at: place)
                    StopButton(model: model, stop: place, label: model.name(at: place)) { pressed in
                        let look = look(isOn, pressed)
                        Line(model.letter(at: place), theme.tiny || each < theme.px(38) ? .small : .text, look.ink).frame(width: each, height: each).box(look, shape)
                    }
                    .dim(model, unless: model.canUse(place))
                    .speaks(of: model.affordances[place])
                    .stop(model, place, shape)
                    .accessibilityAddTraits(isOn ? [.isToggle, .isSelected] : .isToggle)
                    .frame(maxWidth: .infinity)
                }
            }
            .onGeometryChange(for: Double.self) { $0.size.width } action: { wide = $0 }
        }
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label))
    }

    private func look(_ isOn: Bool, _ pressed: Bool) -> Look {
        var look = theme.controlLook(isOn ? .solid : theme.oneBit ? .outline : .soft, isOn ? .primary : .neutral, pressed: pressed, disabled: !model.isEnabled, behind: behind)
        look.deep = false
        return look
    }
}

/// Things beside each other that have a share of the width each.
struct ShareLayout: Layout {
    var shares: [Double]
    var gap: Double

    private func widths(_ width: Double) -> [Double] {
        let room = max(0, width - gap * Double(max(0, shares.count - 1))), all = max(0.001, shares.reduce(0, +))
        return shares.map { room * $0 / all }
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.width.flatMap { $0.isFinite ? $0 : nil } ?? subviews.map { $0.sizeThatFits(.unspecified).width }.reduce(0, +)
        return CGSize(width: width, height: zip(subviews, widths(width)).map { $0.sizeThatFits(ProposedViewSize(width: $1, height: nil)).height }.max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX
        for (one, wide) in zip(subviews, widths(bounds.width)) {
            one.place(at: CGPoint(x: x, y: bounds.minY), proposal: ProposedViewSize(width: wide, height: bounds.height))
            x += wide + gap
        }
    }
}

struct DatePickerFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    /// How wide the names of the months are, and how much room they have.
    @State private var needs = 0.0
    @State private var has = 0.0
    let model: DatePickerModel

    var body: some View {
        let shown = model.shown
        VStack(alignment: .leading, spacing: theme.px(10, tiny: 0)) {
            if !model.label.isEmpty {
                HStack(spacing: theme.px(8, tiny: 2)) {
                    Line(model.label, .text, behind.text)
                    if !model.there.hasOne {        // As across from the label of a field
                        Spacer(minLength: 0)
                        Line(model.there.aside, .small, behind.muted).minimumScaleFactor(0.7).layoutPriority(1)
                    }
                }
                .padding(.horizontal, theme.px(4, tiny: 0)).frame(minHeight: theme.size(Sizes.sliderHead))
            }
            VStack(spacing: 0) {
                ShareLayout(shares: shown.map { theme.tiny ? 1 : $0.part == .month ? 57 : $0.part == .day ? 17 : 26 }, gap: theme.px(8, tiny: 2)) {
                    ForEach(shown, id: \.part) { part, wheel in
                        ComponentFrame(model: wheel, content: nil).onGeometryChange(for: Double.self) { $0.size.width } action: { if part == .month { has = $0 } }
                    }
                }
                if model.allowsEmpty { NoneRoom(place: model.nonePlace, saysNone: model.isEmpty && model.label.isEmpty).frame(height: theme.px(48, tiny: 13)) }
            }
        }
        .background(alignment: .topLeading) {       // As wide as they would be
            ZStack { ForEach(model.monthNames, id: \.self) { Line($0, .title, 0) } }.fixedSize().hidden().onGeometryChange(for: Double.self) { $0.size.width } action: { needs = $0 }
                .frame(width: 0, height: 0, alignment: .topLeading).accessibilityHidden(true)
        }
        .onChange(of: theme.tiny || (has > 0 && needs > has), initial: true) { _, short in model.shortenMonths(short) }
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label))
    }
}
