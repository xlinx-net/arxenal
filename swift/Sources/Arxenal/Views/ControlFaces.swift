import SwiftUI

struct ButtonFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: Component
    let words: String
    let icon: ArxIcon?
    let variant: Variant
    let tone: Tone
    let size: ArxSize
    let loading: Bool
    /// Left out, it is that of the component.
    var width: ArxWidth?
    var stop = 0

    var body: some View {
        let high = theme.control(size)
        StopButton(model: model, stop: stop, label: model.label) { pressed in
            let look = theme.controlLook(variant, tone, pressed: pressed, disabled: !model.isEnabled, behind: behind)
            ZStack {
                HStack(spacing: theme.px(10, tiny: 3)) {
                    if let icon { IconView(icon, theme.icon(size), look.ink) }
                    if !words.isEmpty { Line(words, size == .small ? .small : .text, look.ink) }
                }
                .opacity(loading ? 0 : 1)
                if loading { SpinnerDrawing(size: theme.icon(size), color: look.ink) }
            }
            .padding(.horizontal, words.isEmpty ? 0 : theme.tiny ? 4 : high * 0.4)
            .frame(minWidth: words.isEmpty ? high : high * 1.5, minHeight: high)
            .width(width ?? model.width)
            .box(look, theme.shape())
        }
        .stop(model, stop, theme.shape())
        .accessibilityValue(Text(verbatim: loading ? ArxWords.busy : ""))
    }
}

struct SegmentedFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @Namespace private var place
    let model: SegmentedModel

    var body: some View {
        let colors = theme.colors, open = theme.oneBit || theme.skin.surface == .hairline, pad = theme.segmentEdge
        let high = theme.control(model.options.size)
        EqualWidths(fills: model.width != .natural) {
            ForEach(Array(model.choices.enumerated()), id: \.offset) { index, choice in
                let on = index == model.chosen
                StopButton(model: model, stop: index, label: choice.label.isEmpty ? choice.id : choice.label) { pressed in
                    let ink = on ? colors.primary.on : pressed ? colors.raised.on : (open ? behind : theme.on(colors.raised.color)).muted
                    Roomy(beside: theme.tiny ? 6 : high * 0.6, least: theme.segmentSpare) {
                        HStack(spacing: theme.segmentIconGap) {
                            if let icon = choice.icon { IconView(icon, theme.icon(.small), ink) }
                            if !choice.label.isEmpty { Line(choice.label, .small, ink) }
                        }
                    }
                    .frame(maxWidth: .infinity, minHeight: high - 2 * pad)
                    .background {
                        if on {
                            Color.clear.box(solid, theme.shape()).matchedGeometryEffect(id: "chosen", in: place)
                        }
                    }
                }
                .stop(model, index, theme.shape())
                .accessibilityAddTraits(on ? .isSelected : [])
            }
        }
        .padding(pad)
        .width(model.width)
        .background {
            theme.shape().fill(open ? .clear : colors.raised.color.color)
                .overlay { if theme.lines { theme.shape().strokeBorder(colors.outline.color, lineWidth: theme.stroke) } }
        }
        .animation(theme.motion(.quick), value: model.chosen)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label))
    }

    private var solid: Look {
        var look = theme.controlLook(.solid, .primary, behind: theme.on(theme.colors.raised.color))
        look.deep = false
        return look
    }
}

/// Things beside each other, each as wide as it is by itself. What is left of a width goes to all of them alike.
struct OwnWidths: Layout {
    /// Nothing: only as wide as they are.
    var least: Double?

    private func widths(_ subviews: Subviews) -> [Double] {
        let own = subviews.map { Double($0.sizeThatFits(.unspecified).width).rounded(.up) }, all = own.reduce(0, +)
        guard let least, least > all, !own.isEmpty else { return own }
        return own.map { $0 + (least - all) / Double(own.count) }
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        CGSize(width: widths(subviews).reduce(0, +), height: subviews.map { $0.sizeThatFits(.unspecified).height }.max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX
        for (one, wide) in zip(subviews, widths(subviews)) {
            one.place(at: CGPoint(x: x, y: bounds.minY), proposal: ProposedViewSize(width: wide, height: bounds.height))
            x += wide
        }
    }
}

/// Something with room at its sides, of which less is left where it needs that itself. Both are for the two sides together.
struct Roomy: Layout {
    let beside: Double
    let least: Double

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard let one = subviews.first else { return .zero }
        let has = one.sizeThatFits(ProposedViewSize(width: proposal.width.map { max(0, $0 - least) }, height: proposal.height))
        return CGSize(width: max(has.width + least, min(has.width + beside, proposal.width ?? .infinity)), height: has.height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        subviews.first?.place(at: CGPoint(x: bounds.midX, y: bounds.midY), anchor: .center, proposal: ProposedViewSize(width: max(0, bounds.width - least), height: bounds.height))
    }
}

/// Things beside each other, all as wide as the widest.
struct EqualWidths: Layout {
    var fills = false

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let sizes = subviews.map { $0.sizeThatFits(.unspecified) }
        let wanted = (sizes.map(\.width).max() ?? 0) * Double(subviews.count)
        let given = proposal.width.flatMap { $0.isFinite ? $0 : nil } ?? wanted
        return CGSize(width: fills ? given : min(given, wanted), height: sizes.map(\.height).max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for (index, one) in subviews.enumerated() {
            let part = shared(bounds.width, subviews.count, index)
            one.place(at: CGPoint(x: bounds.minX + part.lowerBound, y: bounds.minY), proposal: ProposedViewSize(width: part.upperBound - part.lowerBound, height: bounds.height))
        }
    }
}

struct RadioFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: RadioModel

    var body: some View {
        let colors = theme.colors, size = theme.size(Sizes.markSide)
        VStack(alignment: .leading, spacing: theme.px(4, tiny: 0)) {
            ForEach(Array(model.choices.enumerated()), id: \.offset) { index, choice in
                let on = index == model.chosen
                let line = on ? behind.mark(.primary) : behind.outline
                StopButton(model: model, stop: index, label: choice.label) { pressed in
                    HStack(spacing: theme.wordsGap) {
                        Circle().strokeBorder(line.color, lineWidth: theme.tiny ? 1 : max(1.5, theme.stroke))
                            .overlay { Circle().fill(line.color).padding(size / 4).scaleEffect(on ? 1 : 0.01).opacity(on ? 1 : 0) }
                            .frame(width: size, height: size)
                        Line(choice.label, .text, colors.background.on)
                    }
                    .padding(.horizontal, theme.radioPad)
                    .frame(minHeight: theme.control(.medium) - theme.px(4))
                    .width(model.width == .natural ? .natural : .fill, .leading)
                    .background { if pressed { theme.shape(most: 20).fill(behind.lightlyPressed.color) } }
                }
                .stop(model, index, theme.shape(most: 20))
                .accessibilityAddTraits(on ? .isSelected : [])
            }
        }
        .width(model.width, .leading)
        .animation(theme.motion(.quick), value: model.chosen)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label))
    }
}

/// The switch itself, also at the end of rows.
struct SwitchDrawing: View {
    @Environment(\.arxTheme) private var theme
    let on: Bool
    let pressed: Bool

    var body: some View {
        let wide = theme.size(Sizes.switchWidth), high = theme.size(Sizes.switchHeight), shape = theme.shape()
        let colors = on ? theme.skin.anywhere.switchOn : theme.skin.anywhere.switchOff
        if theme.oneBit {
            Rectangle().fill((colors.fill ?? theme.colors.background.color).color)
                .overlay { Rectangle().strokeBorder((colors.line ?? colors.fill ?? colors.ink).color, lineWidth: theme.stroke) }
                .overlay(alignment: on ? .trailing : .leading) {
                    Rectangle().fill(colors.ink.color).padding(2 * theme.stroke).frame(width: wide / 2)
                }
                .frame(width: wide, height: high)
        } else {
            let pad = max(theme.tiny ? 1 : 2, high / 9) + (pressed ? 1 : 0), tall = high - 2 * pad, round = theme.skin.controlRound >= 30
            shape.fill(colors.fill?.color ?? .clear)
                .overlay { if let line = colors.line { shape.strokeBorder(line.color, lineWidth: theme.stroke) } }
                .overlay(alignment: on ? .trailing : .leading) {
                    SkinShape(corners: round ? .circle : .fixed(theme.controlRadius(tall)))
                        .fill(colors.ink.color)
                        .frame(width: round ? tall : tall * 0.75, height: tall)
                        .padding(pad)
                }
                .frame(width: wide, height: high)
        }
    }
}

struct ToggleFace: View {
    @Environment(\.arxTheme) private var theme
    let model: ToggleModel

    var body: some View {
        let words = model.options.showsLabel && !model.label.isEmpty
        StopButton(model: model, label: model.label) { pressed in
            HStack(spacing: theme.wordsGap) {
                if words {
                    Line(model.label, .text, theme.colors.background.on)
                    if model.width != .natural { Spacer(minLength: 0) }
                }
                if model.isKnown { SwitchDrawing(on: model.isOn, pressed: pressed) } else { UnknownSwitch() }
            }
            .padding(.horizontal, words ? theme.px(18, tiny: 0) : 0)
            .frame(minHeight: words ? (theme.tiny ? theme.control(.medium) : max(theme.size(Sizes.switchHeight), theme.control(.small))) : nil)
            .width(words ? model.width : .natural)
        }
        .stop(model, 0, theme.shape())
        .animation(model.isKnown ? theme.motion(.quick) : nil, value: model.isOn)
        .modifier(SaysWhichWay(model: model))
    }
}

/// A switch that nobody knows anything about: what moves on it would say how it is.
private struct UnknownSwitch: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind

    var body: some View {
        theme.shape().strokeBorder((theme.oneBit ? 0xFFFFFF : behind.outline).color, lineWidth: theme.tiny ? 1 : max(1, theme.stroke))
            .frame(width: theme.size(Sizes.switchWidth), height: theme.size(Sizes.switchHeight))
            .overlay { Line(unknownText, .small, behind.muted).minimumScaleFactor(0.5) }
    }
}

/// A switch to others, or that nobody knows how it is. The system has a word for a state between the two, and that means something else.
private struct SaysWhichWay: ViewModifier {
    let model: ToggleModel

    func body(content: Content) -> some View {
        if model.isKnown {
            content.toggles(model.label, model.isOn, model)
        } else {
            content.accessibilityElement(children: .ignore).accessibilityLabel(Text(verbatim: model.called(.toggle))).accessibilityValue(Text(verbatim: ArxWords.notKnown))
        }
    }
}

extension View {
    /// Says to others that it is a switch.
    func toggles(_ label: String, _ on: Bool, _ model: Component) -> some View {
        accessibilityRepresentation {
            Toggle(isOn: Binding(get: { on }, set: { if $0 != on { model.stage?.tap(model) } })) { Text(verbatim: label) }
        }
    }

    /// What VoiceOver finds in it, over as much of it as it has parts: beside each other, or below each other. Otherwise they are where the system puts them, which can be beyond
    /// the screen.
    func speaksInParts(beside: Bool = true, @ViewBuilder _ parts: () -> some View) -> some View { modifier(PartsOfIt(beside: beside, parts: parts())) }

    /// Says to others that it is a value that can go up and down.
    func adjusts(_ label: String, _ value: String, _ change: @escaping @MainActor (Int) -> Void) -> some View {
        accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: label))
            .accessibilityValue(Text(verbatim: value))
            .accessibilityAdjustableAction { direction in
                switch direction {
                case .increment: change(1)
                case .decrement: change(-1)
                @unknown default: break
                }
            }
    }
}

private struct PartsOfIt<Parts: View>: ViewModifier {
    @State private var size = CGSize.zero
    let beside: Bool
    let parts: Parts

    func body(content: Content) -> some View {
        let layout = beside ? AnyLayout(HStackLayout(spacing: 0)) : AnyLayout(VStackLayout(spacing: 0))
        content
            .onGeometryChange(for: CGSize.self) { $0.size } action: { size = $0 }
            .accessibilityChildren { layout { parts }.frame(width: size.width, height: size.height) }
    }
}

struct CheckboxFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: CheckboxModel

    var body: some View {
        let colors = theme.colors, size = theme.size(Sizes.markSide)
        let shape = SkinShape(corners: .percent(min(60, theme.skin.controlRound), most: .infinity))
        StopButton(model: model, label: model.label) { pressed in
            HStack(spacing: theme.wordsGap) {
                ZStack {
                    if model.isOn {
                        shape.fill(colors.primary.color.color)
                        IconView(.check, size * 0.9, colors.primary.on, heavy: true)
                    } else {
                        shape.strokeBorder(behind.outline.color, lineWidth: theme.tiny ? 1 : max(1.5, theme.stroke))
                        if pressed { Rectangle().fill(colors.outline.color).padding(size / 4) }
                    }
                }
                .frame(width: size, height: size)
                if !model.label.isEmpty { Line(model.label, .text, colors.background.on) }
            }
            .padding(.horizontal, theme.px(8, tiny: 0))
            .frame(minHeight: theme.control(theme.tiny ? .medium : .small))
            .width(model.width, .leading)
        }
        .stop(model, 0, theme.shape())
        .animation(theme.motion(.quick), value: model.isOn)
        .toggles(model.label, model.isOn, model)
    }
}

struct ChipFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: ChipModel

    var body: some View {
        let high = theme.control(.small)
        StopButton(model: model, label: model.label) { pressed in
            let look = theme.controlLook(model.isOn ? .solid : theme.oneBit ? .outline : .soft, model.isOn ? .primary : .neutral,
                                         pressed: pressed, disabled: !model.isEnabled, behind: behind)
            HStack(spacing: theme.px(10, tiny: 3)) {
                if let icon = model.options.icon { IconView(icon, theme.icon(.small), look.ink) }
                Line(model.label, .small, look.ink)
            }
            .padding(.horizontal, theme.tiny ? 3 : high * 0.4)
            .frame(minHeight: high)
            .width(model.width)
            .box(look, theme.shape())
        }
        .stop(model, 0, theme.shape())
        .animation(theme.motion(.quick), value: model.isOn)
        .toggles(model.label, model.isOn, model)
    }
}
