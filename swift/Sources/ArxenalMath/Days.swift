// Days and lengths of time as numbers and text. None of it asks what time it is, nor any calendar of the system.

/// The order in which a date is shown and typed. As a value it is always written like the last.
public enum DateOrder: String, CaseIterable, Hashable, Sendable {
    /// 28.12.2026
    case dayMonthYear = "day_month_year"
    /// 12/28/2026
    case monthDayYear = "month_day_year"
    /// 2026-12-28
    case yearMonthDay = "year_month_day"

    /// Its parts, from the first to the last.
    public var parts: [DatePart] {
        switch self {
        case .dayMonthYear: [.day, .month, .year]
        case .monthDayYear: [.month, .day, .year]
        case .yearMonthDay: [.year, .month, .day]
        }
    }
    /// What is between them.
    public var separator: String { self == .dayMonthYear ? "." : self == .monthDayYear ? "/" : "-" }
}

/// What a date is made of.
public enum DatePart: String, CaseIterable, Hashable, Sendable {
    case day, month, year

    /// How many digits it is written with.
    public var digits: Int { self == .year ? 4 : 2 }
}

/// A day of the calendar that all platforms of the kit count with.
public struct ArxDate: Hashable, Sendable, Comparable, CustomStringConvertible {
    /// The year, such as 2026.
    public var year: Int
    /// The month, from 1.
    public var month: Int
    /// The day of the month, from 1.
    public var day: Int

    /// Years go from 1 to this one.
    public static let lastYear = 9999

    /// Makes a day from its three numbers.
    public init(year: Int, month: Int, day: Int) {
        self.year = year
        self.month = month
        self.day = day
    }

    /// Reads "2026-12-22". Nothing if there is no such day.
    public init?(_ text: String) {
        let parts = text.split(separator: "-", omittingEmptySubsequences: false).map { Int($0) }
        guard parts.count == 3, let year = parts[0], let month = parts[1], let day = parts[2] else { return nil }
        self.init(year: year, month: month, day: day)
        guard exists else { return nil }
    }

    /// Reads one that is written like 2026-12-28, or in this order with the same one of . / - and a space between and a year of four digits.
    public init?(_ text: String, order: DateOrder) {
        let letters = Array(text.utf8)
        guard let first = letters.firstIndex(where: { !(48...57).contains($0) }), " -./".utf8.contains(letters[first]),
              let second = letters[(first + 1)...].firstIndex(of: letters[first]) else { return nil }
        let all = [letters[..<first], letters[(first + 1)..<second], letters[(second + 1)...]]
        let parts = all[0].count == 4 && letters[first] == UInt8(ascii: "-") ? DateOrder.yearMonthDay.parts : order.parts
        var numbers: [DatePart: Int] = [:]
        for (digits, part) in zip(all, parts) {
            guard part != .year || digits.count == 4 else { return nil }
            numbers[part] = wholeNumber(digits, most: part.digits)
        }
        guard let year = numbers[.year], let month = numbers[.month], let day = numbers[.day] else { return nil }
        self.init(year: year, month: month, day: day)
        guard exists else { return nil }
    }

    /// "2026-12-22", as in its id for others.
    public var description: String { [padded(year, 4), padded(month, 2), padded(day, 2)].joined(separator: "-") }

    /// Whether there is such a day.
    public var exists: Bool {
        (1...Self.lastYear).contains(year) && (1...12).contains(month) && day >= 1 && day <= Self.days(in: month, of: year)
    }

    /// Whether a year has 366 days.
    public static func isLeap(_ year: Int) -> Bool { year % 4 == 0 && (year % 100 != 0 || year % 400 == 0) }

    /// How many days a month has.
    public static func days(in month: Int, of year: Int) -> Int {
        [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][turned(month - 1, by: 0, of: 12)] + (month == 2 && isLeap(year) ? 1 : 0)
    }

    /// Which day of its year it is, from 1.
    public var dayOfYear: Int { (1..<max(1, month)).reduce(day) { $0 + Self.days(in: $1, of: year) } }

    /// Since the last day before the year 1, which was a Sunday.
    private var number: Int {
        let before = year - 1
        return before * 365 + before / 4 - before / 100 + before / 400 + dayOfYear
    }

    /// Which weekday it is. 0 is Sunday.
    public var weekday: Int { turned(number, by: 0, of: 7) }

    /// How many days later another one is. Tomorrow is 1, and yesterday -1.
    public func days(until other: ArxDate) -> Int { other.number - number }

    /// The day so many days later, or earlier.
    public func adding(days: Int) -> ArxDate {
        var date = self
        date.day += days
        while date.day < 1 {
            date.month -= 1
            if date.month < 1 {
                date.month = 12
                date.year -= 1
            }
            date.day += Self.days(in: date.month, of: date.year)
        }
        while date.day > Self.days(in: date.month, of: date.year) {
            date.day -= Self.days(in: date.month, of: date.year)
            date.month += 1
            if date.month > 12 {
                date.month = 1
                date.year += 1
            }
        }
        return date
    }

    /// The same day so many months later, or the last one of a shorter month.
    public func adding(months: Int) -> ArxDate {
        let all = year * 12 + month - 1 + months
        let year = all / 12, month = all % 12 + 1
        return ArxDate(year: year, month: month, day: min(day, Self.days(in: month, of: year)))
    }

    /// Where the first week of a year begins, as a day of that year. 0 is the last day of the year before.
    private static func firstWeek(of year: Int, from weekday: Int, least: Int) -> Int {
        let into = turned(ArxDate(year: year, month: 1, day: 1).weekday, by: -weekday, of: 7)       // Days of that week before the year began
        return 7 - into >= least ? 1 - into : 8 - into
    }

    /// The number of its week, and the year that the week counts for, which the date needn't be in.
    ///
    /// - Parameters:
    ///   - weekday: The day that weeks begin with. 0 is Sunday, 1 Monday.
    ///   - least: How many days of the year its first week has at least. Left out it is 4 with weeks from Monday, as ISO 8601 says, and
    ///     1 with others, so that the week with 1 January is the first.
    public func week(from weekday: Int = 1, least: Int? = nil) -> (year: Int, week: Int) {
        let least = least ?? (weekday == 1 ? 4 : 1), day = dayOfYear, first = Self.firstWeek(of: year, from: weekday, least: least)
        if day < first {
            let length = Self.isLeap(year - 1) ? 366 : 365
            return (year - 1, (day + length - Self.firstWeek(of: year - 1, from: weekday, least: least)) / 7 + 1)
        }
        if day - (Self.isLeap(year) ? 366 : 365) >= Self.firstWeek(of: year + 1, from: weekday, least: least) { return (year + 1, 1) }
        return (year, (day - first) / 7 + 1)
    }

    /// The nearest day that there is. An app may have given one whose numbers are all 0.
    public var kept: ArxDate {
        let year = min(max(1, year), Self.lastYear), month = min(max(1, month), 12)
        return ArxDate(year: year, month: month, day: min(max(1, day), Self.days(in: month, of: year)))
    }

    /// Earlier days come first.
    public static func < (one: ArxDate, other: ArxDate) -> Bool { (one.year, one.month, one.day) < (other.year, other.month, other.day) }

    /// One of its numbers.
    public subscript(part: DatePart) -> Int {
        get { part == .day ? day : part == .month ? month : year }
        set { if part == .day { day = newValue } else if part == .month { month = newValue } else { year = newValue } }
    }
}

/// Digits and nothing else, at most so many of them.
func wholeNumber(_ digits: some Collection<UInt8>, most: Int) -> Int? {
    guard !digits.isEmpty, digits.count <= most, digits.allSatisfy({ (48...57).contains($0) }) else { return nil }
    return digits.reduce(0) { $0 * 10 + Int($1) - 48 }
}

func padded(_ number: Int, _ digits: Int) -> String {
    let text = String(number)
    return String(repeating: "0", count: max(0, digits - text.count)) + text
}

/// What came of typing something into a part.
public enum TypedInto: Hashable, Sendable {
    /// It is nothing for it.
    case refused
    /// More can come.
    case more
    /// It is full.
    case full
}

/// A date that is set part by part. The day that was wanted comes back: from 31 January over February to March is 31 March.
public struct DateSetting: Hashable, Sendable {
    /// Always one that exists.
    public private(set) var date = ArxDate(year: 2000, month: 1, day: 1)
    private var wanted = 1
    /// Turning a year goes from here.
    public var firstYear = 1
    /// To here.
    public var lastYear = ArxDate.lastYear

    /// 1 January 2000.
    public init() {}

    /// Sets all of it.
    public mutating func set(_ date: ArxDate) {
        self.date = date
        wanted = date.day
    }

    private mutating func fit() { date.day = min(wanted, ArxDate.days(in: date.month, of: date.year)) }

    /// The least that a part can be.
    public func least(_ part: DatePart) -> Int { part == .year ? firstYear : 1 }
    /// The most.
    public func most(_ part: DatePart) -> Int { part == .day ? ArxDate.days(in: date.month, of: date.year) : part == .month ? 12 : lastYear }

    /// Turns a part. Past its end it starts over.
    public mutating func turn(_ part: DatePart, by steps: Int) {
        let from = least(part)
        date[part] = from + turned(date[part] - from, by: steps, of: most(part) - from + 1)
        if part == .day { wanted = date.day } else { fit() }
    }

    /// Says what a part is to be. The 31st is the last day of a month that has fewer, and comes back in one that has it.
    public mutating func say(_ part: DatePart, _ value: Int) {
        guard part == .day else { return turn(part, by: value - date[part]) }
        wanted = max(1, value)
        fit()
    }

    /// Beyond the first or the last date it stays on that one. The day that was wanted isn't forgotten for that, unless it was the day that was turned.
    public mutating func keep(from first: ArxDate, to last: ArxDate, turning part: DatePart) {
        guard date < first || last < date else { return }
        let before = wanted
        set(date < first ? first : last)
        if part != .day { wanted = before }
    }

    /// All that was typed into a part so far. A year counts once it has four digits.
    public mutating func type(_ run: String, into part: DatePart) -> TypedInto {
        let end = part == .day ? 31 : part == .month ? 12 : lastYear, isWhole = run.utf8.count == part.digits
        guard let typed = wholeNumber(run.utf8, most: part.digits), typed <= end, !isWhole || typed >= least(part) else { return .refused }
        guard part != .year else {
            guard isWhole else { return .more }
            date.year = typed
            fit()
            return .full
        }
        if typed > 0 {
            if part == .day { wanted = typed } else { date.month = typed }      // The month may still come that has a 31st
            fit()
        }
        return isWhole || typed * 10 > end ? .full : .more
    }
}

// MARK: - Lengths of time

/// What a length of time is made of.
public enum LengthPart: String, CaseIterable, Hashable, Sendable {
    case days, hours, minutes, seconds

    /// How many seconds one of it is.
    public var seconds: Int { self == .days ? 86400 : self == .hours ? 3600 : self == .minutes ? 60 : 1 }
}

/// How lengths of time are written: 1:30:00, or 2:01:30:00 with days, or 1:30 without seconds.
public struct LengthForm: Hashable, Sendable {
    /// Has a part for days, and hours go up to 23. Without it they go up to 99.
    public var hasDays: Bool
    /// Has a part for seconds.
    public var hasSeconds: Bool

    /// Makes one.
    public init(hasDays: Bool = false, hasSeconds: Bool = true) {
        self.hasDays = hasDays
        self.hasSeconds = hasSeconds
    }

    /// Whether lengths can go in steps of so many seconds: so many go into a minute, or they are whole minutes of which so many go into an hour. That is 1, 2, 3, 4, 5, 6, 10, 12, 15, 20 and 30 of either. With any other
    /// one part would go by the next.
    public static func isStep(_ seconds: Int) -> Bool {
        let each = seconds % 60 == 0 ? seconds / 60 : seconds
        return (1..<60).contains(each) && 60 % each == 0
    }

    /// From the largest on.
    public var parts: [LengthPart] { (hasDays ? [.days] : []) + [.hours, .minutes] + (hasSeconds ? [.seconds] : []) }
    /// The most that a part can be.
    public func most(_ part: LengthPart) -> Int { part == .days ? 99 : part == .hours ? hasDays ? 23 : 99 : 59 }
    /// The longest that can be written, in seconds.
    public var longest: Int { parts.reduce(0) { $0 + most($1) * $1.seconds } }

    /// One of the parts of so many seconds.
    public func value(_ part: LengthPart, of seconds: Int) -> Int {
        switch part {
        case .days: hasDays ? seconds / 86400 : 0
        case .hours: hasDays ? seconds / 3600 % 24 : seconds / 3600
        case .minutes: seconds / 60 % 60
        case .seconds: seconds % 60
        }
    }

    /// Writes it. Only the first part has no zero in front.
    public func text(_ seconds: Int) -> String {
        parts.enumerated().map { $0 == 0 ? String(value($1, of: seconds)) : padded(value($1, of: seconds), 2) }.joined(separator: ":")
    }

    /// Reads one with all of its parts, or a number of seconds: a colon tells them apart. Nothing for what it can't show.
    public func read(_ text: String) -> Int? {
        guard text.utf8.contains(UInt8(ascii: ":")) else {
            guard let seconds = wholeNumber(text.utf8, most: 8), seconds <= longest, hasSeconds || seconds % 60 == 0 else { return nil }
            return seconds
        }
        let all = text.utf8.split(separator: UInt8(ascii: ":"), omittingEmptySubsequences: false)
        guard all.count == parts.count else { return nil }
        var seconds = 0
        for (index, (digits, part)) in zip(all, parts).enumerated() {
            guard let value = wholeNumber(digits, most: 2), value <= most(part), index == 0 || digits.count == 2 else { return nil }
            seconds += value * part.seconds
        }
        return seconds
    }
}

extension LengthForm {
    /// The one way in which a length of time goes from one program to another: 1:30:00, with as many hours as it takes and without a zero before them. The kit's own fields have seconds, so who sends that
    /// value writes it with this.
    public static func value(ofSeconds seconds: Int) -> String {
        let seconds = max(0, seconds)
        return String(seconds / 3600) + ":" + padded(seconds / 60 % 60, 2) + ":" + padded(seconds % 60, 2)
    }
    /// So many seconds of what is written like that. Nothing for any other way to write it, and for more than the 2399:59:59 that a field can have.
    public static func seconds(ofValue text: String) -> Int? {
        let all = text.utf8.split(separator: UInt8(ascii: ":"), omittingEmptySubsequences: false)
        guard all.count == 3, let hours = wholeNumber(all[0], most: 4), hours < 2400, all[0].count == 1 || all[0].first != UInt8(ascii: "0"),
              all[1].count == 2, let minutes = wholeNumber(all[1], most: 2), minutes < 60, all[2].count == 2, let seconds = wholeNumber(all[2], most: 2), seconds < 60 else { return nil }
        return (hours * 60 + minutes) * 60 + seconds
    }
}

/// What a clock shows for so many milliseconds: 3:20, 1:03:20, and with tenths 3:20.5. Rounded up, it is over only when it is over.
package func clockText(ms: Int, tenths: Bool = false, up: Bool = false) -> String {
    let each = tenths ? 100 : 1000, all = (max(0, ms) + (up ? each - 1 : 0)) / each, seconds = tenths ? all / 10 : all
    let front = seconds >= 3600 ? String(seconds / 3600) + ":" + padded(seconds / 60 % 60, 2) : String(seconds / 60)
    return front + ":" + padded(seconds % 60, 2) + (tenths ? "." + String(all % 10) : "")
}
