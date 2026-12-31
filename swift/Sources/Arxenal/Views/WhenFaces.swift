import SwiftUI

struct CountdownFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: CountdownModel

    var body: some View {
        let _ = model.ticks         // The clock isn't something that a view can follow
        let given = Double(model.options.size), size = given > 0 ? given : theme.px(200, tiny: 50), width = theme.tiny ? 3 : max(4, size * 0.07), runs = model.isRunning
        let color = theme.oneBit ? 0xFFFFFF : behind.mark(runs ? model.options.tone : .neutral)
        ZStack {
            ArcTrack(from: 0, to: model.share, width: width, start: 0, sweep: 360, color: color)
            VStack(spacing: theme.px(8)) {
                Line(model.time, size >= theme.px(150) ? .display : .title, runs ? behind.text : behind.muted).monospacedDigit().minimumScaleFactor(0.25)
                if !model.label.isEmpty, !theme.tiny, size >= theme.px(150) { Line(theme.label(model.label), .small, behind.muted).minimumScaleFactor(0.7) }
            }
            .frame(width: (size - 2 * width) * 0.8)
        }
        .frame(width: size, height: size)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.reads))
        .accessibilityAddTraits(.updatesFrequently)
    }
}

struct StopwatchFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: StopwatchModel

    var body: some View {
        let _ = model.ticks
        let face: Face = theme.tiny ? .title : .display, widest = model.options.tenths ? "0:00:00.0" : "0:00:00"
        VStack(spacing: theme.px(8, tiny: 1)) {
            if !model.label.isEmpty { Line(theme.label(model.label), .small, behind.muted) }
            ZStack {        // Room for hours as well, so that nothing moves when they come
                Line(widest, face, behind.text).hidden()
                Line(model.time, face, model.isRunning ? behind.text : behind.muted)
            }
            .monospacedDigit().minimumScaleFactor(0.3)
        }
        .width(model.width)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.reads))
        .accessibilityAddTraits(.updatesFrequently)
    }
}
