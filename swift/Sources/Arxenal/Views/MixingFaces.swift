import ArxenalMath
import SwiftUI

struct StereoMeterFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var size = CGSize.zero
    let model: StereoMeterModel

    private var isUpright: Bool { model.options.upright }
    private var bar: Double { theme.size(Sizes.stereoMeterBar) }
    private var lamp: Double { isUpright ? theme.px(11, tiny: 3) : theme.px(18, tiny: 4) }

    var body: some View {
        let options = model.options, length = options.length > 0 ? Double(options.length) : theme.size(model.shortSize ?? Sizes.faderLength), sides = model.sides
        let shows = VStack(spacing: theme.px(isUpright ? 14 : 4, tiny: 1)) {
            if !model.label.isEmpty, !isUpright { TrackHead(label: model.label, value: model.loudest, strong: false) }
            bars(sides, length)
            if let alike = model.correlation { correlation(alike).frame(minWidth: isUpright ? theme.px(46, tiny: 10) : nil) }
            if !model.label.isEmpty, isUpright, !theme.tiny { Line(model.label, .small, behind.muted).minimumScaleFactor(0.7) }
        }
        Group {
            if isUpright { shows.fixedSize(horizontal: true, vertical: true) } else { shows.width(model.width == .natural ? .fill : model.width) }
        }
        .leftToRight()
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.reads))
        .overlay(alignment: isUpright ? .top : .topTrailing) { if options.onClear != nil { clear(sides.count) } }
    }

    private func bars(_ sides: [StereoMeterModel.Side], _ length: Double) -> some View {
        let gap = theme.px(5, tiny: 1), lines = model.options.ruler && !theme.tiny ? ruler(isUpright ? length : size.width) : []
        return Group {
            if isUpright {
                HStack(alignment: .bottom, spacing: gap) {
                    HStack(alignment: .bottom, spacing: gap) { ForEach(sides, id: \.word) { side in VStack(spacing: gap) { light(side); track(side).frame(width: bar, height: length) } } }
                    if !lines.isEmpty {
                        ZStack(alignment: .bottomLeading) {
                            Line(widest(lines), .small, 0).hidden().fixedSize()
                            ForEach(lines, id: \.value) { line in Line(line.says, .small, behind.muted).fixedSize().frame(height: 0).offset(y: -model.way.share(of: line.value) * length) }
                        }
                        .frame(height: length, alignment: .bottom)
                    }
                }
            } else {
                VStack(spacing: gap) {
                    VStack(spacing: gap) { ForEach(sides, id: \.word) { side in HStack(spacing: theme.px(8, tiny: 2)) { track(side).frame(height: bar).onGeometryChange(for: CGSize.self) { $0.size } action: { size = $0 }; light(side) } } }
                    if !lines.isEmpty {
                        ZStack(alignment: .leading) {
                            Line(" ", .small, 0).hidden()
                            ForEach(lines, id: \.value) { line in
                                let wide = theme.wide(line.says)
                                Line(line.says, .small, behind.muted).fixedSize().frame(width: wide).offset(x: max(0, model.way.share(of: line.value) * size.width - wide / 2))
                            }
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                    }
                }
            }
        }
    }

    private func widest(_ lines: [(value: Double, says: String)]) -> String { lines.map(\.says).max { $0.count < $1.count } ?? "" }
    /// Without those that would run into the one before.
    private func ruler(_ length: Double) -> [(value: Double, says: String)] {
        guard length > 0 else { return [] }
        let way = model.way
        var end = -Double.infinity
        return way.ruled(most: max(2, Int(isUpright ? length / (2 * theme.smallCapital + theme.px(8)) : length / theme.px(52)))).compactMap { value in
            let says = Words.number(value, step: model.options.step), long = isUpright ? theme.smallCapital : theme.wide(says), at = way.share(of: value) * length - long / 2
            guard at >= end + theme.px(6) else { return nil }
            end = at + long
            return (value, says)
        }
    }

    private func track(_ side: StereoMeterModel.Side) -> some View {
        let lit = model.lit(side), color = behind.mark(model.tone(at: side.now ?? model.options.min)), thick = max(2, theme.px(4))
        return GeometryReader { space in
            let long = isUpright ? space.size.height : space.size.width
            TrackBar(from: lit.lowerBound, to: lit.upperBound, color: color, high: bar).frame(width: long, height: bar).rotationEffect(.degrees(isUpright ? -90 : 0)).position(x: space.size.width / 2, y: space.size.height / 2)
            if let peak = side.peak {
                let at = model.way.share(of: peak) * (long - thick) + thick / 2, reach = bar + theme.px(4, tiny: 0)
                Rectangle().fill(behind.mark(model.tone(at: peak)).color).frame(width: isUpright ? reach : thick, height: isUpright ? thick : reach)
                    .position(x: isUpright ? space.size.width / 2 : at, y: isUpright ? long - at : space.size.height / 2)
            }
        }
    }

    @ViewBuilder private func light(_ side: StereoMeterModel.Side) -> some View {
        if model.hasLamps {
            let shape = RoundedRectangle(cornerRadius: theme.px(3, tiny: 0)), color = side.isClipped ? behind.mark(.danger) : behind.dividingLine
            ZStack { if side.isClipped { shape.fill(color.color) }; shape.strokeBorder(color.color, lineWidth: max(1, theme.px(2))) }.frame(width: isUpright ? bar : lamp, height: isUpright ? lamp : bar)
        }
    }

    /// Its middle is 0. To the right of that both sides are alike.
    private func correlation(_ alike: Double) -> some View {
        Canvas { [theme, behind] context, size in
            let radius = theme.px(7, tiny: 2), y = size.height / 2, from = radius, long = size.width - 2 * radius
            context.line(CGPoint(x: from, y: y), CGPoint(x: from + long, y: y), max(1, theme.px(4)), behind.dividingLine)
            context.line(CGPoint(x: from + long / 2, y: 0), CGPoint(x: from + long / 2, y: size.height), max(1, theme.px(2)), behind.muted)
            context.disc(CGPoint(x: from + long * (alike + 1) / 2, y: y), radius, behind.mark(alike < 0 ? .danger : .success))
        }
        .frame(height: theme.px(18, tiny: 4))
    }

    private func clear(_ sides: Int) -> some View {
        let across = Double(sides) * bar + Double(sides - 1) * theme.px(5, tiny: 1) + theme.px(10, tiny: 2), along = lamp + theme.px(10, tiny: 2), head = model.label.isEmpty || isUpright ? 0 : (theme.tiny ? theme.fontSize(.text) : theme.size(Sizes.sliderHead)) + theme.px(4, tiny: 1)
        return StopButton(model: model, label: model.clearName) { _ in Color.clear.frame(width: isUpright ? across : along, height: isUpright ? along : across) }
            .stop(model, 0, theme.shape(most: 6))
            .offset(x: isUpright ? 0 : theme.px(5, tiny: 1), y: head - theme.px(5, tiny: 1))
    }
}

struct LetterFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: LetterModel

    var body: some View {
        let side = theme.size(Sizes.mixerStripSwitch), shape = theme.shape(most: 8)
        StopButton(model: model, label: model.label) { pressed in
            var look = theme.controlLook(model.isOn ? .solid : .soft, model.isOn ? model.tone : .neutral, pressed: pressed, behind: behind)
            let _ = (look.deep = false, look.shines = false)
            Line(model.letter, .small, look.ink).minimumScaleFactor(0.6).frame(width: side, height: side).box(look, shape)
        }
        .accessibilityAddTraits(model.isOn ? .isSelected : [])
        .stop(model, 0, shape)
    }
}

struct MixerStripFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: MixerStripModel

    var body: some View {
        let switches = MixerStripModel.Switch.allCases.compactMap { model.switches[$0] }
        VStack(spacing: theme.px(8, tiny: 1)) {
            if !model.label.isEmpty { Line(theme.label(model.label), .small, behind.text).minimumScaleFactor(0.6) }
            if let dial = model.dial { ComponentFrame(model: dial, content: nil) }
            if !switches.isEmpty { HStack(spacing: theme.px(3, tiny: 0)) { ForEach(switches, id: \.serial) { ComponentFrame(model: $0, content: nil) } } }
            HStack(alignment: .bottom, spacing: theme.px(4, tiny: 1)) {
                ComponentFrame(model: model.fader, content: nil)
                if model.hasMeter { ComponentFrame(model: model.meter, content: nil).padding(.bottom, theme.size(Sizes.faderCapHeight) / 2 + theme.px(8, tiny: 1)) }       // Its bars are as high as the way of the fader
            }
            if !theme.tiny { Line(model.fader.written, .small, behind.muted).monospacedDigit().minimumScaleFactor(0.6) }
        }
        .frame(minWidth: theme.size(Sizes.mixerStripWidth))
        .fixedSize()
        .leftToRight()
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.reads))
    }
}

// MARK: - Transport

struct TransportFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: TransportModel

    var body: some View {
        VStack(spacing: theme.px(16, tiny: 2)) {
            if !model.placeWords.isEmpty {
                VStack(spacing: 0) {
                    Line(model.placeWords, theme.tiny ? .text : .title, behind.text)
                    if !model.timeWords.isEmpty { Line(model.timeWords, .small, behind.muted) }
                }
                .monospacedDigit()
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(verbatim: model.reads))
            }
            row(0, gap: theme.px(22, tiny: 6))
            row(1, gap: theme.px(16, tiny: 3))
            row(2, gap: theme.px(16, tiny: 3), plain: model.index("-tempo") == nil ? model.tempoWords : "")
            row(3, gap: theme.px(16, tiny: 3), plain: model.index("-loop-from") == nil ? model.loopWords : "")
        }
        .frame(maxWidth: model.isLarge ? theme.px(340, tiny: 100) : nil)
        .leftToRight()
        .accessibilityElement(children: .contain)
    }

    @ViewBuilder private func row(_ row: Int, gap: Double, plain: String = "") -> some View {
        let all = model.row(row)
        if !all.isEmpty { HStack(spacing: gap) { ForEach(all, id: \.self) { piece in if model.pieces[there: piece]?.way != nil { number(piece) } else { button(piece, row == 0) } } } }
        if !plain.isEmpty { Line(plain, .small, behind.muted).monospacedDigit() }
    }

    private func button(_ piece: Int, _ isMain: Bool) -> some View {
        let role = model.role(piece), isOn = model.pieces[there: piece]?.isOn == true, play = role == .play, stop = model.stop(of: piece) ?? 0, size = theme.control(play ? .large : .medium)
        let variant: Variant = play || !isMain && isOn ? .solid : isMain ? .ghost : .soft, tone: Tone = play || isOn && role != .record ? .primary : isOn ? .danger : .neutral
        return StopButton(model: model, stop: stop, label: model.drawnName(piece)) { pressed in
            let look = theme.controlLook(variant, tone, pressed: pressed, behind: behind)
            Group {
                if role == .tap { Line(model.name(of: piece), .text, look.ink).padding(.horizontal, theme.px(16, tiny: 2)).fixedSize() } else {
                    IconView(icon(role, isOn), theme.tiny ? 11 : size * (isMain ? 0.52 : 0.44), look.ink).contentTransition(.symbolEffect(.replace)).frame(width: size)
                }
            }
            .frame(height: size)
            .box(look, theme.shape())
        }
        .accessibilityAddTraits(!isMain && isOn ? .isSelected : [])
        .dim(model, unless: !model.isDim(piece))
        .disabled(model.isDim(piece)).modifier(MoreToHear(words: model.whyNot(piece)))
        .modifier(Beat(isOn: role == .tap, model: model, stop: stop))
        .stop(model, stop, theme.shape())
    }

    /// When the finger comes down is the beat, and not when it goes up again.
    private struct Beat: ViewModifier {
        let isOn: Bool
        let model: TransportModel
        let stop: Int
        func body(content: Content) -> some View {
            if isOn {
                content.allowsHitTesting(false).overlay {
                    Color.clear.contentShape(Rectangle()).accessibilityHidden(true).fingers { finger in
                        switch finger.phase {
                        case .came: if model.stage?.reaches(model) == true { model.stage?.during(finger.at) { model.tapNow() } }
                        case .went: if model.stage?.reaches(model) == true { model.stage?.focus(model, stop: stop) }
                        case .moved, .lost: break
                        }
                    }
                }
            } else {
                content
            }
        }
    }

    private func icon(_ role: TransportModel.Role, _ isOn: Bool) -> ArxIcon {
        switch role {
        case .previous: .previous
        case .play: isOn ? .pause : .play
        case .next: .next
        case .stop: .stop
        case .record: .record
        case .loop: .repeat
        case .metronome: .metronome
        default: .play
        }
    }

    private func number(_ piece: Int) -> some View {
        var look = theme.controlLook(theme.oneBit ? .outline : .soft, .neutral, behind: behind)
        look.deep = false
        let high = theme.control(.medium), stop = model.stop(of: piece) ?? 0, isHeld = model.seenInHand == piece, ground = look.filled ? theme.on(look.fill) : behind
        return HStack(spacing: 0) {
            sign(.minus, -1, piece, ground, high)
            Line(model.written(piece), .text, isHeld ? ground.text(.primary) : look.ink).monospacedDigit().minimumScaleFactor(0.5).frame(maxWidth: .infinity)
            sign(.plus, 1, piece, ground, high)
        }
        .frame(minHeight: high)
        .box(look, theme.shape())
        .contentShape(Rectangle())
        .onTapGesture { model.stage?.tap(model, stop: stop) }
        .dim(model, unless: model.can(piece))
        .stop(model, stop, theme.shape())
        .adjusts(model.name(of: piece), model.heard(piece)) { model.changeByHand(piece, by: $0) }
        .disabled(!model.can(piece)).modifier(MoreToHear(words: model.whyNot(piece)))
    }
    private func sign(_ icon: ArxIcon, _ by: Int, _ piece: Int, _ ground: Ground, _ high: Double) -> some View {
        IconView(icon, theme.tiny ? 6 : theme.px(18), model.canGo(piece, by: by) ? ground.text(.primary) : ground.noFurther, heavy: true)
            .frame(width: theme.tiny ? 8 : high * 0.62, height: high)
            .onTap(of: model, "\(piece)\(by > 0 ? "more" : "less")") { _ in model.step(piece, by: by) }
    }
}
