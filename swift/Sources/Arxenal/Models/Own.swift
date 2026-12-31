import SwiftUI

/// What an app draws itself, and what is one of the kit's to a stage all the same: the dial reaches it, others see it and can use it, and it is disabled, hidden and coloured as
/// all of them are.
///
/// Make a class of this, say how many places it has for the dial and what a press does at each, what it is to others, and how it looks:
///
///     @Observable final class Pattern: OwnComponent {
///         private(set) var on: Set<Int> = []
///         override var places: Int { 8 }
///         override func press(_ place: Int) { flip(place) }
///         override var offers: [Affordance] { (0..<8).map { offer(.toggle, "-\($0 + 1)", "Step \($0 + 1)") { $0.on = ... } } }
///         override func use(_ ending: String, _ operation: ArxOperation) -> Outcome { ... }
///         override func draw(_ look: OwnLook) -> AnyView { ... }
///     }
///
/// Show it with ``ComponentView``. When something changes, change it in one place, call ``said()``, and tell the app last: what it does may take this away. So ask
/// ``canGoOn`` after each call into the app or the stage, before anything else is done.
@MainActor @Observable open class OwnComponent: Component {
    /// Makes one.
    ///
    /// - Parameters:
    ///   - id: Its id for others. Left out, it is made from the label. The stage makes it differ from those of others.
    ///   - label: What it is called.
    ///   - width: How wide it is, which is up to how it is drawn.
    override public init(id: String = "", label: String = "", width: ArxWidth = .fill) {
        super.init(id: id, label: label, width: width)
    }

    // MARK: What it says about itself

    /// How many places it has for the dial.
    open var places: Int { 0 }
    /// Whether a press at a place takes hold of a value, so that turning changes that. It lets go with another press, or when the stage says so.
    open func holdsValue(at place: Int) -> Bool { false }
    /// How many values a press goes through at a place, one after the other, before it lets go.
    open func values(at place: Int) -> Int { 1 }
    /// Whether it goes by both ends of a press there, as something that has to be held for a while: see ``pressed(at:down:when:)``.
    open func needsBothEnds(at place: Int) -> Bool { false }
    /// What it adds to its id for each thing that it can ever offer, such as "-1". The stage keeps all of them for it.
    open var suffixes: [String] { [""] }
    /// What it is to others, made anew each time. ``offer(_:_:_:_:)`` makes one.
    open var offers: [Affordance] { [] }

    // MARK: What is done with it

    /// A press or a tap at a place that holds nothing.
    open func press(_ place: Int) {}
    /// The dial turned while it holds a place. `value` says which of its values, from 0.
    open func turn(_ place: Int, value: Int, by steps: Int) {}
    /// It is held, or not any more. It may be anything that ended that.
    open func isTaken(_ taken: Bool) {}
    /// One end of a press, for what has to be held. Go by the difference between the two moments, never by when this is called.
    open func pressed(at place: Int, down: Bool, when: Duration) {}
    /// Whatever a hand was doing is over, and nobody meant that: something came over it, or it was disabled, hidden or taken away. Do nothing for it, and begin anew next time.
    open func takenAway() {}
    /// Somebody else does something with what it offers under an ending. Refuse what makes no sense, and change nothing then. Whether it can be used, and whether a number is one,
    /// was looked at before.
    open func use(_ ending: String, _ operation: ArxOperation) -> Outcome { .unsupported }
    /// How it looks. Mark each place with ``SwiftUICore/View/place(_:of:rounded:)``.
    open func draw(_ look: OwnLook) -> AnyView { AnyView(EmptyView()) }

    // MARK: What it needs of the stage

    /// Something of it changed: it is drawn again by itself if that is observed, and this tells the registry.
    public final func said() { changed() }
    /// Whether it is still there and can be used, and nothing is over it.
    public final var canGoOn: Bool { !isGone && stage?.reaches(self) == true }
    /// The place that the dial is on, if that shows. Where there is no dial it doesn't after a finger.
    public final var placeInView: Int? { markedStop }
    /// Whether the dial has it.
    public final var isInHand: Bool { isHeld }
    /// A finger tapped a place: the dial goes there, and it is pressed or taken hold of.
    public final func tap(_ place: Int) { stage?.tap(self, stop: place) }
    /// A finger drags at a place. Ask with each step of it. False if it can't, or if something took that from it since: then what the finger still does is for nobody.
    public final func drag(_ place: Int) -> Bool { drags(place) }
    /// That finger went. False if it had lost it before, so nothing is done.
    @discardableResult public final func dragIsOver() -> Bool { dragEnded() }
    /// What it offers under an ending of its id, with what is so for all of it.
    public final func offer(_ kind: AffordanceKind, _ ending: String = "", _ label: String = "", _ fill: (inout Affordance) -> Void = { _ in }) -> Affordance {
        var one = about(kind)
        one.id += ending
        if !label.isEmpty { one.label = label }
        fill(&one)
        return one
    }

    // MARK: How the stage sees it

    @ObservationIgnored private var value = 0
    private var on: Int { stage.map { $0.focused === self ? $0.focusedStop : 0 } ?? 0 }

    override var unnamed: String { "control" }
    override var endings: [String] { suffixes }
    override var isTogether: Bool { suffixes.count > 1 }
    override var stops: Int { max(0, places) }
    override var holds: Bool { holdsValue(at: on) }
    override var growsUpward: Bool { true }
    override var hasSeveralParts: Bool { values(at: on) > 1 }
    override var hearsBothEnds: Bool { needsBothEnds(at: on) }
    override func activate(_ stop: Int) { press(stop) }
    override func turned(_ steps: Int) { turn(on, value: value, by: steps) }
    override func taken() {
        value = 0
        isTaken(true)
    }
    override func nextPart() -> Bool {
        value += 1
        return value < values(at: on)
    }
    override func released() { isTaken(false) }
    override func pushed(_ down: Bool) { if let stage { pressed(at: on, down: down, when: stage.now.at) } }
    override func interrupted() { takenAway() }
    override public final var affordances: [Affordance] { offers }
    override public final func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        id.hasPrefix(self.id) ? use(String(id.dropFirst(self.id.count)), operation) : .unknown
    }
    override final func view(_ content: AnyView?) -> AnyView { AnyView(OwnFace(model: self)) }
}

/// The colours and the sizes that what an app draws itself has where it stands: those of the skin, on what is behind it.
@MainActor public struct OwnLook {
    let theme: Theme
    /// The colours on what is behind it, with those of buttons, lines and the focus.
    public let ground: Ground
    /// The skin.
    public var skin: Skin { theme.skin }
    /// The screen.
    public var metrics: Metrics { theme.metrics }

    /// So many pixels of a screen of 466 on this one.
    public func px(_ at466: Double) -> Double { theme.px(at466) }
    /// A font of the kit: `small` for what is beside something, `large` for a title.
    public func font(_ size: ArxSize = .medium) -> Font { theme.font(size == .small ? .small : size == .medium ? .text : .title) }
    /// The corners that controls of the skin have, for a box of any height.
    public func corners(_ height: Double) -> Double { theme.controlRadius(height) }
    /// A button, a chip or the like.
    public func control(_ variant: Variant, _ tone: Tone, pressed: Bool = false) -> BoxColors { ground.control(variant, tone, pressed: pressed) }
    /// Nothing if nothing should move.
    public var motion: Animation? { theme.motion(.quick) }
}

private struct OwnFace: View {
    @Environment(\.arxTheme) private var theme
    @Environment(\.arxBehind) private var behind
    let model: OwnComponent
    var body: some View { model.draw(OwnLook(theme: theme, ground: behind)).width(model.width) }
}

extension View {
    /// Marks the place of the dial in something of the app's own: the focus is drawn there, and the page is scrolled to it.
    ///
    /// - Parameters:
    ///   - place: Which one, from 0.
    ///   - component: What it is a place of.
    ///   - rounded: The radius of its corners in points.
    public func place(_ place: Int, of component: OwnComponent, rounded: Double = 0) -> some View { stop(component, place, SkinShape(corners: .fixed(rounded))) }
}
