import ArxenalMath
import SwiftUI

/// Options of a field: what a form knows about it.
public protocol FieldOptions: ValueOptions {
    /// Drawn above the box.
    var label: String { get }
    /// Its id for others.
    var id: String { get }
    /// How wide it is.
    var width: ArxWidth { get }
    /// It has to have something in it.
    var required: Bool { get }
    /// Whether there may be none, as the option `allowEmpty` says it: yes, no, or nothing said, which goes by the kind of field.
    var allowsEmpty: Bool? { get }
}

extension FieldOptions {
    /// It has no such option.
    public var allowsEmpty: Bool? { nil }
}

/// Options of a field that has a value unless they say that there may be none.
public protocol MaybeEmptyOptions: FieldOptions {
    /// There may be none.
    var allowEmpty: Bool { get }
}

extension MaybeEmptyOptions {
    /// What it says.
    public var allowsEmpty: Bool? { allowEmpty }
}

/// Options of a field that can have nothing in it by itself, as one for letters can.
public protocol EmptyByItselfOptions: FieldOptions {
    /// Whether there may be none, if anybody says so.
    var allowEmpty: Bool? { get }
}

extension EmptyByItselfOptions {
    /// What it says.
    public var allowsEmpty: Bool? { allowEmpty }
}

/// A number that a field has, or that there is none. Nobody knowing it is neither: that is `nil`, where a ``FieldNumber`` can be that.
///
///     @State private var port: FieldNumber? = 8080
///     ArxPortField(label: "Port", value: $port, allowEmpty: true)
public enum FieldNumber: Hashable, Sendable, ExpressibleByIntegerLiteral, CustomStringConvertible {
    /// This one.
    case number(Int)
    /// There is none. In data that is the empty text.
    case empty

    /// Makes one from a literal.
    public init(integerLiteral value: Int) { self = .number(value) }
    /// The same number, or `nil` for one that nobody knows.
    public init?(_ number: Int?) {
        guard let number else { return nil }
        self = .number(number)
    }

    /// The number, if there is one.
    public var number: Int? { if case .number(let number) = self { number } else { nil } }
    /// It as text: nothing if there is none.
    public var description: String { number.map { String($0) } ?? "" }
}

/// A day that a calendar has, or that there is none. Nobody knowing it is neither: that is `nil`, where a ``FieldDate`` can be that.
///
///     @State private var booked: FieldDate? = .empty
///     ArxCalendar(label: "Booked", date: $booked, allowEmpty: true)
public enum FieldDate: Hashable, Sendable, CustomStringConvertible {
    /// This one.
    case day(ArxDate)
    /// There is none. In data that is the empty text.
    case empty

    /// The same day, or `nil` for one that nobody knows.
    public init?(_ day: ArxDate?) {
        guard let day else { return nil }
        self = .day(day)
    }

    /// The day, if there is one.
    public var day: ArxDate? { if case .day(let day) = self { day } else { nil } }
    /// It as text, such as 2026-12-28: nothing if there is none.
    public var description: String { day?.description ?? "" }
}

/// Whether there is a value, for a field and for a picker alike. Three things can be so, and no two of them are the same: there is one, there is none, or nobody knows it. Not what it is.
struct IsThere: Equatable {
    /// Somebody knows it.
    var isKnown = true
    /// Somebody said that there is none.
    var isNone = false

    static let one = IsThere(), none = IsThere(isNone: true), unknown = IsThere(isKnown: false)
    var hasOne: Bool { isKnown && !isNone }
    var isEmpty: Bool { isKnown && isNone }
    /// In place of the value, for who hears it.
    @MainActor var words: String { isKnown ? ArxWords.notSet : ArxWords.notKnown }
    /// Across from its label, or where that would be.
    @MainActor var aside: String { hasOne ? "" : isKnown ? ArxWords.none : Reason.words("not_known") }
    /// That value to compare it with the one before. That nobody knows it is another thing than none.
    func text(_ value: String) -> String { !isKnown ? "\u{0}" : isNone ? "" : value }
}

/// For who takes only numbers, and can't get none as nobody allowed it.
func numbersOnly(_ tell: (@MainActor (Int) -> Void)?) -> (@MainActor (FieldNumber) -> Void)? {
    guard let tell else { return nil }
    return { if let number = $0.number { tell(number) } }
}
/// The same with whether it will do.
func numbersOnly(_ tell: (@MainActor (Int, Bool) -> Void)?) -> (@MainActor (FieldNumber, Bool) -> Void)? {
    guard let tell else { return nil }
    return { if let number = $0.number { tell(number, $1) } }
}

/// The same for days.
func daysOnly(_ tell: (@MainActor (ArxDate) -> Void)?) -> (@MainActor (FieldDate) -> Void)? {
    guard let tell else { return nil }
    return { if let day = $0.day { tell(day) } }
}

/// A piece of what is written in a field.
struct FieldPiece: Equatable {
    /// How much room is beside it.
    enum Room { case usual, none, some, much }

    var text: String
    /// The parts that it stands for. None: it only separates.
    var parts: Range<Int>
    /// Room for so many digits, so that nothing moves while it is turned.
    var digits = 0
    var hex = false
    var faint = false
    var room = Room.usual

    /// As it is while there is none.
    var blank: FieldPiece {
        var one = self
        if !parts.isEmpty { one.text = "-" }
        return one
    }

    static func between(_ text: String, before part: Int) -> FieldPiece { FieldPiece(text: text, parts: part..<part, room: .none) }
}

/// A part of a field as a number for others.
struct PartNumber {
    /// What its id has after that of the field.
    var ending: String
    var name: String
    var value: Int
    var min = 0
    var max: Int
    /// How far a step goes.
    var step = 1
    /// What is written in place of it.
    var says = ""
}

/// What a field is to whatever draws it.
@MainActor protocol FieldDrawing: Component {
    /// Its name if it has no label.
    var what: String { get }
    var isRequired: Bool { get }
    var isChanged: Bool { get }
    /// Its letters are parts now, as the dial is on one of them.
    var showsLetters: Bool { get }
    /// Across from the label: why it won't do, what it is elsewhere, or a note.
    var aside: String { get }
    /// It won't do, and not only because something is missing.
    var isWrong: Bool { get }
    /// There may be something across from the label, so it gets its room.
    var hasHead: Bool { get }
    /// What is in it for a person who hears it.
    var spoken: String { get }
    /// What is drawn in its box: its pieces, or what stands there while nobody knows it. Open is with all its parts, as while it is held.
    func drawn(open: Bool) -> [FieldPiece]
    /// Whether anybody knows what is in it.
    var isKnown: Bool { get }
    /// How many parts it shows. While nobody knows it, it is one.
    var partsThere: Int { get }
    /// It has room at its end for a place that says that there is none.
    var hasRoomForNone: Bool { get }
    /// That place of the dial, while there is something to take away.
    var nonePlace: Int? { get }
    /// It may take more than one row.
    var breaks: Bool { get }
    /// Its rows are the same whether it is held or not.
    var keepsRows: Bool { get }
    func row(of part: Int, in rows: Int) -> Int
    /// Has any number of parts, so not all of them may be in view.
    var scrolls: Bool { get }
    /// Each part has a box of its own.
    var isBoxed: Bool { get }
    /// What is in it as text, and nothing if nobody knows it.
    var inside: String? { get }
    /// What others get of that. Nothing if it is empty.
    var said: String { get }
    /// The same for who hears it: "not set" and "not known" as well.
    var saidWords: String { get }
    /// Its label, or what it is.
    var called: String { get }
    /// What the app says is in it. False if it can't show that.
    @discardableResult func hold(_ text: String?) -> Bool
    /// How many digits of this part a press goes through.
    func places(_ part: Int) -> Int
    /// The one of them that turning changes.
    var place: Int { get }
    func take(place: Int)
    /// What one of its parts is called.
    func partName(_ part: Int) -> String
    /// Turns one of its parts by hand.
    func turn(_ part: Int, by steps: Int)
}

/// What fields that are made of parts share: a label, and a box with parts in it. Turning goes from part to part and on to the next component. A
/// press holds a part, and turning then changes it: what is past its end starts over. The next press, a tap beside it or back lets go. By touch,
/// a tap holds a part, and then dragging up and down turns it. A real keyboard types into the parts, and goes on to the next one by itself.
///
/// Three things can be so, and no two of them are the same: there is a value, there is none, or nobody knows it. See ``isKnown`` and ``isEmpty``.
@MainActor @Observable public class FieldModel<Options: FieldOptions>: OptionsComponent<Options>, FieldDrawing, Entering {
    /// Whether it has to have something in it.
    public private(set) var isRequired: Bool
    /// Whether there may be none, as the option `allowEmpty` says it. Nothing if nobody says anything about it, or there is no such option.
    public private(set) var allowsEmpty: Bool?
    /// Whether anybody knows what is in it. If not it shows as --, isn't valid, for the reason `not_known`, and is told to nobody: that isn't the same as none.
    public var isKnown: Bool { there.isKnown }
    /// One for letters has none when its text is empty, and doesn't use what this says of that.
    private var there = IsThere.one
    /// Why the text that was just pasted wasn't taken. Nothing if it was, and once something else happened in the field. What is in it is as good as
    /// before, so ``isValid`` and ``whyNot()`` don't change.
    public private(set) var refused: Reason?
    /// The digit that turning changes, where a part has several places.
    private(set) var place = 0
    /// Rises with each change of a person.
    private var edits = 0
    var changes: Int { edits }
    /// A person changed something that isn't the text in it.
    func countsAsEdit() {
        edits += 1
        isOwn()
    }
    /// What was typed into the part that the dial is on since it came there.
    private(set) var run = ""
    /// All that was typed since then, whatever the parts made of it.
    @ObservationIgnored private var allTyped = ""
    /// There is nothing left in this part to take away.
    @ObservationIgnored private var isCleared = false
    /// The id of the word for what it is.
    private let word: String
    var what: String { ArxWords.words(word) }

    /// For one that says when somebody is done with it.
    @ObservationIgnored private let begun = Begun()
    /// What changes now is changed by a person, or by somebody in their place, and not by the app.
    var isByPerson: Bool { begun.isByPerson }

    /// `what` is the id of the word that it is called without a label. Its own id is made of that, never of the word, which may be in any language.
    init(_ options: Options, what: String) {
        word = what
        isRequired = options.required
        allowsEmpty = options.allowsEmpty
        super.init(options, id: Arxenal.id(options.id, or: options.label, is: what.replacing("_", with: "-")), label: options.label, width: options.width)
    }

    override func given(_ new: Options, before old: Options) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        let mayBe = canHaveNone
        if new.required != old.required { setRequired(new.required) }
        if new.allowsEmpty != old.allowsEmpty { setAllowEmpty(new.allowsEmpty) }
        if !Self.same(value(in: new), value(in: old)) {
            say(new)
        } else if isSaid, mayBe != canHaveNone || shows(new, otherThan: old) {
            start(new)
            changed()
        }
    }

    static func same(_ one: String?, _ other: String?) -> Bool { if let one, let other { Letters.same(one, other) } else { one == nil && other == nil } }

    override func agree(with options: Options, on names: Set<String>) { if names.contains("value") { say(options) } }
    override func begin(with options: Options, without gone: Set<String>) {
        guard gone.contains("value") else { return }
        start(options)
        changed()
    }

    /// Nobody has changed it since the app said what is in it, and it shows that.
    @ObservationIgnored private(set) var isSaid = true
    private func say(_ options: Options) { isSaid = hold(value(in: options)) }
    /// It isn't what the app's options said any more: a person changed it, or code did.
    func isOwn() { isSaid = false }
    /// Whether the same text is another value with these options, such as with room for more letters.
    func shows(_ new: Options, otherThan old: Options) -> Bool { false }

    /// What the app says is in it, as text. Nothing: nobody knows it.
    func value(in options: Options) -> String? { "" }

    // MARK: A value, none, and what nobody knows

    /// There is none, and that is known.
    public var isEmpty: Bool { there.isEmpty }
    /// There is something in it.
    var hasValue: Bool { isKnown && !isEmpty }
    /// It has nothing in it when its text is empty, and can be so unless somebody says otherwise: letters, and a code.
    var isEmptyByItself: Bool { false }
    /// Whether nobody may know it. An option has to be able to say that, or one that is set wouldn't be one that is made.
    var canBeUnknown: Bool { true }
    /// What isn't a value at all is none when it is made, where there may be none.
    var takesNonsenseForNone: Bool { false }
    /// Whether none will do.
    var mayBeEmpty: Bool { !isRequired && (allowsEmpty ?? isEmptyByItself) }
    /// Whether it can show that there is none, also if that won't do.
    var canHaveNone: Bool { isRequired || (allowsEmpty ?? isEmptyByItself) }

    /// What a hand goes on from where there is no value: what it begins with if nobody says anything. Doesn't call back, and nobody hears of it.
    func reset() {}
    /// Puts this value into it, valid or not, as far as it can show it. False, and nothing changed, if it can't. Nobody hears of it.
    func read(_ text: String) -> Bool { false }
    /// What it has with an empty text where there can't be none. False if that is nothing that it could show.
    func readNothing() -> Bool { false }

    /// As one that is made with these options.
    func start(_ options: Options) {
        reset()
        let text = value(in: options), isText = text.map { !$0.isEmpty || isEmptyByItself } ?? false, took = isText && read(text ?? "")
        there = text == nil ? .unknown : !took && !isEmptyByItself && canHaveNone && (text == "" || takesNonsenseForNone) ? .none : .one
        isSaid = true
    }

    /// There is a value in it now.
    func hasOne() { if there != .one { there = .one } }
    private func hasNone() {
        guard !isEmpty else { return }
        reset()
        forgetTyped()
        there = .none
        changed()
    }
    /// A letter begins one that nobody knew: it is as empty until that letter is in it.
    func beginsEmpty() { if !isKnown { there = isEmptyByItself ? .one : .none } }

    /// What the app says is in it, as if it had begun with this. One that won't do is in it all the same, and it says why. What it can't show at all leaves what was there: false then. The empty text is
    /// none, where there can be none, also for a number. Doesn't call back.
    @discardableResult public func holdValue(_ text: String) -> Bool {
        isOwn()
        return hold(text)
    }
    /// Nobody knows any more what is in it. That isn't the same as none. Doesn't call back. Nothing for tags and a gradient, of which no option says that: what is there is known.
    public func setUnknown() {
        guard canBeUnknown else { return }
        isOwn()
        hold(nil)
    }
    /// There is none from now on, if `allowEmpty` or `required` lets it have none. A field for letters or a code can always have none. Doesn't call back.
    public func clear() {
        guard isEmptyByItself || canHaveNone else { return }
        isOwn()
        hold("")
    }
    /// Says whether there may be none: true with a place at its end that says so at once, false not, and `nil` as if nobody had said anything. What is in it stays. Without the option it does nothing.
    public func setAllowEmpty(_ allow: Bool?) {
        guard allow != allowsEmpty, options is any MaybeEmptyOptions || options is any EmptyByItselfOptions else { return }
        allowsEmpty = allow
        changed()
    }

    /// The same as ``holdValue(_:)`` for what the app's options say. Nothing: nobody knows it. The same again changes nothing.
    @discardableResult func hold(_ text: String?) -> Bool {
        guard let text else {
            guard isKnown else { return true }
            reset()
            forgetTyped()           // Or half of what was typed would still stand there
            there = .unknown
            changed()
            return true
        }
        let before = inside
        if text.isEmpty, !isEmptyByItself {
            if canHaveNone {
                hasNone()
                return true
            }
            guard readNothing() else { return false }
        } else {
            guard read(text) else { return false }
        }
        hasOne()
        if !Self.same(inside, before) { changed() }
        return true
    }

    // MARK: What a form does with it. None of these calls back

    /// Says whether it has to have something in it.
    public func setRequired(_ required: Bool) {
        guard required != isRequired else { return }
        isRequired = required
        changed()
    }

    /// Whether it will do as it is.
    public var isValid: Bool { whyNot() == nil }
    /// Why it won't do as it is. Nothing if it will.
    public func whyNot() -> Reason? { !isKnown ? Reason("not_known") : there.isNone ? noValue : whyItWont() }
    /// Why the value that is in it won't do.
    func whyItWont() -> Reason? { nil }
    /// Why none won't do.
    var noValue: Reason? { mayBeEmpty ? nil : Reason("required") }
    /// Why a text isn't a value for it. Nothing if it is one.
    public func whyNot(_ text: String) -> Reason? { nil }

    // MARK: What each of them has of its own

    /// The value that is in it as text, or what a hand goes on from where there is none.
    var written: String { "" }
    /// Others say what one of its parts is to be, from its least to its most. The rest stays, or is what a hand begins with. False, and nothing changed, if it can't be that.
    func setPart(_ part: Int, to value: Int) -> Bool {
        guard let now = number(part) else { return false }
        change(part, by: value - now.value, place: nil)
        return true
    }
    /// What is in it: nothing in the text if there is none, and no text if nobody knows it.
    var inside: String? { isKnown ? isEmpty ? "" : written : nil }
    /// From code or another program: false, and nothing changed, if it isn't valid. The same again says nothing to others.
    func put(_ text: String) -> Bool {
        guard whyNot(text) == nil else { return false }
        isOwn()
        return hold(text)
    }
    /// A person changed it: calls back.
    func tell() {}
    /// A person changed one of its parts. Without a place it is all of it.
    func change(_ part: Int, by steps: Int, place: Int?) {}
    func pieces(open: Bool) -> [FieldPiece] { [] }
    /// What others get. Nothing if it is empty.
    var said: String { hasValue ? written : "" }
    /// What is drawn.
    func drawn(open: Bool) -> [FieldPiece] { isKnown || !run.isEmpty ? pieces(open: open) : [FieldPiece(text: unknownText, parts: 0..<1, faint: true)] }
    var note: String { "" }
    var hasNote: Bool { false }
    var breaks: Bool { false }
    var keepsRows: Bool { false }
    func row(of part: Int, in rows: Int) -> Int { part * rows / Swift.max(1, partCount) }
    var scrolls: Bool { false }
    var isBoxed: Bool { false }
    var showsLetters: Bool { false }
    func places(_ part: Int) -> Int { 0 }
    func partName(_ part: Int) -> String { ArxWords.part(n: String(part + 1)) }
    func number(_ part: Int) -> PartNumber? { nil }
    /// How many parts it has. All of them are places for the dial.
    var partCount: Int { 0 }
    /// The same with what isn't a part of the value, such as the eye of a password.
    var placeCount: Int { partCount }
    var partsThere: Int { isKnown ? placeCount : 1 }
    /// Of its places so many first ones are parts of the value, then come those beside it, such as an eye, and then the one for none.
    private struct Places: Equatable {
        var value = 0, beside = 0
        var hasNone = false
    }
    private var placesNow: Places {
        let beside = isKnown ? placeCount - partCount : 0
        return Places(value: partsThere - beside, beside: beside, hasNone: nonePlace != nil)
    }
    /// How they were when the dial came to one of them, or when there were others last. With another number of letters what comes after them has another number, and nobody goes there by that.
    @ObservationIgnored private var places = Places()
    /// The dial stays on the part that it is on, or is on the last one if there are fewer now. It never comes to an eye or to the place for none by that: the next press would show or take away something
    /// that nobody meant. Who is on one of these stays on it, wherever it is now, and is on the last part if it is gone. For each change of how many there are, also under what is open.
    func stayIn() {
        let was = places, now = placesNow
        guard was != now else { return }
        places = now
        stage?.stops(of: self) { stop in
            let past = stop - was.value, isOnNone = was.hasNone && past == was.beside
            guard past >= 0, isOnNone ? now.hasNone : past < now.beside else { return Swift.max(0, Swift.min(stop, now.value - 1)) }
            return now.value + (isOnNone ? now.beside : past)
        }
    }
    var hasRoomForNone: Bool { allowsEmpty == true && !isRequired }
    var nonePlace: Int? { hasRoomForNone && !isEmpty ? partsThere : nil }
    /// The dial is on that place.
    var isOnNone: Bool { nonePlace.map { stage?.focused === self && stage?.focusedStop == $0 } ?? false }

    // MARK: The same for all

    /// Changes a part of it for a person, and calls back if it is something else then. What has no value goes on from what it begins with, and has one then.
    func edit(_ change: () -> Void) {
        editing {
            if !hasValue { handBegins() }
            hasOne()
            change()
        }
    }
    /// A hand begins one where there is no value.
    func handBegins() {}
    /// The same for a change that may come to nothing, or to none.
    func editing(_ change: () -> Void) {
        let before = inside, wasSaid = isSaid
        willEdit()
        begun.byPerson(change)
        isAnswered = false
        guard !Self.same(inside, before) else {
            isSaid = wasSaid            // Who takes away what isn't there has changed nothing that the app said
            return
        }
        edits += 1
        isOwn()
        begun.byPerson(changedByHand)
        guard !isGone else { return }
        let said = inside
        tell()
        isAnswered = !Self.same(inside, said)
    }
    /// While it was told of the last change the app put something else into it. That is its own, and it hears of none of it: nobody is done with that but who presses Enter.
    @ObservationIgnored var isAnswered = false
    /// Before a person changes it, and after that.
    func willEdit() {}
    func changedByHand() { changed() }

    /// All at once, from a person or another program. False, and nothing changed, if it isn't valid.
    func take(_ text: String) -> Bool {
        var fits = false
        editing { fits = put(text) }
        return fits
    }

    // MARK: When a person is done

    /// Whether it says that. It never goes by time, and not by a part that lets go, as another may follow.
    var ends: Bool { false }
    /// What is in it, to know whether anything is another when they leave. That nobody knows it is another thing than none.
    private var inIt: String { !isKnown ? IsThere.unknown.text("") : isEmpty ? "" : asOne }
    /// The value for that.
    var asOne: String { written }
    /// What was typed is seen, and is no value yet: what is in it is still the one from before. So nobody is done with that.
    var isHalfTyped: Bool { false }
    /// Calls back with it. Only with a value that will do.
    func tellDone() {}
    /// They are, also if nothing is another: they said so.
    func sayDone() {
        guard ends else { return }
        begun.at(inIt)
        stage?.appHeard()
        tellDone()
    }
    override func cameTo() {
        begun.at(inIt)
        places = placesNow
    }
    /// Nobody is done with what was taken away under them, or with what won't do.
    override func goneFrom() { if ends, canBeUsed, isOffered, begun.isOther, isValid { sayDone() } }
    /// While a part is held. What won't do is told to nobody, and stays held.
    override func enterKey() -> Bool {
        guard ends, canType, isHeld else { return false }
        sayDoneAndLetGo()
        return true
    }
    func sayDoneAndLetGo() {
        guard !isHalfTyped else { return refuse(Reason("incomplete")) }
        guard isValid else { return }
        sayDone()
        if !isGone, isHeld { stage?.letGo() }
    }
    /// Somebody gave all of it at once, and has said with that that they are done.
    func takeWholly(_ text: String) -> Outcome {
        guard take(text) else { return .badArguments }
        if !isGone, !isAnswered { sayDone() }
        return .done
    }

    override var standing: [Double] { [Double(edits)] }

    override var saysForm: Bool { true }
    override var takesLetters: Bool { true }
    var isWrong: Bool { refused != nil || whyNot().map { !$0.isQuiet } ?? false }
    /// What was just refused comes first, then what is wrong, and then what it is elsewhere.
    var aside: String {
        if let refused { return refused.words }
        let why = whyNot()
        if !isWrong, !now.isEmpty { return elsewhereWords }
        return isOnNone || saysNone ? ArxWords.none : why?.words ?? note
    }
    /// There is none, and that is as good as any value.
    private var saysNone: Bool { allowsEmpty == true && isEmpty && whyNot() == nil }
    var hasHead: Bool { !label.isEmpty || hasNote || isRequired || !now.isEmpty }
    /// What it is, in the words that others get.
    var saidWords: String { !isKnown ? ArxWords.notKnown : said.isEmpty ? ArxWords.notSet : said }
    /// None, and that nobody knows it, are said once.
    var spoken: String { ArxWords.joined([saidWords, isChanged ? ArxWords.changed : "", refused == nil && now.isEmpty && (!isKnown || isOnNone || saysNone) ? "" : aside]) }

    /// The part that the dial is on.
    var dialed: Int { stage.map { $0.focused === self && !isOnNone ? clamp(0, $0.focusedStop, Swift.max(0, (isKnown ? partCount : 1) - 1)) : 0 } ?? 0 }

    override var stops: Int { partsThere + (nonePlace == nil ? 0 : 1) }
    override var holds: Bool { !isOnNone }
    /// The place for none: that is all of a value in one go. Whoever says it is done with it, and the dial is where another one begins.
    override func activate(_ stop: Int) {
        guard stop == nonePlace, stage?.focus(self, stop: 0) == true else { return }
        forgetTyped()
        forgive()
        _ = takeWholly("")
    }
    override func turned(_ steps: Int) {
        run = ""
        allTyped = ""
        forgive()
        guard isKnown else { return }       // Nobody knows what one step more would be
        change(dialed, by: steps, place: places(dialed) > 0 ? place : nil)
    }
    override func taken() { take(place: 0) }
    override var hasSeveralParts: Bool { places(dialed) > 1 }
    override func nextPart() -> Bool {
        run = ""
        guard place + 1 < places(dialed) else { return false }
        place += 1
        return true
    }
    func take(place: Int) { if place != self.place { self.place = place } }
    func turn(_ part: Int, by steps: Int) { if isKnown { byHand { change(part, by: steps, place: nil) } } }

    // MARK: What a real keyboard types into its parts

    /// Whether what is typed can be for it now.
    var canType: Bool { stage?.reaches(self) == true }

    /// Types a letter into the part that the dial is on, or into the first one, which is held then. A part that is full goes on to the next by itself. What
    /// a part has no use for is for the next one, or left out. Calls back as if someone turned.
    public func enter(_ letter: String) {
        guard canType, !letter.isEmpty else { return }
        forgive()
        guard isHeld || stage?.focus(self, stop: dialed, hold: true) == true else { return }
        let all = allTyped + letter
        if takeWhole(all) { go(to: partsThere - 1) } else { enterLetter(letter) }
        allTyped = isAnswered && !hasValue ? "" : all
    }

    /// Takes away the last letter that was typed here, or else empties the part. If there is nothing left to take away it goes to the part before.
    public func erase() {
        guard canType else { return }
        forgive()
        guard isHeld || stage?.focus(self, stop: dialed, hold: true) == true else { return }
        allTyped = ""
        let part = dialed
        if Letters.count(run) > 1 {
            let rest = Letters.first(run, Letters.count(run) - 1)
            _ = enter(rest, in: part)
            run = rest
        } else if !hasValue {
            go(to: part - 1)            // There is nothing to take away
        } else if part > 0, isBlank(part) {
            go(to: part - 1)
            empty(part - 1)
            isCleared = true
        } else if !isCleared {
            run = ""
            empty(part)
            isCleared = true
        } else if part > 0 {
            go(to: part - 1)
        }
    }

    /// Takes a text as a whole, without the spaces around it, wherever the dial is. If it isn't a value nothing changes and nothing is called back, and
    /// ``refused`` says why, until something else happens here.
    public func paste(_ text: String) {
        let text = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard canType, !text.isEmpty else { return }
        guard take(text) else { return refuse(whyNot(text) ?? Reason("not_valid")) }
        forgetTyped()
        forgive()
    }

    func enterLetter(_ letter: String) {
        let part = dialed
        if let to = goesTo(letter, from: part) {
            // Right after a part that was full by itself, its separator is behind already
            if !run.isEmpty || to != part + 1 { go(to: to) }
            return
        }
        let new = run + letter
        let came = enter(new, in: part)
        // The app says that there is none, or that nobody knows it: what was typed isn't on its way to anything any more
        if came != .refused, isAnswered, !hasValue { return forgetTyped() }
        switch came {
        case .refused:
            guard !run.isEmpty, part + 1 < partsThere else { return }
            go(to: part + 1)        // It is for the next one
            enterLetter(letter)
        case .more:
            run = new
            isCleared = false
        case .full:
            run = new
            isCleared = false
            if part + 1 < partsThere { go(to: part + 1) } else { ended() }
        }
    }

    /// Sets a part from what was typed into it so far.
    func enter(_ run: String, in part: Int) -> Entered { .refused }
    /// The part that a separator goes on to. Nothing if this isn't one.
    func goesTo(_ letter: String, from part: Int) -> Int? { nil }
    /// All that was typed is a value by itself, though it doesn't go part by part: fe80::1.
    func takeWhole(_ text: String) -> Bool { false }
    /// There can be nothing in a part, and that is so.
    func isBlank(_ part: Int) -> Bool { false }
    func empty(_ part: Int) { _ = enter("0", in: part) }
    /// The last part is full.
    func ended() {}

    /// Holds another part.
    func go(to part: Int) {
        stage?.focus(self, stop: clamp(0, part, partsThere - 1), hold: true)
        run = ""
        isCleared = false
    }

    func forgetTyped() {
        run = ""
        allTyped = ""
        isCleared = false
    }

    func refuse(_ why: Reason) { refused = why }
    func forgive() { if refused != nil { refused = nil } }

    override func stopReached(_ stop: Int) {
        places = placesNow
        forgetTyped()
        forgive()
    }
    override func left() { forgive() }
    override func changed() {
        stayIn()
        super.changed()
        forgive()
        if ends { begun.has(inIt) }
    }

    // MARK: For others

    /// What a form knows about it, for others.
    func say(_ one: inout Affordance) {
        one.required = isRequired
        one.whyNot = whyNot()
    }

    /// Its label, or what it is.
    var called: String { label.isEmpty ? what : label }

    /// An action with all that is in it, and its parts that are numbers.
    override public var affordances: [Affordance] {
        let name = called
        var whole = about(.action)
        whole.label = ArxWords.labelAndValue(label: name, value: saidWords)
        say(&whole)
        return [whole] + (0..<partCount).compactMap(number).map { number in
            var one = about(.range)
            one.id += number.ending
            (one.changed, one.now) = (false, "")        // The whole says so
            one.label = ArxWords.labelAndPart(label: name, part: number.name)
            (one.value, one.min, one.max, one.step) = (Double(number.value), Double(number.min), Double(number.max), Double(number.step))
            one.isKnown = isKnown
            one.says = number.says.isEmpty || !isKnown ? nil : number.says
            return one
        }
    }

    /// Sets all of it, or one of its parts.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard id != self.id else {
            switch operation {
            case .write(let text): return takeWholly(text)
            case .invoke(.some(let text)): return takeWholly(text)
            case .invoke:
                stage?.turn(to: self, stop: dialed)
                return .done
            case .set: return .badArguments
            default: return .unsupported
            }
        }
        guard let part = (0..<partCount).first(where: { number($0).map { self.id + $0.ending == id } ?? false }), let now = number(part) else { return .unknown }
        switch operation {
        case .nudge(let delta):
            guard isKnown else { return .noEffect }
            let before = changes
            change(part, by: delta, place: nil)
            if changes == before { return .noEffect }       // Also all the way around. It is done if the app was told, whatever that made of it
        case .set(let value):
            guard value >= Double(now.min), value <= Double(now.max) else { return .badArguments }
            guard setPart(part, to: whole(value)) else { return .badArguments }
        case .write: return .badArguments
        default: return .unsupported
        }
        return .done
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(FieldFace(model: self)) }

    /// From code, for one that is a number.
    func set(_ number: FieldNumber?) -> Bool {
        guard let number else {
            setUnknown()
            return true
        }
        return put(number.description)
    }

    // One number and nothing else is a range itself

    func numberAffordance(_ value: Int, _ min: Int, _ max: Int, now: String = "") -> [Affordance] {
        var one = about(.range)
        one.label = now.isEmpty || !hasValue ? called : ArxWords.labelAndValue(label: called, value: now)
        one.isKnown = hasValue          // It has no number then. Whether there is none, or nobody knows it, is in its words
        if isEmpty { one.says = ArxWords.notSet }
        (one.value, one.min, one.max) = (Double(value), Double(min), Double(max))
        say(&one)
        return [one]
    }

    /// To its end and no further, as others see a number and not a wheel.
    func operate(_ operation: ArxOperation, on value: Int, _ min: Int, _ max: Int, write: (Int) -> String = { String($0) }) -> Outcome {
        switch operation {
        case .nudge(let delta):
            guard hasValue else { return .noEffect }
            let to = clamp(min, value + clamp(min - max, delta, max - min), max)
            return to != value && take(write(to)) ? .done : .noEffect
        case .write(let text): return takeWholly(text)
        case .set(let to): return to >= Double(min) && to <= Double(max) ? takeWholly(write(whole(to))) : .badArguments
        default: return .unsupported
        }
    }
}

// MARK: - Addresses

extension FieldPiece {
    static func address(_ address: IPv4, empty: Bool = false) -> [FieldPiece] {
        (0..<4).flatMap { part in
            (part > 0 ? [between(".", before: part)] : []) + [FieldPiece(text: empty ? "-" : String(address[part]), parts: part..<part + 1, digits: 3)]
        }
    }

    static func address(_ address: IPv6, open: Bool) -> [FieldPiece] {
        guard open else { return address.pieces.map { FieldPiece(text: $0.text, parts: $0.groups, room: $0.groups.isEmpty ? .none : .usual) } }
        return (0..<8).flatMap { part in
            (part > 0 ? [between(":", before: part)] : []) + [FieldPiece(text: hexText(UInt32(address[part]), digits: 4), parts: part..<part + 1, digits: 4, hex: true)]
        }
    }
}

/// A number of so many hex digits after turning one of them, or all of it.
private func hexTurned(_ value: Int, by steps: Int, place: Int?, digits: Int) -> Int {
    guard let place else { return ArxenalMath.turned(value, by: steps, of: 1 << (4 * digits)) }
    let shift = 4 * (digits - 1 - place)
    return value & ~(15 << shift) | ArxenalMath.turned(value >> shift & 15, by: steps, of: 16) << shift
}

private func byteNumber(_ address: IPv4, _ part: Int) -> PartNumber {
    PartNumber(ending: "-part-\(part + 1)", name: ArxWords.part(n: String(part + 1)), value: address[part], max: 255)
}

/// The model of an IPv4 address.
@MainActor @Observable public final class Ipv4FieldModel: FieldModel<Ipv4FieldOptions> {
    private var address = IPv4()

    /// Makes one.
    public init(_ options: Ipv4FieldOptions = Ipv4FieldOptions()) {
        super.init(options, what: "address")
        start(options)
    }

    override func value(in options: Ipv4FieldOptions) -> String? { options.value }
    override var takesNonsenseForNone: Bool { true }
    override func reset() { address = IPv4() }
    /// One of the wrong kind stays: then it says so.
    override func read(_ text: String) -> Bool { IPv4(text).map { address = $0 } != nil }
    override func readNothing() -> Bool {
        reset()
        return true
    }

    /// The address, or an empty text.
    public var value: String { hasValue ? written : "" }

    private func problem(_ address: IPv4) -> Reason? {
        switch options.kind {
        case .any: nil
        case .private: address.isPrivate ? nil : Reason("not_private")
        case .host: address.whyNotForADevice(prefix: options.prefix).map(Reason.init)
        }
    }

    override func whyItWont() -> Reason? { problem(address) }
    override public func whyNot(_ text: String) -> Reason? { text.isEmpty ? noValue : IPv4(text).map(problem) ?? Reason("not_ipv4") }

    /// Sets it from code. False, and nothing changed, if it isn't valid. Doesn't call `onChange`.
    @discardableResult public func setValue(_ text: String) -> Bool { put(text) }

    override var written: String { address.description }
    override func tell() { calls.onChange?(value, isValid) }
    override var ends: Bool { true }
    override func tellDone() { calls.onDone?(value) }
    override func change(_ part: Int, by steps: Int, place: Int?) {
        edit { address[part] = ArxenalMath.turned(address[part], by: steps, of: 256) }
    }
    override func pieces(open: Bool) -> [FieldPiece] { FieldPiece.address(address, empty: !hasValue) }
    override var partCount: Int { 4 }
    override var hasNote: Bool { options.kind != .any }
    override func number(_ part: Int) -> PartNumber? { byteNumber(address, part) }
    override var endings: [String] { ["", "-part-1", "-part-2", "-part-3", "-part-4"] }
    override func goesTo(_ letter: String, from part: Int) -> Int? { [".", ",", " "].contains(letter) ? part + 1 : nil }
    override func enter(_ run: String, in part: Int) -> Entered {
        .number(run, most: 255) { byte in
            edit { address[part] = byte }
        }
    }
}

/// The model of an IPv6 address. It is shortened as long as nothing is held. Then all groups show.
@MainActor @Observable public final class Ipv6FieldModel: FieldModel<Ipv6FieldOptions> {
    private var address = IPv6()

    /// Makes one.
    public init(_ options: Ipv6FieldOptions = Ipv6FieldOptions()) {
        super.init(options, what: "address")
        start(options)
    }

    override func value(in options: Ipv6FieldOptions) -> String? { options.value }
    override func reset() { address = IPv6() }
    override func read(_ text: String) -> Bool { IPv6(text).map { address = $0 } != nil }

    /// The address, shortened as RFC 5952 says. An empty text if there is none.
    public var value: String { hasValue ? written : "" }
    /// Sets it from code. False, and nothing changed, if it isn't valid. Doesn't call `onChange`.
    @discardableResult public func setValue(_ text: String) -> Bool { put(text) }
    override public func whyNot(_ text: String) -> Reason? { text.isEmpty ? noValue : IPv6(text) == nil ? Reason("not_ipv6") : nil }

    override var written: String { address.description }
    override func tell() { calls.onChange?(value) }
    override var ends: Bool { true }
    override func tellDone() { calls.onDone?(value) }
    override func change(_ part: Int, by steps: Int, place: Int?) {
        edit { address[part] = UInt16(hexTurned(Int(address[part]), by: steps, place: place, digits: 4)) }
    }
    override func pieces(open: Bool) -> [FieldPiece] {
        guard !hasValue else { return FieldPiece.address(address, open: open) }
        return open ? FieldPiece.address(address, open: true).map(\.blank) : [FieldPiece(text: "-", parts: 0..<8)]
    }
    override var partCount: Int { 8 }
    override func places(_ part: Int) -> Int { options.byDigit ? 4 : 0 }
    override func partName(_ part: Int) -> String { ArxWords.partGroup(n: String(part + 1)) }
    // The dial may be on a group that "::" stands for
    override var note: String { focusedStop == nil ? "" : ArxWords.groupOf(n: String(dialed + 1), all: String(partCount)) }
    override var hasNote: Bool { true }
    override var breaks: Bool { true }
    override func goesTo(_ letter: String, from part: Int) -> Int? { [":", " "].contains(letter) ? part + 1 : nil }
    override func takeWhole(_ text: String) -> Bool { text.contains("::") && take(text) }
    override func enter(_ run: String, in part: Int) -> Entered { .hex(run, digits: 4) { group in edit { address[part] = UInt16(group) } } }
}

/// The model of the length of a network's prefix.
@MainActor @Observable public final class PrefixFieldModel: FieldModel<PrefixFieldOptions> {
    private var prefix = 24

    /// Makes one.
    public init(_ options: PrefixFieldOptions = PrefixFieldOptions()) {
        super.init(options, what: "prefix")
        start(options)
    }

    override func given(_ new: PrefixFieldOptions, before old: PrefixFieldOptions) {
        super.given(new, before: old)
        if prefix > most { start(new) }
    }
    override func shows(_ new: PrefixFieldOptions, otherThan old: PrefixFieldOptions) -> Bool { new.family != old.family }
    override func value(in options: PrefixFieldOptions) -> String? { options.value?.description }
    override func reset() { prefix = options.family == .v4 ? 24 : 64 }
    override func read(_ text: String) -> Bool { number(in: text).map { prefix = $0 } != nil }

    private var most: Int { options.family.most }
    /// The length. ``FieldNumber/empty`` while there is none, and nothing while nobody knows it.
    public var value: FieldNumber? { isKnown ? isEmpty ? .empty : .number(prefix) : nil }
    /// Sets it from code. False, and nothing changed, if it isn't valid. `nil`: nobody knows it. Doesn't call `onChange`.
    @discardableResult public func setValue(_ prefix: FieldNumber?) -> Bool { set(prefix) }
    /// The same with a number that is there.
    @discardableResult public func setValue(_ prefix: Int) -> Bool { put(String(prefix)) }
    /// The same from "/24" or "24".
    @discardableResult public func setText(_ text: String) -> Bool { put(text) }
    private func number(in text: String) -> Int? { plainNumber(text.hasPrefix("/") ? text.dropFirst() : text[...], most: most) }
    override public func whyNot(_ text: String) -> Reason? { text.isEmpty ? noValue : number(in: text) == nil ? Reason("not_a_prefix") : nil }

    override var written: String { "/\(prefix)" }
    override func tell() { value.map { calls.onChange?($0) } }
    override var ends: Bool { true }
    override func tellDone() { value.map { calls.onDone?($0) } }
    override func change(_ part: Int, by steps: Int, place: Int?) { edit { prefix = ArxenalMath.turned(prefix, by: steps, of: most + 1) } }
    override func pieces(open: Bool) -> [FieldPiece] { [FieldPiece(text: hasValue ? written : "/-", parts: 0..<1, digits: options.family == .v4 ? 3 : 4)] }
    override var partCount: Int { 1 }
    override func partName(_ part: Int) -> String { ArxWords.partPrefix }
    override func goesTo(_ letter: String, from part: Int) -> Int? { letter == "/" ? 0 : nil }
    override func enter(_ run: String, in part: Int) -> Entered { .number(run, most: most) { prefix in edit { self.prefix = prefix } } }
    override var note: String { options.family == .v4 && hasValue ? IPv4.mask(prefix).description : "" }
    override var hasNote: Bool { options.family == .v4 }
    override public var affordances: [Affordance] { numberAffordance(prefix, 0, most) }
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome { operate(operation, on: prefix, 0, most) }
}

/// The model of a subnet mask: one of the 33 that there are.
@MainActor @Observable public final class MaskFieldModel: FieldModel<MaskFieldOptions> {
    /// The length of the prefix that it stands for.
    public private(set) var prefix = 24

    /// Makes one.
    public init(_ options: MaskFieldOptions = MaskFieldOptions()) {
        super.init(options, what: "mask")
        start(options)
    }

    override func value(in options: MaskFieldOptions) -> String? { options.value }
    override func reset() { prefix = 24 }
    override func read(_ text: String) -> Bool { IPv4(text)?.prefix.map { prefix = $0 } != nil }

    /// The mask. An empty text if there is none.
    public var value: String { hasValue ? written : "" }
    /// Sets it from code. False, and nothing changed, if it isn't a mask. Doesn't call `onChange`.
    @discardableResult public func setValue(_ text: String) -> Bool { put(text) }
    override public func whyNot(_ text: String) -> Reason? { text.isEmpty ? noValue : IPv4(text)?.prefix == nil ? Reason("not_a_mask") : nil }

    override var written: String { IPv4.mask(prefix).description }
    override func tell() { calls.onChange?(value) }
    override var ends: Bool { true }
    override func tellDone() { calls.onDone?(value) }
    override var isHalfTyped: Bool { !run.isEmpty && whyNot(run) != nil }
    override func change(_ part: Int, by steps: Int, place: Int?) { edit { prefix = ArxenalMath.turned(prefix, by: steps, of: 33) } }
    override func pieces(open: Bool) -> [FieldPiece] { [FieldPiece(text: open && !run.isEmpty ? run : hasValue ? value : "-.-.-.-", parts: 0..<1, digits: open ? 12 : 0)] }
    override var partCount: Int { 1 }
    override func partName(_ part: Int) -> String { ArxWords.partMask }
    /// While someone types a mask it isn't one yet.
    override func enter(_ run: String, in part: Int) -> Entered {
        guard run.utf8.count <= 15, run.utf8.allSatisfy({ (48...57).contains($0) || $0 == UInt8(ascii: ".") }) else { return .refused }
        _ = take(run)
        return .more
    }
    override func empty(_ part: Int) {}
    override var note: String { hasValue ? "/\(prefix)" : "" }
    override var hasNote: Bool { true }
    /// The length of its prefix, which is the only number that it has.
    override public var affordances: [Affordance] { numberAffordance(prefix, 0, 32, now: value) }
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome { operate(operation, on: prefix, 0, 32) { IPv4.mask($0).description } }
}

/// The model of an address of either family with its prefix. The address may be any in the network, and stays as it was set.
@MainActor @Observable public final class CidrFieldModel: FieldModel<CidrFieldOptions> {
    private var one = CidrFieldModel.begins

    /// Makes one.
    public init(_ options: CidrFieldOptions = CidrFieldOptions()) {
        super.init(options, what: "network")
        start(options)
    }

    private static let begins = Network(.v4(IPv4(bits: 0xC0A80100)), prefix: 24)
    override func value(in options: CidrFieldOptions) -> String? { options.value }
    override func reset() { one = Self.begins }
    override func read(_ text: String) -> Bool { Network(text).map { one = $0 } != nil }

    /// The address as it was set, a slash and the prefix. An empty text if there is none.
    public var value: String { hasValue ? written : "" }
    /// Sets it from code, also to one of the other family. False, and nothing changed, if it isn't valid. Doesn't call `onChange`.
    @discardableResult public func setValue(_ text: String) -> Bool { put(text) }
    override public func whyNot(_ text: String) -> Reason? { text.isEmpty ? noValue : Network(text) == nil ? Reason("not_a_network") : nil }
    /// The prefix's length.
    public var prefix: Int { one.prefix }
    /// The first address of the network.
    public var network: String { one.network }
    /// The first address for a device.
    public var firstHost: String { one.firstHost }
    /// The last address for a device.
    public var lastHost: String { one.lastHost }
    /// The address that is for all in it. Empty where there is none.
    public var broadcast: String { one.broadcast }
    /// How many devices fit, as a text: 254, or 2^64 for IPv6.
    public var hosts: String { one.hosts }

    private var isV6: Bool { one.isV6 }
    private var addresses: Int { isV6 ? 8 : 4 }
    override var written: String { one.description }
    override func tell() { calls.onChange?(value) }
    override var ends: Bool { true }
    override func tellDone() { calls.onDone?(value) }
    override func change(_ part: Int, by steps: Int, place: Int?) {
        edit {
            if part == addresses {
                one.prefix = ArxenalMath.turned(one.prefix, by: steps, of: one.most + 1)
                return
            }
            switch one.address {
            case .v4(var address):
                address[part] = ArxenalMath.turned(address[part], by: steps, of: 256)
                one.address = .v4(address)
            case .v6(var address):
                address[part] = UInt16(hexTurned(Int(address[part]), by: steps, place: place, digits: 4))
                one.address = .v6(address)
            }
        }
    }
    override func pieces(open: Bool) -> [FieldPiece] {
        let address = switch one.address {
        case .v4(let one): FieldPiece.address(one, empty: !hasValue)
        case .v6(let one): FieldPiece.address(one, open: open)
        }
        return address + [FieldPiece(text: hasValue ? "/\(prefix)" : "/-", parts: addresses..<addresses + 1, digits: isV6 ? 4 : 3)]
    }
    override var partCount: Int { addresses + 1 }
    override func places(_ part: Int) -> Int { options.byDigit && isV6 && part < 8 ? 4 : 0 }
    override func partName(_ part: Int) -> String { part == addresses ? ArxWords.partPrefix : isV6 ? ArxWords.partGroup(n: String(part + 1)) : ArxWords.part(n: String(part + 1)) }
    override var note: String { !hasValue ? "" : isV6 ? ArxWords.addresses(n: prefix == 128 ? "1" : hosts) : ArxWords.hosts(n: hosts) }
    override var hasNote: Bool { true }
    override var breaks: Bool { true }
    override func row(of part: Int, in rows: Int) -> Int {
        guard isV6 else { return part * rows / 5 }
        return rows == 3 ? part / 4 : min(part, 7) * rows / 8      // Of three, the last one is for the prefix
    }
    override func number(_ part: Int) -> PartNumber? {
        if part == addresses { return PartNumber(ending: "-prefix", name: ArxWords.partPrefix, value: prefix, max: one.most) }
        guard case .v4(let address) = one.address else { return nil }
        return byteNumber(address, part)
    }
    override var endings: [String] { ["", "-part-1", "-part-2", "-part-3", "-part-4", "-prefix"] }
    override func goesTo(_ letter: String, from part: Int) -> Int? {
        letter == "/" ? addresses : letter == " " || (isV6 ? letter == ":" : [".", ","].contains(letter)) ? part + 1 : nil
    }
    /// Also one of the other family.
    override func takeWhole(_ text: String) -> Bool { text.contains("/") && take(text) }
    override func enter(_ run: String, in part: Int) -> Entered {
        if part == addresses { return .number(run, most: one.most) { prefix in edit { one.prefix = prefix } } }
        switch one.address {
        case .v4(var address):
            return .number(run, most: 255) { byte in
                address[part] = byte
                edit { one.address = .v4(address) }
            }
        case .v6(var address):
            return .hex(run, digits: 4) { group in
                address[part] = UInt16(group)
                edit { one.address = .v6(address) }
            }
        }
    }
}

/// The model of a port. Its parts are the five digits, and turning one goes through those that give a port.
@MainActor @Observable public final class PortFieldModel: FieldModel<PortFieldOptions> {
    private var port = 80

    /// Makes one.
    public init(_ options: PortFieldOptions = PortFieldOptions()) {
        super.init(options, what: "port")
        start(options)
    }

    override func given(_ new: PortFieldOptions, before old: PortFieldOptions) {
        super.given(new, before: old)
        if hasValue, port < lowest { start(new) }
    }
    override func value(in options: PortFieldOptions) -> String? { options.value?.description }
    override func reset() { port = 80 }
    override func read(_ text: String) -> Bool { Ports.number(text, allowZero: options.allowZero).map { port = $0 } != nil }

    private var lowest: Int { options.allowZero ? 0 : 1 }
    /// The port. ``FieldNumber/empty`` while there is none, and nothing while nobody knows it.
    public var value: FieldNumber? { isKnown ? isEmpty ? .empty : .number(port) : nil }
    /// Sets it from code. False, and nothing changed, if it isn't valid. `nil`: nobody knows it. Doesn't call `onChange`.
    @discardableResult public func setValue(_ port: FieldNumber?) -> Bool { set(port) }
    /// The same with a number that is there.
    @discardableResult public func setValue(_ port: Int) -> Bool { put(String(port)) }
    /// The same from a text.
    @discardableResult public func setText(_ text: String) -> Bool { put(text) }
    override public func whyNot(_ text: String) -> Reason? { text.isEmpty ? noValue : Ports.number(text, allowZero: options.allowZero) == nil ? Reason("not_a_port") : nil }

    override var written: String { String(port) }
    override func tell() { value.map { calls.onChange?($0) } }
    override var ends: Bool { true }
    override func tellDone() { value.map { calls.onDone?($0) } }
    override func change(_ part: Int, by steps: Int, place: Int?) { edit { port = Ports.turned(port, digit: part, by: steps, allowZero: options.allowZero) } }
    override func pieces(open: Bool) -> [FieldPiece] {
        guard hasValue else { return (0..<5).map { FieldPiece(text: "-", parts: $0..<$0 + 1, digits: 1, room: .some) } }
        let digits = Array(written), zeros = 5 - digits.count, shows = open || focusedStop != nil
        return (0..<5).map { part in        // Zeros in front only show where the dial could go to them
            FieldPiece(text: part < zeros ? shows ? "0" : "" : String(digits[part - zeros]), parts: part..<part + 1, digits: 1, faint: part < zeros, room: .some)
        }
    }
    override var partCount: Int { 5 }
    override func partName(_ part: Int) -> String { [ArxWords.tenThousands, ArxWords.thousands, ArxWords.hundreds, ArxWords.tens, ArxWords.ones][clamp(0, part, 4)] }
    /// A number is typed from its first digit on, wherever the dial is, and is at the end then.
    override func enterLetter(_ letter: String) {
        if whyNot(letter) == nil {
            beginsEmpty()
            if dialed != partCount - 1 { go(to: partCount - 1) }
        }
        super.enterLetter(letter)
    }
    override func enter(_ run: String, in part: Int) -> Entered { take(run) ? .more : .refused }
    override func empty(_ part: Int) { _ = take(String(lowest)) }
    override var note: String { options.names && hasValue ? Ports.name(port) ?? "" : "" }
    override var hasNote: Bool { options.names }
    override public var affordances: [Affordance] { numberAffordance(port, lowest, 65535) }
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome { operate(operation, on: port, lowest, 65535) }
}

/// The model of a MAC address.
@MainActor @Observable public final class MacFieldModel: FieldModel<MacFieldOptions> {
    private var mac = MAC()

    /// Makes one.
    public init(_ options: MacFieldOptions = MacFieldOptions()) {
        super.init(options, what: "mac_address")
        start(options)
    }

    override func value(in options: MacFieldOptions) -> String? { options.value }
    override func reset() { mac = MAC() }
    override func read(_ text: String) -> Bool { MAC(text).map { mac = $0 } != nil }

    /// The address, in small letters and with its separator. An empty text if there is none.
    public var value: String { hasValue ? written : "" }
    /// Sets it from code, in any of the three ways of writing one. False, and nothing changed, if it isn't valid. Doesn't call `onChange`.
    @discardableResult public func setValue(_ text: String) -> Bool { put(text) }
    override public func whyNot(_ text: String) -> Reason? { text.isEmpty ? noValue : MAC(text) == nil ? Reason("not_a_mac") : nil }
    /// Whether a program made it up, rather than a manufacturer.
    public var isLocal: Bool { mac.isLocal }
    /// Whether it is for several devices.
    public var isMulticast: Bool { mac.isMulticast }

    override var written: String { mac.text(separator: options.separator) }
    override func tell() { calls.onChange?(value) }
    override var ends: Bool { true }
    override func tellDone() { calls.onDone?(value) }
    override func change(_ part: Int, by steps: Int, place: Int?) { edit { mac[part] = UInt8(hexTurned(Int(mac[part]), by: steps, place: nil, digits: 2)) } }
    override func pieces(open: Bool) -> [FieldPiece] {
        let bare = options.separator.isEmpty
        return (0..<6).flatMap { part in
            (part > 0 && !bare ? [FieldPiece.between(options.separator, before: part)] : [])
                + [FieldPiece(text: hasValue ? hexText(UInt32(mac[part]), digits: 2) : "--", parts: part..<part + 1, digits: 2, hex: true, room: bare ? .some : .usual)]
        }
    }
    override var partCount: Int { 6 }
    override func partName(_ part: Int) -> String { ArxWords.partByte(n: String(part + 1)) }
    override var note: String { !hasValue ? "" : isMulticast ? isLocal ? ArxWords.localMulticast : ArxWords.multicast : isLocal ? ArxWords.local : "" }
    override func goesTo(_ letter: String, from part: Int) -> Int? { [":", "-", " "].contains(letter) ? part + 1 : nil }
    override func enter(_ run: String, in part: Int) -> Entered { .hex(run, digits: 2) { byte in edit { mac[part] = UInt8(byte) } } }
    override var hasNote: Bool { true }
    override var breaks: Bool { stage?.metrics.tiny ?? false }
}

/// The model of bytes in hex. By touch the keyboard writes over them, and they count once all are there.
@MainActor @Observable public final class HexFieldModel: FieldModel<HexFieldOptions>, Typing {
    private var all: [UInt8]
    /// Digits, while the keyboard is open.
    private var draft = ""
    let keys = TypingState()

    /// Makes one.
    public init(_ options: HexFieldOptions = HexFieldOptions()) {
        all = Array(repeating: 0, count: Self.count(options))
        super.init(options, what: "bytes")
        start(options)
    }

    private static func count(_ options: HexFieldOptions) -> Int { clamp(1, options.bytes, 32) }
    override func given(_ new: HexFieldOptions, before old: HexFieldOptions) {
        let isOther = Self.count(new) != all.count
        super.given(new, before: old)
        if isOther, Self.count(new) != all.count { start(new) }
    }
    override func shows(_ new: HexFieldOptions, otherThan old: HexFieldOptions) -> Bool { Self.count(new) != Self.count(old) }
    override func value(in options: HexFieldOptions) -> String? { options.value }
    override func reset() { all = Array(repeating: 0, count: Self.count(options)) }
    override func read(_ text: String) -> Bool { Octets.read(text, count: Self.count(options)).map { all = $0 } != nil }

    /// The bytes as text. An empty one if there are none.
    public var value: String { hasValue ? written : "" }
    /// The bytes as numbers. None if there are none.
    public var bytes: [UInt8] { hasValue ? all : [] }
    /// Sets it from code. False, and nothing changed, if it isn't valid. Doesn't call `onChange`.
    @discardableResult public func setValue(_ text: String) -> Bool { put(text) }
    override public func whyNot(_ text: String) -> Reason? { text.isEmpty ? noValue : Octets.whyNot(text, count: all.count).map(Reason.init) }

    override var written: String { Octets.text(all, separator: options.separator, group: options.group) }
    override func tell() { calls.onChange?(value) }
    override var ends: Bool { true }
    override func tellDone() { calls.onDone?(value) }
    override func change(_ part: Int, by steps: Int, place: Int?) {
        edit { if all.indices.contains(part) { all[part] = UInt8(hexTurned(Int(all[part]), by: steps, place: place, digits: 2)) } }
    }
    override func pieces(open: Bool) -> [FieldPiece] {
        let apart = !options.separator.isEmpty, close = !apart || options.group > 1, on = focusedStop == nil || all.count < 2 || !close ? nil : dialed
        return all.indices.flatMap { part in
            (part > 0 && apart && part % max(1, options.group) == 0 ? [FieldPiece.between(options.separator, before: part)] : [])
                + [FieldPiece(text: digits(of: part), parts: part..<part + 1, digits: 2, hex: true, room: !close || on == nil ? .usual : on == part ? .much : .none)]
        }
    }
    override var said: String { keys.hasSystem ? draft : value }
    override func drawn(open: Bool) -> [FieldPiece] { keys.hasSystem ? pieces(open: open) : super.drawn(open: open) }
    /// What the keyboard of the system writes shows here, as nothing else does.
    private func digits(of part: Int) -> String { keys.hasSystem ? Letters.all(draft).dropFirst(2 * part).prefix(2).joined() : hasValue ? hexText(UInt32(all[part]), digits: 2) : "--" }
    override var partCount: Int { all.count }
    override func places(_ part: Int) -> Int { options.byDigit ? 2 : 0 }
    override func partName(_ part: Int) -> String { ArxWords.partByte(n: String(part + 1)) }
    override var note: String { keys.hasSystem ? typedNote : focusedStop != nil && all.count > 1 ? ArxWords.byteOf(n: String(dialed + 1), all: String(all.count)) : "" }
    override func goesTo(_ letter: String, from part: Int) -> Int? { [":", "-", " "].contains(letter) ? part + 1 : nil }
    override func enter(_ run: String, in part: Int) -> Entered { .hex(run, digits: 2) { byte in edit { all[part] = UInt8(byte) } } }
    override var hasNote: Bool { true }
    override var breaks: Bool { all.count > 1 }
    /// The same number in each row, in whole groups if they are marked.
    override func row(of part: Int, in rows: Int) -> Int {
        let whole = !options.separator.isEmpty && options.group > 1 ? options.group : all.count >= 8 ? 4 : 1
        return min(part / (((all.count + rows - 1) / rows + whole - 1) / whole * whole), rows - 1)
    }

    // MARK: Typing

    var typed: String { draft }
    var typedName: String { label }
    var heardName: String { called }
    var typedNote: String { refused?.words ?? ArxWords.digitsOf(n: String(draft.count), all: String(2 * all.count)) }
    var isTypedFine: Bool { draft.count == 2 * all.count }
    var typedLayout: KeyLayout { .hex }

    override func tappedBeside(_ stop: Int) { if stop == nonePlace || isHeld || stage?.metrics.input == .dialOnly { super.tappedBeside(stop) } else { openKeys(at: stop) } }

    /// Opens the keyboard at a byte. Nothing counts before all digits are there and it is done.
    func openKeys(at part: Int) {
        guard !isTyping else { return }
        stage?.focus(self, stop: part)
        draft = hasValue ? Octets.text(all) : ""
        startTyping(caret: hasValue ? 2 * part : 0)
    }

    /// While all digits are there, one that is typed takes the place of the next.
    func takeKey(_ key: String, caret: inout Int) {
        forgive()
        caret = clamp(0, caret, draft.count)
        if key == "delete" {
            guard caret > 0 else { return }
            caret -= 1
            draft = Letters.removing(at: caret, from: draft)
        } else if Octets.isDigit(key), caret < 2 * all.count {
            if isTypedFine { draft = Letters.removing(at: caret, from: draft) }
            draft = Letters.inserting(Letters.lower(key), in: draft, at: caret)
            caret += 1
        }
    }

    func reached(caret: Int) { showCaret(at: caret / 2) }

    func takeTyped(_ text: String) -> Bool {
        guard let bytes = Octets.read(text, count: all.count) else { return false }
        draft = Octets.text(bytes)
        return true
    }

    func pasteTyped(_ text: String, caret: inout Int) -> Bool {
        let text = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return true }
        guard takeTyped(text) else {
            refuse(whyNot(text) ?? Reason("not_valid"))
            return false
        }
        forgive()
        caret = draft.count
        return true
    }

    /// The key for it is the Enter of a keyboard on the screen: somebody gave all of it, and means that.
    func typingDone() { _ = takeWholly(draft) }
}

/// The model of a code: a box for each digit. A press goes on to the next one.
@MainActor @Observable public final class CodeFieldModel: FieldModel<CodeFieldOptions>, Typing {
    /// Nothing is an empty box.
    private var boxes: [String]
    private var wrongWords = ""
    let keys = TypingState()

    /// Makes one.
    public init(_ options: CodeFieldOptions = CodeFieldOptions()) {
        boxes = Array(repeating: "", count: clamp(1, options.digits, 12))
        super.init(options, what: "code")
        start(options)
    }

    override func given(_ new: CodeFieldOptions, before old: CodeFieldOptions) {
        super.given(new, before: old)
        if clamp(1, new.digits, 12) != boxes.count || new.letters != old.letters { start(new) }
    }
    override func value(in options: CodeFieldOptions) -> String? { options.value }
    override var isEmptyByItself: Bool { true }
    override public var isEmpty: Bool { isKnown && boxes.allSatisfy(\.isEmpty) }
    override func reset() {
        boxes = Array(repeating: "", count: clamp(1, options.digits, 12))
        wrongWords = ""
    }
    /// Half a code as well: 12, or 1-3 with an empty box between. The same again changes nothing, also not that it was wrong.
    override func read(_ text: String) -> Bool {
        guard let new = filled(by: text) else { return false }
        if new != boxes { (boxes, wrongWords) = (new, "") }
        return true
    }

    /// The boxes that a text fills. Nothing if it isn't a code, nor half of one.
    private func filled(by text: String) -> [String]? {
        let all = Letters.all(normal(text)).map { $0 == "-" ? "" : $0 }, wheel = Letters.all(wheel)
        guard all.count <= boxes.count, all.allSatisfy({ $0.isEmpty || wheel.contains($0) }) else { return nil }
        return all + Array(repeating: "", count: boxes.count - all.count)
    }

    /// The code, or empty until all boxes are full.
    public var value: String { isFull ? boxes.joined() : "" }
    /// Whether all boxes are full.
    public var isFull: Bool { !boxes.contains("") }
    /// What is in the boxes: a hyphen for an empty one that others come after, and nothing for those at the end. 12 and 1-3 are half codes.
    public var entered: String {
        let last = boxes.lastIndex { !$0.isEmpty } ?? -1
        return boxes[...last].map { $0.isEmpty ? "-" : $0 }.joined()
    }
    /// Sets a whole code from code, or empties it. False, and nothing changed, if it isn't one. Doesn't call back.
    @discardableResult public func setValue(_ text: String) -> Bool { put(text) }
    /// Starts over, and says so until something is entered. Without words it says the reason not_right. Doesn't call back: an app that keeps the value
    /// sets it to nothing.
    public func wrong(_ why: String = "") {
        _ = put("")
        wrongWords = why.isEmpty ? Reason.words("not_right") : why
        changed()
    }

    private var wheel: String { options.letters ? "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ" : "0123456789" }
    private func normal(_ text: String) -> String { options.letters ? Letters.upper(text) : text }

    override func whyItWont() -> Reason? {
        if !wrongWords.isEmpty { return Reason(id: "not_right", words: wrongWords) }
        return isFull ? nil : isEmpty ? noValue : Reason("incomplete")
    }
    override public func whyNot(_ text: String) -> Reason? {
        let code = Letters.all(normal(text))
        guard code.count <= boxes.count, code.allSatisfy({ Letters.all(wheel).contains($0) }) else { return Reason("not_a_code") }
        return code.isEmpty ? noValue : code.count < boxes.count ? Reason("incomplete") : nil
    }

    override var written: String { boxes.map { $0.isEmpty ? "-" : $0 }.joined() }
    override func tell() { calls.onChange?(entered, isValid) }
    override func put(_ text: String) -> Bool {
        guard text.isEmpty || whyNot(text) == nil else { return false }
        isOwn()
        hasOne()
        boxes = text.isEmpty ? boxes.map { _ in "" } : Letters.all(normal(text))
        wrongWords = ""
        changed()
        return true
    }
    /// Somebody gave all of it, so it is done, also if it is the same. None is a value only where that was said.
    override func take(_ text: String) -> Bool {
        guard !text.isEmpty || allowsEmpty == true && mayBeEmpty, super.take(text) else { return false }
        if !isGone, !isAnswered { calls.onDone?(value) }
        return true
    }
    /// Around, with nothing in it between the last and the first.
    override func change(_ part: Int, by steps: Int, place: Int?) {
        let all = Letters.all(wheel) + [""]
        guard boxes.indices.contains(part), let now = all.firstIndex(of: boxes[part]) else { return }
        edit {
            boxes[part] = all[ArxenalMath.turned(now, by: steps, of: all.count)]
            wrongWords = ""
        }
    }
    override func nextPart() -> Bool {
        let now = dialed
        guard now + 1 < partsThere else {
            forgetTyped()
            if isFull { calls.onDone?(value) }          // Whoever presses on the last one means what is there
            return false
        }
        go(to: now + 1)
        return true
    }
    override func ended() { if isFull, !isGone, !isAnswered { calls.onDone?(value) } }
    override func isBlank(_ part: Int) -> Bool { boxes.indices.contains(part) && boxes[part].isEmpty }
    override func empty(_ part: Int) { fill(part, with: "") }
    override func enter(_ run: String, in part: Int) -> Entered {
        guard let letter = Letters.all(normal(run)).last, Letters.all(wheel).contains(letter) else { return .refused }
        fill(part, with: letter)
        return .full
    }
    /// From a person.
    private func fill(_ part: Int, with letter: String) {
        guard boxes.indices.contains(part) else { return }
        edit {
            boxes[part] = letter
            wrongWords = ""
        }
    }
    override func pieces(open: Bool) -> [FieldPiece] {
        boxes.enumerated().map { FieldPiece(text: $1, parts: $0..<$0 + 1, digits: 1, hex: options.letters, room: boxes.count <= 6 ? .much : .some) }
    }
    override var partCount: Int { boxes.count }
    override func partName(_ part: Int) -> String { ArxWords.partBox(n: String(part + 1)) }
    override var hasNote: Bool { true }
    override var isBoxed: Bool { true }
    override var breaks: Bool { boxes.count > 8 }

    // MARK: Typing

    var typed: String { boxes.map { $0.isEmpty ? "_" : $0 }.joined() }
    var typedName: String { label }
    var heardName: String { called }
    var typedNote: String { refused?.words ?? wrongWords }
    var isTypedFine: Bool { isFull }
    var typedLayout: KeyLayout { options.letters ? .text : .digits }
    func endsTyping(at caret: Int) -> Bool { isFull && caret == boxes.count }

    override func tappedBeside(_ stop: Int) { if stop == nonePlace || isHeld || stage?.metrics.input == .dialOnly { super.tappedBeside(stop) } else { openKeys(at: stop) } }

    /// Opens the keyboard at the first empty box, unless one that is full was meant.
    func openKeys(at part: Int) {
        guard !isTyping, boxes.indices.contains(part) else { return }
        stage?.focus(self)
        startTyping(caret: boxes[part].isEmpty ? boxes.firstIndex(of: "") ?? part : part)
    }

    func takeKey(_ key: String, caret: inout Int) {
        forgive()
        caret = clamp(0, caret, boxes.count)
        let letter = normal(key)
        if key == "delete" {
            guard caret > 0 else { return }
            caret -= 1
        } else if caret >= boxes.count || !Letters.all(wheel).contains(letter) {
            return
        }
        fill(caret, with: key == "delete" ? "" : letter)
        if key != "delete" { caret += 1 }
    }

    func reached(caret: Int) { showCaret(at: caret) }

    func takeTyped(_ text: String) -> Bool {
        var fits = false
        editing { fits = !text.isEmpty && put(text) }
        return fits
    }
    func pasteTyped(_ text: String, caret: inout Int) -> Bool {
        let text = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return true }
        guard takeTyped(text) else {
            refuse(whyNot(text) ?? Reason("not_valid"))
            return false
        }
        forgive()
        caret = boxes.count
        return true
    }
    func typingDone() { calls.onDone?(value) }
}
