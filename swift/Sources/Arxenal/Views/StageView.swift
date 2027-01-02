import SwiftUI

/// A screen of components. It keeps the stage's idea of the screen up to date, and lets the dial reach it: the Digital
/// Crown on the watch, and the arrows, Return and Escape where there is a keyboard.
///
///     StageView(skin: .paper) {
///         ArxPage(title: "Lamp") {
///             ArxToggle(label: "On", on: $isOn, width: .fill)
///             ArxSlider(label: "Brightness", value: $brightness, unit: "%")
///         }
///     }
public struct StageView<Content: View>: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.dynamicTypeSize) private var typeSize
    @Environment(\.colorScheme) private var scheme
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.scenePhase) private var phase
    @ScaledMetric(relativeTo: .body) private var scaled = 100.0
    @FocusState private var hasKeys: Bool
    @State private var own: Stage
    /// The room that there would be without a keyboard.
    @State private var withoutKeys = CGSize.zero
    /// The window that it is a part of, once it is known.
    @State private var window: CGSize?
    /// What is to be done once the views have what changed until now.
    @State private var later = Later()
    #if os(watchOS)
    @State private var crown = 0.0
    @State private var crownStep = 0
    #endif

    private let given: Stage?
    /// The first that is as dark or as light as the system is used.
    private let skins: [Skin]
    private let shape: ScreenShape
    private let input: ArxInput
    private let scale: Double?
    private let page: String?
    private let partOfPage: Bool
    private let dial: DialKind?
    private let dialTurnsOnly: Bool?
    private let keyboard: KeyboardUse?
    private let content: Content

    /// Shows a stage that the app has, so that it can use its dial and its registry.
    ///
    /// - Parameters:
    ///   - stage: The stage.
    ///   - shape: Round for a screen that is a circle. Then it is drawn as one.
    ///   - input: Whether there is touch.
    ///   - scale: How large things are, where a screen of 466 pixels is 1. Left out, it is what suits the screen.
    ///   - page: What this page is called, if the stage shows several. See ``Stage/page``.
    ///   - partOfPage: It is a part of a page, such as one control in an app that draws the rest itself, and no small screen: it is never tiny because it is low. Its sizes are those of the window that
    ///     it is in, and only its width and height are its own. Then it isn't round. If all that is on it has `letsThrough`, what lies behind the stage is seen, and gets the fingers beside what is drawn.
    ///   - content: What is on it, such as an ``ArxPage``.
    public init(
        _ stage: Stage, shape: ScreenShape = .rectangle, input: ArxInput = .touchAndDial, scale: Double? = nil, page: String? = nil, partOfPage: Bool = false,
        @ViewBuilder content: () -> Content
    ) {
        given = stage
        _own = State(initialValue: stage)
        skins = []
        dial = nil
        dialTurnsOnly = nil
        keyboard = nil
        self.shape = partOfPage ? .rectangle : shape
        self.input = input
        self.scale = scale
        self.page = page
        self.partOfPage = partOfPage
        self.content = content()
    }

    /// Makes a stage of its own.
    ///
    /// - Parameters:
    ///   - skin: What everything looks like.
    ///   - shape: Round for a screen that is a circle. Then it is drawn as one.
    ///   - input: Whether there is touch.
    ///   - scale: How large things are, where a screen of 466 pixels is 1. Left out, it is what suits the screen.
    ///   - page: What this page is called, if the stage shows several. See ``Stage/page``.
    ///   - partOfPage: It is a part of a page, such as one control in an app that draws the rest itself, and no small screen: it is never tiny because it is low. Its sizes are those of the window that
    ///     it is in, and only its width and height are its own. Then it isn't round.
    ///   - dial: What the dial is, if the app connects one of its own. ``DialKind/noDial`` where there is nothing to turn, as on a phone: then no mark shows after a finger. Left out, it is the
    ///     crown of a watch, and the arrows of a keyboard elsewhere. See ``Stage/dial``.
    ///   - dialTurnsOnly: Whether the dial can't be pressed. Then a tap beside all controls uses the one that has the focus. Left out, it goes by the
    ///     kind of dial. See ``Stage/dialTurnsOnly``.
    ///   - keyboard: What text is typed with. Left out, it is what suits the screen. See ``Stage/keyboard``.
    ///   - content: What is on it, such as an ``ArxPage``.
    public init(
        skin: Skin = .graphite, shape: ScreenShape = .rectangle, input: ArxInput = .touchAndDial, scale: Double? = nil, page: String? = nil, partOfPage: Bool = false,
        dial: DialKind? = nil, dialTurnsOnly: Bool? = nil, keyboard: KeyboardUse? = nil, @ViewBuilder content: () -> Content
    ) {
        self.init(
            skins: [skin], shape: shape, input: input, scale: scale, page: page, partOfPage: partOfPage, dial: dial, dialTurnsOnly: dialTurnsOnly, keyboard: keyboard, content: content)
    }

    /// Makes a stage of its own that is as dark or as light as the system, and changes along with it.
    ///
    ///     StageView(skins: try Skin.all(json: text)) { … }
    ///
    /// - Parameter skins: Such as the dark and the light form of one. It is the first that is as dark or as light as the system, or else the first of all. All others are as for a stage with one skin.
    public init(
        skins: [Skin], shape: ScreenShape = .rectangle, input: ArxInput = .touchAndDial, scale: Double? = nil, page: String? = nil, partOfPage: Bool = false,
        dial: DialKind? = nil, dialTurnsOnly: Bool? = nil, keyboard: KeyboardUse? = nil, @ViewBuilder content: () -> Content
    ) {
        given = nil
        _own = State(initialValue: Stage(skin: skins.first ?? .graphite))
        self.skins = skins
        self.dial = dial
        self.dialTurnsOnly = dialTurnsOnly
        self.keyboard = keyboard
        self.shape = partOfPage ? .rectangle : shape
        self.input = input
        self.scale = scale
        self.page = page
        self.partOfPage = partOfPage
        self.content = content()
    }

    private var stage: Stage { given ?? own }
    /// It is a part of a page and lies over something else of the app: what is on it lets a finger through beside what it draws, so that sees and gets what is behind, too.
    private var isOver: Bool { partOfPage && stage.letsFingersThrough }

    public var body: some View {
        GeometryReader { space in
            let screen = metrics(space.size)
            screenful
                .frame(width: screen.size.width, height: screen.size.height)
                .background { stage.skin.colors.background.color.color.opacity(isOver ? 0 : 1).allowsHitTesting(!isOver) }
                .modifier(ScreenEdge(round: shape == .round))
                .frame(width: space.size.width, height: space.size.height)
                .environment(\.arxTheme, Theme(skin: stage.skin, metrics: screen))
                .environment(\.arxBehind, Theme(skin: stage.skin, metrics: screen).on(stage.skin.colors.background.color))
                .onChange(of: screen, initial: true) {
                    stage.metrics = screen
                    stage.showWhatIsTyped()
                }
        }
        .background { Color.clear.ignoresSafeArea(.keyboard).onGeometryChange(for: CGSize.self) { $0.size } action: { withoutKeys = $0 } }
        .background { if partOfPage { WindowReader { window = $0 } } }
        .background { if shape == .rectangle, !partOfPage { stage.skin.colors.background.color.color.ignoresSafeArea() } }
        .environment(\.colorScheme, stage.skin.isDark ? .dark : .light)
        .environment(\.layoutDirection, .leftToRight)       // On every platform and in every language: only words follow their script
        .environment(stage)
        .onChange(of: phase) { if phase != .active { stage.interruptAll() } }        // What is held isn't seen any more
        .modifier(DialInput(stage: stage, hasKeys: $hasKeys))
        .onChange(of: later.count) { later.run() }
        .onAppear { stage.afterViews = { [later] in later.add($0) } }
        #if os(watchOS)
        .focusable()
        .focused($hasKeys)
        .onAppear { if stage.takesKeys { hasKeys = true } }
        // A page that scrolls would take the crown, from the start and with each touch, and the dial would never turn. A page scrolls along with the dial
        .onChange(of: hasKeys) { if !hasKeys, stage.takesKeys, stage.typesInto == nil { hasKeys = true } }
        .digitalCrownRotation($crown, from: -1_000_000, through: 1_000_000, by: 1, sensitivity: .medium, isContinuous: false, isHapticFeedbackEnabled: true)
        .onChange(of: crown) {
            let step = whole(crown)
            stage.turn(step - crownStep)
            crownStep = step
        }
        #endif
        .onChange(of: skins.fit(dark: scheme == .dark), initial: true) { _, now in if let now, own.skin != now { own.skin = now } }
        .onChange(of: page, initial: true) { if let page { stage.page = page } }
        .onChange(of: dial, initial: true) { if let dial { stage.dial = dial } }
        .onChange(of: dialTurnsOnly, initial: true) { if let dialTurnsOnly { stage.dialTurnsOnly = dialTurnsOnly } }
        .onChange(of: keyboard, initial: true) { if let keyboard { stage.keyboard = keyboard } }
    }

    private func metrics(_ size: CGSize) -> Metrics {
        guard !partOfPage else {
            // Until the window is known: whatever that is, it isn't as small as this
            var one = Metrics(size: size, partOf: window ?? Metrics.unknownPage(around: size), input: input, animate: !reduceMotion, scale: scale)
            one.textScale = clamp(0.8, scaled / 100, 3.2)
            one.moreContrast = contrast == .increased
            return one
        }
        let side = min(size.width, size.height), hasKeys = shape != .round && withoutKeys.width == size.width && withoutKeys.height > size.height
        var one = Metrics(size: shape == .round ? CGSize(width: side, height: side) : hasKeys ? withoutKeys : size, shape: shape, input: input, animate: !reduceMotion, scale: scale)
        if hasKeys { (one.beforeKeys, one.size) = (withoutKeys, size) }
        one.textScale = clamp(0.8, scaled / 100, 3.2)       // The largest of the system
        one.moreContrast = contrast == .increased
        return one
    }

    private var screenful: some View {
        ZStack {
            ZStack { content }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .onTapBeside(stage, !isOver) { stage.tapBeside() }
                .onPreferenceChange(NodesKey.self) { nodes in
                    MainActor.assumeIsolated { stage.declare(nodes) }
                }
                .accessibilityHidden(stage.isCovered)
                .allowsHitTesting(!stage.isCovered)
            ForEach(stage.scopes.compactMap(\.overlay).map(Shown.init)) { one in
                ComponentFrame(model: one.component, content: nil)
                    .accessibilityElement(children: .contain)
                    .accessibilityAddTraits(stage.takesKeys ? .isModal : [])         // Beside other things it covers only what is on this stage, which is hidden below
                    .accessibilityAction(.escape) { stage.leave() }
                    .accessibilityHidden(one.component !== stage.scopes.last?.overlay)
                    .transition(.opacity)
            }
            ForEach(stage.notices.map(Shown.init)) { one in
                ComponentFrame(model: one.component, content: nil).transition(.opacity)
            }
        }
        .tellsOfFingers(stage)
        .coordinateSpace(.named(StageSpace.name))
        .animation(stage.theme.motion(.slow), value: stage.scopes.count)
        .animation(stage.theme.motion(.normal), value: stage.notices.map(\.identity))
    }
}

extension Metrics {
    /// A screen that a stage of this size could be a part of: that of a phone, or a larger one.
    static func unknownPage(around size: CGSize) -> CGSize { CGSize(width: max(size.width, 390), height: max(size.height, 700)) }
}

#if os(watchOS)
import WatchKit

/// Says how large the window is that it is in.
private struct WindowReader: View {
    let told: @MainActor (CGSize) -> Void
    var body: some View { Color.clear.onAppear { told(WKInterfaceDevice.current().screenBounds.size) } }
}
#elseif os(macOS)
import AppKit

private struct WindowReader: NSViewRepresentable {
    let told: @MainActor (CGSize) -> Void

    final class Reads: NSView {
        var told: @MainActor (CGSize) -> Void = { _ in }
        private var last: CGSize?
        override func hitTest(_ point: NSPoint) -> NSView? { nil }
        override func viewDidMoveToWindow() {
            super.viewDidMoveToWindow()
            NotificationCenter.default.removeObserver(self)
            guard let window else { return }
            NotificationCenter.default.addObserver(self, selector: #selector(read), name: NSWindow.didResizeNotification, object: window)
            read()
        }
        @objc func read() {
            guard let size = window?.contentView?.bounds.size, size != last else { return }
            last = size
            told(size)
        }
    }

    func makeNSView(context: Context) -> Reads {
        let one = Reads()
        one.told = told
        return one
    }
    func updateNSView(_ one: Reads, context: Context) { one.told = told }
}
#else
import UIKit

private struct WindowReader: UIViewRepresentable {
    let told: @MainActor (CGSize) -> Void

    final class Reads: UIView {
        var told: @MainActor (CGSize) -> Void = { _ in }
        private var last: CGSize?
        override func didMoveToWindow() {
            super.didMoveToWindow()
            read()
        }
        /// A device that is turned lays everything out again.
        override func layoutSubviews() {
            super.layoutSubviews()
            read()
        }
        private func read() {
            guard let size = window?.bounds.size, size != last else { return }
            last = size
            let told = told
            Task { @MainActor in told(size) }           // Not while the layout is being made
        }
    }

    func makeUIView(context: Context) -> Reads {
        let one = Reads()
        (one.told, one.isUserInteractionEnabled) = (told, false)
        return one
    }
    func updateUIView(_ one: Reads, context: Context) { one.told = told }
}
#endif

/// What waits until the views are drawn: another round of theirs, so that whatever a binding opens is open by then.
@MainActor @Observable private final class Later {
    private(set) var count = 0
    @ObservationIgnored private var waiting: [@MainActor () -> Void] = []

    func add(_ run: @escaping @MainActor () -> Void) {
        waiting.append(run)
        count += 1
    }

    func run() {
        let now = waiting
        waiting = []
        guard !now.isEmpty else { return }
        Task { @MainActor in now.forEach { $0() } }
    }
}

private struct Shown: Identifiable {
    let component: Component
    var id: ObjectIdentifier { ObjectIdentifier(component) }
    init(_ component: Component) { self.component = component }
}

private struct ScreenEdge: ViewModifier {
    let round: Bool

    func body(content: Content) -> some View {
        if round { content.clipShape(Circle()) } else { content }
    }
}

/// The dial on a keyboard.
private struct DialInput: ViewModifier {
    let stage: Stage
    let hasKeys: FocusState<Bool>.Binding

    func body(content: Content) -> some View {
        #if os(watchOS)
        content
        #else
        content
            // Beside what is on it, and not around that: so what is in there and has the keys itself, such as something of the app's own, isn't the stage
            .background { Color.clear.focusable().focused(hasKeys).focusEffectDisabled().accessibilityHidden(true) }
            .onAppear {
                stage.takeKeys = { hasKeys.wrappedValue = true }
                if stage.takesKeys { hasKeys.wrappedValue = true }
            }
            // The key can come up elsewhere, where nobody hears it
            .onChange(of: hasKeys.wrappedValue) { if !hasKeys.wrappedValue { stage.keysLeft() } }
            .onKeyPress(keys: [.upArrow, .downArrow, .leftArrow, .rightArrow]) { press in
                guard isOurs else { return .ignored }
                // A held value grows upward, as with the slider of the system. In lists and between controls down is on
                let up = stage.isHeld && stage.focused?.growsUpward == true
                switch press.key {
                case .rightArrow: stage.turn(1)
                case .leftArrow: stage.turn(-1)
                case .upArrow: stage.turn(up ? 1 : -1)
                default: stage.turn(up ? -1 : 1)
                }
                return .handled
            }
            // Once for each time it goes down: a key that is held isn't pressed again and again. What has to be held hears when it comes up
            .onKeyPress(.return, phases: [.down, .up]) { press in
                guard press.phase == .down else {
                    guard isOurs else { return .ignored }
                    stage.pressUp()
                    return .handled
                }
                guard isOurs else { return .ignored }
                if !stage.enter() { stage.pressDown() }
                return .handled
            }
            .onKeyPress(.tab, phases: .down) { press in
                guard isOurs else { return .ignored }
                return stage.tab(back: press.modifiers.contains(.shift)) ? .handled : .ignored
            }
            // Letters are for the field that the dial is on, and digits also for a keypad that is there to be used
            .onKeyPress(phases: [.down, .repeat]) { press in
                guard isOurs else { return .ignored }
                if press.modifiers.contains(.command), press.key.character == "v" { return paste() ? .handled : .ignored }
                guard press.modifiers.isDisjoint(with: [.command, .control]) else { return .ignored }
                let isDelete = press.key == .delete || press.key.character == "\u{7F}"
                return (isDelete ? "\u{7F}" : press.characters).reduce(false) { stage.typed($1, isRepeated: press.phase == .repeat) || $0 } ? .handled : .ignored
            }
            #if os(macOS)
            .onPasteCommand(of: [.plainText]) { _ in _ = paste() }      // From the menu
            #endif
            // What is open and can't be left keeps the key, or the app would go back behind it
            .onKeyPress(.escape, phases: .down) { _ in
                guard stage.typesInto == nil else {
                    stage.takeKeys?()       // It stops typing first
                    return .handled
                }
                return stage.back() ? .handled : .ignored
            }
        #endif
    }

    /// Whether a key is for the dial: not while text is typed, and not if it was pressed in something of the app's own, such as a player or a button that it drew.
    private var isOurs: Bool { stage.typesInto == nil && (hasKeys.wrappedValue || stage.keyOwner != nil) }

    #if os(macOS)
    private func paste() -> Bool { stage.typesInto == nil && NSPasteboard.general.string(forType: .string).map(stage.pasted) ?? false }
    #elseif !os(watchOS)
    private func paste() -> Bool { UIPasteboard.general.string.map(stage.pasted) ?? false }
    #endif
}
