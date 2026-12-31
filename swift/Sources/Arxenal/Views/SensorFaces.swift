import ArxenalMath
import SwiftUI

// What the displays of sensors share: where the label, the value and the notes stand, and what moves

/// Draws with up to three values that are on their way to others. Without motion they are there at once.
struct Instrument: View, Animatable {
    typealias Values = (Double, Double, Double)
    var a = 0.0
    var b = 0.0
    var c = 0.0
    let draw: @MainActor (GraphicsContext, CGSize, Values) -> Void

    nonisolated var animatableData: AnimatablePair<Double, AnimatablePair<Double, Double>> {
        get { AnimatablePair(a, AnimatablePair(b, c)) }
        set { (a, b, c) = (newValue.first, newValue.second.first, newValue.second.second) }
    }

    var body: some View {
        Canvas { [draw, a, b, c] context, size in draw(context, size, (a, b, c)) }.accessibilityHidden(true)
    }
}

extension View {
    /// What follows a value moves there, unless nobody knew it before.
    func follows(_ value: Moving, _ motion: Animation?) -> some View { animation(value.moves ? motion : nil, value: value) }
}

extension GraphicsContext {
    func ring(_ center: CGPoint, _ radius: Double, _ width: Double, _ color: ArxRGB) { arc(center, radius, width, 0, 360, color) }
    func box(_ rect: CGRect, _ radius: Double, _ color: ArxRGB) {
        guard rect.width > 0, rect.height > 0 else { return }
        fill(Path(roundedRect: rect, cornerRadius: Swift.min(radius, rect.width / 2, rect.height / 2)), with: .color(color.color))
    }
    func frame(_ rect: CGRect, _ radius: Double, _ width: Double, _ color: ArxRGB) {
        let inner = rect.insetBy(dx: width / 2, dy: width / 2)
        guard inner.width > 0, inner.height > 0 else { return }
        stroke(Path(roundedRect: inner, cornerRadius: Swift.max(0, Swift.min(radius - width / 2, inner.width / 2, inner.height / 2))), with: .color(color.color), lineWidth: width)
    }
    func shape(_ points: [CGPoint], _ color: ArxRGB) {
        var path = Path()
        path.addLines(points)
        path.closeSubpath()
        fill(path, with: .color(color.color))
    }
    func words(_ text: String, _ face: Face, _ color: ArxRGB, at place: CGPoint, _ theme: Theme, anchor: UnitPoint = .center) {
        draw(resolve(Text(verbatim: text).font(theme.font(face).monospacedDigit()).foregroundStyle(color.color)), at: place, anchor: anchor)
    }
}

/// So far out from the middle in a direction, and so far beside that.
func point(on center: CGPoint, _ along: Double, beside: Double, _ degrees: Double) -> CGPoint {
    let out = point(on: center, along, degrees)
    return point(on: out, beside, degrees + 90)
}

/// A display with how old it is below, and what the sensor can be told. All of the display is read as one thing.
struct SensorFrame<Content: View>: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: any SensedDrawing
    var isMiddle = false
    @ViewBuilder let content: Content

    var body: some View {
        VStack(alignment: isMiddle ? .center : .leading, spacing: theme.px(16, tiny: 3)) {
            VStack(alignment: isMiddle ? .center : .leading, spacing: theme.px(8, tiny: 2)) {
                content
                if let age = model.age { Line(Words.sentence(Words.age(age)), .small, behind.muted).minimumScaleFactor(0.7) }
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: model.reads))
            if let part = model.part { ComponentFrame(model: part, content: nil) }
        }
        .width(model.width == .natural && !isMiddle ? .fill : model.width, isMiddle ? .center : .leading)
    }
}

/// A number as large as fits, with a smaller unit after it.
struct LargeNumber: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    /// Empty: it isn't known.
    let number: String
    let unit: String
    var isMuted = false
    var isMiddle = false

    var body: some View {
        let isKnown = !number.isEmpty, isClose = Words.after(unit: unit) == unit         // As in 50% and 21°
        HStack(alignment: .firstTextBaseline, spacing: theme.px(isClose ? 3 : 8, tiny: isClose ? 1 : 3)) {
            Line(isKnown ? number : unknownText, theme.tiny ? .small : .display, isKnown && !isMuted ? behind.text : behind.muted).monospacedDigit().minimumScaleFactor(0.35).layoutPriority(2)      // Rather no unit than no number
            if isKnown, !unit.isEmpty { Line(unit, theme.tiny ? .small : .text, behind.muted).minimumScaleFactor(0.6).layoutPriority(1) }
        }
        .leftToRight()
        .frame(maxWidth: .infinity, alignment: isMiddle ? .center : .leading)
        .frame(height: theme.tiny ? nil : theme.fontSize(.display) * 0.9)
    }
}

/// A label with its value across from it, a picture below, and up to two notes under that.
struct MeasuredFace<Picture: View>: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: any MeasuredDrawing
    let high: Double
    @ViewBuilder let picture: Picture

    var body: some View {
        SensorFrame(model: model) {
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: theme.metrics.gap) {
                    Line(model.title, .text, behind.text).minimumScaleFactor(0.7).frame(maxWidth: .infinity, alignment: .leading)
                    Line(model.valueText.isEmpty ? unknownText : model.valueText, theme.tiny ? .small : .title, model.isValueMuted ? behind.muted : model.valueTone.map(behind.text) ?? behind.text)
                        .monospacedDigit().minimumScaleFactor(0.6).layoutPriority(1)
                }
                .frame(minHeight: theme.size(Sizes.sliderHead))
                picture.frame(height: high).frame(maxWidth: .infinity)
                if model.hasNotes { notes.padding(.top, theme.px(4, tiny: 2)) }
            }
        }
    }

    private var notes: some View {
        let left = Words.sentence(model.valueText.isEmpty ? ArxWords.notKnown : model.note), right = Words.sentence(model.aside)
        return Group {
            if theme.hasLargeText, !left.isEmpty, !right.isEmpty {
                ViewThatFits(in: .horizontal) {
                    notes(left, right)
                    VStack(alignment: .leading, spacing: 0) {
                        note(left)
                        note(right)
                    }
                }
            } else {
                notes(left, right)
            }
        }
    }
    private func notes(_ left: String, _ right: String) -> some View {
        // Beside each other, or below where nothing fits there
        let layout = theme.tiny ? AnyLayout(VStackLayout(alignment: .leading, spacing: 2)) : AnyLayout(HStackLayout(alignment: .firstTextBaseline, spacing: theme.metrics.gap))
        return layout {
            if !left.isEmpty { note(left) }
            if !theme.tiny { Spacer(minLength: 0) }
            if !right.isEmpty { note(right) }
        }
        .frame(minHeight: theme.tiny ? nil : theme.fontSize(.small) * 1.2)
    }
    private func note(_ words: String) -> some View {
        Text(verbatim: words).font(theme.font(.small)).foregroundStyle(behind.muted.color).lineLimit(theme.tiny ? 2 : 1).minimumScaleFactor(theme.tiny ? 1 : 0.7)
            .fixedSize(horizontal: false, vertical: true)
    }
}

/// Something round or wide, with its label and a line of words under it. On a tiny screen they are beside it.
struct FacedFace<Picture: View>: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: any FacedDrawing
    /// How many times as wide as high it is.
    var ratio = 1.0
    var widest: Double?
    @ViewBuilder let picture: Picture

    var body: some View {
        let given = model.size > 0 ? Double(model.size) : widest ?? theme.size(Sizes.sensorsFace), label = model.label
        let size = theme.tiny ? min(given, theme.metrics.column * 0.6) : given          // There has to be room for the words beside it
        let caption = model.caption(tiny: theme.tiny), color = model.isCaptionMuted ? behind.muted : model.captionTone.map(behind.text) ?? behind.text
        if theme.tiny {
            HStack(spacing: 4) {
                picture.aspectRatio(ratio, contentMode: .fit).frame(width: size)
                VStack(alignment: .leading, spacing: 2) {
                    if !label.isEmpty { Line(theme.label(label), .small, behind.muted) }
                    if !caption.isEmpty { Text(verbatim: caption).font(theme.font(.small)).foregroundStyle(color.color).lineLimit(5).minimumScaleFactor(0.8) }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
        } else {
            VStack(spacing: theme.px(8)) {
                picture.aspectRatio(ratio, contentMode: .fit).frame(maxWidth: size)
                if !label.isEmpty { Line(theme.label(label), .small, behind.muted) }
                if !caption.isEmpty {
                    Text(verbatim: caption).font(theme.font(.text)).foregroundStyle(color.color).multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.7)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
        }
    }
}

// MARK: - A value on a line of zones

struct ZonedFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: any ZonedDrawing

    var body: some View {
        let zones = model.zones, at = model.at, tone = model.zone?.tone ?? .primary
        // The first and the last go on to the ends of the line
        let lowest = zones.map(\.from).min(), highest = zones.map(\.to).max()
        let parts = zones.map { (from: $0.from == lowest ? 0 : clamp(0, model.share($0.from), 1), to: $0.to == highest ? 1 : clamp(0, model.share($0.to), 1), tone: $0.tone) }
        MeasuredFace(model: model, high: theme.size(Sizes.sensorsZones)) {
            Instrument(a: at.at) { [theme, behind] context, size, values in Self.draw(context, size, parts, at.isKnown ? values.0 : nil, tone, theme, behind) }
                .follows(at, theme.motion(.normal))
        }
    }

    private static func draw(_ context: GraphicsContext, _ size: CGSize, _ parts: [(from: Double, to: Double, tone: Tone)], _ at: Double?, _ tone: Tone, _ theme: Theme, _ behind: Ground) {
        let high = theme.size(Sizes.sensorsZonesLine), thumb = theme.size(Sizes.sensorsZonesValue), middle = size.height / 2, gap = theme.px(3, tiny: 1)
        let line = CGRect(x: thumb / 2, y: middle - high / 2, width: max(1, size.width - thumb), height: high)
        if theme.oneBit { context.line(CGPoint(x: line.minX, y: middle), CGPoint(x: line.maxX, y: middle), 1, 0xFFFFFF) }
        if parts.isEmpty, !theme.oneBit { context.box(line, theme.controlRadius(high), theme.colors.trackEmpty) }
        for part in parts where part.to > part.from {
            let from = line.minX + part.from * line.width, to = line.minX + part.to * line.width
            if theme.oneBit {       // Where one ends and the next begins
                for x in [from, to] { context.line(CGPoint(x: x, y: line.minY - 1), CGPoint(x: x, y: line.maxY + 1), 1, 0xFFFFFF) }
            } else {
                context.box(CGRect(x: from, y: line.minY, width: max(1, to - from - (part.to < 1 ? gap : 0)), height: high), min(theme.controlRadius(high), theme.px(4)), at == nil ? behind.dividingLine : behind.mark(part.tone))
            }
        }
        guard let at else { return }
        let place = CGPoint(x: line.minX + clamp(0, at, 1) * line.width, y: middle)
        context.disc(place, thumb / 2, theme.oneBit ? 0 : behind.color)
        if theme.oneBit { context.ring(place, thumb / 2, 1, 0xFFFFFF) }
        context.disc(place, thumb / 2 - theme.px(4, tiny: 1), theme.oneBit ? 0xFFFFFF : behind.mark(tone))
    }
}

struct ThermometerFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: ThermometerModel

    var body: some View {
        let at = model.at, share = model.share, tone = model.tone
        MeasuredFace(model: model, high: theme.size(Sizes.sensorsZones)) {
            Instrument(a: at.at) { [theme, behind] context, size, values in Self.draw(context, size, at.isKnown ? share(values.0) : nil, tone, theme, behind) }
                .follows(at, theme.motion(.normal))
        }
    }

    private static func draw(_ context: GraphicsContext, _ size: CGSize, _ share: Double?, _ tone: Tone, _ theme: Theme, _ behind: Ground) {
        let bulb = (size.height - 2) / 2, high = theme.px(18, tiny: 5), line = theme.px(3, tiny: 1), y = size.height / 2, edge = behind.outline, color = theme.oneBit ? 0xFFFFFF : behind.mark(tone)
        let middle = CGPoint(x: bulb, y: y), tube = CGRect(x: bulb, y: y - high / 2, width: max(1, size.width - bulb), height: high)
        // The glass, around the bulb and the tube, and then what is in it
        context.disc(middle, bulb, edge)
        context.box(tube, high / 2, edge)
        context.disc(middle, bulb - line, behind.color)
        context.box(CGRect(x: tube.minX, y: tube.minY + line, width: tube.width - line, height: high - 2 * line), high / 2 - line, behind.color)
        let inside = max(1, high - 4 * line), start = 2 * bulb - line, wide = max(1, size.width - 3 * line - start)
        if let share {
            context.disc(middle, max(1, bulb - 2 * line), color)
            context.box(CGRect(x: bulb, y: y - inside / 2, width: start - bulb + share * wide, height: inside), inside / 2, color)
        }
        guard !theme.tiny else { return }
        for mark in 1..<10 {        // For every tenth of it
            let x = start + wide * Double(mark) / 10
            context.line(CGPoint(x: x, y: y + high / 2 + theme.px(3)), CGPoint(x: x, y: y + high / 2 + theme.px(3) + theme.px(mark == 5 ? 8 : 5)), max(1, theme.px(2)), edge)
        }
    }
}

struct BatteryFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: BatteryModel

    var body: some View {
        let at = model.at, color = theme.oneBit ? 0xFFFFFF : behind.mark(model.tone), size = theme.tiny ? 9 : theme.icon(.medium)
        MeasuredFace(model: model, high: theme.size(Sizes.sensorsBattery)) {
            Instrument(a: at.at) { [theme, behind] context, size, values in Self.draw(context, size, at.isKnown ? values.0 / 100 : 0, color, theme, behind) }
                .follows(at, theme.motion(.normal))
                .overlay {
                    if model.options.charging {         // On what it covers, a bolt that can be seen on both
                        IconView(.bolt, size, color, heavy: true).background { Circle().fill((theme.oneBit ? 0 : behind.color).color).padding(-theme.px(5, tiny: 0)) }
                    }
                }
        }
    }

    private static func draw(_ context: GraphicsContext, _ size: CGSize, _ share: Double, _ color: ArxRGB, _ theme: Theme, _ behind: Ground) {
        let line = theme.px(4, tiny: 1), high = size.height - theme.px(8, tiny: 2), pole = theme.px(8, tiny: 2), y = (size.height - high) / 2
        let can = CGRect(x: 0, y: y, width: max(1, size.width - pole - theme.px(3, tiny: 1)), height: high), radius = min(theme.controlRadius(high), theme.px(16, tiny: 2))
        context.frame(can, radius, line, behind.outline)
        context.box(CGRect(x: size.width - pole, y: size.height / 2 - high / 5, width: pole, height: high * 2 / 5), theme.px(3, tiny: 0), behind.outline)
        guard share > 0 else { return }
        let inside = can.insetBy(dx: 2 * line, dy: 2 * line)
        context.box(CGRect(x: inside.minX, y: inside.minY, width: max(theme.px(6, tiny: 1), min(share, 1) * inside.width), height: inside.height), max(0, radius - 2 * line), color)
    }
}

struct DistanceFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: DistanceModel

    var body: some View {
        let at = model.at, near = model.options.nearAt.known.map(model.share), sees = model.isInRange, color = theme.oneBit ? 0xFFFFFF : behind.mark(model.isNear ? .warning : .primary)
        MeasuredFace(model: model, high: theme.size(Sizes.sensorsDistance)) {
            Instrument(a: at.at) { [theme, behind] context, size, values in Self.draw(context, size, sees ? values.0 : nil, near, color, theme, behind) }
                .follows(at, theme.motion(.quick))
        }
    }

    /// The sensor at the left, and what it sees up to its end at the right.
    private static func draw(_ context: GraphicsContext, _ size: CGSize, _ at: Double?, _ near: Double?, _ color: ArxRGB, _ theme: Theme, _ behind: Ground) {
        let y = size.height / 2, eye = theme.px(14, tiny: 4), high = theme.px(38, tiny: 9), line = theme.px(3, tiny: 1), edge = behind.outline, round = theme.px(4, tiny: 0)
        context.box(CGRect(x: 0, y: y - high / 2, width: eye, height: high), round, edge)
        let left = eye + theme.px(6, tiny: 2), wide = max(1, size.width - left - line)
        func bar(_ x: Double, _ width: Double, _ height: Double, _ radius: Double, _ color: ArxRGB) { context.box(CGRect(x: x, y: y - height / 2, width: width, height: height), radius, color) }
        if let near {
            if theme.oneBit { bar(left + near * wide, 1, high, 0, 0xFFFFFF) } else { bar(left, near * wide, high, round, behind.nearArea) }
        }
        bar(left, wide, max(1, theme.px(2, tiny: 1)), 0, edge)
        bar(size.width - line, line, high / 2, 0, edge)
        guard let at else { return }
        let x = left + clamp(0, at, 1) * wide
        bar(left, x - left, 2 * line, line, color)
        bar(clamp(left, x - theme.px(5, tiny: 1), size.width - theme.px(10, tiny: 3)), theme.px(10, tiny: 3), high, theme.px(5, tiny: 0), color)
    }
}

struct AxesFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: AxesModel

    var body: some View {
        let axes = model.axes, places = [model.x, model.y, model.z], range = model.range, row = theme.tiny ? theme.size(Sizes.sensorsAxisRow) : max(theme.size(Sizes.sensorsAxisRow), theme.fontSize(.small) * 1.25)
        let widest = (theme.tiny ? model.text(range, withUnit: false) : model.text(range)).count + 1
        MeasuredFace(model: model, high: 3 * row) {
            VStack(spacing: 0) {
                ForEach(0..<3, id: \.self) { index in
                    let axis = axes[index], place = places[index], tone = [Tone.danger, .success, .primary][index]
                    HStack(spacing: theme.px(12, tiny: 3)) {
                        Line(axis.name, .small, behind.muted).frame(width: theme.tiny ? 6 : max(theme.px(14), theme.fontSize(.small) * 0.7), alignment: .leading)
                        Instrument(a: place.at) { [theme, behind] context, size, values in Self.draw(context, size, place.isKnown ? values.0 / range : nil, tone, theme, behind) }
                            .follows(place, theme.motion(.quick))
                        ZStack(alignment: .trailing) {          // As wide as the widest, so that nothing moves
                            Line(String(repeating: "0", count: widest), .small, 0).hidden()
                            Line(axis.value.map { model.text($0, withUnit: !theme.tiny) } ?? unknownText, .small, axis.value == nil ? behind.muted : behind.text)
                        }
                        .monospacedDigit().fixedSize()
                    }
                    .frame(height: row)
                }
            }
        }
    }

    private static func draw(_ context: GraphicsContext, _ size: CGSize, _ share: Double?, _ tone: Tone, _ theme: Theme, _ behind: Ground) {
        let high = theme.px(14, tiny: 5), y = size.height / 2, zero = size.width / 2, more = theme.px(4, tiny: 1)
        if theme.oneBit {
            context.line(CGPoint(x: 0, y: y), CGPoint(x: size.width, y: y), 1, 0xFFFFFF)
        } else {
            context.box(CGRect(x: 0, y: y - high / 2, width: size.width, height: high), min(theme.controlRadius(high), theme.px(4)), theme.colors.trackEmpty)
        }
        if let share {
            let to = zero + clamp(-1, share, 1) * zero, wide = max(theme.px(2, tiny: 1), abs(to - zero))
            context.box(CGRect(x: min(zero, to), y: y - high / 2, width: wide, height: high), 0, theme.oneBit ? 0xFFFFFF : behind.mark(tone))
        }
        context.line(CGPoint(x: zero, y: y - high / 2 - more), CGPoint(x: zero, y: y + high / 2 + more), max(1, theme.px(2, tiny: 1)), behind.muted)
    }
}
