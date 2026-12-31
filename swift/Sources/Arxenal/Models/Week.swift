import ArxenalMath
import SwiftUI

// The time of the day, days of the week, and a date on wheels. None of it knows what time it is: an app says so

/// The model of the time of the day, with hands or as digits. It stands still until it is given another one.
@MainActor @Observable public final class ClockModel: OptionsComponent<ClockOptions>, FacedDrawing {
    /// Makes one.
    public init(_ options: ClockOptions = ClockOptions()) { super.init(options, id: ownID("", or: options.label, is: "clock"), label: options.label, width: options.width) }

    override func given(_ new: ClockOptions, before old: ClockOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    /// The time, if it is known.
    public var time: TimeOfDay? { TimeOfDay(options.time) }
    /// Whether it knows it.
    public var isKnown: Bool { time != nil }
    /// Another time, such as 10:09 or 10:09:30. False if it isn't one: then the clock doesn't know it.
    @discardableResult public func set(_ time: String) -> Bool {
        options.time = time
        return isKnown
    }

    /// Only the digits.
    var digits: String { time.map { options.twelve ? $0.ofTwelve : $0.description } ?? "--:--" }
    /// Which half of the day, if it counts to twelve.
    var half: String { time.map { !options.twelve ? "" : $0.isMorning ? ArxWords.am : ArxWords.pm } ?? "" }
    /// The time as digits.
    override public var reads: String {
        let says = !isKnown ? ArxWords.notKnown : half.isEmpty ? digits : digits + " " + half
        return label.isEmpty ? says : ArxWords.labelAndValue(label: label, value: says)
    }

    var size: Int { options.size }
    func caption(tiny: Bool) -> String { isKnown ? "" : Words.sentence(ArxWords.notKnown) }
    var isCaptionMuted: Bool { true }
    override func view(_ content: AnyView?) -> AnyView { AnyView(ClockFace(model: self)) }
}

/// The model of on which days of the week. Each is a toggle.
@MainActor @Observable public final class WeekdaysModel: OptionsComponent<WeekdaysOptions> {
    /// By their numbers: 0 is Sunday. They are called this in every language.
    static let names = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]
    private var on: Set<Int>

    /// Makes one.
    public init(_ options: WeekdaysOptions = WeekdaysOptions()) {
        on = Self.read(options.days)
        super.init(options, id: ownID(options.id, or: options.label, is: "weekdays"), label: options.label, width: options.width)
    }

    private static func read(_ days: [String]) -> Set<Int> { Set(days.compactMap { names.firstIndex(of: $0) }) }

    override func given(_ new: WeekdaysOptions, before old: WeekdaysOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.days != old.days { setDays(new.days) }
    }
    override var standing: [Double] { on.sorted().map(Double.init) }
    override func agree(with options: WeekdaysOptions, on names: Set<String>) { if names.contains("days") { setDays(options.days) } }

    /// Those that are on, from Monday.
    public var days: [String] { (1...7).map { $0 % 7 }.filter(on.contains).map { Self.names[$0] } }
    /// Others. Doesn't call `onChange`.
    public func setDays(_ days: [String]) {
        let new = Self.read(days)
        guard new != on else { return }
        on = new
        changed()
    }

    /// Which day stands at a place.
    func day(at place: Int) -> Int { around(options.firstWeekday + place, 7) }
    func isOn(at place: Int) -> Bool { on.contains(day(at: place)) }
    func name(at place: Int) -> String { heardName(Self.names[day(at: place)], or: ArxWords.words(Self.names[day(at: place)])) }
    func letter(at place: Int) -> String { letter(of: Self.names[day(at: place)], or: ArxWords.words(Self.names[day(at: place)] + "_letter")) }

    private func flip(_ day: Int) {
        on.formSymmetricDifference([day])
        changed()
        calls.onChange?(days)
    }

    override var endings: [String] { [""] + (1...7).map { "-" + Self.names[$0 % 7] } }
    override var stops: Int { 7 }
    override func canUse(_ stop: Int) -> Bool { off(Self.names[day(at: stop)]) == nil }
    override func hasPart(_ part: String) -> Bool { stop(ofPart: part) != nil }
    override func stop(ofPart part: String) -> Int? { (0..<7).first { Self.names[day(at: $0)] == part } }
    override func activate(_ stop: Int) { flip(day(at: stop)) }

    /// A toggle for each day, in the order on the screen. Each is a part of the value, so each says what is new about it.
    override public var affordances: [Affordance] {
        (0..<7).map { place in
            var one = about(.toggle)
            one.id += "-" + Self.names[day(at: place)]
            one.label = label.isEmpty ? name(at: place) : ArxWords.labelAndPart(label: label, part: name(at: place))
            one.on = isOn(at: place)
            say(Self.names[day(at: place)], of: &one)
            return one
        }
    }

    /// Switches a day. It has to say which way.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard let day = Self.names.firstIndex(where: { id == self.id + "-" + $0 }) else { return .unknown }
        return operation.switches(on.contains(day)) { flip(day) }
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(WeekdaysFace(model: self)) }
}

/// The model of a date on three wheels. It is always one that there is, so it needs no reason why it won't do. Where there is none, or nobody knows it, all three show --.
@MainActor @Observable public final class DatePickerModel: PickedModel<DatePickerOptions> {
    private static let months = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"]
    /// The years where nobody says others.
    nonisolated static let firstYear = 1900, lastYear = 2099

    private var setting = DateSetting()
    private(set) var first = ArxDate(year: 1, month: 1, day: 1)
    private(set) var last = ArxDate(year: ArxDate.lastYear, month: 12, day: 31)
    /// Empty until it is made.
    @ObservationIgnored private var wheels: [DatePart: WheelModel] = [:]

    /// Makes one.
    public init(_ options: DatePickerOptions = DatePickerOptions()) {
        super.init(options, id: ownID(options.id, or: options.label, is: "date"), label: options.label, width: options.width)
        begin(Made(options))
        for part in DatePart.allCases { wheels[part] = wheel(for: part) }
        show()
    }

    /// What one has that is made with these options.
    private struct Made: Equatable {
        var first: ArxDate, last: ArxDate, there: IsThere, date: ArxDate

        /// Its years go by the first and the last day, and never by the value: one that is made anew has the same.
        init(_ options: DatePickerOptions) {
            func day(_ text: String) -> ArxDate? { ArxDate(text, order: options.order) }
            let from = day(options.first), to = day(options.last)
            first = from ?? ArxDate(year: to.map { $0.year < firstYear ? max(1, $0.year - 199) : firstYear } ?? firstYear, month: 1, day: 1)
            last = max(first, to ?? ArxDate(year: first.year > lastYear ? min(ArxDate.lastYear, first.year + 199) : lastYear, month: 12, day: 31))
            let is_ = options.value.flatMap(day)
            there = options.value == nil ? .unknown : is_ == nil && options.allowEmpty ? .none : .one
            date = clamp(first, is_ ?? day(options.today) ?? ArxDate(year: 2000, month: 1, day: 1), last)
        }
        init(first: ArxDate, last: ArxDate, there: IsThere, date: ArxDate) { (self.first, self.last, self.there, self.date) = (first, last, there, date) }
    }
    private var now: Made { Made(first: first, last: last, there: there, date: setting.date) }
    private func begin(_ made: Made) {
        limit(made)
        there = made.there
        setting.set(made.date)
    }
    private func limit(_ made: Made) {
        (first, last) = (made.first, made.last)
        (setting.firstYear, setting.lastYear) = (first.year, last.year)
    }
    override func make(_ options: DatePickerOptions) {
        begin(Made(options))
        showsYears = true
        super.make(options)
    }

    override func given(_ new: DatePickerOptions, before old: DatePickerOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.rows != old.rows { for wheel in wheels.values { wheel.options.rows = new.rows } }
        let made = Made(new)
        if new.value == old.value, now == Made(old) {
            if now != made || allowsEmpty != new.allowEmpty { make(new) }           // As the app said it, on what there is now
            return
        }
        if (first, last) != (made.first, made.last) {
            limit(made)
            if there.hasOne { setting.set(clamp(first, setting.date, last)) } else { beginAgain() }
            showsYears = true
            show()
        }
        setAllowEmpty(new.allowEmpty)
        if new.value != old.value { say(new.value) }
    }
    override func begin(with options: DatePickerOptions, without gone: Set<String>) { if gone.contains("value") { make(options) } }
    override var standing: [Double] { [Double(setting.date.year), Double(setting.date.month), Double(setting.date.day)] + standsThere }
    override func agree(with options: DatePickerOptions, on names: Set<String>) { if names.contains("value") { say(options.value) } }
    private func say(_ text: String?) { if let text { setValue(text) } else { setUnknown() } }

    /// 2026-12-28. Empty while there is none, or nobody knows it.
    public var value: String { valueText }
    /// The same as a day. While there is none it is the one that a hand begins with: ``value`` tells the two apart.
    public var date: ArxDate { setting.date }
    /// Another date. The empty text is none, where there may be none. Doesn't call `onChange`. False, and nothing changed, if it isn't one from the first to the last.
    @discardableResult public func setValue(_ text: String) -> Bool {
        if text.isEmpty, allowsEmpty {
            clear()
            return true
        }
        guard let date = ArxDate(text, order: options.order), date >= first, date <= last else { return false }
        if date != setting.date || !there.hasOne {          // The same again changes nothing, not even which day was wanted
            there = .one
            setting.set(date)
            show()
        }
        return true
    }

    override var written: String { setting.date.description }
    override func beginAgain() { setting.set(clamp(first, ArxDate(options.today, order: options.order) ?? ArxDate(year: 2000, month: 1, day: 1), last)) }
    override var hasPlaceBelow: Bool { true }
    override var firstPlace: Component { shown.first?.wheel ?? self }
    override var heardName: String { label.isEmpty ? Words.sentence(ArxWords.date) : label }
    override func tell() { calls.onChange?(value) }
    override func tellDone() { calls.onDone?(value) }

    private func least(_ part: DatePart) -> Int { part == .year ? first.year : 1 }
    private func count(_ part: DatePart) -> Int { part == .day ? ArxDate.days(in: setting.date.month, of: setting.date.year) : part == .month ? 12 : last.year - first.year + 1 }
    private func called(_ part: DatePart) -> String { label.isEmpty ? Words.sentence(part.word) : ArxWords.labelAndPart(label: label, part: part.word) }

    private func wheel(for part: DatePart) -> WheelModel {
        var options = WheelOptions(label: called(part), count: count(part), chosen: setting.date[part] - least(part), rows: options.rows, loops: part != .year, width: .fill)
        if part == .month {
            options.item = { ArxWords.words(Self.months[around($0, 12)]) }
            options.ids = (1...12).map { String($0) }       // Not from its name, as that is another one in each language
        } else {
            options.item = { [weak self] (index: Int) -> String in
                guard let self else { return "" }
                return String(least(part) + index)
            }
        }
        options.onChange = { [weak self] (index: Int) -> Void in
            guard let self else { return }
            turned(part, to: least(part) + index)
        }
        return WheelModel(options)
    }

    override func partsRenamed() { for (part, wheel) in wheels { wheel.setLabel(called(part)) } }

    /// By a person. From none it begins with what the wheels are on.
    private func turned(_ part: DatePart, to value: Int) {
        let before = inIt
        byPerson {
            there = .one
            setting.turn(part, by: value - setting.date[part])
            setting.keep(from: first, to: last, turning: part)
            show()
        }
        if inIt != before {
            byPerson(changed)
            tell()
        }
    }

    /// Every wheel goes to where the date is.
    override func show() {
        let years = showsYears
        showsYears = false
        for (part, wheel) in wheels {
            let to = setting.date[part] - least(part)
            wheel.choose(to)                    // First where it is, so that it is still there when there are fewer
            if part == .day || years { wheel.setCount(count(part)) }
            wheel.choose(to)
            wheel.setThere(there)
        }
        super.show()
    }
    /// There are other years by now, or the same ones for the first time.
    @ObservationIgnored private var showsYears = false

    /// Draws the months as numbers, where their names have no room. To others they keep their names.
    func shortenMonths(_ short: Bool) {
        guard let month = wheels[.month], (month.short != nil) != short else { return }
        let number: @MainActor (Int) -> String = { "\(around($0, 12) + 1)" }
        month.short = short ? number : nil
    }
    var monthNames: [String] { Self.months.map { ArxWords.words($0) } }

    /// The wheels in the order on the screen.
    var shown: [(part: DatePart, wheel: WheelModel)] { options.order.parts.compactMap { part in wheels[part].map { (part, $0) } } }
    override var parts: [Component] { shown.map(\.wheel) + [nonePlace].compactMap(\.self) }
    override var comesFirst: Bool { true }

    /// The whole of it, as with a field: only that says what a form knows, and it takes all of a date at once. Its wheels are lists of their own.
    override public var affordances: [Affordance] {
        var one = about(.action)
        one.label = labelAndValue
        return [one]
    }

    /// Takes a date, or none where there may be none, or leads somebody to the first of its wheels.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        switch operation {
        case .write(let text), .invoke(.some(let text)): return takeWholly { setValue(text) }
        case .invoke:
            if let first = shown.first?.wheel { stage?.turn(to: first) }
            return .done
        case .set, .go: return .badArguments
        default: return .unsupported
        }
    }
    override func ending(of part: Component) -> String? { part === nonePlace ? "-none" : shown.first { $0.wheel === part }.map { "-" + $0.part.rawValue } }
    override var endings: [String] { ["", "-day", "-month", "-year"] }

    override func view(_ content: AnyView?) -> AnyView { AnyView(DatePickerFace(model: self)) }
}
