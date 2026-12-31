import Foundation

/// What follows from what a barometer, a thermometer and a hygrometer say. Metres, hPa, °C, percent and m/s. Outside of the range that a formula was made for, and
/// for what isn't a number, there is nothing.
public enum Air {
    /// hPa at sea level in the standard atmosphere.
    public static let standard = 1013.25

    // Sea level of the standard atmosphere: 288.15 K, 0.0065 K less for each metre, and the exponent g M / (R L) with g 9.80665 m/s², M 0.0289644 kg/mol and R
    // 8.31432 J/(mol K), the value of 1976
    private static let kelvin = 288.15, lapse = 0.0065, power = 9.80665 * 0.0289644 / (8.31432 * 0.0065), heights = -610.0...11000
    private static func share(at altitude: Double) -> Double { pow(1 - lapse * altitude / kelvin, power) }

    /// How high it is where this pressure is, if it is `reference` at sea level: the barometric formula of the International Standard Atmosphere (ISO 2533, and the
    /// same in the U.S. Standard Atmosphere, 1976) for its lowest layer, from -610 m to 11000 m. As every altimeter it takes the air for standard air.
    public static func altitude(pressure: Double, reference: Double = standard) -> Double? {
        guard pressure > 0, reference > 0, pressure.isFinite, reference.isFinite else { return nil }
        let high = kelvin / lapse * (1 - pow(pressure / reference, 1 / power))
        return high >= heights.lowerBound - 0.5 && high <= heights.upperBound + 0.5 ? high : nil
    }

    /// The pressure so high up.
    public static func pressure(at altitude: Double, reference: Double = standard) -> Double? {
        heights.contains(altitude) && reference > 0 && reference.isFinite ? reference * share(at: altitude) : nil
    }

    /// What the pressure would be at sea level, if it is this one so high up. What an altimeter is set to so that it shows that height.
    public static func atSeaLevel(pressure: Double, altitude: Double) -> Double? {
        heights.contains(altitude) && pressure > 0 && pressure.isFinite ? pressure / share(at: altitude) : nil
    }

    /// Magnus' formula with the coefficients of Alduchov and Eskridge (1996), as recommended by Lawrence (2005), from -40 to 50 °C and above 0 percent.
    public static func dewPoint(temperature: Double, humidity: Double) -> Double? {
        guard temperature >= -40, temperature <= 50, humidity > 0, humidity <= 100 else { return nil }
        let a = 17.625, b = 243.04, part = log(humidity / 100) + a * temperature / (b + temperature)
        return b * part / (a - part)
    }

    /// How hot it feels, as the U.S. National Weather Service has it: its simple formula where it isn't that hot, and else the regression of Rothfusz (1990), with what the
    /// service takes off in dry air and adds in humid air. From 10 °C to 48.9 °C.
    public static func heatIndex(temperature: Double, humidity r: Double) -> Double? {
        let t = temperature * 9 / 5 + 32
        guard t >= 49.99, t <= 120.01, r >= 0, r <= 100 else { return nil }
        let simple = (0.5 * (t + 61 + (t - 68) * 1.2 + r * 0.094) + t) / 2
        guard simple >= 80 else { return (simple - 32) * 5 / 9 }
        let straight = -42.379 + 2.04901523 * t + 10.14333127 * r, squares = -0.22475541 * t * r - 0.00683783 * t * t - 0.05481717 * r * r
        let cubes = 0.00122874 * t * t * r + 0.00085282 * t * r * r - 0.00000199 * t * t * r * r
        // What the service takes off in dry air, and adds in humid air that isn't very hot. 80 °F as °C isn't quite 80 °F any more
        let dry = r < 13 && t >= 79.99 && t <= 112.01 ? (13 - r) / 4 * (max(0, 17 - abs(t - 95)) / 17).squareRoot() : 0
        let humid = r > 85 && t >= 79.99 && t <= 87 ? (r - 85) / 10 * ((87 - t) / 5) : 0
        return (straight + squares + cubes - dry + humid - 32) * 5 / 9
    }

    /// How cold it feels: the index of the weather services of Canada and the U.S. (2001), up to 10 °C and from more than 4.8 km/h on, with the wind 10 m above the ground.
    public static func windChill(temperature t: Double, wind: Double) -> Double? {
        let speed = wind * 3.6
        guard t <= 10, t >= -60, speed > 4.8, speed < 200 else { return nil }
        let power = pow(speed, 0.16)
        return 13.12 + 0.6215 * t - 11.37 * power + 0.3965 * t * power
    }
}
