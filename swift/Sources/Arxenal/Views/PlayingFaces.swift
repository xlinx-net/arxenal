import ArxenalMath
import SwiftUI

/// A small button of the system without anything around it, for one that is a stop of a component.
struct PlainStop<Drawn: View>: View {
    let model: Component
    let stop: Int
    let label: String
    let shape: SkinShape
    @ViewBuilder let drawn: (Bool) -> Drawn

    var body: some View { StopButton(model: model, stop: stop, label: label, drawn: drawn).stop(model, stop, shape) }
}

// MARK: - Keys

struct KeysFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var size = CGSize.zero
    let model: KeysModel

    var body: some View {
        VStack(spacing: 0) {
            if !model.label.isEmpty || model.canMove {
                HStack(spacing: theme.metrics.gap) {
                    Line(model.label, .text, behind.text).frame(maxWidth: .infinity, alignment: .leading)
                    if model.canMove { OctaveFace(model: model, octave: model.octave, least: model.options.leastOctave, most: model.options.mostOctave) { model.move(by: $0) } }
                }
                .frame(minHeight: theme.tiny ? nil : theme.size(Sizes.sliderHead))
            }
            board.frame(height: model.options.height > 0 ? Double(model.options.height) : theme.size(Sizes.keysHeight))
        }
        .leftToRight()
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.reads))
    }

    private var board: some View {
        let first = model.places.count, gap = max(1, theme.px(2)), count = model.count
        // The black ones are over the others
        let order = (0..<count).filter { !model.box($0).isBlack } + (0..<count).filter { model.box($0).isBlack }
        return GeometryReader { space in
            ForEach(order, id: \.self) { key in
                let box = model.box(key), high = space.size.height * (box.isBlack ? KeysModel.blackHeight : 1), wide = box.width * space.size.width
                Key(model: model, key: key, isBlack: box.isBlack, gap: gap, wide: wide)
                    .frame(width: wide, height: high)
                    .stop(model, first + key, SkinShape(corners: .fixed(theme.px(5, tiny: 0))))
                    .zIndex(model.markedStop == first + key ? 2 : box.isBlack ? 1 : 0)
                    .offset(x: box.left * space.size.width)
            }
        }
        .onGeometryChange(for: CGSize.self) { $0.size } action: { size = $0 }
        .contentShape(Rectangle())
        .fingers(claims: true) { finger in
            let x = size.width > 0 ? finger.place.x / size.width : -1, y = size.height > 0 ? finger.place.y / size.height : -1
            switch finger.phase {
            case .came: model.fingerCame(finger.number, at: x, y)
            case .moved: model.fingerMoved(finger.number, to: x, y)
            case .went: model.fingerWent(finger.number, meant: true)
            case .lost: model.fingerWent(finger.number, meant: false)
            }
        }
    }

    private struct Key: View {
        @Environment(\.arxTheme) private var theme
        @Environment(\.arxBehind) private var behind
        let model: KeysModel
        let key: Int
        let isBlack: Bool
        let gap: Double
        let wide: Double

        var body: some View {
            let colors = behind.keys, isThere = model.isThere(key), isDown = isThere && model.isDown(key), options = model.options, note = model.note(of: key)
            let fill = !isThere ? (isBlack ? colors.goneBlack : colors.goneWhite) : isDown ? colors.down : isBlack ? colors.black : colors.white
            let ink = isDown ? colors.inkDown : colors.inkWhite, name = isThere ? NoteWords.name(note, options.middleC, flats: options.flats) : ""
            let isNamed = !theme.tiny && !isBlack && isThere && (options.names == .all || options.names == .c && Notes.inOctave(note) == 0)
            let shape = UnevenRoundedRectangle(bottomLeadingRadius: theme.px(5, tiny: 0), bottomTrailingRadius: theme.px(5, tiny: 0))
            ZStack(alignment: .bottom) {
                if theme.oneBit, isDown, !isBlack { VStack(spacing: 0) { Rectangle().fill(ArxRGB(0xFFFFFF).color); Rectangle().fill(ArxRGB(0).color) } } else { shape.fill(fill.color) }
                if isBlack { shape.strokeBorder((theme.oneBit ? ArxRGB(0xFFFFFF) : colors.line).color, lineWidth: gap) }
                if isThere, NoteWords.has(options.highlight, note) {
                    Circle().fill((isDown ? colors.inkDown : isBlack ? colors.markBlack : colors.markWhite).color).frame(width: min(theme.px(12, tiny: 3), wide * 0.6), height: min(theme.px(12, tiny: 3), wide * 0.6))
                        .padding(.bottom, theme.px(isBlack ? 10 : 30, tiny: isBlack ? 2 : 4))
                }
                if isNamed { Line(theme.wide(name) <= wide ? name : NoteWords.pitch(note, flats: options.flats), .small, ink).minimumScaleFactor(0.5).padding(.bottom, theme.px(6)) }
            }
            .padding(.trailing, isBlack ? 0 : gap)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: name))
            .accessibilityAddTraits(isDown ? [.isButton, .isSelected] : .isButton)
            .accessibilityAction { model.stage?.tap(model, stop: model.places.count + key) }      // Both ends at once
            .accessibilityHidden(!isThere)
        }
    }
}

// MARK: - Steps

struct StepSequencerFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var wide = 0.0
    let model: StepSequencerModel

    private var gap: Double { model.options.gap >= 0 ? Double(model.options.gap) : theme.px(5, tiny: 1) }
    /// From one row to the next.
    private var rowGap: Double { model.options.rowGap >= 0 ? Double(model.options.rowGap) : gap }
    /// How many are beside each other: half as many, until each has room for a finger.
    private var shape: (beside: Double, line: Int, wide: Double) {
        let widest = theme.tiny ? 0 : model.rows.map { $0.icon == nil ? theme.wide($0.label) * 1.1 : theme.icon(.small) }.max() ?? 0
        let beside = widest > 0 ? min(widest, wide * 0.3) + theme.px(10) : 0, group = max(1, model.options.group), gap = gap, apart = theme.px(8, tiny: 1), least = theme.px(26, tiny: 5)
        var line = max(1, model.steps)
        while true {
            let each = (wide - beside - Double(line - 1) * gap - Double((line - 1) / group) * apart) / Double(line)
            if each >= least || line <= max(4, group) { return (beside, line, clamp(2, each, theme.size(Sizes.cellInAGrid))) }
            line = (line + 1) / 2
        }
    }

    var body: some View {
        let shape = shape, options = model.options, at = model.inView, steps = model.steps, last = model.lengthStop, isStep = at.map { $0 < model.states.count } ?? false
        VStack(alignment: .leading, spacing: theme.px(12, tiny: 2)) {
            if !model.label.isEmpty || last != nil {
                HStack(spacing: theme.metrics.gap) {
                    Line(isStep ? says(at ?? 0) : model.label, .text, behind.text).frame(maxWidth: .infinity, alignment: .leading)
                    if let last {
                        let words = ArxWords.digitsOf(n: String(model.length), all: String(steps))
                        Line(words, .text, model.looksHeld && model.markedStop == last ? behind.text(.primary) : behind.text).monospacedDigit()
                            .padding(.horizontal, theme.px(6, tiny: 1))
                            .contentShape(Rectangle())
                            .onTapGesture { model.stage?.tap(model, stop: last) }
                            .stop(model, last, theme.shape())
                            .adjusts(model.lengthName, words) { by in model.byHand { model.put(length: Double(model.length + by)) } }
                    }
                }
            }
            if wide > 0 {
                ForEach(Array(stride(from: 0, to: steps, by: shape.line)), id: \.self) { from in block(from, shape) }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .onGeometryChange(for: Double.self) { $0.size.width } action: { wide = $0 }
        .leftToRight()
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label.isEmpty ? ArxWords.steps : model.label))
        .animation(theme.motion(.quick), value: options.playhead == 0)
    }

    private func says(_ at: Int) -> String {
        guard model.options.amounts else { return model.name(of: at) }
        return ArxWords.labelAndValue(label: model.name(of: at), value: model.states[there: at]?.isEmpty != false ? ArxWords.cellOff : model.percent(at))
    }

    private func block(_ from: Int, _ shape: (beside: Double, line: Int, wide: Double)) -> some View {
        let gap = gap, group = max(1, model.options.group), steps = model.steps, high = model.options.amounts ? shape.wide : theme.size(Sizes.stepSequencerStepHigh)
        return VStack(alignment: .leading, spacing: rowGap) {
            ForEach(Array(model.rows.enumerated()), id: \.element.id) { y, row in
                HStack(spacing: 0) {
                    if shape.beside > 0 {
                        Group { if let icon = row.icon { IconView(icon, theme.icon(.small), behind.muted) } else { Line(row.label, .small, behind.muted).minimumScaleFactor(0.6) } }
                            .frame(width: shape.beside - theme.px(10), alignment: .leading).padding(.trailing, theme.px(10)).accessibilityHidden(true)
                    }
                    ForEach(Array(from..<min(steps, from + shape.line)), id: \.self) { step in
                        let x = step - from, plays = model.options.playhead == step + 1
                        LitPad(model: model, index: y * steps + step, hasAmount: model.options.amounts, isPale: step >= model.length)
                            .frame(width: shape.wide, height: high)
                            .overlay(alignment: .top) { if plays, y == 0 { mark.offset(y: -theme.px(8, tiny: 2)) } }
                            .overlay(alignment: .bottom) { if plays, y == model.rows.count - 1 { mark.offset(y: theme.px(8, tiny: 2)) } }
                            .padding(.leading, x == 0 ? 0 : gap + (x % group == 0 ? theme.px(8, tiny: 1) : 0))
                    }
                }
            }
        }
    }
    /// Where it plays, above and below, so that it is there whatever the pads look like.
    private var mark: some View { Rectangle().fill(behind.text.color).frame(height: theme.px(4, tiny: 1)).allowsHitTesting(false).accessibilityHidden(true) }
}

// MARK: - Clips

struct ClipGridFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: ClipGridModel

    var body: some View {
        let tracks = model.tracks, scenes = model.scenes, hasScenes = model.options.onScene != nil, gap = theme.px(6, tiny: 1)
        VStack(spacing: gap) {
            if !model.label.isEmpty { TrackHead(label: model.label, value: model.aside, strong: false) }
            if model.stops == 0 {
                Line(ArxWords.none, .small, behind.muted)
            } else {
                let shares: [Double] = tracks.map { _ in 3 } + (hasScenes ? [theme.tiny ? 1 : 2] : [])
                if !theme.tiny, !tracks.isEmpty, !scenes.isEmpty {
                    ShareLayout(shares: shares, gap: gap) {
                        ForEach(tracks, id: \.id) { Line($0.label.isEmpty ? $0.id : $0.label, .small, behind.muted).minimumScaleFactor(0.6).frame(maxWidth: .infinity) }
                        if hasScenes { Color.clear.frame(height: 0) }
                    }
                    .accessibilityHidden(true)
                }
                ForEach(scenes, id: \.id) { scene in
                    ShareLayout(shares: shares, gap: gap) {
                        ForEach(tracks, id: \.id) { track in clip(track.id, scene.id) }
                        if hasScenes { button(nil, scene.id, .play, scene.label.isEmpty ? scene.id : scene.label) }
                    }
                }
                if model.options.onStop != nil {
                    ShareLayout(shares: shares, gap: gap) {
                        ForEach(tracks, id: \.id) { track in button(track.id, nil, .stop, "") }
                        if hasScenes { Color.clear.frame(height: 0) }
                    }
                }
            }
        }
        .leftToRight()
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label.isEmpty ? ArxWords.clips : model.label))
    }

    @ViewBuilder private func button(_ track: String?, _ scene: String?, _ icon: ArxIcon, _ words: String) -> some View {
        if let stop = model.stop(track, scene) {
            let high = theme.size(Sizes.clipGridHeight) * (scene == nil ? 0.7 : 1), shape = theme.shape(most: 14)
            PlainStop(model: model, stop: stop, label: model.name(at: stop), shape: shape) { pressed in
                var look = theme.controlLook(.soft, .neutral, pressed: pressed, behind: behind)
                let _ = look.deep = false
                HStack(spacing: theme.px(4)) {
                    IconView(icon, theme.px(21, tiny: 7), look.ink)
                    if !theme.tiny, !words.isEmpty { Line(words, .small, look.ink).minimumScaleFactor(0.6) }
                }
                .padding(.horizontal, theme.px(4, tiny: 1))
                .frame(maxWidth: .infinity).frame(height: high)
                .box(look, shape)
            }
        }
    }

    @ViewBuilder private func clip(_ track: String, _ scene: String) -> some View {
        if let stop = model.stop(track, scene) {
            let one = model.clip(track, scene), state = model.state(track, scene), isLit = state == .playing || state == .recording, tone: Tone = state == .recording ? .danger : model.options.tone
            let look = behind.cell(tone, own: state == .recording ? nil : one?.color, on: true, amount: 1, skin: theme.skin), shape = theme.shape(most: 14), isEmpty = state == .empty
            let ink = isEmpty ? behind.mark(.neutral) : isLit ? look.ink : behind.text, icon = state.icon ?? (model.options.canRecord ? .record : nil)
            PlainStop(model: model, stop: stop, label: model.name(at: stop), shape: shape) { pressed in
                HStack(spacing: theme.px(4, tiny: 1)) {
                    if let icon { IconView(icon, theme.px(21, tiny: 7), ink) }
                    if !theme.tiny, let name = one?.name, !name.isEmpty { Line(name, .small, ink).minimumScaleFactor(0.6) }
                }
                .padding(.horizontal, theme.px(4, tiny: 1))
                .frame(maxWidth: .infinity).frame(height: theme.size(Sizes.clipGridHeight))
                .background { if !isEmpty { shape.fill((isLit ? look.fill : behind.cellOff.fill).color) } }
                .overlay { shape.strokeBorder((pressed ? behind.focus : isEmpty ? behind.dividingLine : look.line).color, lineWidth: state == .queued ? theme.px(4, tiny: 1) : max(1, theme.px(2))) }
            }
            .accessibilityAddTraits(state.runs ? .isSelected : [])
        }
    }
}

// MARK: - A scale

struct ScaleChooserFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: ScaleChooserModel

    var body: some View {
        VStack(spacing: theme.px(14, tiny: 2)) {
            if !model.label.isEmpty { TrackHead(label: model.label, value: "", strong: false) }
            ShareLayout(shares: [28, 72], gap: theme.px(8, tiny: 2)) { ForEach(model.shown, id: \.serial) { ComponentFrame(model: $0, content: nil) } }
            notes.frame(height: theme.size(Sizes.scaleChooserKeys))
        }
        .leftToRight()
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.reads))
    }

    /// Twelve beside each other, as black ones would be too narrow.
    private var notes: some View {
        let all = model.notes, root = model.root
        return Canvas { [theme, behind] context, size in
            let gap = theme.px(3, tiny: 1), wide = (size.width - 11 * gap) / 12, colors = behind.keys
            for note in 0..<12 {
                let isBlack = Notes.isBlack(note), key = CGRect(x: Double(note) * (wide + gap), y: 0, width: wide, height: size.height), path = Path(roundedRect: key, cornerRadius: theme.px(4, tiny: 0))
                context.fill(path, with: .color((isBlack ? colors.black : colors.white).color))
                if isBlack { context.stroke(Path(roundedRect: key.insetBy(dx: 0.5, dy: 0.5), cornerRadius: theme.px(4, tiny: 0)), with: .color((theme.oneBit ? ArxRGB(0xFFFFFF) : colors.line).color), lineWidth: 1) }
                guard all.contains(note) else { continue }
                // The root is a bar
                let side = min(theme.px(14, tiny: 3), wide * 0.7), high = note == root ? theme.px(28, tiny: 6) : side, mark = CGRect(x: key.midX - side / 2, y: key.midY - high / 2, width: side, height: high)
                context.fill(Path(roundedRect: mark, cornerRadius: note == root ? 1 : side / 2), with: .color((isBlack ? colors.markBlack : colors.markWhite).color))
            }
        }
        .accessibilityHidden(true)
    }
}
