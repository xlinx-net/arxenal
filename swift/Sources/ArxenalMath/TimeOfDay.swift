/// A time of the day as text and as hands. It never asks what time it is.
public struct TimeOfDay: Hashable, Sendable, CustomStringConvertible {
    /// From 0 to 23.
    public package(set) var hour: Int
    /// From 0 to 59.
    public package(set) var minute: Int
    /// From 0 to 59, if it is said.
    public package(set) var second: Int?

    /// Makes one. What is beyond an end is that end.
    public init(hour: Int, minute: Int, second: Int? = nil) { (self.hour, self.minute, self.second) = (min(max(0, hour), 23), min(max(0, minute), 59), second.map { min(max(0, $0), 59) }) }

    /// Reads 10:09 or 10:09:30, from 00:00 to 23:59:59, as ISO 8601 has it. 9:05 is fine as well.
    public init?(_ text: String) {
        let parts = text.utf8.split(separator: UInt8(ascii: ":"), omittingEmptySubsequences: false)
        guard parts.count == 2 || parts.count == 3, parts.dropFirst().allSatisfy({ $0.count == 2 }) else { return nil }
        let numbers = parts.compactMap { wholeNumber($0, most: 2) }
        guard numbers.count == parts.count, numbers[0] < 24, numbers.dropFirst().allSatisfy({ $0 < 60 }) else { return nil }
        (hour, minute, second) = (numbers[0], numbers[1], numbers.count > 2 ? numbers[2] : nil)
    }

    /// How many seconds of the day are over. One without seconds is on the minute, only to compare it.
    public var seconds: Int { hour * 3600 + minute * 60 + (second ?? 0) }
    /// 0 is 12, and 13 is 1.
    public var hourOfTwelve: Int { hour % 12 == 0 ? 12 : hour % 12 }
    /// Before noon.
    public var isMorning: Bool { hour < 12 }

    /// Where the hands are, in degrees clockwise from the top. That of the hour goes on with the minutes, and that of the minute with the seconds if they are said.
    public var hands: (hour: Double, minute: Double, second: Double?) {
        let minutes = Double(minute) + Double(second ?? 0) / 60
        return ((Double(hour % 12) + minutes / 60) * 30, minutes * 6, second.map { Double($0) * 6 })
    }

    /// Colons between them, without the hour.
    private var rest: String { ":" + padded(minute, 2) + (second.map { ":" + padded($0, 2) } ?? "") }
    /// 09:05:30
    public var description: String { padded(hour, 2) + rest }
    /// 9:05:30, without saying which half of the day.
    public var ofTwelve: String { String(hourOfTwelve) + rest }
}
