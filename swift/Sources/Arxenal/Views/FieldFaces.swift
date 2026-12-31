import ArxenalMath
import SwiftUI

/// A field: its label with what there is to know about it, and the box with its parts.
struct FieldFace: View {
    @Environment(\.arxTheme) private var theme
    let model: any FieldDrawing

    var body: some View {
        VStack(spacing: 0) {
            if model.hasHead { FieldHead(model: model) }
            FieldBox(model: model)
        }
        .width(model.width == .natural ? .fill : model.width)
        .frame(maxWidth: model.width == .natural ? theme.metrics.column : nil)
        .modifier(FieldVoice(model: model))
    }
}

/// VoiceOver reads a field as one thing, and each of its parts can be changed on its own. One line of text is the text field of the system, or a button that
/// opens the kit's keyboard. Bytes and codes have parts, and the action of a double tap opens the keyboard.
private struct FieldVoice: ViewModifier {
    let model: any FieldDrawing

    func body(content: Content) -> some View {
        let name = model.label.isEmpty ? model.what : model.label
        if model.scrolls {
            content.accessibilityElement(children: .contain).accessibilityLabel(Text(verbatim: name))
        } else {
            let pieces = model.drawn(open: true)
            content
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(verbatim: name))
                .accessibilityValue(Text(verbatim: model.spoken))
                .accessibilityAction { type() }
                .speaksInParts {
                    ForEach(0..<(model.isKnown ? model.partsThere : 0), id: \.self) { part in
                        Color.clear.adjusts(ArxWords.labelAndPart(label: name, part: model.partName(part)), pieces.first { $0.parts.contains(part) }?.text ?? "") { model.turn(part, by: $0) }
                    }
                    if let none = model.nonePlace {
                        Color.clear.accessibilityElement()
                            .accessibilityLabel(Text(verbatim: ArxWords.labelAndPart(label: name, part: ArxWords.none)))
                            .accessibilityAddTraits(.isButton)
                            .accessibilityAction { model.stage?.click(model, stop: none) }
                    }
                }
        }
    }
}

extension FieldVoice {
    private func type() {
        if let hex = model as? HexFieldModel { hex.openKeys(at: 0) } else if let code = model as? CodeFieldModel { code.openKeys(at: 0) } else { model.stage?.tap(model) }
    }
}

struct FieldHead: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: any FieldDrawing

    var body: some View {
        Group {
            if theme.isCrowded {     // What it is called never goes for what there is to say about it
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: theme.px(8)) {
                        name
                        Spacer(minLength: 0)
                        about
                    }
                    VStack(alignment: .leading, spacing: 0) {
                        HStack(spacing: theme.px(8)) { name }
                        HStack(spacing: theme.px(8)) { about }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
            } else {
                HStack(spacing: theme.px(8, tiny: 2)) {
                    name
                    Spacer(minLength: 0)
                    about
                }
            }
        }
        .padding(.horizontal, theme.px(4, tiny: 0))
        .frame(minHeight: theme.size(Sizes.fieldHead))
        .contentShape(Rectangle())
        .onTapBesideParts(model.stage) { model.stage?.tapBeside() }
    }

    @ViewBuilder private var name: some View {
        Line(model.label, .text, behind.text)
        if model.isChanged { ChangedDot() }
    }

    @ViewBuilder private var about: some View {
        let wrong = model.isWrong, words = theme.tiny && wrong ? "" : model.aside
        if wrong { IconView(.warning, theme.icon(.small), behind.text(.danger)) }
        if !words.isEmpty { Line(words, .small, wrong ? behind.text(.danger) : behind.muted).minimumScaleFactor(0.7).layoutPriority(1) }
    }
}

/// The box, as large as possible in as few rows as possible, but rather two rows than small ones.
private struct FieldBox: View {
    private struct Fit: Hashable {
        var face: Face, rows: Int
    }

    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: any FieldDrawing

    private var fits: [Fit] {
        if model.scrolls { return [Fit(face: .text, rows: 1)] }
        let faces: [Face] = theme.tiny ? [.small] : [.title, .text, .small]
        return (model.breaks ? 1...4 : 1...1).flatMap { rows in
            (rows == 1 && model.breaks && !theme.tiny ? Array(faces.prefix(2)) : faces).map { Fit(face: $0, rows: rows) }
        }
    }

    var body: some View {
        let look = look, wrong = model.isWrong, shape = theme.shape(most: 24)
        HStack(spacing: 0) {
            if let color = model as? ColorFieldModel { FieldSwatch(model: color) }
            if model is SearchFieldModel { IconView(.search, theme.icon(.small), ground(look).muted).frame(width: theme.px(44, tiny: 11)) }
            Group {
                if let text = model as? any Typing, model.scrolls {
                    LetterLine(field: model, typing: text)
                } else {
                    ViewThatFits(in: .horizontal) {
                        ForEach(fits, id: \.self) { fit in
                            ZStack {
                                // Room for all its parts, so that nothing moves when they show
                                if model.breaks, !model.keepsRows, !model.isHeld, model.isKnown { PieceRows(model: model, open: true, face: fit.face, rows: fit.rows, isReal: false).hidden() }
                                PieceRows(model: model, open: model.isHeld, face: fit.face, rows: fit.rows, isReal: true)
                            }
                        }
                    }
                    .modifier(KeysOfTheSystem(model: model))
                    .leftToRight()
                }
            }
            .frame(maxWidth: .infinity)
            if let secret = model as? SecretFieldModel { Eye(model: secret).opacity(secret.isKnown ? 1 : 0).allowsHitTesting(secret.isKnown).accessibilityHidden(!secret.isKnown) }
            if let unseen = model as? UnseenFieldModel { Lock(isShut: unseen.entered == true && unseen.value.isEmpty) }
            if model.hasRoomForNone { NoneButton(model: model, stop: model.nonePlace, name: model.called) }
        }
        .padding(.horizontal, theme.size(Sizes.fieldPad))
        .padding(.vertical, theme.size(Sizes.fieldBoxIsRowsAnd) / 2)
        .frame(minHeight: theme.control(.medium))
        .modifier(MaybeBox(look: model.isBoxed ? nil : look, shape: shape))
        .overlay { if wrong, !model.isBoxed { shape.strokeBorder(behind.mark(.danger).color, lineWidth: theme.tiny ? 1 : 2 * theme.stroke).allowsHitTesting(false) } }
        .environment(\.arxBehind, model.isBoxed ? behind : ground(look))
        // Behind it and not around it: the text field of the system would lose a long press to it, and with that its menu
        .background { Color.clear.contentShape(Rectangle()).onTapBesideParts(model.stage) { beside() } }
    }

    /// Between the boxes of a code, or beside its bytes, a finger only just missed one.
    private func beside() {
        guard !model.isHeld, theme.metrics.input != .dialOnly, model is HexFieldModel || model is CodeFieldModel else {
            model.stage?.tapBeside()
            return
        }
        let empty = model.drawn(open: true).first { !$0.parts.isEmpty && $0.text.isEmpty }?.parts.lowerBound ?? 0
        if let hex = model as? HexFieldModel { hex.openKeys(at: empty) } else if let code = model as? CodeFieldModel { code.openKeys(at: empty) }
    }

    private var look: Look { theme.fieldLook(behind) }
    private func ground(_ look: Look) -> Ground { look.filled ? theme.on(look.fill) : behind }
}

extension Theme {
    /// What letters and numbers are entered in.
    func fieldLook(_ behind: Ground) -> Look {
        var look = controlLook(oneBit ? .outline : .soft, .neutral, behind: behind)
        look.deep = false
        return look
    }
}

private struct MaybeBox: ViewModifier {
    let look: Look?
    let shape: SkinShape

    func body(content: Content) -> some View {
        if let look { content.box(look, shape) } else { content }
    }
}

/// The parts of a field, each a place for the dial, in rows.
private struct PieceRows: View {
    @Environment(\.arxTheme) private var theme
    let model: any FieldDrawing
    let open: Bool
    let face: Face
    let rows: Int
    /// Only this one says where its parts are.
    let isReal: Bool

    var body: some View {
        let all = model.drawn(open: open)
        Group {
            if open || rows == 1 || model.keepsRows {
                lines(all)
            } else {
                // Shortened, they follow each other as long as they fit
                ViewThatFits(in: .horizontal) {
                    line(all)
                    lines(all)
                }
            }
        }
        .environment(\.arxTheme, notTooLarge)
    }

    /// An address can't be narrower than it is: with more than twice the size it would be wider than a phone.
    private var notTooLarge: Theme {
        var one = theme
        one.metrics.textScale = min(2, one.metrics.textScale)
        return one
    }

    private func lines(_ all: [FieldPiece]) -> some View {
        VStack(spacing: theme.px(2, tiny: 0)) {
            ForEach(0..<rows, id: \.self) { row in
                line(all.filter { model.row(of: max(0, $0.parts.lowerBound - ($0.parts.isEmpty ? 1 : 0)), in: rows) == row })
            }
        }
    }

    private func line(_ pieces: [FieldPiece]) -> some View {
        HStack(spacing: 0) {
            ForEach(Array(pieces.enumerated()), id: \.offset) { _, piece in
                if piece.parts.isEmpty {
                    PieceText(piece: piece, face: face, ink: nil).padding(.horizontal, theme.px(1, tiny: 0))
                } else {
                    PartView(model: model, piece: piece, face: face, isReal: isReal)
                }
            }
        }
        .fixedSize()
    }
}

private struct PieceText: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let piece: FieldPiece
    let face: Face
    /// Left out, it is what the piece itself has.
    let ink: ArxRGB?

    var body: some View {
        ZStack {
            if piece.digits > 0 { Line(String(repeating: piece.hex ? "d" : "0", count: piece.digits), face, 0).hidden() }
            Line(piece.text, face, ink ?? (piece.faint || piece.parts.isEmpty ? behind.muted : behind.text))
        }
        .monospacedDigit()
    }
}

private struct PartView: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var turned = 0
    @State private var follows: Bool?
    let model: any FieldDrawing
    let piece: FieldPiece
    let face: Face
    let isReal: Bool

    /// The one that the dial is on, or the first of those that it stands for.
    private var part: Int { model.focusedStop.flatMap { piece.parts.contains($0) ? $0 : nil } ?? piece.parts.lowerBound }

    var body: some View {
        let held = isReal && model.isHeld && model.focusedStop.map(piece.parts.contains) ?? false, shape = theme.shape(most: 12)
        let look = held ? heldLook : nil, high = theme.tiny ? theme.size(Sizes.fieldRow) : max(theme.fontSize(face) * 1.25 + theme.px(8), theme.size(Sizes.fieldRow))
        PieceText(piece: piece, face: face, ink: look?.ink)
            .overlay(alignment: .bottom) { if held, model.places(part) > 0, let look { place(look.ink) } }
            .padding(.horizontal, theme.px(model.isBoxed ? room : min(room, 4), tiny: room > 1 ? 1.5 : 0))
            .frame(minWidth: model.isBoxed ? theme.px(36, tiny: 8) : nil, minHeight: high)
            .modifier(MaybeBox(look: look ?? (model.isBoxed ? theme.fieldLook(behind) : nil), shape: shape))
            .overlay {
                if model.isBoxed, model.isWrong { shape.strokeBorder(behind.mark(.danger).color, lineWidth: theme.tiny ? 1 : 2 * theme.stroke) }
            }
            .contentShape(Rectangle())
            .modifier(MaybeStop(model: model, parts: isReal ? piece.parts : 0..<0, shape: shape))
            // The mark goes around it, and leaves what is beside it to be read
            .padding(.horizontal, model.isBoxed ? theme.px(3, tiny: 0.5) : theme.px(max(0, room - 4), tiny: room > 8 ? 1.5 : 0))
            .onGeometryChange(for: Double.self) { $0.size.width } action: { wide = $0 }
            .onTapGesture(coordinateSpace: .local) { tapped($0.x) }
            .highPriorityGesture(held ? drag : nil)
    }

    @State private var wide = 0.0

    private var room: Double {
        switch piece.room {
        case .usual: piece.digits == 4 && piece.hex ? 4 : 7
        case .none: 1
        case .some: 8
        case .much: 12
        }
    }

    private var heldLook: Look {
        var look = theme.controlLook(.solid, .primary, behind: behind)
        look.deep = false
        return look
    }

    /// A line under the digit that turning changes.
    private func place(_ ink: ArxRGB) -> some View {
        let digits = Array(piece.text)
        return HStack(spacing: 0) {
            ForEach(digits.indices, id: \.self) { index in
                Line(String(digits[index]), face, 0).monospacedDigit().hidden()
                    .overlay(alignment: .bottom) { if index == model.place { Rectangle().fill(ink.color).frame(height: theme.px(3, tiny: 1)) } }
            }
        }
    }

    private func tapped(_ x: Double) {
        // With a keyboard a tap types. While it is held, or where only a dial is, it goes to the part
        if !model.isHeld, theme.metrics.input != .dialOnly {
            if let hex = model as? HexFieldModel { return hex.openKeys(at: part) }
            if let code = model as? CodeFieldModel { return code.openKeys(at: part) }
        }
        model.stage?.tap(model, stop: piece.parts.lowerBound)
        let places = model.places(piece.parts.lowerBound)
        if places > 0, wide > 0 { model.byHand { model.take(place: clamp(0, Int(x * Double(places) / wide), places - 1)) } }
    }

    /// Like a wheel, once it is held: before that, the finger may want to scroll the page.
    private var drag: some Gesture {
        DragGesture(minimumDistance: 6).onChanged { drag in
            if follows == nil { follows = abs(drag.translation.height) >= abs(drag.translation.width) }
            guard follows == true, model.isHeld else { return }
            model.stage?.fingerIsTaken = true
            let steps = Int(-drag.translation.height / max(1, theme.px(20))) - turned
            guard steps != 0 else { return }
            turned += steps
            model.byHand { model.turned(steps) }
        }.onEnded { _ in
            follows = nil
            turned = 0
            model.stage?.fingerIsTaken = false
        }
    }
}

/// The mark of the dial, for each of the parts that something stands for.
private struct MaybeStop: ViewModifier {
    let model: Component
    let parts: Range<Int>
    let shape: SkinShape

    func body(content: Content) -> some View {
        if let first = parts.first {
            let on = model.focusedStop.flatMap { parts.contains($0) ? $0 : nil } ?? first
            content.stop(model, on, shape)
                .onGeometryChange(for: CGRect.self) { $0.frame(in: .named(StageSpace.name)) } action: { [weak model] frame in parts.forEach { model?.stopFrames[$0] = frame } }
        } else {
            content
        }
    }
}

/// A colour over chequers at the start of its field.
private struct FieldSwatch: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: ColorFieldModel

    var body: some View {
        // Black and white can't show the colour, but how much of it there is
        if !theme.oneBit || model.options.alpha {
            Group {
                if model.hasValue {
                    SwatchDrawing(color: model.color, shape: theme.shape(most: 12), words: false)
                } else {        // No colour, and not one that can't be seen
                    theme.shape(most: 12).strokeBorder(behind.outline.color, lineWidth: theme.tiny ? 1 : max(2, theme.stroke))
                }
            }
            .frame(width: theme.px(44, tiny: 9), height: theme.px(44, tiny: 9))
                .padding(.trailing, theme.px(4, tiny: 1))
        }
    }
}

/// Says that there is none, at once, at the end of a box or a row. While there is none its room stays, so that nothing moves.
struct NoneButton: View {
    @Environment(\.arxTheme) private var theme
    let model: Component
    /// Its place of the dial. Nothing: there is nothing to take away.
    let stop: Int?
    /// What the value is called for who hears it.
    let name: String
    /// How high it is, where that isn't what a box has room for.
    var high: Double?

    var body: some View {
        let room = Color.clear.frame(width: theme.px(48, tiny: 13), height: high ?? theme.px(42, tiny: 11))
        if let stop {
            StopButton(model: model, stop: stop, label: ArxWords.labelAndPart(label: name, part: ArxWords.none)) { _ in room.overlay { NoneCross() }.contentShape(Rectangle()) }
                .stop(model, stop, theme.shape(most: 12))
        } else {
            room
        }
    }
}

private struct NoneCross: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    var body: some View { IconView(.cross, theme.tiny ? 13 : theme.icon(.small), behind.muted) }
}

/// The word for it where there is no box, after the cross. Without that it is where it was, so that nothing moves.
struct NoneWord: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let hasCross: Bool

    var body: some View {
        HStack(spacing: theme.px(8, tiny: 1)) {
            NoneCross().opacity(hasCross ? 1 : 0)
            Line(ArxWords.none, .small, behind.muted).fixedSize()
        }
        .padding(.horizontal, theme.px(16, tiny: 2))
    }
}

/// The place for none below wheels, and in the last row of a calendar. It fills the room that the picker keeps for it.
struct NonePlaceFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: NonePlaceModel

    var body: some View {
        let shape = theme.shape()
        StopButton(model: model, label: model.heard) { pressed in
            NoneWord(hasCross: true).frame(maxHeight: .infinity).background { if pressed { shape.fill(behind.rowPressed.color) } }
        }
        .stop(model, 0, shape)
        .frame(maxWidth: .infinity)
    }
}

/// That room: the place, or the word by itself where nothing else says that there is none.
struct NoneRoom: View {
    /// Nothing before there may be none.
    let place: NonePlaceModel?
    let saysNone: Bool

    var body: some View {
        ZStack {
            if saysNone { NoneWord(hasCross: false).accessibilityElement(children: .ignore).accessibilityHidden(true) }          // The picker says it
            if let place, !place.isHidden { ComponentFrame(model: place, content: nil) }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

/// Where a password has its eye. There is nothing here to look at, and nothing to press.
private struct Lock: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let isShut: Bool

    var body: some View {
        Color.clear.frame(width: theme.px(46, tiny: 12), height: theme.px(42, tiny: 11))
            .overlay { if isShut { IconView(.lock, theme.tiny ? 9 : theme.icon(.small), behind.muted) } }
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }
}

/// The eye of a password.
private struct Eye: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: SecretFieldModel

    var body: some View {
        StopButton(model: model, stop: model.eye, label: model.shows ? ArxWords.hide : ArxWords.show) { _ in EyeDrawing(shows: model.shows, color: behind.muted) }
            .stop(model, model.eye, theme.shape(most: 12))
    }
}

struct EyeDrawing: View {
    @Environment(\.arxTheme) private var theme
    let shows: Bool
    let color: ArxRGB

    var body: some View {
        IconView(.eye, theme.icon(.small), color)
            .overlay { if !shows { Rectangle().fill(color.color).frame(width: theme.icon(.small), height: max(1, theme.px(2))).rotationEffect(.degrees(-45)) } }
            .frame(width: theme.px(46, tiny: 12), height: theme.px(42, tiny: 11))
            .contentShape(Rectangle())
    }
}

// MARK: - Text

/// One line of text: the letters as parts while the dial is on them, and otherwise the text field of the system, or the text to tap where the kit has
/// a keyboard of its own.
private struct LetterLine: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @Environment(\.layoutDirection) private var direction
    let field: any FieldDrawing
    let typing: any Typing

    var body: some View {
        let system = field.stage?.typesWithSystem ?? true, onLetters = field.showsLetters && !typing.keys.hasSystem
        // The dial is on all of it, while there are no letters that it could be on
        let isMarked = field.focusedStop == 0 && !onLetters && !typing.keys.hasSystem && field.nonePlace != 0
        ZStack {
            if isMarked { Color.clear.stop(field, 0, theme.shape(most: 12)) }
            if system, let typing = typing as? any PlainText {
                SystemText(typing: typing, blank: blank.text, isFaint: blank.faint, isSeen: !onLetters)
                    .opacity(onLetters ? 0 : 1)
            }
            if onLetters { letters.accessibilityHidden(system) } else if !system { arx }
        }
        .frame(maxWidth: .infinity, minHeight: theme.px(42, tiny: 0))
        // Sideways only, as the mark of the dial goes a little beyond it
        .clipShape(Sideways(beyond: theme.focusReach))
        .stopPlaces(field)
    }

    /// What is shown while nothing is typed there.
    private var blank: FieldPiece { field.drawn(open: false).first ?? FieldPiece(text: "", parts: 0..<0, faint: true) }

    private var letters: some View {
        ScrollViewReader { reader in
            ScrollView(.horizontal) {
                HStack(spacing: 0) {
                    ForEach(field.drawn(open: true), id: \.parts.lowerBound) { piece in
                        PartView(model: field, piece: piece, face: .text, isReal: true).id(piece.parts.lowerBound)
                    }
                }
                .padding(.horizontal, theme.px(12, tiny: 2))
                .environment(\.layoutDirection, typing.typedLayout == .text ? direction : .leftToRight)        // Addresses and numbers go the same way everywhere
            }
            .scrollIndicators(.hidden)
            .scrollClipDisabled()
            .rowLeavesTheCrown()
            .defaultScrollAnchor(.center)
            .onChange(of: field.focusedStop, initial: true) { _, on in if let on { reader.scrollTo(on, anchor: .center) } }
        }
    }

    /// A tap opens the keyboard of the kit.
    private var arx: some View {
        let piece = field.drawn(open: false).first
        return Line(piece.map { $0.text.isEmpty ? "_" : $0.text } ?? "_", .text, piece?.faint == true ? behind.muted : behind.text)
            .truncationMode(.head)
            .frame(maxWidth: .infinity)
            .contentShape(Rectangle())
            .onTapGesture { open() }
            // By its name. What is in it is its value, and what it shows while there is nothing in it is neither
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: typing.heardName))
            .accessibilityValue(Text(verbatim: field.saidWords))
            .accessibilityHint(Text(verbatim: field.saidWords == hint ? "" : hint))
            .accessibilityAddTraits(.isButton)
            .accessibilityAction { open() }
    }

    private var hint: String { (typing as? any PlainText)?.heardHint ?? "" }

    private func open() {
        guard theme.metrics.input != .dialOnly else {
            field.stage?.tap(field)
            return
        }
        field.stage?.focus(field)
        typing.startTyping(caret: Letters.count(typing.typed))
    }
}

/// Cuts at the sides, and leaves so much above and below.
private struct Sideways: Shape {
    let beyond: Double
    func path(in rect: CGRect) -> Path { Path(rect.insetBy(dx: 0, dy: -beyond)) }
}

extension View {
    /// Where all places of a field are, as long as none of them is drawn by itself: a page scrolls there.
    fileprivate func stopPlaces(_ model: Component) -> some View {
        onGeometryChange(for: CGRect.self) { $0.frame(in: .named(StageSpace.name)) } action: { [weak model] frame in
            guard let model else { return }
            for stop in 0..<model.stops where model.stopFrames[stop] == nil { model.stopFrames[stop] = frame }
        }
    }
}

/// The text field of the system, which is a password field for a secret.
struct SystemText: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @FocusState private var has: Bool
    /// What the field shows. What a person types goes to the model, which has the last word: then it shows that again.
    @State private var shown = ""
    let typing: any PlainText
    let blank: String
    var isFaint = true
    let isSeen: Bool

    var body: some View {
        let ink = isFaint ? behind.muted : behind.text
        let text = Binding { shown } set: { new in
            guard new != shown else { return }
            // What it showed may be something that the model made something else of already, such as a tag with its comma. Then only what came now is new
            let change = TextChange(from: shown, to: new), isBehind = shown != typing.typedText && change.removed == 0 && change.after.isEmpty
            shown = new
            typing.byHand { typing.typedAll(isBehind ? typing.typedText + change.added : new) }
        }
        Group {
            if typing.hidesTyped, !typing.showsTyped {
                SecureField(text: text) { title }.textContentType(.password)
            } else {
                TextField(text: text) { title }.modifier(KeyboardKind(layout: typing.typedLayout, isSecret: typing.hidesTyped, isPrivate: typing.isSecret))
            }
        }
        .accessibilityLabel(Text(verbatim: typing.heardName))       // On the field itself, and not on what is drawn behind it
        .accessibilityHint(Text(verbatim: typing.heardHint))        // Its value is only what is typed there
        .textFieldStyle(.plain)
        .font(theme.font(.text))
        .foregroundStyle(behind.text.color)
        .tint(behind.focus.color)
        .multilineTextAlignment(.center)
        .background { Line(blank, .text, ink).minimumScaleFactor(0.7).opacity(shown.isEmpty ? 1 : 0).allowsHitTesting(false).accessibilityHidden(true) }
        .modifier(WithoutPlate(text: shown.isEmpty ? blank : typing.typed, color: shown.isEmpty ? ink : behind.text))
        .focused($has)
        .onSubmit { if typing.submitted() { has = false } }
        .modifier(HearsTheSystem(typing: typing, has: $has))
        .allowsHitTesting(isSeen)
        .onChange(of: [shown, typing.typedText], initial: true) { shown = typing.typedText }
    }

    /// What the system draws in it while there is nothing in it, so nothing: the kit draws that itself. A watch has it over what somebody enters there, and the kit's own drawing covers it here.
    private var title: Text {
        #if os(watchOS)
        Text(verbatim: typing.heardName)
        #else
        Text(verbatim: "")
        #endif
    }
}

/// A watch draws a plate behind each of its text fields, and makes them higher than the box here. Nobody edits in them there: a tap opens what the system has to enter
/// text with. So the text is drawn, and the field over it only hears the tap.
private struct WithoutPlate: ViewModifier {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let text: String
    let color: ArxRGB

    func body(content: Content) -> some View {
        #if os(watchOS)
        let room = Color.clear.frame(maxWidth: .infinity).frame(height: max(theme.px(42), theme.fontSize(.text) * 1.25))
        room.overlay { content }        // It has to be seen, or it wouldn't hear a tap
            .overlay {
                Rectangle().fill(behind.color.color).padding(-theme.px(2))
                    .overlay { Line(text, .text, color).minimumScaleFactor(0.7).truncationMode(.head) }
                    .allowsHitTesting(false).accessibilityHidden(true)
            }
            .clipped()
        #else
        content
        #endif
    }
}

/// What the keyboard of the system is for, and what it fills in by itself.
private struct KeyboardKind: ViewModifier {
    let layout: KeyLayout
    var isSecret = false
    /// It can be read while it is typed, and isn't for the system to learn.
    var isPrivate = false
    var isCode = false

    func body(content: Content) -> some View {
        #if os(iOS) || os(visionOS)
        let kind: UIKeyboardType = switch layout {
        case .text: .default
        case .email: .emailAddress
        case .url: .URL
        case .number: .numbersAndPunctuation
        case .hex: .asciiCapable
        case .digits: .numberPad
        }
        let plain = layout != .text || isSecret || isPrivate || isCode
        content.keyboardType(kind).textInputAutocapitalization(plain ? .never : nil).autocorrectionDisabled(plain).textContentType(content: isSecret ? .password : isCode ? .oneTimeCode : layout == .email ? .emailAddress : layout == .url ? .URL : nil)
        #elseif os(watchOS)
        content.textInputAutocapitalization(layout == .text && !isSecret && !isPrivate && !isCode ? nil : .never)
        #else
        content.autocorrectionDisabled(layout != .text || isSecret || isPrivate || isCode)
        #endif
    }
}

#if os(iOS) || os(visionOS)
extension View {
    fileprivate func textContentType(content: UITextContentType?) -> some View { textContentType(content) }
}
#endif

/// Asks the system for its keyboard when the field wants it, and says when it came and went.
private struct HearsTheSystem: ViewModifier {
    let typing: any Typing
    let has: FocusState<Bool>.Binding

    func body(content: Content) -> some View {
        content
            .onChange(of: typing.keys.asked) { has.wrappedValue = true }
            .onChange(of: has.wrappedValue) { _, now in
                typing.keys.hasSystem = now
                if now {
                    typing.stage?.typesInto = typing
                    if typing.stage?.focused !== typing { typing.stage?.focus(typing) }
                } else if typing.stage?.typesInto === typing {
                    typing.stage?.typesInto = nil
                    typing.stage?.takeKeys?()
                }
            }
            .onDisappear {
                typing.keys.hasSystem = false
                if typing.stage?.typesInto === typing { typing.stage?.typesInto = nil }
            }
            .onChange(of: typing.canBeUsed) { if !typing.canBeUsed { has.wrappedValue = false } }
    }
}

/// Bytes and codes have boxes and parts of their own. What the system types goes there through a field that nobody sees.
private struct KeysOfTheSystem: ViewModifier {
    let model: any FieldDrawing

    func body(content: Content) -> some View {
        if let typing = model as? any Typing, model.stage?.typesWithSystem ?? true {
            #if os(watchOS)
            // Nothing opens the text field of a watch but a tap on it. This opens the same, and hands over what came of it, whole or not at all
            content.overlay {
                TextFieldLink(prompt: Text(verbatim: typing.heardName)) { Color.clear.contentShape(Rectangle()) } onSubmit: { text in
                    var caret = 0
                    typing.stage?.focus(typing)
                    typing.byHand { _ = typing.pasteTyped(text, caret: &caret) }
                    if let hex = typing as? HexFieldModel, hex.refused == nil { hex.typingDone() }
                }
                .buttonStyle(.plain)
                .accessibilityHidden(true)      // The field says all of this itself
            }
            #else
            content.background { HiddenText(typing: typing) }
            #endif
        } else {
            content
        }
    }
}

#if !os(watchOS)
/// While an input method makes a letter of several keys, each of its steps carries all of what it has so far. Only what comes of it in the end is typed.
@MainActor final class Composition {
    /// What it has so far.
    private(set) var text: String?
    /// Whether one is at work now, as the system says.
    var asks: @MainActor () -> Bool = { false }

    /// What was typed with this. Nothing if it is the same as `before`, or if there is more to come.
    func heard(_ new: String, before: String, isOpen: Bool) -> TextChange? {
        text = isOpen ? new : nil
        return isOpen || new == before ? nil : TextChange(from: before, to: new)
    }
}

#if os(macOS)
/// Asks the field that has the keys whether an input method has marked something in it.
private struct WhatIsComposed: View {
    let composition: Composition
    var body: some View { Color.clear.onAppear { composition.asks = { (NSApp.keyWindow?.firstResponder as? NSTextView)?.hasMarkedText() ?? false } } }
}
#elseif os(iOS) || os(visionOS)
private struct WhatIsComposed: UIViewRepresentable {
    let composition: Composition

    func makeUIView(context: Context) -> UIView {
        let one = UIView()
        one.isUserInteractionEnabled = false
        composition.asks = { [weak one] in one?.window.flatMap(Self.typing)?.markedTextRange != nil }
        return one
    }
    func updateUIView(_ one: UIView, context: Context) {}

    /// The one in there that has the keys.
    private static func typing(in view: UIView) -> (any UITextInput)? {
        if view.isFirstResponder { return view as? any UITextInput }
        return view.subviews.lazy.compactMap(typing).first
    }
}
#endif

private struct HiddenText: View {
    @FocusState private var has: Bool
    /// What is in it: the letters before the caret, so that there is something to take away.
    @State private var shown = ""
    @State private var wanted = ""
    @State private var caret = 0
    @State private var composition = Composition()
    let typing: any Typing

    var body: some View {
        let text = Binding { composition.text ?? shown } set: { new in
            guard has, let change = composition.heard(new, before: shown, isOpen: composition.asks()) else { return }
            shown = new
            typing.byHand { take(change) }
        }
        TextField(text: text) { Text(verbatim: "") }
            .background { WhatIsComposed(composition: composition) }
            .modifier(KeyboardKind(layout: typing.typedLayout, isCode: typing is CodeFieldModel))
            .textFieldStyle(.plain)
            .foregroundStyle(.clear).tint(.clear)
            .focused($has)
            .allowsHitTesting(false)
            .onChange(of: [shown, wanted]) { if composition.text == nil { shown = wanted } }      // Not at once: another letter may come before it is drawn again
            .onChange(of: has) { _, now in
                guard now else { return finish() }
                caret = typing.keys.caret
                settle()
                shown = wanted
            }
            .onSubmit { done() }
            .modifier(HearsTheSystem(typing: typing, has: $has))
            .accessibilityHidden(true)      // The field says all of this itself
    }

    /// What was typed one by one goes where the caret is. What came at once is taken whole or not at all.
    private func take(_ change: TextChange) {
        var isOver = false
        if change.isSudden {
            isOver = typing.pasteTyped(change.added, caret: &caret) && typing.endsTyping(at: caret)
        } else {
            for _ in 0..<change.removed { typing.takeKey("delete", caret: &caret) }
            if !change.added.isEmpty {
                typing.takeKey(change.added, caret: &caret)
                isOver = typing.endsTyping(at: caret)
            }
        }
        settle()
        if isOver { done() }
    }

    private func settle() {
        wanted = Letters.first(typing.typed, caret)
        typing.reached(caret: caret)
    }

    private func done() {
        finish()
        if typing.submitted() { has = false }
    }

    /// Who is done is done with the letter that they were in the middle of, too.
    private func finish() {
        guard let text = composition.text, let change = composition.heard(text, before: shown, isOpen: false) else { return }
        shown = text
        typing.byHand { take(change) }
    }
}
#endif

/// The text above the keys of the kit.
struct TypedLineFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: TypedLineModel

    var body: some View {
        if let field = model.field {
            let refused = field.keys.isRefused, look = theme.fieldLook(behind), shape = theme.shape(most: 14), note = refused && field.typedNote.isEmpty ? Reason.words("not_valid") : field.typedNote
            VStack(spacing: 0) {
                if !theme.tiny, !field.typedName.isEmpty || !note.isEmpty {
                    HStack(spacing: theme.px(8)) {
                        Line(field.typedName, .small, behind.muted)
                        if !note.isEmpty {
                            Spacer(minLength: 0)
                            Line(note, .small, refused ? behind.text(.danger) : behind.muted)
                            if refused { IconView(.warning, theme.icon(.small), behind.text(.danger)) }
                        }
                    }
                    .padding(.horizontal, theme.px(theme.metrics.round ? 30 : 4))
                    .frame(height: theme.size(Sizes.keyboardTypedHead))
                }
                HStack(spacing: 0) {
                    TypedText(model: model, field: field)
                    if field.hidesTyped {
                        StopButton(model: model, stop: 1, label: field.showsTyped ? ArxWords.hide : ArxWords.show) { _ in EyeDrawing(shows: field.showsTyped, color: look.ink) }
                            .stop(model, 1, shape)
                    }
                }
                .padding(.leading, theme.px(16, tiny: 2))
                .padding(.trailing, field.hidesTyped ? 0 : theme.px(16, tiny: 2))
                .frame(height: theme.size(Sizes.keyboardTypedLine))
                .box(look, shape)
                .overlay { if refused { shape.strokeBorder(behind.mark(.danger).color, lineWidth: theme.tiny ? 1 : 2 * theme.stroke) } }
                .stop(model, 0, shape)
            }
            .frame(width: theme.metrics.round && !theme.tiny ? theme.px(330) : nil)
        }
    }
}

/// The letters with the caret between two of them. A tap puts it there.
private struct TypedText: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: TypedLineModel
    let field: any Typing

    var body: some View {
        let letters = Letters.all(field.typed), caret = model.caret
        ScrollViewReader { reader in
            ScrollView(.horizontal) {
                HStack(spacing: 0) {
                    ForEach(0...letters.count, id: \.self) { index in
                        Caret(isOn: index == caret, steady: model.isHeld).id(index)
                        if index < letters.count {
                            Line(letters[index] == " " ? "\u{A0}" : letters[index], .text, behind.text)
                                .contentShape(Rectangle())
                                .onTapGesture(coordinateSpace: .local) { place in model.byHand { model.put(caret: place.x < theme.fontSize(.text) / 4 ? index : index + 1) } }
                        }
                    }
                }
                .frame(maxHeight: .infinity)
            }
            .scrollIndicators(.hidden)
            .scrollBounceBehavior(.basedOnSize, axes: .horizontal)
            .onChange(of: [caret, letters.count], initial: true) { reader.scrollTo(caret, anchor: .center) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: field.heardName))
        .accessibilityValue(Text(verbatim: field.hidesTyped ? "" : field.typed))
    }
}

/// It blinks, but not where nothing moves. Nothing goes by that.
private struct Caret: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let isOn: Bool
    let steady: Bool

    var body: some View {
        let wide = theme.px(3, tiny: 1)
        if isOn {
            TimelineView(.periodic(from: .now, by: 0.8)) { time in
                let dark = theme.moves && !steady && Int(time.date.timeIntervalSinceReferenceDate / 0.8) % 2 == 1
                Rectangle().fill(behind.focus.color).opacity(dark ? 0 : 1)
            }
            .frame(width: wide, height: theme.fontSize(.text) * 1.2)
        } else {
            Color.clear.frame(width: 0, height: 0)
        }
    }
}

// MARK: - Keys

struct KeyboardFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: KeyboardModel

    var body: some View {
        let rows = model.rows, gap = theme.size(Sizes.keyboardGap), high = theme.size(theme.metrics.round ? Sizes.keyboardKeyHeightRound : Sizes.keyboardKeyHeight)
        GeometryReader { space in
            let wide = space.size.width, each = min((wide + gap) / Double(Key.across(model.layout, model.shape)), theme.px(100) + gap)
            VStack(spacing: gap) {
                ForEach(rows.indices, id: \.self) { row in
                    let widths = rows[row].map(\.width).reduce(0, +)
                    // The last row is where a round screen gets narrower
                    let unit = row == rows.count - 1 && theme.metrics.round ? min(each, wide * 0.78 / widths) : each
                    HStack(spacing: gap) {
                        ForEach(rows[row].indices, id: \.self) { column in
                            key(rows[row][column], rows[..<row].map(\.count).reduce(0, +) + column).frame(width: max(1, rows[row][column].width * unit - gap), height: high)
                        }
                    }
                }
            }
            .frame(maxWidth: .infinity)
            .leftToRight()
        }
        .frame(height: Double(rows.count) * (high + gap) - gap)
        .width(model.width == .natural ? .points(natural) : model.width)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label.isEmpty ? ArxWords.keyboard : model.label))
    }

    private var natural: Double {
        let metrics = theme.metrics
        return metrics.tiny ? metrics.size.width - 2 : metrics.round ? min(theme.size(Sizes.keyboardWidthRound), metrics.side * Sizes.keyboardWidthRound.pixels / Sizes.designedFor) : min(metrics.column, theme.size(Sizes.keyboardWidthAtMost))
    }

    private func key(_ key: Key, _ stop: Int) -> some View {
        let shape = theme.shape(most: 16)
        return StopButton(model: model, stop: stop, label: model.name(of: key)) { pressed in
            let look = look(key, pressed)
            drawn(key, look.ink)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .overlay(alignment: .bottom) {
                    if key.does == .shift, model.hasCaps { Rectangle().fill(look.ink.color).frame(width: theme.px(20, tiny: 7), height: theme.px(3, tiny: 1)).padding(.bottom, theme.px(5, tiny: 1)) }
                }
                .box(look, shape)
        }
        .stop(model, stop, shape)
    }

    @ViewBuilder private func drawn(_ key: Key, _ ink: ArxRGB) -> some View {
        switch key.does {
        case .type(" "):
            GeometryReader { space in
                Rectangle().fill(ink.color).frame(width: space.size.width / 2, height: theme.px(3, tiny: 1)).position(x: space.size.width / 2, y: space.size.height * 0.66)
            }
        case .type(let letter): Line(model.typed(letter), theme.tiny ? .small : .text, ink).minimumScaleFactor(0.5)
        case .page: Line(model.page.next == .letters ? ArxWords.keyLetters : model.page.next == .numbers ? ArxWords.keyNumbers : ArxWords.keySigns, .small, ink).minimumScaleFactor(0.5)
        case .shift: if theme.tiny { Line("^", .small, ink) } else { IconView(.chevronUp, theme.icon(.small), ink) }
        case .delete: if theme.tiny { Line("<", .small, ink) } else { IconView(.backspace, theme.icon(.small), ink) }
        case .done: if theme.tiny { Line(ArxWords.keyDone, .small, ink) } else { IconView(.check, theme.icon(.small), ink) }
        }
    }

    private func look(_ key: Key, _ pressed: Bool) -> Look {
        let isLetter = if case .type = key.does { true } else { false }
        let variant: Variant = key.does == .done || key.does == .shift && model.isShifted ? .solid : theme.tiny ? .ghost : theme.oneBit ? .outline : isLetter ? .soft : .ghost
        var look = theme.controlLook(variant, key.does == .done ? .primary : .neutral, pressed: pressed, behind: behind)
        look.deep = false
        return look
    }
}

// MARK: - Networks

struct SignalFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let bars: Int
    /// Left out, it is what fits the size.
    var high: Double?
    var size = ArxSize.medium
    var color: ArxRGB?

    var body: some View {
        let high = high ?? (theme.tiny ? 8 : theme.icon(size)), wide = theme.tiny ? 11 : high * 1.25
        let gap = theme.tiny ? 1 : max(1.5, wide / 12), each = (wide - 3 * gap) / 4, radius = theme.tiny ? 0 : min(theme.controlRadius(each), each / 3)
        // What isn't reached is only a line at the bottom, so that it takes no colour to tell
        HStack(alignment: .bottom, spacing: gap) {
            ForEach(0..<4, id: \.self) { index in
                RoundedRectangle(cornerRadius: radius)
                    .fill((index < bars ? color ?? behind.mark(.primary) : behind.outline).color)
                    .frame(width: each, height: index < bars ? high * Double(2 + index) / 5 : theme.px(3, tiny: 1))
            }
        }
        .frame(width: wide, height: high, alignment: .bottom)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: ArxWords.signal))
        .accessibilityValue(Text(verbatim: "\(bars) / 4"))
    }
}

/// The bars, and the strength as a number beside them.
struct SignalNumberFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: SignalModel

    var body: some View {
        let known = model.options.known
        HStack(spacing: theme.px(12, tiny: 3)) {
            SignalFace(bars: known ? model.bars : 0, high: nil, size: model.options.size)
            if !model.number.isEmpty { Line(model.number, .text, known ? behind.text : behind.muted).monospacedDigit() }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: model.reads))
    }
}

struct NetworkRowFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: NetworkRowModel

    var body: some View {
        let shape = SkinShape(corners: .percent(theme.skin.controlRound, most: theme.cardRadius))
        if model.stops > 0 {
            StopButton(model: model, label: model.label) { pressed in line.background { if pressed { shape.fill(behind.rowPressed.color) } } }
                .stop(model, 0, shape)
                .accessibilityValue(Text(verbatim: spoken))
        } else {
            line.accessibilityElement(children: .ignore).accessibilityLabel(Text(verbatim: model.label)).accessibilityValue(Text(verbatim: spoken))
        }
    }

    private var spoken: String { ArxWords.joined([model.inUse ? ArxWords.inUse : "", model.options.secured ? ArxWords.secured : "", "\(model.bars) / 4"]) }

    private var line: some View {
        let icon = theme.tiny ? 8 : theme.icon(.small)
        return HStack(spacing: theme.px(10, tiny: 3)) {
            // Also without the mark, so that names are below each other
            IconView(.check, icon, behind.mark(.primary), heavy: true).opacity(model.inUse ? 1 : 0)
            Line(model.label, .text, behind.text).frame(maxWidth: .infinity, alignment: .leading)
            IconView(.lock, icon, behind.mark(.neutral)).opacity(model.options.secured ? 1 : 0)
            SignalFace(bars: model.bars, high: icon, color: behind.text).accessibilityHidden(true)
        }
        .padding(.horizontal, theme.px(18, tiny: 2))
        .frame(minHeight: theme.control(.medium) + theme.px(4, tiny: 0))
        .overlay(alignment: .bottom) {
            if model.isFollowed, model.markedStop == nil, !theme.tiny { Rectangle().fill(behind.dividingLine.color).frame(height: 1) }
        }
        .width(model.width, .leading)
    }
}
