import ArxenalMath
import SwiftUI

/// These may well have no label. Then what they are is their id.
func id(_ id: String, or label: String, is what: String) -> String {
    id.isEmpty && label.isEmpty ? what : id
}

/// How a place of a code is drawn.
enum PadDigit: Equatable {
    case empty, dot, digit(String)
}

/// Digits to enter a code with, as they are drawn.
@MainActor protocol PadDrawing: Component {
    /// What it is called for who doesn't see it.
    var padLabel: String { get }
    var enteredCount: Int { get }
    func shown(_ index: Int) -> PadDigit
    /// Nobody hears how much was entered.
    var hidesCount: Bool { get }
    /// How many digits it takes. 0 is any number.
    var places: Int { get }
    /// Has a key that says that all are there.
    var hasDone: Bool { get }
    var isWrong: Bool { get }
    /// Rises each time it should shake.
    var shakes: Int { get }
    /// In place of what was entered.
    var says: String { get }
    var isPadLocked: Bool { get }
}

extension PadDrawing {
    /// Its place in the grid: 1 to 9, done, 0, delete.
    func place(_ stop: Int) -> Int { !hasDone && stop >= 9 ? stop + 1 : stop }
    func key(_ stop: Int) -> String {
        let place = place(stop)
        return place < 9 ? String(place + 1) : place == 9 ? "done" : place == 10 ? "0" : "delete"
    }
    /// What a key is called.
    func name(of key: String) -> String { key == "done" ? ArxWords.done : key == "delete" ? ArxWords.delete : key }
}

/// The model of a keypad.
@MainActor @Observable public final class KeypadModel: OptionsComponent<KeypadOptions>, PadDrawing {
    /// What was entered so far. It is never offered to others.
    public private(set) var entered = ""
    /// Whether the last code was wrong, until the next key.
    private(set) var isWrong = false
    /// Rises each time it should shake.
    private(set) var shakes = 0

    /// Makes a keypad.
    public init(_ options: KeypadOptions = KeypadOptions()) {
        super.init(options, id: Arxenal.id(options.id, or: options.label, is: "keypad"), label: options.label)
    }

    override func given(_ new: KeypadOptions, before old: KeypadOptions) { relabel(new.label, before: old.label) }

    /// Forgets what was entered.
    public func clear() { entered = "" }

    /// Says that the code was wrong: it shakes, and starts over.
    public func wrong() {
        entered = ""
        isWrong = true
        shakes += 1
    }

    /// Replaces the callback.
    public func onDone(_ told: (@MainActor (String) -> Void)?) { calls.onDone = told }

    var padLabel: String { label.isEmpty ? ArxWords.keypad : label }
    var enteredCount: Int { entered.count }
    func shown(_ index: Int) -> PadDigit {
        let all = Array(entered)
        return !all.indices.contains(index) ? .empty : options.secret ? .dot : .digit(String(all[index]))
    }
    var hidesCount: Bool { options.secret }
    var places: Int { max(0, options.digits) }
    var hasDone: Bool { options.digits <= 0 }
    var says: String { "" }
    var isPadLocked: Bool { false }

    override var stops: Int { options.digits > 0 ? 11 : 12 }

    override func activate(_ stop: Int) {
        guard stop >= 0, stop < stops else { return }
        let key = key(stop)
        isWrong = false
        if key == "delete" {
            _ = entered.popLast()
            return
        }
        if key != "done", entered.count < 32 { entered += key }
        if key == "done" || (options.digits > 0 && entered.count >= options.digits) {
            let all = entered
            calls.onDone?(all)
            if entered == all { clear() }
        }
    }

    /// A list of its keys, never what was entered. One that is secret doesn't say which has the focus, so selecting needs an option there.
    override public var affordances: [Affordance] {
        var one = about(.list)
        if one.label.isEmpty { one.label = ArxWords.keypad }
        one.items = (0..<stops).map { stop in
            let key = key(stop)
            return AffordanceItem(id: key, label: name(of: key))
        }
        one.total = stops
        one.focused = options.secret ? nil : focusedStop         // Whoever reads along would know each digit
        return [one]
    }

    /// Presses a key.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        if options.secret, case .select(let option) = operation, (option ?? "").isEmpty { return .unknownOption }
        return operateStops(operation, focused: focusedStop, id: key)
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(KeypadFace(model: self)) }
}

/// The model of a time picker: hours and minutes on two wheels, and the seconds on a third if there are some.
@MainActor @Observable public final class TimePickerModel: OptionsComponent<TimePickerOptions> {
    /// Its wheels, by what others and an app call them.
    enum Part: Int, CaseIterable {
        case hour, minute, second
        var name: String { self == .hour ? "hour" : self == .minute ? "minute" : "second" }
        /// By itself, and after a label.
        var word: String { self == .hour ? ArxWords.hours : self == .minute ? ArxWords.minutes : ArxWords.seconds }
        var partWord: String { self == .hour ? ArxWords.partHours : self == .minute ? ArxWords.partMinutes : ArxWords.partSeconds }
    }

    /// Where the wheels are turned to. They go on past the ends, so that they turn the short way.
    private var turnedTo: [Int]
    /// The minute as the app gave it, or as a person set it. The wheel shows the step before it.
    public private(set) var minute: Int
    private var hasSeconds: Bool
    /// Rises with each change of a person, or of somebody in their place.
    @ObservationIgnored private var edits = 0
    /// Which one the dial sets.
    private(set) var part = Part.hour

    /// Makes a time picker.
    public init(_ options: TimePickerOptions = TimePickerOptions()) {
        let minute = around(options.minute, 60), step = clamp(1, options.step, 30)
        self.minute = minute
        turnedTo = [around(options.hour, 24), min(minute / step, 60 / step - 1), around(options.second ?? 0, 60)]
        hasSeconds = options.second != nil
        super.init(options, id: Arxenal.id(options.id, or: options.label, is: "time"), label: options.label)
    }

    override var standing: [Double] { [Double(hour), Double(minute), Double(second ?? -1)] }
    override func agree(with options: TimePickerOptions, on names: Set<String>) {
        set(hour: names.contains("hour") ? options.hour : hour, minute: names.contains("minute") ? options.minute : minute)
        if names.contains("second") { setSecond(options.second) }
    }

    override func given(_ new: TimePickerOptions, before old: TimePickerOptions) {
        relabel(new.label, before: old.label)
        if new.step != old.step { turnedTo[Part.minute.rawValue] = min(minute / step, minuteCount - 1) }
        if new.hour != old.hour { say(.hour, new.hour) }
        if new.minute != old.minute { say(.minute, new.minute) }
        if new.second != old.second { setSecond(new.second) }
    }

    /// Those that there are.
    var asked: [Part] { hasSeconds ? Part.allCases : [.hour, .minute] }
    /// Minutes in a step.
    var step: Int { clamp(1, options.step, 30) }
    /// How many values the wheel of the minutes has.
    private var minuteCount: Int { 60 / step }
    /// How many values a wheel has.
    func count(_ part: Part) -> Int { part == .hour ? 24 : part == .minute ? minuteCount : 60 }
    /// Where it is turned to.
    func at(_ part: Part) -> Int { turnedTo[part.rawValue] }

    /// The hour, from 0 to 23.
    public var hour: Int { around(at(.hour), 24) }
    /// The second, from 0 to 59. Nothing if the time has none.
    public var second: Int? { hasSeconds ? around(at(.second), 60) : nil }
    private func value(_ part: Part) -> Int { part == .hour ? hour : part == .minute ? minute : around(at(.second), 60) }

    /// Sets hour and minute from code. Doesn't call back. A minute that is no step stays as it is until a person sets another.
    public func set(hour: Int, minute: Int) {
        say(.hour, hour)
        say(.minute, minute)
    }
    /// Sets the second from code. Nothing takes the wheel away: the time has no seconds then. Doesn't call back.
    public func setSecond(_ second: Int?) {
        if let second, hasSeconds { return say(.second, second) }
        guard second != nil || hasSeconds else { return }
        if second == nil, hasHand(Part.second.rawValue) {       // The finger is for nobody until it comes down anew
            handGone(Part.second.rawValue)
            if grip?.isLost == false { stage?.takenAway(self) }
        }
        hasSeconds = second != nil
        turnedTo[Part.second.rawValue] = around(second ?? 0, 60)
        partsChanged()
        changed()
    }

    /// The app says one of them, and nothing of the others. A wheel under a finger stays there.
    private func say(_ part: Part, _ value: Int) {
        guard !waits(part.rawValue, { [weak self] in self?.say(part, value) }) else { return }
        let value = around(value, part == .hour ? 24 : 60)
        guard value != self.value(part) else { return }
        if part == .minute { minute = value }
        let row = part == .minute ? min(value / step, minuteCount - 1) : value
        if row != around(at(part), count(part)) { turnedTo[part.rawValue] = row }
        changed()
    }

    func take(_ part: Part) {
        if part != self.part { self.part = part }
    }

    let pulls = [RowPull(), RowPull(), RowPull()]
    /// A finger pulls the rows of one of its wheels.
    func pulled(_ part: Part, by rows: Double) { if can(part) { pulls[part.rawValue].pulled(self, by: rows, ends: nil, part: part.rawValue) { take(part) } } }
    func dropped(_ part: Part, meant: Bool) { pulls[part.rawValue].dropped(self, meant: meant) { put(part, at(part) + $0) } }

    /// A wheel came to rest there.
    func put(_ part: Part, _ to: Int) {
        guard can(part) else { return }
        let before = value(part)
        turnedTo[part.rawValue] = to
        if part == .minute { minute = around(to, minuteCount) * step }
        guard value(part) != before else { return }
        let (hour, minute, second) = (hour, minute, second)          // What the app answers to the first is its own, and nothing to tell it in the second
        changed()
        outdated(part.rawValue)
        edits += 1
        if part != .second { calls.onChange?(hour, minute) }
        if !isGone, let second { calls.onTime?(hour, minute, second) }
    }

    /// So many steps from what it is. From 57 with steps of 5, the first one down is 55 and the first one up is 0.
    private func turn(_ part: Part, by steps: Int) {
        let steps = clamp(-1_000_000, steps, 1_000_000), isBetween = part == .minute && steps < 0 && minute != around(at(.minute), minuteCount) * step
        put(part, at(part) + steps + (isBetween ? 1 : 0))
    }

    /// Whether one of them is there and can be changed now.
    func can(_ part: Part) -> Bool { asked.contains(part) && off(part.name) == nil }
    private func first(from part: Int) -> Part? { asked.first { $0.rawValue >= part && can($0) } }
    override func hasUse(ofPart part: Int) -> Bool { Part(rawValue: part).map(can) ?? false }
    override func canUse(_ stop: Int) -> Bool { first(from: 0) != nil }
    override func partsChanged() {
        guard !can(part) else { return }
        if isHeld { stage?.letGo() }
        if !asked.contains(part) { take(.minute) }
    }
    override func hasPart(_ part: String) -> Bool { asked.contains { $0.name == part } }

    override var stops: Int { 1 }
    override var holds: Bool { canUse(0) }
    override func turned(_ steps: Int) { turn(part, by: steps) }
    override func taken() { if let first = first(from: 0) { take(first) } }
    override var endings: [String] { [""] + Part.allCases.map { "-" + $0.name } }

    override var hasSeveralParts: Bool { true }
    override func nextPart() -> Bool {
        guard let next = first(from: part.rawValue + 1) else { return false }
        take(next)
        return true
    }

    func words(_ part: Part, _ index: Int) -> String {
        let value = part == .minute ? index * step : part == .hour && options.twelve ? around(index + 11, 12) + 1 : index
        return part == .hour && options.twelve ? String(value) : (value < 10 ? "0" : "") + String(value)
    }

    /// Which half of the day it is.
    var half: String { hour < 12 ? ArxWords.am : ArxWords.pm }

    var words: String {
        asked.map { words($0, around(at($0), count($0))) }.joined(separator: ":") + (options.twelve ? " " + half : "")
    }

    /// A range for each: the hours, always 0 to 23, the minutes, and the seconds if there are some.
    override public var affordances: [Affordance] {
        asked.map { part in
            var one = about(.range)
            one.id += "-" + part.name
            one.label = label.isEmpty ? heardName(part.name, or: part.word) : ArxWords.labelAndPart(label: label, part: heardName(part.name, or: part.partWord))
            one.value = Double(value(part))
            one.max = Double(part == .hour ? 23 : part == .minute ? max((minuteCount - 1) * step, minute) : 59)
            one.step = Double(part == .minute ? step : 1)
            say(part.name, of: &one)
            return one
        }
    }

    /// Sets or nudges one of them.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard let part = asked.first(where: { id == self.id + "-" + $0.name }) else { return .unknown }
        switch operation {
        case .nudge(let delta):
            let before = edits
            turn(part, by: delta)
            if edits == before { return .noEffect }        // By what the app was told, as it may have said no
        case .write: return .badArguments
        case .set(let value):
            guard value >= 0, value < (part == .hour ? 24 : 60) else { return .badArguments }
            put(part, min(Int(value) / (part == .minute ? step : 1), count(part) - 1))
        default: return .unsupported
        }
        return .done
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(TimePickerFace(model: self)) }
}

/// The model of a calendar: one month, with one of its days chosen.
@MainActor @Observable public final class CalendarModel: PickedModel<CalendarOptions> {
    /// The chosen day. While there is none, or nobody knows it, it is the one that a hand begins with, whose month shows: ``value`` and ``isKnown`` tell these apart.
    public private(set) var date = ArxDate(year: 2000, month: 1, day: 1)
    private(set) var first = ArxDate(year: 1, month: 1, day: 1)
    private(set) var last = ArxDate(year: ArxDate.lastYear, month: 12, day: 31)

    /// Makes a calendar.
    public init(_ options: CalendarOptions = CalendarOptions()) {
        super.init(options, id: Arxenal.id(options.id, or: options.label, is: "calendar"), label: options.label)
        begin(Made(options))
        show()
    }

    /// What one has that is made with these options.
    private struct Made: Equatable {
        var first: ArxDate, last: ArxDate, there: IsThere, date: ArxDate

        init(_ options: CalendarOptions) {
            first = ArxDate(options.first) ?? ArxDate(year: 1, month: 1, day: 1)
            last = max(first, ArxDate(options.last) ?? ArxDate(year: ArxDate.lastYear, month: 12, day: 31))
            there = options.date == nil ? .unknown : options.date == .empty && options.allowEmpty ? .none : .one
            date = clamp(first, options.date?.day?.kept ?? ArxDate(options.today) ?? ArxDate(year: 2000, month: 1, day: 1), last)
        }
        init(first: ArxDate, last: ArxDate, there: IsThere, date: ArxDate) { (self.first, self.last, self.there, self.date) = (first, last, there, date) }
    }
    private func begin(_ made: Made) { (first, last, there, date) = (made.first, made.last, made.there, made.date) }
    override func make(_ options: CalendarOptions) {
        begin(Made(options))
        super.make(options)
    }

    override var standing: [Double] { [Double(date.year), Double(date.month), Double(date.day)] + standsThere }
    override func agree(with options: CalendarOptions, on names: Set<String>) { if names.contains("date") { set(options.date) } }
    override func begin(with options: CalendarOptions, without gone: Set<String>) { if gone.contains("date") { make(options) } }

    override func given(_ new: CalendarOptions, before old: CalendarOptions) {
        relabel(new.label, before: old.label)
        let made = Made(new)
        if new.date == old.date, Made(first: first, last: last, there: there, date: date) == Made(old) {
            if Made(old) != made || allowsEmpty != new.allowEmpty { make(new) }         // As the app said it, between the days that there are now
            return
        }
        if (first, last) != (made.first, made.last) {
            (first, last) = (made.first, made.last)
            if there.hasOne { date = clamp(first, date, last) } else { beginAgain() }
        }
        setAllowEmpty(new.allowEmpty)
        if new.date != old.date { set(new.date) }
    }

    /// The chosen day as 2026-12-28. Empty while there is none, or nobody knows it.
    public var value: String { valueText }
    /// Chooses a day from code, or none where there may be none. `nil`: nobody knows it. False, and nothing changed, if it isn't one from the first to the last. Doesn't call `onChange`.
    @discardableResult public func set(_ date: FieldDate?) -> Bool {
        switch date {
        case .day(let day):
            let day = day.kept
            guard willDo(day) else { return false }
            guard day != self.date || !there.hasOne else { return true }
            (self.date, there) = (day, .one)
            show()
        case .empty:
            guard allowsEmpty else { return false }
            clear()
        case nil: setUnknown()
        }
        return true
    }
    /// The same with a day that is there.
    @discardableResult public func set(_ date: ArxDate) -> Bool { set(.day(date)) }

    /// Whether it is from the first to the last day.
    func willDo(_ date: ArxDate) -> Bool { date >= first && date <= last }
    /// By a hand, or by others: no further than the first and the last day.
    func put(_ date: ArxDate) {
        let to = clamp(first, date, last)
        guard to != self.date || !there.hasOne else { return }
        byPerson { _ = set(to) }
        tell()
    }

    override var written: String { date.description }
    override func beginAgain() { date = clamp(first, ArxDate(options.today) ?? ArxDate(year: 2000, month: 1, day: 1), last) }
    override var hasPlaceBelow: Bool { true }
    override var parts: [Component] { [nonePlace].compactMap(\.self) }
    override func ending(of part: Component) -> String? { part === nonePlace ? "-none" : nil }
    override var heardName: String { label.isEmpty ? ArxWords.day : label }
    private var said: FieldDate? { !isKnown ? nil : isEmpty ? .empty : .day(date) }
    override func tell() { if let said { calls.onChange?(said) } }
    /// Neither a tap nor a turn says it, as another may follow.
    override func tellDone() { if let said { calls.onDone?(said) } }

    /// By a month as far as there is one. Where nobody knows the day nobody knows the next month either.
    func go(months: Int) { if isKnown, date.year * 12 + date.month - 1 + months >= 12 { put(date.adding(months: months)) } }
    /// Whether there is a day that will do in the months before, or after.
    func hasMonth(after: Bool) -> Bool { isKnown && (after ? day(dayCount) < last : day(1) > first) }

    private static var months: [String] {
        [ArxWords.january, ArxWords.february, ArxWords.march, ArxWords.april, ArxWords.may, ArxWords.june,
         ArxWords.july, ArxWords.august, ArxWords.september, ArxWords.october, ArxWords.november, ArxWords.december]
    }
    private static var weekdays: [String] {
        [ArxWords.sundayLetter, ArxWords.mondayLetter, ArxWords.tuesdayLetter, ArxWords.wednesdayLetter, ArxWords.thursdayLetter, ArxWords.fridayLetter, ArxWords.saturdayLetter]
    }

    var monthName: String { (options.months.count == 12 ? options.months : Self.months)[around(date.month - 1, 12)] }
    /// Seven short names, from the first day of the week.
    var weekdayNames: [String] {
        let names = options.weekdays.count == 7 ? options.weekdays : Self.weekdays
        return (0..<7).map { names[around($0 + options.firstWeekday, 7)] }
    }
    /// Over the days.
    var monthAndYear: String { ArxWords.monthAndYear(month: monthName, year: String(date.year)) }
    var dayCount: Int { ArxDate.days(in: date.month, of: date.year) }
    /// How many places of the first week are empty.
    var before: Int { around(ArxDate(year: date.year, month: date.month, day: 1).weekday - options.firstWeekday, 7) }
    func day(_ day: Int) -> ArxDate { ArxDate(year: date.year, month: date.month, day: day) }
    func isMarked(_ day: Int) -> Bool { ask({ [calls] _ in calls.marked?(self.day(day)) == true ? "marked" : "" }, 0) == "marked" }
    /// Others are marked by now.
    override var wordsNow: [String?] { (1...dayCount).map { isMarked($0) ? $0.description : nil } }

    override var stops: Int { 1 }
    override var holds: Bool { true }
    /// To the first or the last day, and no further. Nobody knows what one day more would be than one that nobody knows.
    override func turned(_ steps: Int) {
        guard isKnown else { return }
        let end = date.days(until: steps < 0 ? first : last)
        put(date.adding(days: steps < 0 ? max(steps, end) : min(steps, end)))
    }
    /// Those of the month that will do.
    private var days: ClosedRange<Int>? {
        let from = first.year == date.year && first.month == date.month ? first.day : 1, to = last.year == date.year && last.month == date.month ? last.day : dayCount
        return from <= to ? from...to : nil
    }

    /// A list of the days of the month that shows, as far as they will do. While there is none, or nobody knows it, none of them is chosen, and its label says so.
    override public var affordances: [Affordance] {
        var one = about(.list)
        one.label = there.hasOne ? heardName : labelAndValue
        let month = monthName, days = days.map(Array.init) ?? []
        one.total = days.count
        one.items = days.map { AffordanceItem(id: day($0).description, label: ArxWords.dayAndMonth(day: String($0), month: month), chosen: $0 == date.day && there.hasOne) }
        one.focused = there.hasOne ? days.firstIndex(of: date.day) : nil
        return [one]
    }

    /// Goes to another day. None is no day of a list, so it is said as to a field: with the empty text.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        switch operation {
        case .move(let delta):
            guard isKnown else { return .noEffect }
            turned(delta)
        case .focus(let index):
            guard let index, index >= 0, let days, index < days.count else { return .badArguments }
            put(day(days.lowerBound + index))
        case .write(let text):
            guard text.isEmpty, allowsEmpty else { return .unsupported }
            return takeWholly { set(.empty) }
        case .select(let option):
            guard let option, !option.isEmpty else { return there.hasOne ? .done : .unknownOption }
            guard let found = days?.first(where: { day($0).description == option }) else { return .unknownOption }
            let chosen = day(found)
            put(chosen)
            if !isGone, there.hasOne, date == chosen { sayDone() }           // Who names a day means it. If there is another one the app has put it there
        default: return .unsupported
        }
        return .done
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(CalendarFace(model: self)) }
}
