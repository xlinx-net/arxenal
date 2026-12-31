import SwiftUI

/// The options that a view was made with, each time anew.
///
/// Options compare equal when only their functions are others, and SwiftUI would leave a view alone whose parts are all
/// equal. Then a button would go on calling what was given to it first, and a list would show the rows of then.
struct Given<Options> {
    private final class Time {}
    let options: Options
    private let time = Time()

    init(_ options: Options) { self.options = options }
}

/// Counts how often a view was made again.
@MainActor final class Counter {
    var count = 0
    func next() -> Int {
        count += 1
        return count
    }
}

/// Keeps the model of a component for as long as its view is there, and tells the stage about it.
struct ComponentHost<Options: ArxOptions, Model: OptionsComponent<Options>>: View {
    private let given: Given<Options>
    private let content: AnyView?
    private let says: Set<String>
    private let configure: (@MainActor (Model) -> Void)?
    @State private var model: Model
    @State private var counter = Counter()
    @Environment(\.arxStanding) private var standing

    /// `says` are the options whose value the app keeps. The others are the component's own.
    init(_ given: Given<Options>, content: AnyView? = nil, says: Set<String> = [], configure: (@MainActor (Model) -> Void)? = nil, make: (Options) -> Model) {
        self.given = given
        self.content = content
        self.says = says
        self.configure = configure
        _model = State(initialValue: make(given.options))
    }

    private var options: Options { given.options }

    var body: some View {
        let edition = refresh()
        ComponentFrame(model: model, content: content)
            .environment(\.arxEdition, edition)
            .onChange(of: model.standing) {
                if !says.isEmpty { model.agree(with: options, on: says) }
            }
            .onChange(of: options) {
                model.take(options)
                if !says.isEmpty { model.agree(with: options, on: says) }
            }
            .onChange(of: edition, initial: true) { model.look() }
            .onChange(of: standing, initial: true) { model.stand(standing) }
            .transformPreference(NodesKey.self) { [model, declares = content != nil] nodes in
                nodes = [Node(component: model, children: declares ? nodes : nil)]
            }
    }

    private func refresh() -> Int {
        model.hand(options)
        configure?(model)
        return counter.next()
    }
}

/// Draws a component that was made by code or from data, with all that is in it.
///
/// Put the components on the stage with ``Stage/add(_:)`` or ``Factory/page(_:on:told:)``. One that isn't on any stage
/// comes onto the one around this view, for as long as the view is there.
public struct ComponentView: View {
    private let model: Component

    /// Draws this component.
    public init(_ model: Component) {
        self.model = model
    }

    public var body: some View {
        let own = model.stage?.owns(model) ?? false
        ComponentFrame(model: model, content: nil)
            .transformPreference(NodesKey.self) { [model] nodes in
                nodes = own ? [] : [Node(component: model, children: nil)]
            }
    }
}

extension Stage {
    /// Whether code put it on the stage, so that no view has to say that it is there.
    func owns(_ one: Component) -> Bool {
        var root = one
        while let parent = root.parent { root = parent }
        return !scopes.contains { $0.declared.contains { $0 === root } }
    }
}

/// What every component has around it, however it is drawn.
struct ComponentFrame: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: Component
    let content: AnyView?

    var body: some View {
        // What it is in is drawn dim with all that is in it, so this isn't dim twice
        let isOff = !model.isEnabled && model.parent?.canBeUsed ?? true, dims = isOff && model.isMarkedInside, isDim = isOff && !dims, opacity = theme.skin.states.disabledOpa
        if model.isHidden {
            Color.clear.frame(width: 0, height: 0).accessibilityHidden(true).layoutValue(key: TakesNoRoom.self, value: true)
        } else {
            model.view(content)
                .isBeside(!model.holds(content) && Stage.tree(model).allSatisfy { $0.stops == 0 })
                .environment(\.arxDims, dims)
                .modifier(FormMarks(isUnsent: !model.saysForm && model.isUnsent, elsewhere: model.saysBelow, isRow: model is RowModel || model is ColorWellModel))
                .opacity(isDim && opacity > 0 ? Double(opacity) / 100 : 1)
                .veiled(isDim && opacity == 0, behind.color)
                .disabled(!model.isEnabled)
                .overlay { if model.isLearning { LearningFrame() } }
                .modifier(MoreToHear(words: model.moreToHear))
                .modifier(KeyFocus(model: model))
                .onGeometryChange(for: CGRect.self) { $0.frame(in: .named(StageSpace.name)) } action: { [weak model] frame in
                    model?.frame = frame
                }
        }
    }
}

/// Around what waits to be given a control somewhere else: short lines, which stand still.
private struct LearningFrame: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind

    var body: some View {
        let line = theme.px(3, tiny: 1), out = theme.px(5, tiny: 1) + line
        theme.shape(most: 14).grown(by: out).inset(by: line / 2).stroke(behind.learning.color, style: StrokeStyle(lineWidth: line, dash: [theme.px(10, tiny: 3), theme.px(7, tiny: 2)]))
            .padding(-out)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }
}

/// What there is to hear about it besides its name and its value.
struct MoreToHear: ViewModifier {
    let words: String
    func body(content: Content) -> some View { if words.isEmpty { content } else { content.accessibilityHint(Text(verbatim: words)) } }
}

/// What a form knows about something with a value that has no room for that itself: a dot at its corner while it wasn't sent yet, and a line below with what
/// it is elsewhere.
private struct FormMarks: ViewModifier {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let isUnsent: Bool
    let elsewhere: String
    /// One of several without anything between them: at a corner nobody could say which one is meant.
    let isRow: Bool

    func body(content: Content) -> some View {
        content
            .overlay(alignment: isRow ? .leading : .topLeading) {
                if isUnsent {
                    let around = theme.px(3, tiny: 1)
                    ChangedDot().padding(around).background { Circle().fill(behind.color.color) }.offset(x: isRow ? 0 : -around, y: isRow ? 0 : -around).allowsHitTesting(false)
                }
            }
            .padding(.bottom, elsewhere.isEmpty ? 0 : theme.size(Sizes.formNowLine))
            .overlay(alignment: .bottomLeading) {
                if !elsewhere.isEmpty { Line(elsewhere, .small, behind.muted).minimumScaleFactor(0.7).padding(.horizontal, theme.px(18, tiny: 0)).frame(height: theme.size(Sizes.formNowLine)) }
            }
    }
}

/// Says that something wasn't sent yet.
struct ChangedDot: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind

    var body: some View {
        Circle().fill(behind.mark(.primary).color).frame(width: theme.size(Sizes.formDot), height: theme.size(Sizes.formDot))
            .accessibilityElement().accessibilityLabel(Text(verbatim: ArxWords.changed))
    }
}

/// Tab, or whatever moves the focus of the system, also stops at what has a value. It is held at once, so that its arrows
/// change it as those of any slider do, and moving on lets go. Between the controls the keys belong to the dial.
private struct KeyFocus: ViewModifier {
    @FocusState private var has: Bool
    let model: Component

    func body(content: Content) -> some View {
        #if os(watchOS)
        content         // The crown is the stage's
        #else
        if model.holds, model.isHeldByKeys {
            content
                .focusable(model.stops > 0 && model.canBeUsed, interactions: .activate)
                .focused($has)
                .focusEffectDisabled()      // The mark of the dial shows where it is
                .onChange(of: has) {
                    guard has else {
                        model.stage?.lostKeys(model)
                        return
                    }
                    model.stage?.gotKeys(model)
                    if !model.isHeld { model.stage?.takeKeys?() }
                }
                .onChange(of: model.isHeld) { if !model.isHeld, has { model.stage?.takeKeys?() } }
        } else {
            content
        }
        #endif
    }
}

/// What is in a component: what a view put there, or the components that code did.
struct Inside: View {
    let model: Component
    let content: AnyView?

    var body: some View {
        if let content {
            content
        } else {
            ForEach(model.children, id: \.identity) { ComponentView($0) }
        }
    }
}

extension Component {
    /// Tells it from others for as long as it is there, whatever its id is.
    var serial: ObjectIdentifier { ObjectIdentifier(self) }
    var identity: ObjectIdentifier { ObjectIdentifier(self) }
    /// Whether there is something in it to draw.
    func holds(_ content: AnyView?) -> Bool { content != nil || !children.isEmpty }
}
