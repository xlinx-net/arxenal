import SwiftUI

struct NowPlayingFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var follows: Bool?
    let model: NowPlayingModel

    var body: some View {
        GeometryReader { space in
            let size = space.size
            ZStack {
                if model.length > 0 { position(size) }
                VStack(spacing: theme.px(8, tiny: 2)) {
                    if !theme.tiny { cover(size) }
                    VStack(spacing: theme.px(2)) {
                        Line(model.options.title, theme.tiny ? .small : .title, theme.colors.background.on).minimumScaleFactor(0.7)
                        if !model.options.artist.isEmpty { Line(model.options.artist, .small, behind.muted) }
                    }
                    .accessibilityElement(children: .combine)
                    ComponentFrame(model: model.transport, content: nil)
                    if model.length > 0, !theme.tiny {
                        Line(Words.clock(model.at) + " / " + Words.clock(model.length), .small, behind.muted).monospacedDigit()
                    }
                }
                .frame(width: theme.metrics.round ? min(size.width, size.height) * 0.62 : theme.metrics.column)
                .padding(.bottom, theme.metrics.round ? 0 : barRoom)
            }
            .frame(width: size.width, height: size.height)
        }
        .contentShape(Rectangle())
        .onTapBesideParts(model.stage) { model.stage?.tapBeside() }
    }

    private var width: Double { min(theme.trackWidth, theme.px(12, tiny: 3)) }
    private var barRoom: Double { model.length > 0 ? theme.px(54, tiny: 6) : 0 }

    private func cover(_ size: CGSize) -> some View {
        // Whatever the other things leave
        let room = size.height - theme.px(230) - (theme.metrics.round ? theme.px(70) : barRoom)
        let side = theme.metrics.round ? min(theme.px(118), room) : clamp(theme.px(60), min(room, size.width * 0.72), theme.px(420))
        let look = behind.art, shape = SkinShape(corners: .fixed(min(theme.cardRadius, side / 5)))
        return ZStack {
            if let picture = model.options.picture {
                Color.clear.overlay { picture.image.resizable().scaledToFill() }.clipShape(shape)
            } else {
                if let fill = look.fill { shape.fill(fill.color) }
                if let line = look.line { shape.strokeBorder(line.color, lineWidth: theme.stroke) }
                IconView(.music, side * 0.5, look.ink)
            }
        }
        .frame(width: side, height: side)
        .accessibilityHidden(true)
    }

    @ViewBuilder private func position(_ size: CGSize) -> some View {
        let words = Words.clock(model.at) + " / " + Words.clock(model.length)
        Group {
            if theme.metrics.round { ring(min(size.width, size.height)) } else { bar(size) }
        }
        .adjusts(model.label, words) { by in
            model.byHand { if model.stops > 0 { model.turned(by) } }
        }
    }

    private func seek(_ at: Double) { model.byHand { model.put(at) } }

    // On a round screen the position goes all around
    private func ring(_ size: Double) -> some View {
        let edge = theme.px(14, tiny: 1), across = width + 2 * theme.px(5, tiny: 1)
        let done = theme.skin.anywhere.positionHandle
        return ZStack {
            ArcTrack(from: 0, to: model.fraction, width: width, start: 0, sweep: 360, color: theme.colors.primary.color, spare: edge)
            if model.stops > 0 {
                Circle().fill(done.color).frame(width: across, height: across)
                    .offset(y: -(size / 2 - edge - width / 2)).rotationEffect(.degrees(360 * model.fraction))
            }
        }
        .frame(width: size, height: size)
        .contentShape(Ring(width: theme.px(56)), eoFill: true)
        .onTapGesture(coordinateSpace: .local) { place in
            guard model.stops > 0 else { return }
            model.tapHolds { seek(model.length * angle(of: place, around: CGPoint(x: size / 2, y: size / 2)) / 360) }
        }
        .dragged(4, takes: { _ in model.stops > 0 }) { drag in
            guard model.drags() else { return }
            let at = model.length * angle(of: drag.now, around: CGPoint(x: size / 2, y: size / 2)) / 360
            // Not over the top from the end to the start
            if abs(at - model.at) < model.length / 2 { seek(at) }
        } ended: { _ in model.dragEnded() }
        .overlay { Color.clear.padding(edge + width + theme.px(12, tiny: 2)).allowsHitTesting(false).stop(model, 0, theme.circle) }
    }

    private func bar(_ size: CGSize) -> some View {
        let wide = size.width - 2 * theme.metrics.pad, thumb = theme.metrics.thumb * 0.7
        func go(_ x: Double) { seek(model.length * clamp(0, x / max(1, wide), 1)) }
        return line(TrackBar(from: 0, to: model.fraction, color: theme.colors.primary.color))
            .frame(height: theme.tiny ? 6 : max(theme.px(42), thumb))
            .overlay(alignment: .leading) {
                if model.stops > 0, !theme.tiny {
                    ThumbView(color: theme.colors.primary.color).scaleEffect(0.7)
                        .offset(x: model.fraction * wide - theme.metrics.thumb / 2)
                }
            }
            .frame(width: wide)
            .onTap(of: model, "track") { place in
                if model.stops > 0 { model.tapHolds { go(place.x) } }
            }
            .dragged(4) { model.stops > 0 && $0.isSideways } moved: { drag in
                if model.drags() { go(drag.now.x) }
            } ended: { _ in model.dragEnded() }
            .stop(model, 0, theme.shape())
            .leftToRight()
            .frame(maxHeight: .infinity, alignment: .bottom)
            .padding(.bottom, theme.px(24, tiny: 1))
    }

    /// A tiny screen has no room for a track, only for a line that gets thicker.
    @ViewBuilder private func line(_ track: some View) -> some View {
        if theme.tiny {
            Rectangle().fill(theme.colors.outline.color).frame(height: 1).overlay {
                GeometryReader { space in
                    Rectangle().fill(theme.colors.primary.color.color).frame(width: space.size.width * model.fraction, height: 3).offset(y: -1)
                }
            }
        } else {
            track
        }
    }
}

/// The edge of a circle, and nothing in the middle.
private struct Ring: Shape {
    let width: Double

    func path(in rect: CGRect) -> Path {
        var path = Path(ellipseIn: rect)
        path.addEllipse(in: rect.insetBy(dx: width, dy: width))
        return path
    }
}
