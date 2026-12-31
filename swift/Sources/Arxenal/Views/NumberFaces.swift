import ArxenalMath
import SwiftUI

/// A label and what it is, over a track.
struct TrackHead: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let label: String
    let value: String
    let strong: Bool

    var body: some View {
        let ink = theme.colors.background.on
        let label = Line(label, .text, ink).frame(maxWidth: .infinity, alignment: .leading), value = Line(value, .text, strong ? behind.text(.primary) : ink).monospacedDigit().layoutPriority(1)
        Group {
            if theme.hasVeryLargeText { LabelAndValue(gap: theme.metrics.gap, stacks: true) { label; value } } else { HStack(spacing: theme.metrics.gap) { label; value } }
        }
        .frame(minHeight: theme.tiny ? nil : theme.size(Sizes.sliderHead))
    }
}

/// Follows a finger along a track. Only sideways, so that a page can still be scrolled.
struct AlongTrack: ViewModifier {
    let model: Component
    var key = "track"
    let width: Double
    let inset: Double
    /// Where it came down, and where it is.
    let moved: (Double, Double) -> Void
    let tapped: (Double) -> Void
    var ended: () -> Void = {}

    private func fraction(_ x: Double) -> Double { clamp(0, (x - inset) / max(1, width - 2 * inset), 1) }

    func body(content: Content) -> some View {
        content
            .onTap(of: model, key) { tapped(fraction($0.x)) }
            .dragged { drag in moved(fraction(drag.start.x), fraction(drag.now.x)) } ended: { _ in ended() }
    }
}

extension Theme {
    /// About how wide a text is, for what has to fit where nobody measures it.
    func wide(_ text: String, _ face: Face = .small) -> Double { Double(text.count) * fontSize(face) * 0.56 }
    /// How high the capitals of small text are.
    var smallCapital: Double { fontSize(.small) * 0.7 }

    /// The words of marks beside each other, without those that would run into the one before, each with where its middle is.
    func fitting(_ way: Way, _ width: Double) -> [(mark: Way.Mark, x: Double)] {
        var end = -Double.infinity
        return way.marks.compactMap { mark in
            let wide = min(wide(mark.word), width), left = clamp(0, way.place(of: mark.value) * width - wide / 2, max(0, width - wide))
            guard !mark.word.isEmpty, left >= end + px(10) else { return nil }
            end = left + wide
            return (mark, left + wide / 2)
        }
    }
}

struct SliderFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var wide = 0.0
    let model: SliderModel

    var body: some View {
        let side = max(theme.metrics.thumb, theme.trackWidth) / 2, color = theme.colors.primary.color, filled = model.filled, at = model.fraction(model.value), length = max(0, wide - 2 * side)
        VStack(spacing: 0) {
            if !model.label.isEmpty {
                TrackHead(label: model.label, value: model.written, strong: model.looksHeld).padding(.horizontal, theme.tiny ? 0 : side)
                    .contentShape(Rectangle())
                    .onTapGesture { model.stage?.tap(model) }
            }
            HStack(alignment: .top, spacing: theme.metrics.gap / 2) {
                if let icon = model.options.icon {
                    IconView(icon, theme.icon(.medium), behind.mark(.neutral)).frame(height: 2 * side + theme.px(12))
                }
                VStack(spacing: 0) {
                    TrackBar(from: filled.lowerBound, to: filled.upperBound, color: color)
                        .background { marks(length) }
                        .padding(.horizontal, side)
                        .overlay(alignment: .leading) {
                            // Without a value a thumb would say where that is
                            if model.isKnown { ThumbView(color: color).offset(x: side - theme.metrics.thumb / 2 + at * length) }
                        }
                        .overlay {
                            if !model.isKnown, model.label.isEmpty {        // Nothing else says it then
                                Line(model.written, .text, behind.muted).padding(.horizontal, theme.px(10, tiny: 2)).background { Rectangle().fill(behind.color.color) }
                            }
                        }
                        .frame(height: 2 * side + theme.px(12))
                        .onGeometryChange(for: Double.self) { $0.size.width } action: { wide = $0 }
                    words(length, side)
                }
                .modifier(AlongTrack(model: model, width: wide, inset: side) { model.drag(from: $0, to: $1) } tapped: { model.tapped(at: $0) } ended: { model.dropped() })
            }
        }
        .width(model.width == .natural ? .fill : model.width)
        .animation(model.isDragged ? nil : theme.motion(.quick), value: model.value)
        .stop(model, 0, theme.shape(most: 24))
        .adjusts(model.called(.range), model.spoken) { by in model.byHand { model.nudge(by) } }
    }

    /// A line through the track for each mark, a little higher than that.
    private func marks(_ length: Double) -> some View {
        let high = theme.trackWidth + 2 * theme.px(10, tiny: 2), line = theme.px(3, tiny: 1), on = model.isKnown ? model.way.mark(at: model.value) : nil
        return ZStack(alignment: .leading) {
            Color.clear
            ForEach(model.way.marks, id: \.value) { mark in
                Rectangle().fill((mark == on ? behind.text(.primary) : behind.mark(.neutral)).color).frame(width: line, height: high).offset(x: model.fraction(mark.value) * length - line / 2)
            }
        }
        .frame(height: high)
        .accessibilityHidden(true)
    }

    @ViewBuilder private func words(_ length: Double, _ side: Double) -> some View {
        let fitting = theme.tiny || length <= 0 ? [] : theme.fitting(model.way, length), on = model.isKnown ? model.way.mark(at: model.value) : nil
        if !theme.tiny, model.way.marks.contains(where: { !$0.word.isEmpty }) {
            ZStack {
                Color.clear
                ForEach(fitting, id: \.mark.value) { one in
                    Line(one.mark.word, .small, one.mark == on ? behind.text : behind.muted).fixedSize().position(x: side + one.x, y: theme.fontSize(.small) * 0.6)
                }
            }
            .frame(height: theme.fontSize(.small) * 1.25)
            .accessibilityHidden(true)
        }
    }
}

struct RangeSliderFace: View {
    @Environment(\.arxTheme) private var theme
    @State private var wide = 0.0
    let model: RangeSliderModel

    var body: some View {
        let side = max(theme.metrics.thumb, theme.trackWidth) / 2, color = theme.colors.primary.color
        let low = model.fraction(model.low), high = model.fraction(model.high)
        return VStack(spacing: 0) {
            if !model.label.isEmpty {
                TrackHead(label: model.label, value: model.words, strong: model.looksHeld).padding(.horizontal, theme.tiny ? 0 : side)
                    .contentShape(Rectangle())
                    .onTapGesture { model.stage?.tap(model) }
            }
            TrackBar(from: low, to: high, color: color)
                .padding(.horizontal, side)
                .overlay(alignment: .leading) {
                    ForEach([false, true], id: \.self) { second in
                        ThumbView(color: color).dim(model, unless: model.can(high: second))
                            .background {
                                // Which of the two the dial moves
                                if model.looksHeld, second == model.movesHigh { HeldRing(color: theme.colors.focus, reach: theme.px(5, tiny: 1)) }
                            }
                            .marked(model, second ? "high" : "low", theme.circle)
                            .offset(x: side - theme.metrics.thumb / 2 + (second ? high : low) * max(0, wide - 2 * side))
                    }
                }
                .frame(height: 2 * side + theme.px(12))
                .onGeometryChange(for: Double.self) { $0.size.width } action: { wide = $0 }
                .modifier(AlongTrack(model: model, width: wide, inset: side) { model.drag(from: $0, to: $1) } tapped: { at in
                    model.tapHolds { model.byHand { model.take(high: model.isNearerHigh(at)) } }
                } ended: { model.dragEnded() })
        }
        .width(model.width == .natural ? .fill : model.width)
        .stop(model, 0, theme.shape(most: 24))
        .accessibilityElement(children: .ignore)
        .speaksInParts {
            ForEach([false, true], id: \.self) { second in
                let one = model.affordances[second ? 1 : 0]
                Color.clear.adjusts(one.label, model.spoken(high: second)) { by in
                    model.byHand { _ = model.operate(one.id, .nudge(by)) }
                }
                .speaks(of: one)
            }
        }
    }
}

/// Where a dial takes a finger. One that only is its ring has that all the way around, also where it is open, as a finger that goes along it belongs to it.
struct DialShape: Shape {
    var isRing: Bool
    /// Where the ring begins, in shares of the way from the middle to the edge.
    static let begins = 0.68

    func path(in rect: CGRect) -> Path {
        var path = Path(ellipseIn: rect)
        if isRing { path.addEllipse(in: rect.insetBy(dx: rect.width / 2 * (1 - Self.begins), dy: rect.height / 2 * (1 - Self.begins))) }
        return path
    }
    /// The same for a place in it.
    func has(_ place: CGPoint, in size: CGSize) -> Bool {
        let away = hypot(place.x - size.width / 2, place.y - size.height / 2) / (min(size.width, size.height) / 2)
        return away <= 1 && (!isRing || away > Self.begins)
    }
}

struct DialFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: DialModel

    var body: some View {
        let given = Double(model.options.size), size = given > 0 ? given : model.shortSize.map(theme.size) ?? max(theme.px(120), min(theme.metrics.room - 2 * theme.px(38, tiny: 2), theme.px(440)))
        let endless = model.options.endless, thumb = theme.metrics.thumb, width = endless ? min(arcWidth(size, theme), theme.px(12, tiny: 3)) : arcWidth(size, theme)
        let spare = theme.tiny || endless ? 0 : max(0, (thumb - width) / 2) + 1
        let color = theme.tone(model.options.tone).color, filled = model.filled, large = !theme.tiny && size >= theme.px(230)
        ZStack {
            ArcTrack(from: filled.lowerBound, to: filled.upperBound, width: width, start: Gap.start, sweep: Gap.sweep, color: color, spare: spare)
            marks(size, inner: size / 2 - spare - width, large)
            if endless { knob(size, inner: size / 2 - width) } else { classic(size, width, spare, color, large) }
        }
        .frame(width: size, height: size)
        .contentShape(DialShape(isRing: model.options.letsThrough && !endless), eoFill: true)
        .onTapGesture(coordinateSpace: .local) { model.tapped(at: endless ? nil : Self.share(at: $0, size)) }
        // One that starts in the middle may be a scroll
        .dragged(4) { endless ? turns($0.start, size) : Self.share(at: $0.start, size) != nil } moved: { drag in
            if endless {
                let middle = CGPoint(x: size / 2, y: size / 2)
                model.follow(from: angle(of: drag.start, around: middle), to: angle(of: drag.now, around: middle))
            } else if let there = Self.share(at: drag.now, size), let start = Self.share(at: drag.start, size), !model.isKnown || abs(there - model.fraction(model.value)) < 0.5 {     // Not across the gap from one end to the other
                model.drag(from: start, to: there)
            }
        } ended: { _ in model.dropped() }
        .animation(model.isDragged ? nil : theme.motion(.quick), value: model.value)
        .stop(model, 0, theme.circle)
        .adjusts(model.called(.range), model.spoken) { by in model.byHand { model.nudge(by) } }
    }

    private var name: String { model.options.showsLabel ? model.label : "" }

    /// With a handle on its arc, and the value in the middle.
    @ViewBuilder private func classic(_ size: Double, _ width: Double, _ spare: Double, _ color: ArxRGB, _ large: Bool) -> some View {
        let hasIcon = large && size >= theme.px(300), out = -(size / 2 - spare - width / 2), control = model.control
        if !theme.tiny {
            if model.isKnown {
                handle(width: width, color: color).opacity(control == nil ? 1 : 0.4)
                    .offset(y: out).rotationEffect(.degrees(Gap.start + Gap.sweep * model.fraction(model.value)))
            }
            if let control {        // Where the control in the hand stands, with an arrow to where it has to go
                ZStack {
                    Circle().fill(behind.color.color)
                    Circle().strokeBorder(behind.outline.color, lineWidth: theme.px(3))
                    IconView(control.up ? .chevronRight : .chevronLeft, theme.metrics.thumb * 0.8, behind.text(.primary), heavy: true)
                }
                .frame(width: theme.metrics.thumb, height: theme.metrics.thumb)
                .offset(y: out).rotationEffect(.degrees(Gap.start + Gap.sweep * model.fraction(control.at)))
            }
        }
        VStack(spacing: theme.px(10)) {
            if let icon = model.options.icon, hasIcon {        // Below that the words would meet the ends of the arc
                IconView(icon, theme.icon(.large), behind.mark(model.options.tone))
            }
            Line(model.written, large ? .display : .title, theme.colors.background.on)
                .monospacedDigit().minimumScaleFactor(0.5)
            if !name.isEmpty { Line(theme.label(name), large ? .text : .small, behind.muted).minimumScaleFactor(0.6) }
        }
        .padding(.bottom, model.options.icon != nil && hasIcon ? theme.icon(.large) * 0.6 : 0)
        .padding(.top, name.isEmpty ? 0 : theme.fontSize(.small))
        .frame(width: (size - 2 * width - 2 * spare) * 0.8)
    }

    /// The hand of an endless one: it only says how far a person turned it. What the value is stands on it if there is room, or else between the ends of the ring if nothing else
    /// is there.
    @ViewBuilder private func knob(_ size: Double, inner: Double) -> some View {
        let room = model.way.marks.isEmpty ? 0 : theme.px(12, tiny: 3), below = !name.isEmpty && !theme.tiny ? size / 2 - theme.smallCapital - theme.px(7) : .infinity
        let radius = max(2, min(inner - theme.px(8, tiny: 2) - room, below)), colors = behind.knob, words = model.written, widest = theme.wide(model.widest)
        let fits = widest <= 1.5 * radius && theme.fontSize(.small) <= 1.2 * radius
        Circle().fill((colors.fill ?? behind.color).color)
            .overlay { Circle().strokeBorder((colors.line ?? behind.outline).color, lineWidth: theme.oneBit ? 1 : theme.px(2, tiny: 1)) }
            .overlay(alignment: .top) { Capsule().fill(colors.ink.color).frame(width: theme.px(5, tiny: 1), height: max(2, radius * (fits ? 0.24 : 0.5))).padding(.top, theme.px(5, tiny: 1)) }
            .frame(width: 2 * radius, height: 2 * radius)
            .rotationEffect(.degrees(model.knob))
        if fits { Line(words, .small, colors.ink).monospacedDigit() }
        if !theme.tiny {
            if !name.isEmpty {
                Line(theme.label(name), .small, behind.muted).minimumScaleFactor(0.6).frame(maxWidth: size * 0.9).offset(y: size / 2 - theme.fontSize(.small) * 0.5)
            } else if !fits, widest <= size * 0.62 {
                Line(words, .small, behind.text).monospacedDigit().offset(y: size / 2 - theme.fontSize(.small) * 0.5)
            }
        }
    }

    @ViewBuilder private func marks(_ size: Double, inner: Double, _ large: Bool) -> some View {
        let way = model.way, on = model.isKnown ? way.mark(at: model.value) : nil, long = theme.px(10, tiny: 2), outer = inner - theme.px(5, tiny: 1)
        if !way.marks.isEmpty {
            ForEach(way.marks, id: \.value) { mark in
                let turn = Gap.start + Gap.sweep * model.fraction(mark.value)
                Rectangle().fill((mark == on ? behind.text(model.options.tone) : behind.mark(.neutral)).color).frame(width: theme.px(4, tiny: 1), height: long)
                    .offset(y: -outer + long / 2).rotationEffect(.degrees(turn))
                if large, !mark.word.isEmpty, !model.options.endless {
                    let at = point(on: .zero, outer - long - theme.px(14), turn)
                    Line(mark.word, .small, mark == on ? behind.text : behind.muted).fixedSize().offset(x: at.x - sin(turn * .pi / 180) * theme.wide(mark.word) * 0.4, y: at.y)
                }
            }
            .accessibilityHidden(true)
        }
    }

    @ViewBuilder private func handle(width: Double, color: ArxRGB) -> some View {
        if theme.skin.thumb == .bar || theme.skin.thumb == .square {
            Rectangle().fill((theme.skin.surface == .glow ? theme.colors.focus : theme.colors.background.on).color)
                .frame(width: theme.px(theme.oneBit ? 18 : 10), height: width + 2 * theme.px(7))
        } else {
            ThumbView(color: color)
        }
    }

    /// How far on its way a place is, or nothing beside the arc.
    static func share(at place: CGPoint, _ size: Double) -> Double? {
        let middle = CGPoint(x: size / 2, y: size / 2), away = hypot(place.x - middle.x, place.y - middle.y) / (size / 2)
        guard away > DialShape.begins, away < 1.12 else { return nil }
        var turn = angle(of: place, around: middle) - Gap.start
        if turn < -45 { turn += 360 }
        return clamp(0, turn / Gap.sweep, 1)
    }

    /// Too near to its middle nobody can turn it.
    private func turns(_ place: CGPoint, _ size: Double) -> Bool { (0.25...1.12).contains(hypot(place.x - size / 2, place.y - size / 2) / (size / 2)) }
}

struct FaderFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: FaderModel

    var body: some View {
        let options = model.options, tiny = theme.tiny, length = options.length > 0 ? Double(options.length) : theme.size(model.shortSize ?? Sizes.faderLength), high = theme.size(Sizes.faderCapHeight), cap = theme.size(Sizes.faderCapWidth)
        let ticks = model.ticks(length: length, line: theme.smallCapital, brief: tiny), widest = ticks.map(\.text).reduce("") { $1.count > $0.count ? $1 : $0 }, around = theme.px(8, tiny: 1)
        let value = Line(model.written, tiny ? .small : .text, model.looksHeld ? behind.text(.primary) : behind.text).monospacedDigit().minimumScaleFactor(0.6)
        HStack(spacing: theme.px(12, tiny: 2)) {
            VStack(spacing: theme.px(6, tiny: 1)) {
                if options.showsValue, !tiny { value.frame(minWidth: cap + 2 * around) }
                lane(length, cap, high, around, ticks)
                if options.showsLabel, !model.label.isEmpty { Line(theme.label(model.label), .small, behind.muted).minimumScaleFactor(0.7) }
            }
            .fixedSize(horizontal: model.width == .natural, vertical: true)
            if !widest.isEmpty { Line(widest, .small, 0).hidden().fixedSize() }        // Room for what stands beside the lane
            if tiny, options.showsValue { value }
        }
        .width(model.width)
        .animation(model.isDragged ? nil : theme.motion(.quick), value: model.value)
        .adjusts(model.called(.range), model.spoken) { by in model.byHand { model.nudge(by) } }
    }

    private func lane(_ length: Double, _ cap: Double, _ high: Double, _ around: Double, _ ticks: [FaderModel.Tick]) -> some View {
        let lit = model.filled, tone = theme.tone(model.options.tone).color, on = model.isKnown ? model.way.mark(at: model.value) : nil, thick = theme.trackWidth, wide = cap + 2 * around, whole = length + high + 2 * around
        func y(_ value: Double) -> Double { whole / 2 + length / 2 - model.fraction(value) * length }
        return ZStack {
            ForEach(ticks, id: \.self) { tick in
                let color = tick.isMark && tick.value == on?.value ? behind.text(model.options.tone) : behind.mark(.neutral), long = tick.isMark ? cap * 0.24 : cap * 0.14, line = tick.isMark ? theme.px(4, tiny: 1) : max(1, theme.px(2))
                if tick.isMark { Rectangle().fill(color.color).frame(width: long, height: line).position(x: wide / 2 - cap / 2 + long / 2, y: y(tick.value)) }
                Rectangle().fill(color.color).frame(width: long, height: line).position(x: tick.isMark ? wide / 2 + cap / 2 - long / 2 : wide / 2 + thick / 2 + theme.px(6) + long / 2, y: y(tick.value))
                if !tick.text.isEmpty {
                    Line(tick.text, .small, tick.isMark && tick.value == on?.value ? behind.text : behind.muted).fixedSize()
                        .frame(width: 0, alignment: .leading).position(x: wide + theme.px(12), y: y(tick.value))
                }
            }
            TrackBar(from: lit.lowerBound, to: lit.upperBound, color: tone).frame(width: length, height: thick).rotationEffect(.degrees(-90)).frame(width: thick, height: length).position(x: wide / 2, y: whole / 2)
            if let control = model.control {
                IconView(control.up ? .chevronUp : .chevronDown, high * 1.1, behind.text(.primary), heavy: true).position(x: wide / 2, y: y(control.at))
            }
            // Without a value a cap would say where that is
            if model.isKnown { Cap(tone: model.options.tone, isHollow: model.control != nil).frame(width: cap, height: high).position(x: wide / 2, y: y(model.value)) }
        }
        .frame(width: wide, height: whole)
        .onTap(of: model, "lane") { model.tapped(at: share($0.y, whole, length)) }
        .dragged { !$0.isSideways } moved: { model.drag(from: share($0.start.y, whole, length), to: share($0.now.y, whole, length)) } ended: { _ in model.dropped() }
        .stop(model, 0, theme.shape(most: 24))
    }

    private func share(_ y: Double, _ whole: Double, _ length: Double) -> Double { clamp(0, (whole / 2 + length / 2 - y) / max(1, length), 1) }

    /// What the hand has.
    private struct Cap: View {
        @Environment(\.arxTheme) private var theme
        @Environment(\.arxBehind) private var behind
        let tone: Tone
        let isHollow: Bool

        var body: some View {
            let colors = behind.faderCap(tone), shape = RoundedRectangle(cornerRadius: theme.skin.controlRound >= 30 ? theme.px(7, tiny: 1) : theme.skin.controlRound > 0 ? theme.px(3, tiny: 1) : 0)
            shape.fill(isHollow ? behind.color.color : (colors.fill ?? 0xFFFFFF).color)
                .overlay { shape.strokeBorder(isHollow ? behind.outline.color : (colors.line ?? colors.ink).color, lineWidth: theme.px(4, tiny: 1)) }
                .overlay { Rectangle().fill((isHollow ? behind.outline : colors.ink).color).frame(height: theme.px(4, tiny: 1)).padding(.horizontal, theme.px(8, tiny: 2)) }
        }
    }
}

/// How thick an arc of this size is.
func arcWidth(_ size: Double, _ theme: Theme) -> Double {
    theme.tiny ? 5 : min(size / 8, theme.skin.track == .thin ? theme.px(6) : theme.trackWidth * 1.5)
}

struct NumberFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: NumberModel

    var body: some View {
        let high = theme.control(.medium), look = look
        HStack(spacing: 2 * theme.metrics.gap) {
            if !model.label.isEmpty {
                Line(model.label, .text, theme.colors.background.on).width(model.width == .natural ? .natural : .fill, .leading)
            }
            HStack(spacing: 0) {
                sign(.minus, -1, look, high)
                ZStack {        // As wide as the widest, so that nothing moves
                    Line(model.widest, .title, look.ink).hidden()
                    Line(model.written, .title, look.ink)
                }
                .monospacedDigit()
                .padding(.horizontal, theme.px(16, tiny: 3))
                .width(model.label.isEmpty && model.width != .natural ? .fill : .natural)
                sign(.plus, 1, look, high)
            }
            .frame(minHeight: high)
            .box(look, theme.shape())
            .fixedSize(horizontal: !model.label.isEmpty, vertical: false)
            .layoutPriority(1)      // The label gives way, never the number
        }
        .width(model.width, .trailing)
        .contentShape(Rectangle())
        .onTapGesture { model.stage?.tap(model) }
        .stop(model, 0, theme.shape())
        .adjusts(model.called(.range), model.spoken) { by in model.byHand { model.nudge(by) } }
    }

    private var look: Look {
        var look = theme.controlLook(theme.oneBit ? .outline : .soft, .neutral, behind: behind)
        look.deep = false
        return look
    }

    private func sign(_ icon: ArxIcon, _ by: Int, _ look: Look, _ high: Double) -> some View {
        let possible = model.isKnown && (by > 0 ? model.value < model.max : model.value > model.min)
        let ground = look.filled ? theme.on(look.fill) : behind
        return IconView(icon, theme.icon(.small), possible ? ground.text(.primary) : ground.noFurther, heavy: true)
            .opacity(possible || !theme.oneBit ? 1 : 0)
            .frame(width: high, height: high)
            .onTap(of: model, by > 0 ? "more" : "less") { _ in
                model.tapHolds { model.byHand { model.nudge(by) } }        // Not if something is over it by now
            }
    }
}

struct RatingFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: RatingModel

    var body: some View {
        let each = theme.size(Sizes.ratingStar), icon = model.options.icon ?? .star
        HStack(spacing: 0) {
            ForEach(0..<max(0, Int(model.max)), id: \.self) { index in
                let lit = Double(index) < model.value
                let color = lit ? behind.mark(.primary) : behind.outlineFaint
                IconView(icon, each * 0.8, color)
                    .symbolVariant(lit ? .fill : .none)
                    .frame(width: each, height: each)
                    .onTap(of: model, "star-\(index)") { _ in
                        model.tapHolds { model.byHand { model.tapped(star: index + 1) } }
                    }
            }
        }
        .animation(theme.motion(.quick), value: model.value)
        .stop(model, 0, theme.shape())
        .adjusts(model.called, "\(Words.number(model.value, step: 1)) / \(Words.number(model.max, step: 1))") { by in model.byHand { model.nudge(by) } }
    }
}

struct ProgressFace: View {
    @Environment(\.arxTheme) private var theme
    let model: ProgressModel

    var body: some View {
        VStack(spacing: 0) {
            if !model.label.isEmpty {
                TrackHead(label: model.label, value: Words.percent(model.value), strong: false).padding(.horizontal, theme.px(2))
            }
            TrackBar(from: 0, to: model.value, color: theme.tone(model.options.tone).color).padding(.vertical, theme.px(3))
        }
        .width(model.width == .natural ? .fill : model.width)
        .animation(theme.motion(.normal), value: model.value)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.label.isEmpty ? ArxWords.progress : model.label))
        .accessibilityValue(Text(verbatim: Words.percent(model.value)))
    }
}

struct ProgressRingFace: View {
    @Environment(\.arxTheme) private var theme
    let model: ProgressRingModel

    var body: some View {
        let size = model.options.size > 0 ? Double(model.options.size) : theme.px(140, tiny: 40), width = arcWidth(size, theme)
        let words = model.words
        ZStack {
            ArcTrack(from: 0, to: model.value, width: width, start: 0, sweep: 360, color: theme.tone(model.options.tone).color)
            Line(words, theme.tiny ? .small : .title, theme.colors.background.on)
                .monospacedDigit().minimumScaleFactor(0.5).frame(width: (size - 2 * width) * 0.84)
        }
        .frame(width: size, height: size)
        .animation(theme.motion(.normal), value: model.value)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: ArxWords.progress))
        .accessibilityValue(Text(verbatim: words))
    }
}

struct GaugeFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: GaugeModel

    var body: some View {
        let options = model.options, size = options.size > 0 ? Double(options.size) : theme.px(300, tiny: 60)
        let words = model.words
        ZStack {
            Canvas { [theme, behind] context, _ in scale(context, size, theme, behind) }
            if model.isKnown { Needle(at: angle(model.value), size: size, reach: width(size) + theme.px(14)) }
            VStack(spacing: theme.px(6)) {
                Line(words, .title, theme.colors.background.on).monospacedDigit().minimumScaleFactor(0.4)
                if !model.label.isEmpty, !theme.tiny { Line(theme.label(model.label), .small, behind.muted) }
            }
            .frame(width: size * 0.6)
            .offset(y: size * 0.33)
        }
        .frame(width: size, height: size)
        .animation(theme.motion(.slow), value: model.value)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.label))
        .accessibilityValue(Text(verbatim: model.isKnown ? words : ArxWords.notKnown))
    }

    private func width(_ size: Double) -> Double { arcWidth(size, theme) * 2 / 3 }

    private func angle(_ value: Double) -> Double {
        let span = max(model.options.max - model.options.min, 0.0001)
        return Gap.start + Gap.sweep * clamp(0, (value - model.options.min) / span, 1)
    }

    private func scale(_ context: GraphicsContext, _ size: Double, _ theme: Theme, _ behind: Ground) {
        let middle = CGPoint(x: size / 2, y: size / 2), radius = size / 2 - 1, width = width(size)
        if model.options.bands.isEmpty || theme.oneBit {
            context.arc(middle, radius, theme.oneBit ? max(1, width / 3) : width, Gap.start, Gap.start + Gap.sweep, behind.outlineFaint)
        }
        var from = model.options.min
        for band in model.options.bands where !theme.oneBit {
            context.arc(middle, radius, width, angle(from) + (from > model.options.min ? 2 : 0), angle(band.to), theme.tone(band.tone).color)
            from = band.to
        }
        let marks = theme.tiny ? 6 : 10
        for index in 0...marks {
            let turn = Gap.start + Gap.sweep * Double(index) / Double(marks), outer = radius - width - theme.px(6, tiny: 1), long = index % (marks / 2) == 0
            context.line(point(on: middle, outer, turn), point(on: middle, outer - theme.px(long ? 16 : 8), turn), theme.px(long ? 4 : 2, tiny: 1), behind.mark(.neutral))
        }
    }
}

private struct Needle: View, Animatable {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    var at: Double
    let size: Double
    let reach: Double

    nonisolated var animatableData: Double {
        get { at }
        set { at = newValue }
    }

    var body: some View {
        Canvas { [theme, behind, at, size, reach] context, _ in
            let middle = CGPoint(x: size / 2, y: size / 2), hub = theme.px(12, tiny: 3)
            let color = theme.oneBit ? 0xFFFFFF : behind.mark(.primary)
            context.line(point(on: middle, -hub * 1.8, at), point(on: middle, size / 2 - reach, at), theme.px(6, tiny: 1), color, round: true)
            context.disc(middle, hub, color)
            context.disc(middle, hub / 2, theme.colors.background.color)
        }
    }
}

struct SpinnerFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let size: ArxSize

    var body: some View {
        SpinnerDrawing(size: theme.icon(size) * 1.25, color: behind.mark(.primary))
            .accessibilityHidden(false)
            .accessibilityElement()
            .accessibilityLabel(Text(verbatim: ArxWords.loading))
    }
}

struct SkeletonFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var swells = false
    let model: SkeletonModel

    var body: some View {
        let options = model.options, line = options.shape == .line, circle = options.shape == .circle
        let high = options.height > 0 ? Double(options.height) : line ? theme.fontSize(.text) * 0.75 + theme.px(4) : theme.control(.large)
        let shape = circle ? theme.circle : line ? theme.shape() : theme.cardShape
        Group {
            if theme.oneBit {
                shape.strokeBorder(.white, style: StrokeStyle(lineWidth: theme.stroke, dash: [3, 3]))
            } else {
                shape.fill(theme.skin.anywhere.skeletonFrom.color)
                    .overlay { shape.fill(theme.skin.anywhere.skeletonTo.color).opacity(swells ? 1 : 0) }
            }
        }
        .frame(width: circle || model.width == .natural ? high : nil, height: high)
        .width(circle ? .natural : model.width)
        .onAppear {
            guard theme.moves, !theme.oneBit else { return }
            withAnimation(.easeInOut(duration: 0.96).repeatForever(autoreverses: true)) { swells = true }
        }
        .accessibilityElement()
        .accessibilityLabel(Text(verbatim: ArxWords.loading))
    }
}

struct StatFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: StatModel

    var body: some View {
        let options = model.options, muted = behind.muted
        VStack(spacing: theme.px(4)) {
            HStack(spacing: theme.px(7)) {
                if let icon = options.icon { IconView(icon, theme.icon(.small), muted) }
                Line(theme.label(model.label), .small, muted)
            }
            HStack(alignment: .firstTextBaseline, spacing: theme.px(7)) {
                Line(options.value, .display, theme.colors.background.on).minimumScaleFactor(0.5)
                if !options.unit.isEmpty { Line(options.unit, .text, muted) }
            }
            .leftToRight()
            if !options.change.isEmpty {
                HStack(spacing: theme.px(3, tiny: 1)) {
                    if options.trend != .none { IconView(options.trend == .up ? .chevronUp : .chevronDown, theme.icon(.small) * 0.8, behind.text(options.changeTone), heavy: true) }
                    Line(options.change, .small, behind.text(options.changeTone))
                }
            }
        }
        .width(model.width)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.reads))
    }
}

struct SparklineFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: SparklineModel

    var body: some View {
        let options = model.options, width = model.width
        Canvas { [theme, behind, options] context, size in draw(context, size, options, theme, behind) }
            .frame(width: width == .natural ? theme.px(160, tiny: 60) : nil, height: options.height > 0 ? Double(options.height) : theme.px(84, tiny: 20))
            .width(width)
            .accessibilityElement()
            .accessibilityLabel(Text(verbatim: model.reads))
    }

    private func draw(_ context: GraphicsContext, _ size: CGSize, _ options: SparklineOptions, _ theme: Theme, _ behind: Ground) {
        let values = options.values, marked = values.indices.contains(options.marked) ? options.marked : values.count - 1, color = behind.mark(options.tone), area = CGRect(origin: .zero, size: size)
        guard options.bars else { return context.values(values, leastStep: options.leastStep, marked: marked, in: area, color, theme, behind) }
        guard let all = Series.summary(values) else { return }
        // They stand on 0, so it is their upper end that goes further
        let least = min(0, all.low), steps = options.leastStep.flatMap { $0.isFinite ? $0 * Double(Series.leastSteps) : nil } ?? 0, span = max(all.high - least, steps, 0.0001)
        let past = behind.pastBar(options.tone), each = area.width / Double(values.count), gap = max(1, each / 4)
        for (index, value) in values.enumerated() {
            guard let value, value.isFinite else { continue }
            let top = min(area.maxY - (value - least) / span * area.height, area.maxY - 2), last = index == marked
            let bar = CGRect(x: area.minX + Double(index) * each, y: top, width: each - gap, height: area.maxY - top)
            if theme.oneBit, !last {
                context.stroke(Path(bar.insetBy(dx: 0.5, dy: 0.5)), with: .color(color.color), lineWidth: 1)
            } else {
                let radius = min(theme.controlRadius(bar.width), theme.px(6), bar.height / 2)
                context.fill(Path(roundedRect: bar, cornerRadius: radius), with: .color((last ? color : past).color))
            }
        }
    }
}
