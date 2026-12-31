import Foundation
import ArxenalMath
import SwiftUI

// Dates and lengths of time: fields to set them, and what counts them down or up. None of it knows what time it is: an app says so

// MARK: - Dates

/// Options of a field for days.
public protocol DaysOptions: MaybeEmptyOptions {
    /// What is in it. Nothing: nobody knows it.
    var value: String? { get }
    /// How it is shown and typed.
    var order: DateOrder { get }
    /// The first date that will do.
    var first: String { get }
    /// The last one.
    var last: String { get }
    /// What an empty one begins with once somebody turns or types.
    var today: String { get }
    /// Called when a person changed it.
    var onChange: (@MainActor (String, Bool) -> Void)? { get }
}

extension DateFieldOptions: DaysOptions {}
extension DateRangeOptions: DaysOptions {}

extension DatePart {
    var word: String { self == .day ? ArxWords.partDay : self == .month ? ArxWords.partMonth : ArxWords.partYear }
}

/// What a date and a range of dates share: days, months and years as parts, in one order.
@MainActor @Observable public class DaysModel<Options: DaysOptions>: FieldModel<Options> {
    private(set) var days: [DateSetting]

    init(_ options: Options, what: String, count: Int) {
        days = Array(repeating: Self.setting(options), count: count)
        super.init(options, what: what)
        start(options)
    }

    /// Turning a year goes through those that can be right, if both ends are known.
    private static func setting(_ options: Options) -> DateSetting {
        var one = DateSetting()
        if let first = ArxDate(options.first, order: options.order), let last = ArxDate(options.last, order: options.order), first.year <= last.year {
            (one.firstYear, one.lastYear) = (first.year, last.year)
            one.set(ArxDate(year: first.year, month: 1, day: 1))
        }
        return one
    }

    override func given(_ new: Options, before old: Options) {
        if new.first != old.first || new.last != old.last || new.order != old.order {
            let limits = Self.setting(new)
            for index in days.indices { (days[index].firstYear, days[index].lastYear) = (limits.firstYear, limits.lastYear) }
        }
        super.given(new, before: old)
    }
    override func shows(_ new: Options, otherThan old: Options) -> Bool { new.first != old.first || new.last != old.last || new.order != old.order }
    override func value(in options: Options) -> String? { options.value }
    override var takesNonsenseForNone: Bool { true }
    override func reset() { days = Array(repeating: Self.setting(options), count: days.count) }
    /// The same dates again change nothing: also not which day was wanted, that a shorter month took away.
    override func read(_ text: String) -> Bool {
        guard let dates = parse(text) else { return false }
        for (index, date) in dates.enumerated() where !hasValue || date != days[index].date { days[index].set(date) }
        return true
    }

    /// The dates of a text, as many as it has room for.
    private func parse(_ text: String) -> [ArxDate]? { Self.parse(text, options.order, days.count) }
    private static func parse(_ text: String, _ order: DateOrder, _ count: Int) -> [ArxDate]? {
        guard count > 1 else { return ArxDate(text, order: order).map { [$0] } }
        // The first / that has a date at both sides, as one may be between the parts of a date
        for at in text.indices where text[at] == "/" {
            let both = [text[..<at], text[text.index(after: at)...]].compactMap { ArxDate($0.trimmingCharacters(in: .whitespacesAndNewlines), order: order) }
            if both.count == 2 { return both }
        }
        return nil
    }

    private func problem(_ dates: [ArxDate]) -> Reason? {
        let first = ArxDate(options.first, order: options.order), last = ArxDate(options.last, order: options.order)
        for date in dates {
            if let first, date < first { return Reason("too_early") }
            if let last, last < date { return Reason("too_late") }
        }
        return dates.count > 1 && dates[1] < dates[0] ? Reason("ends_before_it_begins") : nil
    }

    override func whyItWont() -> Reason? { problem(days.map(\.date)) }
    override public func whyNot(_ text: String) -> Reason? { text.isEmpty ? noValue : parse(text).map(problem) ?? Reason(days.count > 1 ? "not_a_range" : "not_a_date") }

    /// Sets it from code. False, and nothing changed, if it isn't valid. Doesn't call `onChange`.
    @discardableResult public func setValue(_ text: String) -> Bool { put(text) }

    override var written: String { days.map(\.date.description).joined(separator: "/") }
    fileprivate var valueText: String { hasValue ? written : "" }
    override func tell() { calls.onChange?(valueText, isValid) }

    /// One that is empty begins with today.
    override func handBegins() {
        if let today = ArxDate(options.today, order: options.order) { for index in days.indices { days[index].set(today) } }
    }

    private func what(_ part: Int) -> DatePart { options.order.parts[clamp(0, part % 3, 2)] }
    private func which(_ part: Int) -> Int { clamp(0, part / 3, days.count - 1) }

    override func change(_ part: Int, by steps: Int, place: Int?) {
        edit { days[which(part)].turn(what(part), by: steps) }
    }
    /// Where there is no date the other parts are those of today.
    override func setPart(_ part: Int, to value: Int) -> Bool {
        edit { days[which(part)].say(what(part), value) }
        return true
    }
    /// A year isn't one before it has all its digits.
    override var isHalfTyped: Bool { what(dialed) == .year && !run.isEmpty && run.utf8.count < DatePart.year.digits }
    override func goesTo(_ letter: String, from part: Int) -> Int? { [".", "-", "/", " "].contains(letter) ? part + 1 : nil }
    override func enter(_ run: String, in part: Int) -> Entered {
        var to = days[which(part)]
        let came = to.type(run, into: what(part))
        guard came != .refused else { return .refused }
        if what(part) != .year || came == .full {       // A year isn't one before it has all its digits
            edit { _ = days[which(part)].type(run, into: what(part)) }
        }
        return came == .full ? .full : .more
    }
    /// A day and a month start again at 1. A year stays, as none is the least.
    override func empty(_ part: Int) {
        guard what(part) != .year, hasValue else { return }
        change(part, by: 1 - days[which(part)].date[what(part)], place: nil)
    }

    override func pieces(open: Bool) -> [FieldPiece] {
        (0..<partCount).flatMap { part in
            let kind = what(part), digits = kind.digits, number = String(days[which(part)].date[kind])
            let isTyped = open && part == dialed && !run.isEmpty        // Which may not be a year yet
            let text = isTyped ? run : !hasValue ? String(repeating: "-", count: digits) : String(repeating: "0", count: max(0, digits - number.count)) + number
            let front = part == 0 ? [] : part % 3 == 0 ? [FieldPiece(text: "-", parts: part..<part, room: .some)] : [FieldPiece.between(options.order.separator, before: part)]
            return front + [FieldPiece(text: text, parts: part..<part + 1, digits: digits)]
        }
    }
    override var partCount: Int { 3 * days.count }
    override var hasNote: Bool { true }
    override func partName(_ part: Int) -> String {
        let name = what(part).word
        return days.count == 1 ? name : part < 3 ? ArxWords.partFrom(part: name) : ArxWords.partUntil(part: name)
    }
    override func number(_ part: Int) -> PartNumber? {
        let day = days[which(part)], kind = what(part), before = days.count == 1 ? "-" : part < 3 ? "-from-" : "-until-"
        return PartNumber(ending: before + kind.rawValue, name: partName(part), value: day.date[kind], min: day.least(kind), max: day.most(kind))
    }
}

/// The model of a date in three parts.
@MainActor @Observable public final class DateFieldModel: DaysModel<DateFieldOptions> {
    /// Makes one.
    public init(_ options: DateFieldOptions = DateFieldOptions()) { super.init(options, what: "date", count: 1) }

    /// The date as 2026-12-28, or nothing if it is empty.
    public var value: String { valueText }
    /// The same as a day.
    public var date: ArxDate? { hasValue ? days[0].date : nil }

    override var ends: Bool { true }
    override func tellDone() { calls.onDone?(valueText) }

    /// Which day of the week it is, and the number of the week if that is wanted.
    override var note: String {
        guard let date else { return "" }
        let name = [ArxWords.sunday, ArxWords.monday, ArxWords.tuesday, ArxWords.wednesday, ArxWords.thursday, ArxWords.friday, ArxWords.saturday][date.weekday]
        return options.week ? ArxWords.weekdayAndWeek(weekday: name, week: String(date.week(from: options.firstWeekday).week)) : name
    }
    override var endings: [String] { ["", "-day", "-month", "-year"] }
}

/// The model of one date until another, both of them in it. Neither moves the other: if it ends before it begins, it says so.
@MainActor @Observable public final class DateRangeModel: DaysModel<DateRangeOptions> {
    /// Makes one.
    public init(_ options: DateRangeOptions = DateRangeOptions()) { super.init(options, what: "dates", count: 2) }

    /// Both dates, as 2026-12-24/2026-12-31, or nothing if it is empty.
    public var value: String { valueText }
    /// How many days it has. Both ends count, so one date until the same is 1. 0 if it is empty or ends before it begins.
    public var dayCount: Int { !hasValue ? 0 : max(0, days[0].date.days(until: days[1].date) + 1) }

    override var ends: Bool { true }
    override func tellDone() { calls.onDone?(valueText) }
    override var note: String { !hasValue ? "" : ArxWords.daysLong(n: String(dayCount)) }
    override var breaks: Bool { true }
    override var keepsRows: Bool { true }
    override var endings: [String] { ["", "-from-day", "-from-month", "-from-year", "-until-day", "-until-month", "-until-year"] }
}

// MARK: - How long

extension LengthPart {
    /// By itself.
    var word: String { self == .days ? ArxWords.days : self == .hours ? ArxWords.hours : self == .minutes ? ArxWords.minutes : ArxWords.seconds }
    /// After a label.
    var partWord: String { self == .days ? ArxWords.partDays : self == .hours ? ArxWords.partHours : self == .minutes ? ArxWords.partMinutes : ArxWords.partSeconds }
}

/// The model of a length of time: hours, minutes and seconds, each a part.
@MainActor @Observable public final class DurationFieldModel: FieldModel<DurationFieldOptions> {
    private var length = 0

    /// Makes one.
    public init(_ options: DurationFieldOptions = DurationFieldOptions()) {
        super.init(options, what: "duration")
        start(options)
    }
    /// It in seconds. ``FieldNumber/empty`` while there is none, and nothing while nobody knows it.
    public var value: FieldNumber? { isKnown ? isEmpty ? .empty : .number(length) : nil }

    /// In seconds. With whole minutes there is no part for these, and without that part it goes in whole minutes.
    private static func step(_ options: DurationFieldOptions) -> Int { max(LengthForm.isStep(options.step) ? options.step : 1, options.seconds ? 1 : 60) }
    private var form: LengthForm { LengthForm(hasDays: options.days, hasSeconds: Self.step(options) < 60) }
    /// How far a step of one of its parts goes. The last one has the steps.
    private func each(_ part: LengthPart) -> Int { part == form.parts.last ? Self.step(options) / part.seconds : 1 }

    override func given(_ new: DurationFieldOptions, before old: DurationFieldOptions) {
        super.given(new, before: old)
        if form.read(String(length)) == nil { start(new) }        // It has fewer parts now
    }
    override func value(in options: DurationFieldOptions) -> String? { options.value?.description }
    override func reset() { length = 0 }
    override func read(_ text: String) -> Bool { form.read(text).map { length = $0 } != nil }
    override func shows(_ new: DurationFieldOptions, otherThan old: DurationFieldOptions) -> Bool { new.days != old.days || (Self.step(new) < 60) != (Self.step(old) < 60) }

    private func problem(_ seconds: Int) -> Reason? {
        seconds < options.min ? Reason("too_short") : options.max > 0 && seconds > options.max ? Reason("too_long") : seconds % Self.step(options) != 0 ? Reason("between_steps") : nil
    }
    override func whyItWont() -> Reason? { problem(length) }
    override public func whyNot(_ text: String) -> Reason? { text.isEmpty ? noValue : form.read(text).map(problem) ?? Reason("not_a_duration") }
    /// Sets it from code. False, and nothing changed, if that won't do or can't be shown. Doesn't call `onChange`.
    @discardableResult public func setValue(_ seconds: Int) -> Bool { put(String(seconds)) }
    /// The same, or that there is none. `nil`: nobody knows it.
    @discardableResult public func setValue(_ seconds: FieldNumber?) -> Bool { set(seconds) }

    override var written: String { form.text(length) }
    override func tell() { value.map { calls.onChange?($0, isValid) } }
    override var ends: Bool { true }
    override var asOne: String { String(length) }
    override func tellDone() { value.map { calls.onDone?($0) } }

    private func what(_ part: Int) -> LengthPart { form.parts[clamp(0, part, form.parts.count - 1)] }
    private func set(_ part: LengthPart, to number: Int) { edit { length += (number - form.value(part, of: length)) * part.seconds } }

    override func change(_ part: Int, by steps: Int, place: Int?) {
        // From between two steps it goes to the next one that way
        let part = what(part), each = each(part), now = form.value(part, of: length), from = now / each + (steps < 0 && now % each != 0 ? 1 : 0)
        set(part, to: ArxenalMath.turned(from, by: steps, of: (form.most(part) + 1) / each) * each)
    }
    /// Others say no number between two steps.
    override func setPart(_ part: Int, to value: Int) -> Bool {
        guard value % each(what(part)) == 0 else { return false }
        set(what(part), to: value)
        return true
    }
    override func goesTo(_ letter: String, from part: Int) -> Int? { [":", ".", " "].contains(letter) ? part + 1 : nil }
    /// Two digits, also with a zero in front.
    override func enter(_ run: String, in part: Int) -> Entered {
        let part = what(part), most = form.most(part)
        guard run.utf8.count <= 2, run.utf8.allSatisfy({ (48...57).contains($0) }), let typed = Int(run), typed <= most else { return .refused }
        set(part, to: typed)
        return run.utf8.count == 2 || typed * 10 > most ? .full : .more
    }
    override func pieces(open: Bool) -> [FieldPiece] {
        form.parts.enumerated().flatMap { index, part in
            let number = form.value(part, of: length)
            return (index > 0 ? [FieldPiece.between(":", before: index)] : []) + [FieldPiece(text: !hasValue ? "--" : (number < 10 ? "0" : "") + String(number), parts: index..<index + 1, digits: 2)]
        }
    }
    override var partCount: Int { form.parts.count }
    override func partName(_ part: Int) -> String { what(part).partWord }
    /// What the dial is on.
    override var note: String { focusedStop == nil ? "" : what(dialed).word }
    override var hasNote: Bool { true }
    override func number(_ part: Int) -> PartNumber? {
        let part = what(part), now = form.value(part, of: length)
        return PartNumber(ending: "-" + part.rawValue, name: part.partWord, value: now, max: max(now, form.most(part) + 1 - each(part)), step: each(part))
    }
    override var endings: [String] { ["", "-days", "-hours", "-minutes", "-seconds"] }
}

/// The model of a time of a day: hours and minutes, and seconds if it has some, each a part. Seconds never come or go by themselves: 06:45 and 06:45:00 are two values.
@MainActor @Observable public final class TimeFieldModel: FieldModel<TimeFieldOptions> {
    private enum Part: String { case hour, minute, second, half }

    private var time = TimeOfDay(hour: 0, minute: 0)

    /// Makes one.
    public init(_ options: TimeFieldOptions = TimeFieldOptions()) {
        super.init(options, what: "time")
        start(options)
    }

    /// The time from 00:00 to 23:59:59, also with `twelve`. An empty text if there is none.
    public var value: String { hasValue ? written : "" }
    /// Whether it has seconds. That goes by the value, and by `step` while there is none.
    public var hasSeconds: Bool { time.second != nil }
    /// Sets it from code. False, and nothing changed, if it won't do. Doesn't call `onChange`.
    @discardableResult public func setValue(_ text: String) -> Bool { put(text) }

    override func value(in options: TimeFieldOptions) -> String? { options.value }
    override var takesNonsenseForNone: Bool { true }
    override func shows(_ new: TimeFieldOptions, otherThan old: TimeFieldOptions) -> Bool { isWhole(new) != isWhole(old) || new.first != old.first || new.twelve != old.twelve }
    /// Whole minutes, as opposed to seconds.
    private func isWhole(_ options: TimeFieldOptions) -> Bool { options.step >= 60 }
    override func reset() {
        time = TimeOfDay(options.first) ?? TimeOfDay(hour: 0, minute: 0)
        time.second = isWhole(options) ? nil : time.second ?? 0
    }
    /// The seconds of a value stay, whatever the step says. One without them isn't a time where they are asked for, as nobody said that it is on the minute.
    override func read(_ text: String) -> Bool {
        guard let new = parse(text), new.second != nil || isWhole(options) else { return false }
        time = new
        return true
    }

    /// With `twelve` also "6:45 PM", in the kit's words or in those letters.
    private func parse(_ text: String) -> TimeOfDay? {
        if let time = TimeOfDay(text) { return time }
        guard options.twelve else { return nil }
        for (half, words) in [[ArxWords.am, "am"], [ArxWords.pm, "pm"]].enumerated() {
            for word in words {
                let all = Letters.all(text), count = Letters.count(word)
                guard count > 0, all.count > count, Letters.same(Letters.upper(all.suffix(count).joined()), Letters.upper(word)),
                      var time = TimeOfDay(all.dropLast(count).joined().trimmingCharacters(in: .whitespacesAndNewlines)), (1...12).contains(time.hour) else { continue }
                time.hour = time.hour % 12 + 12 * half
                return time
            }
        }
        return nil
    }

    /// Both are of one day, so with the first after the last each time is too early or too late.
    private func problem(_ time: TimeOfDay) -> Reason? {
        if let first = TimeOfDay(options.first), time.seconds < first.seconds { return Reason("too_early") }
        if let last = TimeOfDay(options.last), time.seconds > last.seconds { return Reason("too_late") }
        return nil
    }
    override func whyItWont() -> Reason? { problem(time) }
    override public func whyNot(_ text: String) -> Reason? {
        guard !text.isEmpty else { return noValue }
        guard let time = parse(text), (time.second != nil) == hasSeconds else { return Reason("not_a_time") }
        return problem(time)
    }

    override var written: String { time.description }
    override func tell() { calls.onChange?(value, isValid) }
    override var ends: Bool { true }
    override func tellDone() { calls.onDone?(value) }

    // MARK: Its parts

    private var kinds: [Part] { [.hour, .minute] + (hasSeconds ? [.second] : []) + (options.twelve ? [.half] : []) }
    private func what(_ part: Int) -> Part { kinds[clamp(0, part, kinds.count - 1)] }
    override var partCount: Int { kinds.count }

    /// Hours go through all of the day, also with `twelve`.
    override func change(_ part: Int, by steps: Int, place: Int?) {
        edit {
            switch what(part) {
            case .hour: time.hour = ArxenalMath.turned(time.hour, by: steps, of: 24)
            case .minute: time.minute = ArxenalMath.turned(time.minute, by: steps, of: 60)
            case .second: time.second = ArxenalMath.turned(time.second ?? 0, by: steps, of: 60)
            case .half: time.hour = ArxenalMath.turned(time.hour, by: steps % 2 * 12, of: 24)
            }
        }
    }
    override func goesTo(_ letter: String, from part: Int) -> Int? { [":", ".", " "].contains(letter) ? part + 1 : nil }
    override func enter(_ run: String, in part: Int) -> Entered {
        let part = what(part), isOfTwelve = part == .hour && options.twelve, most = part != .hour ? 59 : isOfTwelve ? 12 : 23
        guard part != .half, run.utf8.count <= 2, run.utf8.allSatisfy({ (48...57).contains($0) }), let typed = Int(run), typed <= most else { return .refused }
        if isOfTwelve, typed == 0 { return run.utf8.count == 1 ? .more : .refused }         // There is no 0, but 07
        edit {
            switch part {
            case .hour: time.hour = isOfTwelve ? typed % 12 + (time.hour >= 12 ? 12 : 0) : typed
            case .minute: time.minute = typed
            default: time.second = typed
            }
        }
        return run.utf8.count == 2 || typed * 10 > most ? .full : .more
    }
    /// An A or a P says which half of the day it is, wherever the dial is, and so does the letter that only one of the two words begins with.
    override func enterLetter(_ letter: String) {
        guard options.twelve, let isPM = half(of: letter) else { return super.enterLetter(letter) }
        edit { time.hour = time.hour % 12 + (isPM ? 12 : 0) }
        if !isGone { go(to: partCount - 1) }
    }
    private func half(of letter: String) -> Bool? {
        let big = Letters.upper(letter), first = [ArxWords.am, ArxWords.pm].map { Letters.first(Letters.upper($0), 1) }
        guard !big.isEmpty, big.first?.isNumber == false else { return nil }
        let differs = !Letters.same(first[0], first[1]), am = big == "A" || differs && Letters.same(big, first[0]), pm = big == "P" || differs && Letters.same(big, first[1])
        return am == pm ? nil : pm
    }
    /// Zero, or twelve where there is no zero. Which half of the day it is stays.
    override func empty(_ part: Int) {
        guard hasValue, what(part) != .half else { return }
        edit {
            switch what(part) {
            case .hour: time.hour = options.twelve && time.hour >= 12 ? 12 : 0
            case .minute: time.minute = 0
            default: time.second = 0
            }
        }
    }

    override func pieces(open: Bool) -> [FieldPiece] {
        kinds.enumerated().flatMap { index, part -> [FieldPiece] in
            if part == .half { return [FieldPiece(text: !hasValue ? "--" : time.isMorning ? ArxWords.am : ArxWords.pm, parts: index..<index + 1, room: .some)] }
            let isOfTwelve = part == .hour && options.twelve, number = part == .hour ? isOfTwelve ? time.hourOfTwelve : time.hour : part == .minute ? time.minute : time.second ?? 0
            let text = !hasValue ? "--" : (number < 10 && !isOfTwelve ? "0" : "") + String(number)
            return (index > 0 ? [FieldPiece.between(":", before: index)] : []) + [FieldPiece(text: text, parts: index..<index + 1, digits: 2)]
        }
    }
    override func partName(_ part: Int) -> String {
        switch what(part) {
        case .hour: ArxWords.partHours
        case .minute: ArxWords.partMinutes
        case .second: ArxWords.partSeconds
        case .half: ArxWords.partHalf
        }
    }
    /// What the dial is on.
    override var note: String {
        guard focusedStop != nil else { return "" }
        return switch what(dialed) {
        case .hour: ArxWords.hours
        case .minute: ArxWords.minutes
        case .second: ArxWords.seconds
        case .half: ""
        }
    }
    override var hasNote: Bool { true }
    /// The hours of all of the day, also with `twelve`: which half it is follows from that.
    override func number(_ part: Int) -> PartNumber? {
        let kind = what(part)
        guard kind != .half else { return nil }
        return PartNumber(ending: "-" + kind.rawValue, name: partName(part), value: kind == .hour ? time.hour : kind == .minute ? time.minute : time.second ?? 0, max: kind == .hour ? 23 : 59)
    }
    override var endings: [String] { ["", "-hour", "-minute", "-second"] }
}

// MARK: - What counts

extension ArxClock {
    private static let start = ContinuousClock.now
    /// A clock for a countdown or a stopwatch, if the app has none of its own: milliseconds since the app first asked. It goes on while the device sleeps.
    public static let running: @MainActor () -> Int = {
        let passed = start.duration(to: .now).components
        return Int(passed.seconds) * 1000 + Int(passed.attoseconds / 1_000_000_000_000_000)
    }
}

/// Options of what counts time.
public protocol CountingOptions: ArxOptions {
    /// What it is called.
    var label: String { get }
    /// How much has gone already.
    var elapsed: Int { get }
    /// Whether it runs.
    var running: Bool { get }
    /// The app's clock, in milliseconds.
    var clock: (@MainActor () -> Int)? { get }
}

extension CountdownOptions: CountingOptions {}
extension StopwatchOptions: CountingOptions {}

/// What counts time. It asks the clock that it was given, and stands still without one.
@MainActor @Observable public class CountingModel<Options: CountingOptions>: OptionsComponent<Options> {
    /// Whether it runs.
    public private(set) var isRunning = false
    /// What had gone before it was started last, and when that was.
    @ObservationIgnored private var gone = 0
    @ObservationIgnored private var since = 0
    /// Rises when it looked at the clock and something else is to be seen.
    private(set) var ticks = 0
    @ObservationIgnored private var isTicking = false

    init(_ options: Options, width: ArxWidth) {
        super.init(options, id: "", label: options.label, width: width)
        (isRunning, gone, since) = (options.running, max(0, options.elapsed), clock)
    }

    private var clock: Int { calls.clock?() ?? 0 }

    override func given(_ new: Options, before old: Options) {
        relabel(new.label, before: old.label)
        // Without a clock it stood still, so it goes on from there and not from when that clock began
        if new.elapsed != old.elapsed || (new.clock == nil) != (old.clock == nil) { (gone, since) = (max(0, new.elapsed), clock) }
        if new.running != old.running { if new.running { start() } else { stop() } }
        keepTicking()
        tick()
    }

    /// The clock is asked again: in data it is a number, which may be another one.
    override func look() { tick() }

    /// The milliseconds that have gone, without the time it stood still.
    public var elapsed: Int { gone + (isRunning ? max(0, clock - since) : 0) }

    /// It goes on from where it stands.
    public func start() {
        guard !isRunning else { return }
        (isRunning, since) = (true, clock)
        keepTicking()
    }
    /// It stands still.
    public func stop() {
        gone = elapsed
        isRunning = false
        ticks += 1
    }
    /// Nothing has gone, whether it runs or not.
    public func reset() {
        (gone, since) = (0, clock)
        ticks += 1
        tick()
    }

    /// Looks at the clock now. It does so by itself ten times in a second.
    public func tick() {
        ticked()
        if isRunning { ticks += 1 }
    }
    func ticked() {}

    override func cameOnStage() { keepTicking() }

    /// As long as it runs and is on a stage.
    private func keepTicking() {
        guard !isTicking, isRunning, options.clock != nil, let sleep = stage?.sleep else { return }
        isTicking = true
        Task { @MainActor [weak self] in
            while self?.isRunning == true, self?.stage != nil {
                do { try await sleep(.milliseconds(100)) } catch { break }
                self?.tick()
            }
            self?.isTicking = false
        }
    }

    /// As it is drawn.
    var time: String { "" }

    /// "1 hour, 3 minutes, 20 seconds"
    static func spoken(_ seconds: Int) -> String {
        let form = LengthForm(hasDays: seconds >= 86400)
        let all = form.parts.compactMap { part -> String? in
            let number = form.value(part, of: max(0, seconds))
            guard number > 0 else { return nil }
            let n = String(number)
            return part == .days ? ArxWords.nDays(n: n) : part == .hours ? ArxWords.nHours(n: n) : part == .minutes ? ArxWords.nMinutes(n: n) : ArxWords.nSeconds(n: n)
        }
        return all.isEmpty ? ArxWords.nSeconds(n: "0") : ArxWords.joined(all)
    }
}

/// The model of a ring that runs down, with the time that is left.
@MainActor @Observable public final class CountdownModel: CountingModel<CountdownOptions> {
    private var length: Int
    @ObservationIgnored private var isDone: Bool

    /// Makes one.
    public init(_ options: CountdownOptions = CountdownOptions()) {
        (length, isDone) = (max(0, options.length), options.elapsed >= options.length)
        super.init(options, width: .natural)
    }

    override func given(_ new: CountdownOptions, before old: CountdownOptions) {
        if new.length != old.length { length = max(0, new.length) }
        super.given(new, before: old)
    }

    /// The milliseconds that are left.
    public var remaining: Int { max(0, length - elapsed) }
    /// The share of it that is left.
    var share: Double { length > 0 ? Double(remaining) / Double(length) : 0 }
    /// Another length, in milliseconds. What has gone stays gone.
    public func setLength(_ ms: Int) {
        length = max(0, ms)
        tick()
    }

    override func ticked() {
        if remaining > 0 {
            isDone = false
        } else if !isDone {
            isDone = true
            calls.onDone?()
        }
    }

    override var time: String { clockText(ms: remaining, up: true) }
    /// Its label, how much is left, and whether it stands still.
    override public var reads: String {
        let left = remaining
        return ArxWords.joined([label, left > 0 ? ArxWords.timeLeft(time: Self.spoken((left + 999) / 1000)) : ArxWords.timeOver, isRunning || left == 0 ? "" : ArxWords.paused])
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(CountdownFace(model: self)) }
}

/// The model of the time that has gone, in large digits.
@MainActor @Observable public final class StopwatchModel: CountingModel<StopwatchOptions> {
    /// Makes one.
    public init(_ options: StopwatchOptions = StopwatchOptions()) { super.init(options, width: options.width) }

    override func given(_ new: StopwatchOptions, before old: StopwatchOptions) {
        rewidth(new.width, before: old.width)
        super.given(new, before: old)
    }

    override var time: String { clockText(ms: elapsed, tenths: options.tenths) }
    /// Its label, how much has gone, and whether it stands still.
    override public var reads: String { ArxWords.joined([label, Self.spoken(elapsed / 1000), isRunning ? "" : ArxWords.paused]) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(StopwatchFace(model: self)) }
}
