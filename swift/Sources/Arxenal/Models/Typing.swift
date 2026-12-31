import ArxenalMath
import SwiftUI

/// What was put into a text at once, to make another one of it.
struct TextChange {
    /// What stayed before and after it.
    let before: String, after: String
    let added: String
    /// How many went.
    let removed: Int

    init(from old: String, to new: String) {
        let old = Letters.all(old), new = Letters.all(new)
        let first = zip(old, new).prefix { $0 == $1 }.count
        let last = zip(old.dropFirst(first).reversed(), new.dropFirst(first).reversed()).prefix { $0 == $1 }.count
        before = new.prefix(first).joined()
        after = new.suffix(last).joined()
        added = new.dropFirst(first).dropLast(last).joined()
        removed = old.count - first - last
    }

    /// More than a key types.
    var isSudden: Bool { Letters.count(added) > 1 }
}

/// Whether a field is being typed into, and with what.
@MainActor @Observable final class TypingState {
    /// The sheet with the keyboard of the kit.
    fileprivate weak var sheet: SheetModel?
    /// Rises when the keyboard of the system should come.
    private(set) var asked = 0
    /// Before which letter it begins then.
    private(set) var caret = 0
    /// The keyboard of the system is for this field now.
    var hasSystem = false
    /// It should be done, but the text isn't valid.
    var isRefused = false

    fileprivate func ask(caret: Int) {
        self.caret = caret
        asked += 1
    }
}

/// What a keyboard writes into: a field that is under the sheet with the keys, or one that the system's keyboard is for.
@MainActor protocol Typing: Component {
    var keys: TypingState { get }
    /// As it is shown above the keys.
    var typed: String { get }
    var typedName: String { get }
    /// What that is called for who doesn't see it: never nothing, and neither what is in it nor what it shows while it is empty.
    var heardName: String { get }
    /// Across from that.
    var typedNote: String { get }
    /// It can be done with now.
    var isTypedFine: Bool { get }
    /// With the caret here it is done without being told.
    func endsTyping(at caret: Int) -> Bool
    var typedLayout: KeyLayout { get }
    var typedPage: KeyPage { get }
    /// A letter, or "delete". Moves the caret on.
    func takeKey(_ key: String, caret: inout Int)
    /// All at once, from others.
    func takeTyped(_ text: String) -> Bool
    /// What came there at once, such as from the clipboard: whole or not at all. Moves the caret on, and is false if it was refused.
    func pasteTyped(_ text: String, caret: inout Int) -> Bool
    /// The keyboard of the system writes there now.
    func reached(caret: Int)
    func typingDone()
    /// Others get neither the text nor the keys. It can be shown.
    var isSecret: Bool { get }
    /// It is dots, and an eye shows it.
    var hidesTyped: Bool { get }
    var showsTyped: Bool { get }
    func showTyped(_ shows: Bool)
}

extension Typing {
    func endsTyping(at caret: Int) -> Bool { false }
    func reached(caret: Int) {}
    /// The mark goes along with what is typed.
    func showCaret(at stop: Int) {
        guard keys.hasSystem, let stage, stage.focused === self else { return }
        stage.focus(self, stop: clamp(0, stop, stops - 1), hold: stage.isHeld)
    }
    var typedPage: KeyPage { .letters }
    var isSecret: Bool { false }
    var hidesTyped: Bool { isSecret }
    var showsTyped: Bool { true }
    func showTyped(_ shows: Bool) {}

    var isTyping: Bool { keys.sheet?.stage != nil || keys.hasSystem }

    /// Opens a keyboard: the system's, or that of the kit in a sheet with the text above it.
    func startTyping(caret: Int) {
        guard let stage, stage.reaches(self) else { return }
        keys.isRefused = false
        guard !stage.typesWithSystem else {
            keys.ask(caret: caret)
            return
        }
        let sheet = stage.sheet(SheetOptions(id: id + "-keys", height: Int(stage.metrics.size.height), centered: true), for: self)
        let line = sheet.content.add(TypedLineModel(on: self, sheet: sheet, caret: caret))
        let keyboard = sheet.content.add(KeyboardModel(KeyboardOptions(
            id: id + "-keyboard", layout: typedLayout, page: typedPage, secret: isSecret,
            onKey: { [weak line] in line?.key($0) }, onDone: { [weak line] in line?.done() }
        )))
        keys.sheet = sheet
        stage.focus(keyboard)
    }

    /// Done, as a person says with the keyboard of the system. False if the text isn't valid: then it says why.
    func submitted() -> Bool {
        keys.isRefused = !isTypedFine
        if isTypedFine { typingDone() }
        return isTypedFine
    }
}

/// One line of text, which the text field of the system can show.
@MainActor protocol PlainText: Typing {
    /// Also of a secret, whose ``Typing/typed`` is dots.
    var typedText: String { get }
    /// All that there is by now, from the keyboard of the system.
    func typedAll(_ text: String)
    /// What there is to hear of it after its name and its value, while nothing is typed there: what it shows then.
    var heardHint: String { get }
}

/// The text above the keys, with a caret. A press holds the caret, and turning moves it; a tap puts it there.
@MainActor @Observable final class TypedLineModel: Component, Entering {
    override var takesLetters: Bool { true }
    @ObservationIgnored private weak var on: (any Typing)?
    @ObservationIgnored private weak var sheet: SheetModel?
    private var place: Int

    init(on: any Typing, sheet: SheetModel, caret: Int) {
        self.on = on
        self.sheet = sheet
        place = caret
        super.init(id: on.id + "-text", label: "", width: .fill)
    }

    var field: (any Typing)? { on }
    private var count: Int { on.map { Letters.count($0.typed) } ?? 0 }
    /// Before which letter it is.
    var caret: Int { clamp(0, place, count) }
    func put(caret: Int) {
        place = clamp(0, caret, count)
        changed()
    }

    func key(_ key: String) {
        guard let on else { return }
        on.keys.isRefused = false
        on.takeKey(key, caret: &place)
        changed()
        if on.endsTyping(at: place) { done() }
    }

    // A real keyboard types here as well while the keys are there
    func enter(_ letter: String) { key(letter) }
    func erase() { key("delete") }
    func paste(_ text: String) {
        guard let on, stage?.reaches(self) == true else { return }
        place = caret
        on.keys.isRefused = !on.pasteTyped(text, caret: &place)
        changed()
        if !on.keys.isRefused, on.endsTyping(at: place) { done() }
    }

    func done() {
        guard let on else { return }
        guard on.isTypedFine else {
            on.keys.isRefused = true
            changed()
            return
        }
        sheet?.close()
        on.typingDone()
    }

    private var isOnEye: Bool { stage.map { $0.focused === self && $0.focusedStop == 1 } ?? false }
    override var stops: Int { on == nil ? 0 : on?.hidesTyped == true ? 2 : 1 }
    override var holds: Bool { !isOnEye }
    override func turned(_ steps: Int) { put(caret: caret + clamp(-10_000, steps, 10_000)) }
    override func activate(_ stop: Int) { if let on { on.showTyped(!on.showsTyped) } }

    override var affordances: [Affordance] {
        guard let on, !on.isSecret else { return [] }
        var one = about(.action)
        one.label = ArxWords.labelAndValue(label: on.heardName, value: on.typed.isEmpty ? ArxWords.notSet : on.typed)
        return [one]
    }

    override func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        let text: String
        switch operation {
        case .write(let one): text = one
        case .invoke(let option):
            guard let option, !option.isEmpty else {
                stage?.turn(to: self)
                return .done
            }
            text = option
        default: return .unsupported
        }
        guard let on, on.takeTyped(text) else { return .badArguments }
        on.keys.isRefused = false
        put(caret: count)
        return .done
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(TypedLineFace(model: self)) }
}

/// The model of a keyboard. Each key is a place for the dial, and a press types it.
@MainActor @Observable public final class KeyboardModel: OptionsComponent<KeyboardOptions> {
    enum Shift { case off, once, caps }

    /// The page that is shown.
    public private(set) var page: KeyPage
    /// The same key goes from one to the next, however long that takes.
    private(set) var shift = Shift.off

    /// Makes a keyboard.
    public init(_ options: KeyboardOptions = KeyboardOptions()) {
        page = options.layout.hasPages ? options.page : .letters
        super.init(options, id: Arxenal.id(options.id, or: options.label, is: "keyboard"), label: options.label, width: options.width)
    }

    override func given(_ new: KeyboardOptions, before old: KeyboardOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.layout != old.layout || new.page != old.page { page = new.layout.hasPages ? new.page : .letters }
    }

    /// Its layout.
    public var layout: KeyLayout { options.layout }
    /// Whether the next letter is a capital.
    public var isShifted: Bool { shift != .off }
    /// Whether all letters are capitals.
    public var hasCaps: Bool { shift == .caps }

    /// Shows a page. If the dial is on the keys, it goes to the one that turns the pages.
    public func show(_ page: KeyPage) {
        guard page != self.page, layout.hasPages else { return }
        self.page = page
        if let stop = keys.firstIndex(where: { $0.does == .page }) { stage?.stops(of: self) { _ in stop } }
        turned()
    }

    /// Makes the next letter a capital, or not.
    public func setShift(_ on: Bool) {
        shift = on ? .once : .off
        turned()
    }

    /// Its keys are others now. With a secret nobody hears that, as it would say when a letter was typed.
    private func turned() {
        if !options.secret { changed() }
    }

    var shape: KeyShape { stage?.metrics.keys ?? .wide }
    var rows: [[Key]] { Key.rows(layout, page, shape) }
    var keys: [Key] { rows.flatMap { $0 } }

    /// What a key types, with shift.
    func typed(_ letter: String) -> String { isShifted ? Letters.upper(letter) : letter }

    /// Each once: where a page has a key twice all the same, the second gets a number.
    private var ids: [String] {
        Words.unique(keys.map { key in if case .type(let letter) = key.does, letter != " " { typed(letter) } else { key.id } })
    }

    func name(of key: Key) -> String {
        switch key.does {
        case .type(let letter): letter == " " ? ArxWords.space : typed(letter)
        case .shift: hasCaps ? ArxWords.capitalsOn : isShifted ? ArxWords.shiftOn : ArxWords.shift
        case .delete: ArxWords.delete
        case .page: page.next == .letters ? ArxWords.pageLetters : page.next == .numbers ? ArxWords.pageNumbers : ArxWords.pageSigns
        case .done: ArxWords.done
        }
    }

    override var stops: Int { keys.count }

    override func activate(_ stop: Int) {
        let keys = keys
        guard keys.indices.contains(stop) else { return }
        switch keys[stop].does {
        case .type(let letter):
            let one = typed(letter)
            if shift == .once { setShift(false) }
            calls.onKey?(one)
        case .shift:
            shift = shift == .off ? .once : shift == .once ? .caps : .off
            turned()
        case .delete: calls.onKey?("delete")
        case .page: show(page.next)
        case .done: calls.onDone?()
        }
    }

    /// A list of its keys, or nothing for a secret: what is typed is nobody's business.
    override public var affordances: [Affordance] {
        guard !options.secret else { return [] }
        var one = about(.list)
        if one.label.isEmpty { one.label = ArxWords.keyboard }
        one.items = zip(ids, keys).map { AffordanceItem(id: $0, label: name(of: $1)) }
        one.total = stops
        one.focused = focusedStop
        return [one]
    }

    /// Presses a key, or types any letter that it has, on whichever page.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        let ids = ids, outcome = operateStops(operation, focused: focusedStop) { ids[$0] }
        guard outcome == .unknownOption, case .select(.some(let letter)) = operation, layout.has(letter) else { return outcome }
        calls.onKey?(letter)
        return .done
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(KeyboardFace(model: self)) }
}

// MARK: - Text

/// Options of a field that text is typed into.
public protocol LetterOptions: FieldOptions {
    /// What it starts with. Nothing: nobody knows it.
    var begins: String? { get }
    /// Shown while there is nothing in it.
    var blank: String { get }
    /// The layout of the keyboard, and what the dial's wheel has.
    var layout: KeyLayout { get }
    /// How many letters there may be. 0 is as many as usual.
    var most: Int { get }
    /// Called with each letter that a person typed or took away.
    var typed: (@MainActor (String, Bool) -> Void)? { get }
    /// Called when a person says that the text is done.
    var done: (@MainActor (String) -> Void)? { get }
    /// Whether a text will do, if the app has a say in it.
    var check: (@MainActor (String) -> Verdict)? { get }
}

extension LetterOptions {
    /// The app has no say in it.
    public var check: (@MainActor (String) -> Verdict)? { nil }
}

extension TextFieldOptions: LetterOptions {
    /// What it starts with.
    public var begins: String? { value }
    /// Shown while there is nothing in it.
    public var blank: String { placeholder }
    /// The layout of the keyboard.
    public var layout: KeyLayout { kind }
    /// How many letters there may be.
    public var most: Int { maxLength }
    /// Called with each letter.
    public var typed: (@MainActor (String, Bool) -> Void)? {
        guard let onChange else { return nil }
        return { text, _ in onChange(text) }
    }
    /// Called when it is done.
    public var done: (@MainActor (String) -> Void)? { onDone }
    /// Whether a text will do.
    public var check: (@MainActor (String) -> Verdict)? { validate }
}

extension SecretFieldOptions: LetterOptions {
    /// What it starts with.
    public var begins: String? { value }
    /// Shown while there is nothing in it.
    public var blank: String { placeholder }
    /// The layout of the keyboard.
    public var layout: KeyLayout { kind }
    /// How many letters there may be.
    public var most: Int { maxLength }
    /// Called with each letter.
    public var typed: (@MainActor (String, Bool) -> Void)? {
        guard let onChange else { return nil }
        return { text, _ in onChange(text) }
    }
    /// Called when it is done.
    public var done: (@MainActor (String) -> Void)? { onDone }
    /// Whether a text will do.
    public var check: (@MainActor (String) -> Verdict)? { validate }
}

/// Whatever is printed, logged or looked at in a debugger never has the text in it.
extension SecretFieldOptions: CustomStringConvertible, CustomDebugStringConvertible, CustomReflectable {
    /// Without its text.
    public var description: String { "SecretFieldOptions(label: \"\(label)\", value: \(heard))" }
    private var heard: String { value.map { $0.isEmpty ? "not set" : "set" } ?? "not known" }
    /// Without its text.
    public var debugDescription: String { description }
    /// Without its text.
    public var customMirror: Mirror { Mirror(self, children: ["label": label, "value": heard]) }
}

extension SearchFieldOptions: LetterOptions {
    /// What it starts with.
    public var begins: String? { value }
    /// Shown while there is nothing in it.
    public var blank: String { placeholder }
    /// All letters.
    public var layout: KeyLayout { .text }
    /// How many letters there may be.
    public var most: Int { maxLength }
    /// Called with each letter.
    public var typed: (@MainActor (String, Bool) -> Void)? {
        guard let onChange else { return nil }
        return { text, _ in onChange(text) }
    }
    /// Called when it is done.
    public var done: (@MainActor (String) -> Void)? { onDone }
}

extension HostFieldOptions: LetterOptions {
    /// What it starts with.
    public var begins: String? { value }
    /// Nothing.
    public var blank: String { "" }
    /// What an address on the web has.
    public var layout: KeyLayout { .url }
    /// The longest name that there is.
    public var most: Int { 253 }
    /// Called with each letter.
    public var typed: (@MainActor (String, Bool) -> Void)? { onChange }
    /// Called when it is done.
    public var done: (@MainActor (String) -> Void)? { onDone }
}

/// What fields for text share. By touch, a tap opens the keyboard, with the caret where it was tapped. By dial each letter is a part, and so is the
/// free place after the last one: a press holds it, and turning goes through a wheel of letters. The last one and the free place can have nothing in
/// them, which is how text gets longer and shorter. A press on the free place while it is held and nothing is in it says that the text is done.
@MainActor @Observable public class LetterFieldModel<Options: LetterOptions>: FieldModel<Options>, PlainText {
    fileprivate(set) var text = ""
    let keys = TypingState()

    override init(_ options: Options, what: String) {
        super.init(options, what: what)
        start(options)
    }

    override func value(in options: Options) -> String? { options.begins }
    override var isEmptyByItself: Bool { true }
    override public var isEmpty: Bool { isKnown && text.isEmpty }
    override func reset() { text = "" }
    override func read(_ text: String) -> Bool {
        self.text = beginning(text)
        return true
    }
    @discardableResult override func hold(_ text: String?) -> Bool {
        guard let text else {
            defer { edited() }
            return super.hold(nil)
        }
        begin(with: text)
        return true
    }
    override func start(_ options: Options) {
        super.start(options)
        edited()
    }
    override func shows(_ new: Options, otherThan old: Options) -> Bool { new.most != old.most }
    func begin(with value: String) {
        let new = beginning(value)
        guard !Letters.same(new, text) || !isKnown else { return }
        isOwn()
        willEdit()
        text = new
        hasOne()
        edited()
        changedByHand()
    }

    /// One that isn't valid says so, but what isn't text at all is left out.
    func beginning(_ value: String) -> String { Letters.isText(value) ? Letters.first(normal(value), most) : "" }
    /// As it is kept.
    func normal(_ text: String) -> String { text }
    /// The text is another one, whoever changed it.
    func edited() {}

    // Nobody can count the letters of a secret: others hear that there is something in it and there was nothing, and when the reason why it won't do is another one

    /// What others know of a secret. Nothing for all others, of which every letter is told.
    var heardNow: [String?]? { nil }
    @ObservationIgnored private var heard: [String?]?
    /// Something was typed. Says so only if others could know more by now.
    override func changedByHand() {
        let now = heardNow
        defer { heard = now }
        if now == nil || heard != now { changed() } else {
            stayIn()
            forgive()
        }
    }
    override func willEdit() { heard = heardNow }

    /// The text. Empty as well while nobody knows it: see ``FieldModel/isKnown``.
    public var value: String { text }
    /// Sets it from code. False, and nothing changed, if it isn't valid. Doesn't call back.
    @discardableResult public func setValue(_ text: String) -> Bool { put(text) }
    /// Opens the keyboard, with the caret before the letter of this number, from 0. -1 is at the end.
    public func type(caret: Int = -1) {
        guard !isTyping else { return }
        stage?.focus(self)
        startTyping(caret: caret < 0 ? count : caret)
    }
    /// Whether its keyboard is open.
    public var typing: Bool { isTyping }
    /// Not on a letter that the dial has: a finger on the line goes on typing there.
    override func tappedBeside(_ stop: Int) { if stop == nonePlace || isHeld || focusedStop != nil || stop >= partCount || stage?.metrics.input == .dialOnly { super.tappedBeside(stop) } else if stage?.reaches(self) == true { type() } }

    var count: Int { Letters.count(text) }
    var most: Int { options.most > 0 ? options.most : 255 }
    var wheel: String { options.layout.wheel }
    /// Shows dots.
    var hides: Bool { false }
    /// The place that the dial is on, while its mark shows.
    var letterOn: Int? { isOnNone || !isKnown ? nil : focusedStop.map { _ in dialed } }
    override var showsLetters: Bool { focusedStop != nil && !isOnNone && (letterOn != nil || !isKnown) }
    /// Shown while there is nothing in it.
    var blank: String { options.blank }
    /// While nothing is typed there. A prompt says nothing of the field, so it is a hint.
    var heardHint: String { !isKnown ? ArxWords.notKnown : text.isEmpty ? options.blank : "" }
    override func tellDone() { calls.done?(text) }
    /// Those for any text say it as well when a person does, and never by going elsewhere: that has begun no search.
    override func sayDone() { if ends { super.sayDone() } else { tellDone() } }
    /// Wherever the caret is, held or not.
    override func enterKey() -> Bool {
        guard canType, letterOn != nil || !isKnown && focusedStop == 0 else { return false }
        sayDoneAndLetGo()
        return true
    }

    override func whyItWont() -> Reason? { whyNot(text) }
    override public func whyNot(_ text: String) -> Reason? {
        if text.isEmpty {
            if !mayBeEmpty { return noValue }
            if allowsEmpty == true { return nil }           // It was said to be a value, so nothing else decides that
        }
        if !Letters.isText(text) { return Reason("not_text") }
        if Letters.count(text) > most { return Reason("too_long") }
        guard let verdict = calls.check?(text), !verdict.valid else { return nil }
        let id = verdict.id.isEmpty ? "not_valid" : verdict.id
        return Reason(id: id, words: verdict.why.isEmpty ? Reason.words(id) : verdict.why)
    }

    override var written: String { text }
    override func put(_ text: String) -> Bool { super.put(normal(text)) }
    override func tell() {
        edited()
        calls.typed?(text, isValid)
    }
    override func change(_ part: Int, by steps: Int, place: Int?) { edit { text = Letters.turned(text, at: part, by: steps, wheel: wheel, most: most) } }
    override func nextPart() -> Bool {
        if let letterOn, letterOn >= count, isValid { sayDone() }
        return false
    }
    override func pieces(open: Bool) -> [FieldPiece] {
        guard let on = letterOn else { return [FieldPiece(text: text.isEmpty ? blank : shown, parts: 0..<partCount, faint: text.isEmpty)] }
        let all = Letters.all(text), near = 48                          // More than fit beside each other
        return (max(0, on - near)..<min(partCount, on + near)).map { index in
            let free = index >= all.count
            // What is held has to be seen to be chosen
            let letter = free ? "_" : hides && !(index == on && isHeld) ? Self.dot : all[index]
            return FieldPiece(text: letter, parts: index..<index + 1, faint: free, room: index == on ? .much : .none)
        }
    }
    static var dot: String { "\u{2022}" }
    /// With dots, if it hides.
    var shown: String { hides ? String(repeating: Self.dot, count: count) : text }
    override var partCount: Int { min(count + 1, most + 1) }
    override func partName(_ part: Int) -> String { part < count ? ArxWords.partLetter(n: String(part + 1)) : ArxWords.partFree }
    override var hasNote: Bool { options.check != nil }
    override var scrolls: Bool { true }

    // MARK: Typing

    var typed: String { shown }
    var typedName: String { label }
    var heardName: String { called }
    var typedNote: String { refused?.words ?? whyNot()?.words ?? note }
    var isTypedFine: Bool { isValid }
    var typedLayout: KeyLayout { options.layout }
    var typedPage: KeyPage { .letters }
    var isSecret: Bool { false }
    var hidesTyped: Bool { isSecret }
    var showsTyped: Bool { true }
    func showTyped(_ shows: Bool) {}

    func takeKey(_ key: String, caret: inout Int) {
        forgive()
        caret = clamp(0, caret, count)
        let at = caret
        if key == "delete" {
            guard at > 0 else { return }
            caret -= 1
            edit { text = Letters.removing(at: at - 1, from: text) }
        } else if count < most, Letters.isText(key) {
            caret += 1
            edit { text = Letters.inserting(normal(key), in: text, at: at) }
        }
    }
    func takeTyped(_ text: String) -> Bool { take(text) }
    /// Whatever comes at once is taken whole or not at all. The field of the system can't say whether that was pasted, spoken or a word that it suggested.
    /// So it is only refused if it can't be in here, and not because the text isn't finished yet, but for a field in which nobody speaks: ``isExact``.
    func typedAll(_ text: String) {
        forgive()
        guard isKnown || !text.isEmpty else { return }          // Nobody said that there is none
        let change = TextChange(from: self.text, to: normal(text))
        guard change.isSudden else {
            edit { self.text = Letters.first(normal(Letters.onlyText(text)), most) }
            return
        }
        let added = change.added.trimmingCharacters(in: isExact ? .whitespacesAndNewlines : .newlines), all = change.before + added + change.after
        let why = !Letters.isText(added) ? Reason("not_text") : Letters.count(all) > most ? Reason("too_long") : isExact ? whyNot(all) : nil
        if let why { refuse(why) } else { edit { self.text = all } }
    }
    var typedText: String { text }
    /// Puts a text in at the caret, without the spaces around it. All of what that makes has to be a value, or nothing changes and it says why.
    func pasteTyped(_ text: String, caret: inout Int) -> Bool {
        let text = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return true }
        caret = clamp(0, caret, count)
        let at = caret, all = Letters.isText(text) ? normal(Letters.inserting(text, in: self.text, at: at)) : text
        if let why = whyNot(all) {
            refuse(why)
            return false
        }
        forgive()
        caret += Letters.count(text)
        edit { self.text = all }
        return true
    }
    /// All of what a paste makes has to be a value, also from the field of the system.
    var isExact: Bool { false }
    func typingDone() { sayDone() }

    // The dial is on a letter: that is where a real keyboard types

    /// Types a letter before the one that the dial is on.
    override public func enter(_ letter: String) {
        guard canType, Letters.count(letter) == 1 else { return }
        type(key: letter)
    }
    /// Takes away the letter before the one that the dial is on.
    override public func erase() { if canType { type(key: "delete") } }

    private func type(key: String) {
        var caret = here
        takeKey(key, caret: &caret)
        stage?.focus(self, stop: clamp(0, caret, partCount - 1))
    }

    /// Before which letter the dial is. At the end if it is elsewhere.
    private var here: Int { stage?.focused === self && !isOnNone ? clamp(0, stage?.focusedStop ?? count, count) : count }

    /// Puts a text in where the dial is, without the spaces around it. All of what that makes has to be a value, or nothing changes, and ``refused`` says
    /// why.
    override public func paste(_ text: String) {
        guard canType else { return }
        var caret = here
        let before = caret, holds = isHeld
        if pasteTyped(text, caret: &caret), caret != before { stage?.focus(self, stop: clamp(0, caret, partCount - 1), hold: holds) }
    }
}

/// The model of one line of text.
@MainActor @Observable public final class TextFieldModel: LetterFieldModel<TextFieldOptions> {
    /// Makes one.
    public init(_ options: TextFieldOptions = TextFieldOptions()) { super.init(options, what: "text") }
}

/// The model of a password: dots, and an eye at the end that shows it. Others only hear whether there is one. They can't set it, and get no keys to
/// type it with.
@MainActor @Observable public final class SecretFieldModel: LetterFieldModel<SecretFieldOptions> {
    /// Whether the text is shown.
    public private(set) var shows = false

    /// Makes one.
    public init(_ options: SecretFieldOptions = SecretFieldOptions()) { super.init(options, what: "password") }

    /// Shows or hides the text.
    public func show(_ shows: Bool) { if shows != self.shows { self.shows = shows } }

    override var heardNow: [String?]? { [isKnown ? "known" : nil, text.isEmpty ? nil : "set", whyNot()?.id] }

    /// What it is elsewhere is as secret as the text: only that it is another one.
    override var elsewhereWords: String { now.isEmpty ? "" : Reason.words("changed_elsewhere_unsaid") }

    // Showing it ends with whatever happens from outside
    override func begin(with value: String) {
        show(false)
        super.begin(with: value)
    }
    override func left() {
        super.left()
        show(false)
    }
    override func typingDone() {
        super.typingDone()
        show(false)
    }

    private var isOnEye: Bool { isKnown && stage.map { $0.focused === self && $0.focusedStop == partCount } ?? false }
    /// The place of the eye. While nobody knows the text there is nothing to show.
    var eye: Int { partCount }
    override var placeCount: Int { partCount + 1 }
    override var holds: Bool { !isOnEye && super.holds }
    override func activate(_ stop: Int) { if isOnEye { show(!shows) } else { super.activate(stop) } }
    override var hides: Bool { !shows }
    override var letterOn: Int? { isOnEye ? nil : super.letterOn }
    override var said: String { text.isEmpty ? "" : ArxWords.set }
    override func say(_ one: inout Affordance) {
        super.say(&one)
        one.now = ""        // It is as secret as the text
    }

    /// Only an invoke, which goes there.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard operation == .invoke() else { return .unsupported }
        stage?.turn(to: self)
        return .done
    }

    override var isSecret: Bool { true }
    override var showsTyped: Bool { shows }
    override func showTyped(_ shows: Bool) { show(shows) }
}

/// Whatever is printed, logged or looked at in a debugger never has the mark in it, nor what was typed.
extension UnseenFieldOptions: CustomStringConvertible, CustomDebugStringConvertible, CustomReflectable {
    private var heard: String { entered.map { $0 ? "entered" : "not set" } ?? "not known" }
    /// Without its text and its mark.
    public var description: String { "UnseenFieldOptions(label: \"\(label)\", \(heard))" }
    /// Without its text and its mark.
    public var debugDescription: String { description }
    /// Without its text and its mark.
    public var customMirror: Mirror { Mirror(self, children: ["label": label, "entered": heard]) }
}

extension UnseenFieldOptions: LetterOptions {
    /// What was typed there.
    public var begins: String? { value }
    /// Shown while there is none.
    public var blank: String { placeholder }
    /// The layout of the keyboard.
    public var layout: KeyLayout { kind }
    /// How many letters there may be.
    public var most: Int { maxLength }
    /// Called with each letter.
    public var typed: (@MainActor (String, Bool) -> Void)? {
        guard let onChange else { return nil }
        return { text, _ in onChange(text) }
    }
    /// It says more than the text: `onDone`.
    public var done: (@MainActor (String) -> Void)? { nil }
    /// Whether a text will do.
    public var check: (@MainActor (String) -> Verdict)? { validate }
}

/// The model of a text that is kept elsewhere and never comes here: the app only says whether there is one. What is typed takes its place as a whole. So it can't be shown, as in an ``ArxSecretField``, and
/// what is typed can be read while it is there. Others hear whether there is one, neither its mark nor what is typed.
@MainActor @Observable public final class UnseenFieldModel: LetterFieldModel<UnseenFieldOptions> {
    /// Whether there is one, where it is kept. Nothing: nobody knows.
    public private(set) var entered: Bool?
    /// There is another one by now than when somebody began with what is typed here. That stands below the box until what they typed is gone, or has taken its place.
    public private(set) var isAnother = false
    /// The mark of the one that there is, that of the one when somebody began to type, and the one that goes back to the app.
    @ObservationIgnored private var mark = ""
    @ObservationIgnored private var began = ""
    @ObservationIgnored private var from = ""
    /// Something is typed here, and whether the app was told of it: then the next mark that it says is one that they have seen.
    @ObservationIgnored private var isTypingOne = false
    @ObservationIgnored private var isTold = false

    /// Makes one.
    public init(_ options: UnseenFieldOptions = UnseenFieldOptions()) { super.init(options, what: "text") }

    override func start(_ options: UnseenFieldOptions) {
        entered = options.entered
        put(mark: options.mark)
        super.start(options)
    }
    override func given(_ new: UnseenFieldOptions, before old: UnseenFieldOptions) {
        if new.entered != old.entered { setEntered(new.entered) }
        if new.mark != old.mark { setMark(new.mark) }
        super.given(new, before: old)
    }
    override func agree(with options: UnseenFieldOptions, on names: Set<String>) {
        if names.contains("entered") { setEntered(options.entered) }
        super.agree(with: options, on: names)
    }
    override func begin(with options: UnseenFieldOptions, without gone: Set<String>) {
        if !gone.isDisjoint(with: ["value", "entered", "mark"]) { super.begin(with: options, without: ["value"]) }
    }

    // MARK: What the app says. None of these calls back

    /// Says whether there is one. What was typed here stays.
    public func setEntered(_ entered: Bool?) {
        guard entered != self.entered else { return }
        self.entered = entered
        changed()
    }
    /// The mark of the one that there is: any text that is another one each time that it is set, also to the same. It is told to nobody, and goes back as `from`.
    public func setMark(_ mark: String) { put(mark: mark) }
    private func put(mark: String) {
        guard !Letters.same(mark, self.mark) else { return }
        self.mark = mark
        if isTold { (from, isTold) = (mark, false) }            // What it was refused for: they know of that one by now
        sayAnother()
    }
    /// The app has what was typed: nothing is typed here any more, there is one, and this is its mark.
    public func wasTaken(mark: String = "") {
        isOwn()
        (entered, text) = (true, "")
        edited()
        put(mark: mark)
        changed()
    }
    /// There is none, and nothing is typed here, if there may be none.
    override public func clear() {
        guard canHaveNone else { return }
        isOwn()
        (entered, text) = (false, "")
        edited()
        changed()
    }
    /// What was typed here. Never the one that there is, which nobody has here.
    override public var value: String { text }
    /// What was typed here, from code. False, and nothing changed, if it won't do. That nothing is typed will always do. Doesn't call back.
    @discardableResult override public func setValue(_ text: String) -> Bool {
        guard text.isEmpty else { return super.setValue(text) }
        begin(with: "")
        return true
    }
    @discardableResult override func hold(_ text: String?) -> Bool {
        if text == nil { entered = nil }
        return super.hold(text)
    }

    override public var isKnown: Bool { entered != nil || !text.isEmpty }
    override public var isEmpty: Bool { entered == false && text.isEmpty }
    override func whyItWont() -> Reason? { text.isEmpty ? entered == true ? nil : noValue : whyNot(text) }
    override public func whyNot(_ text: String) -> Reason? { text.isEmpty ? noValue : super.whyNot(text) }

    // MARK: What is typed, and since which mark

    override func edited() {
        if !text.isEmpty, !isTypingOne { (began, from, isTold) = (mark, mark, false) }
        isTypingOne = !text.isEmpty
        sayAnother()
    }
    private func sayAnother() {
        let isOther = isTypingOne && !Letters.same(began, mark)
        if isOther != isAnother { isAnother = isOther }
    }

    /// Nothing was typed: then nothing is given, and what is there stays.
    override func tellDone() {
        guard !text.isEmpty else { return }
        let from = from
        (self.from, isTold) = (mark, true)          // The same press again means the one that is said to be there by now
        countsAsEdit()
        entered = true
        changed()
        calls.onDone?(text, from, true)
    }
    /// The place for none: that takes away what is there as well as what is typed.
    override func take(_ text: String) -> Bool {
        guard text.isEmpty else { return super.take(text) }
        guard mayBeEmpty else { return false }
        let from = isTypingOne ? from : mark, wasTyped = !self.text.isEmpty
        countsAsEdit()
        (entered, self.text) = (false, "")
        edited()
        changed()
        isAnswered = false
        if wasTyped {
            calls.onChange?("")
            isAnswered = !self.text.isEmpty || entered != false
        }
        if !isGone, !isAnswered { calls.onDone?("", from, false) }
        return true
    }

    // MARK: What is seen and heard of it

    override var blank: String { entered == true ? ArxWords.entered : super.blank }
    override var heardHint: String { !text.isEmpty ? "" : entered == true ? ArxWords.entered : super.heardHint }
    /// Nothing is a part while nothing is typed, unless somebody begins now.
    override var letterOn: Int? { text.isEmpty && !isHeld ? nil : super.letterOn }
    override func pieces(open: Bool) -> [FieldPiece] {
        var all = super.pieces(open: open)
        if text.isEmpty, entered == true, letterOn == nil { all[0].faint = false }          // It isn't empty
        return all
    }
    override var saysBelow: String { isAnother || !now.isEmpty ? Reason.words("another_by_now") : "" }
    override var elsewhereWords: String { "" }
    override var aside: String { refused?.words ?? whyNot()?.words ?? (isOnNone || isEmpty && allowsEmpty == true ? ArxWords.none : "") }
    override var hasHead: Bool { !label.isEmpty || hasNote || isRequired }
    override var said: String { entered == true ? ArxWords.entered : "" }
    override var saidWords: String { entered == nil ? ArxWords.notKnown : super.saidWords }
    override var spoken: String { ArxWords.joined([super.spoken, saysBelow]) }
    /// Neither that a letter came, nor that somebody types at all.
    override var heardNow: [String?]? { [saidWords, whyNot()?.id] }
    override func say(_ one: inout Affordance) {
        super.say(&one)
        one.now = ""
    }
    override var isSecret: Bool { true }
    override var hidesTyped: Bool { false }

    /// Only an invoke, which goes there.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard operation == .invoke() else { return .unsupported }
        stage?.turn(to: self)
        return .done
    }
}

/// The model of a text that a list follows while it is typed.
@MainActor @Observable public final class SearchFieldModel: LetterFieldModel<SearchFieldOptions> {
    /// The id of a list on the same stage, for a view that can't name the component.
    @ObservationIgnored private var listID = ""

    /// Makes one. The list follows it at once.
    public init(_ options: SearchFieldOptions = SearchFieldOptions()) {
        super.init(options, what: "search")
        edited()
    }

    override func given(_ new: SearchFieldOptions, before old: SearchFieldOptions) {
        super.given(new, before: old)
        if new.list !== old.list { edited() }
    }

    private var list: ListModel? { options.list as? ListModel ?? (listID.isEmpty ? nil : stage?.component(listID) as? ListModel) }

    /// Says which list follows it.
    func search(_ list: String) {
        guard list != listID else { return }
        listID = list
        edited()
    }

    override func look() { if !listID.isEmpty { edited() } }

    /// The words that the list was given last.
    @ObservationIgnored private var searched: (list: ListModel, text: String)?

    override func edited() {
        guard let list else { return }
        if let searched { guard searched.list !== list || searched.text != text else { return } } else if text.isEmpty { return }
        searched = (list, text)
        let wanted = text
        if wanted.isEmpty { list.showOnly(nil) } else { list.showOnly { Letters.found(wanted, in: $0.label + " " + $0.detail) } }
    }

    override var note: String { text.isEmpty ? "" : list.map { ArxWords.found(n: String($0.count)) } ?? "" }
    override var hasNote: Bool { list != nil }
}

/// The model of a host name or an address of either family, which says what it is.
@MainActor @Observable public final class HostFieldModel: LetterFieldModel<HostFieldOptions> {
    /// Makes one.
    public init(_ options: HostFieldOptions = HostFieldOptions()) { super.init(options, what: "host") }

    /// What it is.
    public var kind: HostKind { HostKind(of: text) }
    override public func whyNot(_ text: String) -> Reason? {
        if text.isEmpty { return noValue }
        return HostKind(of: text) == .none ? Reason("not_a_host") : nil
    }
    /// Names and addresses mean the same in capitals.
    override func normal(_ text: String) -> String { Letters.lower(text) }
    override var ends: Bool { true }
    override var isExact: Bool { true }
    override var wheel: String { "abcdefghijklmnopqrstuvwxyz0123456789-.:" }
    /// Numbers for an IPv4 address.
    override var typedPage: KeyPage { !text.isEmpty && text.utf8.allSatisfy { (48...57).contains($0) || $0 == UInt8(ascii: ".") } ? .numbers : .letters }
    override var note: String {
        switch HostKind(of: text) {
        case .none: ""
        case .name: ArxWords.hostName
        case .v4: ArxWords.hostV4
        case .v6: ArxWords.hostV6
        }
    }
    override var hasNote: Bool { true }
}
