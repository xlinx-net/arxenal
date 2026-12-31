import ArxenalMath
import SwiftUI

struct PianoRollFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var size = CGSize.zero
    @State private var dragging = false
    /// What a finger goes around, from corner to corner.
    @State private var around: CGRect?
    let model: PianoRollModel

    var body: some View {
        let options = model.options, side = theme.size(Sizes.sliderHead) - theme.px(4, tiny: 0), between = theme.px(3, tiny: 1), keys = theme.px(19, tiny: 4)
        VStack(spacing: theme.px(6, tiny: 1)) {
            HStack(spacing: theme.px(8, tiny: 2)) {
                Line(model.label, .text, behind.text).frame(maxWidth: .infinity, alignment: .leading)
                Line(model.aside, .text, model.looksHeld ? behind.text(.primary) : behind.text).monospacedDigit().layoutPriority(1)
                PlainStop(model: model, stop: model.addStop, label: ArxWords.labelAndPart(label: model.label.isEmpty ? ArxWords.roll : model.label, part: ArxWords.partAdd), shape: theme.shape()) { _ in
                    IconView(.plus, theme.icon(.small), behind.mark(.primary), heavy: true).frame(width: theme.tiny ? 9 : side, height: theme.tiny ? 9 : side)
                }
            }
            HStack(spacing: between) {
                Piano(from: model.viewNotes, to: model.viewNotes + model.rows - 1).frame(width: keys)
                plot
            }
            .frame(height: options.height > 0 ? Double(options.height) : theme.size(Sizes.pianoRollHeight))
            if options.velocities { lane.padding(.leading, keys + between).frame(height: theme.size(Sizes.pianoRollLane)) }
            if options.tools { tools.padding(.top, theme.px(6, tiny: 0)) }
        }
        .leftToRight()
        .width(model.width == .natural ? .fill : model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.reads))
    }

    // MARK: Where things are

    private func seen(_ one: RollNote) -> CGRect {
        let box = model.box(one), left = clamp(0, box.minX, 1), right = clamp(0, box.maxX, 1)
        return CGRect(x: left * size.width, y: box.minY * size.height, width: (right - left) * size.width, height: box.height * size.height)
    }

    /// The one at a point, or close to it, and whether that is at one of its ends.
    private func under(_ at: CGPoint) -> (grip: PianoRollModel.Grip, id: String)? {
        guard size.width > 0, size.height > 0 else { return nil }
        func far(_ box: CGRect) -> Double { hypot(max(box.minX - at.x, 0, at.x - box.maxX), max(box.minY - at.y, 0, at.y - box.maxY)) }
        guard let one = model.all.filter(model.isInView).min(by: { far(seen($0)) < far(seen($1)) }) else { return nil }
        let box = seen(one), end = min(theme.px(18, tiny: 3), box.width / 3)
        guard far(box) <= theme.px(10, tiny: 2) else { return nil }
        return (at.x >= box.maxX - end ? .end : at.x < box.minX + end ? .start : .body, one.id)
    }
    /// What a finger that comes down there drags. Beside all notes that is what shows, or it goes around some.
    private func grip(at place: CGPoint) -> (grip: PianoRollModel.Grip, id: String)? {
        under(place) ?? (!model.options.tools ? nil : model.isSelecting ? (.around, "") : model.zoom > 1 || model.zoomNotes > 1 ? (.view, "") : nil)
    }

    // MARK: The notes

    private var plot: some View {
        let options = model.options, shown = model.shown, view = model.view, rows = model.rows
        return grid
            .accessibilityHidden(true)
            .overlay(alignment: .topLeading) {
                ZStack(alignment: .topLeading) {
                    Color.clear
                    // Those that are selected are over the others
                    ForEach(Array(model.all.enumerated()), id: \.element.id) { index, one in
                        if model.isInView(one), size.width > 0 { note(one, index).zIndex(model.isSelected(one.id) ? 1 : 0) }
                    }
                    if let head = options.playhead, (view...view + shown).contains(head) {
                        Rectangle().fill(behind.mark(.danger).color).frame(width: max(1, theme.px(3)), height: size.height).offset(x: (head - view) / shown * size.width - theme.px(1.5)).zIndex(2).accessibilityHidden(true)
                    }
                    if let around {
                        Rectangle().strokeBorder((theme.oneBit ? 0xFFFFFF : behind.focus).color, style: StrokeStyle(lineWidth: max(1, theme.px(2)), dash: [theme.px(8, tiny: 2)]))
                            .frame(width: around.width, height: around.height).offset(x: around.minX, y: around.minY).zIndex(3).accessibilityHidden(true)
                    }
                }
                .allowsHitTesting(false)
            }
            .onGeometryChange(for: CGSize.self) { $0.size } action: { size = $0 }
            .contentShape(Rectangle())
            .onTapGesture(coordinateSpace: .local) { at in
                guard size.width > 0, size.height > 0 else { return }
                if let one = under(at) { model.tapped(on: one.id) } else {
                    model.tapped(at: view + at.x / size.width * shown, note: model.viewNotes + rows - 1 - clamp(0, Int(at.y / size.height * Double(rows)), rows - 1))
                }
            }
            .dragged(takes: { grip(at: $0.start) != nil }) { drag in
                if !dragging {
                    guard let one = grip(at: drag.start), model.grab(one.grip, one.id) else { return }
                    dragging = true
                    around = one.grip == .around ? CGRect(origin: drag.start, size: .zero) : nil
                }
                guard size.width > 0, size.height > 0 else { return }
                if around != nil {
                    let now = CGPoint(x: clamp(0, drag.now.x, size.width), y: clamp(0, drag.now.y, size.height))
                    around = CGRect(x: min(now.x, drag.start.x), y: min(now.y, drag.start.y), width: abs(now.x - drag.start.x), height: abs(now.y - drag.start.y))
                }
                model.drag(quarters: drag.way.width / size.width * model.shown, notes: -whole(drag.way.height / size.height * Double(model.rows)))
            } ended: { byHand in end(byHand) }
    }

    private func end(_ byHand: Bool) {
        let some = around.map { area in model.all.filter { model.isInView($0) && seen($0).intersects(area) }.map(\.id) } ?? []
        (dragging, around) = (false, nil)
        model.dropped(meant: byHand, around: some)
    }

    /// The rows of its keys, the beats and the bars, and the loop above them.
    private var grid: some View {
        let options = model.options, low = model.viewNotes, view = model.view, shown = model.shown, snap = model.snap, rows = model.rows
        return Canvas { [theme, behind] context, size in
            let high = size.height / Double(rows)
            func x(_ quarter: Double) -> Double { (quarter - view) / shown * size.width }
            for row in 0..<rows where !theme.oneBit {
                let note = low + rows - 1 - row
                if options.highlight.isEmpty ? !Notes.isBlack(note) : NoteWords.has(options.highlight, note) {
                    context.fill(Path(CGRect(x: 0, y: Double(row) * high, width: size.width, height: high)), with: .color(behind.lightlyPressed.color))
                }
            }
            // The division that notes begin on shows where there is room for it, then the beats, and the bars always
            if !theme.tiny, !theme.oneBit, size.width / shown * snap >= theme.px(14) {
                var quarter = (view / snap - 0.001).rounded(.up) * snap
                while quarter < view + shown {
                    if abs(quarter - quarter.rounded()) > 0.001 { context.line(CGPoint(x: x(quarter), y: 0), CGPoint(x: x(quarter), y: size.height), 1, behind.color.toward(behind.dividingLine, 0.55)) }
                    quarter += snap
                }
            }
            let first = Int((view - 0.001).rounded(.up)), last = Int(view + shown + 0.001)
            for beat in first...max(first, min(last, first + 4096)) {
                let isBar = beat % max(1, options.bar) == 0
                if isBar || !theme.tiny { context.line(CGPoint(x: x(Double(beat)), y: 0), CGPoint(x: x(Double(beat)), y: size.height), isBar ? max(1, theme.px(2)) : 1, isBar ? behind.outline : behind.dividingLine) }
            }
            if let from = options.loopFrom, let to = options.loopTo, to > from {
                let color: ArxRGB = theme.oneBit ? 0xFFFFFF : behind.mark(.success), thick = max(1, theme.px(5)), left = clamp(0, x(from), size.width), right = clamp(0, x(to), size.width)
                if right > left { context.fill(Path(CGRect(x: left, y: 0, width: right - left, height: thick)), with: .color(color.color)) }
                for end in [from, to] where end >= view && end <= view + shown { context.line(CGPoint(x: x(end), y: 0), CGPoint(x: x(end), y: size.height), max(1, theme.px(2)), color) }
            }
        }
    }

    /// How strong it is drawn is how hard it is played.
    private func fill(_ one: RollNote) -> ArxRGB { theme.oneBit ? 0xFFFFFF : behind.color.toward(behind.mark(model.options.tone), 0.45 + 0.55 * Double(one.velocity) / 127).readable(on: behind.color, 2) }

    private func note(_ one: RollNote, _ index: Int) -> some View {
        let box = seen(one), isNothing = one.length <= 0, shape = RoundedRectangle(cornerRadius: theme.px(3, tiny: 0)), isHeld = model.looksHeld && model.markedStop == index, isChosen = model.isSelected(one.id)
        return ZStack {
            if isNothing { shape.strokeBorder(behind.mark(.danger).color, lineWidth: 1) } else {      // It will be gone
                shape.fill(fill(one).color)
                if isHeld || isChosen { shape.strokeBorder((theme.oneBit ? 0 : behind.text).color, lineWidth: max(1, theme.px(2))) }
            }
        }
        .padding(.trailing, 1)
        .frame(width: max(isNothing ? theme.px(8, tiny: 3) : 2, box.width), height: box.height)
        .stop(model, index, SkinShape(corners: .fixed(theme.px(3, tiny: 0))))
        .adjusts(ArxWords.labelAndPart(label: model.label.isEmpty ? ArxWords.roll : model.label, part: model.words(one)), isHeld ? model.aside : "") { by in
            model.byHand {
                // Moves it as another program would, or goes on with what the dial does with it
                if model.isHeld, model.focusedStop == index { model.turned(by) } else if model.stage?.focus(model, stop: index, hold: true) == true {
                    model.turned(by)
                    model.stage?.letGo()
                }
            }
        }
        .accessibilityAddTraits(isChosen ? .isSelected : [])
        .accessibilityAction { model.tapped(on: one.id) }
        .offset(x: box.minX, y: box.minY)
    }

    // MARK: How hard they are played

    /// The bar that is nearest, and of those the one that is selected.
    private func bar(_ x: Double) -> String? {
        let near = theme.px(24, tiny: 4)
        func far(_ one: RollNote) -> Double { abs(seen(one).minX - x) }
        return model.all.filter { model.isInView($0) && far($0) <= near }.min { (far($0), model.isSelected($0.id) ? 0 : 1) < (far($1), model.isSelected($1.id) ? 0 : 1) }?.id
    }

    private var lane: some View {
        let all = model.all.filter { $0.at >= model.view - 0.001 && $0.at < model.view + model.shown }, held = model.looksHeld ? model.markedStop : nil
        return GeometryReader { space in
            Canvas { [theme, behind, model] context, size in
                if !theme.oneBit { context.box(CGRect(origin: .zero, size: size), 0, behind.lightlyPressed) }
                context.line(CGPoint(x: 0, y: size.height - 0.5), CGPoint(x: size.width, y: size.height - 0.5), 1, behind.dividingLine)
                for one in all.sorted(by: { !model.isSelected($0.id) && model.isSelected($1.id) }) {
                    let isStrong = model.isSelected(one.id) || held.map { model.all.indices.contains($0) && model.all[$0].id == one.id } ?? false
                    let x = (one.at - model.view) / model.shown * size.width, wide = max(2, theme.px(6)), high = max(1, size.height * Double(one.velocity) / 127), color = isStrong && !theme.oneBit ? behind.text : fill(one)
                    context.box(CGRect(x: x, y: size.height - high, width: wide, height: high), 0, color)
                    if !theme.tiny { context.disc(CGPoint(x: x + wide / 2, y: size.height - high), wide, color) }
                }
            }
            .contentShape(Rectangle())
            .dragged(2, takes: { bar($0.start.x) != nil }) { drag in
                if !dragging {
                    guard let id = bar(drag.start.x), model.grab(.velocity, id) else { return }
                    dragging = true
                }
                model.drag(quarters: 0, notes: 0, level: 1 - drag.now.y / max(1, space.size.height))
            } ended: { end($0) }
        }
        .accessibilityHidden(true)          // Each note says it
    }

    // MARK: The buttons

    private var tools: some View {
        let high = theme.size(Sizes.pianoRollTools), small = theme.tiny ? 13 : max(high, theme.px(52))
        return HStack(spacing: theme.px(6, tiny: 1)) {
            ForEach([PianoRollModel.Tool.several, .split, .remove], id: \.self) { button($0, small, high) }
            ForEach([PianoRollModel.Tool.closer, .closerNotes], id: \.self) { close($0, high) }
        }
    }

    private func button(_ tool: PianoRollModel.Tool, _ wide: Double, _ high: Double) -> some View {
        let isOn = tool == .several && model.isSelecting, can = tool == .several || !model.selected.isEmpty, shape = theme.shape(most: 10)
        return PlainStop(model: model, stop: model.stop(of: tool), label: model.name(of: tool), shape: shape) { pressed in
            var look = theme.controlLook(isOn ? .solid : theme.oneBit ? .outline : .soft, isOn ? .primary : .neutral, pressed: pressed, behind: behind)
            let _ = look.deep = false
            IconView(tool == .several ? .several : tool == .split ? .split : .trash, theme.tiny ? 9 : theme.icon(.small), can ? look.ink : (look.filled ? theme.on(look.fill) : behind).noFurther)
                .frame(width: wide, height: high).box(look, shape)
        }
        .accessibilityAddTraits(isOn ? .isSelected : [])
    }

    /// How close it is. An arrow says in which direction, and the side that is tapped whether it is less or more.
    private func close(_ tool: PianoRollModel.Tool, _ high: Double) -> some View {
        let notes = tool == .closerNotes, stop = model.stop(of: tool), shape = theme.shape(most: 10), isHeld = model.looksHeld && model.markedStop == stop
        var look = theme.controlLook(theme.oneBit ? .outline : .soft, .neutral, behind: behind)
        look.deep = false
        let ground = look.filled ? theme.on(look.fill) : behind
        return GeometryReader { space in
            HStack(spacing: theme.px(6, tiny: 1)) {
                Arrow().stroke(look.ink.color, style: StrokeStyle(lineWidth: theme.px(3, tiny: 1), lineCap: .round, lineJoin: .round)).frame(width: theme.px(20, tiny: 9), height: theme.px(10, tiny: 5)).rotationEffect(.degrees(notes ? 90 : 0))
                Line(model.times(notes), .small, isHeld ? ground.text(.primary) : look.ink).monospacedDigit().minimumScaleFactor(0.5)
            }
            .frame(width: space.size.width, height: space.size.height)
            .box(look, shape)
            .onTap(of: model, "\(tool)") { model.tapped(tool, by: $0.x < space.size.width / 2 ? -1 : 1) }
        }
        .frame(maxWidth: .infinity).frame(height: high)
        .stop(model, stop, shape)
        .adjusts(model.name(of: tool), model.times(notes)) { by in model.tapped(tool, by: by) }
    }
    private struct Arrow: Shape {
        func path(in box: CGRect) -> Path {
            var path = Path()
            path.move(to: CGPoint(x: box.minX, y: box.midY))
            path.addLine(to: CGPoint(x: box.maxX, y: box.midY))
            for (tip, back) in [(box.minX, box.minX + box.height / 2), (box.maxX, box.maxX - box.height / 2)] {
                path.move(to: CGPoint(x: back, y: box.minY))
                path.addLine(to: CGPoint(x: tip, y: box.midY))
                path.addLine(to: CGPoint(x: back, y: box.maxY))
            }
            return path
        }
    }

    /// The keys beside it.
    private struct Piano: View {
        @Environment(\.arxBehind) private var behind
        let from: Int
        let to: Int

        var body: some View {
            Canvas { [behind, from, to] context, size in
                let high = size.height / Double(to - from + 1), keys = behind.keys
                for note in from...to {
                    let y = Double(to - note) * high
                    context.fill(Path(CGRect(x: 0, y: y, width: size.width, height: high)), with: .color((Notes.isBlack(note) ? keys.black : keys.white).color))
                    if Notes.inOctave(note) == 0 { context.line(CGPoint(x: 0, y: y + high - 0.5), CGPoint(x: size.width, y: y + high - 0.5), 1, keys.line) }
                }
            }
            .accessibilityHidden(true)
        }
    }
}
