import SwiftUI

struct KeypadFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: any PadDrawing

    var body: some View {
        // As large as the screen has room for: a watch is lower than the grid
        let room = min(1, theme.metrics.size.height / theme.px(theme.metrics.round ? 420 : 390))
        let tiny = theme.tiny, size = theme.size(Sizes.keypadKey) * (tiny ? 1 : room), gap = theme.size(Sizes.keypadGap) * (tiny ? 1 : room)
        VStack(spacing: gap) {
            head.frame(height: theme.size(Sizes.keypadHead) * (tiny ? 1 : room))
                .keyframeAnimator(initialValue: 0.0, trigger: theme.moves ? model.shakes : 0) { view, x in
                    view.offset(x: x)
                } keyframes: { _ in
                    for x in [16.0, -12, 8, -4, 0] { LinearKeyframe(theme.px(x), duration: 0.07) }
                }
            // Six beside each other where there is no room for four lines
            let flat = tiny && theme.metrics.size.height < 90
            Grid(horizontalSpacing: tiny ? gap : 2 * gap, verticalSpacing: gap) {
                ForEach(0..<(flat ? 2 : 4), id: \.self) { line in
                    GridRow {
                        ForEach(0..<(flat ? 6 : 3), id: \.self) { column in
                            key((0..<model.stops).first { (flat ? $0 : model.place($0)) == line * (flat ? 6 : 3) + column }, size)
                        }
                    }
                }
            }
        }
        .leftToRight()
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.padLabel))
    }

    @ViewBuilder private var head: some View {
        let dot = theme.px(16, tiny: 5), count = model.enteredCount
        if count == 0, !model.says.isEmpty {
            Line(model.says, .small, behind.text(.danger)).fixedSize()
        } else if count == 0, !model.label.isEmpty, !model.isWrong {
            Line(model.label, .text, behind.muted).fixedSize()
        } else {
            let all = max(model.places, count)
            HStack(spacing: model.places == 0 && isPlain ? 0 : dot) {
                ForEach(0..<all, id: \.self) { index in
                    switch model.shown(index) {
                    case .empty:
                        Circle().strokeBorder((model.isWrong ? behind.mark(.danger) : behind.outline).color, lineWidth: max(1, theme.px(2)))
                            .frame(width: dot, height: dot)
                    case .dot: Circle().fill(behind.mark(.primary).color).frame(width: dot, height: dot)
                    case .digit(let digit): Line(digit, .title, theme.colors.background.on)
                    }
                }
            }
            .accessibilityElement(children: .ignore)
            // Of a secret not even others that look at the screen for somebody hear how much of it is there
            .accessibilityLabel(Text(verbatim: model.hidesCount ? model.padLabel : "\(count) / \(all)"))
        }
    }

    /// Digits that can be read, and any number of them.
    private var isPlain: Bool { if case .digit = model.shown(0) { true } else { false } }

    @ViewBuilder private func key(_ stop: Int?, _ size: Double) -> some View {
        let wide = theme.tiny ? size * 1.3 : size
        if let stop {
            let key = model.key(stop), digit = key.count == 1
            StopButton(model: model, stop: stop, label: model.name(of: key)) { pressed in
                let look = look(key, digit, pressed)
                Group {
                    if digit { Line(key, theme.tiny ? .text : .title, look.ink) } else { IconView(key == "done" ? .check : .backspace, theme.icon(.medium), look.ink) }
                }
                .frame(width: wide, height: size)
                .box(look, theme.shape())
            }
            .stop(model, stop, theme.shape())
            .opacity(model.isPadLocked ? theme.oneBit ? 0.5 : Double(max(30, theme.skin.states.disabledOpa)) / 100 : 1)
        } else {
            Color.clear.frame(width: wide, height: size)
        }
    }

    private func look(_ key: String, _ digit: Bool, _ pressed: Bool) -> Look {
        var look = theme.controlLook(digit ? (theme.tiny ? .ghost : theme.oneBit ? .outline : .soft) : key == "done" ? .solid : .ghost, key == "done" ? .primary : .neutral, pressed: pressed, behind: behind)
        look.deep = false
        return look
    }
}

struct TimePickerFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: TimePickerModel

    var body: some View {
        let asked = model.asked, gap = theme.px(5, tiny: asked.count > 2 ? 1 : 2)
        HStack(spacing: gap) {
            ForEach(asked, id: \.self) { part in
                if part != .hour {
                    VStack(spacing: theme.px(9, tiny: 3)) {
                        ForEach(0..<2, id: \.self) { _ in Circle().frame(width: dot, height: dot) }
                    }
                    .foregroundStyle(theme.colors.background.on.color)
                }
                column(part)
            }
            if model.options.twelve {
                Line(model.half, .small, behind.muted).frame(minWidth: halfRoom)
            }
        }
        .leftToRight()
        .stop(model, 0, theme.cardShape)
        .accessibilityElement(children: .ignore)
        .speaksInParts {
            ForEach(Array(zip(asked, model.affordances)), id: \.0) { _, one in
                Color.clear.adjusts(one.label, Words.number(one.value, step: 1)) { by in
                    model.byHand { _ = model.operate(one.id, .nudge(by)) }
                }
                .speaks(of: one)
            }
        }
    }

    private var dot: Double { theme.px(8, tiny: 2) }
    private var halfRoom: Double { theme.px(36, tiny: 14) }
    /// How wide a wheel is. Three have less beside their digits where the screen is too narrow for them.
    private var wide: Double {
        let digits = theme.fontSize(.title) * 1.25, wide = digits + theme.px(46, tiny: 8), count = Double(model.asked.count), gap = theme.px(5, tiny: 1)
        guard count > 2 else { return wide }
        let half = model.options.twelve ? halfRoom + gap : 0, room = theme.metrics.column - (count - 1) * (dot + 2 * gap) - half
        return clamp(digits, (room / count).rounded(.down), wide)
    }

    private func column(_ part: TimePickerModel.Part) -> some View {
        let pitch = theme.wheelPitch, away = model.pulls[part.rawValue].away
        return WheelColumn(at: Double(model.at(part)) + away, moving: away != 0, rows: 3, count: model.count(part), loops: true) { [model] in
            model.words(part, $0)
        }
        .overlay {
            if model.looksHeld, model.part == part {
                theme.shape(most: 24).strokeBorder(theme.colors.focus.color, lineWidth: theme.px(3, tiny: 1)).frame(height: pitch)
            }
        }
        .frame(width: wide)
        .dim(model, unless: model.can(part))
        .overlay { Color.clear.frame(height: pitch).marked(model, part.name, theme.shape(most: 24)).allowsHitTesting(false) }
        .contentShape(Rectangle())
        .onTapGesture(coordinateSpace: .local) { place in
            model.tapHolds {
                guard model.can(part) else { return }
                let rows = whole((place.y - 1.5 * pitch) / pitch)
                model.byHand {
                    model.take(part)
                    if rows != 0 { model.turned(rows) }
                }
            }
        }
        .pulls(model.stage, pitch: pitch) { model.pulled(part, by: $0) } dropped: { model.dropped(part, meant: $0) }
    }
}

struct CalendarFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @Environment(\.arxEdition) private var edition
    @State private var swiped = CGSize.zero
    let model: CalendarModel

    var body: some View {
        let _ = edition         // `marked` may have other answers
        let muted = behind.muted, lost = !model.isKnown
        // Seven columns that fit, also on a watch
        let tiny = theme.tiny
        let wide = min(theme.size(Sizes.calendarDayWidth), (theme.metrics.round ? theme.metrics.side * 0.8 : theme.metrics.size.width - theme.px(16)) / 7)
        let high = min(theme.size(Sizes.calendarDayHeight), theme.metrics.size.height / (tiny ? 7 : 9))
        VStack(spacing: 0) {
            HStack {
                if !(tiny && theme.metrics.round) { arrow(.chevronLeft, -1) }
                Line(tiny && lost ? model.there.aside : model.monthAndYear, tiny ? .small : .text, theme.colors.background.on).minimumScaleFactor(0.4).frame(maxWidth: .infinity)
                if !(tiny && theme.metrics.round) { arrow(.chevronRight, 1) }
            }
            .padding(.horizontal, theme.metrics.round ? wide * 0.5 : 0)
            .frame(height: high)
            if !tiny {
                HStack(spacing: 0) {
                    if lost {           // In the room of the weekdays, so that nothing moves once somebody knows it
                        Line(model.there.aside, .small, muted).frame(maxWidth: .infinity)
                    } else {
                        ForEach(Array(model.weekdayNames.enumerated()), id: \.offset) { _, name in
                            Line(name, .small, muted).minimumScaleFactor(0.6).frame(width: wide)
                        }
                    }
                }
                .frame(height: theme.size(Sizes.calendarWeekdays))
            }
            VStack(spacing: 0) {
                ForEach(0..<6, id: \.self) { week in
                    HStack(spacing: 0) {
                        ForEach(0..<7, id: \.self) { column in cell(week * 7 + column - model.before + 1, min(high * 0.9, wide * 0.7)).frame(width: wide, height: high) }
                    }
                }
            }
        }
        .frame(width: 7 * wide)
        .contentShape(Rectangle())
        .onTapGesture { model.stage?.tap(model) }
        .dragged(20) { drag in if model.drags() { swiped = drag.way } } ended: { isWhole in
            let way = swiped
            swiped = .zero
            guard model.dragEnded(), isWhole, abs(way.width) > max(theme.px(40), abs(way.height)) else { return }
            model.byHand { model.go(months: way.width < 0 ? 1 : -1) }
        }
        .stop(model, 0, theme.cardShape)
        .adjusts(model.label.isEmpty ? ArxWords.day : model.label, model.there.hasOne ? ArxWords.dayAndMonth(day: String(model.date.day), month: model.monthAndYear) : model.heardValue) { by in model.byHand { model.turned(by) } }
        .accessibilityAction(named: Text(verbatim: ArxWords.previousMonth)) { model.byHand { model.go(months: -1) } }
        .accessibilityAction(named: Text(verbatim: ArxWords.nextMonth)) { model.byHand { model.go(months: 1) } }
        // The last five places of the sixth week, where no day ever is. Beside the days for who hears it, as it is no day
        .overlay(alignment: .bottomTrailing) { if model.allowsEmpty { NoneRoom(place: model.nonePlace, saysNone: model.isEmpty).frame(width: 5 * wide, height: high) } }
    }

    /// Only while there is a day that will do in that direction.
    @ViewBuilder private func arrow(_ icon: ArxIcon, _ by: Int) -> some View {
        let side = theme.control(.small)
        if model.hasMonth(after: by > 0) {
            IconView(icon, theme.icon(.small), behind.mark(.neutral))
                .frame(width: side, height: side)
                .onTap(of: model, by > 0 ? "next" : "previous") { _ in
                    model.tapHolds { model.byHand { model.go(months: by) } }
                }
        } else {
            Color.clear.frame(width: side, height: side)
        }
    }

    @ViewBuilder private func cell(_ day: Int, _ letters: Double) -> some View {
        // Those beyond the first and the last are faint. Where there is only one bit nothing is fainter, so they are left out
        if day >= 1, day <= model.dayCount, model.willDo(model.day(day)) || !theme.oneBit {
            let can = model.willDo(model.day(day)), on = day == model.date.day && model.there.hasOne, colors = theme.colors
            let ink = !can ? behind.muted : on ? colors.primary.on : colors.background.on
            ZStack {
                if on { theme.shape().fill(colors.primary.color.color).aspectRatio(theme.tiny ? nil : 1, contentMode: .fit).padding(theme.px(1, tiny: 0)) }
                Text(verbatim: "\(day)").font(theme.tiny ? .system(size: letters) : theme.font(.small))
                    .foregroundStyle(ink.color).lineLimit(1).monospacedDigit().minimumScaleFactor(0.5).padding(.horizontal, theme.px(6, tiny: 0))      // Never up to the next one
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .overlay(alignment: .bottom) {
                if !theme.tiny, model.isMarked(day) {
                    Circle().fill((on || !can ? ink : behind.mark(.primary)).color)
                        .frame(width: theme.px(5), height: theme.px(5)).padding(.bottom, theme.px(4))
                }
            }
            .contentShape(Rectangle())
            .onTapGesture { model.tapHolds { if can { model.byHand { model.put(model.day(day)) } } } }
        } else {
            Color.clear
        }
    }
}
