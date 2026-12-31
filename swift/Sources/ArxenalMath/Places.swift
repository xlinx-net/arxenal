import Foundation

/// How degrees of latitude and longitude are written.
public enum PlaceForm: String, CaseIterable, Hashable, Sendable {
    /// 52.51630°
    case decimal
    /// 52° 30.978', as on charts.
    case minutes
    /// 52° 30' 58.7", as on maps.
    case seconds
}

/// Latitude or longitude as people write it: one number without its direction. What doesn't fit rounds up into the next part, so that there are never 60 minutes. About
/// a metre exact.
public struct PlaceText: Hashable, Sendable {
    /// South, or west. Never of what is written as 0.
    public let isNegative: Bool
    /// With ° ' " and without a direction, as that is a word of a language.
    public let text: String

    /// Writes one. Nothing for what isn't a number, or is more than all the way around.
    public init?(_ degrees: Double, _ form: PlaceForm) {
        guard degrees.isFinite, abs(degrees) <= 360 else { return nil }
        func number(_ units: Int, _ each: Int, _ digits: Int, _ whole: Int) -> String { padded(units / each, whole) + "." + padded(units % each, digits) }
        let units: Int
        switch form {
        case .decimal:
            units = Int((abs(degrees) * 100_000).rounded())
            text = number(units, 100_000, 5, 1) + "\u{B0}"
        case .minutes:
            units = Int((abs(degrees) * 60_000).rounded())
            text = "\(units / 60_000)\u{B0} " + number(units % 60_000, 1000, 3, 2) + "'"
        case .seconds:
            units = Int((abs(degrees) * 36_000).rounded())
            text = "\(units / 36_000)\u{B0} " + padded(units % 36_000 / 600, 2) + "' " + number(units % 600, 10, 1, 2) + "\""
        }
        isNegative = degrees < 0 && units > 0
    }

    /// From -90 to 90, and from -180 to 180.
    public static func isPlace(latitude: Double, longitude: Double) -> Bool { abs(latitude) <= 90 && abs(longitude) <= 180 }
}
