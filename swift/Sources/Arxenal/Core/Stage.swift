import SwiftUI

/// One screen of components: its skin, its dial, and what is on it.
///
/// What the dial does follows one rule everywhere:
///  - Turning moves the focus, which only shows once the dial was used. A press uses what has it. If nothing has it,
///    the press only shows where the dial is.
///  - Pressing something with a value holds it. Then turning changes the value, until the next press, a tap beside it
///    or ``back()``. If it is the only control on the screen, it is always held once the dial turned.
///  - A tap on a control is the same as moving the focus there and pressing.
///  - What is held lets go when it is disabled, hidden or covered, by the dial as by a finger. Neither a turn nor a press reaches it then, and what the finger still
///    does is for nobody.
///  - A callback may do anything, and what it did counts from then on. If the dial can't be somewhere any more because of that, what it came for isn't done.
///  - A tap beside all controls does nothing, unless the dial can't be pressed: see ``dialTurnsOnly``.
///  - Where there is no dial, ``DialKind/noDial``, the focus is there all the same, for keys and for a screen reader, and no mark shows it after a finger. Nothing waits for a dial then. The first
///    key goes on from what was touched last, and shows it.
@MainActor @Observable public final class Stage {
    /// The screen itself, or something open over it.
    struct Scope {
        var id: String
        var key: Int
        var owner = ""
        weak var opener: Component?         // What it is the list of. It goes with that
        var hasOpener = false
        var overlay: (any Overlaid)?
        var declared: [Component] = []      // By views
        var added: [Component] = []         // By code
        var focus: Component?
        var stop = 0
        var held = false
        var pinned = false                  // Held because there is nothing else the dial could be for

        var roots: [Component] { declared + added + (overlay.map { [$0] } ?? []) }
    }

    /// What everything looks like. Changing it draws everything again, and keeps all state.
    public var skin: Skin
    /// The screen and the hand. A ``StageView`` keeps it up to date.
    public internal(set) var metrics: Metrics
    /// Says what is on the stage, and lets others use it.
    @ObservationIgnored public let registry = Registry()
    /// What the dial is, as far as the app or the system knows: the crown of an Apple Watch, and the arrows of a keyboard elsewhere. Say
    /// another one if the app connects one, such as a knob beside the crown.
    public var dial: DialKind = .onThisDevice {
        didSet { dialTurnsOnly = dial.turnsOnly }
    }
    /// Whether the dial can't be pressed. Then a tap beside all controls does it, while the mark shows what for. It goes by the kind of ``dial``.
    public var dialTurnsOnly = DialKind.onThisDevice.turnsOnly
    /// Where text comes from. Left out, it is what suits the screen: the kit's own keyboard on one that is round or tiny, and the
    /// system's on others. A watch always has the system's.
    public var keyboard: KeyboardUse?
    /// What the page is called, if one stage shows several. Another name is another page: what was offered on the last
    /// one can't be used any more, not even something with the same id. A stage that is never told takes it for another page
    /// once nothing of what was on it is left.
    public var page: String? {
        didSet { if oldValue != nil, page != oldValue { newPage() } }
    }
    /// Whether a person asked for what opens now. If not, such as when an agent opens something, the first press after that only shows where the dial is: it was meant for what was there
    /// before. Who says no here says it for as long as it opens something, and then yes again.
    @ObservationIgnored public var isAsked = true
    /// What opened without that, until somebody pressed or turned.
    @ObservationIgnored private weak var unseen: Component?
    /// Whether a ``StageView`` takes the keys of a keyboard, and the crown of a watch, as soon as it is there. Say no for one that comes beside other things, and that nobody asked for.
    public var takesKeys = true
    /// Whether the focus shows, because the dial was used. ``marksFocus`` says whether anybody sees it.
    public private(set) var showsFocus = false
    /// Whether the mark of the focus is drawn: something has it, and there is a dial, or somebody used a key since the last touch, or letters go into it.
    public var marksFocus: Bool { showsFocus && focused.map { !hidesFocus || $0.takesLetters } ?? false }
    /// Somebody uses keys where there is no dial, so their mark is there until the next touch.
    private var usesKeys = false
    /// What a mouse dragged needs no mark around it, though it is held: what it did is seen. A click or a turn shows it again.
    private var isByMouse = false
    /// What points here is a mouse, as far as whoever sees it knows.
    @ObservationIgnored var pointsWithMouse = false
    /// Whether there is something to turn, or somebody uses keys now.
    var hasDial: Bool { dial != .noDial || usesKeys }
    /// No mark of the dial is to be drawn, though something has the focus and may be held.
    var hidesFocus: Bool { !hasDial || isByMouse }
    private func byKeys() {
        if !usesKeys, dial == .noDial { usesKeys = true }
        if isByMouse { isByMouse = false }
    }
    private func byFinger() { if usesKeys { usesKeys = false } }

    var scopes: [Scope] = [Scope(id: "main", key: 0)]
    /// What is said over everything for a moment: toasts and hints.
    var notices: [Component] = []
    /// A toast that comes when the one that has the focus was used or left. Only the last one waits.
    @ObservationIgnored private var nextToast: ToastModel?
    @ObservationIgnored private var keys = 0
    @ObservationIgnored private var ids: Set<String> = [Registry.back]
    /// Gives the keys of a keyboard back to the dial.
    @ObservationIgnored var takeKeys: (@MainActor () -> Void)?
    /// The keyboard of the system types into a field now, so its keys aren't the dial's.
    @ObservationIgnored weak var typesInto: Component?
    @ObservationIgnored let sleep: @Sendable (Duration) async throws -> Void
    /// How long it is since anything. Only what has to be held asks it.
    @ObservationIgnored let clock: @MainActor () -> Duration
    /// The app heard something that it may answer with another state, before what an input came for is done.
    func appHeard() { letGos += 1 }
    /// Something follows the finger that is down, so nothing around it does.
    @ObservationIgnored var fingerIsTaken = false
    /// What the dial holds down now, or a finger in its place.
    @ObservationIgnored private weak var down: Component?
    @ObservationIgnored private var isDownByFinger = false
    /// What fingers hold down so that turning is for that, the last one at the end.
    @ObservationIgnored private var hands: [Component] = []
    /// What fingers drag.
    @ObservationIgnored private var grips: [Grip] = []
    /// The fingers that are down, by a number that whoever sees them gives them.
    @ObservationIgnored private var fingers: [Int: Grip] = [:]
    /// Those that just came up. What they press hears of that a little later.
    @ObservationIgnored private var lifted: [Grip] = []
    /// When the input was that is told now, if who saw it says so.
    @ObservationIgnored private var moment: Duration?
    /// What asks something of who is there. Whatever covers it, or takes it away, takes the question away.
    @ObservationIgnored weak var asks: Component?
    /// Rises each time that something was let go of, as the app may have heard of that.
    @ObservationIgnored private(set) var letGos = 0

    /// Makes a stage. Give it to a ``StageView``, or use it without one, for example in a test.
    ///
    /// - Parameters:
    ///   - skin: What everything looks like.
    ///   - metrics: The screen, until a view knows better.
    ///   - sleep: How a toast waits before it goes away, and what is held until it is full. For tests, which don't want to wait.
    ///   - clock: How long it is since anything, as long as it only goes on, for what has to be held for a while. It is the clock of ``pressDown(at:)``, too. Left out, it is
    ///     that of the events of the system: how long it runs. A test that hands in `sleep` hands in this, too.
    public init(
        skin: Skin = .graphite,
        metrics: Metrics = Metrics(size: CGSize(width: 390, height: 700)),
        sleep: @escaping @Sendable (Duration) async throws -> Void = { try await Task.sleep(for: $0) },
        clock: @escaping @MainActor () -> Duration = { .seconds(ProcessInfo.processInfo.systemUptime) }
    ) {
        self.skin = skin
        self.metrics = metrics
        self.sleep = sleep
        self.clock = clock
        registry.stage = self
    }

    var theme: Theme { Theme(skin: skin, metrics: metrics) }

    // MARK: What is on it

    /// Puts a component on the screen, at its end.
    @discardableResult public func add<Added: Component>(_ component: Added) -> Added {
        scopes[0].added.append(component)
        adopt(component)
        return component
    }

    /// The component with this id, if it is on the stage.
    public func component(_ id: String) -> Component? {
        all.first { $0.id == id }
    }

    /// Everything on the stage, from the bottom.
    var all: [Component] {
        scopes.flatMap { $0.roots.flatMap(Self.tree) } + notices
    }

    static func tree(_ one: Component) -> [Component] {
        [one] + one.parts.flatMap(tree) + one.children.flatMap(tree)
    }

    func adopt(_ component: Component) {
        var new: [Component] = []
        for one in Self.tree(component) where one.stage !== self {
            one.stage = self
            one.isGone = false
            new.append(one)
            for part in one.parts + one.children { part.parent = one }
        }
        name(component)
        // A field that searches a list by its id may have come before that
        if Self.tree(component).contains(where: { $0 is ListModel }) {
            for case let field as SearchFieldModel in all { field.look() }
        }
        new.forEach { $0.cameOnStage() }
        changed()
    }

    /// Gives ids, in the order in which things were made: what belongs to a component is made before it.
    private func name(_ one: Component) {
        one.parts.filter { one.ending(of: $0) == nil }.forEach(name)
        if !one.isNamed, let whole = one.parent, whole.isNamed, let ending = whole.ending(of: one) {       // It came into something that has its id already
            one.id = whole.id + ending
            one.isNamed = true
        }
        if !one.isPlain, !one.isNamed {
            var id = one.id.isEmpty ? Words.id(one.label) : one.id
            if id.isEmpty { id = one.unnamed }
            let wanted = id
            var number = 2
            // Those that go by its id have theirs with it, with whatever they add to that
            let endings = one.endings + one.parts.flatMap { part in one.ending(of: part).map { ending in part.endings.map { ending + $0 } } ?? [] }
            while endings.contains(where: { ids.contains(Words.fitted(id + $0)) }) {
                id = "\(wanted)-\(number)"
                number += 1
            }
            ids.formUnion(endings.map { Words.fitted(id + $0) })
            one.id = id
            one.isNamed = true
        }
        for part in one.parts {         // Those that go by its id have names that were kept for them
            guard let ending = one.ending(of: part), !part.isNamed else { continue }
            part.id = one.id + ending
            part.isNamed = true
        }
        one.children.forEach(name)
    }

    /// It gets another id, such as when it is only now something that can be used.
    func rename(_ one: Component, _ id: String) {
        guard one.stage === self, one.isNamed else { return }
        ids.subtract(one.endings.map { Words.fitted(one.id + $0) })
        one.isNamed = false
        one.id = id
        name(one)
    }

    func release(_ component: Component) {
        let all = Self.tree(component).filter { $0.stage === self }
        for one in all where one.stage === self { interrupt(one) }     // Such as a note that sounds: nobody else would end it
        for one in all where one.stage === self {
            one.stage = nil
            one.isGone = true
            one.frame = nil
            if one.isNamed { ids.subtract(one.endings.map { Words.fitted(one.id + $0) }) }
            registry.left(one)
            one.isNamed = false
            for index in scopes.indices where scopes[index].focus === one {
                scopes[index].focus = nil
                scopes[index].held = false
                scopes[index].pinned = false
            }
        }
        changed()
    }

    func remove(_ component: Component) {
        if let overlay = component as? any Overlaid, scopes.contains(where: { $0.overlay === overlay }) {
            overlay.close()
            return
        }
        let before = scopes[0].roots
        for index in scopes.indices {
            scopes[index].declared.removeAll { $0 === component }
            scopes[index].added.removeAll { $0 === component }
        }
        notices.removeAll { $0 === component }
        let parent = component.parent
        parent?.children.removeAll { $0 === component }
        release(component)
        component.parent = nil
        parent?.childrenChanged()
        turnPage(from: before)
    }

    /// It shows another page from now on: that has another key, and nothing of the last one goes on. ``page`` does the same for a page
    /// that has a name.
    public func newPage() {
        renew(0)
        if let one = scopes[0].focus { interrupt(one) }
        release(0)
        scopes[0].focus = nil
        registry.renewed(nil)
        changed()
    }

    private func turnPage(from before: [Component]) {
        guard !isOnePage else { return }
        let now = scopes[0].roots
        if !before.isEmpty, !before.contains(where: { old in now.contains { $0 === old } }) { newPage() }
    }

    private func renew(_ scope: Int) {
        keys += 1
        scopes[scope].key = keys
    }

    /// What has the focus in a component is something else now, so what was meant for the one before is refused.
    func renew(in one: Component) {
        guard let scope = scopes.firstIndex(where: { $0.roots.contains { Self.tree($0).contains { $0 === one } } }) else { return }
        renew(scope)
        registry.renewed(one)
        changed()
    }

    /// The places of a component are others now. The dial stays with what it was on, if `now` says where that is, and otherwise at its
    /// number, or at the last one, where it is on something else. What was meant for the one before is refused then.
    func stops(of one: Component, moved now: (Int) -> Int?) {
        for index in scopes.indices where scopes[index].focus === one {
            if let to = now(scopes[index].stop) {
                scopes[index].stop = to
            } else {
                scopes[index].stop = clamp(0, scopes[index].stop, max(0, one.stops - 1))
                renew(in: one)
            }
        }
    }

    /// Everything that comes and goes is on one page, also if nothing of what was there is left. Who has a stage for each page, as an agent's surface does, says so.
    @ObservationIgnored package var isOnePage = false

    /// What views say is on the screen, or in one of its components, in their order. `byCode`: whoever has the models says so, and no view.
    package func declare(_ nodes: [Node], in owner: Component? = nil, byCode: Bool = false) {
        var gone: [Component] = [], differs = false
        let before = scopes[0].roots
        func arrange(_ nodes: [Node], in owner: Component?, before: [Component], set: ([Component]) -> Void) {
            let now = nodes.map(\.component)
            if before.count != now.count || !zip(before, now).allSatisfy({ $0 === $1 }) {
                set(now)
                gone += before.filter { old in !now.contains { $0 === old } }
                differs = true
            }
            for node in nodes {
                let one = node.component
                one.parent = owner
                if let children = node.children {
                    arrange(children, in: one, before: one.children) { put($0, in: one) }
                }
            }
        }
        func put(_ children: [Component], in owner: Component) {
            owner.children = children
            owner.childrenChanged()
        }
        if let owner {
            arrange(nodes, in: owner, before: owner.children) { put($0, in: owner) }
        } else if byCode {
            arrange(nodes, in: nil, before: scopes[0].added) { scopes[0].added = $0 }
        } else {
            arrange(nodes, in: nil, before: scopes[0].declared) { scopes[0].declared = $0 }
        }
        guard differs else { return }
        let here = Set(all.map(ObjectIdentifier.init))
        for old in gone where !here.contains(ObjectIdentifier(old)) { release(old) }
        for new in nodes.map(\.component) { adopt(new) }
        if owner == nil { turnPage(from: before) }
    }

    /// Whether this press was for something that opened unasked: then it only shows where the dial is.
    private func onlyShows() -> Bool {
        guard let unseen else { return false }
        self.unseen = nil
        guard scope.overlay === unseen else { return false }
        showsFocus = true
        return true
    }

    /// What offers something in a scope, in the order it was made.
    func offered(in scope: Int) -> [Component] {
        func inOrder(_ one: Component) -> [Component] {
            (one.comesFirst ? [one] : []) + one.parts.flatMap(inOrder) + (one.comesFirst ? [] : [one]) + one.children.flatMap(inOrder)
        }
        guard scopes.indices.contains(scope) else { return [] }
        return (scopes[scope].roots + (scope == 0 ? notices : [])).flatMap(inOrder).filter(\.isOffered)
    }

    /// Whether a finger beside what is drawn on it is for what lies behind the stage: all that is on it says so, and nothing is open over that.
    var letsFingersThrough: Bool { !isCovered && notices.isEmpty && !scopes[0].roots.isEmpty && scopes[0].roots.allSatisfy(\.letsFingersThrough) }

    func changed() {
        settle()
        registry.changed()
    }

    /// What can't be used any more lets go, by the dial as by a finger, and what a control opened for its own use closes with it. Each of these may call the app, which may do
    /// anything, so what is there is looked at anew after each.
    private func settle() {
        for one in [down].compactMap(\.self) + hands + (grips + Array(fingers.values)).filter({ !$0.isLost }).compactMap(\.on) where !reaches(one) { interrupt(one) }
        if let one = asks, !reaches(one) {
            asks = nil
            one.asksInVain()
        }
        var tries = scopes.count
        while tries > 0, let index = scopes.indices.first(where: { !isRightlyHeld($0) }) {
            release(index)
            tries -= 1
        }
        // It has fewer places by now than the one that the dial was on
        for index in scopes.indices { if let one = scopes[index].focus, one.stops > 0, scopes[index].stop >= one.stops { scopes[index].stop = one.stops - 1 } }
        tries = scopes.count
        while tries > 0, let orphan = scopes.last(where: { $0.hasOpener && !($0.opener.map { isThere($0) } ?? false) }) {
            orphan.overlay?.close()
            tries -= 1
        }
        clearNotices()
    }

    private func isRightlyHeld(_ index: Int) -> Bool {
        let scope = scopes[index]
        guard scope.held else { return true }
        return index == scopes.count - 1 && scope.focus.map { isThere($0, stop: scope.stop) && $0.holds } ?? false
    }

    /// It isn't held any more, whatever the app makes of hearing that.
    private func release(_ index: Int) {
        guard scopes[index].held else { return }
        scopes[index].held = false
        scopes[index].pinned = false
        letGos += 1
        scopes[index].focus?.released()
    }

    /// Ends what a hand is doing with it, without that having been meant.
    private func interrupt(_ one: Component) {
        if down === one { down = nil }
        hands.removeAll { $0 === one }
        for grip in grips + Array(fingers.values) + lifted where grip.on === one { grip.isLost = true }
        grips.removeAll { $0.isLost }
        one.interrupted()
        one.fingerLost()
    }

    /// Ends whatever hands do, for example as nobody sees the screen any more.
    func interruptAll() {
        for one in [down].compactMap(\.self) + hands + grips.compactMap(\.on) {
            interrupt(one)
            if one.springs, focused === one, isHeld { letGo() }         // It goes back, as with any finger that is gone
        }
    }

    /// The keys of a keyboard went elsewhere, so nobody will hear of the one that comes up. Fingers may still be on something.
    func keysLeft() {
        if let one = down, !isDownByFinger { interrupt(one) }
    }

    /// The system took the finger away that was on it.
    func takenAway(_ one: Component) { interrupt(one) }

    /// A toast whose time is over goes once nobody is on it, and then the next one comes.
    private func clearNotices() {
        for case let toast as ToastModel in notices where !isOn(toast) && (toast.isOver || nextToast != nil) { toast.remove() }
        if let next = nextToast, !notices.contains(where: { $0 is ToastModel }) {
            nextToast = nil
            if !next.wasTakenAway { say(next, for: .milliseconds(next.options.ms)) }
        }
    }

    /// Whether the dial or a finger is on something to press there.
    private func isOn(_ toast: ToastModel) -> Bool {
        toast.stops > 0 && toast.canBeUsed && (scopes[0].focus === toast || fingers.values.contains { $0.on === toast && !$0.isLost } || lifted.contains { $0.on === toast && !$0.isLost })
    }

    /// Whether it can be used, if nothing covers it.
    private func isThere(_ one: Component) -> Bool { one.stage === self && one.isOffered && one.canBeUsed }

    /// Whether this place in a component can have the dial, if nothing covers it.
    private func isThere(_ one: Component, stop: Int) -> Bool {
        one.stage === self && one.isOffered && one.canBeUsed && stop >= 0 && stop < one.stops && one.canUse(stop)
    }

    /// Whether a hand can use it now.
    func reaches(_ one: Component) -> Bool {
        one.stage === self && one.isOffered && one.canBeUsed && (onTop(one) || notices.contains { $0 === one })
    }

    // MARK: The dial

    struct Stop {
        var on: Component
        var stop: Int
        /// It can be used. What has the focus and can't is still a place, so that the dial goes on from there.
        var usable = true
    }

    private var scope: Scope {
        get { scopes[scopes.count - 1] }
        set { scopes[scopes.count - 1] = newValue }
    }

    /// The component that has the focus, whether it shows or not.
    public var focused: Component? { scope.focus }
    /// Which of its places has it, for one that has several.
    public var focusedStop: Int { scope.stop }
    /// Whether turning changes what has the focus.
    public var isHeld: Bool { scope.held }
    /// Whether something covers the screen.
    public var isCovered: Bool { scopes.count > 1 }

    /// All places of the dial, and the one it is on also if that can't be used any more.
    private var stops: [Stop] {
        let roots = scope.roots + (scopes.count == 1 ? notices : [])
        return roots.flatMap(Self.tree).flatMap { one -> [Stop] in
            let usable = one.isOffered && one.canBeUsed, own = one.stops
            guard usable || one === scope.focus else { return [] }
            let gone = one === scope.focus && scope.stop >= own ? [Stop(on: one, stop: scope.stop, usable: false)] : []     // It has fewer than it had
            return (0..<own).map { Stop(on: one, stop: $0, usable: usable && one.canUse($0)) }.filter { $0.usable || one === scope.focus && scope.stop == $0.stop } + gone
        }
    }

    /// Those that can be used.
    var reachable: [Stop] { stops.filter(\.usable) }

    /// So many usable ones from there, or as far as they go. Nothing if there is none in that direction.
    private func near(_ stops: [Stop], _ from: Int, _ steps: Int) -> Stop? {
        let way = steps > 0 ? Array(stops.dropFirst(from + 1)) : stops.prefix(max(0, from)).reversed()
        let usable = way.filter(\.usable)
        return usable.isEmpty ? nil : usable[min(abs(steps), usable.count) - 1]
    }

    /// The first one that is still on the screen, however far it was scrolled.
    private func firstInSight(_ stops: [Stop]) -> Stop? {
        let top = metrics.control(.medium) / 2
        return stops.first { ($0.on.place(of: $0.stop)?.midY ?? .infinity) >= top } ?? stops.last
    }

    /// Letting go would lead nowhere: a turn would only take it again.
    private var isAlone: Bool {
        guard scope.held, let one = scope.focus, scope.pinned || one.keepsDial else { return false }
        return reachable.allSatisfy { $0.on === one }
    }

    /// The dial turned so many steps. Clockwise is more, or further on.
    public func turn(_ steps: Int) {
        guard steps != 0 else { return }
        let steps = clamp(-1_000_000, steps, 1_000_000)
        byKeys()
        settle()
        unseen = nil
        if let one = handOn {       // Wherever the focus is
            one.turned(steps)
            return
        }
        pressUp()                   // Who turns doesn't hold it any more
        showsFocus = true
        if isHeld {
            focused?.turned(steps)
            return
        }
        let stops = stops, usable = stops.filter(\.usable)
        guard let first = usable.first else {
            scroll(steps)
            return
        }
        if usable.count == 1, first.on.holds {      // Nothing else the dial could be for
            if focus(first.on, stop: first.stop, hold: true), isHeld {
                scope.pinned = true
                first.on.turned(steps)
            }
            return
        }
        guard let now = stops.firstIndex(where: { $0.on === focused && $0.stop == focusedStop }) else {
            if let first = firstInSight(usable) { turn(to: first.on, stop: first.stop) }
            return
        }
        if let next = near(stops, now, steps) {
            turn(to: next.on, stop: next.stop)
        } else if stops[now].usable {
            scroll(steps)       // There may be something to read beyond the last control
        } else if let next = near(stops, now, steps < 0 ? 1 : -1) {
            turn(to: next.on, stop: next.stop)      // What it was on can't be used, and was the last one
        }
    }

    /// What turning is for while a hand has it down.
    private var handOn: Component? { (hands + [down].compactMap(\.self)).last { $0.turnsWhileDown } }

    /// The dial went down. For what has to be held it begins here, and ``pressUp(at:)`` ends it. All else is pressed when the dial goes down, so whoever hears both ends of
    /// a press can always send both, in place of ``press()``.
    ///
    /// - Parameter at: When that was, on the clock of the stage, which is that of the events of the system: `.seconds(event.timestamp)`. How long something was held is what lies
    ///   between the two, however late a program that was busy hears of them. Left out, it is now.
    public func pressDown(at: Duration? = nil) {
        during(at) {
            byKeys()
            pressUp(at: at)
            settle()
            if onlyShows() { return }
            if let one = focused, one.hearsBothEnds, focusedStop < one.stops, one.canUse(focusedStop), reaches(one), !one.isBusy {
                showsFocus = true
                push(one)
            } else {
                press()
            }
        }
    }

    /// It came up again. `at` is when that was, as in ``pressDown(at:)``.
    public func pressUp(at: Duration? = nil) {
        guard let one = down else { return }
        down = nil
        during(at) { one.pushed(false) }
    }

    /// Does what an input was for that was at this time.
    func during(_ at: Duration?, _ run: () -> Void) {
        let before = moment
        moment = at
        run()
        moment = before
    }

    /// When the input was that is told now, and whether who saw it said so. Otherwise it is when the program heard of it.
    var now: (at: Duration, isTold: Bool) { moment.map { ($0, true) } ?? (clock(), false) }

    /// A finger is on it, until ``pressUp(at:)``.
    func pushByHand(_ one: Component, stop: Int = 0, at: Duration? = nil) {
        guard reaches(one), stop < one.stops, one.canUse(stop) else { return }
        byFinger()
        during(at) {
            pressUp(at: at)
            if focus(one, stop: stop) { push(one, byFinger: true) }
        }
    }

    private func push(_ one: Component, byFinger: Bool = false) {
        (down, isDownByFinger) = (one, byFinger)
        one.pushed(true)
    }

    /// A finger has it, or no longer. Nothing is pressed by that.
    func keepDown(_ one: Component, _ down: Bool) {
        hands.removeAll { $0 === one }
        if down { hands.append(one) }
    }

    // MARK: Fingers

    /// A finger that is down, and what it came down on. Once that was covered, or can't be used any more, what the finger still does is for nobody, also when that is over.
    final class Grip {
        weak var on: Component?
        fileprivate(set) var isLost = false
        fileprivate init(_ on: Component?, isLost: Bool = false) { (self.on, self.isLost) = (on, isLost) }
    }

    /// A finger begins to drag it, which brings the dial there. If it isn't there afterwards the drag is lost from the start, and for nobody.
    func grab(_ one: Component, stop: Int = 0, hold: Bool = true) -> Grip {
        byFinger()
        if isByMouse != pointsWithMouse { isByMouse = pointsWithMouse }
        guard reaches(one), !isLost(one), stop < one.stops, focus(one, stop: stop, hold: hold) else { return Grip(one, isLost: true) }
        let grip = Grip(one)
        grips.append(grip)
        return grip
    }

    /// The finger went, or the system took it away.
    func drop(_ grip: Grip) {
        grip.isLost = true
        grips.removeAll { $0 === grip }
    }

    /// A finger came down there. Whoever sees it gives it a number.
    func fingerCame(_ number: Int, on one: Component?, isMouse: Bool = false) {
        pointsWithMouse = isMouse
        byFinger()
        lifted = []
        fingers[number] = Grip(one.flatMap { reaches($0) ? $0 : nil })
    }

    /// It came up. What it presses hears of that after this, and before anything else happens.
    func fingerWent(_ number: Int) {
        guard let finger = fingers.removeValue(forKey: number) else { return }
        lifted.append(finger)
        Task { @MainActor [weak self] in
            await Task.yield()
            guard let self else { return }
            lifted.removeAll { $0 === finger }
            settle()                                // A toast stays for a finger, and its time may be over
        }
    }

    /// The innermost component that is drawn there, on the stage.
    func component(at place: CGPoint) -> Component? {
        let top = (isCovered ? [] : notices.reversed()) + scope.roots.reversed()
        func inside(_ one: Component) -> Component? {
            for inner in (one.children + one.parts).reversed() where one.showsChildren { if let found = inside(inner) { return found } }
            return one.isOffered && one.stops > 0 && one.frame?.contains(place) == true && (!one.letsFingersThrough || one.isDrawn(at: place)) ? one : nil
        }
        return top.lazy.compactMap(inside).first
    }

    /// Whether what comes now is of a finger that was taken off what it was on: it has to come down anew.
    func isLost(_ one: Component) -> Bool {
        (lifted + Array(fingers.values)).contains { finger in
            guard finger.isLost, var on = finger.on else { return false }
            while on !== one {
                guard let parent = on.parent else { return false }
                on = parent
            }
            return true
        }
    }

    /// Return on a keyboard that is really there, for a field: a person is done with it. False if it is for nothing like that, and then it is a press as that of a dial. A ``StageView`` does this.
    @discardableResult public func enter() -> Bool {
        settle()
        guard unseen == nil, let one = focused, reaches(one) else { return false }
        byKeys()
        return one.enterKey()
    }

    /// The dial was pressed. If nothing has the focus, this only shows where the dial is: it neither holds nor turns.
    public func press() {
        byKeys()
        settle()
        if onlyShows() { return }
        showsFocus = true
        guard let one = focused, reaches(one), focusedStop < one.stops, one.canUse(focusedStop) else {
            let stops = stops
            if let at = stops.firstIndex(where: { $0.on === focused && $0.stop == focusedStop }) {
                if let next = near(stops, at, 1) ?? near(stops, at, -1) { turn(to: next.on, stop: next.stop) }
            } else if let first = firstInSight(stops.filter(\.usable)) {
                turn(to: first.on, stop: first.stop)
            }
            return
        }
        guard !one.isBusy else { return }
        if isHeld {
            if !one.nextPart(), focused === one { letGo() }     // And not what that has opened
        } else if one.holds {
            focus(one, stop: focusedStop, hold: true)
        } else if one.turnsWhileDown {      // Both ends of it at once
            push(one)
            pressUp()
        } else {
            one.activate(focusedStop)
        }
    }

    /// Lets go of what is held if the dial has somewhere else to go, or else closes what is open. False if there was nothing to go back
    /// from. True for a dialog that can't be left, which stays: whoever leaves the app on a false would do it behind that.
    @discardableResult public func back() -> Bool {
        settle()
        if isHeld, !isAlone {
            let isSeen = hasDial || focused?.takesLetters == true
            letGo()
            // Where nobody sees that it was held, letting go alone would look as if nothing had happened
            if isSeen { return true }
        }
        return leave() || isCovered
    }

    /// A key of a keyboard was pressed that isn't one of the dial's: it is for the field that has the focus. A digit or delete can be for a keypad, too,
    /// the one with the focus or the first that can be used.
    func typed(_ key: Character, isRepeated: Bool = false) -> Bool {
        // An arrow and Return have a letter, too, one that nobody can write. Which of its handlers hears a key first isn't the same on all platforms
        guard !key.unicodeScalars.contains(where: { $0.value < 0x20 && $0.value != 8 || (0xF700...0xF8FF).contains($0.value) }) else { return false }
        if let field = entering { return field.typed(key) }
        let name = key == "\u{8}" || key == "\u{7F}" ? "delete" : String(key)
        let pads = reachable.compactMap { $0.on as? any PadDrawing }
        guard let pad = pads.first(where: { $0 === focused }) ?? pads.first, let stop = (0..<pad.stops).first(where: { pad.key($0) == name }) else { return false }
        if !isRepeated { pad.activate(stop) }       // A key that stays down says its digit once
        return true
    }

    /// A text was pasted while the keys are the dial's: it is for the field that has the focus. False if there is none.
    func pasted(_ text: String) -> Bool {
        guard let field = entering else { return false }
        field.paste(text)
        return true
    }

    /// What a real keyboard types into: the field that has the focus, or the line above the keys of the kit.
    private var entering: (any Entering)? {
        if let one = focused as? any Entering, reaches(one) { return one }
        return reachable.lazy.compactMap { $0.on as? TypedLineModel }.first
    }

    /// Whether what is open can be left. Without that others are offered no back.
    var canLeave: Bool { scope.overlay?.canLeave ?? false }

    /// Closes what is open, whatever is held in it.
    @discardableResult func leave() -> Bool {
        guard canLeave else { return false }
        scope.overlay?.close()
        return true
    }

    /// Moves the focus, without showing it unless it is also held. What was held elsewhere lets go first, which may call the app: false if the dial isn't there afterwards, or it
    /// can't be used now. Then what it came for isn't to be done.
    @discardableResult public func focus(_ on: Component, stop: Int = 0, hold: Bool = false) -> Bool {
        guard onTop(on), isThere(on, stop: stop) else { return false }
        let before = scope.focus
        if scope.held, before !== on || !hold {
            letGo()
            // Something may be over it by now, or the app has put the dial elsewhere, which is later than what this is for
            guard onTop(on), isThere(on, stop: stop), !scope.held, scope.focus == nil || scope.focus === before else { return false }
        }
        let was = scope.held, moved = scope.focus !== on || scope.stop != stop
        scope.focus = on
        scope.stop = stop
        if before !== on { goes(from: before, to: on) }
        // Whoever was left may have told the app something, which may have done anything
        guard focused === on, isThere(on, stop: stop) else { return false }
        scope.held = hold && on.holds
        scope.pinned = false
        if was, !scope.held {
            letGos += 1
            on.released()
        }
        if hold { showsFocus = true }
        if scope.held, moved || !was { on.taken() }
        if moved, focused === on { on.stopReached(stop) }
        clearNotices()
        return focused === on && focusedStop == stop && isThere(on, stop: stop) && onTop(on)
    }

    /// It, and each that it is in.
    private static func around(_ one: Component?) -> [Component] { one.map { [$0] + around($0.parent) } ?? [] }
    /// What the focus is in by now hears that it came, and then what it isn't in any more that it went. That is before what it went to hears anything.
    private func goes(from before: Component?, to on: Component) {
        let had = Self.around(before), has = Self.around(on)
        for one in has where !had.contains(where: { $0 === one }) { one.cameTo() }
        before?.left()
        for one in had where !has.contains(where: { $0 === one }) && one.stage === self { one.goneFrom() }
    }

    /// The keys of a keyboard came to something that has a value, as with Tab: it is held at once.
    func gotKeys(_ on: Component) {
        byKeys()
        keyOwner = on
        _ = focus(on, stop: focused === on ? focusedStop : 0, hold: true)
    }
    /// The control that the keys of the system are on, if they aren't on the stage itself. On anything else they are the app's.
    @ObservationIgnored private(set) weak var keyOwner: Component?

    /// Tab: to the next place, which is held at once if it is a value that arrows change, and not if it is one of an order. False if there is none, so that the system goes on.
    func tab(back: Bool = false) -> Bool {
        byKeys()
        settle()
        let stops = stops, now = stops.firstIndex { $0.on === focused && $0.stop == focusedStop }
        guard let next = now.map({ near(stops, $0, back ? -1 : 1) }) ?? (back ? stops.last(where: \.usable) : stops.first(where: \.usable)) else { return false }
        turn(to: next.on, stop: next.stop)
        if focused === next.on, next.on.holds, next.on.isHeldByKeys { focus(next.on, stop: next.stop, hold: true) }
        return true
    }

    /// They went on.
    func lostKeys(_ on: Component) {
        if keyOwner === on { keyOwner = nil }
        if focused === on, !isAlone { letGo() }
    }

    /// Lets go of what is held.
    public func letGo() { release(scopes.count - 1) }

    /// Moves the focus as turning would, shows it, and scrolls there. Does nothing if it can't be used now.
    public func turn(to on: Component, stop: Int = 0) {
        guard onTop(on), isThere(on, stop: stop) else { return }
        showsFocus = true
        if focus(on, stop: stop) { reveal(on, stop: stop) }
    }

    /// Puts the dial on the first control of what was just opened.
    public func aim() {
        if let first = reachable.first {
            focus(first.on, stop: first.stop, hold: first.on.keepsDial)
        }
    }

    /// A finger tapped a stop. `then` is done right after that.
    func tap(_ on: Component, stop: Int = 0, then: (@MainActor () -> Void)? = nil) {
        guard !isLost(on) else { return }
        guard on.stops > 0 else {
            tapBeside()
            return
        }
        guard reaches(on), stop >= 0, stop < on.stops, on.canUse(stop), !on.isBusy else { return }
        byFinger()
        if isByMouse { isByMouse = false }          // A click chose what the dial is for
        let before = letGos
        guard focused === on && focusedStop == stop || focus(on, stop: stop) else { return }
        // What the app does with a binding because something let go is so once the views are drawn
        guard before == letGos || afterViews == nil else {
            afterViews? { [weak self, weak on] in
                guard let self, let on, focused === on, focusedStop == stop else { return }
                use(on, stop)
                then?()
            }
            return
        }
        use(on, stop)
        then?()
    }

    /// Somebody activated one of its places who has only that: with a screen reader, a voice, a switch, or a keyboard for all of the system. A click has no length, so what has to be held or
    /// slid isn't done by it: that asks, with a second button that says what it will do. For everything else it is what a tap is. False if it can't be used now.
    @discardableResult public func click(_ on: Component, stop: Int = 0) -> Bool {
        settle()
        guard stop >= 0, stop < on.stops, on.canUse(stop), reaches(on) else { return false }
        byKeys()
        on.clicked(stop)
        return true
    }

    private func use(_ on: Component, _ stop: Int) {
        guard reaches(on), stop < on.stops, on.canUse(stop), !on.isBusy else { return }
        if !hasDial, on.tappedWithoutDial(stop) { return }
        if on.holds { focus(on, stop: stop, hold: true) } else { on.activate(stop) }
    }

    /// Does something once the views have what changed until now. Nothing without views.
    @ObservationIgnored var afterViews: (@MainActor (@escaping @MainActor () -> Void) -> Void)?

    /// A finger tapped where there is no control.
    func tapBeside() {
        if isHeld {
            // Where the dial can't be pressed such a tap is its press, also for the second value of what has two. After the last one it lets go
            if dialTurnsOnly, dial != .noDial, let one = focused, one.hasSeveralParts { return press() }
            if !isAlone { letGo() }
        } else if dialTurnsOnly, dial != .noDial, showsFocus, let one = focused {
            if onlyShows() { return }
            // One tap is one end of a press where turning matters meanwhile, as such a dial has none. What only has to be held can't be, so it is a click
            if one.turnsWhileDown { if down === one { pressUp() } else { pressDown() } } else if one.hearsBothEnds, reaches(one) { click(one, stop: focusedStop) } else { press() }
        }
    }

    func onTop(_ one: Component) -> Bool {
        (scope.roots + (isCovered ? [] : notices)).contains { root in Self.tree(root).contains { $0 === one } }
    }

    /// The keyboard of the system came or changed. The system shows the caret, but all of the field with its edge should be there.
    func showWhatIsTyped() {
        guard let one = typesInto else { return }
        // Once the page has its new height, and knows where it scrolled to
        Task { @MainActor [weak self, weak one] in
            guard let self, let one, typesInto === one else { return }
            page(around: one)?.show(all: one, stop: focusedStop)
        }
    }

    private func page(around one: Component?) -> PageModel? {
        var now = one
        while let here = now {
            if let page = here as? PageModel { return page }
            now = here.parent
        }
        return nil
    }

    private func scroll(_ steps: Int) {
        let page = page(around: focused) ?? scope.roots.flatMap(Self.tree).lazy.compactMap { $0 as? PageModel }.first
        page?.scrollBy(Double(steps) * metrics.px(72))
    }

    private func reveal(_ one: Component, stop: Int) {
        var inner: Component? = one
        while let here = inner {        // What is on another page of a carousel can't be seen
            if let carousel = here.parent as? CarouselModel { carousel.show(here) }
            inner = here.parent
        }
        page(around: one)?.scroll(to: one, stop: stop, animated: theme.moves)
    }

    // MARK: Over other things

    /// `opener` is the control that opened it for its own use: it closes with that. What an app opened has none.
    func open(_ overlay: any Overlaid, id: String, owner: String = "", opener: Component? = nil) {
        keys += 1
        let id = Words.unique([id.isEmpty ? overlay.id : id], besides: Set(scopes.map(\.id)))[0]
        let opener = opener ?? (owner.isEmpty ? nil : component(owner))
        scopes.append(Scope(id: id, key: keys, owner: owner, opener: opener, hasOpener: opener != nil, overlay: overlay))
        unseen = isAsked ? nil : overlay
        for one in scopes.dropLast().flatMap({ $0.roots.flatMap(Self.tree) }) { one.covered() }
        adopt(overlay)      // Which looks what is covered now, and lets go of it
    }

    func close(_ overlay: any Overlaid) {
        guard let index = scopes.firstIndex(where: { $0.overlay === overlay }) else { return }
        scopes.remove(at: index)
        release(overlay)
    }

    /// Whether text is typed with the keyboard of the system.
    var typesWithSystem: Bool {
        #if os(watchOS)
        true
        #else
        keyboard.map { $0 == .system } ?? !(metrics.round || metrics.tiny)
        #endif
    }

    /// Shows a toast, unless one is there that the dial or a finger is on: then it comes when that one was used or left, and its time begins then. One with the id of the
    /// one that is there isn't a new one: that says something else.
    func follow(_ toast: ToastModel) -> ToastModel {
        let on = notices.compactMap { $0 as? ToastModel }.first
        if let on, !toast.options.id.isEmpty, on.options.id == toast.options.id {
            on.set(toast.options)
            return on
        }
        nextToast = nil
        if let on, isOn(on) {
            nextToast = toast
            return toast
        }
        on?.remove()
        say(toast, for: .milliseconds(toast.options.ms))
        return toast
    }

    func say(_ notice: Component, for time: Duration) {
        notices.append(notice)
        adopt(notice)
        wait(with: notice, for: time)
    }

    /// Its time begins now, whether it was there already or not.
    func wait(with notice: Component, for time: Duration) {
        let sleep = sleep, turn = (notice as? ToastModel)?.times
        Task { @MainActor [weak self, weak notice] in
            try? await sleep(time)
            guard let self, let notice, notice.stage === self else { return }
            guard let toast = notice as? ToastModel else {
                notice.remove()
                return
            }
            // What somebody is about to press stays until they go on
            guard toast.times == turn else { return }
            toast.isOver = true
            clearNotices()
        }
    }
}

extension Component {
    /// Where one of its stops is on the stage, if it is drawn.
    func place(of stop: Int) -> CGRect? { stopFrames[stop] ?? frame }
}

extension DialKind {
    /// What this device has.
    static var onThisDevice: DialKind {
        #if os(watchOS)
        .crownOrBezel       // Nobody says which of them it was
        #else
        .arrowKeys
        #endif
    }
}

/// Where the text of a field comes from.
public enum KeyboardUse: Hashable, Sendable {
    /// The keyboard of the system, or on a watch whatever it has to enter text with.
    case system
    /// That of the kit, in a sheet over the page: an ``ArxKeyboard`` below the text.
    case arx
}

/// Covers the screen while it is open. What is under it can't be used, and isn't offered to others.
@MainActor protocol Overlaid: Component {
    /// Whether a tap beside it or back closes it.
    var canLeave: Bool { get }
    /// Closes it.
    func close()
}

/// A component that a view stands for, and what is in it.
package struct Node: Equatable, Sendable {
    package var component: Component
    /// Nothing if the view doesn't say what is in it, because code puts it there.
    package var children: [Node]?

    package init(component: Component, children: [Node]? = nil) { (self.component, self.children) = (component, children) }

    package static func == (one: Self, other: Self) -> Bool {
        one.component === other.component && one.children == other.children
    }
}

struct NodesKey: PreferenceKey {
    static var defaultValue: [Node] { [] }
    static func reduce(value: inout [Node], nextValue: () -> [Node]) { value += nextValue() }
}
