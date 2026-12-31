import SwiftUI

/// All options of one component, as the catalogue has them.
public protocol ArxOptions: Equatable, Sendable {
    /// The component's name in the catalogue.
    static var component: String { get }
    /// Reads them from data.
    @MainActor init(from: OptionReader) throws
}

/// Options of something that can be used: why not, if it can't.
public protocol ControlOptions: ArxOptions {
    /// It can't be used.
    var disabled: Bool { get set }
    /// It takes no room, and isn't offered.
    var hidden: Bool { get set }
    /// Why it can't be used, in words for a person.
    var whyDisabled: String { get set }
    /// It waits to be given a control somewhere else.
    var learning: Bool { get set }
}

/// Options of something that a person sets to a value: what a form knows about it. The component never finds out by itself.
public protocol ValueOptions: ControlOptions {
    /// What it is set to wasn't sent yet.
    var changed: Bool { get set }
    /// What it is elsewhere by now, in words, if that is something else.
    var now: String { get set }
}

/// Options of what is several controls in one, each of which may be one that can't be changed now.
public protocol PartsOptions: ControlOptions {
    /// Those that can't be changed, with the reason.
    var disabledParts: [DisabledPart] { get set }
    /// The one that has the mark of the dial, as whoever has the dial says. Empty for none.
    var markedPart: String { get set }
    /// Whether that is held there.
    var markedPartHeld: Bool { get set }
    /// What the app calls them. One that isn't in it has the kit's word.
    var partNames: [PartName] { get set }
}

/// What all components share: their id and label, how the dial uses them, and what they offer to others.
///
/// A component is a model. The views of the kit make one for themselves; make one yourself to build a screen from
/// data, or to test how it behaves without a screen, and show it with a ``ComponentView``.
@MainActor @Observable open class Component: AffordanceSource {
    /// Its id among everything on the stage. A number is added if it was taken.
    public internal(set) var id: String
    /// What it is called.
    public private(set) var label: String
    /// Whether it can be used. Disabled, it is still offered but can't be used, and the dial passes it by.
    public var isEnabled: Bool { !isOff && !viewed.disabled }
    /// What was said about why it is disabled. Others get it, too. The nearest reason counts: its own, or else that of what it is in and is disabled with.
    public var whyDisabled: String { canBeUsed ? "" : nearestReason }
    private var nearestReason: String {
        let own = isEnabled ? "" : isOff && !why.isEmpty ? why : viewed.why
        return own.isEmpty ? parent?.nearestReason ?? "" : own
    }
    /// Whether it is hidden. Then it takes no room and isn't offered.
    public var isHidden: Bool { isAway || viewed.hidden }
    // What the app says by its options or its code. What a view around it says comes on top
    private var isOff = false
    private var why = ""
    private var isAway = false
    private(set) var viewed = Standing()
    /// How wide it is.
    public private(set) var width: ArxWidth = .natural
    /// What was put in it, for a card and others that hold things.
    public internal(set) var children: [Component] = []

    /// Whether it can be used: neither it nor what it is in is disabled.
    public var canBeUsed: Bool { isEnabled && (parent?.canBeUsed ?? true) }

    /// The stage it is on.
    public internal(set) var stage: Stage? {
        get { stageKey == nil ? nil : place }       // The key, as what draws it has to hear when it comes onto one
        set {
            place = newValue
            stageKey = newValue.map(ObjectIdentifier.init)
        }
    }
    @ObservationIgnored private weak var place: Stage?
    private var stageKey: ObjectIdentifier?
    @ObservationIgnored weak var parent: Component?
    /// What a finger that drags it has.
    @ObservationIgnored private(set) var grip: Stage.Grip?
    /// The same for what draws it: a finger is at it now, so it may look held where nothing else shows that it is.
    private(set) var isUnderFinger = false
    /// Its parts that a hand is ahead of the app with, and what the app said of these meanwhile. See ``waits(_:_:)``.
    @ObservationIgnored private var inHands: Set<Int> = []
    @ObservationIgnored private var waiting: [(part: Int, say: @MainActor () -> Void)] = []
    /// The parts of it that can't be changed now, while the others can.
    public private(set) var disabledParts: [DisabledPart] = []
    /// The part that has the mark of the dial because somebody else says so, by the same word as in ``disabledParts``. Empty for none.
    public private(set) var markedPart = ""
    /// Whether whoever has the dial holds that part.
    public private(set) var isMarkedPartHeld = false
    /// What the app calls its parts, by the same words as in ``disabledParts``.
    public private(set) var partNames: [PartName] = []
    @ObservationIgnored var isNamed = false
    /// A finger that comes down beside what it draws isn't for it, but for what is behind.
    var letsFingersThrough: Bool { false }
    /// Whether something of it is at this place of the stage, for one that lets through.
    func isDrawn(at place: CGPoint) -> Bool { true }
    /// It goes back when a hand lets go.
    var springs: Bool { false }
    /// It was on a stage and isn't any more. What is gone tells nobody anything.
    @ObservationIgnored var isGone = false
    /// What ``call(_:drawsLabel:)`` said, for one that draws a label of its own.
    @ObservationIgnored private var calledInPlace = ""
    /// Whether it waits to be given a control somewhere else, such as a dial that sends MIDI. It can be used as before, and no time ends it.
    public private(set) var isLearning = false
    /// Which control it was given, in the app's words. Empty for none.
    public private(set) var assigned = ""
    /// Where it and its stops are on the stage, as far as it is drawn.
    @ObservationIgnored var frame: CGRect?
    @ObservationIgnored var stopFrames: [Int: CGRect] = [:]
    /// What a finger can tap in it that is no whole place of the dial.
    @ObservationIgnored var tapPlaces: [String: TapPlace] = [:]

    init(id: String, label: String, width: ArxWidth = .natural) {
        self.id = id
        self.label = label
        self.width = width
    }

    // MARK: What an app does with it

    /// Changes the label.
    public func setLabel(_ label: String) {
        guard label != self.label else { return }
        self.label = label
        partsRenamed()
        changed()
    }

    /// Says what it is called to others, for what shows no text.
    public func name(_ label: String) {
        guard label != self.label else { return }
        self.label = label
        partsRenamed()
    }

    /// Lets it be used, or not. `why` is for others, in words for a person.
    public func setEnabled(_ enabled: Bool, why: String = "") {
        guard enabled == isOff || why != self.why else { return }
        isOff = !enabled
        self.why = why
        if isOff { loseAll() }
        changed()
    }

    /// Of what is several controls in one: these parts are dim, the dial passes them by, and neither a finger nor others change them. The app still can. Those that aren't in it can be changed again.
    /// What is held and can't be changed any more lets go. While all of it is disabled so are they, each for its own reason if it has one. On what is one control it does nothing.
    public func setDisabledParts(_ parts: [DisabledPart]) {
        guard parts != disabledParts else { return }
        disabledParts = parts
        partsChanged()
        let had = inHands
        for part in had where !hasUse(ofPart: part) { handGone(part) }
        // A finger that has nothing left would take the part beside that one: it is lost until it comes down anew
        if !had.isEmpty, inHands.isEmpty, grip?.isLost == false { stage?.takenAway(self) }
        changed()
    }

    /// Of what is several controls in one: this part has the mark of the dial, for an app that has the dial itself and only draws with this. `held`: a stronger one. It is only drawn, on every stage, also
    /// on one without a dial: the stage's own focus stays where it is, nothing is held, no value changes, and nobody hears of it. It goes by the part and not by a place of the dial, as one place can be
    /// for two. While a part is marked no other mark is drawn. Empty, or a part that it hasn't: none.
    public func setMarkedPart(_ part: String, held: Bool = false) {
        let held = held && !part.isEmpty
        guard part != markedPart || held != isMarkedPartHeld else { return }
        (markedPart, isMarkedPartHeld) = (part, held)
    }

    /// What the app calls its parts, in place of the kit's own words: where a name is written, and for who hears it. All of them anew: one that isn't in it has the kit's word. Without a `name` it is written
    /// nowhere, for who writes it beside the component, and others hear the kit's word. Ids don't go by it, and nobody is told. On what is one control it does nothing.
    public func setPartNames(_ names: [PartName]) {
        guard names != partNames else { return }
        partNames = names
        partsRenamed()
        changed()
    }

    /// Hides it, or shows it again.
    public func setHidden(_ hidden: Bool) {
        guard hidden != isAway else { return }
        isAway = hidden
        if hidden { loseAll() }
        changed()
    }

    /// Lets it wait to be given a control somewhere else, or not any more. Others see it.
    public func setLearning(_ learning: Bool) {
        guard learning != isLearning else { return }
        isLearning = learning
        changed()
    }

    /// It has this control now, such as "CC 74", in the words of the app, and doesn't wait any more. Others see it. Empty: it has none.
    public func assign(to control: String) {
        isLearning = false
        assigned = control
        changed()
    }

    /// Changes how wide it is.
    public func setWidth(_ width: ArxWidth) {
        if width != self.width { self.width = width }
    }

    /// Takes it off the stage for good. What a view made goes away with that view instead.
    public func remove() {
        stage?.remove(self)
    }

    /// Puts something into it, at the end.
    @discardableResult public func add<Other: Component>(_ child: Other) -> Other {
        container.children.append(child)
        child.parent = container
        container.childrenChanged()
        if let stage { stage.adopt(child) }
        return child
    }

    // MARK: The dial

    /// How many places in it can have the focus.
    var stops: Int { 0 }
    /// Whether anything at this place can be changed now. The dial passes by one where nothing can.
    func canUse(_ stop: Int) -> Bool { true }
    /// Letters go into it. That it has the focus shows then in any case, also after a finger where there is no dial.
    var takesLetters: Bool { false }
    /// Where there is no dial a tap needn't show first where that is. True: the tap did all that it was for.
    func tappedWithoutDial(_ stop: Int) -> Bool { false }
    /// A finger tapped a little beside this place, which is smaller than a finger: as if it had been on it.
    func tappedBeside(_ stop: Int) { stage?.tap(self, stop: stop) }
    /// Whether it does something just now. It is still a place for the dial, but a press on it does nothing.
    var isBusy: Bool { false }
    /// Whether a press keeps the dial on it, and turning changes it.
    var holds: Bool { false }
    /// Whether it is all there is for the dial, so it never lets go.
    var keepsDial: Bool { false }
    /// Whether it is held as soon as the focus of the system comes to it, so that the arrows change it.
    var isHeldByKeys: Bool { true }
    /// Whether the up key makes it more while it is held, as opposed to going back in a list.
    var growsUpward: Bool { false }
    /// A press or a tap on a stop.
    func activate(_ stop: Int) {}
    /// Somebody activated a stop who has only that, such as with a screen reader, a voice or a switch: ``Stage/click(_:stop:)``. For most it is what a tap is.
    func clicked(_ stop: Int) { stage?.tap(self, stop: stop) }
    /// It asks something of who is there, and can't be reached any more.
    func asksInVain() {}
    /// The dial turned while it holds it.
    func turned(_ steps: Int) {}
    /// A press takes hold of it anew: what has several values begins with the first.
    func taken() {}
    /// A press while it holds the dial. True if there is more to set.
    func nextPart() -> Bool { false }
    /// Whether it has several values that a press goes through, so that a tap beside all controls does so, too, where the dial can't be pressed.
    var hasSeveralParts: Bool { false }
    /// The focus went to something else.
    func left() {}
    /// The focus came to it, or to one of those in it, from somewhere else.
    func cameTo() {}
    /// And it is neither on it nor on one of those in it any more. It isn't told of what was taken away.
    func goneFrom() {}
    /// Return on a keyboard that is really there. True if that is something else here than a press: ``Stage/enter()``.
    func enterKey() -> Bool { false }
    /// It isn't held any more, however that came. After a press it was told so by ``nextPart()`` before.
    func released() {}
    /// Whether it goes by both ends of a press: when it goes down, and when it comes up.
    var hearsBothEnds: Bool { false }
    /// It was pressed down, or let go of.
    func pushed(_ down: Bool) {}
    /// Turning while a hand has it down is for it. Otherwise that ends the press, and goes on.
    var turnsWhileDown: Bool { false }
    /// Whatever a hand is doing with it is over, and nobody meant that: something came over it, or it was disabled, hidden or taken away.
    func interrupted() {}
    /// It, or what it is in, was disabled or hidden: nobody is at it any more, also not with a control of their own.
    func lost() {}
    /// Something came over it: no hand gets there, also not a control of their own.
    func covered() {}
    private func loseAll() { Stage.tree(self).forEach { $0.lost() } }
    /// It came onto a stage.
    func cameOnStage() {}
    /// The focus came to one of its stops.
    func stopReached(_ stop: Int) {}

    // MARK: For others

    /// What it offers now.
    public var affordances: [Affordance] { [] }

    /// Uses what it offers.
    public func operate(_ id: String, _ operation: ArxOperation) -> Outcome { .unsupported }

    /// What a form knows about its value. Only what has ``ValueOptions`` says anything here.
    fileprivate(set) var isUnsent = false
    /// What its value is elsewhere by now.
    fileprivate(set) var elsewhere = ""
    /// The same in words, or nothing: "Is 40 now".
    var elsewhereWords: String { elsewhere.isEmpty ? "" : ArxWords.filled(Reason.words("changed_elsewhere"), ["now": elsewhere]) }
    /// Whether it draws both itself. Others get a dot at their corner and a line below.
    var saysForm: Bool { false }
    /// What stands in that line.
    var saysBelow: String { saysForm ? "" : elsewhereWords }

    /// What it is made of its id from if it has neither an id nor a label.
    var unnamed: String { "control" }
    /// Several of what it offers are one thing, so each of them says of which.
    var isTogether: Bool { false }
    /// What it belongs to that says so.
    private var whole: Component? { isTogether ? self : parent.flatMap { $0.parts.contains { $0 === self } ? $0.whole : nil } }

    func about(_ kind: AffordanceKind) -> Affordance {
        var one = Affordance(id: id, label: label, kind: kind)
        (one.changed, one.now) = (isUnsent, elsewhere)
        one.together = whole?.id ?? ""
        one.learning = isLearning || whole?.isLearning == true
        one.assigned = assigned
        one.enabled = canBeUsed
        one.whyDisabled = whyDisabled
        return one
    }

    // MARK: A mark that somebody else gives

    /// Whether it has a part that is called so.
    func hasPart(_ part: String) -> Bool { false }
    /// The place of the dial that has the mark for this part, where that is the mark of the whole place. The others draw it themselves.
    func stop(ofPart part: String) -> Int? { nil }
    /// The one of its components that is this part.
    func component(ofPart part: String) -> Component? { nil }
    /// The part that is marked, if it is there, and whether it is held.
    var partMarked: (part: String, held: Bool)? { hasPart(markedPart) ? (markedPart, isMarkedPartHeld) : nil }
    /// What it is a part of, if that has a mark which somebody else gave it.
    private var markedWhole: Component? { parent.flatMap { one in one.partMarked != nil && one.parts.contains { $0 === self } ? one : nil } }
    /// Whether it is a part that has the mark because of what it is in.
    var isMarkedInside: Bool {
        guard let whole = markedWhole, let one = whole.partMarked else { return false }
        return whole.component(ofPart: one.part) === self
    }
    /// Whether the mark is on this part, and if so whether it is held. For the faces that draw it.
    func mark(ofPart part: String) -> Bool? { partMarked.flatMap { $0.part == part ? $0.held : nil } }
    /// Whether the mark is on this place, and if so whether it is held: the dial's own, or that which somebody else gave.
    func mark(at stop: Int) -> Bool? {
        if let one = partMarked { return self.stop(ofPart: one.part) == stop ? one.held : nil }
        if let whole = markedWhole, let one = whole.partMarked { return whole.component(ofPart: one.part) === self && stop == 0 ? one.held : nil }
        return markedStop == stop ? looksHeld : nil
    }

    // MARK: One part that can't be changed

    /// Why this part can't be changed now, by the component's own word for it. Nothing if it can.
    func off(_ part: String) -> DisabledPart? { disabledParts.first { $0.part == part } }
    /// Others of its parts are disabled by now.
    func partsChanged() {}
    /// They, or all of it, are called something else by now: for one whose parts keep what they are called.
    func partsRenamed() {}
    private func named(_ part: String) -> PartName? { partNames.first { $0.part == part } }
    /// What others hear for a part: the app's name, or `word`, which is the kit's. Never nothing, as something has to be there.
    func heardName(_ part: String, or word: String) -> String { named(part).flatMap { $0.name.isEmpty ? nil : $0.name } ?? word }
    /// What is written for it: nothing if the app says so.
    func writtenName(_ part: String, or word: String) -> String { named(part).map(\.name) ?? word }
    /// What is written where only a letter stands for it. That says which one it is, so there is always one.
    func letter(of part: String, or word: String) -> String {
        guard let own = named(part) else { return word }
        return !own.letter.isEmpty ? own.letter : own.name.isEmpty ? word : String(own.name.prefix(1))
    }
    /// Whether the part with the number that ``waits(_:_:)`` has for it can be changed.
    func hasUse(ofPart part: Int) -> Bool { true }
    /// Says of what others see of a part that it can't be changed, if so.
    func say(_ part: String, of one: inout Affordance) {
        guard let off = off(part) else { return }
        one.enabled = false
        if !off.why.isEmpty { one.whyDisabled = off.why }
    }

    // MARK: A hand that is ahead of the app

    /// A finger moves this part from now on, until it is up or was taken away: that part goes by the finger, and not by an app that answers late. Say it before each value that a drag sets.
    func fingerHas(_ part: Int = 0) { if grip?.isLost == false { handHas(part) } }
    /// The same for what a hand has in another way than by dragging, such as one of several fingers. ``handGone(_:)`` ends it.
    func handHas(_ part: Int = 0) { inHands.insert(part) }
    func hasHand(_ part: Int = 0) -> Bool { inHands.contains(part) }
    /// What the app says of a part that a finger moves waits until that is up, and only the last of it counts. True: `say` is kept, and is done then. It goes by what is so, and never by how long
    /// ago anything was.
    func waits(_ part: Int = 0, _ say: @escaping @MainActor () -> Void) -> Bool {
        guard inHands.contains(part) else { return false }
        outdated(part)
        waiting.append((part, say))
        return true
    }
    /// A person set this part, and the app is about to hear of it. What it said before that is older, and doesn't count any more.
    func outdated(_ part: Int = 0) { waiting.removeAll { $0.part == part } }
    /// The hand doesn't have this part any more, and what waited for it counts.
    func handGone(_ part: Int) {
        inHands.remove(part)
        let said = waiting.filter { $0.part == part }
        outdated(part)
        for one in said { one.say() }
    }
    /// The same for all of them.
    func handsGone() {
        inHands = []
        let said = waiting
        waiting = []
        for one in said { one.say() }
    }

    /// What it shows, in words, for who doesn't see it: only what shows something says anything here.
    public var reads: String { "" }

    /// What it is called to others, if that is more than what is drawn.
    var outward: String { label }

    /// Its label, or what something without one is called.
    func called(_ kind: AffordanceKind) -> String { label.isEmpty ? Registry.nameless(kind) : label }

    /// What there is to hear about it besides what it is and what it has.
    var moreToHear: String { ArxWords.sentences([isLearning ? ArxWords.learning : "", assigned.isEmpty ? "" : ArxWords.assignedTo(what: assigned)]) }

    /// What it adds to its id for each thing it can ever offer. All of them are its own.
    var endings: [String] { [""] }

    /// A hand on the screen, a key or VoiceOver changes it: only if it can be used now, and nothing covers it.
    func byHand(_ change: () -> Void) {
        if let stage, stage.reaches(self), !stage.isLost(self) { change() }
    }

    /// A finger drags one of its places. False once something took that from it, until the next finger: then what it still does is for nobody.
    func drags(_ stop: Int = 0, hold: Bool = true) -> Bool {
        if grip == nil {
            grip = stage?.grab(self, stop: stop, hold: hold)
            if grip?.isLost == false, !isUnderFinger { isUnderFinger = true }
        }
        return grip?.isLost == false
    }

    /// The finger that dragged it went. False if it had lost it before. `last` is what comes of its going, such as a row that it lets go of: the app hears of that before anything counts that it said
    /// while the finger was down.
    @discardableResult func dragEnded(_ last: (_ meant: Bool) -> Void = { _ in }) -> Bool {
        guard let grip else { return false }
        let was = !grip.isLost
        stage?.drop(grip)
        self.grip = nil
        if isUnderFinger { isUnderFinger = false }
        last(was)
        handsGone()
        return was
    }

    /// The stage took from the finger what that had. What it still does is for nobody, and what the app said meanwhile counts.
    func fingerLost() {
        if isUnderFinger { isUnderFinger = false }
        handsGone()
    }

    /// A finger tapped it, and takes hold of it with that. `then` is what the tap was for. It isn't done if this isn't held afterwards, such as when something is over it by now. If something else was held until
    /// then, the app may have made another state of hearing that, so it is done once the views are drawn.
    func tapHolds(_ stop: Int = 0, then: @escaping @MainActor () -> Void) {
        stage?.tap(self, stop: stop) { [weak self] in
            if let self, isHeld, stage?.focusedStop == stop, stage?.isLost(self) == false { then() }
        }
    }

    /// A finger brings the dial there, if it wasn't taken off it meanwhile. False if the dial isn't there afterwards.
    @discardableResult func grasp(_ stop: Int = 0, hold: Bool = true) -> Bool {
        guard let stage, !stage.isLost(self) else { return false }
        return stage.focus(self, stop: stop, hold: hold)
    }

    // MARK: Its place

    /// What `add` puts things into.
    var container: Component { self }
    /// Components that belong to it and aren't put there by the app.
    var parts: [Component] { [] }
    /// To others it comes before them, and not after.
    var comesFirst: Bool { false }
    /// The ending of the id of one of its parts, if that goes by its own: `<id>-zero`. Nothing for a part that has an id by itself.
    func ending(of part: Component) -> String? { nil }
    /// Only holds others, without an id of its own.
    var isPlain: Bool { false }
    /// Whether what is in it can be seen and used.
    var showsChildren: Bool { true }

    /// Whether it and all it is in can be seen.
    var isOffered: Bool {
        guard !isHidden else { return false }
        guard let parent else { return true }
        return parent.isOffered && (parent.showsChildren || parent.parts.contains { $0 === self })
    }

    /// Something came into it, or went: what follows one of them stays with it.
    func childrenChanged() {}

    /// What views around it say: ``SwiftUICore/View/arxDisabled(_:why:)`` and the like.
    func stand(_ new: Standing) {
        guard new != viewed else { return }
        let isLess = new.disabled && !viewed.disabled || new.hidden && !viewed.hidden
        viewed = new
        if isLess { loseAll() }
        changed()
    }

    /// Its name in the catalogue, if it has one.
    public var catalogueName: String { "" }
    /// Other options from data, if it was made from some. `names` are those that the app says now.
    func take(from: OptionReader, saying names: Set<String>) throws {}
    /// The data it was made from.
    @ObservationIgnored var data: Factory.Source?

    func changed() {
        stage?.changed()
    }

    /// The stop that has the focus, if it shows.
    var focusedStop: Int? {
        guard let stage, stage.showsFocus, stage.focused === self else { return nil }
        return stage.focusedStop
    }

    var isHeld: Bool { stage.map { $0.isHeld && $0.focused === self } ?? false }

    /// The same for what is drawn. Where there is no dial, or a mouse dragged it, no mark is seen though the focus is there, and what is held looks so only while the finger is at it.
    var markedStop: Int? { isUnseen ? nil : focusedStop }
    var looksHeld: Bool { isHeld && (!isUnseen || isUnderFinger && partMarked == nil && markedWhole == nil) }
    /// With a mark that somebody else gave it, it has no other.
    private var isUnseen: Bool { partMarked != nil || markedWhole != nil || !takesLetters && stage?.hidesFocus == true }

    /// How it is drawn. `content` is what a view put in it.
    func view(_ content: AnyView?) -> AnyView { AnyView(EmptyView()) }
}

/// A component with the options it was made with.
@MainActor @Observable public class OptionsComponent<Options: ArxOptions>: Component {
    /// What it was made with. What a person or a method changed is in the other properties.
    public internal(set) var options: Options
    /// The callbacks as they are now. A view hands in new ones each time, and nothing is drawn again for that.
    @ObservationIgnored var calls: Options

    init(_ options: Options, id: String, label: String, width: ArxWidth = .natural) {
        self.options = options
        calls = options
        super.init(id: id, label: label, width: width)
        if let options = options as? any ControlOptions {
            setEnabled(!options.disabled, why: options.whyDisabled)
            setHidden(options.hidden)
            setLearning(options.learning)
        }
        if let options = options as? any PartsOptions {
            setDisabledParts(options.disabledParts)
            setMarkedPart(options.markedPart, held: options.markedPartHeld)
            setPartNames(options.partNames)
        }
        if let options = options as? any ValueOptions { (isUnsent, elsewhere) = (options.changed, options.now) }
    }

    /// The view that made it was drawn again, and hands in its functions as they are now.
    func hand(_ new: Options) { calls = new }

    /// Looks whether the functions that answer with data have other answers now, and says so if they do.
    func look() {
        let words = wordsNow
        if let seen = wordsSeen, seen != words { saysAnew() }
        wordsSeen = words
    }
    /// The words that the app's functions have for its values now, as others get them.
    var wordsNow: [String?] { [] }
    @ObservationIgnored private var wordsSeen: [String?]?
    /// Rises when these are others, though nothing else is: what draws them can't see that by itself.
    private var wordings = 0
    /// What one of the app's functions says of a value. Nothing if there is none.
    /// `ends`: those of the way that the value is on, as words for one beyond them are those of the end.
    func ask(_ says: (@MainActor (Double) -> String)?, _ value: Double, ends: ClosedRange<Double>? = nil) -> String? {
        _ = wordings
        return SaidWords.asked(within: ends) { says?(value) }
    }
    /// Other words, from code.
    func saysAnew() {
        wordings += 1
        changed()
    }

    /// The view that made it has other options now.
    func take(_ new: Options) {
        let old = options
        options = new
        hand(new)
        // A mark is only drawn, so where nothing else is new nobody else is to notice
        if let next = new as? any PartsOptions, var was = old as? any PartsOptions, (next.markedPart, next.markedPartHeld) != (was.markedPart, was.markedPartHeld) {
            setMarkedPart(next.markedPart, held: next.markedPartHeld)
            (was.markedPart, was.markedPartHeld) = (next.markedPart, next.markedPartHeld)
            if was as? Options == new { return }
        }
        if let new = new as? any ControlOptions, let old = old as? any ControlOptions {
            if new.disabled != old.disabled || new.whyDisabled != old.whyDisabled { setEnabled(!new.disabled, why: new.whyDisabled) }
            if new.hidden != old.hidden { setHidden(new.hidden) }
            if new.learning != old.learning { setLearning(new.learning) }
        }
        if let new = new as? any PartsOptions, let old = old as? any PartsOptions {
            if new.partNames != old.partNames { setPartNames(new.partNames) }
            if new.disabledParts != old.disabledParts { setDisabledParts(new.disabledParts) }
        }
        if let new = new as? any ValueOptions, let old = old as? any ValueOptions {
            if new.changed != old.changed { say(unsent: new.changed) }
            if new.now != old.now { say(elsewhere: new.now) }
        }
        given(new, before: old)
        changed()
    }

    fileprivate func say(unsent: Bool) {
        guard unsent != isUnsent else { return }
        isUnsent = unsent
        changed()
    }

    fileprivate func say(elsewhere: String) {
        guard elsewhere != self.elsewhere else { return }
        self.elsewhere = elsewhere
        changed()
    }

    /// The options that a person can change, whatever they are called.
    private static var values: Set<String> {
        ["on", "open", "chosen", "value", "low", "high", "hour", "minute", "second", "hue", "light", "saturation", "alpha", "date", "playing", "at", "transport", "loading", "point", "tags", "unit",
         "reference", "days", "x", "y", "page", "items", "amount", "cells", "stages", "start", "end", "loop_from", "loop_to", "octave", "length", "notes", "root", "mode", "level", "pan", "mute",
         "solo", "arm", "record", "loop", "metronome", "tempo", "selected", "zoom", "view", "zoom_notes", "view_notes", "targets", "faders", "picked", "entered"]
    }

    override public var catalogueName: String { Options.component }

    override func take(from: OptionReader, saying names: Set<String>) throws {
        let new = try Options(from: from)
        if wordsSeen == nil { wordsSeen = wordsNow }            // Nobody has looked yet, so this is what is drawn
        take(new)
        if !names.isDisjoint(with: Self.values) { agree(with: new, on: names) }
        let gone = names.filter { from.isLeftOut($0) && data?.options[$0] != nil }
        if !gone.isEmpty { begin(with: new, without: gone) }
        if names.contains("learning"), let new = new as? any ControlOptions { setLearning(new.learning) }
        look()
    }

    /// Takes other options only if they are others, and the functions in them always.
    func follow(_ new: Options) {
        if new != options { take(new) } else { hand(new) }
    }

    /// What a person can change of it.
    var standing: [Double] { [] }
    /// What the app says a value is, is so, whatever a person made of it. `names` are the options that it did say.
    func agree(with options: Options, on names: Set<String>) {}

    /// What was said of these options isn't said any more: it is as one that is made without them. That isn't the same as being told of a value that it can't show, which leaves what it had.
    func begin(with options: Options, without gone: Set<String>) {}

    /// What was changed by that view, for what a component keeps beside its options. What is set is what would be made: where a value goes by something else, such as its ends or a list that it names one
    /// of, and nobody has changed it since the app said it, what the app said counts again on the new one. So it doesn't matter which of the two came first. What a person made of it stays.
    func given(_ new: Options, before old: Options) {}
}

// What a form does with something that has a value. None of these calls back
extension OptionsComponent where Options: ValueOptions {
    /// Whether what it is set to wasn't sent yet. The app or a form says this.
    public var isChanged: Bool { isUnsent }
    /// What it is elsewhere by now, if that is something else than what it was when the person began.
    public var now: String { elsewhere }
    /// Says whether what it is set to wasn't sent yet. Then it has a dot.
    public func setChanged(_ here: Bool) { say(unsent: here) }
    /// Says what it is elsewhere by now. What it is set to stays.
    public func setNow(_ now: String) { say(elsewhere: now) }
}

/// Only holds others.
@MainActor final class Plain: Component {
    init() { super.init(id: "", label: "") }
    override var isPlain: Bool { true }
}

/// Several things beside each other, in as many lines as they need, or below each other: `in_a_row` and `in_a_column` where data describes a screen. To others and to the dial it isn't there.
@MainActor @Observable package final class ArrangedModel: Component {
    package let isAcross: Bool
    package init(isAcross: Bool) {
        self.isAcross = isAcross
        super.init(id: "", label: "")
    }
    override var isPlain: Bool { true }
    override func view(_ content: AnyView?) -> AnyView { isAcross ? AnyView(ArxFlow { Inside(model: self, content: content) }) : AnyView(ArxColumn { Inside(model: self, content: content) }) }
}

extension Component {
    /// Where what it holds is: another one for a sheet and a popover.
    package var holder: Component { container }
    /// It was on a stage and isn't any more, such as a toast whose time is over.
    package var wasTakenOff: Bool { isGone }

    /// Says what it is called to others where it draws a label of its own, which stays as it is. One that draws none is called so by ``name(_:)``, and who hears it read out, too.
    package func call(_ name: String, drawsLabel: Bool) {
        let before = (label, calledInPlace)
        calledInPlace = drawsLabel ? name : ""
        if !drawsLabel { self.name(name) }
        if before != (label, calledInPlace) { changed() }
    }

    /// What it offers, by the name that it was given for others.
    var offered: [Affordance] {
        let all = affordances
        guard !calledInPlace.isEmpty, !label.isEmpty else { return all }
        return all.map { one in
            var one = one
            if one.label.hasPrefix(label) { one.label = calledInPlace + one.label.dropFirst(label.count) }
            return one
        }
    }
}
