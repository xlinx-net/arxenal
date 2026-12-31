import ArxenalMath
import SwiftUI

// Round instruments: a level, a horizon, a compass, a barometer, the wind and a clock

struct LevelFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: LevelModel

    var body: some View {
        let options = model.options, x = model.x, y = model.y, range = options.range > 0 ? options.range : 10, isKnown = model.isKnown, isLevel = model.isLevel, two = options.twoAxes
        let wide = theme.size(Sizes.sensorsVialWidth), ratio = two ? 1 : wide / min(theme.size(Sizes.sensorsVialHeight), wide / 2)
        SensorFrame(model: model, isMiddle: true) {
            FacedFace(model: model, ratio: ratio, widest: two ? nil : wide) {
                Instrument(a: x.at, b: y.at) { [theme, behind] context, size, values in
                    let place = isKnown ? CGPoint(x: values.0 / range, y: values.1 / range) : nil
                    if two { Self.round(context, size, place, isLevel, theme, behind) } else { Self.vial(context, size, place, isLevel, theme, behind) }
                }
                .follows(x, theme.motion(.quick))
                .follows(y, theme.motion(.quick))
            }
        }
    }

    private static func colors(_ isLevel: Bool, _ theme: Theme, _ behind: Ground) -> (strong: ArxRGB, fill: ArxRGB) {
        let strong = theme.oneBit ? 0xFFFFFF : behind.mark(isLevel ? .success : .primary)
        return (strong, theme.oneBit ? 0 : behind.levelFill(isLevel: isLevel))
    }

    private static func round(_ context: GraphicsContext, _ size: CGSize, _ place: CGPoint?, _ isLevel: Bool, _ theme: Theme, _ behind: Ground) {
        let middle = CGPoint(x: size.width / 2, y: size.height / 2), radius = size.width / 2 - 1, line = theme.px(3, tiny: 1), edge = behind.outline, (strong, fill) = colors(isLevel, theme, behind)
        let bubble = max(3, size.width * 0.11), mark = bubble + 2 * line
        context.disc(middle, radius, fill)
        context.ring(middle, radius, line, edge)
        for angle in stride(from: 0.0, to: 360, by: 90) { context.line(point(on: middle, mark, angle), point(on: middle, radius - line, angle), 1, edge) }
        if !theme.tiny { context.ring(middle, (radius + mark) / 2, 1, edge) }
        context.ring(middle, mark, line, place == nil ? edge : strong)
        guard let place else { return }
        // It stops at the edge, in the direction where it is
        let far = max(1, hypot(place.x, place.y)), way = radius - bubble - 2 * line
        context.disc(CGPoint(x: middle.x + place.x / far * way, y: middle.y - place.y / far * way), bubble, strong)
    }

    private static func vial(_ context: GraphicsContext, _ size: CGSize, _ place: CGPoint?, _ isLevel: Bool, _ theme: Theme, _ behind: Ground) {
        let box = CGRect(origin: .zero, size: size), radius = theme.skin.controlRound >= 30 ? size.height / 2 : theme.controlRadius(size.height)
        let line = theme.px(3, tiny: 1), (strong, fill) = colors(isLevel, theme, behind), bubble = size.height / 2 - 2 * line, mark = bubble + 2 * line
        context.box(box, radius, fill)
        context.frame(box, radius, line, behind.outline)
        if let place { context.disc(CGPoint(x: size.width / 2 + clamp(-1, place.x, 1) * (size.width - size.height) / 2, y: size.height / 2), bubble, strong) }
        for side in [-1.0, 1] {
            let x = size.width / 2 + side * mark
            context.line(CGPoint(x: x, y: line), CGPoint(x: x, y: size.height - line), line, place == nil ? behind.outline : strong)
        }
    }
}

/// The sky, the ground, the edge between them and the lines beside it: one picture that turns as a whole, by minus the roll. Who leans to the right sees the world lean to
/// the left, so the right end of all of these lines goes up then.
struct Horizon {
    /// Points for a degree.
    let each: Double
    /// How far the edge is below the middle, before it is turned.
    let edge: Double
    /// From the picture as it lies to where it is on the face.
    let turned: CGAffineTransform

    init(pitch: Double, roll: Double, middle: CGPoint, radius: Double) {
        each = radius / 40
        edge = clamp(-90, pitch, 90) * each
        turned = CGAffineTransform(translationX: middle.x, y: middle.y).rotated(by: -roll * .pi / 180)
    }

    /// Where the line for so many degrees is, before it is turned. 0 is the edge.
    func height(_ degree: Double) -> Double { edge - degree * each }
    /// The ends of that line on the face, the left one first.
    func ends(_ degree: Double, half: Double) -> (left: CGPoint, right: CGPoint) {
        (CGPoint(x: -half, y: height(degree)).applying(turned), CGPoint(x: half, y: height(degree)).applying(turned))
    }
}

struct AttitudeFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: AttitudeModel

    var body: some View {
        let pitch = model.pitch, roll = model.roll, isKnown = model.isKnown
        SensorFrame(model: model, isMiddle: true) {
            FacedFace(model: model) {
                Instrument(a: pitch.at, b: roll.at) { [theme, behind] context, size, values in Self.draw(context, size, isKnown ? (values.0, values.1) : nil, theme, behind) }
                    .follows(pitch, theme.motion(.quick))
                    .follows(roll, theme.motion(.quick))
            }
        }
    }

    /// What it is on stays, and the sky and the ground move behind it. Without both values there is neither.
    static func draw(_ context: GraphicsContext, _ size: CGSize, _ at: (pitch: Double, roll: Double)?, _ theme: Theme, _ behind: Ground) {
        let middle = CGPoint(x: size.width / 2, y: size.height / 2), radius = size.width / 2 - 1, line = theme.px(3, tiny: 1), edge = behind.outline
        guard let at else {
            context.ring(middle, radius, line, edge)
            context.line(CGPoint(x: middle.x - radius / 2, y: middle.y), CGPoint(x: middle.x + radius / 2, y: middle.y), line, edge)
            return
        }
        let colors = behind.horizon, horizon = Horizon(pitch: at.pitch, roll: at.roll, middle: middle, radius: radius)
        var world = context
        world.clip(to: Path(ellipseIn: CGRect(x: middle.x - radius, y: middle.y - radius, width: 2 * radius, height: 2 * radius)))
        world.concatenate(horizon.turned)
        world.box(CGRect(x: -2 * radius, y: -4 * radius, width: 4 * radius, height: 8 * radius), 0, colors.sky)
        world.box(CGRect(x: -2 * radius, y: horizon.edge, width: 4 * radius, height: 8 * radius), 0, colors.ground)
        // A line for every ten degrees, as long as it stays on the face. Only few on a tiny one
        for degree in stride(from: -90, through: 90, by: theme.tiny ? 20 : 10) where degree != 0 && !(theme.tiny && theme.oneBit) {
            let y = horizon.height(Double(degree)), half = radius * (degree % 20 == 0 ? 0.3 : 0.18)
            guard abs(y) <= radius * 0.72 else { continue }
            world.line(CGPoint(x: -half, y: y), CGPoint(x: half, y: y), theme.px(2, tiny: 1), degree > 0 ? colors.onSky : colors.onGround)
        }
        if !theme.tiny { world.line(CGPoint(x: 0, y: -radius + line), CGPoint(x: 0, y: -radius + line + theme.px(16)), theme.px(5), colors.onSky) }        // How far it is rolled
        context.ring(middle, radius, line, edge)
        // What it is on: two wings and a point. They have to be seen on both
        let wing = radius * 0.34, from = radius * 0.16, thick = theme.px(7, tiny: 1), color = colors.wings, around = theme.px(3, tiny: 1)
        for (more, color) in [(around, color.inkOn), (0, color)] {
            for side in [-1.0, 1] {
                context.line(CGPoint(x: middle.x + side * (from - more), y: middle.y), CGPoint(x: middle.x + side * (from + wing + more), y: middle.y), thick + 2 * more, color, round: !theme.tiny)
            }
            context.disc(middle, theme.px(5, tiny: 1) + more, color)
        }
        if !theme.tiny { context.line(CGPoint(x: middle.x, y: middle.y - radius + line), CGPoint(x: middle.x, y: middle.y - radius + line + theme.px(10)), theme.px(5), color) }
    }
}

struct CompassFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: CompassModel

    var body: some View {
        let at = model.at, to = model.to, fixed = model.options.fixed, degrees = model.degrees, letters = CompassPoint.letters(model.point), points = [0, 4, 8, 12].map(CompassPoint.letters)
        SensorFrame(model: model, isMiddle: true) {
            FacedFace(model: model) {
                Instrument(a: at.at, b: to.at) { [theme, behind] context, size, values in
                    Self.draw(context, size, at.isKnown ? values.0 : nil, to.isKnown ? values.1 : nil, fixed, points, theme, behind)
                }
                .follows(at, theme.motion(.normal))
                .follows(to, theme.motion(.normal))
                .overlay {
                    if !theme.tiny {        // There it has no room in the middle
                        GeometryReader { space in
                            VStack(spacing: theme.px(2)) {
                                Line(degrees.map { Words.degrees(Double($0)) } ?? unknownText, .title, degrees == nil ? behind.muted : behind.text).monospacedDigit().minimumScaleFactor(0.5)
                                if degrees != nil { Line(letters, .small, behind.muted).minimumScaleFactor(0.5) }
                            }
                            .frame(width: space.size.width * (fixed ? 0.32 : 0.44))
                            .background { if fixed, degrees != nil { Circle().fill(behind.color.color).padding(-theme.px(4)).aspectRatio(1, contentMode: .fill) } }
                            .frame(width: space.size.width, height: space.size.height)
                        }
                    }
                }
            }
        }
    }

    private static func draw(_ context: GraphicsContext, _ size: CGSize, _ at: Double?, _ to: Double?, _ fixed: Bool, _ points: [String], _ theme: Theme, _ behind: Ground) {
        let middle = CGPoint(x: size.width / 2, y: size.height / 2), radius = size.width / 2 - 1, edge = behind.outline, out = radius - theme.px(8, tiny: 2)
        // Up is where it points, or north. Without a heading nothing says where north is
        let zero = fixed ? 0 : -(at ?? 0), face: Face = theme.tiny || size.width < theme.px(180) ? .small : .text, cap = theme.fontSize(face) * 0.7
        context.ring(middle, radius, theme.px(3, tiny: 1), edge)
        for degree in stride(from: 0, to: 360, by: theme.tiny ? 45 : 15) where degree % 90 != 0 {
            context.line(point(on: middle, out, Double(degree) + zero), point(on: middle, out - theme.px(degree % 45 == 0 ? 12 : 7, tiny: 2), Double(degree) + zero), theme.px(2, tiny: 1), edge)
        }
        let far = out - (theme.tiny ? 4 : cap / 2 + theme.px(2))
        for (index, letters) in points.enumerated() {
            let color = at == nil ? behind.muted : index > 0 ? behind.text : theme.oneBit ? 0xFFFFFF : behind.text(.danger)
            context.words(letters, face, color, at: point(on: middle, far, Double(index) * 90 + zero), theme)
        }
        if let to, at != nil || fixed {
            let size = theme.px(9, tiny: 2), place = point(on: middle, radius - size / 2, to + zero)
            context.disc(place, size + theme.px(3, tiny: 1), behind.color)
            context.disc(place, size, theme.oneBit ? 0xFFFFFF : behind.mark(.success))
        }
        guard let at else { return }
        // A needle that turns, or a mark that says where up is, inside of the letters
        let tip = far - cap / 2 - theme.px(8, tiny: 2), angle = fixed ? at : 0, base = tip * (theme.tiny ? -0.6 : fixed ? 0.66 : 0.8), half = tip * (theme.tiny ? 0.5 : fixed ? 0.15 : 0.12)
        context.shape([point(on: middle, tip, angle), point(on: middle, base, beside: half, angle), point(on: middle, base, beside: -half, angle)], theme.oneBit ? 0xFFFFFF : behind.mark(.primary))
    }
}

struct BarometerFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: BarometerModel

    var body: some View {
        let at = model.at, share = model.share, value = model.options.value.known, before = value.flatMap { value in model.change.map { share(value - $0) } }
        SensorFrame(model: model, isMiddle: true) {
            FacedFace(model: model) {
                Instrument(a: at.at) { [theme, behind] context, size, values in Self.draw(context, size, at.isKnown ? share(values.0) : nil, before, theme, behind) }
                    .follows(at, theme.motion(.slow))
                    .overlay {
                        GeometryReader { space in
                            VStack(spacing: theme.px(2, tiny: 0)) {
                                Line(theme.tiny ? model.valueNumber : model.valueText, theme.tiny ? .small : .title, value == nil ? behind.muted : behind.text).monospacedDigit().minimumScaleFactor(0.4)
                                    .background { if theme.tiny { behind.color.color } }
                                // Which way it goes, between the number and the edge
                                if !theme.tiny, value != nil, let by = model.changed3 {
                                    IconView(by > 0 ? .chevronUp : by < 0 ? .chevronDown : .minus, theme.icon(.small) * 0.8, theme.oneBit ? 0xFFFFFF : behind.mark(model.trend?.tone ?? .neutral), heavy: true)
                                }
                            }
                            .frame(width: space.size.width * (theme.tiny ? 0.86 : 0.54))
                            .position(x: space.size.width / 2, y: space.size.height * (theme.tiny ? 0.8 : 0.79))
                        }
                    }
            }
        }
    }

    private static func draw(_ context: GraphicsContext, _ size: CGSize, _ at: Double?, _ before: Double?, _ theme: Theme, _ behind: Ground) {
        let middle = CGPoint(x: size.width / 2, y: size.height / 2), radius = size.width / 2 - 1, line = theme.px(3, tiny: 1), marks = theme.tiny ? 5 : 20
        func angle(_ share: Double) -> Double { Gap.start + Gap.sweep * share }
        context.ring(middle, radius, line, behind.outline)
        for mark in 0...marks {
            let turn = angle(Double(mark) / Double(marks)), outer = radius - line - theme.px(6, tiny: 1), long = mark % 5 == 0
            context.line(point(on: middle, outer, turn), point(on: middle, outer - theme.px(long ? 15 : 7, tiny: 2), turn), theme.px(long ? 4 : 2, tiny: 1), behind.muted)
        }
        guard let at else { return }
        let far = radius - line - theme.px(18, tiny: 3), hub = theme.px(9, tiny: 2), needle = theme.oneBit ? 0xFFFFFF : behind.mark(.primary)
        // Where the needle was three hours ago
        if let before, !theme.tiny { context.line(point(on: middle, far * 0.55, angle(before)), point(on: middle, far, angle(before)), theme.px(3), behind.outline) }
        context.line(point(on: middle, -far * 0.16, angle(at)), point(on: middle, far, angle(at)), theme.px(5, tiny: 1), needle, round: !theme.tiny)
        context.disc(middle, hub, needle)
        context.disc(middle, hub / 2, behind.color)
    }
}

struct WindFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: WindModel

    var body: some View {
        let from = model.from, tone = model.zone?.tone ?? .primary, points = [0, 4, 8, 12].map(CompassPoint.letters)
        SensorFrame(model: model, isMiddle: true) {
            FacedFace(model: model) {
                Instrument(a: from.at) { [theme, behind] context, size, values in Self.draw(context, size, from.isKnown ? values.0 : nil, tone == .success ? .primary : tone, points, theme, behind) }
                    .follows(from, theme.motion(.normal))
                    .overlay {
                        if !theme.tiny {
                            GeometryReader { space in
                                VStack(spacing: theme.px(2)) {
                                    Line(model.number.isEmpty ? unknownText : model.number, .display, model.number.isEmpty ? behind.muted : behind.text).monospacedDigit().minimumScaleFactor(0.3)
                                    if !model.number.isEmpty { Line(model.unitLabel, .small, behind.muted) }
                                }
                                .frame(width: space.size.width * 0.46, height: space.size.height * 0.5)
                                .frame(width: space.size.width, height: space.size.height)
                            }
                        }
                    }
            }
        }
    }

    private static func draw(_ context: GraphicsContext, _ size: CGSize, _ from: Double?, _ tone: Tone, _ points: [String], _ theme: Theme, _ behind: Ground) {
        let middle = CGPoint(x: size.width / 2, y: size.height / 2), radius = size.width / 2 - 1, face: Face = theme.tiny || size.width < theme.px(180) ? .small : .text, cap = theme.fontSize(face) * 0.7
        let ring = radius - (theme.tiny ? 4 : cap / 2)
        // The letters stand in the ring, which has a gap for each
        let gap = asin(min(0.9, (theme.tiny ? 6 : cap) / max(1, ring))) * 180 / .pi + (theme.tiny ? 2 : 4)
        for (index, letters) in points.enumerated() {
            let at = Double(index) * 90
            context.arc(middle, ring, theme.px(3, tiny: 1), at + gap, at + 90 - gap, behind.outline)
            context.words(letters, face, behind.muted, at: point(on: middle, ring, at), theme)
        }
        guard let from else { return }
        // An arrow in the ring, from where it comes and to the middle
        let out = ring + theme.px(10, tiny: 2), tip = ring * 0.62, half = theme.px(15, tiny: 3)
        context.disc(point(on: middle, (out + tip) / 2, from), (out - tip) / 2 + theme.px(8, tiny: 1), behind.color)
        context.shape([point(on: middle, tip, from), point(on: middle, out, beside: half, from), point(on: middle, out - half * 0.4, from), point(on: middle, out, beside: -half, from)],
                      theme.oneBit ? 0xFFFFFF : behind.mark(tone))
    }
}

struct ClockFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: ClockModel

    var body: some View {
        Group {
            if model.options.digits { digits } else {
                FacedFace(model: model) {
                    Canvas { [theme, behind, time = model.time] context, size in Self.draw(context, size, time, theme, behind) }
                }
            }
        }
        .width(model.width)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.reads))
    }

    private var digits: some View {
        VStack(alignment: theme.tiny ? .leading : .center, spacing: theme.px(8, tiny: 2)) {
            HStack(alignment: .firstTextBaseline, spacing: theme.px(8, tiny: 3)) {
                Line(model.digits, theme.tiny ? .small : .display, model.isKnown ? behind.text : behind.muted).monospacedDigit().minimumScaleFactor(0.4)
                if !model.half.isEmpty { Line(model.half, theme.tiny ? .small : .text, behind.muted) }
            }
            .leftToRight()
            if !model.label.isEmpty { Line(theme.label(model.label), .small, behind.muted) }
            if !model.isKnown { Line(model.caption(tiny: theme.tiny), theme.tiny ? .small : .text, behind.muted) }
        }
    }

    private static func draw(_ context: GraphicsContext, _ size: CGSize, _ time: TimeOfDay?, _ theme: Theme, _ behind: Ground) {
        let middle = CGPoint(x: size.width / 2, y: size.height / 2), wide = size.width, radius = wide / 2 - 1, out = radius - theme.px(8, tiny: 2)
        context.ring(middle, radius, theme.px(3, tiny: 1), behind.outline)
        for minute in stride(from: 0, to: 60, by: theme.tiny ? 15 : wide < theme.px(150) ? 5 : 1) {
            let turn = Double(minute) * 6, isHour = minute % 5 == 0
            context.line(point(on: middle, out, turn), point(on: middle, out - theme.px(minute % 15 == 0 ? 18 : isHour ? 12 : 5, tiny: 2), turn), theme.px(isHour ? 4 : 2, tiny: 1), isHour ? behind.muted : behind.outline)
        }
        guard let hands = time?.hands else { return }
        func hand(_ angle: Double, _ far: Double, _ back: Double, _ width: Double, _ color: ArxRGB) {
            context.line(point(on: middle, -out * back, angle), point(on: middle, out * far, angle), width, color, round: true)
        }
        let accent = theme.oneBit ? 0xFFFFFF : behind.mark(.primary)
        hand(hands.hour, 0.52, 0, theme.tiny ? 3 : max(3, wide * 0.04), behind.text)
        hand(hands.minute, 0.8, 0, theme.tiny ? 1 : max(2, wide * 0.025), behind.text)
        if let second = hands.second { hand(second, 0.88, 0.16, max(1, wide * 0.01), accent) }
        context.disc(middle, theme.tiny ? 2 : max(3, wide * 0.03), accent)
    }
}
