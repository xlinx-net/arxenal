import ArxenalMath
import SwiftUI

extension Theme {
    /// How high a row of a tree or of two lists is.
    var pickRow: Double { tiny ? control(.small) : control(.medium) * 0.9 }
}

struct TreeFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: TreeModel

    var body: some View {
        VStack(spacing: 0) {
            if !model.label.isEmpty { Line(model.label, .text, behind.text).frame(maxWidth: .infinity, minHeight: theme.size(Sizes.sliderHead), alignment: .leading).accessibilityAddTraits(.isHeader) }
            ForEach(Array(model.rows.enumerated()), id: \.element.node.id) { stop, row in one(stop, row) }
        }
        .width(model.width == .natural ? .fill : model.width)
        .animation(theme.motion(.quick), value: model.rows.map(\.node.id))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label.isEmpty ? ArxWords.tree : model.label))
    }

    private func one(_ stop: Int, _ row: TreeModel.Row) -> some View {
        let node = row.node, isChosen = !row.isBranch && node.id == model.chosen, size = theme.icon(.small), shape = theme.shape(most: 16)
        return StopButton(model: model, stop: stop, label: ArxWords.joined([node.label, node.detail])) { pressed in
            HStack(spacing: theme.px(10, tiny: 2)) {
                Group { if row.isBranch { IconView(.chevronRight, size, behind.mark(.neutral)).rotationEffect(.degrees(model.isOpen(node.id) ? 90 : 0)).leftToRight().flipsForRightToLeftLayoutDirection(true) } else { Color.clear } }
                    .frame(width: size, height: size)
                if let icon = node.icon, !theme.tiny { IconView(icon, size, behind.mark(isChosen ? .primary : .neutral)) }
                Line(node.label, .text, isChosen ? behind.text(.primary) : behind.text).frame(maxWidth: .infinity, alignment: .leading)
                if !node.detail.isEmpty, !theme.tiny { Line(node.detail, .small, behind.muted).layoutPriority(1) }
                if isChosen { IconView(.check, size, behind.mark(.primary), heavy: true) }
            }
            .padding(.leading, theme.px(10, tiny: 1) + Double(min(row.level, 6)) * theme.px(26, tiny: 6))
            .padding(.trailing, theme.px(10, tiny: 1))
            .frame(minHeight: theme.pickRow)
            .background { if pressed { shape.fill(behind.rowPressed.color) } }
        }
        .stop(model, stop, shape)
        .accessibilityValue(Text(verbatim: row.isBranch ? model.isOpen(node.id) ? ArxWords.isOpen : ArxWords.isClosed : ""))
        .accessibilityAddTraits(isChosen ? .isSelected : [])
    }
}

struct TransferListFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: TransferListModel

    var body: some View {
        VStack(spacing: theme.metrics.gap) {
            list(second: false, model.available, from: 0)
            list(second: true, model.taken, from: model.available.count)
        }
        .width(model.width == .natural ? .fill : model.width)
        .animation(theme.motion(.quick), value: model.chosen)
        .onChange(of: model.refused) { if let why = model.refused { AccessibilityNotification.Announcement(why.words).post() } }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label))
    }

    private func list(second: Bool, _ items: [TransferItem], from first: Int) -> some View {
        let most = model.options.most, refused = second ? model.refused : nil
        let count = second && most > 0 ? ArxWords.digitsOf(n: String(items.count), all: String(most)) : String(items.count)
        return VStack(spacing: 0) {
            HStack(spacing: theme.metrics.gap) {
                Line(model.title(second: second), .text, behind.text).frame(maxWidth: .infinity, alignment: .leading).accessibilityAddTraits(.isHeader)
                Line(refused?.words ?? count, .small, refused == nil ? behind.muted : behind.text(.danger)).layoutPriority(1)
            }
            .frame(minHeight: theme.size(Sizes.sliderHead))
            .overlay(alignment: .bottom) { if !theme.tiny { Rectangle().fill(behind.dividingLine.color).frame(height: 1) } }
            if items.isEmpty {
                Line(ArxWords.none, .small, behind.muted).padding(.horizontal, theme.px(10, tiny: 1)).frame(maxWidth: .infinity, minHeight: theme.pickRow, alignment: .leading)
            }
            ForEach(Array(items.enumerated()), id: \.element.id) { index, item in one(second: second, item, first + index) }
        }
    }

    private func one(second: Bool, _ item: TransferItem, _ stop: Int) -> some View {
        let shape = theme.shape(most: 16), color = second ? behind.mark(.neutral) : model.isFull ? behind.noFurther : behind.mark(.primary)
        return StopButton(model: model, stop: stop, label: item.label) { pressed in
            HStack(spacing: theme.px(10, tiny: 2)) {
                Line(item.label, .text, behind.text).frame(maxWidth: .infinity, alignment: .leading)
                IconView(second ? .minus : .plus, theme.icon(.small), color, heavy: true)
            }
            .padding(.horizontal, theme.px(10, tiny: 1))
            .frame(minHeight: theme.pickRow)
            .background { if pressed { shape.fill(behind.rowPressed.color) } }
        }
        .stop(model, stop, shape)
        .accessibilityValue(Text(verbatim: model.title(second: second)))
    }
}

struct TagFieldFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: TagFieldModel

    var body: some View {
        VStack(spacing: theme.px(4, tiny: 1)) {
            FieldHead(model: model)
            FlowLayout(gap: theme.px(10, tiny: 2)) {
                ForEach(Array(model.tags.enumerated()), id: \.offset) { index, tag in
                    StopButton(model: model, stop: index, label: ArxWords.labelAndPart(label: tag, part: ArxWords.partRemove)) { pressed in chip(tag, .cross, pressed) }
                        .stop(model, index, theme.shape())
                }
                another
            }
        }
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.called)).accessibilityValue(Text(verbatim: model.spoken))
    }

    private func look(_ pressed: Bool) -> Look {
        var look = theme.controlLook(theme.oneBit ? .outline : .soft, .neutral, pressed: pressed, behind: behind)
        look.deep = false
        return look
    }

    private func chip(_ text: String, _ icon: ArxIcon?, _ pressed: Bool, faint: Bool = false) -> some View {
        let look = look(pressed), muted = theme.oneBit ? look.ink : (look.filled ? theme.on(look.fill) : behind).muted
        return HStack(spacing: theme.px(8, tiny: 2)) {
            if !text.isEmpty { Line(text, .text, faint ? muted : look.ink) }
            if let icon { IconView(icon, theme.icon(.small) * 0.8, muted) }
        }
        .padding(.horizontal, theme.px(16, tiny: 3))
        .frame(minHeight: theme.control(.small))
        .box(look, theme.shape())
    }

    /// The place for another one: a plus, what was typed so far, or the text field of the system.
    private var another: some View {
        let system = model.stage?.typesWithSystem ?? true, isTyped = model.keys.hasSystem, draft = model.draft
        return ZStack {
            if system {
                SystemText(typing: model, blank: "", isSeen: isTyped)
                    .frame(width: isTyped ? theme.px(200) : 1)
                    .padding(.horizontal, isTyped ? theme.px(16) : 0)
                    .frame(minHeight: theme.control(.small))
                    .background { if isTyped { Color.clear.box(look(false), theme.shape()) } }
                    .opacity(isTyped ? 1 : 0)
                    .accessibilityHidden(!isTyped)
            }
            if !isTyped {
                StopButton(model: model, stop: model.tags.count, label: ArxWords.joined([ArxWords.add, draft])) { pressed in
                    if draft.isEmpty { chip(model.tags.isEmpty ? ArxWords.add : "", .plus, pressed, faint: true) } else { chip(draft + "_", nil, pressed) }
                }
            }
        }
        .stop(model, model.tags.count, theme.shape())
    }
}

struct ComboBoxFace: View {
    let model: ComboBoxModel

    var body: some View {
        let isSome = model.choices.indices.contains(model.chosen), choice = isSome ? model.choices[model.chosen] : nil
        OpenerFace(model: model, value: choice?.label, icon: choice?.icon, hint: model.options.hint, sign: .search)
    }
}

struct StepperFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: StepperModel

    var body: some View {
        let high = theme.control(.medium), look = theme.fieldLook(behind), ground = look.filled ? theme.on(look.fill) : behind, shape = theme.shape(most: 32)
        VStack(spacing: 0) {
            if !model.label.isEmpty {
                Line(model.label, .text, behind.text).padding(.horizontal, theme.px(4, tiny: 0)).frame(maxWidth: .infinity, minHeight: theme.size(Sizes.sliderHead), alignment: .leading)
                    .contentShape(Rectangle())
                    .onTapBesideParts(model.stage) { model.stage?.tapBeside() }
            }
            HStack(spacing: 0) {
                sign(.minus, -1, ground, high)
                Spacer(minLength: 0)
                // The number and its unit stand in the middle together
                HStack(spacing: 0) {
                    Line(model.words, .title, model.looksHeld && !model.isOnUnit ? ground.text(.primary) : look.ink).monospacedDigit().minimumScaleFactor(0.5)
                    if !model.units.isEmpty { unit(ground).padding(.leading, theme.px(6, tiny: 2)) }
                }
                .leftToRight()
                Spacer(minLength: 0)
                sign(.plus, 1, ground, high)
            }
            .frame(minHeight: high)
            .box(look, shape)
            .contentShape(Rectangle())
            .onTapGesture { model.stage?.tap(model) }
            .stop(model, 0, shape)
        }
        .width(model.width == .natural ? .natural : model.width)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.label.isEmpty ? model.id : model.label))
        .speaksInParts {
            Color.clear.adjusts(model.label.isEmpty ? model.id : model.label, model.spoken) { by in model.byHand { model.nudge(by) } }
            if model.canChangeUnit { Color.clear.adjusts(model.affordances.last?.label ?? "", model.unitLabel) { by in model.byHand { model.show(unit: around(model.at + by, model.units.count)) } } }
        }
    }

    private func unit(_ ground: Ground) -> some View {
        let isOn = model.looksHeld && model.isOnUnit, shape = theme.shape(most: 14)
        var look = isOn ? theme.controlLook(.solid, .primary, behind: ground) : Look(ink: ground.muted, line: ground.outlineFaint, border: model.canChangeUnit && !theme.tiny ? max(1, theme.px(2)) : 0)
        look.deep = false
        look.shines = false
        return ZStack {         // As wide as the widest, so that nothing moves
            ForEach(model.units, id: \.id) { Line($0.label, .text, 0).hidden() }
            Line(model.unitLabel, .text, look.ink)
        }
        .padding(.horizontal, theme.px(8, tiny: 1))
        .padding(.vertical, theme.px(3, tiny: 0))
        .box(look, shape)
        .onTap(of: model, "unit") { _ in
            model.tapHolds { if model.canChangeUnit { model.byHand { model.nextUnit() } } }
        }
    }

    private func sign(_ icon: ArxIcon, _ by: Int, _ ground: Ground, _ high: Double) -> some View {
        let isPossible = model.isKnown && (by > 0 ? model.value < model.options.max : model.value > model.options.min)
        return IconView(icon, theme.icon(.small), isPossible ? ground.text(.primary) : ground.noFurther, heavy: true)
            .opacity(isPossible || !theme.oneBit ? 1 : 0)
            .frame(width: high, height: high)
            .onTap(of: model, by > 0 ? "more" : "less") { _ in
                model.tapHolds { model.byHand { model.nudge(by) } }
            }
    }
}

// MARK: - A gradient

struct GradientFieldFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var grip: Int?
    let model: GradientFieldModel

    private var radius: Double { theme.size(Sizes.gradientHandleRadius) }

    var body: some View {
        let radius = radius, stops = model.colors, hasPlus = model.partCount > stops.count
        VStack(spacing: 0) {
            FieldHead(model: model)
            HStack(spacing: theme.px(14, tiny: 2)) {
                GeometryReader { space in
                    let way = max(1, space.size.width - 2 * radius)
                    ZStack(alignment: .leading) {
                        band.frame(height: theme.size(Sizes.gradientHeight))
                        ForEach(stops.indices, id: \.self) { index in
                            handle(index, way).offset(x: Double(stops[index].at) * way).zIndex(model.markedStop == index ? 1 : 0)
                        }
                    }
                    .frame(maxHeight: .infinity)
                    .coordinateSpace(.named(Self.space))
                }
                .frame(height: 2 * radius)
                .leftToRight()
                plus.opacity(hasPlus ? 1 : 0).allowsHitTesting(hasPlus).accessibilityHidden(!hasPlus)
            }
            .padding(.vertical, theme.px(9, tiny: 1))
        }
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.called)).accessibilityValue(Text(verbatim: model.spoken))
    }

    private static let space = "arx.gradient"

    private var band: some View {
        Canvas { [theme, line = model.gradient, hasAlpha = model.options.alpha, radius] context, size in
            let all = CGRect(origin: .zero, size: size)
            guard !theme.oneBit else {          // It has no colours: only where they are
                let thick = theme.tiny ? 1 : theme.stroke
                return context.stroke(Path(all.insetBy(dx: thick / 2, dy: thick / 2)), with: .color(.white), lineWidth: thick)
            }
            if hasAlpha { context.chequers(all, theme) }
            // The catalogue's arithmetic at many places, as the system would mix them in its own way
            let shares = (0...48).map { Float($0) / 48 } + line.stops.map(\.at), steps = shares.sorted().map { SwiftUI.Gradient.Stop(color: line.color(at: $0).color, location: CGFloat($0)) }
            context.fill(Path(all), with: .linearGradient(SwiftUI.Gradient(stops: steps), startPoint: CGPoint(x: radius, y: 0), endPoint: CGPoint(x: max(radius + 1, size.width - radius), y: 0)))
        }
        .clipShape(theme.shape(most: 13))
        .accessibilityHidden(true)
    }

    private func handle(_ index: Int, _ way: Double) -> some View {
        let isOn = model.markedStop == index
        return ColorHandle(size: 2 * radius, color: ArxRGB(model.colors[there: index]?.color ?? RGBA(rgb: 0)), isHeld: isOn && model.looksHeld)
            .contentShape(Circle().inset(by: -theme.px(6)))
            .onTapGesture {
                if model.isHeld, model.focusedStop == index { model.byHand { model.open(index) } } else { model.stage?.tap(model, stop: index) }     // One that is held already shows its colour
            }
            .dragged(4, in: .named(Self.space)) { drag in
                guard model.drags(index) else { return }
                grip = index
                model.byHand { model.move(index, to: Float((clamp(0, (drag.now.x - radius) / way, 1) * 100).rounded() / 100)) }
            } ended: { _ in
                grip = nil
                model.dragEnded()
            }
            .stop(model, index, theme.circle)
            .adjusts(model.partName(index), Words.number(model.colors[there: index]?.percent ?? 0, step: 1, unit: "%")) { by in model.byHand { model.turn(index, by: by) } }
            .accessibilityAction { model.byHand { model.open(index) } }
    }

    private var plus: some View {
        let stop = model.colors.count
        return StopButton(model: model, stop: stop, label: ArxWords.add) { pressed in
            IconView(.plus, theme.tiny ? 11 : radius * 1.2, theme.oneBit ? 0xFFFFFF : behind.mark(.primary), heavy: true)
                .frame(width: 2 * radius, height: 2 * radius)
                .background { if pressed { Circle().fill(behind.rowPressed.color) } }
                .overlay { if !theme.tiny { Circle().strokeBorder(behind.outlineFaint.color, lineWidth: theme.px(2)) } }
        }
        .onlyIf(model.partCount > stop) { $0.stop(model, stop, theme.circle) }
    }
}
