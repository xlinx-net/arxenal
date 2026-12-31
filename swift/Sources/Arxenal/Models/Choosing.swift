import ArxenalMath
import SwiftUI

// MARK: - Tabs, dots and pages

/// The model of tabs.
@MainActor @Observable public final class TabsModel: ChoosingModel<TabsOptions> {
    /// Which tab should come into view.
    private(set) var aimed: Int?

    /// Makes tabs.
    public init(_ options: TabsOptions = TabsOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
        aimed = chosen
    }

    override func given(_ new: TabsOptions, before old: TabsOptions) {
        super.given(new, before: old)
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    /// Chooses one from code, and brings it into view. Doesn't call `onChange`.
    override public func choose(_ index: Int) {
        super.choose(index)
        if chosen >= 0 { aimed = chosen }
    }

    override func stopReached(_ stop: Int) { aimed = stop }
    override func view(_ content: AnyView?) -> AnyView { AnyView(TabsFace(model: self)) }
}

/// The model of page dots.
@MainActor @Observable public final class DotsModel: OptionsComponent<DotsOptions> {
    /// Which page this is.
    public private(set) var now: Int
    /// How many pages there are.
    public private(set) var count: Int
    /// The page that it was told, also while there are fewer.
    @ObservationIgnored private var wanted: Int

    /// Makes dots.
    public init(_ options: DotsOptions) {
        wanted = options.now
        count = max(0, options.count)
        now = clamp(0, options.now, max(0, options.count - 1))
        super.init(options, id: "dots", label: "", width: .fill)
    }

    override func given(_ new: DotsOptions, before old: DotsOptions) {
        if new.count != old.count { setCount(new.count) }
        if new.now != old.now { set(new.now) }
    }

    /// Goes to another page.
    public func set(_ now: Int) {
        wanted = now
        self.now = clamp(0, now, max(0, count - 1))
    }
    /// Changes how many pages there are.
    public func setCount(_ count: Int) {
        self.count = max(0, count)
        set(wanted)
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(DotsFace(count: count, at: Double(now)).frame(maxWidth: .infinity)) }
}

/// One page of a carousel. Put components into it.
@MainActor @Observable public final class CarouselPageModel: Component {
    /// Makes a page.
    public init(_ label: String) { super.init(id: "", label: label, width: .fill) }
    override var isPlain: Bool { true }
    override func view(_ content: AnyView?) -> AnyView { AnyView(CarouselPageFace(model: self, content: content)) }
}

/// The model of a carousel.
@MainActor @Observable public final class CarouselModel: OptionsComponent<CarouselOptions> {
    /// The index of the page that shows.
    public var now: Int { clamp(0, wanted, max(0, children.count - 1)) }
    /// The page that should show. Pages can come after it was said, and go.
    private var wanted = 0
    /// Rises whenever a page was asked for, so that a view that a finger moved comes back, too.
    private(set) var asked = 0
    /// The page that shows. When others come or go before it, it still does.
    @ObservationIgnored private weak var shown: Component?

    /// Makes a carousel.
    public init(_ options: CarouselOptions = CarouselOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
        wanted = max(0, options.chosen)
    }

    override func given(_ new: CarouselOptions, before old: CarouselOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.chosen != old.chosen { show(new.chosen) }
    }

    /// Adds a page at the end. Put components into it.
    @discardableResult public func addPage(_ label: String) -> CarouselPageModel { add(CarouselPageModel(label)) }

    /// Goes to a page from code. Doesn't call `onChange`.
    public func show(_ page: Int) {
        asked += 1
        let before = now
        wanted = max(0, page)       // Its pages may only be there after this
        remember()
        if now != before { changed() }
    }

    private func remember() { shown = wanted < children.count ? children[wanted] : nil }

    override func childrenChanged() {
        if let shown, let at = children.firstIndex(where: { $0 === shown }) {
            if at != wanted {
                wanted = at
                asked += 1
            }
        } else if shown != nil {        // It is gone, and another one is in its place
            wanted = now
            stage?.renew(in: self)
            remember()
        } else {
            remember()
        }
    }

    override var standing: [Double] { [Double(now)] }
    override func agree(with options: CarouselOptions, on names: Set<String>) {
        if options.chosen != wanted { show(options.chosen) }
    }

    func show(_ page: Component) {
        if let index = children.firstIndex(where: { $0 === page }) { show(index) }
    }

    /// A person went to a page.
    func went(to page: Int) {
        let before = now
        show(clamp(0, page, max(0, children.count - 1)))
        if now != before { calls.onChange?(now) }
    }

    override var stops: Int { 1 }
    override var holds: Bool { true }
    override func turned(_ steps: Int) { went(to: now + clamp(-children.count, steps, children.count)) }

    private var ids: [String] { Words.unique(children.enumerated().map { Words.item(id: "", label: $1.label, $0, "page") }) }

    /// A list of its pages.
    override public var affordances: [Affordance] {
        var one = about(.list)
        let ids = ids
        one.window(count: children.count, now: now) { [children, now] in
            AffordanceItem(id: ids[$0], label: children[$0].label, chosen: $0 == now)
        }
        return [one]
    }

    /// Goes to another page.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        switch operation {
        case .move(let delta):
            guard !children.isEmpty else { return .noEffect }
            turned(delta)
        case .focus(let index):
            guard let index, children.indices.contains(index) else { return .badArguments }
            went(to: index)
        case .select(let option):
            guard let option, !option.isEmpty else { return .done }
            guard let index = ids.firstIndex(of: option) else { return .unknownOption }
            went(to: index)
        default: return .unsupported
        }
        return .done
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(CarouselFace(model: self, content: content)) }
}

// MARK: - Lists

extension [ListItem] {
    /// Each with an id of its own, made from its label or its place if it has none.
    var named: [ListItem] {
        let ids = Words.unique(enumerated().map { Words.item(id: $1.id, label: $1.label, $0) })
        return zip(self, ids).map { item, id in
            var one = item
            one.id = id
            return one
        }
    }
}

/// The ids of items that are only asked for when they are needed: each once, in their order.
struct ItemIDs {
    private var ids: [String] = []
    private var wanted: [String] = []
    private var taken: Set<String> = []

    /// The id of an item. `ask` gives the id that it would have if it were alone.
    mutating func id(of index: Int, _ ask: (Int) -> String) -> String {
        if ids.indices.contains(index), wanted[index] != ask(index) { self = ItemIDs() }        // Others by now
        while ids.count <= index {
            let one = ask(ids.count)
            wanted.append(one)
            ids.append(Words.unique(one, &taken))
        }
        return ids[index]
    }
}

/// The places of a list that there is room for in a document: a hundred around the one that matters.
func window(count: Int, now: Int) -> Range<Int> {
    let from = max(0, now - 50)
    return from..<max(from, min(count, from + ArxCatalogue.Most.list))
}

/// The model of a list that fills the screen.
///
/// It stays with its row: when others come or go above that, it follows it by the id. When its row is gone it stays at its number, where another
/// one is now, and what others meant for the one before is refused.
@MainActor @Observable public final class ListModel: OptionsComponent<ListOptions> {
    /// How many items it shows.
    public var count: Int { shown?.count ?? total }
    /// How many there are.
    private var total: Int
    /// The numbers of those that fit, if it leaves some out.
    private var shown: [Int]?
    @ObservationIgnored private var fits: (@MainActor (ListItem) -> Bool)?
    /// Rises when items changed, so that they are asked for again.
    private(set) var edition = 0
    private var at: Int
    @ObservationIgnored private var ids = ItemIDs()
    @ObservationIgnored private var seen: [ListItem]?
    /// The row that it is on, by its own number among all and its id.
    @ObservationIgnored private var row: (number: Int, id: String)?

    /// As many as others get at once.
    private static let many = ArxCatalogue.Most.list

    /// Makes a list.
    public init(_ options: ListOptions = ListOptions()) {
        total = max(0, options.count)
        at = max(0, options.focused)
        super.init(options, id: options.id.isEmpty ? Words.id(options.title) : options.id, label: options.title, width: .fill)
        arrived()
    }

    /// Makes a list of items that are all there.
    public convenience init(title: String = "", id: String = "", items: [ListItem], focused: Int = 0, onPick: (@MainActor (Int) -> Void)? = nil) {
        self.init(ListOptions(title: title, id: id, count: items.count, item: { items.indices.contains($0) ? items[$0] : ListItem() }, focused: focused, onPick: onPick))
    }

    override func given(_ new: ListOptions, before old: ListOptions) {
        relabel(new.title, before: old.title)
        if new.count != old.count { setCount(new.count) }
        if new.focused != old.focused { show(new.focused) }
    }

    /// The number of a shown item among all.
    private func number(_ index: Int) -> Int { shown.map { $0.indices.contains(index) ? $0[index] : -1 } ?? index }
    /// An item as the app gives it.
    private func given(_ number: Int) -> ListItem { calls.item?(number) ?? ListItem() }
    private func wanted(_ number: Int) -> String {
        let one = given(number)
        return Words.item(id: one.id, label: one.label, number)
    }

    /// The id of an item, by its number among all. Of a long list whose items have ids, the app knows that they differ.
    private func id(of number: Int) -> String {
        if total > Self.many, !given(0).id.isEmpty { return wanted(number) }
        return ids.id(of: number, wanted)
    }

    /// What it knows a row by. In a long list that is what the app calls it, as asking for all of them only for this would take long.
    private func name(of number: Int) -> String { total > Self.many ? wanted(number) : id(of: number) }

    /// The item that shows at an index, with an id that no other has.
    public func item(_ index: Int) -> ListItem {
        var one = shownItem(index)
        if (0..<count).contains(index) { one.id = id(of: number(index)) }
        return one
    }

    /// The item that shows there, as the app gives it.
    func shownItem(_ index: Int) -> ListItem { (0..<count).contains(index) ? given(number(index)) : ListItem() }

    /// What there is around its row, as others get it.
    private var near: [ListItem] { window(count: total, now: row?.number ?? 0).map(given) }

    override func take(_ new: ListOptions) {
        if seen == nil { seen = near }
        super.take(new)
    }

    /// `item` is data: others in it are news.
    override func look() {
        if let seen, seen != near { sift(others: true) }
        seen = near
    }

    /// Says how many items there are now. Call it also when items changed: it stays with its row.
    public func setCount(_ count: Int) {
        total = max(0, count)
        sift(others: true)
    }

    /// Asks something else for its items from now on. ``setCount(_:)`` comes after it.
    public func setItem(_ item: (@MainActor (Int) -> ListItem)?) { calls.item = item }

    /// Leaves out what doesn't fit, until it is called with nothing. Asks for every item, now and with ``setCount(_:)``. ``now`` and
    /// ``show(_:)`` count what is shown, and `onPick` gets the item's own number, as `item` does.
    public func showOnly(_ fits: (@MainActor (ListItem) -> Bool)?) {
        self.fits = fits
        sift(others: false)
    }

    private func sift(others: Bool) {
        let before = now
        ids = ItemIDs()
        shown = fits.map { fits in (0..<total).filter { fits(given($0)) } }
        edition += 1
        stay(from: before, others: others)
        changed()
    }

    /// Goes to where its row is now, or stays at the number if it is gone.
    private func stay(from before: Int, others: Bool) {
        guard count > 0 else { return }
        func isThere(_ index: Int) -> Bool { (0..<count).contains(index) && name(of: number(index)) == row?.id }
        var found: Int?
        for away in 0..<max(before + 1, count) where found == nil {       // From where it was, outwards
            found = isThere(before - away) ? before - away : isThere(before + away) ? before + away : nil
        }
        at = found ?? clamp(0, before, count - 1)
        guard found == nil, row != nil else { return arrived() }
        if others {             // One that only shows fewer goes back to the row when that shows again
            arrived()
            stage?.renew(in: self)
        }
    }

    /// The index of the item in the window.
    public var now: Int { clamp(0, at, max(0, count - 1)) }

    private func arrived() { row = count > 0 ? (number(now), name(of: number(now))) : nil }

    /// Brings an item into the window from code. Doesn't call back.
    public func show(_ index: Int) { if !waits(0, { [weak self] in self?.show(index) }) { place(index) } }
    private func place(_ index: Int) {
        let index = clamp(0, index, max(0, count - 1)), before = now
        at = index
        arrived()
        if index != before { changed() }
    }

    /// A person went to another one.
    private func went(to index: Int) {
        let before = now
        place(index)
        guard now != before else { return }
        outdated()
        calls.onFocus?(number(now))
    }

    /// A person picked one.
    func pick(_ index: Int) {
        guard index >= 0, index < count, stage?.focus(self, hold: true) == true else { return }
        place(index)
        calls.onPick?(number(index))
    }

    let pull = RowPull()
    /// A finger pulls its rows.
    func pulled(by rows: Double) { pull.pulled(self, by: rows, ends: Double(-now)...Double(max(0, count - 1 - now))) }
    func dropped(meant: Bool) { pull.dropped(self, meant: meant) { went(to: now + $0) } }

    override var stops: Int { count > 0 ? 1 : 0 }
    override var holds: Bool { true }
    override var keepsDial: Bool { true }
    override func turned(_ steps: Int) { went(to: now + clamp(-count, steps, count)) }

    override func nextPart() -> Bool {
        if count > 0 { calls.onPick?(number(now)) }
        return true
    }

    /// A list, with the items around the focused one.
    override public var affordances: [Affordance] {
        var one = about(.list)
        one.window(count: count, now: now) {
            let item = item($0)
            return AffordanceItem(id: item.id, label: item.label, chosen: item.chosen)
        }
        return [one]
    }

    /// Moves in it, or picks an item.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        switch operation {
        case .move(let delta):
            guard count > 0 else { return .noEffect }
            turned(delta)
        case .focus(let index):
            guard let index, index >= 0, index < count else { return .badArguments }
            went(to: index)
        case .select(let option):
            guard count > 0 else { return .noEffect }
            guard let at = option.flatMap({ $0.isEmpty ? nil : $0 }).map({ id in (0..<count).first { item($0).id == id } }) ?? now else { return .unknownOption }
            place(at)
            calls.onPick?(number(at))
        default: return .unsupported
        }
        return .done
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(ListFace(model: self)) }
}

/// A finger that pulls rows behind a window. Where it lets go says which one is meant, the nearest: how fast it was makes no difference.
@MainActor @Observable final class RowPull {
    /// So many rows from where it was.
    private(set) var away = 0.0
    /// `ends` is how far it can go from where it is. Beyond that it only gives a little.
    /// `part` is what it pulls of a component that has several wheels.
    func pulled(_ one: Component, by rows: Double, ends: ClosedRange<Double>?, part: Int = 0, came: () -> Void = {}) {
        if one.grip == nil, one.drags() { came() }
        guard one.drags() else {
            away = 0
            return
        }
        one.fingerHas(part)
        guard let ends, !ends.contains(rows) else { return away = rows }
        let end = rows < ends.lowerBound ? ends.lowerBound : ends.upperBound
        away = end + (rows - end) * 0.35
    }

    /// It let go. `landed` hears by how many rows, unless something took it from the finger before: then it stays where it was.
    func dropped(_ one: Component, meant: Bool, landed: (Int) -> Void) {
        let by = whole(away)
        away = 0
        one.dragEnded { if meant, $0 { landed(by) } }
    }
}

/// The model of a wheel: a few values that turn behind a window.
@MainActor @Observable public final class WheelModel: OptionsComponent<WheelOptions> {
    /// Where it is turned to. Goes on past the ends if it loops, so that it turns the short way.
    private(set) var turnedTo: Int
    @ObservationIgnored private var ids = ItemIDs()
    /// The values around the chosen one as others know them.
    @ObservationIgnored private var seen: [String]?
    /// The chosen one, by its number and its id.
    @ObservationIgnored private var row: (number: Int, id: String)?

    /// Makes a wheel.
    public init(_ options: WheelOptions = WheelOptions()) {
        turnedTo = options.chosen
        super.init(options, id: options.id, label: options.label, width: options.width)
        if count > 0 { turnedTo = clamp(0, turnedTo, count - 1) }           // Something is always in the middle, so beyond an end it is that
        arrived()
    }

    /// Without a loop it ends at its ends. As long as there is nothing in it, it stays where the app said.
    private func keep() {
        if !options.loops, count > 0 { turnedTo = clamp(0, turnedTo, count - 1) }
    }

    private func arrived() { row = count > 0 ? (chosen, name(of: chosen)) : nil }
    /// What it knows a value by. In a long wheel that is what its label gives, as asking for all of them only for this would take long.
    private func name(of index: Int) -> String { count > ArxCatalogue.Most.list ? base(index) : id(of: index) }
    /// The id that a value would have if it were alone: the one that the app gave it, or one made from its words.
    private func base(_ index: Int) -> String { Words.item(id: options.ids.indices.contains(index) ? options.ids[index] : "", label: item(index), index) }

    /// Other values, or the same in another order. It stays on its value, by the id. If that is gone it stays at the number, or at the last one, as
    /// something is always in the middle, and what was meant for the one before is refused. Doesn't call `onChange`. `ids` are for words that are translated.
    public func setItems(_ items: [String], ids: [String] = []) {
        options.items = items
        options.ids = ids
        options.item = nil
        calls.item = nil
        setCount(items.count)
    }

    /// For `item`: how many values there are now. Call it also when `item` gives others: it stays on its value, as with ``setItems(_:)``.
    public func setCount(_ count: Int) {
        options.count = max(0, count)
        stay()
        seen = near
    }

    /// The values that others get.
    private var near: [String] { window(count: count, now: chosen).map(item) }

    private func stay() {
        ids = ItemIDs()
        defer { changed() }
        guard count > 0 else { return }
        guard let row else {
            keep()
            return arrived()
        }
        var found: Int?
        for away in 0..<max(row.number + 1, count) where found == nil {        // From where it was, outwards
            found = [row.number - away, row.number + away].first { (0..<count).contains($0) && name(of: $0) == row.id }
        }
        let to = found ?? min(row.number, count - 1)
        if chosen != to { turnedTo = to }       // One that loops may be a few times around
        arrived()
        if found == nil { stage?.renew(in: self) }
    }

    override var standing: [Double] { [Double(chosen)] }
    override func agree(with options: WheelOptions, on names: Set<String>) {
        guard names.contains("chosen") else { return }
        choose(options.chosen)
    }

    /// `item` is data: others in it are news.
    override func look() {
        if let seen, seen != near { stay() }
        seen = near
    }

    override func given(_ new: WheelOptions, before old: WheelOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        // Before it stays with its value: what its number is taken by may be another count
        if new.loops != old.loops, new.items == old.items { keep() }
        if new.item == nil, new.items != old.items || new.ids != old.ids { stay() }
        if new.item != nil, new.count != old.count { stay() }
        if new.chosen != old.chosen { agree(with: new, on: ["chosen"]) }
    }

    /// How many values there are.
    var count: Int { options.item == nil ? options.items.count : max(0, options.count) }

    /// What is drawn in place of a value, if that has no room.
    var short: (@MainActor (Int) -> String)?

    func item(_ index: Int) -> String {
        if let item = calls.item { return item(index) }
        return options.items.indices.contains(index) ? options.items[index] : ""
    }

    private func id(of index: Int) -> String {
        ids.id(of: index) { [self] in base($0) }
    }

    /// As a part of a picker whose value isn't there it shows -- in its middle, and nothing of it is chosen. Where there is none a hand begins with the one that it is on. Where nobody knows it a step does nothing, and who
    /// says which one sets it.
    private(set) var there = IsThere.one
    func setThere(_ there: IsThere) {
        guard there != self.there else { return }
        self.there = there
        changed()
    }
    /// What stands in its middle for who hears it.
    var heard: String { !there.hasOne ? there.words : count > 0 ? item(chosen) : "" }
    /// It shows its rows, also because a finger pulls them.
    var showsRows: Bool { there.hasOne || isUnderFinger }

    /// The index of the chosen value.
    public var chosen: Int { options.loops ? around(turnedTo, count) : turnedTo }

    /// Chooses one from code. One that isn't there is the nearest end, as something is always in the middle. Doesn't call `onChange`.
    public func choose(_ index: Int) {
        guard !waits(0, { [weak self] in self?.choose(index) }) else { return }
        guard count > 0 else { return (turnedTo, row) = (index, nil) }            // It may come yet
        let index = clamp(0, index, count - 1)
        guard index != chosen else { return }
        turnedTo = index
        arrived()
        changed()
    }

    /// Where it comes to rest: calls back if that is another one.
    func put(_ to: Int) {
        guard count > 0 else { return }
        let before = chosen
        turnedTo = options.loops ? to : clamp(0, to, count - 1)
        guard chosen != before || !there.hasOne else { return }
        arrived()
        changed()
        outdated()
        calls.onChange?(chosen)
    }

    /// Puts it back to `resetTo`, as if a person did it. Does nothing if that isn't there.
    public func reset() {
        if !options.resetTo.isEmpty, let to = (0..<count).first(where: { id(of: $0) == options.resetTo }) { put(to) }
    }

    let pull = RowPull()
    /// A finger pulls its rows.
    func pulled(by rows: Double) { if there.isKnown { pull.pulled(self, by: rows, ends: options.loops ? nil : Double(-turnedTo)...Double(max(-turnedTo, count - 1 - turnedTo))) } }
    func dropped(meant: Bool) { pull.dropped(self, meant: meant) { put(turnedTo + $0) } }

    override var stops: Int { 1 }
    override var holds: Bool { true }
    override func turned(_ steps: Int) { if there.isKnown { put(turnedTo + clamp(-1_000_000, steps, 1_000_000)) } }
    /// A finger tapped it so many rows from its middle. On one that shows none that only takes hold of it.
    func tapped(rows: Int) { if rows != 0, there.hasOne { byHand { turned(rows) } } }

    /// A choice with all of its values, or a list with those around the chosen one if there are more than 256.
    override public var affordances: [Affordance] {
        var one = about(.list)
        one.window(count: count, now: chosen, isSet: true) { AffordanceItem(id: id(of: $0), label: item($0), chosen: $0 == chosen && there.hasOne) }
        if !there.hasOne { one.focused = nil }
        one.sets(standard: options.resetTo)
        return [one]
    }

    /// Turns it, or chooses a value.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        switch operation {
        case .move(let delta):
            guard count > 0, there.isKnown else { return .noEffect }
            turned(delta)
        case .focus(let index):
            guard let index, index >= 0, index < count else { return .badArguments }
            put(index)
        case .select(let option):
            guard count > 0 else { return .noEffect }
            guard let option, !option.isEmpty else { return there.hasOne ? .done : .unknownOption }      // What is in the middle is chosen already
            guard let index = (0..<count).first(where: { self.id(of: $0) == option }) else { return .unknownOption }
            put(index)
        default: return .unsupported
        }
        return .done
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(WheelFace(model: self)) }
}

// MARK: - Things that open

/// A control that opens a list to choose from. To others it is an action with options.
@MainActor @Observable public class OpeningModel<Options: ArxOptions>: OptionsComponent<Options> {
    var opensRound: Bool { false }
    /// What it is called to others, if that is more than what is drawn: as a part of something that they don't see around it.
    var toOthers = ""
    override var outward: String { toOthers.isEmpty ? label : toOthers }
    var optionCount: Int { 0 }
    var chosenOption: Int? { nil }
    func option(_ index: Int) -> ListItem { ListItem() }
    func picked(_ index: Int) {}

    /// What it opened, as long as it is open.
    var opened: ChooserModel? {
        stage?.scopes.lazy.compactMap { [self] in $0.opener === self ? $0.overlay as? ChooserModel : nil }.first
    }

    override func take(_ new: Options) {
        super.take(new)
        refill()
    }

    /// The list that is open is of what there is now, and stays on its row. If nothing is left it closes.
    func refill() {
        guard let opened else { return }
        guard optionCount > 0 else { return opened.close() }
        if let list = opened.children.first as? ListModel { list.setCount(optionCount) }
        if let ring = opened.children.first as? RadialModel { ring.setItems((0..<optionCount).map(marked)) }
    }

    /// One of its options, marked if it is the chosen one.
    private func marked(_ index: Int) -> ListItem {
        var one = option(index)
        one.chosen = index == chosenOption
        return one
    }

    /// Opens its list on the screen.
    public func open() {
        guard let stage, stage.reaches(self), optionCount > 0 else { return }
        let name = id + "-options"
        let chooser = stage.chooser(ChooserOptions(id: name, owner: id, list: ListOptions(
            title: listTitle, count: optionCount, item: { [weak self] in self?.marked($0) ?? ListItem() },
            focused: chosenOption ?? 0,
            onPick: { [weak self] in self?.picked($0) }
        ), radial: opensRound))
        fill(chooser)
    }

    /// What is over its list.
    var listTitle: String { label }
    /// Its list was opened: something else can be put to it.
    func fill(_ chooser: ChooserModel) {}

    override var endings: [String] { ["", "-options"] }
    override var stops: Int { 1 }
    override func activate(_ stop: Int) { open() }

    /// An action, and the list that its option comes from.
    override public var affordances: [Affordance] {
        var action = about(.action)
        (action.chooseFrom, action.label) = (id + "-options", outward)
        if let chosenOption {
            let now = option(chosenOption).label
            action.label = action.label.isEmpty ? now : ArxWords.labelAndValue(label: action.label, value: now)
        }
        var options = about(.list)
        (options.id, options.label) = (id + "-options", outward)
        (options.changed, options.now) = (false, "")        // The action says so
        options.window(count: optionCount, now: chosenOption ?? 0) {
            let one = option($0)
            return AffordanceItem(id: one.id, label: one.label, chosen: $0 == chosenOption)
        }
        options.focused = nil       // Whoever chooses keeps that to themselves
        return [action, options]
    }

    /// Takes an option, or opens the list.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard id == self.id, case .invoke(let option) = operation else { return .unsupported }    // Its list is only there to be read
        guard let option, !option.isEmpty else {
            if opened != nil { return .done }        // It is so already
            guard optionCount > 0, stage?.reaches(self) == true else { return .noEffect }
            open()
            return .done
        }
        guard let index = (0..<optionCount).first(where: { self.option($0).id == option }) else { return .unknownOption }
        picked(index)
        return .done
    }
}

/// The model of a select.
@MainActor @Observable public final class SelectModel: OpeningModel<SelectOptions> {
    /// The index of the chosen one. -1 for none.
    public private(set) var chosen = -1
    /// What there is to choose from.
    private(set) var choices: [Choice] = []
    /// What was said to be chosen before there was anything to choose from.
    @ObservationIgnored private var waits: Int?

    /// Makes a select.
    public init(_ options: SelectOptions = SelectOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
        choices = options.choices.named
        start(at: options.chosen)
    }

    private func start(at index: Int) {
        chosen = choices.indices.contains(index) ? index : -1
        waits = choices.isEmpty && index >= 0 ? index : nil
    }


    /// Other choices, or the same in another order. What is chosen stays, by its id. If that is gone, none is. An open list stays on its row, and closes if
    /// nothing is left. Doesn't call `onChange`.
    public func setChoices(_ choices: [Choice]) {
        arrange(choices)
        changed()
        refill()
    }

    private func arrange(_ new: [Choice]) {
        let before = choices
        choices = new.named
        if let waits, before.isEmpty { start(at: waits) } else { chosen = choices.moved(from: before, chosen) ?? -1 }
    }

    override var standing: [Double] { [Double(chosen)] }
    override func agree(with options: SelectOptions, on names: Set<String>) { choose(options.chosen) }

    override func given(_ new: SelectOptions, before old: SelectOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.choices != old.choices { arrange(new.choices) }
        if new.chosen != old.chosen { choose(new.chosen) }
    }

    /// Chooses one from code. -1, or one that isn't there, chooses none. Doesn't call `onChange`.
    public func choose(_ index: Int) {
        let before = chosen
        start(at: index)
        if chosen != before { changed() }
    }

    override var optionCount: Int { choices.count }
    override var chosenOption: Int? { chosen >= 0 ? chosen : nil }

    override func option(_ index: Int) -> ListItem {
        guard choices.indices.contains(index) else { return ListItem() }
        let choice = choices[index]
        return ListItem(id: choice.id, label: choice.label, icon: choice.icon)
    }

    override func picked(_ index: Int) {
        guard index != chosen, choices.indices.contains(index) else { return }
        choose(index)
        calls.onChange?(index)
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(SelectFace(model: self)) }
}

/// The model of a menu.
@MainActor @Observable public final class MenuModel: OpeningModel<MenuOptions> {
    private var items: [ListItem] = []

    /// Makes a menu.
    public init(_ options: MenuOptions = MenuOptions()) {
        super.init(options, id: Arxenal.id(options.id, or: options.label, is: "more"), label: options.label.isEmpty ? ArxWords.more : options.label)
        items = Self.items(options)
    }

    private static func items(_ options: MenuOptions) -> [ListItem] {
        options.items.map { ListItem(id: $0.id, label: $0.label, icon: $0.icon, tone: $0.tone) }.named
    }

    override func given(_ new: MenuOptions, before old: MenuOptions) {
        if new.items != old.items { items = Self.items(new) }
        if new.label != old.label { setLabel(new.label.isEmpty ? ArxWords.more : new.label) }
    }

    var showsWords: Bool { options.showsLabel && !options.label.isEmpty }
    override var opensRound: Bool { options.radial }
    override var optionCount: Int { items.count }
    override func option(_ index: Int) -> ListItem { items.indices.contains(index) ? items[index] : ListItem() }

    override func picked(_ index: Int) {
        if calls.items.indices.contains(index) { calls.items[index].onPress?() }
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(MenuFace(model: self)) }
}

/// The model of a radial menu: a few things in a circle.
@MainActor @Observable public final class RadialModel: OptionsComponent<RadialOptions> {
    /// Its items, of which it has room for eight.
    private(set) var items: [ListItem] = []

    /// Makes a radial menu. It has room for eight items.
    public init(_ options: RadialOptions = RadialOptions()) {
        super.init(options, id: options.id, label: options.label)
        items = Self.first(options.items)
    }

    private static func first(_ items: [ListItem]) -> [ListItem] { Array(items.prefix(ArxCatalogue.Most.radial)).named }

    override func given(_ new: RadialOptions, before old: RadialOptions) {
        relabel(new.label, before: old.label)
        if new.items != old.items { setItems(new.items) }
    }

    /// Other items, or the same in another order. The dial stays on its item, by the id. If that is gone it stays at the number, or at the last one, and
    /// what was meant for the one before is refused.
    public func setItems(_ items: [ListItem]) {
        let before = self.items
        self.items = Self.first(items)
        stage?.stops(of: self) { stop in before.indices.contains(stop) ? self.items.firstIndex { $0.id == before[stop].id } : nil }
        changed()
    }

    override var stops: Int { items.count }
    override func activate(_ stop: Int) {
        if stop >= 0, stop < stops { calls.onPick?(stop) }
    }

    /// A list of its items.
    override public var affordances: [Affordance] {
        let items = items
        var one = about(.list)
        one.window(count: items.count, now: focusedStop ?? 0) {
            AffordanceItem(id: items[$0].id, label: items[$0].label, chosen: items[$0].chosen)
        }
        return [one]
    }

    /// Moves the focus in it, or picks an item.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        operateStops(operation, focused: focusedStop ?? 0) { [items] in items[$0].id }
    }

    override var letsFingersThrough: Bool { options.letsThrough }
    override func isDrawn(at place: CGPoint) -> Bool { stopFrames.contains { $0.key < stops && $0.value.contains(place) } }
    override func view(_ content: AnyView?) -> AnyView { AnyView(RadialFace(model: self)) }
}

extension Component {
    /// For a list whose items are its stops. `focused` is the one that the list says is.
    func operateStops(_ operation: ArxOperation, focused: Int?, id: (Int) -> String) -> Outcome {
        let now = focused ?? 0
        switch operation {
        case .move, .focus:
            var to = -1
            if case .move = operation, stops == 0 { return .noEffect }
            if case .move(let delta) = operation { to = clamp(0, now + clamp(-stops, delta, stops), stops - 1) }
            if case .focus(let index) = operation { to = index ?? -1 }
            guard to >= 0, to < stops else { return .badArguments }
            stage?.turn(to: self, stop: to)
            changed()
            return .done
        case .select(let option):
            guard stops > 0 else { return .noEffect }
            guard let at = (0..<stops).first(where: { (option ?? "").isEmpty ? $0 == focused : id($0) == option }) else { return .unknownOption }
            activate(at)
            return .done
        default:
            return .unsupported
        }
    }
}

/// The model of an accordion.
@MainActor @Observable public final class AccordionModel: TogglingModel<AccordionOptions> {
    /// For a view that has `open` as a binding: another one beside it was opened.
    @ObservationIgnored var closedByAnother: (@MainActor () -> Void)?

    /// Makes an accordion.
    public init(_ options: AccordionOptions = AccordionOptions()) {
        super.init(options, id: options.id, label: options.label, width: .fill)
    }

    override func given(_ new: AccordionOptions, before old: AccordionOptions) {
        super.given(new, before: old)
        relabel(new.label, before: old.label)
    }

    override var showsChildren: Bool { isOn }

    override func activate(_ stop: Int) {
        if !isOn, options.alone {
            for case let other as AccordionModel in beside ?? [] where other !== self && other.options.alone && other.isOn {
                other.setOn(false)
                other.closedByAnother?()
            }
        }
        flip()
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(AccordionFace(model: self, content: content)) }
}
