import SwiftUI

// MARK: - Layout

/// The model of a page: a scrolling column over the whole screen.
@MainActor @Observable public final class PageModel: OptionsComponent<PageOptions> {
    struct Request: Equatable {
        var y: Double
        var animated: Bool
        var number: Int
    }

    /// Drawn at the top.
    public private(set) var title: String
    /// Where the view is asked to scroll to.
    private(set) var request: Request?
    /// How far it is scrolled, and how far it can be. The view says so.
    @ObservationIgnored var offset = 0.0
    @ObservationIgnored var end = 0.0

    /// Makes a page.
    public init(_ options: PageOptions = PageOptions()) {
        title = options.title
        super.init(options, id: "page", label: "", width: .fill)
    }

    override func given(_ new: PageOptions, before old: PageOptions) {
        if new.title != old.title { title = new.title }
    }

    /// Changes the title.
    public func setTitle(_ title: String) { self.title = title }

    /// Scrolls until a stop of a component in it is in the middle, as far as that goes.
    public func scroll(to one: Component, stop: Int = 0, animated: Bool = true) {
        guard let there = one.place(of: stop), let frame else { return }
        go(offset + there.midY - frame.midY, animated: animated)
    }

    /// A finger moved it there.
    func drag(to y: Double, animated: Bool) { go(y, animated: animated) }

    /// Scrolls as little as shows all of it, if something of it is outside.
    func show(all one: Component, stop: Int) {
        guard let there = one.frame ?? one.place(of: stop), let frame else { return }
        let gap = stage?.metrics.gap ?? 0, below = there.maxY + gap - frame.maxY, above = frame.minY + gap - there.minY
        if below > 0 { go(offset + min(below, -above), animated: stage?.theme.moves ?? false) } else if above > 0 { go(offset - above, animated: stage?.theme.moves ?? false) }
    }

    /// Scrolls by so many points. False if it was at the end.
    @discardableResult public func scrollBy(_ points: Double) -> Bool {
        go(offset + points, animated: stage?.theme.moves ?? false)
    }

    /// Goes back to the top at once.
    public func scrollToTop() { go(0, animated: false) }

    @discardableResult private func go(_ y: Double, animated: Bool) -> Bool {
        let y = clamp(0, y, max(0, end))
        guard abs(y - offset) > 0.5 else { return false }
        request = Request(y: y, animated: animated, number: (request?.number ?? 0) + 1)
        offset = y          // So that the next step goes on from there
        return true
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(PageFace(model: self, content: content)) }
}

// MARK: - Showing things

/// The model of a badge.
@MainActor @Observable public final class BadgeModel: OptionsComponent<BadgeOptions> {
    /// Makes a badge.
    public init(_ options: BadgeOptions = BadgeOptions()) { super.init(options, id: "badge", label: "") }
    /// Changes the words.
    public func setText(_ text: String) { options.text = text }
    override func view(_ content: AnyView?) -> AnyView { AnyView(BadgeFace(options: options)) }
}

/// The model of an avatar.
@MainActor @Observable public final class AvatarModel: OptionsComponent<AvatarOptions> {
    /// Makes an avatar.
    public init(_ options: AvatarOptions = AvatarOptions()) { super.init(options, id: "avatar", label: options.name) }
    override func given(_ new: AvatarOptions, before old: AvatarOptions) { relabel(new.name, before: old.name) }
    /// Changes the picture, or takes it away.
    public func setPicture(_ picture: ArxPicture?) { options.picture = picture }
    /// Shows the dot, or not.
    public func setDot(_ dot: Bool) { options.dot = dot }
    override func view(_ content: AnyView?) -> AnyView { AnyView(AvatarFace(options: options)) }
}

/// The model of a card.
@MainActor @Observable public final class CardModel: OptionsComponent<CardOptions> {
    /// Makes a card.
    public init(_ options: CardOptions = CardOptions()) {
        let id = options.id.isEmpty ? Words.id(options.title) : options.id
        super.init(options, id: id.isEmpty ? "card" : id, label: options.title.isEmpty && id.isEmpty ? ArxWords.card : options.title, width: .fill)
    }

    override func given(_ new: CardOptions, before old: CardOptions) { relabel(new.title, before: old.title) }

    /// Changes the text below the title.
    public func setText(_ text: String) { options.text = text }

    override var stops: Int { options.onPress == nil ? 0 : 1 }
    override func activate(_ stop: Int) { calls.onPress?() }

    /// An action, if it can be pressed.
    override public var affordances: [Affordance] { stops > 0 ? [about(.action)] : [] }
    /// Presses it.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome { pressed(operation) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(CardFace(model: self, content: content)) }
}

extension Component {
    /// For what can only be pressed.
    func pressed(_ operation: ArxOperation, _ stop: Int = 0) -> Outcome {
        guard case .invoke(let option) = operation else { return .unsupported }
        guard (option ?? "").isEmpty else { return .badArguments }      // There is nothing to choose from
        activate(stop)
        return .done
    }
}

/// The model of a row.
@MainActor @Observable public final class RowModel: OptionsComponent<RowOptions> {
    /// Whether its switch or check is on.
    public private(set) var isOn: Bool

    /// Makes a row.
    public init(_ options: RowOptions = RowOptions()) {
        isOn = options.on
        super.init(options, id: options.id, label: options.label, width: .fill)
    }

    override var standing: [Double] { [isOn ? 1 : 0] }
    override func agree(with options: RowOptions, on names: Set<String>) { setOn(options.on) }

    override func given(_ new: RowOptions, before old: RowOptions) {
        relabel(new.label, before: old.label)
        if new.on != old.on { setOn(new.on) }
    }

    /// Changes what is at its end.
    public func setValue(_ value: String) { options.value = value }
    /// Changes the words below its label.
    public func setDetail(_ detail: String) { options.detail = detail }

    /// Switches it from code. Doesn't call `onChange`.
    public func setOn(_ on: Bool) {
        guard on != isOn else { return }
        isOn = on
        changed()
    }

    var switches: Bool { options.trailing == .switch || options.trailing == .check }
    override var stops: Int { switches || options.onPress != nil ? 1 : 0 }

    override func activate(_ stop: Int) {
        if switches {
            setOn(!isOn)
            calls.onChange?(isOn)
        } else {
            calls.onPress?()
        }
    }

    /// A toggle, an action, or nothing.
    override public var affordances: [Affordance] {
        guard stops > 0 else { return [] }
        var one = about(switches ? .toggle : .action)
        one.on = isOn
        return [one]
    }

    /// Switches or presses it.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        switches ? operation.switches(isOn) { activate(0) } : pressed(operation)
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(RowFace(model: self)) }
}

extension Component {
    /// Whether another row follows it, so that a line is between them.
    var isFollowed: Bool {
        guard let beside, let at = beside.firstIndex(where: { $0 === self }), at + 1 < beside.count else { return false }
        return beside[at + 1] is RowModel || beside[at + 1] is NetworkRowModel || beside[at + 1] is ColorWellModel
    }

    /// What is in the same place, with itself.
    var beside: [Component]? {
        parent?.children ?? stage?.scopes.lazy.map(\.roots).first { $0.contains { $0 === self } }
    }
}

/// The model of a section's heading.
@MainActor @Observable public final class SectionModel: OptionsComponent<SectionOptions> {
    /// Makes a heading.
    public init(_ options: SectionOptions) { super.init(options, id: "section", label: options.label, width: .fill) }
    override func given(_ new: SectionOptions, before old: SectionOptions) { relabel(new.label, before: old.label) }
    /// Changes what is at its end.
    public func setValue(_ value: String) { options.value = value }
    override func view(_ content: AnyView?) -> AnyView { AnyView(SectionFace(model: self)) }
}

/// The model of a divider.
@MainActor @Observable public final class DividerModel: OptionsComponent<DividerOptions> {
    /// Makes a divider.
    public init(_ options: DividerOptions = DividerOptions()) { super.init(options, id: "divider", label: options.label, width: .fill) }
    override func given(_ new: DividerOptions, before old: DividerOptions) { relabel(new.label, before: old.label) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(DividerFace(model: self)) }
}

/// The model of a text.
@MainActor @Observable public final class TextModel: OptionsComponent<TextOptions> {
    /// How many lines it takes now, as far as it is drawn.
    @ObservationIgnored public internal(set) var lines = 0

    /// Makes a text.
    public init(_ options: TextOptions = TextOptions()) { super.init(options, id: "text", label: "", width: options.width) }
    override func given(_ new: TextOptions, before old: TextOptions) { rewidth(new.width, before: old.width) }
    /// Changes the words.
    public func setText(_ text: String) { options.text = text }
    /// Changes how many lines it can have. 0 is all of them.
    public func setMaxLines(_ lines: Int) { options.maxLines = lines }
    override func view(_ content: AnyView?) -> AnyView { AnyView(TextFace(model: self)) }
}

/// The model of an alert.
@MainActor @Observable public final class AlertModel: OptionsComponent<AlertOptions> {
    /// Makes an alert.
    public init(_ options: AlertOptions = AlertOptions()) {
        let name = Words.id(options.title)
        super.init(options, id: options.id.isEmpty ? name.isEmpty ? "close" : "close-" + name : options.id, label: Self.name(options), width: .fill)
    }

    private static func name(_ options: AlertOptions) -> String { options.title.isEmpty ? ArxWords.close : ArxWords.closeIt(title: options.title) }

    override func given(_ new: AlertOptions, before old: AlertOptions) {
        setLabel(Self.name(new))
        // A person closed the one before. This one says something else
        if new.title != old.title || new.text != old.text { isClosed = false }
    }

    /// Says something else from code. One that a person closed shows again then.
    public func set(title: String, text: String = "") {
        guard title != options.title || text != options.text else { return }
        options.title = title
        options.text = text
        isClosed = false
        setLabel(Self.name(options))
        changed()
    }

    /// A person closed it.
    private(set) var isClosed = false
    /// Whether it is hidden, by the app or because a person closed it.
    override public var isHidden: Bool { isClosed || super.isHidden }

    /// Hides it, or shows it again, also after a person closed it.
    override public func setHidden(_ hidden: Bool) {
        if !hidden, isClosed {
            isClosed = false
            changed()
        }
        super.setHidden(hidden)
    }

    override var stops: Int { options.canClose ? 1 : 0 }
    override func activate(_ stop: Int) {
        isClosed = true
        changed()
        calls.onClose?()        // It may show it again
    }

    /// An action that closes it, if it can be closed.
    override public var affordances: [Affordance] { options.canClose ? [about(.action)] : [] }
    /// Closes it.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome { pressed(operation) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(AlertFace(model: self)) }
}

/// The model of what is shown where there is nothing yet, with something to do about it if wanted.
@MainActor @Observable public final class EmptyModel: OptionsComponent<EmptyOptions> {
    /// Makes an empty state.
    public init(_ options: EmptyOptions = EmptyOptions()) {
        super.init(options, id: options.action.isEmpty ? "empty" : Words.id(options.action), label: options.action, width: .fill)
    }

    override func given(_ new: EmptyOptions, before old: EmptyOptions) {
        relabel(new.action, before: old.action)
        // Only now it is something that can be used, or isn't any more
        if new.action.isEmpty != old.action.isEmpty { stage?.rename(self, new.action.isEmpty ? "empty" : Words.id(new.action)) }
    }

    /// Its title and its text.
    override public var reads: String { ArxWords.sentences([options.title, options.text]) }

    override var stops: Int { options.action.isEmpty ? 0 : 1 }
    override func activate(_ stop: Int) { calls.onAction?() }
    /// An action, if it has one.
    override public var affordances: [Affordance] { stops > 0 ? [about(.action)] : [] }
    /// Does it.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome { pressed(operation) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(EmptyFace(model: self)) }
}

/// The model of a timeline.
@MainActor @Observable public final class TimelineModel: OptionsComponent<TimelineOptions> {
    /// Makes a timeline.
    public init(_ options: TimelineOptions) { super.init(options, id: "timeline", label: "", width: .fill) }
    /// Changes what happened.
    public func set(_ moments: [Moment]) { options.moments = moments }
    override func view(_ content: AnyView?) -> AnyView { AnyView(TimelineFace(moments: options.moments)) }
}

/// The model of steps.
@MainActor @Observable public final class StepsModel: OptionsComponent<StepsOptions> {
    /// The index of the step that is being done, or how many there are when all are done.
    public private(set) var now: Int
    /// The one that it was told, also while there are fewer.
    @ObservationIgnored private var wanted: Int

    /// Makes steps.
    public init(_ options: StepsOptions) {
        wanted = options.now
        now = clamp(0, options.now, options.steps.count)
        super.init(options, id: "steps", label: "", width: .fill)
    }

    override func given(_ new: StepsOptions, before old: StepsOptions) {
        set(new.now != old.now ? new.now : wanted)      // There may be fewer, or more again
    }

    /// Goes to a step.
    public func set(_ now: Int) {
        wanted = now
        self.now = clamp(0, now, options.steps.count)
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(StepsFace(steps: options.steps, now: now)) }
}

/// The model of a breadcrumb.
@MainActor @Observable public final class BreadcrumbModel: ChoosingModel<BreadcrumbOptions> {
    /// Makes a breadcrumb.
    public init(_ options: BreadcrumbOptions) { super.init(options, id: "", label: options.label) }
    override func given(_ new: BreadcrumbOptions, before old: BreadcrumbOptions) {
        super.given(new, before: old)
        relabel(new.label, before: old.label)
    }
    /// It is a way that one goes, and nothing that is set.
    override var setsOne: Bool { false }
    /// All but the last part, which is here.
    override var stops: Int { max(0, choices.count - 1) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(BreadcrumbFace(model: self)) }
}

/// The model of a table.
@MainActor @Observable public final class TableModel: OptionsComponent<TableOptions> {
    /// Makes a table.
    public init(_ options: TableOptions = TableOptions()) { super.init(options, id: "table", label: "", width: options.width) }
    override func given(_ new: TableOptions, before old: TableOptions) { rewidth(new.width, before: old.width) }
    /// Changes its rows.
    public func setRows(_ rows: [[String]]) { options.rows = rows }
    override func view(_ content: AnyView?) -> AnyView { AnyView(TableFace(options: options, width: width)) }
}
