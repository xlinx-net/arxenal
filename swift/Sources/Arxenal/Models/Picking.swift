import ArxenalMath
import SwiftUI

// MARK: - A tree

extension [TreeNode] {
    /// Each with an id of its own, made from its label if it has none.
    var named: [TreeNode] {
        let ids = Words.unique(enumerated().map { Words.item(id: $1.id, label: $1.label, $0) })
        return zip(self, ids).map { node, id in
            var one = node
            one.id = id
            return one
        }
    }
}

/// The model of rows with levels that open and close. To others it is a list of what can be picked and is in view, and a toggle for each that has others in it.
@MainActor @Observable public final class TreeModel: OptionsComponent<TreeOptions> {
    /// A row in view.
    struct Row: Equatable {
        var node: TreeNode
        var level: Int
        /// Others are in it, so it opens and closes.
        var isBranch: Bool
    }

    private var nodes: [TreeNode]
    private var open: [String]
    /// The id of the one that is chosen, or nothing.
    public private(set) var chosen: String
    private(set) var rows: [Row] = []

    /// Makes one.
    public init(_ options: TreeOptions = TreeOptions()) {
        (nodes, open, chosen) = (options.nodes.named, options.open, options.chosen)
        super.init(options, id: Arxenal.id(options.id, or: options.label, is: "tree"), label: options.label, width: options.width)
        layOut()
    }

    override func given(_ new: TreeOptions, before old: TreeOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.nodes != old.nodes { setNodes(new.nodes) }
        if new.open != old.open { say(open: new.open) }
        if new.chosen != old.chosen { choose(new.chosen) }
    }

    override var standing: [Double] { [Double(edits)] }
    private var edits = 0
    override func agree(with options: TreeOptions, on names: Set<String>) {
        if names.contains("open"), Set(options.open) != Set(open) { say(open: options.open) }
        if names.contains("chosen"), options.chosen != chosen { choose(options.chosen) }
    }
    private func say(open ids: [String]) { rearrange { open = ids } }

    private func find(_ id: String) -> TreeNode? { nodes.first { $0.id == id } }

    /// Each once: one that is in itself, by whatever way, is never reached, nor one whose parent isn't there.
    private func layOut() {
        let inside = Dictionary(grouping: nodes, by: \.parent)
        var all: [Row] = []
        func add(_ parent: String, _ level: Int) {
            for node in inside[parent] ?? [] {
                let isBranch = inside[node.id] != nil
                all.append(Row(node: node, level: level, isBranch: isBranch))
                if isBranch, open.contains(node.id) { add(node.id, level + 1) }
            }
        }
        add("", 0)
        rows = all
    }

    /// The dial stays with its row.
    private func rearrange(_ change: () -> Void) {
        let before = rows.map(\.node.id)
        change()
        layOut()
        stage?.stops(of: self) { stop in before.indices.contains(stop) ? rows.firstIndex { $0.node.id == before[stop] } : nil }
        changed()
    }

    /// Others, or the same in another order. What is open, what is chosen and where the dial is stay, by the ids.
    public func setNodes(_ nodes: [TreeNode]) {
        rearrange {
            self.nodes = nodes.named
            if find(chosen) == nil { chosen = "" }
        }
    }

    /// Whether one is open.
    public func isOpen(_ id: String) -> Bool { open.contains(id) }
    /// Opens or closes one from code. Doesn't call `onOpen`.
    public func setOpen(_ id: String, _ isOpen: Bool) {
        guard find(id) != nil, isOpen != self.isOpen(id) else { return }
        rearrange { if isOpen { open.append(id) } else { open.removeAll { $0 == id } } }
    }

    /// Chooses one from code, and opens what it is in. Nothing chooses none. Doesn't call `onChange`.
    public func choose(_ id: String) {
        guard id.isEmpty || find(id) != nil else { return }
        chosen = id
        var one = find(id)
        for _ in nodes {            // No further up than there are nodes
            guard let parent = one?.parent, !parent.isEmpty else { break }
            setOpen(parent, true)
            one = find(parent)
        }
        changed()
    }

    private func flip(_ id: String, to isOpen: Bool) {
        guard isOpen != self.isOpen(id) else { return }
        setOpen(id, isOpen)
        edits += 1
        calls.onOpen?(id, isOpen)
    }

    private func pick(_ id: String) {
        guard id != chosen else { return }
        chosen = id
        edits += 1
        changed()
        calls.onChange?(id)
    }

    override var stops: Int { rows.count }
    override func activate(_ stop: Int) {
        guard rows.indices.contains(stop) else { return }
        let row = rows[stop], id = row.node.id
        if row.isBranch { flip(id, to: !isOpen(id)) } else { pick(id) }
    }

    /// The rows that can be picked, by their stops.
    private var leaves: [Int] { rows.indices.filter { !rows[$0].isBranch } }
    private func branchID(_ row: Row) -> String { String((id + "-open-" + row.node.id).prefix(64)) }

    /// A list of what can be picked, and a toggle for each row that has others in it.
    override public var affordances: [Affordance] {
        var list = about(.list)
        if list.label.isEmpty { list.label = ArxWords.tree }
        let leaves = leaves
        list.items = leaves.map { AffordanceItem(id: rows[$0].node.id, label: rows[$0].node.label, chosen: rows[$0].node.id == chosen) }
        list.total = leaves.count
        list.focused = focusedStop.flatMap { leaves.firstIndex(of: $0) }
        return [list] + rows.filter(\.isBranch).map { row in
            var one = about(.toggle)
            (one.id, one.on) = (branchID(row), isOpen(row.node.id))
            one.label = ArxWords.labelAndPart(label: row.node.label, part: ArxWords.partOpen)
            (one.changed, one.now) = (false, "")        // The list says so
            return one
        }
    }

    /// Picks one, or opens or closes one.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard id == self.id else {
            guard let row = rows.first(where: { $0.isBranch && branchID($0) == id }) else { return .unknown }
            return operation.switches(isOpen(row.node.id)) { flip(row.node.id, to: !isOpen(row.node.id)) }
        }
        let leaves = leaves, now = focusedStop.flatMap { leaves.firstIndex(of: $0) }
        return operateSome(operation, places: leaves, now: now, id: { self.rows[$0].node.id }) {
            pick(rows[$0].node.id)
            return .done
        }
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(TreeFace(model: self)) }
}

extension Component {
    /// For a list whose items are some of its stops. `now` is which of them the list says is focused.
    func operateSome(_ operation: ArxOperation, places: [Int], now: Int?, id: (Int) -> String, pick: (Int) -> Outcome) -> Outcome {
        switch operation {
        case .move, .focus:
            var to = -1
            if case .move(let delta) = operation {
                guard !places.isEmpty else { return .noEffect }
                to = clamp(0, (now ?? -1) + clamp(-places.count, delta, places.count), places.count - 1)
            }
            if case .focus(let index) = operation { to = index ?? -1 }
            guard places.indices.contains(to) else { return .badArguments }
            stage?.turn(to: self, stop: places[to])
            changed()
            return .done
        case .select(let option):
            guard !places.isEmpty else { return .noEffect }
            let wanted = option ?? ""
            guard let at = wanted.isEmpty ? now.map({ places[$0] }) : places.first(where: { id($0) == wanted }) else { return .unknownOption }
            return pick(at)
        default:
            return .unsupported
        }
    }
}

// MARK: - Two lists

extension [TransferItem] {
    /// Each with an id of its own, made from its label if it has none.
    var named: [TransferItem] {
        let ids = Words.unique(enumerated().map { Words.item(id: $1.id, label: $1.label, $0) })
        return zip(self, ids).map { item, id in
            var one = item
            one.id = id
            return one
        }
    }
}

/// The model of two lists, and items that go from the one to the other. The dial goes with the item that a person moved, so another press takes it back.
@MainActor @Observable public final class TransferListModel: OptionsComponent<TransferListOptions>, Refusing {
    private var items: [TransferItem]
    /// The ids of those in the second list, in its order.
    public private(set) var chosen: [String]
    /// That no more fit. Nothing once something else happened here.
    public private(set) var refused: Reason?
    private var edits = 0

    /// Makes one.
    public init(_ options: TransferListOptions = TransferListOptions()) {
        let items = options.items.named
        self.items = items
        chosen = Self.kept(options.chosen, of: items)
        super.init(options, id: Arxenal.id(options.id, or: options.label, is: "transfer"), label: options.label, width: options.width)
    }

    /// Each once, and nothing that isn't an item.
    private static func kept(_ ids: [String], of items: [TransferItem]) -> [String] {
        ids.reduce(into: []) { all, id in if !all.contains(id), items.contains(where: { $0.id == id }) { all.append(id) } }
    }

    override func given(_ new: TransferListOptions, before old: TransferListOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        let isSaid = chosen == Self.kept(old.chosen, of: items)
        if new.items != old.items { setItems(new.items) }
        if new.chosen != old.chosen || isSaid && new.items != old.items { setChosen(new.chosen) }
    }
    override var standing: [Double] { [Double(edits)] }
    override func agree(with options: TransferListOptions, on names: Set<String>) {
        if names.contains("chosen"), Self.kept(options.chosen, of: items) != chosen { setChosen(options.chosen) }
    }

    /// Those of the first list.
    var available: [TransferItem] { items.filter { !chosen.contains($0.id) } }
    /// Those of the second.
    var taken: [TransferItem] { chosen.compactMap { id in items.first { $0.id == id } } }
    /// Those of the first list and then those of the second, as the dial goes.
    private var all: [TransferItem] { available + taken }
    var isFull: Bool { options.most > 0 && chosen.count >= options.most }
    func title(second: Bool) -> String {
        let given = second ? options.chosenLabel : options.availableLabel
        return given.isEmpty ? second ? ArxWords.chosen : ArxWords.available : given
    }

    private func rearrange(_ change: () -> Void) {
        let before = all.map(\.id)
        change()
        let now = all.map(\.id)
        stage?.stops(of: self) { stop in before.indices.contains(stop) ? now.firstIndex(of: before[stop]) : nil }
        changed()
    }

    /// Others from code. What isn't an item is left out. Doesn't call `onChange`.
    public func setChosen(_ ids: [String]) {
        forgive()
        rearrange { chosen = Self.kept(ids, of: items) }
    }
    /// Other items. Those that are chosen and still there stay chosen.
    public func setItems(_ items: [TransferItem]) {
        rearrange {
            self.items = items.named
            chosen = Self.kept(chosen, of: self.items)
        }
    }

    private func forgive() { if refused != nil { refused = nil } }

    /// From a person.
    @discardableResult private func move(_ id: String) -> Bool {
        let isTaken = chosen.contains(id)
        guard isTaken || !isFull else {
            refused = Reason("too_many")
            return false
        }
        setChosen(isTaken ? chosen.filter { $0 != id } : chosen + [id])
        edits += 1
        calls.onChange?(chosen)
        return true
    }

    override var stops: Int { items.count }
    override func activate(_ stop: Int) {
        let all = all
        if all.indices.contains(stop) { move(all[stop].id) }
    }
    override func left() { forgive() }
    override func stopReached(_ stop: Int) { forgive() }
    override var endings: [String] { ["", "-available", "-chosen"] }

    private func stops(second: Bool) -> [Int] {
        let first = available.count
        return second ? Array(first..<items.count) : Array(0..<first)
    }

    /// Two lists.
    override public var affordances: [Affordance] {
        [false, true].map { second in
            var one = about(.list)
            one.id += second ? "-chosen" : "-available"
            one.label = label.isEmpty ? title(second: second) : ArxWords.labelAndPart(label: label, part: title(second: second))
            one.items = (second ? taken : available).map { AffordanceItem(id: $0.id, label: $0.label) }
            one.total = one.items.count
            one.focused = focusedStop.flatMap { stops(second: second).firstIndex(of: $0) }
            if !second { (one.changed, one.now) = (false, "") }        // What is chosen is the value
            return one
        }
    }

    /// Moves one to the other list, from the one where it is.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        let second = id == self.id + "-chosen", places = stops(second: second), all = all
        return operateSome(operation, places: places, now: focusedStop.flatMap { places.firstIndex(of: $0) }, id: { all[$0].id }) {
            guard second || !isFull else { return .noEffect }
            move(all[$0].id)
            return .done
        }
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(TransferListFace(model: self)) }
}

// MARK: - Tags

/// The model of short texts that can be added and taken away, each once. Typing goes to the last place, wherever the dial is.
@MainActor @Observable public final class TagFieldModel: FieldModel<TagFieldOptions>, PlainText {
    /// All of them.
    public private(set) var tags: [String]
    /// What is typed for another one.
    private(set) var draft = ""
    let keys = TypingState()

    /// Makes one.
    public init(_ options: TagFieldOptions = TagFieldOptions()) {
        tags = options.tags
        super.init(options, what: "tags")
    }

    override func given(_ new: TagFieldOptions, before old: TagFieldOptions) {
        super.given(new, before: old)
        if new.tags != old.tags { say(new.tags) }
    }
    override func agree(with options: TagFieldOptions, on names: Set<String>) { if names.contains("tags") { say(options.tags) } }

    /// Also those that won't do: then it says why.
    private func say(_ tags: [String]) {
        if tags != self.tags { arrange(tags) }
    }
    @discardableResult override func hold(_ text: String?) -> Bool {
        guard let text, Letters.isText(text) else { return false }
        say(Self.split(text).filter { !$0.isEmpty })
        return true
    }
    override func start(_ options: TagFieldOptions) {}
    override var isEmptyByItself: Bool { true }
    override public var isEmpty: Bool { tags.isEmpty }
    override var canBeUnknown: Bool { false }

    static func split(_ text: String) -> [String] {
        let all = text.split(separator: ",", omittingEmptySubsequences: false).map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
        return all == [""] ? [] : all
    }

    private var longest: Int { options.maxLength > 0 ? options.maxLength : 40 }
    private func problem(_ tags: [String]) -> Reason? {
        var seen: Set<String> = []
        for tag in tags {
            if tag.isEmpty || !Letters.isText(tag) || tag.contains(",") { return Reason("not_text") }
            if Letters.count(tag) > longest { return Reason("too_long") }
            if !seen.insert(Letters.upper(tag)).inserted { return Reason("already_there") }      // Capitals don't make two of them
        }
        return options.most > 0 && tags.count > options.most ? Reason("too_many") : nil
    }
    private func whyNot(_ tags: [String]) -> Reason? { problem(tags) ?? (tags.isEmpty && isRequired ? Reason("required") : nil) }
    override func whyItWont() -> Reason? { whyNot(tags) }
    override public func whyNot(_ text: String) -> Reason? { whyNot(Self.split(text)) }

    /// The same as a text, with commas between them.
    public var text: String { tags.joined(separator: ", ") }
    /// Sets them from code. False, and nothing changed, if they won't do. Doesn't call `onChange`.
    @discardableResult public func setTags(_ tags: [String]) -> Bool {
        guard whyNot(tags) == nil else { return false }
        arrange(tags)
        return true
    }

    private var ids: [String] { Words.unique(tags.enumerated().map { Words.item(id: "", label: $1, $0) }) }

    /// The dial stays on its tag, or on the place for another one.
    private func arrange(_ new: [String]) {
        let before = ids
        tags = new
        let now = ids
        stage?.stops(of: self) { stop in before.indices.contains(stop) ? now.firstIndex(of: before[stop]) : now.count }
        changed()
    }

    /// From a person. The last one of a field that has to have one goes all the same: it says so then.
    @discardableResult private func put(_ new: [String]) -> Bool {
        if let why = problem(new) {
            refuse(why)
            return false
        }
        edit { arrange(new) }
        return true
    }

    override var written: String { text }
    override func put(_ text: String) -> Bool { setTags(Self.split(text)) }
    override func tell() { calls.onChange?(tags) }

    private var trimmed: String { draft.trimmingCharacters(in: .whitespacesAndNewlines) }
    private func addDraft() {
        guard put(tags + [trimmed]) else { return }
        draft = ""
        stage?.focus(self, stop: partCount - 1)
    }
    private func takeAway(_ index: Int) {
        var rest = tags
        rest.remove(at: index)
        put(rest)
    }

    override var partCount: Int { tags.count + 1 }
    override var holds: Bool { false }
    override func partName(_ part: Int) -> String { ArxWords.part(n: String(part + 1)) }
    override func activate(_ stop: Int) {
        if tags.indices.contains(stop) {
            takeAway(stop)
        } else if !draft.isEmpty {
            addDraft()
        } else if !isTyping {
            if options.most > 0, tags.count >= options.most { refuse(Reason("too_many")) } else { startTyping(caret: 0) }
        }
    }
    override var note: String { options.most > 0 ? ArxWords.digitsOf(n: String(tags.count), all: String(options.most)) : "" }
    override var hasNote: Bool { true }
    override var endings: [String] { ["", "-add", "-remove", "-tags"] }

    // MARK: A real keyboard

    /// Types a letter for another tag. A comma adds what was typed.
    override public func enter(_ letter: String) {
        guard canType, !letter.isEmpty else { return }
        forgive()
        stage?.focus(self, stop: partCount - 1)
        if letter == "," { if !trimmed.isEmpty { addDraft() } } else if Letters.isText(letter) { draft += letter }
    }
    /// Takes away the last letter that was typed, or else the last tag.
    override public func erase() {
        guard canType else { return }
        forgive()
        if !draft.isEmpty {
            draft = Letters.removing(at: Letters.count(draft) - 1, from: draft)
        } else if !tags.isEmpty {
            takeAway(tags.count - 1)
            stage?.focus(self, stop: partCount - 1)
        }
    }
    /// Adds all that is in a text, with commas between them, or none of it. Then ``refused`` says why.
    override public func paste(_ text: String) {
        let text = text.trimmingCharacters(in: .whitespacesAndNewlines)
        if canType, !text.isEmpty { put(tags + Self.split(text)) }
    }

    // MARK: Typing with a keyboard on the screen

    var typed: String { draft }
    var typedText: String { draft }
    var typedName: String { label }
    var heardHint: String { "" }
    var heardName: String { ArxWords.labelAndPart(label: called, part: ArxWords.partAdd) }
    var typedNote: String { refused?.words ?? (draft.isEmpty ? "" : problem(tags + [trimmed])?.words ?? "") }
    var isTypedFine: Bool { draft.isEmpty || problem(tags + [trimmed]) == nil }
    var typedLayout: KeyLayout { .text }
    func takeKey(_ key: String, caret: inout Int) {
        forgive()
        caret = clamp(0, caret, Letters.count(draft))
        if key == "delete" {
            guard caret > 0 else { return }
            caret -= 1
            draft = Letters.removing(at: caret, from: draft)
        } else if Letters.isText(key), key != ",", Letters.count(draft) < longest {
            draft = Letters.inserting(key, in: draft, at: caret)
            caret += 1
        }
    }
    func takeTyped(_ text: String) -> Bool {
        let tag = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard tag.isEmpty || problem(tags + [tag]) == nil else { return false }
        draft = text
        return true
    }
    func pasteTyped(_ text: String, caret: inout Int) -> Bool {
        guard takeTyped(Letters.inserting(text.trimmingCharacters(in: .whitespacesAndNewlines), in: draft, at: caret)) else {
            refuse(problem(tags + Self.split(text)) ?? Reason("not_text"))
            return false
        }
        forgive()
        caret = Letters.count(draft)
        return true
    }
    /// A comma adds what is before it, however it came.
    func typedAll(_ text: String) {
        forgive()
        guard text.contains(",") else {
            guard Letters.count(text) <= longest else { return refuse(Reason("too_long")) }
            return draft = Letters.onlyText(text)
        }
        var all = Self.split(text)
        let rest = all.popLast() ?? "", new = all.filter { !$0.isEmpty }
        if new.isEmpty || put(tags + new) { draft = rest }
    }
    func typingDone() { if !trimmed.isEmpty { addDraft() } else { draft = "" } }

    // MARK: For others

    private func part(_ kind: AffordanceKind, _ ending: String, _ word: String) -> Affordance {
        var one = about(kind)
        one.id += ending
        one.label = ArxWords.labelAndPart(label: called, part: word)
        (one.changed, one.now) = (false, "")        // The first says so
        return one
    }

    /// An action with all of them, one that adds one, and one that takes one away, with the list that this comes from.
    override public var affordances: [Affordance] {
        var all = super.affordances + [part(.action, "-add", ArxWords.partAdd)]
        guard !tags.isEmpty else { return all }
        var remove = part(.action, "-remove", ArxWords.partRemove), list = part(.list, "-tags", ArxWords.partTags)
        remove.chooseFrom = id + "-tags"
        list.items = zip(ids, tags).map { AffordanceItem(id: $0, label: $1) }
        list.total = tags.count
        all += [remove, list]
        return all
    }

    /// Sets all of them, adds one or takes one away.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard id != self.id else {
            if case .invoke(let option) = operation, (option ?? "").isEmpty {
                stage?.turn(to: self, stop: partCount - 1)
                return .done
            }
            return super.operate(id, operation)
        }
        guard case .invoke(let given) = operation, id != self.id + "-tags" else { return .unsupported }
        let option = given ?? ""
        if id == self.id + "-add" { return put(checked: tags + [option.trimmingCharacters(in: .whitespacesAndNewlines)]) }
        guard !option.isEmpty else { return .badArguments }
        guard let index = ids.firstIndex(of: option) else { return .unknownOption }
        takeAway(index)
        return .done
    }

    /// From another program, which gets the answer. Nobody here did anything wrong.
    private func put(checked new: [String]) -> Outcome { problem(new) == nil && put(new) ? .done : .badArguments }

    override func view(_ content: AnyView?) -> AnyView { AnyView(TagFieldFace(model: self)) }
}

// MARK: - A select that is searched

/// The model of a select whose list gets shorter as somebody types.
@MainActor @Observable public final class ComboBoxModel: OpeningModel<ComboBoxOptions> {
    /// The index of the chosen one. -1 for none.
    public private(set) var chosen = -1
    /// What there is to choose from.
    private(set) var choices: [Choice] = []
    /// What was said to be chosen before there was anything to choose from.
    @ObservationIgnored private var waits: Int?

    /// Makes one.
    public init(_ options: ComboBoxOptions = ComboBoxOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
        choices = options.choices.named
        start(at: options.chosen)
    }

    private func start(at index: Int) {
        chosen = choices.indices.contains(index) ? index : -1
        waits = choices.isEmpty && index >= 0 ? index : nil
    }

    override var standing: [Double] { [Double(chosen)] }
    override func agree(with options: ComboBoxOptions, on names: Set<String>) { choose(options.chosen) }
    override func given(_ new: ComboBoxOptions, before old: ComboBoxOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.choices != old.choices { arrange(new.choices) }
        if new.chosen != old.chosen { choose(new.chosen) }
    }

    private func arrange(_ new: [Choice]) {
        let before = choices
        choices = new.named
        if let waits, before.isEmpty { start(at: waits) } else { chosen = choices.moved(from: before, chosen) ?? -1 }
    }
    /// Others, or the same in another order. What is chosen stays, by its id. Doesn't call `onChange`.
    public func setChoices(_ choices: [Choice]) {
        arrange(choices)
        changed()
        refill()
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
        return ListItem(id: choices[index].id, label: choices[index].label, icon: choices[index].icon)
    }
    override func picked(_ index: Int) {
        guard index != chosen, choices.indices.contains(index) else { return }
        choose(index)
        calls.onChange?(index)
    }

    /// The field says what it is for.
    override var listTitle: String { "" }
    override func fill(_ chooser: ChooserModel) {
        guard let list = chooser.children.first as? ListModel else { return }
        chooser.add(SearchFieldModel(SearchFieldOptions(
            id: id + "-find", placeholder: label.isEmpty ? ArxWords.search : label, list: list, width: .natural,
            onDone: { [weak list] _ in if let list, list.count == 1 { _ = list.nextPart() } }         // Picks it
        )))
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(ComboBoxFace(model: self)) }
}

// MARK: - A number in a unit

extension StepperOptions {
    /// Its ends. What isn't a number is what it would be without one.
    var least: Double { min.isFinite ? min : 0 }
    var most: Double { Swift.max(least, max.isFinite ? max : Swift.max(least, 100)) }
}

/// The model of a number between a minus and a plus, in a unit that can be changed. Another unit leaves the value as it is.
@MainActor @Observable public final class StepperModel: OptionsComponent<StepperOptions> {
    /// The value in the first unit. The lowest one while nobody knows it.
    public private(set) var value: Double
    /// Whether anybody knows the value. If not it is no 0: it can be set, and one step more says nothing. Its unit can still be another one.
    public private(set) var isKnown: Bool
    private(set) var units: [ArxUnit]
    private(set) var at: Int
    /// The dial changes the unit.
    private(set) var isOnUnit = false

    /// Makes one.
    public init(_ options: StepperOptions = StepperOptions()) {
        let units = Self.named(options.units)
        self.units = units
        at = units.firstIndex { $0.id == options.unit } ?? 0
        (value, isKnown) = (Self.kept(options.value ?? .nan, options), options.value?.isFinite == true)
        super.init(options, id: options.id, label: options.label, width: options.width)
    }

    private static func named(_ units: [ArxUnit]) -> [ArxUnit] {
        zip(units, Words.unique(units.enumerated().map { Words.item(id: $1.id, label: $1.label, $0) })).map { unit, id in
            var one = unit
            one.id = id
            return one
        }
    }
    private static func kept(_ value: Double, _ options: StepperOptions) -> Double { value.isFinite ? clamp(options.least, value, max(options.least, options.most)) : options.least }

    override func given(_ new: StepperOptions, before old: StepperOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        let isUnitSaid = at == units.firstIndex { $0.id == old.unit } ?? 0
        if new.units != old.units {         // It stays on its unit, by the id
            let now = unit
            units = Self.named(new.units)
            at = units.firstIndex { $0.id == now } ?? 0
        }
        let isSaid = isKnown && old.value.map { value == Self.kept($0, old) } ?? false, hasOtherEnds = new.least != old.least || new.most != old.most
        value = isKnown ? Self.kept(value, new) : new.least
        if new.value != old.value || isSaid && hasOtherEnds { say(new.value) }
        if new.unit != old.unit || isUnitSaid && new.units != old.units { setUnit(new.unit) }
    }
    override func begin(with options: StepperOptions, without gone: Set<String>) { if gone.contains("unit"), let first = units.first { setUnit(first.id) } }
    override var standing: [Double] { (isKnown ? [value] : []) + [Double(at)] }
    override func agree(with options: StepperOptions, on names: Set<String>) {
        if names.contains("value") { say(options.value) }
        if names.contains("unit") { setUnit(options.unit) }
    }

    private var unitNow: ArxUnit { units.indices.contains(at) ? units[at] : ArxUnit() }
    private var conversion: Conversion { Conversion(factor: unitNow.factor, offset: unitNow.offset) }
    var step: Double { unitNow.step > 0 && unitNow.step.isFinite ? unitNow.step : options.step > 0 && options.step.isFinite ? options.step : 1 }

    /// The value in the unit that is shown.
    public var shown: Double { conversion.fromBase(value) }
    /// The id of the unit that is shown.
    public var unit: String { unitNow.id }
    var words: String { isKnown ? Words.number(shown, step: step) : unknownText }
    /// The same to hear, with its unit.
    var spoken: String { isKnown ? words + Words.after(unit: unitLabel) : ArxWords.notKnown }
    var unitLabel: String { unitNow.label }
    var canChangeUnit: Bool { units.count > 1 }

    /// Sets it from code, in the first unit. Doesn't call `onChange`.
    public func setValue(_ value: Double) {
        guard value.isFinite else { return }        // What isn't a number changes nothing
        let value = Self.kept(value, options)
        guard value != self.value || !isKnown else { return }
        (self.value, isKnown) = (value, true)
        changed()
    }
    /// Nobody knows the value any more. Doesn't call `onChange`.
    public func setUnknown() {
        guard isKnown else { return }
        (value, isKnown) = (options.least, false)
        changed()
    }
    /// What the app says that it is, or that nobody knows it.
    private func say(_ value: Double?) { if let value { setValue(value) } else { setUnknown() } }
    /// Whether the controls of others have to reach the value first.
    public var mustReach: Bool { options.mustReach }
    /// The same from now on.
    public func setMustReach(_ must: Bool) {
        guard must != options.mustReach else { return }
        options.mustReach = must
        changed()
    }
    /// While nobody knows the value: that. Otherwise nothing, as the platform says the value itself.
    override public var reads: String { isKnown ? "" : Words.named(label, ArxWords.notKnown) }
    /// Shows another unit. False if there is none with this id. Doesn't call `onChange`.
    @discardableResult public func setUnit(_ id: String) -> Bool {
        guard let index = units.firstIndex(where: { $0.id == id }) else { return false }
        if index != at {
            at = index
            changed()
        }
        return true
    }

    /// From a person, in the unit that is shown.
    @discardableResult private func put(_ shown: Double) -> Bool {
        let before = isKnown ? value : nil
        setValue(conversion.toBase(shown))
        guard isKnown, value != before else { return false }
        calls.onChange?(value, unit)
        return true
    }
    @discardableResult func nudge(_ steps: Int) -> Bool { steps != 0 && isKnown && put(Conversion.stepped(shown, step: step, by: clamp(-1_000_000, steps, 1_000_000))) }
    func show(unit index: Int) {
        guard units.indices.contains(index), index != at else { return }
        setUnit(units[index].id)
        calls.onChange?(isKnown ? value : nil, unit)
    }
    func nextUnit() { show(unit: around(at + 1, units.count)) }

    override var stops: Int { 1 }
    override var holds: Bool { true }
    override var growsUpward: Bool { true }
    override func turned(_ steps: Int) { if isOnUnit { show(unit: ArxenalMath.turned(at, by: steps, of: units.count)) } else { nudge(steps) } }
    override func taken() { if isOnUnit { isOnUnit = false } }
    override var hasSeveralParts: Bool { canChangeUnit }
    override func nextPart() -> Bool {
        guard !isOnUnit, canChangeUnit else { return false }
        isOnUnit = true
        return true
    }
    override var endings: [String] { ["", "-unit"] }

    /// A range in the unit that is shown, and a choice of the units if there are several.
    override public var affordances: [Affordance] {
        var one = about(.range)
        let ends = [options.least, options.most].map(conversion.fromBase)
        (one.min, one.max) = (min(ends[0], ends[1]), max(ends[0], ends[1]))         // A unit may count the other way
        // Converted numbers are a little beside what they stand for
        one.value = clamp(one.min, unitNow.factor == 1 && unitNow.offset == 0 ? shown : tidy((shown / step * 1000).rounded() * step / 1000), one.max)
        (one.step, one.unit, one.isKnown, one.mustReach) = (step, unitLabel, isKnown, options.mustReach)
        guard canChangeUnit else { return [one] }
        var list = about(.list)
        list.id += "-unit"
        list.label = label.isEmpty ? ArxWords.unit : ArxWords.labelAndPart(label: label, part: ArxWords.partUnit)
        (list.changed, list.now) = (false, "")      // It is only how the value is shown
        list.items = units.enumerated().map { AffordanceItem(id: $1.id, label: $1.label, chosen: $0 == at) }
        (list.total, list.focused) = (units.count, at)
        list.sets()
        return [one, list]
    }

    /// Sets or nudges it, or shows another unit.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard id == self.id + "-unit" else {
            switch operation {
            case .nudge(let delta): return nudge(delta) ? .done : .noEffect
            case .write: return .badArguments
            case .set(let wanted):
                guard wanted.isFinite else { return .badArguments }
                put(Conversion.stepped(Conversion.stepped(wanted, step: step, by: 0), step: step / 1000, by: 0))
                return .done
            default: return .unsupported
            }
        }
        switch operation {
        case .move(let delta): show(unit: clamp(0, at + clamp(-units.count, delta, units.count), units.count - 1))
        case .focus(let index):
            guard let index, units.indices.contains(index) else { return .badArguments }
            show(unit: index)
        case .select(let option):
            guard let option, !option.isEmpty else { return .done }
            guard let index = units.firstIndex(where: { $0.id == option }) else { return .unknownOption }
            show(unit: index)
        default: return .unsupported
        }
        return .done
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(StepperFace(model: self)) }
}

// MARK: - A code to get in

/// What was entered, which nothing that prints or looks into things shows, nor how much of it there is.
struct Hidden: CustomStringConvertible, CustomDebugStringConvertible, CustomReflectable {
    private(set) var digits = ""
    var count: Int { digits.count }
    mutating func add(_ digit: String) { digits += digit }
    mutating func removeLast() { _ = digits.popLast() }
    mutating func clear() { digits = "" }

    var description: String { "" }
    var debugDescription: String { "" }
    var customMirror: Mirror { Mirror(self, children: []) }
}

/// The model of a code to get in, with tries that are counted. Others hear that it is there and whether it is locked, and can't type.
@MainActor @Observable public final class PinPadModel: OptionsComponent<PinPadOptions>, PadDrawing {
    private var entered = Hidden()
    private(set) var isWrong = false
    private(set) var shakes = 0
    private var wrongOnes = 0

    /// Makes one.
    public init(_ options: PinPadOptions = PinPadOptions()) { super.init(options, id: Arxenal.id(options.id, or: options.label, is: "pin"), label: options.label) }

    override func given(_ new: PinPadOptions, before old: PinPadOptions) {
        relabel(new.label, before: old.label)
        if new.digits != old.digits { clear() }
    }

    var digits: Int { clamp(1, options.digits, 12) }
    private var tries: Int { max(0, options.tries) }
    private func clear() { entered.clear() }

    /// The app says that the code was wrong: it starts over, and one try is gone.
    public func wrong() {
        guard !isLocked else { return }
        if tries > 0 { wrongOnes += 1 }
        clear()
        isWrong = true
        shakes += 1
        changed()
        if isLocked { calls.onLocked?() }
    }
    /// The app says that it was right. All tries are there again.
    public func right() {
        wrongOnes = 0
        isWrong = false
        clear()
        changed()
    }
    /// The same, for when it is locked.
    public func unlock() { right() }
    /// Whether it is locked. Only the app unlocks it, and no time does.
    public var isLocked: Bool { tries > 0 && wrongOnes >= tries }
    /// How many tries there are, or -1 for any number.
    public var triesLeft: Int { tries > 0 ? max(0, tries - wrongOnes) : -1 }

    // What is drawn
    var padLabel: String { label.isEmpty ? ArxWords.pin : label }
    var hidesCount: Bool { true }
    func shown(_ index: Int) -> PadDigit { index < entered.count ? .dot : .empty }
    var enteredCount: Int { entered.count }
    var places: Int { digits }
    var hasDone: Bool { false }
    var says: String { isLocked ? Reason.words("locked") : wrongOnes > 0 && tries > 0 ? ArxWords.triesLeft(n: String(triesLeft)) : "" }
    var isPadLocked: Bool { isLocked }

    override var stops: Int { 11 }
    override func activate(_ stop: Int) {
        guard !isLocked, stop >= 0, stop < stops else { return }
        let key = key(stop)
        isWrong = false
        guard key != "delete" else { return entered.removeLast() }
        entered.add(key)
        guard entered.count >= digits else { return }
        let all = entered.digits
        calls.onDone?(all)
        if entered.digits == all { clear() }
    }

    /// An action that only leads there.
    override public var affordances: [Affordance] {
        var one = about(.action)
        one.label = padLabel
        if isLocked, one.enabled { (one.enabled, one.whyDisabled) = (false, Reason.words("locked")) }
        return [one]
    }
    /// Moves the focus to it. Others can lead somebody there, and that is all.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard case .invoke(let option) = operation else { return .unsupported }
        guard (option ?? "").isEmpty else { return .badArguments }
        stage?.turn(to: self)
        return .done
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(KeypadFace(model: self)) }
}
