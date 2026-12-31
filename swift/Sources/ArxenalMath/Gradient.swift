import Foundation

/// Colours along a line, from two to eight of them.
public struct ColorGradient: Hashable, Sendable {
    /// One of its colours.
    public struct Stop: Hashable, Sendable {
        /// From 0 to 1. A number with as many digits as on the other platforms, so that all of them write the same.
        public var at: Float
        /// The colour.
        public var color: RGBA

        /// Makes one.
        public init(at: Float, color: RGBA) {
            self.at = at
            self.color = color
        }

        /// Its place in percent, with at most one digit after the point.
        public var percent: Double { Double(tenths) / 10 }
        private var tenths: Int { Int((at * 1000).rounded(.toNearestOrAwayFromZero)) }

        /// "#ff0000 12.5%"
        public func text(alpha: Bool) -> String {
            (alpha ? color.rgbaText : color.rgbText) + " \(tenths / 10)" + (tenths % 10 == 0 ? "" : ".\(tenths % 10)") + "%"
        }
    }

    /// The fewest that there can be.
    public static let least = 2
    /// The most that there can be.
    public static let most = 8

    /// In their order.
    public var stops: [Stop]

    /// Makes one.
    public init(_ stops: [Stop]) { self.stops = stops }

    /// Reads "#ff0000 0%, #0000ff 100%": colours as ``RGBA/read(_:)`` does, each with its place, in order. Without any places they are at equal
    /// distances. Nothing for anything else.
    public init?(_ text: String) {
        var all: [Stop] = [], placed = 0
        for part in text.split(separator: ",", omittingEmptySubsequences: false) {
            let one = part.trimmed, gap = one.firstIndex(of: " ")
            guard let color = RGBA.read(String(gap.map { one[..<$0] } ?? one))?.color else { return nil }
            var stop = Stop(at: 0, color: color)
            if let gap {
                guard let place = Self.place(one[gap...].trimmed), place >= all.last?.at ?? 0 else { return nil }
                stop.at = place
                placed += 1
            }
            all.append(stop)
        }
        guard (Self.least...Self.most).contains(all.count), placed == 0 || placed == all.count else { return nil }
        if placed == 0 { for index in all.indices { all[index].at = Float(index) / Float(all.count - 1) } }
        stops = all
    }

    /// "40%" or "12.5%"
    private static func place(_ text: Substring) -> Float? {
        let digits = text.utf8.dropLast(), point = UInt8(ascii: ".")
        guard text.utf8.last == UInt8(ascii: "%"), (1...7).contains(digits.count), digits.first != point, digits.filter({ $0 == point }).count <= 1,
              digits.allSatisfy({ (48...57).contains($0) || $0 == point }), let percent = Float(String(text.dropLast()) + (digits.last == point ? "0" : "")), percent <= 100 else { return nil }
        return percent / 100
    }

    /// As it is read, with the places.
    public func text(alpha: Bool) -> String { stops.map { $0.text(alpha: alpha) }.joined(separator: ", ") }

    /// The colour at a place. Each channel goes straight from one to the next, alpha too.
    public func color(at share: Float) -> RGBA {
        guard let first = stops.first, let last = stops.last else { return RGBA(0) }
        guard let next = stops.firstIndex(where: { $0.at > share }) else { return last.color }
        guard next > 0 else { return first.color }
        let from = stops[next - 1], to = stops[next], part = (share - from.at) / (to.at - from.at)
        return RGBA([UInt32(24), 16, 8, 0].reduce(UInt32(0)) { all, shift in
            let a = Float(from.color.value >> shift & 255), b = Float(to.color.value >> shift & 255)
            return all | UInt32((a + (b - a) * part).rounded(.toNearestOrAwayFromZero)) << shift
        })
    }

    /// One more in the middle of the widest gap, in the colour that is there. Of equal gaps it is the first one.
    public var between: Stop {
        var widest: Float = -1, middle: Float = 0.5
        for index in 0...stops.count {          // Also before the first and after the last
            let from = index > 0 ? stops[index - 1].at : 0, to = index < stops.count ? stops[index].at : 1
            if to - from > widest + 1e-6 {
                widest = to - from
                middle = (from + to) / 2
            }
        }
        middle = (middle * 100).rounded(.toNearestOrAwayFromZero) / 100
        return Stop(at: middle, color: color(at: middle))
    }
}

extension Substring {
    /// Without the spaces around it.
    fileprivate var trimmed: Substring {
        let front = drop { $0 == " " }
        return front.lastIndex { $0 != " " }.map { front[...$0] } ?? ""
    }
}
