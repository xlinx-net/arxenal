import SwiftUI

// For what can't be undone: nothing here is done by one press, neither a person's nor that of another program

/// Says why what a person just did came to nothing, until something else happens there.
@MainActor protocol Refusing: Component {
    var refused: Reason? { get }
}

extension FieldModel: Refusing {}

/// Options of what a person has to confirm.
public protocol ConfirmingOptions: ControlOptions {
    /// What is called once it was.
    var onConfirm: (@MainActor () -> Void)? { get set }
}

extension HoldToConfirmOptions: ConfirmingOptions {}
extension SlideToConfirmOptions: ConfirmingOptions {}
extension ReadFirstOptions: ConfirmingOptions {}

/// What the three share. To others each is an action that only ``ArxOperation/confirm`` does, with the key of what somebody saw. A person who stops halfway has
/// done nothing, and it says so where its label is.
@MainActor @Observable public class ConfirmingModel<Options: ConfirmingOptions>: OptionsComponent<Options>, Refusing {
    /// Why what a person just did came to nothing. Nothing if it didn't, and once something else happened here.
    public private(set) var refused: Reason?

    /// What a person has to do.
    var how: ConfirmKind { .hold }
    /// The label, or what it says in its place.
    var words: String { refused?.words ?? label }

    func confirm() {
        forgive()
        takeBack()
        if !isGone { calls.onConfirm?() }
    }

    func refuse(_ why: String) { refused = Reason(why) }
    /// Something else happened here.
    func forgive() { if refused != nil { refused = nil } }

    // MARK: For who has only a click

    /// Whether the button that asks is there. A click has no length, so it never confirms. It brings a second button below, which says what it will do and has the focus: a click or a press
    /// on that is the yes. Going elsewhere, beginning to hold or to slide, going back, and whatever covers, hides or disables it take the question away, and no time does. Others see
    /// nothing of it. A press that was too short doesn't ask.
    public private(set) var isAsking = false

    /// The place of the button that asks, after its own.
    static var question: Int { 1 }
    /// Whether the dial is on its own place, or elsewhere.
    var isOnItself: Bool { stage.map { $0.focused !== self || $0.focusedStop == 0 } ?? true }

    /// Brings the question, or says yes to it.
    func ask(_ stop: Int) {
        guard let stage else { return }
        if stop == Self.question, isAsking {
            if stage.focus(self, stop: stop) { activate(stop) }
            return
        }
        guard stage.focus(self) else { return }
        isAsking = true
        stage.asks = self
        stage.turn(to: self, stop: Self.question)
    }

    /// The first click, as whoever draws it hears of it.
    func askAgain() { byHand { stage?.click(self) } }
    /// The second one.
    func sayYes() { if isAsking { byHand { stage?.click(self, stop: Self.question) } } }

    /// Nobody is asked any more.
    func takeBack() {
        guard isAsking else { return }
        isAsking = false
        stage?.stops(of: self) { _ in 0 }
    }
    override func asksInVain() { takeBack() }

    override func left() {
        forgive()
        takeBack()
    }
    override func stopReached(_ stop: Int) {
        forgive()
        if stop == 0 { takeBack() }
    }
    /// What doesn't change what it says stays refused: only being disabled ends it.
    override func changed() {
        if !isEnabled { forgive() }
        if !canBeUsed || isHidden { takeBack() }
        super.changed()
    }

    /// An action that has to be confirmed.
    override public var affordances: [Affordance] {
        var one = about(.action)
        one.confirm = how
        return [one]
    }

    /// Only a confirm does it. ``Registry/operate(_:_:in:)`` asks for the key.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard operation == .confirm else { return .unsupported }
        confirm()
        return .done
    }
}

/// The model of a button that has to be held until its ring is full. By dial it is held down, too: ``Stage/pressDown(at:)`` and ``Stage/pressUp(at:)``. A finger that goes
/// elsewhere, a turn, or being disabled, hidden or covered meanwhile end it, and it starts from nothing the next time.
///
/// How long it was held is what lies between the two moments of the press, as who saw them says, and not between those at which the program heard of them: so a short tap never
/// confirms, however busy the program was.
@MainActor @Observable public final class HoldToConfirmModel: ConfirmingModel<HoldToConfirmOptions> {
    /// How often somebody looks how far it is.
    private static let each = Duration.milliseconds(30)
    /// More than that between two looks isn't known to have been held.
    private static let unseen = Duration.milliseconds(50)

    /// When it went down, and whether who saw that says so.
    private var since: (at: Duration, isTold: Bool)?
    /// When somebody last looked, and for how long it was held by the looks alone.
    @ObservationIgnored private var seen = Duration.zero
    private var held = Duration.zero
    private var isFull = false
    /// Which time it is held, so that what waits for an earlier one does nothing.
    @ObservationIgnored private var holding = 0

    /// Makes one.
    public init(_ options: HoldToConfirmOptions = HoldToConfirmOptions()) { super.init(options, id: options.id, label: options.label, width: options.width) }

    override func given(_ new: HoldToConfirmOptions, before old: HoldToConfirmOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.label != old.label { takeBack() }        // Whoever was asked was asked something else
    }

    override var how: ConfirmKind { .hold }
    /// Whether it is held now.
    var isPushed: Bool { since != nil }
    private var length: Duration { .milliseconds(max(1, options.ms)) }
    /// How much of its time it has been held, from 0 to 1.
    public var share: Double { isFull ? 1 : clamp(0, held / length, 1) }

    override var stops: Int { isAsking ? 2 : 1 }
    override var hearsBothEnds: Bool { isOnItself }
    override func clicked(_ stop: Int) { ask(stop) }

    override func pushed(_ down: Bool) {
        guard let stage else { return }
        let now = stage.now
        if down {
            guard since == nil, canBeUsed else { return }
            takeBack()
            forgive()
            (since, seen, held) = (now, stage.clock(), .zero)
            holding += 1
            look(turn: holding)
        } else if since != nil {
            guard stage.reaches(self) else { return interrupted() }        // Whatever ended it wasn't the hand
            count(until: now)
            let isOver = isFull
            interrupted()
            if !isOver { refuse("hold_longer") }
        }
    }

    /// Between two moments that somebody saw it was held for as long as lies between them. Otherwise only looking says it, and a program that was busy may have missed that the
    /// hand let go: so a while in which nobody looked hardly counts.
    private func count(until end: (at: Duration, isTold: Bool)?) {
        guard let stage, let since, !isFull else { return }
        let now = stage.clock()
        held += min(max(now - seen, .zero), Self.unseen)
        seen = now
        if let end, end.isTold, since.isTold { held = max(.zero, end.at - since.at) }
        guard held >= length else { return }
        isFull = true               // Once. The ring stays full until it is let go of
        confirm()
    }

    private func look(turn: Int) {
        guard let sleep = stage?.sleep else { return }
        let next = max(.milliseconds(1), min(Self.each, length - held))        // Not later than it is full
        Task { @MainActor [weak self] in
            try? await sleep(next)
            guard let self, holding == turn, since != nil, !isFull else { return }
            count(until: nil)
            look(turn: turn)
        }
    }

    override func interrupted() {
        guard since != nil else { return }
        (since, held, isFull) = (nil, .zero, false)
        holding += 1
    }

    /// A press that is over at once. It never does it, and says so. On the question it is the yes.
    override func activate(_ stop: Int) { if stop == Self.question, isAsking { confirm() } else { refuse("hold_longer") } }

    override func view(_ content: AnyView?) -> AnyView { AnyView(HoldToConfirmFace(model: self)) }
}

/// The model of a handle that has to go all the way across: its end is the yes, for a finger and for every dial. By dial a press takes it, or a tap beside all controls
/// where the dial can't be pressed, and ten steps bring it across. A press before the end brings it back, and letting go there does nothing.
@MainActor @Observable public final class SlideToConfirmModel: ConfirmingModel<SlideToConfirmOptions> {
    static let steps = 10
    private var step = 0
    /// Where a finger has it.
    private var dragged: Double?
    /// It was at the end, and what goes on of the same turning or the same finger says nothing more.
    @ObservationIgnored private var isDone = false

    /// Makes one.
    public init(_ options: SlideToConfirmOptions = SlideToConfirmOptions()) { super.init(options, id: options.id, label: options.label, width: options.width) }

    override func given(_ new: SlideToConfirmOptions, before old: SlideToConfirmOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.label != old.label { takeBack() }
    }

    override var how: ConfirmKind { .slide }
    /// Where the handle is, from 0 to 1.
    public var at: Double { dragged ?? Double(step) / Double(Self.steps) }
    var isDragged: Bool { dragged != nil }

    override var stops: Int { isAsking ? 2 : 1 }
    override var holds: Bool { isOnItself }
    override var growsUpward: Bool { true }
    override func clicked(_ stop: Int) { ask(stop) }
    /// Only its question is pressed.
    override func activate(_ stop: Int) { if stop == Self.question, isAsking { confirm() } }
    /// Nothing else here is for the dial, so it stays on it.
    private var isAlone: Bool { stage?.reachable.allSatisfy { $0.on === self } ?? false }

    override func taken() {
        takeBack()
        forgive()
        isDone = isDone && isAlone
    }
    override func turned(_ steps: Int) {
        isDone = isDone && steps > 0
        guard !isDone else { return }
        forgive()
        step = clamp(0, step + clamp(-Self.steps, steps, Self.steps), Self.steps)
        if step == Self.steps { arrive() }
    }

    private func arrive() {
        isDone = true
        (step, dragged) = (0, nil)
        if isHeld, !isAlone { stage?.letGo() }
        confirm()
    }

    private func giveUp() {
        (step, dragged) = (0, nil)
        refuse("slide_further")
    }

    override func nextPart() -> Bool {
        if !isDone { giveUp() }
        isDone = false
        return false
    }

    /// Without a press, such as by back or a tap beside it: nobody said that it should be done.
    override func released() { step = 0 }

    /// A finger has the handle there, by how far it went. Once something took it from the finger, it has to come down anew.
    func drag(to share: Double) {
        if grip == nil {
            isDone = false
            forgive()
            takeBack()
        }
        guard drags(hold: false), !isDone else { return }
        dragged = clamp(0, share, 1)
        if share >= 1 { arrive() }
    }
    /// It let go. One that the system took away tried nothing.
    func dropped(byHand: Bool) {
        isDone = false
        let was = dragEnded()
        guard isDragged else { return }
        if byHand, was { giveUp() } else { dragged = nil }
    }
    override func interrupted() { (step, dragged) = (0, nil) }
    /// A finger only tapped it, which is never a yes.
    func tapped() {
        if stage?.focus(self) == true { refuse("slide_further") }
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(SlideToConfirmFace(model: self)) }
}

/// Something with more lines than there is room for. A view says how much there is, and where it is.
@MainActor @Observable final class Scroller {
    /// Where the view is asked to scroll to.
    private(set) var request: PageModel.Request?
    @ObservationIgnored private(set) var offset = 0.0
    @ObservationIgnored private var high = 0.0
    @ObservationIgnored private var room = 0.0
    /// How high a line is, once a view measured it.
    @ObservationIgnored var line: Double?

    var end: Double { max(0, high - room) }
    /// The end is in view. Before anybody measured it nobody knows.
    var isAtEnd: Bool { room > 0 && offset >= end - 1 }

    func saw(offset: Double, high: Double, room: Double) {
        (self.offset, self.high, self.room) = (offset, high, room)
    }

    func scroll(by points: Double, animated: Bool) {
        let to = clamp(0, offset + points, end)
        guard abs(to - offset) > 0.5 else { return }
        request = PageModel.Request(y: to, animated: animated, number: (request?.number ?? 0) + 1)
        offset = to         // So that the next step goes on from there
    }

    /// From the top, before anybody measured it.
    func start() { (request, offset, high, room) = (nil, 0, 0, 0) }
}

/// The model of a text, and a button that does nothing before the text was scrolled to its end. By dial a press holds the text, and turning goes through its lines. One that fits
/// is read as soon as it is there. Others get the whole text, and with another text what they were shown doesn't count.
@MainActor @Observable public final class ReadFirstModel: ConfirmingModel<ReadFirstOptions> {
    /// What stands over the text.
    public private(set) var title: String
    /// What has to be read.
    public private(set) var text: String
    /// Rises with another text.
    private(set) var edition = 0
    let scroller = Scroller()
    private var wasSeen = false
    /// A view draws it, and so knows what is in sight. Without one it is only guessed.
    var isDrawn = false

    /// Makes one.
    public init(_ options: ReadFirstOptions = ReadFirstOptions()) {
        (title, text) = (options.title, options.text)
        super.init(options, id: options.id.isEmpty ? Words.id(options.title) : options.id, label: options.button, width: options.width)
    }

    override func given(_ new: ReadFirstOptions, before old: ReadFirstOptions) {
        relabel(new.button, before: old.button)
        rewidth(new.width, before: old.width)
        if new.title != old.title || new.text != old.text { setText(title: new.title, text: new.text) }
    }

    /// Another text. If it differs it has to be read again, and what others were shown before doesn't count.
    public func setText(title: String, text: String) {
        guard title != self.title || text != self.text else { return }
        (self.title, self.text) = (title, text)
        wasSeen = false
        scroller.start()
        edition += 1
        forgive()
        stage?.renew(in: self)
        changed()
    }

    override var how: ConfirmKind { .read }
    /// One that is made anew may have the id of another one, whose text somebody was shown. What they saw of that doesn't count here.
    override func cameOnStage() { stage?.renew(in: self) }
    /// Whether all of it was in view here.
    public var isRead: Bool {
        if wasSeen { return true }
        guard !isDrawn else { return false }
        guess()
        return scroller.isAtEnd
    }

    /// How high the box around the text may be.
    func most(_ metrics: Metrics) -> Double { options.height > 0 ? Double(options.height) : metrics.size.height / 3 }

    /// About as many lines as it would have, for a stage that nobody looks at.
    private func guess() {
        guard let metrics = stage?.metrics else { return }
        let small = metrics.font(.small), pad = metrics.tiny ? 3 : metrics.px(20), across = max(4, Int((metrics.column - 2 * pad) / (small * 0.5)))
        let lines = text.split(separator: "\n", omittingEmptySubsequences: false).map { ($0.count + across - 1) / across }.map { max(1, $0) }.reduce(0, +)
        let line = small * 1.25, room = max(line, most(metrics) - 2 * pad - (title.isEmpty ? 0 : metrics.font(.text) * 1.5))
        scroller.saw(offset: scroller.offset, high: Double(lines) * line, room: room)
    }

    /// What the view shows now.
    func saw(offset: Double, high: Double, room: Double, edition: Int) {
        guard edition == self.edition, room > 0 else { return }
        scroller.saw(offset: offset, high: high, room: room)
        see()
    }

    private func see() { if scroller.isAtEnd, !wasSeen { wasSeen = true } }

    override var stops: Int { 2 }
    /// The text is held, the button isn't.
    override var holds: Bool { !(stage?.focused === self && stage?.focusedStop == 1) }
    override func turned(_ steps: Int) {
        forgive()
        guard let stage else { return }
        if !isDrawn { guess() }
        scroller.scroll(by: Double(clamp(-1000, steps, 1000)) * (scroller.line ?? stage.metrics.font(.small) * 1.25), animated: stage.theme.moves)
        see()
    }

    override func activate(_ stop: Int) {
        guard stop == 1 else { return }
        if isRead { confirm() } else { refuse("read_it_first") }
    }

    /// An action that has to be confirmed, with all of the text.
    override public var affordances: [Affordance] {
        super.affordances.map { given in
            var one = given
            one.readFirst = ArxWords.sentences([title, text])
            return one
        }
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(ReadFirstFace(model: self)) }
}
