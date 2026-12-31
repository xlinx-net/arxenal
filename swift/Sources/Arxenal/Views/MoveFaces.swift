import ArxenalMath
import SwiftUI

// What a finger drags over a square or up and down, and the places of an app

struct PadFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var side = 0.0
    @State private var dragging = false
    let model: PadModel

    private var inset: Double { theme.px(20, tiny: 5) }

    var body: some View {
        let size = model.options.size > 0 ? Double(model.options.size) : theme.size(Sizes.padSide), shape = theme.shape(most: 24), look = look, ground = look.filled ? theme.on(look.fill) : behind
        let place = model.place, held = model.looksHeld, second = model.movesY
        VStack(spacing: 0) {
            HStack(spacing: theme.metrics.gap) {
                Line(model.label, .text, behind.text).frame(maxWidth: .infinity, alignment: .leading)
                Line(model.words, .text, held ? behind.text(.primary) : behind.text).monospacedDigit().minimumScaleFactor(0.6).layoutPriority(1)
            }
            .frame(minHeight: theme.size(Sizes.sliderHead))
            .contentShape(Rectangle())
            .onTapBesideParts(model.stage) { model.stage?.tapBeside() }
            Instrument(a: place.x, b: place.y) { [theme, inset, can = (!model.canBeUsed || model.can(y: false), !model.canBeUsed || model.can(y: true))] context, size, values in Self.draw(context, size, inset, (values.0, values.1), held, second, can, theme, ground) }
                .animation(dragging ? nil : theme.motion(.quick), value: [place.x, place.y])
                .overlay { GeometryReader { space in
                    let box = CGRect(origin: .zero, size: space.size).insetBy(dx: inset, dy: inset), at = CGPoint(x: box.minX + place.x * box.width, y: box.maxY - place.y * box.height)
                    WayMark(model: model, part: "x", isUpright: false, at: at)
                    WayMark(model: model, part: "y", isUpright: true, at: at)
                } }
                .frame(height: theme.tiny ? size : nil)
                .modifier(Square(isSquare: !theme.tiny))
                .onGeometryChange(for: CGSize.self) { $0.size } action: { side = $0.width }
                .box(look, shape)
                .contentShape(Rectangle())
                .onTapGesture(coordinateSpace: .local) { place in
                    dragging = false
                    model.tapHolds { go(to: place) }
                }
                // In any direction, so a page doesn't scroll from here
                .dragged(4, takes: { _ in true }) { drag in
                    dragging = true
                    model.stage?.fingerIsTaken = true
                    if model.drags() { go(to: drag.now) }
                } ended: { _ in
                    dragging = false
                    model.stage?.fingerIsTaken = false
                    model.dragEnded()
                }
                .stop(model, 0, shape)
                .frame(maxWidth: theme.tiny ? .infinity : size)
        }
        .width(model.width)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.label.isEmpty ? model.id : model.label))
        .speaksInParts(beside: false) {
            ForEach([false, true], id: \.self) { second in
                let one = model.affordances[second ? 1 : 0]
                Color.clear.adjusts(one.label, model.words(y: second)) { by in model.byHand { _ = model.operate(one.id, .nudge(by)) } }.speaks(of: one)
            }
        }
    }

    private func go(to place: CGPoint) {
        let high = !theme.tiny ? side : model.options.size > 0 ? Double(model.options.size) : theme.size(Sizes.padSide)
        guard side > 2 * inset, high > 2 * inset else { return }
        model.byHand { model.reached((place.x - inset) / (side - 2 * inset), 1 - (place.y - inset) / (high - 2 * inset)) }
    }

    private var look: Look {
        var look = theme.controlLook(theme.oneBit ? .outline : .soft, .neutral, disabled: !model.isEnabled, behind: behind)
        look.deep = false
        return look
    }

    private static func draw(_ context: GraphicsContext, _ size: CGSize, _ inset: Double, _ at: (x: Double, y: Double), _ held: Bool, _ second: Bool, _ can: (Bool, Bool), _ theme: Theme, _ ground: Ground) {
        let box = CGRect(origin: .zero, size: size).insetBy(dx: inset, dy: inset), line = theme.oneBit ? 0xFFFFFF : ground.outlineFaint, thick = max(1, theme.px(2, tiny: 1))
        let place = CGPoint(x: box.minX + at.x * box.width, y: box.maxY - at.y * box.height)
        if !theme.tiny {
            context.line(CGPoint(x: box.minX, y: size.height / 2), CGPoint(x: box.maxX, y: size.height / 2), 1, line)
            context.line(CGPoint(x: size.width / 2, y: box.minY), CGPoint(x: size.width / 2, y: box.maxY), 1, line)
        }
        // A line through the point along what the dial moves: across for x, upright for y
        let color = held ? theme.oneBit ? 0xFFFFFF : ground.focus : line, width = held ? 2 * thick : thick
        if !held || !second {
            context.part(can.0, in: CGRect(x: thick, y: place.y - width / 2, width: size.width - 2 * thick, height: width), theme, on: ground.color) {
                $0.line(CGPoint(x: thick, y: place.y), CGPoint(x: size.width - thick, y: place.y), width, color)
            }
        }
        if !held || second {
            context.part(can.1, in: CGRect(x: place.x - width / 2, y: thick, width: width, height: size.height - 2 * thick), theme, on: ground.color) {
                $0.line(CGPoint(x: place.x, y: thick), CGPoint(x: place.x, y: size.height - thick), width, color)
            }
        }
        let radius = theme.tiny ? 3 : theme.metrics.thumb / 2
        context.disc(place, radius + theme.px(3, tiny: 1), theme.oneBit ? 0 : ground.color)
        context.part(can.0 || can.1, in: CGRect(x: place.x - radius, y: place.y - radius, width: 2 * radius, height: 2 * radius), theme, on: ground.color) { $0.disc(place, radius, theme.oneBit ? 0xFFFFFF : ground.mark(.primary)) }
    }
}

/// As high as it is wide. A tiny screen has more room beside than below.
private struct Square: ViewModifier {
    let isSquare: Bool

    func body(content: Content) -> some View {
        if isSquare { content.aspectRatio(1, contentMode: .fit) } else { content }
    }
}

struct ReorderListFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    /// Goes when the finger does, also if the system took it away.
    @GestureState private var isDown = false
    let model: ReorderListModel

    private var row: Double { theme.size(Sizes.reorderListRow) }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            if !model.label.isEmpty { Line(model.label, .text, behind.text).frame(minHeight: theme.size(Sizes.sliderHead)).accessibilityAddTraits(.isHeader) }
            VStack(spacing: 0) {
                if model.items.isEmpty { Line(ArxWords.none, .small, behind.muted).frame(maxWidth: .infinity, minHeight: row, alignment: .leading) }
                ForEach(Array(model.items.enumerated()), id: \.element.id) { index, item in line(index, item) }
            }
            .coordinateSpace(.named(model.identity))
        }
        .width(model.width == .natural ? .fill : model.width)
        .animation(theme.motion(.quick), value: model.order)
        .onChange(of: isDown) {
            model.stage?.fingerIsTaken = isDown
            if !isDown { model.drop() }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label))
    }

    private func line(_ index: Int, _ item: Choice) -> some View {
        let isTaken = model.taken == index, shape = theme.shape(most: 16), color = isTaken ? behind.mark(.primary) : behind.muted
        return HStack(spacing: theme.px(14, tiny: 3)) {
            if let icon = item.icon { IconView(icon, theme.icon(.small), color) }
            Line(item.label, .text, behind.text).frame(maxWidth: .infinity, alignment: .leading)
            grip(color).frame(width: theme.px(44, tiny: 9), height: row).contentShape(Rectangle())
                // Only by its handle, as a drag elsewhere is for the page
                .highPriorityGesture(DragGesture(minimumDistance: 2, coordinateSpace: .named(model.identity)).updating($isDown) { _, down, _ in down = true }.onChanged { drag in
                    model.drag(index, over: Int((drag.location.y / row).rounded(.down)))
                })
        }
        .padding(.leading, theme.px(10, tiny: 1))
        .frame(height: row)
        .background {
            if isTaken { if theme.oneBit { Rectangle().strokeBorder(.white, lineWidth: 1) } else { shape.fill(behind.rowPressed.color) } }
        }
        .overlay(alignment: .top) { if index > 0, !theme.tiny { Rectangle().fill(behind.dividingLine.color).frame(height: 1).padding(.horizontal, theme.px(10)) } }
        .contentShape(Rectangle())
        .onTapGesture { model.stage?.tap(model, stop: index) }
        .stop(model, index, shape)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: item.label.isEmpty ? item.id : item.label))
        .accessibilityValue(Text(verbatim: ArxWords.digitsOf(n: String(index + 1), all: String(model.items.count))))
        .accessibilityActions {
            if index > 0 { Button(ArxWords.partUp) { move(item, by: -1) } }
            if index < model.items.count - 1 { Button(ArxWords.partDown) { move(item, by: 1) } }
        }
    }

    /// For who can't drag: the one that was meant, wherever it is by now, and where it went to.
    private func move(_ item: Choice, by: Int) {
        guard let index = model.order.firstIndex(of: item.id) else { return }
        model.byHand {
            guard model.move(index, to: index + by) else { return }
            AccessibilityNotification.Announcement(ArxWords.digitsOf(n: String(index + by + 1), all: String(model.items.count))).post()
        }
    }

    private func grip(_ color: ArxRGB) -> some View {
        VStack(spacing: theme.px(5, tiny: 1)) {
            ForEach(0..<3, id: \.self) { _ in Rectangle().fill(color.color).frame(width: theme.px(24, tiny: 7), height: max(1, theme.px(2, tiny: 1))) }
        }
    }
}

struct PagerFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var wide = 0.0
    let model: PagerModel

    var body: some View {
        let high = theme.control(.medium)
        HStack(spacing: 0) {
            sign(.chevronLeft, model.page > 0, high)
            Line(model.words, .text, model.looksHeld ? behind.text(.primary) : behind.text).monospacedDigit().minimumScaleFactor(0.6).frame(minWidth: theme.px(100, tiny: 20), maxWidth: model.width == .natural ? nil : .infinity)
            sign(.chevronRight, model.page + 1 < model.count, high)
        }
        .frame(minHeight: high)
        .width(model.width)
        .onGeometryChange(for: Double.self) { $0.size.width } action: { wide = $0 }
        .onTap(of: model, "pages") { place in
            let side = place.x < wide / 3 ? -1 : place.x >= wide * 2 / 3 ? 1 : 0
            model.tapHolds { if side != 0, model.stops > 0 { model.byHand { _ = model.go(to: model.page + side) } } }
        }
        .stop(model, 0, theme.shape())
        .adjusts(model.called, model.words) { by in model.byHand { _ = model.go(to: model.page + by) } }
    }

    private func sign(_ icon: ArxIcon, _ isPossible: Bool, _ high: Double) -> some View {
        IconView(icon, theme.icon(.medium), isPossible ? theme.oneBit ? 0xFFFFFF : behind.mark(.primary) : behind.noFurther).opacity(isPossible || !theme.oneBit ? 1 : 0).frame(width: high, height: high)
    }
}

struct BottomBarFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: BottomBarModel

    var body: some View {
        EqualWidths(fills: true) {
            ForEach(Array(model.choices.enumerated()), id: \.element.id) { index, choice in
                let on = index == model.chosen
                StopButton(model: model, stop: index, label: choice.label.isEmpty ? choice.id : choice.label) { pressed in
                    let color = on ? theme.oneBit ? 0xFFFFFF : behind.text(.primary) : pressed ? behind.text : behind.muted
                    VStack(spacing: theme.px(5)) {
                        if let icon = choice.icon { IconView(icon, theme.tiny ? 9 : theme.icon(.medium), color, heavy: on) }
                        // On a tiny one a line has room for one of them
                        if !choice.label.isEmpty, theme.barHasWords(icon: choice.icon != nil) { Line(choice.label, .small, color).minimumScaleFactor(0.6).padding(.horizontal, theme.barSpare / 2) }
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .overlay(alignment: .top) {         // Not by its colour alone
                        if on { Capsule().fill(color.color).frame(height: theme.px(4, tiny: 2)).containerRelative(theme.tiny ? 0.8 : 0.4) }
                    }
                }
                .stop(model, index, theme.shape(most: 16))
                .accessibilityAddTraits(on ? .isSelected : [])
            }
        }
        .frame(height: theme.size(Sizes.bottomBarHeight))
        .background(alignment: .top) { Rectangle().fill(behind.dividingLine.color).frame(height: max(1, theme.px(2, tiny: 1))) }
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label))
    }
}

extension View {
    /// So much of the width that it is given.
    fileprivate func containerRelative(_ share: Double) -> some View { visualEffect { content, space in content.scaleEffect(x: share, anchor: .center) } }
}

struct PlacesFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: PlacesModel

    var body: some View {
        let pad = theme.px(16, tiny: 2), row = theme.size(Sizes.drawerRow), shape = theme.shape(most: 20)
        VStack(alignment: .leading, spacing: 0) {
            if !model.label.isEmpty {
                Line(model.label, theme.tiny ? .small : .title, behind.text).padding(.horizontal, pad).padding(.bottom, theme.px(24, tiny: 3)).accessibilityAddTraits(.isHeader)
            }
            ForEach(Array(model.choices.enumerated()), id: \.element.id) { index, choice in
                let on = index == model.chosen
                StopButton(model: model, stop: index, label: choice.label.isEmpty ? choice.id : choice.label) { pressed in
                    let look = look(on: on), ink = on || pressed ? look.ink : behind.text
                    HStack(spacing: theme.px(16, tiny: 3)) {
                        if let icon = choice.icon { IconView(icon, theme.icon(.small), ink) }
                        Line(choice.label, .text, ink).minimumScaleFactor(0.7)
                    }
                    .padding(.horizontal, pad)
                    .frame(maxWidth: .infinity, minHeight: row - 2 * theme.px(3, tiny: 0), alignment: .leading)
                    .background { if on || pressed { Color.clear.box(look, shape) } }
                }
                .stop(model, index, shape)
                .padding(.vertical, theme.px(3, tiny: 0))
                .accessibilityAddTraits(on ? .isSelected : [])
                .id(index)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func look(on: Bool) -> Look {
        var look = theme.controlLook(theme.oneBit ? .outline : .soft, on ? .primary : .neutral, behind: behind)
        (look.deep, look.shines) = (false, false)
        return look
    }
}

/// From a side, over what darkens the rest. On a round and on a tiny screen it has all of it.
struct DrawerFace: View {
    @Environment(\.arxTheme) private var theme
    let model: DrawerModel

    var body: some View {
        let screen = theme.metrics, all = screen.round || theme.tiny, isLeft = model.options.side == .left, ground = theme.colors.background.color
        // On a round one the first and the last have to come to where it is wide enough
        let ends = screen.round ? screen.size.height * 0.22 : theme.px(28, tiny: 4), sides = screen.round ? (screen.size.width - screen.column) / 2 : theme.px(20, tiny: 4)
        ZStack(alignment: isLeft ? .leading : .trailing) {
            Scrim(stage: model.stage, opaque: all) { model.leave() }
            ScrollViewReader { reader in
                ScrollView(.vertical) {
                    ComponentFrame(model: model.places, content: nil).padding(.vertical, ends).padding(.horizontal, sides)
                }
                .scrollIndicators(.hidden)
                .scrollBounceBehavior(.basedOnSize)
                .leavesTheCrown(model.stage)
                .onChange(of: model.places.focusedStop ?? max(0, model.places.chosen), initial: true) { _, stop in
                    withAnimation(theme.motion(.normal)) { reader.scrollTo(stop, anchor: .center) }
                }
            }
            .frame(width: all ? screen.size.width : min(screen.size.width * 0.8, theme.px(400)))
            .background { ground.color.ignoresSafeArea() }
            .contentShape(Rectangle())
            .onTapBesideParts(model.stage) {}        // A tap on it isn't beside it
            .transition(.move(edge: isLeft ? .leading : .trailing))
        }
        .environment(\.arxBehind, theme.on(ground))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label))
    }
}
