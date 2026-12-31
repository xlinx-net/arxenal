import ArxenalMath
import SwiftUI

// Two values at once, an order, pages, and the places of an app

extension PadOptions {
    /// Its ends. What isn't a number is what it would be without one.
    var ends: (minX: Double, maxX: Double, minY: Double, maxY: Double) {
        func one(_ value: Double, _ or: Double) -> Double { value.isFinite ? value : or }
        let left = one(minX, -100), low = one(minY, -100)
        return (left, max(left, one(maxX, 100)), low, max(low, one(maxY, 100)))
    }
}

/// The model of a pad: a point on a square that a finger drags. To others it is two ranges. One dial sets x and then y; where there are two, the app sends each to its own with
/// ``nudge(x:y:)``.
@MainActor @Observable public final class PadModel: OptionsComponent<PadOptions> {
    /// To the right.
    public private(set) var x: Double
    /// Upwards.
    public private(set) var y: Double
    /// Which of the two the dial moves.
    private(set) var movesY = false

    /// Makes one.
    public init(_ options: PadOptions = PadOptions()) {
        (x, y) = Self.kept(options.x, options.y, options)
        super.init(options, id: ownID(options.id, or: options.label, is: "pad"), label: options.label, width: options.width)
    }

    /// What isn't a number is what it was before.
    private static func kept(_ x: Double, _ y: Double, _ options: PadOptions, before: (x: Double, y: Double)? = nil) -> (Double, Double) {
        func one(_ value: Double, _ min: Double, _ max: Double, _ before: Double?) -> Double { clamp(min, value.isFinite ? value : before ?? min, Swift.max(min, max)) }
        return (one(x, options.ends.minX, options.ends.maxX, before?.x), one(y, options.ends.minY, options.ends.maxY, before?.y))
    }

    override func given(_ new: PadOptions, before old: PadOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        let was = Self.kept(old.x, old.y, old)
        set(x: new.x != old.x || x == was.0 && old.x.isFinite ? new.x : x, y: new.y != old.y || y == was.1 && old.y.isFinite ? new.y : y)
    }
    override var standing: [Double] { [x, y] }
    override func agree(with options: PadOptions, on names: Set<String>) { set(x: names.contains("x") ? options.x : x, y: names.contains("y") ? options.y : y) }

    /// Another place. Doesn't call `onChange`.
    public func set(x: Double, y: Double) {
        // What a finger has goes by that
        let waitsX = waits(0) { [weak self] in if let self { set(x: x, y: self.y) } }, waitsY = waits(1) { [weak self] in if let self { set(x: self.x, y: y) } }
        let (x, y) = (waitsX ? self.x : x, waitsY ? self.y : y)
        let new = Self.kept(x, y, options, before: (self.x, self.y))
        guard new != (self.x, self.y) else { return }
        (self.x, self.y) = new
        changed()
    }

    var step: Double { options.step > 0 && options.step.isFinite ? options.step : 1 }

    /// From a person. The one that nobody touched stays as the app gave it, also if that is between two steps.
    @discardableResult func put(x: Double, y: Double) -> Bool {
        guard x.isFinite, y.isFinite else { return false }
        let (x, y) = (can(y: false) ? x : self.x, can(y: true) ? y : self.y)
        func fits(_ value: Double, _ now: Double, _ min: Double, _ max: Double) -> Double { value == now ? now : fitted(value, min: min, max: max, step: step) }
        let to = (fits(x, self.x, options.ends.minX, options.ends.maxX), fits(y, self.y, options.ends.minY, options.ends.maxY))
        guard to != (self.x, self.y) else { return false }
        if to.0 != self.x { outdated(0) }
        if to.1 != self.y { outdated(1) }
        (self.x, self.y) = to
        changed()
        calls.onChange?(self.x, self.y)
        return true
    }

    /// From between two steps the first one goes to the nearest on that side, as everywhere.
    @discardableResult private func nudged(_ x: Int, _ y: Int) -> Bool {
        func from(_ value: Double, _ min: Double, _ steps: Int) -> Double { steps == 0 ? value : min + Conversion.stepped(value - min, step: step, by: clamp(-1_000_000, steps, 1_000_000)) }
        return put(x: from(self.x, options.ends.minX, x), y: from(self.y, options.ends.minY, y))
    }
    /// A person at two dials went so many steps with each. Calls `onChange`. The focus stays where it is.
    public func nudge(x: Int, y: Int) { nudged(x, y) }

    /// Where it is, from 0 to 1, from the left and from below.
    var place: (x: Double, y: Double) { (Series.share(of: x, options.ends.minX, options.ends.maxX), Series.share(of: y, options.ends.minY, options.ends.maxY)) }
    /// A finger is there.
    func reached(_ right: Double, _ up: Double) {
        for second in [false, true] where can(y: second) { fingerHas(second ? 1 : 0) }
        put(x: options.ends.minX + clamp(0, right, 1) * (options.ends.maxX - options.ends.minX), y: options.ends.minY + clamp(0, up, 1) * (options.ends.maxY - options.ends.minY))
    }

    func words(y second: Bool) -> String { Words.number(second ? y : x, step: step, unit: options.unit) }
    /// Both.
    var words: String { ArxWords.joined([words(y: false), words(y: true)]) }

    override var endings: [String] { ["", "-x", "-y"] }
    /// Whether one of the two can be changed now.
    func can(y second: Bool) -> Bool { off(second ? "y" : "x") == nil }
    override func hasUse(ofPart part: Int) -> Bool { can(y: part == 1) }
    override func canUse(_ stop: Int) -> Bool { can(y: false) || can(y: true) }
    override func partsChanged() {
        guard isHeld, !can(y: movesY) else { return }
        // A finger is for both, and goes on with the other one
        if hasHand(movesY ? 0 : 1), can(y: !movesY) { movesY.toggle() } else { stage?.letGo() }
    }
    override func hasPart(_ part: String) -> Bool { part == "x" || part == "y" }

    override var stops: Int { 1 }
    override var holds: Bool { canUse(0) }
    override var growsUpward: Bool { true }
    override func taken() { if movesY != !can(y: false) { movesY.toggle() } }
    override func turned(_ steps: Int) { nudged(movesY ? 0 : steps, movesY ? steps : 0) }
    override var hasSeveralParts: Bool { true }
    override func nextPart() -> Bool {
        guard !movesY, can(y: true) else { return false }
        movesY = true
        return true             // The second press is for the second value, the third lets go
    }

    /// Two ranges.
    override public var affordances: [Affordance] {
        [false, true].map { second in
            var one = about(.range)
            let part = heardName(second ? "y" : "x", or: second ? ArxWords.partY : ArxWords.partX)
            one.id += second ? "-y" : "-x"
            one.label = label.isEmpty ? part : ArxWords.labelAndPart(label: label, part: part)
            (one.value, one.min, one.max) = second ? (y, options.ends.minY, options.ends.maxY) : (x, options.ends.minX, options.ends.maxX)
            (one.step, one.unit) = (step, options.unit)
            say(second ? "y" : "x", of: &one)
            return one
        }
    }

    /// Sets or nudges one of the two.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        let second = id == self.id + "-y"
        switch operation {
        case .nudge(let delta): return nudged(second ? 0 : delta, second ? delta : 0) ? .done : .noEffect
        case .set(let value):
            guard value.isFinite else { return .badArguments }
            put(x: second ? x : value, y: second ? value : y)
            return .done
        case .write: return .badArguments
        default: return .unsupported
        }
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(PadFace(model: self)) }
}

/// The model of items in an order that a person changes. By dial a press takes one, turning moves it, and the next press leaves it there. The dial goes with it.
@MainActor @Observable public final class ReorderListModel: OptionsComponent<ReorderListOptions> {
    /// The items in their order, with the ids that were made.
    public private(set) var items: [Choice]
    /// The one that a finger has taken.
    private(set) var dragged: Int?
    /// How often a person moved one, so that a view whose app doesn't follow puts them back.
    private var moves = 0

    /// Makes one.
    public init(_ options: ReorderListOptions = ReorderListOptions()) {
        items = options.items.named
        super.init(options, id: ownID(options.id, or: options.label, is: "order"), label: options.label, width: options.width)
    }

    override func given(_ new: ReorderListOptions, before old: ReorderListOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.items != old.items { setItems(new.items) }
    }
    override var standing: [Double] { [Double(moves)] }
    override func agree(with options: ReorderListOptions, on names: Set<String>) { if names.contains("items"), options.items.named != items { setItems(options.items) } }

    /// The ids in their order.
    public var order: [String] { items.map(\.id) }

    /// Others, or the same in another order. The dial stays on its item, by the id. If that is gone it stays at the number, and what was meant for the one before is
    /// refused. Doesn't call `onChange`.
    public func setItems(_ items: [Choice]) {
        if !waits(0, { [weak self] in self?.setItems(items) }) { arrange(items.named) }         // The order is one thing, and a finger is changing it
    }

    private func arrange(_ new: [Choice]) {
        let before = items
        items = new
        if let dragged { self.dragged = new.moved(from: before, dragged) }
        stage?.stops(of: self) { new.moved(from: before, $0) }
        changed()
    }

    /// From a person. False if it is there already, or can't go any further.
    @discardableResult func move(_ from: Int, to: Int) -> Bool {
        guard items.indices.contains(from) else { return false }
        let to = clamp(0, to, items.count - 1)
        guard to != from else { return false }
        var new = items
        new.insert(new.remove(at: from), at: to)
        moves += 1
        arrange(new)
        outdated()
        calls.onChange?(order)
        return true
    }

    /// A finger took the item there by its handle, and is over this place now.
    func drag(_ from: Int, over index: Int) {
        if grip == nil, items.indices.contains(from), drags(from, hold: false) { dragged = from }
        if drags(from, hold: false), let dragged {
            fingerHas()
            move(dragged, to: index)
        }
    }
    func drop() {
        if dragged != nil { dragged = nil }
        dragEnded()
    }
    override func interrupted() { if dragged != nil { dragged = nil } }

    /// The one that somebody has, by a finger or the dial.
    var taken: Int? { looksHeld ? focusedStop : dragged }

    override var endings: [String] { ["", "-up", "-down"] }
    override var stops: Int { items.count }
    override var holds: Bool { true }
    /// The keys of the dial go from item to item and take one, so a system that holds at once whatever Tab comes to would be in the way.
    override var isHeldByKeys: Bool { false }
    override func turned(_ steps: Int) {
        guard let stage else { return }
        move(stage.focusedStop, to: stage.focusedStop + clamp(-items.count, steps, items.count))
    }

    /// A list, and with two or more items what moves one up or down.
    override public var affordances: [Affordance] {
        var list = about(.list)
        list.items = items.map { AffordanceItem(id: $0.id, label: $0.label) }
        (list.total, list.focused) = (items.count, focusedStop)
        guard items.count > 1 else { return [list] }
        return [list] + [false, true].map { down in
            var one = about(.action)
            let part = down ? ArxWords.partDown : ArxWords.partUp
            one.id += down ? "-down" : "-up"
            one.label = label.isEmpty ? part : ArxWords.labelAndPart(label: label, part: part)
            one.chooseFrom = id
            (one.changed, one.now) = (false, "")        // The list says so
            return one
        }
    }

    /// Goes to an item, or moves the one that is said by its id, wherever it is by now. Selecting one does nothing: nobody could say what it should do.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard id != self.id else {
            if case .select = operation { return .unsupported }
            return operateStops(operation, focused: focusedStop) { self.items[$0].id }
        }
        guard case .invoke(let option) = operation else { return .unsupported }
        guard let option, !option.isEmpty else { return .badArguments }
        guard let index = items.firstIndex(where: { $0.id == option }) else { return .unknownOption }
        return move(index, to: index + (id == self.id + "-down" ? 1 : -1)) ? .done : .noEffect
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(ReorderListFace(model: self)) }
}

/// The model of earlier and later pages of something long. To others it counts from 1, as it is written.
@MainActor @Observable public final class PagerModel: OptionsComponent<PagerOptions> {
    /// Which one it is, from 0.
    public private(set) var page: Int
    /// How many there are.
    public private(set) var count: Int

    /// Makes one.
    public init(_ options: PagerOptions = PagerOptions()) {
        count = max(0, options.count)
        page = clamp(0, options.page, max(0, options.count - 1))
        super.init(options, id: ownID(options.id, or: options.label, is: "pager"), label: options.label, width: options.width)
    }

    override func given(_ new: PagerOptions, before old: PagerOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        let isSaid = page == clamp(0, old.page, max(0, old.count - 1))
        if new.page != old.page || new.count != old.count { set(new.page != old.page || isSaid ? new.page : page, count: new.count) }
    }
    override var standing: [Double] { [Double(page)] }
    override func agree(with options: PagerOptions, on names: Set<String>) { if names.contains("page") { set(options.page, count: count) } }

    /// Another page, or more of them. Doesn't call `onChange`.
    public func set(_ page: Int, count: Int) {
        let most = max(0, count), to = clamp(0, page, max(0, most - 1))
        guard (to, most) != (self.page, self.count) else { return }
        (self.page, self.count) = (to, most)
        changed()
    }

    /// From a person. False if it is that one already.
    @discardableResult func go(to page: Int) -> Bool {
        let before = self.page
        set(page, count: count)
        guard self.page != before else { return false }
        calls.onChange?(self.page)
        return true
    }

    /// What it is called.
    var called: String { label.isEmpty ? ArxWords.page : label }
    var words: String { count > 0 ? ArxWords.digitsOf(n: String(page + 1), all: String(count)) : ArxWords.none }

    override var stops: Int { count > 1 ? 1 : 0 }
    override var holds: Bool { true }
    override func turned(_ steps: Int) { go(to: page + clamp(-count, steps, count)) }

    /// A range from 1 on. With one page, or none, nothing.
    override public var affordances: [Affordance] {
        guard stops > 0 else { return [] }
        var one = about(.range)
        one.label = called
        (one.value, one.min, one.max) = (Double(page + 1), 1, Double(count))
        return [one]
    }

    /// Goes to another page.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        switch operation {
        case .nudge(let delta): return go(to: page + clamp(-count, delta, count)) ? .done : .noEffect
        case .set(let value):
            guard value.isFinite else { return .badArguments }
            go(to: whole(clamp(0, value, Double(count))) - 1)
            return .done
        case .write: return .badArguments
        default: return .unsupported
        }
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(PagerFace(model: self)) }
}

extension BottomBarOptions: ChoosingOptions {
    /// What there is to choose from.
    public var all: [Choice] { choices }
    /// Where it is at first.
    public var starts: Int { chosen }
    /// What is called when a person used it.
    public var told: (@MainActor (Int) -> Void)? { get { onChange } set { onChange = newValue } }
}

/// The model of the few places of an app beside each other.
@MainActor @Observable public final class BottomBarModel: ChoosingModel<BottomBarOptions> {
    /// Makes one.
    public init(_ options: BottomBarOptions = BottomBarOptions()) {
        super.init(options, id: ownID(options.id, or: options.label, is: "bottom-bar"), label: options.label, width: options.width)
    }

    override func given(_ new: BottomBarOptions, before old: BottomBarOptions) {
        super.given(new, before: old)
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(BottomBarFace(model: self)) }
}

/// The places in a drawer, below each other. They are chosen as tabs are.
@MainActor @Observable final class PlacesModel: ChoosingModel<TabsOptions> {
    init(_ options: TabsOptions) { super.init(options, id: options.id, label: options.label, width: .fill) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(PlacesFace(model: self)) }
}

extension DrawerOptions: OverlayOptions {}

/// The model of the places of an app, from the side. ``Stage/drawer(_:)`` opens one.
@MainActor @Observable public final class DrawerModel: OverlayModel<DrawerOptions> {
    let places: PlacesModel

    init(_ options: DrawerOptions) {
        let name = options.id.isEmpty ? "drawer" : options.id
        places = PlacesModel(TabsOptions(label: options.title, id: name + "-list", choices: options.choices, chosen: options.chosen))
        super.init(options, id: name, label: options.title)
        places.onChange { [weak self] index in
            guard let self, stage != nil else { return }
            let told = calls.onChange
            close()             // First, so that what is told can open something else
            told?(index)
        }
        add(places)
    }

    override func given(_ new: DrawerOptions, before old: DrawerOptions) {
        relabel(new.title, before: old.title)
        places.setLabel(new.title)
        if new.choices != old.choices { places.setChoices(new.choices) }
        if new.chosen != old.chosen { places.choose(new.chosen) }
    }
    override func agree(with options: DrawerOptions, on names: Set<String>) { if names.contains("chosen") { places.choose(options.chosen) } }

    override func view(_ content: AnyView?) -> AnyView { AnyView(DrawerFace(model: self)) }
}

extension Stage {
    /// Opens the places of an app from the side. The dial begins on the one where somebody is.
    @discardableResult public func drawer(_ options: DrawerOptions) -> DrawerModel {
        let one = DrawerModel(options)
        open(one, id: one.id)
        focus(one.places, stop: max(0, one.places.chosen))
        return one
    }
}
