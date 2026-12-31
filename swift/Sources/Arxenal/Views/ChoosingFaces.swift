import SwiftUI

struct TabsFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @Namespace private var place
    @State private var have = 0.0
    @State private var beyond = [false, false]
    let model: TabsModel

    private func fade(_ edge: UnitPoint) -> some View {
        LinearGradient(colors: [behind.color.color, behind.color.color.opacity(0)], startPoint: edge, endPoint: edge == .leading ? .trailing : .leading)
            .frame(width: theme.oneBit ? 0 : theme.px(34, tiny: 8))
    }

    var body: some View {
        let line = max(2, theme.px(5)), strong = behind.mark(.primary)
        ScrollViewReader { reader in
            ScrollView(.horizontal) {
                OwnWidths(least: model.width == .natural ? nil : have) {
                    ForEach(Array(model.choices.enumerated()), id: \.offset) { index, choice in
                        let on = index == model.chosen
                        StopButton(model: model, stop: index, label: choice.label.isEmpty ? choice.id : choice.label) { pressed in
                            let calm = theme.skin.surface == .flat || theme.skin.surface == .chunky
                            let ink = on ? (calm ? behind.text : behind.text(.primary)) : pressed ? behind.text : behind.muted
                            HStack(spacing: theme.tabIconGap) {
                                if let icon = choice.icon { IconView(icon, theme.icon(.small), ink) }
                                if !choice.label.isEmpty { Line(choice.label, .text, ink) }
                            }
                            .padding(.horizontal, theme.tabPad)
                            .frame(minHeight: theme.control(.medium))
                            .overlay(alignment: .bottom) {
                                if on {
                                    theme.shape().fill(strong.color).frame(height: line).padding(.horizontal, theme.px(8, tiny: 0))
                                        .background(alignment: .top) {
                                            if let shine = theme.skin.anywhere.tabShine, !theme.tiny {
                                                Rectangle().fill(strong.color.opacity(Double(shine.percent) / 100)).padding(.horizontal, theme.px(8)).frame(height: theme.px(Double(shine.height)))
                                                    .offset(y: -theme.px(Double(shine.height)))
                                            }
                                        }
                                        .matchedGeometryEffect(id: "line", in: place)
                                }
                            }
                            .frame(maxWidth: .infinity)
                        }
                        .stop(model, index, theme.shape())
                        .accessibilityAddTraits(on ? .isSelected : [])
                        .id(index)
                    }
                }
            }
            .scrollIndicators(.hidden)
            .scrollBounceBehavior(.basedOnSize, axes: .horizontal)
            .rowLeavesTheCrown()
            .onScrollGeometryChange(for: [Bool].self) { space in
                [space.contentOffset.x > 1, space.contentOffset.x + space.containerSize.width < space.contentSize.width - 1]
            } action: { beyond = $1 }
            .overlay {
                HStack {        // There is more on this side
                    if beyond[0] { fade(.leading) }
                    Spacer(minLength: 0)
                    if beyond[1] { fade(.trailing) }
                }
                .allowsHitTesting(false)
            }
            .onChange(of: model.aimed, initial: true) { _, aimed in
                if let aimed { withAnimation(theme.motion(.normal)) { reader.scrollTo(aimed, anchor: .center) } }
            }
        }
        .fixedSize(horizontal: false, vertical: true)
        .background(alignment: .bottom) {
            Rectangle().fill(behind.dividingLine.color).frame(height: max(1, theme.px(2)))
        }
        .onGeometryChange(for: Double.self) { $0.size.width } action: { have = $0 }
        .width(model.width)
        .animation(theme.motion(.quick), value: model.chosen)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label))
    }
}

/// Which of a few pages this is. The one that is on is longer.
struct DotsFace: View, Animatable {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let count: Int
    var at: Double

    nonisolated var animatableData: Double {
        get { at }
        set { at = newValue }
    }

    var body: some View {
        let size = theme.px(10, tiny: 3), shown = min(count, 9), more = theme.px(16, tiny: 4)
        let first = clamp(0, at - Double(shown - 1) / 2, Double(max(0, count - shown)))
        HStack(spacing: size * 1.5) {
            ForEach(0..<max(0, shown), id: \.self) { index in
                let near = max(0, 1 - abs(at - first - Double(index)))
                let color = near > 0.5 ? behind.mark(.primary) : behind.outlineFaint
                Group {
                    if theme.oneBit, near < 0.5 {
                        Rectangle().strokeBorder(.white, lineWidth: max(1, theme.px(2)))
                    } else {
                        theme.shape().fill(color.color)
                    }
                }
                .frame(width: size + near * more, height: size)
            }
        }
        .frame(height: theme.px(26, tiny: 5))
        .animation(theme.motion(.normal), value: at)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: "\(Int(at.rounded()) + 1) / \(count)"))
    }
}

struct CarouselPageFace: View {
    @Environment(\.arxTheme) private var theme
    let model: CarouselPageModel
    let content: AnyView?

    var body: some View {
        ColumnLayout(gap: theme.metrics.gap) { Inside(model: model, content: content) }
            .frame(maxHeight: .infinity)
            .containerRelativeFrame(.horizontal)
            .contentShape(Rectangle())
            .accessibilityElement(children: .contain)
            .accessibilityLabel(Text(verbatim: model.label))
    }
}

struct CarouselFace: View {
    @Environment(\.arxTheme) private var theme
    @State private var position = ScrollPosition(edge: .leading)
    @State private var wide = 0.0
    @State private var at = 0.0
    @State private var isMovedByHand = false
    #if os(watchOS)
    @State private var swiped = 0.0
    #endif
    let model: CarouselModel
    let content: AnyView?

    var body: some View {
        let high = model.options.height > 0 ? Double(model.options.height) : theme.px(240, tiny: theme.metrics.size.height)
        VStack(spacing: 0) {
            ScrollView(.horizontal) {
                HStack(spacing: 0) { Inside(model: model, content: content) }
                    .frame(maxHeight: .infinity)
            }
            .scrollIndicators(.hidden)
            .scrollTargetBehavior(.paging)
            .rowLeavesTheCrown()
            #if os(watchOS)
            .dragged(10) { swiped = $0.way.width } ended: { isWhole in
                if isWhole, abs(swiped) > 20 { model.byHand { model.went(to: model.now + (swiped < 0 ? 1 : -1)) } }
            }
            #endif
            .scrollPosition($position)
            .onScrollGeometryChange(for: Double.self) { $0.containerSize.width > 0 ? $0.contentOffset.x / $0.containerSize.width : 0 } action: { at = $1 }
            // As soon as there is something to scroll, and whenever that is another: it may begin on another page than the first
            .onScrollGeometryChange(for: [Double].self) { [$0.containerSize.width, $0.contentSize.width] } action: { _, wide in
                if !isMovedByHand, wide[0] > 0 { position.scrollTo(x: Double(model.now) * wide[0]) }
            }
            .onScrollPhaseChange { _, phase in
                // Only where a hand brought it is a choice. On its way to where the app sent it, it can stop anywhere
                if phase == .interacting { isMovedByHand = true }
                guard phase == .idle else { return }
                if isMovedByHand { model.byHand { model.went(to: whole(at)) } }
                isMovedByHand = false
                settle()
            }
            .onGeometryChange(for: Double.self) { $0.size.width } action: { width in
                wide = width
                position.scrollTo(x: Double(model.now) * width)
            }
            .onChange(of: [model.now, model.asked]) { settle() }
            DotsFace(count: model.children.count, at: at).accessibilityHidden(true)
        }
        .frame(height: high)
        .width(model.width == .natural ? .fill : model.width)
        .contentShape(Rectangle())
        .onTapGesture { model.stage?.tap(model) }
        .stop(model, 0, SkinShape(corners: .fixed(theme.cardRadius)))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label))
        .accessibilityScrollAction { edge in
            model.byHand { model.went(to: model.now + (edge == .trailing || edge == .bottom ? 1 : -1)) }
        }
    }

    /// Goes to the page that shows, if it isn't there.
    private func settle() {
        guard !isMovedByHand, abs(at - Double(model.now)) > 0.01 else { return }
        withAnimation(theme.motion(.normal)) { position.scrollTo(x: Double(model.now) * wide) }
    }
}

extension View {
    /// Follows a finger that pulls rows, each so high, up and down.
    func pulls(_ stage: Stage?, pitch: Double, pulled: @escaping @MainActor (Double) -> Void, dropped: @escaping @MainActor (Bool) -> Void) -> some View {
        dragged { !$0.isSideways } moved: { drag in
            stage?.fingerIsTaken = true
            pulled(-drag.way.height / pitch)
        } ended: { meant in
            stage?.fingerIsTaken = false
            dropped(meant)
        }
    }
}

struct ListFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @Environment(\.arxEdition) private var edition
    let model: ListModel

    private var pitch: Double {
        if theme.tiny { return theme.control(.medium) + 1 }
        let tall = model.count > 0 && !model.shownItem(0).detail.isEmpty
        return max(theme.control(.medium), theme.fontSize(.text) * 1.6 + (tall ? theme.fontSize(.small) * 1.2 : 0)) + theme.px(tall ? 14 : 8)
    }

    var body: some View {
        let pitch = pitch, now = model.now, away = model.pull.away, column = theme.metrics.column + theme.px(16, tiny: 6)
        GeometryReader { space in
            ZStack {
                if model.count > 0 {
                    // The window. What is in it is what a press picks
                    Color.clear.box(window, theme.shape(most: 36)).frame(width: min(column, space.size.width), height: pitch - theme.px(4))
                }
                ListRows(at: Double(now) + away, model: model, edition: edition &+ model.edition, pitch: pitch, high: space.size.height, column: column)
            }
            .frame(width: space.size.width, height: space.size.height)
            .contentShape(Rectangle())
            .onTapGesture(coordinateSpace: .local) { place in
                let index = now + whole((place.y - space.size.height / 2) / pitch)
                model.byHand { model.pick(index) }
            }
            .pulls(model.stage, pitch: pitch) { model.pulled(by: $0) } dropped: { model.dropped(meant: $0) }
            .animation(away == 0 ? theme.motion(.quick) : nil, value: Double(now) + away)
        }
        .mask { Rectangle().ignoresSafeArea(edges: .bottom) }      // Down to the edge of the screen, as what scrolls does
        .stopPlace(model)
        .adjusts(model.label, model.count > 0 ? model.shownItem(now).label : "") { by in model.byHand { model.turned(by) } }
        .accessibilityAction { model.byHand { model.pick(now) } }
    }

    private var window: Look { theme.flat(behind.window) }
}

extension View {
    /// Only says where it is: it draws its own mark.
    func stopPlace(_ model: Component) -> some View {
        onGeometryChange(for: CGRect.self) { $0.frame(in: .named(StageSpace.name)) } action: { [weak model] frame in
            model?.stopFrames[0] = frame
        }
    }
}

private struct ListRows: View, Animatable {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    var at: Double
    let model: ListModel
    let edition: Int
    let pitch: Double
    let high: Double
    let column: Double

    nonisolated var animatableData: Double {
        get { at }
        set { at = newValue }
    }

    var body: some View {
        let half = high / 2 / pitch + 2
        let from = max(-1, Int((at - half).rounded(.down))), to = min(model.count - 1, Int((at + half).rounded(.up)))
        ZStack {
            if from <= to {
                ForEach(from...to, id: \.self) { index in row(index).offset(y: (Double(index) - at) * pitch) }
            }
        }
    }

    @ViewBuilder private func row(_ index: Int) -> some View {
        let away = abs(Double(index) - at), y = high / 2 + (Double(index) - at) * pitch, letters = theme.fontSize(.text) * 0.7
        let free = theme.metrics.round ? min(theme.metrics.freeWidth(y - letters, y + letters) - theme.px(30), column) : column
        // The rule `list_dimming` of the catalogue, whose colours at 62 percent are those farthest from the window
        let strength = theme.oneBit ? 1 : clamp(0.62, 1.15 - away * pitch / (high / 2) * 0.7, 1)
        let colors = away < 0.5 && index >= 0 ? behind.inWindow : behind.besideWindow.toward(behind.farFromWindow, (1 - strength) / 0.38)
        if free > theme.px(90) {
            Group {
                if index < 0 {
                    Line(model.label, theme.tiny ? .small : .title, colors.text)
                } else {
                    item(model.shownItem(index), colors)
                }
            }
            .frame(width: free, height: pitch)
        }
    }

    private func item(_ item: ListItem, _ colors: RowColors) -> some View {
        HStack(spacing: theme.wordsGap) {
            if let icon = item.icon { IconView(icon, theme.icon(.medium), colors.icon(item.tone)) }
            VStack(alignment: .leading, spacing: 0) {
                Line(item.label, .text, item.tone == .danger ? colors.danger : colors.text)
                if !item.detail.isEmpty, !theme.tiny { Line(item.detail, .small, colors.detail) }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            if item.chosen { IconView(.check, theme.icon(.small), colors.chosen, heavy: true) }
        }
        .padding(.horizontal, theme.px(20, tiny: 4))
    }
}

extension Theme {
    var wheelPitch: Double { fontSize(.title) * 0.72 + px(32, tiny: 6) }
}

/// Values that turn behind a window.
struct WheelColumn: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let at: Double
    let moving: Bool
    let rows: Int
    let count: Int
    let loops: Bool
    let item: @MainActor (Int) -> String

    var body: some View {
        let pitch = theme.wheelPitch, window = behind.wheel.window
        ZStack {
            if let fill = window.fill { theme.shape(most: 24).fill(fill.color).frame(height: pitch) }
            if let line = window.line {         // Above and below it
                VStack {
                    Rectangle().fill(line.color).frame(height: theme.stroke)
                    Spacer(minLength: 0)
                    Rectangle().fill(line.color).frame(height: theme.stroke)
                }
                .frame(height: pitch)
            }
            WheelRows(at: at, rows: rows, count: count, loops: loops, item: item)
        }
        .frame(height: Double(rows) * pitch)
        .clipped()
        .animation(moving ? nil : theme.motion(.normal), value: at)
    }
}

private struct WheelRows: View, Animatable {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    var at: Double
    let rows: Int
    let count: Int
    let loops: Bool
    let item: @MainActor (Int) -> String

    nonisolated var animatableData: Double {
        get { at }
        set { at = newValue }
    }

    var body: some View {
        let half = Double(rows) / 2, from = Int((at - half - 0.4).rounded(.up)), to = Int((at + half + 0.4).rounded(.down))
        ZStack {
            ForEach(from...max(from, to), id: \.self) { index in
                if count > 0, loops || (index >= 0 && index < count) {
                    let away = abs(Double(index) - at), inside = away < 0.5
                    Line(item(loops ? around(index, count) : index), .title, inside ? behind.wheel.window.ink : behind.wheel.ink(at: away / half))
                        .monospacedDigit().minimumScaleFactor(0.6)
                        .offset(y: (Double(index) - at) * theme.wheelPitch)
                }
            }
        }
    }
}

struct WheelFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @Environment(\.arxEdition) private var edition
    let model: WheelModel

    var body: some View {
        let options = model.options, pitch = theme.wheelPitch, now = model.turnedTo, away = model.pull.away, high = Double(max(1, options.rows)) * pitch
        WheelColumn(at: Double(now) + away, moving: away != 0, rows: max(1, options.rows), count: model.showsRows ? model.count : 0, loops: options.loops) { [model, edition] index in
            _ = edition
            return model.short?(index) ?? model.item(index)
        }
        .overlay { if !model.showsRows { Line(unknownText, .title, behind.wheel.window.ink) } }
        .frame(width: model.width == .natural ? theme.wheelWidth(theme.widest(model.measured)) : nil)
        .width(model.width)
        .contentShape(Rectangle())
        .onTapGesture(coordinateSpace: .local) { place in
            let rows = whole((place.y - high / 2) / pitch)
            model.tapHolds { model.tapped(rows: rows) }
        }
        .pulls(model.stage, pitch: pitch) { model.pulled(by: $0) } dropped: { model.dropped(meant: $0) }
        .stop(model, 0, theme.cardShape)
        .adjusts(model.label.isEmpty ? model.id : model.label, model.heard) { by in model.byHand { model.turned(by) } }
    }
}

struct SelectFace: View {
    let model: SelectModel

    var body: some View {
        let some = model.choices.indices.contains(model.chosen), choice = some ? model.choices[model.chosen] : nil
        OpenerFace(model: model, value: choice?.label, icon: choice?.icon, hint: model.options.hint, sign: .chevronDown)
    }
}

/// What opens a list to choose from: its label, and what is chosen.
struct OpenerFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: Component
    /// Nothing if none is chosen.
    let value: String?
    let icon: ArxIcon?
    let hint: String
    let sign: ArxIcon

    var body: some View {
        let some = value != nil, shape = theme.shape(most: 24)
        StopButton(model: model, label: model.outward.isEmpty ? hint : model.outward) { pressed in
            let look = look(pressed), ground = look.filled ? theme.on(look.fill) : behind
            let muted = theme.oneBit ? look.ink : ground.muted
            HStack(spacing: theme.wordsGap) {
                if let icon {
                    IconView(icon, theme.icon(.medium), theme.oneBit ? look.ink : ground.mark(.primary))
                }
                VStack(alignment: .leading, spacing: theme.px(2)) {
                    if !model.label.isEmpty, !theme.tiny { Line(theme.label(model.label), .small, muted) }
                    Line(value ?? hint, .text, some ? look.ink : muted).minimumScaleFactor(0.6)
                }
                if model.width != .natural { Spacer(minLength: 0) }
                IconView(sign, theme.icon(.small), muted)
            }
            .padding(.horizontal, theme.metrics.pad)
            .padding(.vertical, theme.px(9, tiny: 0))
            .frame(minHeight: theme.control(.medium))
            .width(model.width)
            .box(look, shape)
        }
        .stop(model, 0, shape)
        .accessibilityValue(Text(verbatim: value ?? hint))
    }

    private func look(_ pressed: Bool) -> Look {
        var look = theme.controlLook(theme.oneBit || theme.skin.surface == .paper ? .outline : .soft, .neutral, pressed: pressed, behind: behind)
        look.deep = false
        return look
    }
}

struct MenuFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: MenuModel

    var body: some View {
        let high = theme.control(.medium), options = model.options
        StopButton(model: model, label: model.label) { pressed in
            let look = theme.controlLook(options.variant, .neutral, pressed: pressed, disabled: !model.isEnabled, behind: behind)
            HStack(spacing: theme.px(9, tiny: 3)) {
                if model.showsWords {
                    if let icon = options.icon { IconView(icon, theme.icon(.small), look.ink) }
                    Line(model.label, .text, look.ink)
                    IconView(.chevronDown, theme.icon(.small) * 0.8, look.ink)
                } else {
                    IconView(options.icon ?? .more, theme.icon(.medium), look.ink)
                }
            }
            .padding(.horizontal, model.showsWords ? high * 0.375 : 0)
            .frame(minWidth: high, minHeight: high)
            .box(look, theme.shape())
        }
        .stop(model, 0, theme.shape())
    }
}

struct RadialFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: RadialModel

    var body: some View {
        let given = Double(model.options.size), side = given > 0 ? given : min(theme.metrics.room, theme.px(520)), items = model.items
        let size = theme.tiny ? theme.control(.small) : theme.control(items.count > 6 ? .medium : .large) * min(1, side / theme.px(400))
        let radius = side / 2 - size / 2 - (theme.tiny ? 1 : given > 0 ? theme.focusReach : theme.px(34))
        let now = model.markedStop
        ZStack {
            ForEach(Array(items.enumerated()), id: \.offset) { index, item in
                let turn = 2 * .pi * Double(index) / Double(items.count), lit = index == now || item.chosen
                StopButton(model: model, stop: index, label: item.label) { pressed in
                    let look = look(lit || pressed, item.tone)
                    Group {
                        if let icon = item.icon { IconView(icon, size * 0.56, look.ink) } else { Line(Words.initials(item.label), .small, look.ink) }
                    }
                    .frame(width: size, height: size)
                    .box(look, theme.shape())
                }
                .stop(model, index, theme.shape())
                .accessibilityAddTraits(item.chosen ? .isSelected : [])
                .offset(x: sin(turn) * radius, y: -cos(turn) * radius)
            }
            Text(verbatim: now.flatMap { items.indices.contains($0) ? items[$0].label : nil } ?? model.label)
                .font(theme.font(theme.tiny ? .text : .title))
                .foregroundStyle((now == nil ? behind.muted : theme.colors.background.on).color)
                .multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.6)
                .frame(width: max(0, side - 2 * (size + theme.px(56, tiny: 3))))
                .accessibilityHidden(true)
                .allowsHitTesting(!model.options.letsThrough)       // Only its items take a finger then
        }
        .frame(width: side, height: side)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label))
    }

    private func look(_ lit: Bool, _ tone: Tone) -> Look {
        var look = theme.controlLook(lit ? .solid : theme.oneBit ? .outline : .soft, lit ? .primary : tone, behind: behind)
        look.deep = false
        look.shines = false
        return look
    }
}

struct AccordionFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: AccordionModel
    let content: AnyView?

    var body: some View {
        let colors = theme.colors, pad = theme.px(18, tiny: 2), shape = SkinShape(corners: .percent(theme.skin.controlRound, most: theme.cardRadius))
        VStack(spacing: 0) {
            StopButton(model: model, label: model.label) { pressed in
                HStack(spacing: theme.wordsGap) {
                    if let icon = model.options.icon {
                        IconView(icon, theme.icon(.medium), behind.mark(model.isOn ? .primary : .neutral))
                    }
                    Line(model.label, .text, colors.background.on).frame(maxWidth: .infinity, alignment: .leading)
                    IconView(.chevronDown, theme.icon(.small), behind.mark(.neutral)).rotationEffect(.degrees(model.isOn ? 180 : 0))
                }
                .padding(.horizontal, pad)
                .frame(minHeight: theme.control(.medium) + theme.px(4))
                .background { if pressed { shape.fill(behind.lightlyPressed.color) } }
            }
            .stop(model, 0, shape)
            .accessibilityValue(Text(verbatim: model.isOn ? ArxWords.isOpen : ArxWords.isClosed))
            if model.holds(content) {
                // It stays there while it is closed, so that what is in it keeps its state
                ColumnLayout(gap: theme.metrics.gap) { Inside(model: model, content: content) }
                    .padding(.horizontal, pad)
                    .padding(.bottom, pad)
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(height: model.isOn ? nil : 0, alignment: .top)
                    .opacity(model.isOn ? 1 : 0)
                    .allowsHitTesting(model.isOn)
                    .accessibilityHidden(!model.isOn)
            } else if model.isOn, !model.options.text.isEmpty {
                Text(verbatim: model.options.text).font(theme.font(.small)).foregroundStyle(behind.muted.color)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .fixedSize(horizontal: false, vertical: true)
                    .padding(.horizontal, pad)
                    .padding(.bottom, theme.px(14, tiny: 0))
            }
        }
        .overlay(alignment: .bottom) {
            if model.markedStop == nil, !theme.tiny {
                Rectangle().fill(behind.dividingLine.color).frame(height: 1)
            }
        }
        .animation(theme.motion(.quick), value: model.isOn)
    }
}
