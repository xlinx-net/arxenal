import SwiftUI

/// Darkens what is covered. A tap on it leaves.
struct Scrim: View {
    @Environment(\.arxTheme) private var theme
    let stage: Stage?
    var opaque = false
    var clear = false
    let leave: () -> Void

    var body: some View {
        Group {
            if clear {
                Color.clear
            } else if opaque || theme.tiny {
                theme.colors.background.color.color
            } else {
                theme.skin.anywhere.scrim.color.opacity(Double(theme.skin.anywhere.scrimPercent) / 100)
            }
        }
        .ignoresSafeArea()
        .contentShape(Rectangle())
        .onTapBesideParts(stage, leave)
        .accessibilityHidden(true)
    }
}

struct DialogFace: View {
    @Environment(\.arxTheme) private var theme
    let model: DialogModel

    var body: some View {
        let round = theme.metrics.round && !theme.tiny, surface = theme.colors.surface.color
        ZStack {
            Scrim(stage: model.stage) { model.leave() }
            if round {      // A card would lose its corners, so the dialog is as round as the screen
                content().frame(width: theme.metrics.side * 0.66, height: theme.metrics.side - 2 * theme.px(12))
                    .frame(width: theme.metrics.side - 2 * theme.px(12))
                    .box(look(surface), theme.circle)
                    .contentShape(Circle())
                    .onTapBesideParts(model.stage) {}
            } else {
                ViewThatFits(in: .vertical) {
                    card()
                    card(icon: false)       // What doesn't fit: the picture first
                    ScrollViewReader { reader in
                        ScrollView { card(icon: false) }.scrollBounceBehavior(.basedOnSize).leavesTheCrown(model.stage)
                            .onChange(of: model.stage?.showsFocus == true ? model.stage?.focused?.identity : nil, initial: true) { _, answer in
                                if let answer { withAnimation(theme.motion(.normal)) { reader.scrollTo(answer, anchor: .center) } }
                            }
                    }
                }
                .padding(.vertical, theme.px(20, tiny: 0))
            }
        }
        .environment(\.arxBehind, theme.on(surface))
        .accessibilityElement(children: .contain)       // Its own name, and not that of all that is in it
        .accessibilityLabel(Text(verbatim: ArxWords.sentences([model.label, model.options.text])))
    }

    private func look(_ fill: ArxRGB) -> Look {
        var look = theme.cardLook(on: theme.on(theme.colors.background.color))
        look.deep = false
        look.fill = fill
        return look
    }

    private func card(icon: Bool = true) -> some View {
        content(icon: icon)
            .padding(theme.metrics.pad)
            .frame(width: theme.tiny ? theme.metrics.column + 6 : min(theme.metrics.column, theme.px(480)))
            .box(look(theme.colors.surface.color), theme.cardShape)
            .onTapBesideParts(model.stage) {}        // A tap on it isn't beside it
    }

    private func content(icon: Bool = true) -> some View {
        let options = model.options
        return VStack(spacing: theme.px(14, tiny: 3)) {
            if icon, !theme.tiny, let icon = options.icon { AvatarFace(options: AvatarOptions(icon: icon, size: .small, tone: options.tone)) }
            if !options.title.isEmpty {
                Text(verbatim: options.title).font(theme.font(theme.tiny ? .text : .title)).foregroundStyle(theme.colors.background.on.color)
                    .multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.7)
                    .accessibilityAddTraits(.isHeader)
            }
            if !options.text.isEmpty {
                Text(verbatim: options.text).font(theme.font(.text)).foregroundStyle(theme.on(theme.colors.surface.color).muted.color)
                    .multilineTextAlignment(.center).lineLimit(theme.tiny ? 2 : nil).minimumScaleFactor(0.7)
                    .fixedSize(horizontal: false, vertical: !theme.metrics.round)
            }
            AnswersLayout(gap: theme.metrics.gap) {
                ForEach(model.children, id: \.identity) { ComponentFrame(model: $0, content: nil) }
            }
        }
    }
}

struct SheetFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: SheetModel

    var body: some View {
        let given = Double(model.options.height), high = given > 0 ? given : theme.metrics.size.height * (theme.tiny ? 1 : theme.metrics.round ? 0.86 : 0.76)
        ZStack(alignment: .bottom) {
            Scrim(stage: model.stage) { model.leave() }
            PageFace(model: model.content, content: model.inside, height: high)
                .transition(.move(edge: .bottom))
        }
        .onPreferenceChange(NodesKey.self) { nodes in
            MainActor.assumeIsolated {
                if model.inside != nil { model.stage?.declare(nodes, in: model.content) }
            }
        }
        .transformPreference(NodesKey.self) { $0 = [] }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: model.label))
    }
}

struct PopoverFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.layoutDirection) private var direction
    let model: PopoverModel

    var body: some View {
        let wide = model.options.width > 0 ? Double(model.options.width) : theme.px(290, tiny: theme.metrics.column)
        ZStack {
            Scrim(stage: model.stage, clear: true) { model.leave() }
            BesideLayout(about: model.options.about.frame ?? .zero, gap: theme.px(14), theme: theme) {
                CardFace(model: model.content, content: model.inside).frame(width: wide).onTapBesideParts(model.stage) {}
                    .environment(\.layoutDirection, direction)
            }
            .leftToRight()      // It goes by where on the screen the other one is
        }
        .onPreferenceChange(NodesKey.self) { nodes in
            MainActor.assumeIsolated {
                if model.inside != nil { model.stage?.declare(nodes, in: model.content) }
            }
        }
        .transformPreference(NodesKey.self) { $0 = [] }
    }
}

struct ChooserFace: View {
    @Environment(\.arxTheme) private var theme
    let model: ChooserModel

    var body: some View {
        ZStack(alignment: .top) {
            Scrim(stage: model.stage, opaque: true) { model.leave() }
            ForEach(model.children.filter { !($0 is SearchFieldModel) }, id: \.identity) { ComponentFrame(model: $0, content: nil).frame(maxWidth: .infinity, maxHeight: .infinity) }
            if let field = model.children.first(where: { $0 is SearchFieldModel }) { over(field) }
        }
    }

    /// A field over the list, with something under it so that rows don't show around it.
    private func over(_ field: Component) -> some View {
        let ground = theme.colors.background.color.color
        return VStack(spacing: 0) {
            ComponentFrame(model: field, content: nil)
                .frame(maxWidth: theme.tiny ? theme.metrics.column : min(theme.metrics.column, theme.px(theme.metrics.round ? 270 : 420)))
                .padding(.top, theme.px(theme.metrics.round ? 26 : 10, tiny: 0))
                .padding(.bottom, theme.px(4, tiny: 1))
                .frame(maxWidth: .infinity)
                .background(ground)
            if !theme.oneBit, !theme.tiny {
                LinearGradient(colors: [ground, ground.opacity(0)], startPoint: .top, endPoint: .bottom).frame(height: theme.px(20)).allowsHitTesting(false)
            }
        }
    }
}

struct ToastFace: View {
    @Environment(\.arxTheme) private var theme
    let model: ToastModel

    var body: some View {
        let options = model.options, look = look, pad = theme.px(22, tiny: 4), shape = theme.shape(most: 28)
        let icon = options.icon ?? (options.tone == .neutral ? nil : .of(options.tone))
        HStack(spacing: theme.px(9)) {
            if let icon {
                IconView(icon, theme.icon(.small), theme.skin.anywhere.toastIcon(options.tone), heavy: true)
            }
            Text(verbatim: options.text).font(theme.font(.small)).foregroundStyle(look.ink.color).lineLimit(2)
            if !options.action.isEmpty {
                Line(options.action, .small, theme.skin.anywhere.toastAction).layoutPriority(1).padding(.leading, theme.px(5))
            }
        }
        .padding(.horizontal, pad)
        .padding(.vertical, theme.px(14, tiny: 3))
        .box(look, shape)
        .stop(model, 0, shape)
        .contentShape(shape)
        .onTapGesture { if model.stops > 0 { model.stage?.tap(model) } else { model.remove() } }
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(model.stops > 0 ? .isButton : [])
        .frame(maxWidth: theme.metrics.round ? theme.metrics.freeWidth(theme.px(68), theme.px(130)) : theme.metrics.column)
        .padding(.top, theme.px(theme.metrics.round ? 58 : 16, tiny: theme.metrics.round ? 8 : 1))
        .frame(maxHeight: .infinity, alignment: .top)
        .onAppear { AccessibilityNotification.Announcement(options.text).post() }
    }

    private var look: Look {
        var look = theme.flat(theme.skin.anywhere.toast)
        look.deep = theme.skin.surface == .paper
        return look
    }
}

struct HintFace: View {
    @Environment(\.arxTheme) private var theme
    let model: HintModel

    var body: some View {
        // The other way around than the screen, so that it stands out without a shadow
        let colors = theme.skin.anywhere.hint, fill = colors.fill ?? theme.colors.background.on, about = model.options.about.frame ?? .zero, tip = theme.px(8, tiny: 2)
        BesideLayout(about: about, gap: theme.px(16, tiny: 3), theme: theme) {
            Line(model.label, .small, colors.ink)
                .padding(.horizontal, theme.px(16, tiny: 3))
                .padding(.vertical, theme.px(8, tiny: 2))
                .background { theme.shape(most: 16).fill(fill.color) }
                .background {
                    GeometryReader { space in       // The tip
                        let here = space.frame(in: .named(StageSpace.name)), below = here.midY > about.midY
                        Tip().fill(fill.color).frame(width: 2 * tip, height: tip).scaleEffect(y: below ? -1 : 1)
                            .position(x: clamp(3 * tip, about.midX - here.minX, max(3 * tip, here.width - 3 * tip)), y: below ? -tip / 2 : here.height + tip / 2)
                    }
                }
        }
        .leftToRight()
        .allowsHitTesting(false)
        .onAppear { AccessibilityNotification.Announcement(model.label).post() }
    }
}

private struct Tip: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        path.addLines([CGPoint(x: rect.minX, y: rect.minY), CGPoint(x: rect.maxX, y: rect.minY), CGPoint(x: rect.midX, y: rect.maxY)])
        path.closeSubpath()
        return path
    }
}

// MARK: - For views

extension View {
    /// Asks something over the screen while a binding is true. An answer, back or a tap beside it sets it to false.
    public func arxDialog(isPresented: Binding<Bool>, _ options: DialogOptions) -> some View {
        modifier(Presenting(isPresented: isPresented, stays: true) { stage, closed in
            stage.dialog(options).dismissed = closed
        } changed: { overlay in
            if let dialog = overlay as? DialogModel { dialog.follow(options) }
        })
    }

    /// Opens a sheet from the bottom while a binding is true.
    public func arxSheet(isPresented: Binding<Bool>, _ options: SheetOptions = SheetOptions(), @ViewBuilder content: @escaping () -> some View) -> some View {
        modifier(Presenting(isPresented: isPresented, stays: true) { stage, closed in
            stage.sheet(options, content: content).dismissed = closed
        } changed: { overlay in
            if let sheet = overlay as? SheetModel {
                sheet.follow(options)
                sheet.inside = AnyView(content())
            }
        })
    }

    /// Opens the places of an app from the side while a binding is true. Going to one closes it.
    public func arxDrawer(isPresented: Binding<Bool>, _ options: DrawerOptions) -> some View {
        modifier(Presenting(isPresented: isPresented, stays: true) { stage, closed in
            stage.drawer(options).dismissed = closed
        } changed: { overlay in
            if let drawer = overlay as? DrawerModel { drawer.follow(options) }
        })
    }

    /// Opens a small card beside this component while a binding is true. Use it on a view of the kit.
    public func arxPopover(isPresented: Binding<Bool>, width: Int = 0, @ViewBuilder content: @escaping () -> some View) -> some View {
        modifier(PresentingBeside(isPresented: isPresented, stays: true) { stage, about, closed in
            stage.popover(PopoverOptions(about: about, width: width), content: content).dismissed = closed
        } changed: { overlay in
            if let popover = overlay as? PopoverModel { popover.inside = AnyView(content()) }
        })
    }

    /// Says a few words about this component for a moment, once a binding is true. Use it on a view of the kit.
    public func arxHint(isPresented: Binding<Bool>, _ text: String, ms: Int = 2500) -> some View {
        modifier(PresentingBeside(isPresented: isPresented) { stage, about, closed in
            stage.hint(HintOptions(about: about, text: text, ms: ms))
            closed()
        })
    }

    /// Says something at the top for a moment, once a binding is true.
    public func arxToast(isPresented: Binding<Bool>, _ options: ToastOptions) -> some View {
        modifier(Presenting(isPresented: isPresented) { stage, closed in
            stage.toast(options)
            closed()
        })
    }
}

/// Opens something while a binding is true. If the app doesn't let it go, it is open again.
private struct Presenting: ViewModifier {
    @Environment(Stage.self) private var stage
    @Binding var isPresented: Bool
    /// Not for what is only said for a moment.
    var stays = false
    @State private var key: Int?
    @State private var counter = Counter()
    let open: @MainActor (Stage, @escaping @MainActor () -> Void) -> Void
    /// The view was drawn again while it is open: what is in it may be something else.
    var changed: @MainActor (any Overlaid) -> Void = { _ in }

    private var shown: (any Overlaid)? { key.flatMap { key in stage.scopes.first { $0.key == key }?.overlay } }

    func body(content: Content) -> some View {
        content
            .onChange(of: [isPresented, stays && key != nil], initial: true) { old, now in
                if isPresented, key == nil, stays || old == now || !old[0] {
                    open(stage) { [$isPresented] in
                        $isPresented.wrappedValue = false
                        key = nil
                    }
                    if stays { key = stage.scopes.last?.key }
                } else if !isPresented, let shown {
                    shown.close()
                }
            }
            .onChange(of: counter.next()) { if let shown { changed(shown) } }
    }
}

private struct PresentingBeside: ViewModifier {
    @State private var about: Component?
    @Binding var isPresented: Bool
    private let stays: Bool
    private let open: @MainActor (Stage, Component, @escaping @MainActor () -> Void) -> Void
    private let changed: @MainActor (any Overlaid) -> Void

    func body(content: Content) -> some View {
        content
            .onPreferenceChange(NodesKey.self) { [$about] nodes in
                MainActor.assumeIsolated { $about.wrappedValue = nodes.first?.component }
            }
            .modifier(Presenting(isPresented: isPresented(about != nil), stays: stays, open: { stage, closed in
                if let about { open(stage, about, closed) } else { closed() }
            }, changed: changed))
    }

    /// Waits until it is known what it is about.
    private func isPresented(_ known: Bool) -> Binding<Bool> {
        Binding(get: { known && isPresented }, set: { isPresented = $0 })
    }

    init(
        isPresented: Binding<Bool>, stays: Bool = false,
        open: @escaping @MainActor (Stage, Component, @escaping @MainActor () -> Void) -> Void,
        changed: @escaping @MainActor (any Overlaid) -> Void = { _ in }
    ) {
        _isPresented = isPresented
        self.stays = stays
        self.open = open
        self.changed = changed
    }
}
