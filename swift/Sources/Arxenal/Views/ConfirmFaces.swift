import SwiftUI

/// What a thing that has to be confirmed is called, or why a person's try came to nothing.
private struct ConfirmWords: View {
    @Environment(\.arxTheme) private var theme
    let words: String
    let color: ArxRGB

    var body: some View {
        Line(words, theme.tiny ? .small : .text, color).minimumScaleFactor(0.6).frame(maxWidth: .infinity)
    }
}

extension View {
    /// Says it to who doesn't see it when something was refused.
    fileprivate func announces(_ model: any Refusing) -> some View {
        onChange(of: model.refused) { if let why = model.refused { AccessibilityNotification.Announcement(why.words).post() } }
    }
}

/// The keys were really there, and went elsewhere. Where a button can't have them, asking for them says for a moment that it does.
private struct WhenFocusGoes: ViewModifier {
    @Environment(\.isFocused) private var isFocused
    let gone: @MainActor () -> Void
    func body(content: Content) -> some View { content.onChange(of: isFocused) { before, now in if before, !now { gone() } } }
}

/// The second step for who can only activate things, below what it is of: a button that says what it will do, and has the focus as soon as it is there.
private struct AsksAgain<Options: ConfirmingOptions>: ViewModifier {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @Environment(\.accessibilityVoiceOverEnabled) private var hasVoice
    @AccessibilityFocusState private var isAsked: Bool
    #if !os(watchOS)
    @FocusState private var hasKeys: Bool
    #endif
    let model: ConfirmingModel<Options>
    let tone: Tone

    func body(content: Content) -> some View {
        VStack(spacing: theme.metrics.gap) {
            content
            if model.isAsking { again }
        }
        // They went elsewhere, so nobody is asked any more
        .onChange(of: isAsked) { before, now in if hasVoice, before, !now { model.takeBack() } }
        .onChange(of: model.isAsking) {
            isAsked = model.isAsking
            #if !os(watchOS)
            if model.isAsking { hasKeys = true } else if hasKeys { model.stage?.takeKeys?() }
            #endif
        }
    }

    private var again: some View {
        let look = theme.controlLook(theme.oneBit ? .outline : .solid, tone, behind: behind), words = ArxWords.confirmIt(label: model.called(.action))
        return Button { model.sayYes() } label: {
            Line(words, theme.tiny ? .small : .text, look.ink).minimumScaleFactor(0.6).padding(.horizontal, theme.px(16, tiny: 2)).frame(minHeight: theme.control(.medium)).width(model.width).box(look, theme.shape())
                .modifier(WhenFocusGoes { model.takeBack() })
        }
        .buttonStyle(.plain)
        .stop(model, ConfirmingModel<Options>.question, theme.shape())
        .accessibilityLabel(Text(verbatim: words))
        .accessibilityFocused($isAsked)
        .accessibilityAction(.escape) { model.takeBack() }
        #if !os(watchOS)
        .focused($hasKeys)
        .onKeyPress(.return, phases: .down) { _ in
            model.sayYes()
            return .handled
        }
        .onKeyPress(.escape) {
            model.takeBack()
            return .handled
        }
        #endif
    }
}

struct HoldToConfirmFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var finger: Int?
    @State private var size = CGSize.zero
    let model: HoldToConfirmModel

    var body: some View {
        face
            .onGeometryChange(for: CGSize.self) { $0.size } action: { size = $0 }
            .contentShape(Rectangle())
            .fingers { heard($0) }
            .stop(model, 0, theme.shape())
            .accessibilityElement(children: .ignore)
            .accessibilityAddTraits(.isButton)
            .accessibilityLabel(Text(verbatim: model.called(.action)))
            .accessibilityHint(Text(verbatim: Reason.words("hold_longer")))
            .accessibilityAction { model.askAgain() }
            .modifier(SaysHowFar(model: model))
            .modifier(AsksAgain(model: model, tone: model.options.tone))
            .announces(model)
    }

    /// Down and up, each at the moment that the event has. One that goes beside it lets go.
    private func heard(_ one: Finger) {
        switch one.phase {
        case .came:
            guard finger == nil, let stage = model.stage, stage.reaches(model) else { return }
            finger = one.number
            stage.pushByHand(model, at: one.at)
        case .moved where finger == one.number:
            if !CGRect(origin: .zero, size: size).insetBy(dx: -12, dy: -12).contains(one.place) { letGo(one.at) }
        case .went where finger == one.number: letGo(one.at)
        case .lost where finger == one.number:
            finger = nil
            model.stage?.takenAway(model)
        default: break
        }
    }

    private func letGo(_ at: Duration) {
        finger = nil
        if model.isPushed { model.stage?.pressUp(at: at) }
    }

    private var face: some View {
        let options = model.options, high = theme.control(.medium), look = theme.controlLook(theme.oneBit ? .outline : .soft, options.tone, disabled: !model.isEnabled, behind: behind)
        let ring = high * 0.68, color = look.filled && !theme.oneBit ? theme.on(look.fill).mark(model.isEnabled ? options.tone : .neutral) : look.ink
        return HStack(spacing: theme.px(8, tiny: 2)) {
            ZStack {
                Circle().strokeBorder(color.color, lineWidth: theme.tiny ? 1 : max(1, theme.px(2)))
                // It is drawn as long as it is held. Without motion it goes in steps, as how far it is has to be seen
                TimelineView(.animation(minimumInterval: theme.moves ? nil : 0.25, paused: !model.isPushed)) { _ in
                    Ring(share: model.share, width: theme.tiny ? 2 : max(3, theme.px(5)), color: color)
                }
                if !theme.tiny { IconView(options.icon ?? .check, ring * 0.55, look.ink) }
            }
            .frame(width: ring, height: ring)
            ConfirmWords(words: model.words, color: look.ink)
        }
        .padding(.leading, high * 0.16 + theme.px(4, tiny: 0))
        .padding(.trailing, theme.px(16, tiny: 2))
        .frame(minHeight: high)
        .width(model.width)
        .box(look, theme.shape())
    }

    private struct Ring: View {
        let share: Double
        let width: Double
        let color: ArxRGB

        var body: some View {
            Canvas { [share, width, color] context, size in
                context.arc(CGPoint(x: size.width / 2, y: size.height / 2), min(size.width, size.height) / 2, width, 0, 360 * share, color)
            }
        }
    }
}

/// While it is held, how far it is: as its value, and said at every quarter.
private struct SaysHowFar: ViewModifier {
    let model: HoldToConfirmModel

    func body(content: Content) -> some View {
        content.background {
            TimelineView(.animation(minimumInterval: 0.1, paused: !model.isPushed)) { _ in
                let quarter = model.isPushed ? Int(model.share * 4) : 0
                Color.clear.onChange(of: quarter) {
                    if quarter > 0 { AccessibilityNotification.Announcement(Words.percent(Double(quarter) / 4)).post() }
                }
            }
        }
        .accessibilityValue(Text(verbatim: model.isPushed ? Words.percent(model.share) : ""))
    }
}

struct SlideToConfirmFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var wide = 0.0
    let model: SlideToConfirmModel

    var body: some View {
        let options = model.options, high = theme.control(.medium), way = max(1, wide - high), left = model.at * way
        let track = track, ground = track.filled ? theme.on(track.fill) : behind
        let handle = handle(on: ground)
        ZStack(alignment: .leading) {
            // The words are in what is left of the way, and go as the handle comes
            if left <= way / 2 || model.refused != nil {
                ConfirmWords(words: model.words, color: track.ink).padding(.leading, left + high).padding(.trailing, high / 3)
            }
            IconView(options.icon ?? .chevronRight, theme.tiny ? 11 : high / 2, handle.ink, heavy: true)
                .frame(width: high, height: high)
                .background { Color.clear.box(handle, theme.shape()).padding(theme.px(5, tiny: 2)) }
                .offset(x: left)
        }
        .leftToRight()
        .frame(maxWidth: .infinity, minHeight: high, maxHeight: high)
        .box(track, theme.shape())
        .onGeometryChange(for: Double.self) { $0.size.width } action: { wide = $0 }
        .animation(model.isDragged ? nil : theme.motion(.quick), value: model.at)
        .contentShape(Rectangle())
        .onTapGesture { model.byHand { model.tapped() } }
        .dragged { model.drag(to: $0.way.width / way) } ended: { model.dropped(byHand: $0) }        // Also after the end was reached: the next finger begins anew
        .width(model.width == .natural ? .fill : model.width)
        .stop(model, 0, theme.shape())
        .adjusts(model.label, Words.percent(model.at)) { by in
            model.byHand {
                if model.stage?.focus(model, hold: true) == true { model.turned(by) }
            }
        }
        .accessibilityHint(Text(verbatim: Reason.words("slide_further")))
        .accessibilityAction { model.askAgain() }
        .modifier(AsksAgain(model: model, tone: model.options.tone))
        .announces(model)
    }

    private var track: Look {
        var look = theme.controlLook(theme.oneBit ? .outline : .soft, model.options.tone, disabled: !model.isEnabled, behind: behind)
        look.deep = false
        return look
    }
    private func handle(on ground: Ground) -> Look {
        var look = theme.controlLook(.solid, model.options.tone, disabled: !model.isEnabled, behind: ground)
        look.deep = false
        return look
    }
}

/// How far something was scrolled, at its side.
struct ScrollMark: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    /// From 0 to 1.
    let at: Double
    /// How much of it is in view.
    let part: Double
    var hasWay = true

    var body: some View {
        let wide = theme.px(4, tiny: 1)
        GeometryReader { space in
            let high = space.size.height, long = max(theme.px(16, tiny: 3), high * part)
            if hasWay { Rectangle().fill(behind.outlineFaint.color).frame(width: theme.oneBit ? 1 : wide).frame(maxWidth: .infinity) }
            RoundedRectangle(cornerRadius: wide / 2).fill(behind.mark(.primary).color).frame(height: long).offset(y: (high - long) * clamp(0, at, 1))
        }
        .frame(width: wide)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// Text that scrolls in its box, and tells a scroller where it is.
struct ScrolledText<Content: View>: View {
    private struct Seen: Equatable {
        var offset = 0.0, high = 0.0, room = 0.0
        var end: Double { max(0, high - room) }
    }

    @Environment(\.arxTheme) private var theme
    @Environment(Stage.self) private var stage: Stage?
    @State private var position = ScrollPosition(edge: .top)
    @State private var seen = Seen()
    let scroller: Scroller
    var hasWay = true
    let saw: (_ offset: Double, _ high: Double, _ room: Double) -> Void
    @ViewBuilder let content: Content

    var body: some View {
        HStack(alignment: .top, spacing: theme.px(10, tiny: 2)) {
            ScrollView(.vertical) { content.frame(maxWidth: .infinity, alignment: .leading) }
                .scrollIndicators(.hidden)
                .scrollBounceBehavior(.basedOnSize)
                .scrollPosition($position)
                .leavesTheCrown(stage, offset: { scroller.offset }, go: { scroller.scroll(by: $0 - scroller.offset, animated: $1) })
                .onScrollGeometryChange(for: Seen.self) { space in
                    Seen(offset: space.contentOffset.y + space.contentInsets.top, high: space.contentSize.height + space.contentInsets.top + space.contentInsets.bottom, room: space.containerSize.height)
                } action: { _, now in
                    seen = now
                    if now.room > 0, now.high > 0 { saw(now.offset, now.high, now.room) }
                }
                .onChange(of: scroller.request) { _, request in
                    guard let request else { return }
                    withAnimation(request.animated ? theme.motion(.quick) : nil) { position.scrollTo(y: request.y) }
                }
            if seen.end > 1 { ScrollMark(at: seen.offset / seen.end, part: seen.room / max(1, seen.high), hasWay: hasWay) }
        }
    }
}

struct ReadFirstFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    @State private var textHeight = 0.0
    @State private var line = 0.0
    let model: ReadFirstModel

    var body: some View {
        VStack(spacing: theme.metrics.gap) {
            card
            button
        }
        .width(model.width == .natural ? .fill : model.width)
        .onAppear { model.isDrawn = true }
        .onDisappear { model.isDrawn = false }
        .announces(model)
    }

    private var card: some View {
        var look = theme.cardLook(on: behind)
        look.deep = false
        let pad = theme.px(20, tiny: 3), ground = look.filled ? theme.on(look.fill) : behind, head = model.title.isEmpty ? 0 : theme.fontSize(.text) * 1.2 + theme.px(8, tiny: 2)
        // Only whole lines
        let each = line > 0 ? line : theme.fontSize(.small) * 1.2, room = max(1, ((model.most(theme.metrics) - 2 * pad - head) / each).rounded(.down)) * each
        return VStack(alignment: .leading, spacing: theme.px(8, tiny: 2)) {
            if !model.title.isEmpty { Line(model.title, .text, look.ink).accessibilityAddTraits(.isHeader) }
            ScrolledText(scroller: model.scroller, saw: { [edition = model.edition] in model.saw(offset: $0, high: $1, room: $2, edition: edition) }) {
                Text(verbatim: model.text).font(theme.font(.small)).foregroundStyle(ground.muted.color)
                    .fixedSize(horizontal: false, vertical: true)
                    .onGeometryChange(for: Double.self) { $0.size.height } action: { textHeight = $0 }
                    .background {
                        Line("0", .small, 0).hidden().onGeometryChange(for: Double.self) { $0.size.height } action: { high in
                            line = high
                            model.scroller.line = high
                        }
                    }
            }
            .id(model.edition)      // Another one begins at its top
            .frame(height: textHeight > 0 ? min(textHeight, room) : room)
        }
        .padding(pad)
        .frame(maxWidth: .infinity, alignment: .leading)
        .box(look, theme.cardShape)
        .environment(\.arxBehind, ground)
        .contentShape(Rectangle())
        .onTapGesture { model.stage?.tap(model, stop: 0) }
        .stop(model, 0, theme.cardShape)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: ArxWords.sentences([model.title, model.text])))
        .accessibilityAdjustableAction { direction in
            model.byHand { model.turned(direction == .increment ? 3 : -3) }
        }
    }

    private var button: some View {
        let isRead = model.isRead, tone = model.options.tone
        return StopButton(model: model, stop: 1, label: model.label) { pressed in
            let look = theme.controlLook(isRead ? .solid : .outline, tone, pressed: pressed && isRead, disabled: !model.isEnabled || !isRead, behind: behind)
            ConfirmWords(words: model.words, color: model.refused != nil ? behind.text : isRead ? look.ink : behind.muted)
                .padding(.horizontal, theme.px(16, tiny: 2))
                .frame(maxWidth: .infinity, minHeight: theme.control(.medium))
                .box(look, theme.shape())
        }
        .stop(model, 1, theme.shape())
        .accessibilityHint(Text(verbatim: isRead ? "" : Reason.words("read_it_first")))
    }
}
