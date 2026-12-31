import ArxenalMath
import SwiftUI

extension GraphicsContext {
    /// Under a finger: larger and stronger the harder it is pressed. A ring of one size where nobody says how hard.
    fileprivate func press(_ place: CGPoint, _ pressure: Double?, _ color: ArxRGB, on ground: ArxRGB, _ theme: Theme) {
        let line = theme.tiny ? 1 : max(2, theme.px(4))
        guard let pressure else {
            let radius = theme.px(28, tiny: 4)
            disc(place, radius + (theme.oneBit ? 1 : 0), ground)
            return ring(place, radius, line, color)
        }
        let least = theme.px(16, tiny: 2), radius = least + (theme.px(46, tiny: 6) - least) * pressure
        disc(place, radius + (theme.tiny ? 1 : line), ground)
        disc(place, radius, theme.oneBit ? color : ground.toward(color, 0.45 + 0.55 * pressure))
        ring(place, radius, line, color)
    }
}

extension SurfaceFinger {
    /// Where one of a view is on that, up from its lower edge.
    fileprivate init(_ finger: Finger, on size: CGSize) {
        self.init(id: finger.number, x: size.width > 0 ? finger.place.x / size.width : -1, y: size.height > 0 ? 1 - finger.place.y / size.height : -1, pressure: finger.pressure)
    }
}

// MARK: - Notes that fall on keys

struct NoteLanesFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: NoteLanesModel

    var body: some View {
        VStack(spacing: 0) {
            if !model.label.isEmpty { Line(model.label, .text, behind.text).frame(maxWidth: .infinity, minHeight: theme.tiny ? nil : theme.size(Sizes.sliderHead), alignment: .leading) }
            lanes.frame(height: model.options.height > 0 ? Double(model.options.height) : theme.size(Sizes.noteLanesHeight))
        }
        .leftToRight()
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.reads))
    }

    private var ground: ArxRGB { theme.oneBit ? behind.color : behind.lightlyPressed }

    private var lanes: some View {
        let keybed = model.keybed, notes = model.notes, options = model.options
        // Those of the black keys are over the others
        let order = (notes.filter { !Notes.isBlack($0.note) } + notes.filter { Notes.isBlack($0.note) }).compactMap { one in model.span(of: one).map { (one, $0) } }, bars = model.bars
        return Canvas { [theme, behind, ground] context, size in
            context.box(CGRect(origin: .zero, size: size), 0, ground)
            for note in keybed.from...keybed.to {           // A lane for each. Those of the black keys are the darker ones
                let lane = keybed.span(note), x = lane.left * size.width
                if Notes.isBlack(note) { if !theme.oneBit { context.box(CGRect(x: x, y: 0, width: lane.width * size.width, height: size.height), 0, behind.color) } } else if note > keybed.from, Notes.inOctave(note) == 0 || !theme.tiny && !theme.oneBit {
                    context.line(CGPoint(x: x + 0.5, y: 0), CGPoint(x: x + 0.5, y: size.height), 1, behind.dividingLine)
                }
            }
            for bar in bars { context.line(CGPoint(x: 0, y: (1 - bar) * size.height - 0.5), CGPoint(x: size.width, y: (1 - bar) * size.height - 0.5), 1, theme.oneBit ? 0xFFFFFF : behind.outline) }
            for (one, span) in order { Self.draw(context, one, Self.box(span, one, size, theme), options, ground, theme, behind) }
            let line = theme.tiny ? 1 : max(2, theme.px(3))         // Now
            context.box(CGRect(x: 0, y: size.height - line, width: size.width, height: line), 0, theme.oneBit ? 0xFFFFFF : behind.focus)
        }
    }

    /// Where it is on a picture of this size.
    static func box(_ span: (left: Double, width: Double, from: Double, to: Double), _ one: LaneNote, _ size: CGSize, _ theme: Theme) -> CGRect {
        let gap = theme.tiny || Notes.isBlack(one.note) ? 0 : max(1, theme.px(2))
        return CGRect(x: span.left * size.width, y: (1 - span.to) * size.height, width: max(1, span.width * size.width - gap), height: max(1, (span.to - span.from) * size.height - (theme.tiny ? 0 : 1)))
    }

    private static func draw(_ context: GraphicsContext, _ one: LaneNote, _ box: CGRect, _ options: NoteLanesOptions, _ ground: ArxRGB, _ theme: Theme, _ behind: Ground) {
        let tone = one.hand == .left ? options.leftTone : options.tone, color: ArxRGB = theme.oneBit ? 0xFFFFFF : (one.color ?? behind.mark(tone)).readable(on: ground, 3)
        let radius = theme.tiny ? 0 : min(theme.px(6), min(box.width, box.height) / 3), thick = theme.tiny ? 1 : max(2, theme.px(3))
        if theme.oneBit { context.box(box.insetBy(dx: -1, dy: -1), 0, 0) }
        let fill = one.state == .missed ? ground : one.state == .hit && !theme.oneBit ? behind.text : Notes.isBlack(one.note) && !theme.oneBit ? color.mixed(0, 18) : color
        context.box(box, radius, fill)
        if one.state == .missed { context.frame(box, radius, thick, color) }            // Only its edge is left
        if one.state == .due {              // Around it a line in the colour of the focus, with room between
            context.frame(box.insetBy(dx: -thick, dy: -thick), radius + thick, thick, theme.oneBit ? 0 : ground)
            context.frame(box.insetBy(dx: -2 * thick, dy: -2 * thick), radius + 2 * thick, thick, theme.oneBit ? 0xFFFFFF : behind.focus)
        }
        let ink = one.state == .missed ? color : theme.oneBit ? 0 : behind.text.readable(on: fill, 4.5)
        if one.state == .hit, box.height >= theme.px(18, tiny: 5), box.width >= theme.px(14, tiny: 5) {
            let side = min(box.width, theme.px(20, tiny: 7)), mark = context.resolve(Text(Image(systemName: ArxIcon.check.symbol)).font(.system(size: side * 0.72, weight: .bold)).foregroundStyle(ink.color))
            context.draw(mark, at: CGPoint(x: box.midX, y: box.midY))
        } else if one.hand != .none, !theme.tiny, box.height >= theme.smallCapital + theme.px(6) {      // A letter, as a colour alone isn't enough
            let letter = one.hand == .left ? ArxWords.handLeftShort : ArxWords.handRightShort
            if theme.wide(letter) <= box.width { context.words(letter, .small, ink, at: CGPoint(x: box.midX, y: box.maxY - theme.smallCapital / 2 - theme.px(4)), theme) }
        }
    }
}

// MARK: - Keys that bend

/// The octave of keys, with what makes it less and more.
struct OctaveFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: any PiecesDrawing
    let octave: Int
    let least: Int
    let most: Int
    let move: @MainActor (Int) -> Void

    var body: some View {
        let isHeld = model.looksHeld && model.markedStop == 0
        HStack(spacing: theme.px(4, tiny: 1)) {
            arrow(.chevronLeft, -1, octave > least)
            Line(model.written(0), theme.tiny ? .small : .text, isHeld ? behind.text(.primary) : behind.text).minimumScaleFactor(0.6)
            arrow(.chevronRight, 1, octave < most)
        }
        .layoutPriority(1)
        .contentShape(Rectangle())
        .onTapGesture { model.stage?.tap(model) }
        .stop(model, 0, theme.shape())
        .adjusts(model.name(of: 0), model.written(0)) { model.changeByHand(0, by: $0) }
    }
    private func arrow(_ icon: ArxIcon, _ by: Int, _ possible: Bool) -> some View {
        IconView(icon, theme.icon(.small) * 0.8, possible ? behind.mark(.primary) : behind.noFurther, heavy: true)
            .frame(minWidth: theme.px(44, tiny: 7), minHeight: theme.tiny ? nil : theme.size(Sizes.sliderHead))
            .onTap(of: model, by > 0 ? "up" : "down") { _ in move(by) }
    }
}

struct MpeKeysFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var size = CGSize.zero
    let model: MpeKeysModel

    var body: some View {
        let options = model.options
        VStack(spacing: 0) {
            if !model.label.isEmpty || model.canMove {
                HStack(spacing: theme.metrics.gap) {
                    Line(model.label, .text, behind.text).frame(maxWidth: .infinity, alignment: .leading)
                    if model.canMove { OctaveFace(model: model, octave: model.octave, least: options.leastOctave, most: options.mostOctave) { model.move(by: $0) } }
                }
                .frame(minHeight: theme.tiny ? nil : theme.size(Sizes.sliderHead))
            }
            surface.frame(height: options.height > 0 ? Double(options.height) : theme.size(Sizes.mpeKeysHeight))
        }
        .leftToRight()
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.reads))
    }

    /// One piece, and the keys only as a guide on it.
    private var surface: some View {
        let keybed = model.keybed, keys = Array(keybed.from...keybed.to)
        return picture
            .accessibilityHidden(true)
            .overlay {
                GeometryReader { space in
                    ForEach(keys, id: \.self) { key in
                        let span = keybed.span(key), isBlack = Notes.isBlack(key), stop = model.places.count + key - keybed.from, isThere = model.isThere(key)
                        Color.clear
                            .frame(width: span.width * space.size.width, height: space.size.height * (isBlack ? Keybed.black : 1))
                            .stop(model, stop, SkinShape(corners: .fixed(theme.px(6, tiny: 0))))
                            .accessibilityElement(children: .ignore)
                            .accessibilityLabel(Text(verbatim: isThere ? NoteWords.name(model.note(of: key), model.options.middleC, flats: model.options.flats) : ""))
                            .accessibilityAddTraits(isThere && model.isDown(key) ? [.isButton, .isSelected] : .isButton)
                            .accessibilityAction { model.stage?.click(model, stop: stop) }       // Both ends at once
                            .accessibilityHidden(!isThere)
                            .offset(x: span.left * space.size.width)
                    }
                }
                .allowsHitTesting(false)
            }
            .onGeometryChange(for: CGSize.self) { $0.size } action: { size = $0 }
            .contentShape(Rectangle())
            .fingers(claims: true) { finger in
                switch finger.phase {
                case .came: model.fingerDown(SurfaceFinger(finger, on: size))
                case .moved: model.fingerMove(SurfaceFinger(finger, on: size))
                case .went: model.lifted(finger.number, meant: true)
                case .lost: model.lifted(finger.number, meant: false)
                }
            }
    }

    private var picture: some View {
        let keybed = model.keybed, options = model.options, down = model.down, isDown = Set((keybed.from...keybed.to).filter(model.isDown)), isThere = Set((keybed.from...keybed.to).filter(model.isThere)), octave = 12 * model.octave
        return Canvas { [theme, behind] context, size in
            let look = behind.keys, all = CGRect(origin: .zero, size: size), notes = Array(keybed.from...keybed.to), radius = theme.px(6, tiny: 0)
            context.clip(to: Path(roundedRect: all, cornerRadius: theme.px(10, tiny: 0)))
            context.box(all, 0, look.white)
            for note in notes.filter({ !Notes.isBlack($0) }) + notes.filter(Notes.isBlack) {
                let span = keybed.span(note), isBlack = Notes.isBlack(note), key = CGRect(x: span.left * size.width, y: 0, width: span.width * size.width, height: size.height * (isBlack ? Keybed.black : 1)), there = isThere.contains(note), held = isDown.contains(note)
                if isBlack {
                    context.box(key, theme.tiny ? 0 : min(key.width / 2, theme.px(10)), theme.oneBit ? 0 : !there ? look.goneBlack : held ? look.down : look.white.toward(look.black, 0.82))
                    if theme.oneBit, held { context.box(key.insetBy(dx: 1, dy: 2), 0, 0xFFFFFF) }
                } else {
                    if !theme.oneBit, !there || held { context.box(key, radius, !there ? look.goneWhite : look.white.toward(look.down, 0.45)) }
                    if note > keybed.from { context.line(CGPoint(x: key.minX, y: 0), CGPoint(x: key.minX, y: size.height * 0.85), max(1, theme.px(2)), theme.oneBit ? 0 : look.white.toward(look.black, 0.26)) }
                }
                guard there else { continue }
                if NoteWords.has(options.highlight, note + octave) {
                    let dot = min(theme.px(6, tiny: 1), key.width / 3)
                    context.disc(CGPoint(x: key.midX, y: key.maxY - (isBlack ? 3 * dot : theme.smallCapital + theme.px(18, tiny: 2))), dot, theme.oneBit ? (isBlack ? 0xFFFFFF : 0) : isBlack ? look.markBlack : look.markWhite)
                }
                if !theme.tiny, !isBlack, options.names == .all || options.names == .c && Notes.inOctave(note + octave) == 0 {
                    let name = NoteWords.name(note + octave, options.middleC, flats: options.flats), words = theme.wide(name) <= key.width + theme.px(20) ? name : NoteWords.pitch(note + octave, flats: options.flats)
                    context.words(words, .small, look.inkWhite, at: CGPoint(x: key.midX, y: key.maxY - theme.smallCapital / 2 - theme.px(10)), theme)
                }
            }
            for one in down {               // Where each finger came down, how far it has gone, and how hard it is
                let from = one.began.x * size.width, now = CGPoint(x: one.now.x * size.width, y: (1 - one.now.y) * size.height), line = theme.tiny ? 1 : max(2, theme.px(5)), color: ArxRGB = theme.oneBit ? 0 : behind.mark(.primary).readable(on: look.white, 3)
                if abs(now.x - from) > line {
                    context.line(CGPoint(x: from, y: now.y), now, line, color)
                    context.line(CGPoint(x: from, y: now.y - 2 * line), CGPoint(x: from, y: now.y + 2 * line), line, color)
                }
                context.press(now, one.note.pressure, color, on: look.white, theme)
            }
        }
    }
}

// MARK: - A puck for two things

struct XyFieldFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var size = CGSize.zero
    @State private var dragging = false
    let model: XyFieldModel

    private var inset: Double { theme.px(20, tiny: 4) }

    var body: some View {
        let high = model.options.size > 0 ? Double(model.options.size) : theme.size(Sizes.xyFieldField), shape = theme.shape(most: 24), look = look, ground = look.filled ? theme.on(look.fill) : behind, place = model.place, part = model.partMarked == nil ? model.seenInHand : nil
        VStack(spacing: 0) {
            HStack(spacing: theme.metrics.gap) {
                Line(model.label, .text, behind.text).frame(maxWidth: .infinity, alignment: .leading)
                Line(model.aside, .text, model.looksHeld ? behind.text(.primary) : behind.text).monospacedDigit().minimumScaleFactor(0.6).layoutPriority(1)
            }
            .frame(minHeight: theme.size(Sizes.sliderHead))
            .contentShape(Rectangle())
            .onTapBesideParts(model.stage) { model.stage?.tapBeside() }
            Instrument(a: place.x, b: place.y) { [theme, inset, model] context, size, values in Self.draw(context, size, inset, (values.0, values.1), part, model, theme, ground) }
                .animation(dragging ? nil : theme.motion(.quick), value: [place.x, place.y])
                .overlay { GeometryReader { space in
                    let box = CGRect(origin: .zero, size: space.size).insetBy(dx: inset, dy: inset), at = CGPoint(x: box.minX + place.x * box.width, y: box.maxY - place.y * box.height)
                    WayMark(model: model, part: model.x, isUpright: false, at: at)
                    WayMark(model: model, part: model.y, isUpright: true, at: at)
                } }
                .frame(height: high)
                .onGeometryChange(for: CGSize.self) { $0.size } action: { size = $0 }
                .box(look, shape)
                .contentShape(Rectangle())
                .onTapGesture(coordinateSpace: .local) { place in
                    dragging = false
                    // A tap holds nothing for long enough to move a spring
                    model.tapHolds { if !model.options.sprung { go(to: place) } }
                }
                .dragged(4, takes: { _ in true }) { drag in
                    dragging = true
                    model.stage?.fingerIsTaken = true
                    if model.drags() { go(to: drag.now) }
                } ended: { _ in
                    dragging = false
                    model.stage?.fingerIsTaken = false
                    model.dropped()
                }
                .stop(model, 0, shape)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(verbatim: model.reads))
                .speaksInParts(beside: false) { ForEach([0, 1], id: \.self) { piece in Color.clear.adjusts(model.name(of: piece), model.heard(piece)) { model.changeByHand(piece, by: $0) }.speaks(of: model.affordances[piece]) } }
            if !model.shown.isEmpty {
                HStack(spacing: theme.px(10, tiny: 2)) { ForEach(model.shown, id: \.serial) { ComponentFrame(model: $0, content: nil) } }.padding(.top, theme.px(16, tiny: 1))
            }
        }
        .frame(maxWidth: model.width == .natural ? high : nil)
        .leftToRight()
        .width(model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.reads))
    }

    private func go(to place: CGPoint) {
        guard size.width > 2 * inset, size.height > 2 * inset else { return }
        model.byHand { model.reached(clamp(0, (place.x - inset) / (size.width - 2 * inset), 1), clamp(0, 1 - (place.y - inset) / (size.height - 2 * inset), 1)) }
    }

    private var look: Look {
        var look = theme.controlLook(theme.oneBit ? .outline : .soft, .neutral, disabled: !model.isEnabled, behind: behind)
        look.deep = false
        return look
    }

    private static func draw(_ context: GraphicsContext, _ size: CGSize, _ inset: Double, _ at: (x: Double, y: Double), _ part: Int?, _ model: XyFieldModel, _ theme: Theme, _ ground: Ground) {
        let box = CGRect(origin: .zero, size: size).insetBy(dx: inset, dy: inset), white: ArxRGB = 0xFFFFFF, line = theme.oneBit ? white : ground.outlineFaint, thick = max(1, theme.px(2)), color = theme.oneBit ? white : ground.mark(model.options.tone)
        func x(_ share: Double) -> Double { box.minX + share * box.width }
        func y(_ share: Double) -> Double { box.maxY - share * box.height }
        // The marks of each: across the field, with their words at the edge
        for piece in 0..<2 {
            guard let way = model.pieces[piece].way, let value = model.pieces[piece].value else { continue }
            let on = way.mark(at: value)
            for mark in way.marks {
                let share = way.place(of: mark.value), ink = theme.oneBit ? white : mark == on ? color : line
                if theme.tiny {
                    if piece == 1 { context.line(CGPoint(x: 1, y: y(share)), CGPoint(x: 3, y: y(share)), 1, ink) } else { context.line(CGPoint(x: x(share), y: size.height - 3), CGPoint(x: x(share), y: size.height - 1), 1, ink) }
                    continue
                }
                if piece == 1 { context.line(CGPoint(x: box.minX, y: y(share)), CGPoint(x: box.maxX, y: y(share)), 1, ink) } else { context.line(CGPoint(x: x(share), y: box.minY), CGPoint(x: x(share), y: box.maxY), 1, ink) }
                guard !mark.word.isEmpty else { continue }
                let half = theme.wide(mark.word) / 2, high = theme.smallCapital
                let place = piece == 1 ? CGPoint(x: box.maxX - half, y: y(share) - high / 2 - theme.px(5)) : CGPoint(x: clamp(half + theme.px(4), x(share) + half + theme.px(5), max(half, box.maxX - half)), y: box.minY + high / 2)
                if place.y > high / 2 { context.words(mark.word, .small, ground.muted, at: place, theme) }
            }
        }
        // Along what the dial moves
        let now = theme.oneBit ? white : ground.focus, puck = CGPoint(x: x(at.x), y: y(at.y))
        let all = !model.canBeUsed, isDim = (!all && !model.isFree(0), !all && !model.isFree(1))
        if part != 1 {
            let wide = part == 0 ? 2 * thick : thick
            context.part(!isDim.0, in: CGRect(x: thick, y: puck.y - wide / 2, width: size.width - 2 * thick, height: wide), theme, on: ground.color) {
                $0.line(CGPoint(x: thick, y: puck.y), CGPoint(x: size.width - thick, y: puck.y), wide, part == 0 ? now : line)
            }
        }
        if part != 0 {
            let wide = part == 1 ? 2 * thick : thick
            context.part(!isDim.1, in: CGRect(x: puck.x - wide / 2, y: thick, width: wide, height: size.height - 2 * thick), theme, on: ground.color) {
                $0.line(CGPoint(x: puck.x, y: thick), CGPoint(x: puck.x, y: size.height - thick), wide, part == 1 ? now : line)
            }
        }
        let radius = theme.tiny ? 3 : theme.metrics.thumb / 2
        context.disc(puck, radius + theme.px(3, tiny: 1), theme.oneBit ? 0 : ground.color)
        context.part(!(isDim.0 && isDim.1), in: CGRect(x: puck.x - radius, y: puck.y - radius, width: 2 * radius, height: 2 * radius), theme, on: ground.color) { $0.disc(puck, radius, color) }
        if model.options.sprung, let right = model.rest(0), let up = model.rest(1), let across = model.pieces[0].way, let along = model.pieces[1].way {       // Where it goes back to
            let rest = CGPoint(x: x(across.place(of: right)), y: y(along.place(of: up)))
            if hypot(rest.x - puck.x, rest.y - puck.y) > 1 { context.ring(rest, radius, thick, line) }
        }
    }
}

// MARK: - A surface

struct XyzSurfaceFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var size = CGSize.zero
    let model: XyzSurfaceModel

    var body: some View {
        VStack(spacing: 0) {
            if !model.label.isEmpty { TrackHead(label: model.label, value: aside, strong: model.looksHeld).frame(minHeight: theme.tiny ? nil : theme.size(Sizes.sliderHead)) }
            surface.frame(height: model.options.height > 0 ? Double(model.options.height) : theme.size(Sizes.xyzSurfaceHeight))
        }
        .leftToRight()
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.reads))
    }

    private var aside: String { model.markedStop.map { model.mode == .faders ? model.percent($0) : model.name(of: $0) } ?? "" }
    private var line: Double { max(1, theme.px(2)) }

    private var surface: some View {
        let between = theme.px(6, tiny: 1)
        return ZStack(alignment: .topLeading) {
            if model.mode == .free {
                RoundedRectangle(cornerRadius: theme.px(16, tiny: 0)).fill(behind.cellOff.fill.color).overlay { RoundedRectangle(cornerRadius: theme.px(16, tiny: 0)).strokeBorder(behind.cellOff.line.color, lineWidth: line) }.accessibilityHidden(true)
            } else {
                Color.clear
                if size.width > 0 { ForEach(0..<model.stops, id: \.self) { index in if model.mode == .faders { fader(index) } else { pad(index) } } }
            }
            presses
        }
        .onGeometryChange(for: CGSize.self) { $0.size } action: { now in
            size = now
            if now.width > 0, now.height > 0 { model.gap = CGSize(width: between / now.width, height: between / now.height) }
        }
        .contentShape(Rectangle())
        .fingers(claims: true) { finger in
            switch finger.phase {
            case .came: model.fingerDown(SurfaceFinger(finger, on: size))
            case .moved: model.fingerMove(SurfaceFinger(finger, on: size))
            case .went: model.lifted(finger.number, meant: true)
            case .lost: model.lifted(finger.number, meant: false)
            }
        }
    }

    /// The gap is kept by the model once it is known, so that a finger is on what one sees.
    private func box(_ index: Int) -> CGRect {
        let box = model.box(index)
        return CGRect(x: box.minX * size.width, y: box.minY * size.height, width: box.width * size.width, height: box.height * size.height)
    }

    private func pad(_ index: Int) -> some View {
        let one = model.pads.indices.contains(index) ? model.pads[index] : SurfacePad(), box = box(index), shape = theme.shape(most: 14), look = behind.cell(model.options.tone, own: one.color, on: one.lit, amount: 1, skin: theme.skin), hasWords = !one.label.isEmpty || one.note >= 0
        return ZStack {
            shape.fill(look.fill.color)
            shape.strokeBorder(look.line.color, lineWidth: line)
            if hasWords, !theme.tiny {
                Text(verbatim: model.name(of: index)).font(theme.font(theme.wide(model.name(of: index)) * 1.4 + theme.px(12) <= box.width ? .text : .small)).foregroundStyle(look.ink.color).multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.6)
                    .padding(.horizontal, theme.px(4))
            }
        }
        .frame(width: box.width, height: box.height)
        .stop(model, index, shape)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.name(of: index)))
        .accessibilityValue(Text(verbatim: one.lit ? ArxWords.lit : ""))
        .accessibilityAddTraits(one.lit ? [.isButton, .isSelected] : .isButton)
        .accessibilityAction { model.stage?.click(model, stop: index) }
        .offset(x: box.minX, y: box.minY)
    }

    private func fader(_ index: Int) -> some View {
        let one = model.faders.indices.contains(index) ? model.faders[index] : SurfaceFader(), box = box(index), shape = theme.shape(most: 14), look = behind.cellOff, color = one.color ?? behind.mark(model.options.tone)
        let inner = max(0, box.height - 2 * line), high = one.value * inner, light: ArxRGB = theme.oneBit ? 0xFFFFFF : look.fill.toward(color, 0.7), isUnder = high > theme.smallCapital + theme.px(12, tiny: 9)
        let ink: ArxRGB = theme.oneBit ? (isUnder ? 0 : 0xFFFFFF) : behind.text.readable(on: isUnder ? light : look.fill, 4.5)
        return ZStack(alignment: .bottom) {
            shape.fill(look.fill.color)
            Rectangle().fill(light.color).frame(height: high).padding(line)
            Rectangle().fill((theme.oneBit ? 0xFFFFFF : color.readable(on: look.fill, 3)).color).frame(height: max(line, theme.px(4, tiny: 1))).padding(.horizontal, line).offset(y: -max(high, line) - line + max(line, theme.px(4, tiny: 1)))       // Its end is what counts
            shape.strokeBorder(look.line.color, lineWidth: line)
            if !one.label.isEmpty, !theme.tiny { Line(one.label, .small, ink).minimumScaleFactor(0.5).padding(.horizontal, theme.px(4)).padding(.bottom, theme.px(10)) }
        }
        .frame(width: box.width, height: box.height)
        .clipShape(shape)
        .stop(model, index, shape)
        .adjusts(model.name(of: index), model.percent(index)) { model.changeByHand(index, by: $0) }
        .offset(x: box.minX, y: box.minY)
    }

    private var presses: some View {
        let down = model.down
        return Canvas { [theme, behind, model] context, size in
            for one in down {
                let pad = model.hasPads ? one.place.flatMap { model.pads.indices.contains($0) ? model.pads[$0] : nil } : nil, isLit = pad?.lit == true
                let ground = isLit ? behind.cell(model.options.tone, own: pad?.color, on: true, amount: 1, skin: theme.skin).fill : behind.cellOff.fill
                context.press(CGPoint(x: one.now.x * size.width, y: (1 - one.now.y) * size.height), one.touch.pressure, theme.oneBit ? (isLit ? 0 : 0xFFFFFF) : theme.skin.colors.focus.readable(on: ground, 3), on: ground, theme)
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}
