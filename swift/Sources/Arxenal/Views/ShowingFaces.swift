import SwiftUI

struct PageFace: View {
    private struct Scrolled: Equatable {
        var offset: Double
        var end: Double
    }

    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var position = ScrollPosition(edge: .top)
    @State private var scrolled = Scrolled(offset: 0, end: 0)
    let model: PageModel
    let content: AnyView?
    /// How high it is as a sheet, for one that doesn't say so itself.
    var height: Double?

    var body: some View {
        let options = model.options, high = height ?? Double(options.height), sheet = high > 0, metrics = theme.metrics
        let ground = theme.on(sheet ? theme.colors.surface.color : theme.colors.background.color)
        ScrollView(.vertical) {
            ColumnLayout(gap: options.gap >= 0 ? Double(options.gap) : metrics.gap) {
                if sheet {
                    Capsule().fill(ground.outlineFaint.color)
                        .frame(width: theme.px(56), height: theme.px(5))
                        .accessibilityHidden(true)
                }
                if !model.title.isEmpty {
                    Line(model.title, theme.tiny ? .small : .title, theme.colors.background.on)
                        .minimumScaleFactor(0.6)
                        .frame(maxWidth: metrics.round ? metrics.freeWidth(theme.px(40), theme.px(70)) : nil, minHeight: theme.tiny ? nil : theme.px(48))
                        .accessibilityAddTraits(.isHeader)
                        .isBeside()
                }
                Inside(model: model, content: content)
            }
            .frame(width: metrics.column)
            .padding(.top, options.centered && model.title.isEmpty ? 0 : sheet ? theme.px(14) : model.title.isEmpty ? (metrics.round ? theme.px(78) : metrics.pad) : theme.px(metrics.round ? 34 : 18))
            .padding(.bottom, options.centered ? (model.title.isEmpty ? 0 : metrics.pad) : metrics.round ? theme.px(130) : metrics.pad)
            .frame(maxWidth: .infinity)
            .frame(minHeight: options.centered ? (sheet ? min(high, metrics.size.height) : metrics.size.height) : nil)
            .onTapBeside(model.stage) { model.stage?.tapBeside() }
        }
        .scrollIndicators(.hidden)
        .scrollPosition($position)
        .scrollBounceBehavior(.basedOnSize)
        .leavesTheCrown(model.stage, offset: { model.offset }, go: { model.drag(to: $0, animated: $1) })
        .onScrollGeometryChange(for: Scrolled.self) { space in
            Scrolled(offset: space.contentOffset.y + space.contentInsets.top,
                     end: max(0, space.contentSize.height + space.contentInsets.top + space.contentInsets.bottom - space.containerSize.height))
        } action: { _, now in
            scrolled = now
            model.offset = now.offset
            model.end = now.end
        }
        .onChange(of: model.request) { _, request in
            guard let request else { return }
            withAnimation(request.animated ? theme.motion(.normal) : nil) { position.scrollTo(y: request.y) }
        }
        .overlay(alignment: .top) { if metrics.round, !sheet, scrolled.offset > 1 { fade(ground.color, .top) } }
        .overlay(alignment: .bottom) { if metrics.round, scrolled.offset < scrolled.end - 1 { fade(ground.color, .bottom) } }
        .environment(\.arxBehind, ground)
        .frame(height: sheet ? min(high, metrics.size.height) : nil)
        .background {
            if sheet {
                // Its lower corners are below the screen
                Color.clear.box(sheetLook, SkinShape(corners: .fixed(theme.skin.cardRadius > 0 ? theme.px(34) : 0))).padding(.bottom, -theme.px(60))
            }
        }
    }

    private var sheetLook: Look {
        var look = theme.cardLook(on: behind)
        look.deep = false
        return look
    }

    /// What scrolls off a round screen would be cut at an angle. It fades instead.
    @ViewBuilder private func fade(_ color: ArxRGB, _ edge: VerticalEdge) -> some View {
        if !theme.oneBit {
            LinearGradient(colors: [color.color, color.color.opacity(0)], startPoint: edge == .top ? .top : .bottom, endPoint: edge == .top ? .bottom : .top)
                .frame(height: theme.px(64)).allowsHitTesting(false)
        }
    }
}

struct BadgeFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let options: BadgeOptions

    var body: some View {
        if options.text.isEmpty {
            Circle().fill(behind.mark(options.tone).color)
                .frame(width: theme.px(16, tiny: 5), height: theme.px(16, tiny: 5)).accessibilityHidden(true)
        } else {
            let high = theme.fontSize(.small) + theme.px(12, tiny: 3)
            Line(options.text, .small, look.ink)
                .padding(.horizontal, theme.px(10, tiny: 3))
                .frame(minWidth: high, minHeight: high)
                .box(look, theme.shape())
        }
    }

    private var look: Look {
        var look = theme.controlLook(options.variant, options.tone, behind: behind)
        look.deep = false
        look.shines = false
        return look
    }
}

struct AvatarFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let options: AvatarOptions
    var across: Double?

    var body: some View {
        let size = across ?? theme.control(options.size), look = behind.avatar(options.tone), ink = look.ink
        let shape = theme.skin.controlRound >= 60 ? theme.circle : theme.shape()
        ZStack {
            if let picture = options.picture {
                Color.clear.overlay { picture.image.resizable().scaledToFill() }.clipShape(shape)
            } else {
                if let fill = look.fill { shape.fill(fill.color) }
                if let line = look.line { shape.strokeBorder(line.color, lineWidth: theme.stroke) }
                if let icon = options.icon {
                    IconView(icon, size * 0.6, ink)
                } else {
                    Text(verbatim: Words.initials(options.name)).font(.system(size: size * 0.38)).foregroundStyle(ink.color).lineLimit(1)
                }
            }
        }
        .frame(width: size, height: size)
        .overlay(alignment: .bottomTrailing) {
            if options.dot {
                Circle().fill(behind.mark(.success).color)
                    .frame(width: size / 4.5, height: size / 4.5)
                    .padding(theme.px(3))
                    .background { Circle().fill(behind.color.color) }
                    .offset(x: theme.px(3), y: theme.px(3))
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: options.name))
        .accessibilityHidden(options.name.isEmpty)
    }
}

struct CardFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: CardModel
    let content: AnyView?

    var body: some View {
        let ground = theme.cardLook(on: behind).fill
        Group {
            if model.stops > 0 {
                StopButton(model: model, label: ArxWords.sentences([model.options.title, model.options.text])) { pressed in card(pressed) }
            } else {
                card(false)
            }
        }
        .environment(\.arxBehind, theme.on(ground))
        .stop(model, 0, theme.cardShape)
    }

    private func card(_ pressed: Bool) -> some View {
        let options = model.options, pad = theme.metrics.pad, holds = model.holds(content)
        let head = !options.title.isEmpty || !options.text.isEmpty || options.icon != nil
        var look = theme.cardLook(on: behind)
        if pressed {
            look.fill = behind.cardPressed
            look.pushed = theme.skin.surface == .chunky
        }
        let ground = theme.on(look.fill)
        return VStack(spacing: 0) {
            if head {
                HStack(alignment: options.text.isEmpty ? .center : .top, spacing: theme.wordsGap) {
                    if let icon = options.icon { IconView(icon, theme.icon(.medium), ground.mark(.primary)) }
                    VStack(alignment: .leading, spacing: theme.px(5)) {
                        if !options.title.isEmpty { Line(options.title, .text, look.ink) }
                        if !options.text.isEmpty {
                            Text(verbatim: options.text).font(theme.font(.small)).foregroundStyle(ground.muted.color)
                                .lineLimit(6).fixedSize(horizontal: false, vertical: true)
                        }
                    }
                    Spacer(minLength: 0)
                }
                .padding(.horizontal, pad)
                .padding(.top, pad)
                .padding(.bottom, holds ? (options.flush ? pad / 2 : theme.wordsGap) : pad)
                .isBeside(model.stops == 0)
            }
            if holds {
                ColumnLayout(gap: options.gap >= 0 ? Double(options.gap) : theme.metrics.gap) { Inside(model: model, content: content) }
                    .padding(.horizontal, options.flush ? 0 : pad)
                    .padding(.top, head || options.flush ? 0 : pad)
                    .padding(.bottom, options.flush ? 0 : pad)
            }
        }
        .frame(minHeight: 2 * pad)
        .width(model.width)
        .background { Color.clear.box(look, theme.cardShape).isBeside(model.stops == 0) }
    }
}

struct RowFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: RowModel

    var body: some View {
        let shape = SkinShape(corners: .percent(theme.skin.controlRound, most: theme.cardRadius))
        if model.stops > 0 {
            let button = StopButton(model: model, label: model.label) { pressed in
                line(pressed)
                    .background { if pressed { shape.fill(behind.rowPressed.color) } }
            }
            .stop(model, 0, shape)
            if model.switches {
                button.toggles(ArxWords.joined([model.label, model.options.detail]), model.isOn, model)
            } else {
                button.accessibilityValue(Text(verbatim: ArxWords.joined([model.options.detail, model.options.value])))
            }
        } else {
            line(false).accessibilityElement(children: .ignore).accessibilityLabel(Text(verbatim: ArxWords.joined([model.label, model.options.detail, model.options.value])))
        }
    }

    private func line(_ pressed: Bool) -> some View {
        let options = model.options, colors = theme.colors, pad = theme.px(18, tiny: 2), muted = behind.muted
        return HStack(spacing: theme.wordsGap) {
            if !options.avatar.isEmpty {
                AvatarFace(options: AvatarOptions(name: options.avatar, tone: options.tone), across: theme.control(.small)).accessibilityHidden(true)
            } else if let icon = options.icon {
                IconView(icon, theme.icon(.medium), behind.mark(options.tone))
            }
            HStack(spacing: theme.wordsGap) {
                RowWords(gap: theme.wordsGap, below: theme.px(3)) {
                    Line(model.label, .text, options.tone == .danger ? behind.text(.danger) : colors.background.on, lines: 2)
                    if !options.value.isEmpty { WholeValue(text: options.value, color: muted).layoutValue(key: RowWords.Which.self, value: .value) }
                    if !options.detail.isEmpty, !theme.tiny {
                        Text(verbatim: options.detail).font(theme.font(.small)).foregroundStyle(muted.color).lineLimit(2).multilineTextAlignment(.leading).layoutValue(key: RowWords.Which.self, value: .detail)
                    }
                }
                switch options.trailing {
                case .none: EmptyView()
                case .switch: SwitchDrawing(on: model.isOn, pressed: pressed).animation(theme.motion(.quick), value: model.isOn)
                case .check:
                    IconView(.check, theme.icon(.small), behind.mark(.primary), heavy: true).opacity(model.isOn ? 1 : 0)
                case .chevron: IconView(.chevronRight, theme.icon(.small), behind.mark(.neutral))
                }
            }
            .padding(.vertical, theme.px(10, tiny: 0))
            .frame(minHeight: theme.control(.medium) + theme.px(4))
            .overlay(alignment: .bottom) {
                // The line to the row below, unless the focus is there
                if model.isFollowed, model.markedStop == nil, !theme.tiny {
                    Rectangle().fill(behind.dividingLine.color).frame(height: 1)
                }
            }
        }
        .padding(.horizontal, pad)
        .width(model.width, .leading)
    }
}

struct SectionFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: SectionModel

    var body: some View {
        let color = behind.muted
        HStack(spacing: theme.wordsGap) {
            Line(theme.label(model.label), .small, color).frame(maxWidth: .infinity, alignment: .leading).accessibilityAddTraits(.isHeader)
            if !model.options.value.isEmpty { Line(model.options.value, .small, color) }
        }
        .padding(.horizontal, theme.px(18, tiny: 2))
        .padding(.top, theme.px(12, tiny: 2))
    }
}

struct DividerFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: DividerModel

    var body: some View {
        let line = Rectangle().fill(theme.colors.outline.color).frame(height: theme.skin.surface == .hairline ? 1 : max(1, theme.px(2)))
        HStack(spacing: theme.wordsGap) {
            line
            if !model.label.isEmpty, !theme.tiny {
                Line(theme.label(model.label), .small, behind.muted).layoutPriority(1)
                line
            }
        }
        .padding(.vertical, theme.px(4, tiny: 2))
        .accessibilityHidden(model.label.isEmpty)
    }
}

struct TextFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: TextModel

    var body: some View {
        let options = model.options, face: Face = options.title ? .title : .text
        Text(verbatim: options.text)
            .font(theme.font(face))
            .foregroundStyle((options.muted ? behind.muted : theme.colors.background.on).color)
            .multilineTextAlignment(options.align.text)
            .lineLimit(options.maxLines > 0 ? options.maxLines : nil)
            .onGeometryChange(for: Double.self) { $0.size.height } action: { [weak model] high in
                model?.lines = max(1, Int((high / (theme.fontSize(face) * 1.19)).rounded()))
            }
            .width(model.width, options.align.frame)
            .accessibilityAddTraits(options.title ? .isHeader : [])
    }
}

struct AlertFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: AlertModel

    var body: some View {
        let options = model.options, pad = theme.metrics.pad * 0.8, colors = behind.alert(options.tone), shape = theme.cardShape
        HStack(alignment: options.text.isEmpty ? .center : .top, spacing: theme.wordsGap) {
            IconView(options.icon ?? .of(options.tone), theme.icon(.medium), colors.box.ink, heavy: true)
            VStack(alignment: .leading, spacing: theme.px(4)) {
                if !options.title.isEmpty { Line(options.title, .text, colors.title) }
                if !options.text.isEmpty {
                    Text(verbatim: options.text).font(theme.font(.small)).lineLimit(6).fixedSize(horizontal: false, vertical: true)
                        .foregroundStyle(colors.text.color)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: ArxWords.sentences([options.title, options.text])))
        }
        .padding(pad)
        .padding(.trailing, options.canClose ? theme.control(.small) - pad / 2 : 0)
        .background { shape.fill(colors.box.fill?.color ?? .clear).overlay { if let line = colors.box.line { shape.strokeBorder(line.color, lineWidth: theme.stroke) } } }
        .overlay(alignment: .topTrailing) {
            if options.canClose {
                StopButton(model: model, label: model.label) { pressed in
                    IconView(.cross, theme.icon(.small), pressed ? colors.title : colors.close)
                        .frame(width: theme.control(.small), height: theme.control(.small))
                }
                .stop(model, 0, theme.shape())
            }
        }
    }
}

struct EmptyFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: EmptyModel

    var body: some View {
        VStack(spacing: theme.px(22, tiny: 4)) {
            words
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(verbatim: model.reads))
            if !model.options.action.isEmpty {
                ButtonFace(model: model, words: model.label, icon: nil, variant: .solid, tone: .primary, size: .medium, loading: false, width: .natural)
            }
        }
        .frame(maxWidth: .infinity)
    }

    private var words: some View {
        let options = model.options
        return VStack(spacing: theme.px(14)) {
            if let icon = options.icon { AvatarFace(options: AvatarOptions(icon: icon, size: .large, tone: .neutral)) }
            Line(options.title, .title, theme.colors.background.on).minimumScaleFactor(0.6)
            if !options.text.isEmpty {
                Text(verbatim: options.text).font(theme.font(.small)).foregroundStyle(behind.muted.color)
                    .multilineTextAlignment(.center).lineLimit(4).padding(.horizontal, theme.px(18))
            }
        }
        .frame(maxWidth: .infinity)
    }
}

struct TimelineFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let moments: [Moment]

    var body: some View {
        let colors = theme.colors, muted = behind.muted, dot = theme.px(16, tiny: 5)
        VStack(spacing: 0) {
            ForEach(Array(moments.enumerated()), id: \.offset) { index, moment in
                let last = index == moments.count - 1
                HStack(alignment: .top, spacing: theme.wordsGap) {
                    VStack(spacing: theme.px(4)) {
                        Group {
                            if moment.done {
                                Circle().fill(behind.mark(moment.tone).color)
                            } else {
                                Circle().strokeBorder(muted.color, lineWidth: max(1, theme.stroke))
                            }
                        }
                        .frame(width: dot, height: dot)
                        .padding(.top, (theme.fontSize(.text) * 1.19 - dot) / 2)
                        if !last { Rectangle().fill(behind.outlineFaintest.color).frame(width: max(1, theme.stroke)).frame(maxHeight: .infinity) }
                    }
                    VStack(alignment: .leading, spacing: theme.px(2)) {
                        HStack(spacing: theme.wordsGap) {
                            Line(moment.title, .text, moment.done ? colors.background.on : muted).frame(maxWidth: .infinity, alignment: .leading)
                            if !moment.time.isEmpty { Line(moment.time, .small, muted).layoutPriority(1) }
                        }
                        if !moment.detail.isEmpty, !theme.tiny { Line(moment.detail, .small, muted) }
                    }
                    .padding(.bottom, last ? 0 : theme.px(16))
                }
                .fixedSize(horizontal: false, vertical: true)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(verbatim: ArxWords.joined([moment.title, moment.detail, moment.time])))
            }
        }
        .padding(.horizontal, theme.px(12))
        .frame(maxWidth: .infinity)
    }
}

struct StepsFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let steps: [String]
    let now: Int

    var body: some View {
        let colors = theme.colors, size = theme.px(40, tiny: 12), shape = theme.shape(), stroke = theme.tiny ? 1 : max(1.5, theme.stroke)
        HStack(alignment: .top, spacing: 0) {
            ForEach(Array(steps.enumerated()), id: \.offset) { index, name in
                let done = index < now, here = index == now
                let ink = done || here ? colors.primary.on : behind.muted
                VStack(spacing: theme.px(8)) {
                    ZStack {
                        if done || here { shape.fill(colors.primary.color.color) } else { shape.strokeBorder(behind.outline.color, lineWidth: stroke) }
                        if done { IconView(.check, size * 0.7, ink, heavy: true) } else { Line("\(index + 1)", .small, ink) }
                    }
                    .frame(width: size, height: size)
                    .frame(maxWidth: .infinity)
                    .background {
                        if index + 1 < steps.count {
                            GeometryReader { space in        // The line to the next one
                                Rectangle()
                                    .fill((done ? behind.mark(.primary) : behind.outlineFaintest).color)
                                    .frame(width: max(0, space.size.width - size - 2 * theme.px(8)), height: stroke)
                                    .position(x: space.size.width, y: size / 2)
                            }
                        }
                    }
                    Line(name, .small, here ? colors.background.on : behind.muted).minimumScaleFactor(0.7).padding(.horizontal, 1)
                }
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(verbatim: name))
                .accessibilityAddTraits(here ? .isSelected : [])
            }
        }
    }
}

struct BreadcrumbFace: View {
    @Environment(\.arxTheme) private var theme
    let model: BreadcrumbModel

    var body: some View {
        // What doesn't fit is left out from the start
        ViewThatFits(in: .horizontal) {
            ForEach(0..<max(1, model.choices.count), id: \.self) { first in way(from: first) }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label))
    }

    private func way(from first: Int) -> some View {
        HStack(spacing: 0) {
            ForEach(Array(model.choices.enumerated().dropFirst(first)), id: \.offset) { index, choice in
                if index == model.choices.count - 1 {
                    BreadcrumbPart(choice: choice, here: true, pressed: false)
                } else {
                    StopButton(model: model, stop: index, label: choice.label) { BreadcrumbPart(choice: choice, here: false, pressed: $0) }
                        .stop(model, index, theme.shape())
                    IconView(.chevronRight, theme.icon(.small) * 0.7, theme.colors.muted)
                }
            }
        }
    }
}

private struct BreadcrumbPart: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let choice: Choice
    let here: Bool
    let pressed: Bool

    var body: some View {
        let color = here ? theme.colors.background.on : pressed ? behind.text(.primary) : behind.muted
        Group {
            if let icon = choice.icon { IconView(icon, theme.icon(.small), color) } else { Line(choice.label, .small, color) }
        }
        .padding(.horizontal, theme.px(8, tiny: 2))
        .frame(minHeight: theme.control(.small))
    }
}

struct TableFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let options: TableOptions
    let width: ArxWidth

    var body: some View {
        let colors = theme.colors, count = max(options.head.count, options.rows.map(\.count).max() ?? 0)
        let lines = theme.skin.surface != .flat && theme.skin.surface != .chunky
        let band = colors.surface.color == behind.color ? colors.raised.color : colors.surface.color
        Grid(horizontalSpacing: 0, verticalSpacing: 0) {
            if !options.head.isEmpty {
                row(options.head.map(theme.label), count, behind.muted)
                Rectangle().fill(colors.outline.color).frame(height: max(1, theme.px(2))).gridCellUnsizedAxes(.horizontal)
            }
            ForEach(Array(options.rows.enumerated()), id: \.offset) { index, one in
                row(one, count, colors.background.on)
                    .background { if !lines, index.isMultiple(of: 2) { Rectangle().fill(band.color) } }
                if lines, index + 1 < options.rows.count {
                    Rectangle().fill(behind.dividingLine.color).frame(height: 1).gridCellUnsizedAxes(.horizontal)
                }
            }
        }
        .fixedSize(horizontal: false, vertical: true)
        .width(width)
    }

    private func row(_ texts: [String], _ count: Int, _ color: ArxRGB) -> some View {
        GridRow {
            ForEach(0..<count, id: \.self) { column in
                let align = options.align.indices.contains(column) ? options.align[column] : .left
                Line(texts.indices.contains(column) ? texts[column] : "", .small, color)
                    .padding(.horizontal, theme.px(14, tiny: 3))
                    .padding(.vertical, theme.px(9, tiny: 1))
                    .width(width == .natural ? .natural : .fill, align.frame)
                    .frame(maxHeight: .infinity)        // As high as the one beside it
                    .gridColumnAlignment(align == .left ? .leading : align == .right ? .trailing : .center)
            }
        }
    }
}
