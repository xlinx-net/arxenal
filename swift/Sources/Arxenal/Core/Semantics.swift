import Foundation
import ArxenalMath

/// What kind of thing an affordance is, in the words of xlinx's affordance documents.
public enum AffordanceKind: String, Hashable, Sendable {
    /// Something to do once.
    case action
    /// On or off.
    case toggle
    /// A number between two others.
    case range
    /// Things to move through and pick from.
    case list
    /// Several things of which one is what is set, all of them there: a wave, a mode, the unit of a number.
    case choice
    /// A value to look at. Nobody can do anything with it, and the dial passes it by.
    case reading
}

/// What a person has to do for something that can't be undone.
public enum ConfirmKind: String, Hashable, Sendable {
    /// Hold it until it is full.
    case hold
    /// Slide it all the way.
    case slide
    /// Read a text first.
    case read
}

/// One thing in a list that is offered.
public struct AffordanceItem: Hashable, Sendable {
    /// Its id in the list.
    public var id: String
    /// Its words.
    public var label: String
    /// Whether it is the chosen one. Not the same as focused.
    public var chosen: Bool

    /// Makes one.
    public init(id: String, label: String, chosen: Bool = false) {
        self.id = id
        self.label = label
        self.chosen = chosen
    }
}

/// One thing that can be done on the screen, as plain data, so that something else can offer the same.
public struct Affordance: Hashable, Sendable, Identifiable {
    /// Letters, digits, - and _. Unique among those on the screen.
    public var id: String
    /// What it is called.
    public var label: String
    /// What kind of thing it is.
    public var kind: AffordanceKind
    /// Whether it can be used now.
    public var enabled = true
    /// Why it can't be used, in words for a person, if anybody said so.
    public var whyDisabled = ""
    /// A field: it has to have something in it.
    public var required = false
    /// Something with a value: what it is set to wasn't sent yet.
    public var changed = false
    /// A field: why it won't do as it is.
    public var whyNot: Reason?
    /// Something with a value: what it is elsewhere by now, if that is something else. Never of a secret.
    public var now = ""
    /// Action: it can't be undone, and this is what a person does for it. Then only ``ArxOperation/confirm`` does it, with the key of what was seen.
    public var confirm: ConfirmKind?
    /// Action: all of what somebody has to have read before it is confirmed.
    public var readFirst = ""
    /// The one a plain press should do, if there is one.
    public var primary = false
    /// Action: the list its option comes from, or empty.
    public var chooseFrom = ""
    /// The id of the component that this is a part of, if that offers several things: a pad's switch and its amount, the stages of an envelope, the parts of a strip. Whoever
    /// sees the same one on several knows that they are one thing. It isn't a section of a page. Empty where a component offers only this.
    public var together = ""
    /// It waits to be given a control somewhere else.
    public var learning = false
    /// Which control it was given, in the app's words.
    public var assigned = ""
    /// Toggle and range: it is of the moment, such as how far a song is. Who keeps how a page is leaves it out.
    public var passing = false
    /// Toggle: whether it is on. False as well while nobody knows it.
    public var on = false
    /// Toggle: what it is put back to, if anybody said that.
    public var standardOn: Bool?
    /// Choice: the id of what it is put back to. Empty if nobody said that.
    public var standardItem = ""
    /// Toggle, and an action that is pressed for as long as a hand is on it: somebody has it in the hand now.
    public var held = false
    /// Range: where it is. The lowest value while nobody knows it. Reading: the number.
    public var value = 0.0
    /// Reading: what stands in place of the number, such as "Open".
    public var text = ""
    /// Range, toggle and reading: whether anybody knows it. If not the value is null in the document, and a toggle has no `on` there. A range and a toggle can be set, by who says to what. Nothing says what one step more
    /// would be, or the other way.
    public var isKnown = true
    /// Range: a jump would do harm, so every control with a place of its own has to reach the value before it changes it, also that of somebody else. The document has it as `takes_hold`.
    public var mustReach = false
    /// Range: its lower end.
    public var min = 0.0
    /// Range: its upper end.
    public var max = 100.0
    /// Range: how far a step goes. With a scale it says nothing.
    public var step = 1.0
    /// Range and reading: what it counts.
    public var unit = ""
    /// Range: what is written in place of the number and its unit. Nothing: whoever draws it writes the number. Empty: the app has words for it and none for this value, so nobody writes a number.
    public var says: String?
    /// Range: what it is put back to.
    public var standard: Double?
    /// Range with a scale: how many whole steps go all the way.
    public var steps: Int?
    /// Range with a scale: the step that it is on, from 0.
    public var at: Int?
    /// Range with a scale: the step of what it is put back to.
    public var standardAt: Int?
    /// Range with a scale: which values its steps have.
    public var scale: RangeScale?
    /// Range: values that matter. A dial stops on them.
    public var marks: [Way.Mark] = []
    /// Range: it goes back when a hand lets go of it.
    public var sprung = false
    /// Range: where the control in the hand stands, while that is somewhere else than the value.
    public var control: Double?
    /// List: all of them, or a part around the focus. Choice: always all of them.
    public var items: [AffordanceItem] = []
    /// List: where the first of `items` is in the whole list.
    public var itemsStart = 0
    /// List: the focused one, in the whole list.
    public var focused: Int?
    /// List: how many there are.
    public var total = 0

    /// Makes one. The rest is set after that.
    public init(id: String, label: String, kind: AffordanceKind) {
        self.id = id
        self.label = label
        self.kind = kind
    }

    /// One of its items is what is set. Where all of them are there to be said, it is a choice, and else it stays a list.
    mutating func sets(standard: String = "") {
        guard kind == .list, (1...Self.mostChoices).contains(total), items.count == total else { return }
        kind = .choice
        if items.contains(where: { $0.id == standard }) { standardItem = standard }
    }

    /// How many things a choice can have at most. With more it is a list.
    static let mostChoices = 256

    /// Fills in the items that there is room for: a hundred around the focused one. If one of them is what is set, others have all of them, or it is no choice.
    mutating func window(count: Int, now: Int, isSet: Bool = false, _ item: (Int) -> AffordanceItem) {
        let hasAll = isSet && count <= Self.mostChoices, from = hasAll ? 0 : Swift.max(0, now - 50)
        items = (from..<(hasAll ? count : Swift.max(from, Swift.min(count, from + ArxCatalogue.Most.list)))).map(item)
        itemsStart = from
        focused = count > 0 ? now : nil
        total = count
    }
}

/// What can be asked of an affordance.
public enum ArxOperation: Hashable, Sendable {
    /// Action: do it, with an option if it has a list to choose from, or with a text for a field.
    case invoke(option: String? = nil)
    /// Toggle and range: this value. A toggle is 0 or 1, and nothing else.
    case set(Double)
    /// Range with a scale: this step, from 0.
    case go(to: Int)
    /// Field: this text, all of it. The empty one is that there is none, where there may be none. It is the `set` with an `option` of the catalogue.
    case write(String)
    /// Toggle: what it should be. Without that it is refused, as nobody could say what comes of it when it arrives late.
    case flip(on: Bool? = nil)
    /// Range: so many steps.
    case nudge(Int)
    /// List and choice: so many items.
    case move(Int)
    /// List and choice: pick this one, or the focused one.
    case select(option: String? = nil)
    /// Choice: this one. Something of the app's own hears of it as a ``select(option:)``.
    case choose(String)
    /// List: go to this index. Action with a list: someone starts choosing.
    case focus(Int? = nil)
    /// Undoes focus.
    case blur
    /// Action that asks for it: a person meant it. It needs the key of what they saw.
    case confirm
}

extension ArxOperation {
    /// Reads one from data. Nothing if what belongs to it is missing or isn't what it should be. `kind` is that of what it is for.
    init?(_ data: ArxValue, for kind: AffordanceKind?) {
        /// Nothing at all is fine, and a value of the wrong type isn't.
        func whole(_ name: String) -> Int? { data[name]?.number.flatMap { Int32(exactly: $0) }.map(Int.init) }
        func isMissing(_ name: String) -> Bool { data[name] == nil || data[name] == .null }
        guard isMissing("option") || data["option"]?.text != nil else { return nil }
        let option = data["option"]?.text
        switch data["op"]?.text {
        case "invoke": self = .invoke(option: option)
        case "set":
            guard isMissing("value") || data["value"]?.number != nil, isMissing("at") || whole("at") != nil else { return nil }
            if let option {
                self = .write(option)
            } else if let at = whole("at") {
                guard isMissing("value"), kind != nil, kind != .action else { return nil }      // Nobody could say which of them counts, and an action has no steps at all
                self = .go(to: at)
            } else if let value = data["value"]?.number {
                self = .set(value)
            } else if isMissing("value"), kind == .action {
                self = .set(0)          // Nothing was said, and that isn't none: a field refuses it, and for no other action there is a value
            } else {
                return nil
            }
        case "flip":
            if case .bool(let on) = data["on"] { self = .flip(on: on) } else { self = .flip() }
        case "nudge", "move":
            guard let delta = whole("delta") else { return nil }
            self = data["op"] == "nudge" ? .nudge(delta) : .move(delta)
        case "select": self = .select(option: option)
        case "choose":
            guard let option, !option.isEmpty else { return nil }
            self = .choose(option)
        case "focus":
            guard isMissing("index") || whole("index") != nil else { return nil }
            self = .focus(whole("index"))
        case "blur": self = .blur
        case "confirm":
            guard (option ?? "").isEmpty else { return nil }
            self = .confirm
        default: return nil
        }
    }
}

/// What came of an operation.
public enum Outcome: Hashable, Sendable {
    /// It was done.
    case done
    /// Not something this kind does.
    case unsupported
    /// No such affordance on the screen.
    case unknown
    /// Something is wrong with the value or the index.
    case badArguments
    /// The list has no such option.
    case unknownOption
    /// It is disabled or busy, or already at its end.
    case noEffect
    /// It was meant for a page, something open or a row that isn't there any more.
    case stale

    /// As the catalogue names it.
    public var name: String { errorKey.map { String($0.dropFirst(3)) } ?? "done" }

    /// As xlinx names it, or nothing if it was done.
    public var errorKey: String? {
        switch self {
        case .done: nil
        case .unsupported: "op.unsupported"
        case .unknown: "op.unknown_affordance"
        case .badArguments: "op.bad_args"
        case .unknownOption: "op.unknown_option"
        case .noEffect: "op.no_effect"
        case .stale: "op.stale_context"
        }
    }
}

/// What came of an operation, and where it led on a range: so a dial somewhere else can stop on a mark by itself.
public struct Answer: Hashable, Sendable {
    /// What came of it.
    public var outcome: Outcome
    /// The step that a range with a scale is on now.
    public var at: Int?
    /// The mark that it is on now, if it is on one.
    public var mark: Way.Mark?
}

/// Something that offers affordances. Components do; an app can add its own.
@MainActor public protocol AffordanceSource: AnyObject {
    /// What it offers now.
    var affordances: [Affordance] { get }
    /// Uses one of them.
    func operate(_ id: String, _ operation: ArxOperation) -> Outcome
}

/// Something open over the rest, such as a dialog.
public struct AffordanceContext: Hashable, Sendable {
    /// What it is.
    public var id: String
    /// This appearance of it, as the document has it: another page or another dialog has another key. Give it back to
    /// ``Registry/operate(_:_:in:)`` to say what you saw.
    public var key: String
    /// The affordance that opened it for its own use, or empty.
    public var owner: String
}

/// Says what is on a stage, and lets others use it.
@MainActor public final class Registry {
    weak var stage: Stage?
    private var others: [any AffordanceSource] = []
    private var told: (@MainActor () -> Void)?
    private var telling = false

    /// Rises with every change.
    public private(set) var seq = 0
    /// The action someone is choosing for, or empty.
    public var entered: String {
        list().contains { $0.id == chooses && $0.enabled && !$0.chooseFrom.isEmpty } ? chooses : ""
    }
    private var chooses = ""
    /// Differs with every start of the app, so that the contexts of two starts can't be mixed up. It is in their keys.
    public var boot = "" {
        didSet { if boot != oldValue { changed() } }
    }

    /// Someone was choosing in something that has another key by now.
    func renewed(_ one: Component?) {
        if one == nil || one.map({ Words.fitted($0.id) }) == chooses { chooses = "" }
    }

    /// The id that leaves what is open. No component gets it.
    static let back = "back"

    /// Adds something of the app's own that isn't a component. It is offered while nothing covers the screen.
    public func add(_ source: any AffordanceSource) {
        others.append(source)
        changed()
    }

    /// Takes it away again.
    public func remove(_ source: any AffordanceSource) {
        others.removeAll { $0 === source }
        changed()
    }

    /// Sets what is called soon after something changed, once for many changes together.
    public func onChange(_ told: (@MainActor () -> Void)?) {
        self.told = told
    }

    /// Everything that is open, from the bottom.
    public var contexts: [AffordanceContext] {
        stage?.scopes.map { AffordanceContext(id: Words.fitted($0.id), key: "\(Words.fitted($0.id))#\(boot.isEmpty ? "" : boot + ".")\($0.key)", owner: Words.fitted($0.owner)) } ?? []
    }

    /// The key of the context whose affordances are offered now. Whoever makes an operation for one of them says it.
    public var key: String { contexts.indices.contains(top) ? contexts[top].key : "" }

    /// What is offered belongs to the topmost context that nothing else opened for itself.
    private var top: Int { stage?.scopes.lastIndex { $0.owner.isEmpty } ?? 0 }

    private var sources: [any AffordanceSource] {
        guard let stage else { return [] }
        return stage.offered(in: top) + (top == 0 ? others : [])
    }

    /// What can be used now. What a dialog covers isn't offered.
    public func list() -> [Affordance] {
        let canLeave = stage?.canLeave ?? false
        var ids: Set<String> = canLeave ? [Self.back] : []
        // An app's own source can have an id that is taken. The first one is the one that is used
        var found = sources.flatMap { ($0 as? Component)?.offered ?? $0.affordances }.map(Self.named).filter { ids.insert($0.id).inserted }
        if canLeave { found.append(Affordance(id: Self.back, label: ArxWords.back, kind: .action)) }
        return found
    }

    /// Who hears of it has nothing else to go by than its label and its id: neither is ever empty, or too long.
    private static func named(_ one: Affordance) -> Affordance {
        var one = one
        one.id = Words.fitted(one.id)
        one.chooseFrom = Words.fitted(one.chooseFrom)
        one.together = Words.fitted(one.together)
        if one.label.isEmpty { one.label = nameless(one.kind) }
        return one
    }

    /// What something is called that nobody gave a name, by what it is to others. No id is made from it.
    static func nameless(_ kind: AffordanceKind) -> String {
        switch kind {
        case .action: ArxWords.button
        case .toggle: ArxWords.switch
        case .range, .reading: ArxWords.value
        case .list, .choice: ArxWords.choices
        }
    }

    /// Uses something by its id, and says where that led on a range. See ``operate(_:_:in:)``.
    @discardableResult public func answer(_ id: String, _ operation: ArxOperation, in key: String? = nil) -> Answer { led(id, operate(id, operation, in: key), operation) }

    /// The same for an operation as another program says it.
    @discardableResult public func answer(_ data: ArxValue) -> Answer {
        led(data["id"]?.text ?? "", operate(data), data["op"] == "nudge" ? .nudge(1) : data["op"] == "set" ? .set(0) : .blur)
    }

    private func led(_ id: String, _ outcome: Outcome, _ operation: ArxOperation) -> Answer {
        switch operation {
        case .nudge, .set, .go: break
        default: return Answer(outcome: outcome)
        }
        guard outcome == .done, let one = list().first(where: { $0.id == Words.fitted(id) }), one.kind == .range, one.isKnown else { return Answer(outcome: outcome) }
        return Answer(outcome: outcome, at: one.at, mark: one.marks.first { mark in one.at.map { $0 == mark.at } ?? (abs(mark.value - one.value) <= one.step * 1e-3) })
    }

    /// Uses something by its id.
    ///
    /// - Parameters:
    ///   - id: The id of the affordance.
    ///   - operation: What to do with it.
    ///   - key: The key of the context that it was seen in, from ``contexts`` or the document. If another one is offered by
    ///     now, nothing is done. Without it, whatever has this id now is used.
    @discardableResult public func operate(_ id: String, _ operation: ArxOperation, in key: String? = nil) -> Outcome {
        switch find(id, in: key) {
        case .refused(let outcome): return outcome
        case .back: return leave(operation, in: key)            // As every other action: what an operation can't do without comes first
        case .found(let source, let one):
            if operation == .blur { return one.chooseFrom.isEmpty ? .done : enter("") }     // Also when it was disabled meanwhile
            guard one.enabled else { return .noEffect }
            if operation == .confirm {
                guard key != nil else { return .badArguments }      // Nobody confirms what they didn't say they saw
                guard one.confirm != nil else { return .unsupported }
            } else if one.confirm != nil, case .invoke = operation {
                return .unsupported                                 // Who sends that may not know what it is
            }
            if case .set(let value) = operation, !value.isFinite { return .badArguments }
            if case .go = operation, one.kind == .action { return .badArguments }
            if case .choose(let option) = operation {
                guard !option.isEmpty else { return .badArguments }
                guard one.kind == .choice else { return .unsupported }
                return source.operate(one.id, .select(option: option))
            }
            if !one.chooseFrom.isEmpty, case .focus = operation { return enter(Words.fitted(id)) }
            if chooses == Words.fitted(id) { chooses = "" }
            return source.operate(one.id, operation)
        }
    }

    /// Uses something as another program says it: an object with `id`, `op`, and what belongs to that: `value`, `option`, `delta`, `index`,
    /// `on`, and the `key` of the context it was made for. What makes no sense is refused, and changes nothing.
    @discardableResult public func operate(_ data: ArxValue) -> Outcome {
        let id = data["id"]?.text ?? "", key = data["key"]?.text
        let found = find(id, in: key)
        if case .refused(let outcome) = found { return outcome }
        if case .found(_, let one) = found, !one.enabled, data["op"] != "blur" { return .noEffect }
        var kind: AffordanceKind?
        if case .found(_, let one) = found { kind = one.kind }
        guard let operation = ArxOperation(data, for: kind) else { return .badArguments }
        return operate(id, operation, in: key)
    }

    private enum Found {
        case back, found(any AffordanceSource, Affordance), refused(Outcome)
    }

    /// The key is looked at before anything else: even what has the same id isn't what was meant.
    private func find(_ id: String, in key: String?) -> Found {
        guard let stage else { return .refused(.unknown) }
        if let key, key != self.key { return .refused(.stale) }
        if id == Self.back, stage.canLeave { return .back }
        for source in sources {
            if let one = source.affordances.first(where: { $0.id == id || Words.fitted($0.id) == id }) { return .found(source, one) }
        }
        return .refused(.unknown)
    }

    private func leave(_ operation: ArxOperation, in key: String?) -> Outcome {
        switch operation {
        case .confirm where key == nil: return .badArguments
        case .choose(let option) where option.isEmpty: return .badArguments
        case .set(let value) where !value.isFinite: return .badArguments
        case .go: return .badArguments
        default: break
        }
        guard case .invoke(let option) = operation else { return .unsupported }
        guard (option ?? "").isEmpty else { return .badArguments }
        return stage?.leave() == true ? .done : .noEffect
    }

    private func enter(_ id: String) -> Outcome {
        chooses = id
        changed()
        return .done
    }

    /// Nobody is choosing any more.
    func leave() { chooses = "" }

    /// A component went away.
    func left(_ one: Component) { if Words.fitted(one.id) == chooses { chooses = "" } }

    /// Call it when an own source changed. Components do it themselves.
    public func changed() {
        seq += 1
        guard !telling else { return }
        telling = true
        Task { @MainActor [weak self] in
            self?.telling = false
            self?.told?()
        }
    }
}

// MARK: - JSON

/// A section of a page, such as "Filter": what a device with few controls looks at. Only the document says it, as `groups` and `group`: on the page, to a screen reader and in ``Registry/list()`` a
/// control keeps its whole name.
public struct PageSection: Hashable, Sendable {
    /// Its id.
    public var id: String
    /// Its name. Without one it is called by its id.
    public var label: String
    /// What is in it, by the ids of the affordances, and what each is called there: "Cutoff" for "Filter, Cutoff". An empty name leaves the whole one. What isn't there just now is left out, and so is
    /// a section of which nothing is there.
    public var has: [String: String]

    /// Makes one.
    public init(id: String, label: String = "", has: [String: String]) {
        (self.id, self.label, self.has) = (id, label, has)
    }
}

extension Registry {
    /// What the affordance document says about the app itself.
    public struct Source: Hashable, Sendable {
        /// The id of the app.
        public var app: String
        /// What the screen is called.
        public var title: String
        /// The version of the app, or 0.
        public var version: Int
        /// Marks the chosen items of lists. Off until xlinx's schema describes that.
        public var chosen: Bool
        /// The sections of the page, such as a filter and an echo. No component knows them, only the app.
        public var groups: [PageSection]

        /// Makes one.
        public init(app: String, title: String = "", version: Int = 0, chosen: Bool = false, groups: [PageSection] = []) {
            self.app = app
            self.title = title
            self.version = version
            self.chosen = chosen
            self.groups = groups
        }
    }

    /// Which section each thing is in, by its id, and what it is called there. One that several name is in the last of them.
    private static func named(in groups: [PageSection]) -> [String: (group: String, label: String)] {
        groups.reduce(into: [:]) { all, group in
            for (id, label) in group.has.sorted(by: { $0.key < $1.key }) { all[Words.fitted(id)] = (Words.fitted(group.id), label) }
        }
    }

    /// One of xlinx's affordance documents.
    public func document(_ source: Source) -> ArxValue {
        let all = list(), contexts = contexts, entered = entered
        let top = contexts.last { $0.owner.isEmpty }?.id ?? "main"
        let choosing = all.first { $0.id == entered }?.chooseFrom ?? ""
        let chosenFrom = Set(all.map(\.chooseFrom))

        var about: [String: ArxValue] = ["kind": "app", "id": .string(source.app)]
        if source.version > 0 { about["version"] = ArxValue(source.version) }

        var document: [String: ArxValue] = ["v": 1, "seq": ArxValue(seq), "source": .object(about)]
        if !source.title.isEmpty { document["title"] = .string(source.title) }
        document["contexts"] = .array(contexts.map { context in
            var one: [String: ArxValue] = ["id": .string(context.id), "key": .string(context.key)]
            if !context.owner.isEmpty { one["owner"] = .string(context.owner) }
            if context.id == top {
                one["focused"] = entered.isEmpty ? .null : .string(entered)
                if let primary = all.first(where: \.primary) { one["primary"] = .string(primary.id) }
            }
            return .object(one)
        })
        let sections = Self.named(in: source.groups), there = Set(all.compactMap { sections[$0.id]?.group })
        let groups = source.groups.filter { there.contains(Words.fitted($0.id)) }.map { group -> ArxValue in
            let id = Words.fitted(group.id)
            return ["id": .string(id), "label": .string(group.label.isEmpty ? id : group.label), "context": .string(top)]
        }
        if !groups.isEmpty { document["groups"] = .array(groups) }
        document["affordances"] = .array(all.map { one in
            var out: [String: ArxValue] = ["id": .string(one.id), "kind": .string(one.kind.rawValue), "context": .string(top)]
            let section = sections[one.id], label = section.flatMap { $0.label.isEmpty ? nil : $0.label } ?? one.label
            if !label.isEmpty { out["label"] = .string(label) }
            if let section { out["group"] = .string(section.group) }
            if one.primary { out["emphasis"] = "primary" }
            if one.passing { out["passing"] = true }
            if !one.chooseFrom.isEmpty { out["choose_from"] = .string(one.chooseFrom) }
            let shown = one.kind != .list || one.id == choosing || !chosenFrom.contains(one.id)
            out["state"] = .object(one.state(shown: shown, chosen: source.chosen))
            return .object(out)
        })
        return .object(document)
    }

    /// What there is to know besides the document, by id: why something is disabled, what a form and fields say, which items are chosen, and what has to be confirmed. Things
    /// without any of these aren't in it.
    public var more: [String: [String: ArxValue]] {
        var all: [String: [String: ArxValue]] = [:]
        for one in list() {
            var more: [String: ArxValue] = [:]
            if !one.whyDisabled.isEmpty { more["why"] = .string(one.whyDisabled) }
            if one.required { more["required"] = true }
            if one.changed { more["changed"] = true }
            if let why = one.whyNot { more["why_not"] = .string(why.id) }
            if !one.now.isEmpty { more["now"] = .string(one.now) }
            if let confirm = one.confirm { more["confirm"] = .string(confirm.rawValue) }
            if !one.readFirst.isEmpty { more["read_first"] = .string(one.readFirst) }
            if !one.together.isEmpty { more["together"] = .string(one.together) }
            if one.learning { more["learning"] = true }
            if !one.assigned.isEmpty { more["assigned"] = .string(one.assigned) }
            if one.held { more["held"] = true }
            if one.sprung { more["sprung"] = true }
            if let control = one.control { more["control"] = .number(shortened(control)) }
            if let scale = one.scale { more["scale"] = scale.data }
            let chosen = one.items.filter { one.kind == .list && $0.chosen }.map { ArxValue.string($0.id) }
            if !chosen.isEmpty { more["chosen"] = .array(chosen) }
            if !more.isEmpty { all[one.id] = more }
        }
        return all
    }

    /// The same document as text.
    public func json(_ source: Source) -> String {
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.sortedKeys, .withoutEscapingSlashes]
        return (try? encoder.encode(document(source))).map { String(decoding: $0, as: UTF8.self) } ?? "{}"
    }
}

/// As many digits as the other platforms, whose numbers are floats. What is before the point is never cut.
private func shortened(_ value: Double) -> Double { value.isFinite ? tidy(value) : 0 }

extension Way.Mark {
    /// Its value, and its step on a range with a scale.
    fileprivate var state: ArxValue {
        var all: [String: ArxValue] = ["value": .number(shortened(value))]
        if let at { all["at"] = ArxValue(at) }
        if !word.isEmpty { all["word"] = .string(word) }
        return .object(all)
    }
    /// By its step on a range with a scale, and else by its value.
    var data: ArxValue {
        var all: [String: ArxValue] = at.map { ["at": ArxValue($0)] } ?? ["value": .number(shortened(value))]
        if !word.isEmpty { all["word"] = .string(word) }
        return .object(all)
    }
}

extension RangeScale {
    /// As the catalogue writes it.
    var data: ArxValue {
        switch self {
        case .even: "even"
        case .log: "log"
        case .points(let all): .array(all.map { ["at": .number(shortened($0.at)), "value": .number(shortened($0.value))] })
        }
    }
}

extension Affordance {
    fileprivate func state(shown: Bool, chosen: Bool) -> [String: ArxValue] {
        func number(_ value: Double) -> ArxValue { .number(shortened(value)) }
        var state: [String: ArxValue] = [:]
        switch kind {
        case .action:
            break
        case .toggle:
            if isKnown { state["on"] = .bool(on) }          // Neither on nor off
            if let standardOn { state["default"] = .bool(standardOn) }
        case .range:
            state = ["value": isKnown ? number(value) : .null, "min": number(min), "max": number(max)]
            if let steps {
                (state["steps"], state["at"]) = (ArxValue(steps), isKnown ? ArxValue(at ?? 0) : .null)
            } else {
                state["step"] = number(step > 0 ? step : 1)
            }
            if let standard { state["default"] = number(standard) }
            if let standardAt { state["default_at"] = ArxValue(standardAt) }
            if let says { state["says"] = .string(says) }
            if !unit.isEmpty { state["unit"] = .string(unit) }
            if mustReach { state["takes_hold"] = "pickup" }
            if !marks.isEmpty { state["marks"] = .array(marks.prefix(16).map(\.state)) }       // As many as a document takes
        case .reading:
            state["value"] = !isKnown ? .null : text.isEmpty ? number(value) : .string(text)
            if !unit.isEmpty { state["unit"] = .string(unit) }
        case .choice:
            state["options"] = .array(items.map { ["id": .string($0.id), "label": .string($0.label.isEmpty ? $0.id : $0.label)] })
            state["selected"] = items.last(where: \.chosen).map { .string($0.id) } ?? .null
            if !standardItem.isEmpty { state["default"] = .string(standardItem) }
        case .list:
            let some = shown ? Array(items.prefix(ArxCatalogue.Most.list)) : [], start = shown ? itemsStart : 0
            state["items"] = .array(some.map {
                var item: [String: ArxValue] = ["id": .string($0.id), "label": .string($0.label)]
                if chosen, $0.chosen { item["on"] = true }
                return .object(item)
            })
            state["items_start"] = ArxValue(start)
            state["focused_index"] = shown ? focused.map { ArxValue($0) } ?? .null : .null
            state["total"] = ArxValue(total)
            state["more"] = .bool(start + some.count < total)
        }
        if kind == .action || !enabled { state["enabled"] = .bool(enabled) }
        return state
    }
}
