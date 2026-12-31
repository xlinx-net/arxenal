package net.arxenal.math

import kotlin.math.abs
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.pow
import kotlin.math.sqrt

/**
 * What follows from what a barometer, a thermometer and a hygrometer say, in metres, hPa, °C, percent and m/s. Outside of the range that a formula
 * was made for, and for what isn't a number, there is nothing: null.
 */
public object Air {
    /** hPa at sea level in the standard atmosphere. */
    public const val STANDARD: Float = 1013.25f

    // Sea level of the standard atmosphere: 288.15 K, 0.0065 K less for each metre, and the exponent g M / (R L) with g 9.80665 m/s², M 0.0289644
    // kg/mol and R 8.31432 J/(mol K), the value of 1976
    private const val KELVIN = 288.15
    private const val LAPSE = 0.0065
    private const val POWER = 9.80665 * 0.0289644 / (8.31432 * LAPSE)
    private val HIGHS = -610.0..11000.0

    /**
     * How high it is where this pressure is, if it is [reference] at sea level: the barometric formula of the International Standard Atmosphere
     * (ISO 2533, and the same in the U.S. Standard Atmosphere, 1976) for its lowest layer, from -610 m to 11000 m. As every altimeter it takes the
     * air for standard air.
     */
    public fun altitude(pressure: Float, reference: Float = STANDARD): Float? {
        if (!(pressure > 0) || !(reference > 0) || !pressure.isFinite() || !reference.isFinite()) return null
        val high = KELVIN / LAPSE * (1 - (pressure.toDouble() / reference).pow(1 / POWER))
        return high.takeIf { it >= HIGHS.start - 0.5 && it <= HIGHS.endInclusive + 0.5 }?.toFloat()
    }

    private fun shareAt(altitude: Float) = (1 - LAPSE * altitude / KELVIN).pow(POWER)

    /** The pressure so high up. */
    public fun pressureAt(altitude: Float, reference: Float = STANDARD): Float? =
        if (altitude.toDouble() !in HIGHS || !(reference > 0) || !reference.isFinite()) null else (reference * shareAt(altitude)).toFloat()

    /**
     * What the pressure would be at sea level, if it is this one so high up. It is what an altimeter is set to so that it shows that height.
     */
    public fun atSeaLevel(pressure: Float, altitude: Float): Float? =
        if (altitude.toDouble() !in HIGHS || !(pressure > 0) || !pressure.isFinite()) null else (pressure / shareAt(altitude)).toFloat()

    /**
     * Magnus' formula with the coefficients of Alduchov and Eskridge (1996), as recommended by Lawrence (2005), from -40 to 50 °C and above 0 percent.
     */
    public fun dewPoint(temperature: Float, humidity: Float): Float? {
        if (temperature !in -40f..50f || !(humidity > 0 && humidity <= 100)) return null
        val a = 17.625
        val b = 243.04
        val part = ln(humidity.toDouble() / 100) + a * temperature / (b + temperature)
        return (b * part / (a - part)).toFloat()
    }

    /**
     * How hot it feels, as the U.S. National Weather Service works it out: its simple formula where it isn't that hot, and otherwise the regression
     * of Rothfusz (1990) with what it takes off in dry air and adds in humid air. From 50 to 120 °F (10 to 48.9 °C).
     */
    public fun heatIndex(temperature: Float, humidity: Float): Float? {
        val t = temperature.toDouble() * 9 / 5 + 32
        val r = humidity.toDouble()
        if (t !in 50 - UNSURE..120 + UNSURE || r !in 0.0..100.0) return null
        val simple = (0.5 * (t + 61 + (t - 68) * 1.2 + r * 0.094) + t) / 2
        if (simple < 80) return ((simple - 32) * 5 / 9).toFloat()
        var hot = -42.379 + 2.04901523 * t + 10.14333127 * r - 0.22475541 * t * r - 0.00683783 * t * t - 0.05481717 * r * r +
            0.00122874 * t * t * r + 0.00085282 * t * r * r - 0.00000199 * t * t * r * r
        if (r < 13 && t in 80 - UNSURE..112 + UNSURE) {
            hot -= (13 - r) / 4 * sqrt(max(0.0, 17 - abs(t - 95)) / 17)
        } else if (r > 85 && t in 80 - UNSURE..87.0) {
            hot += (r - 85) / 10 * ((87 - t) / 5)
        }
        return ((hot - 32) * 5 / 9).toFloat()
    }

    // 80 °F as °C isn't quite 80 °F any more
    private const val UNSURE = 0.01

    /**
     * How cold it feels: the index of the weather services of Canada and the U.S. (2001), up to 10 °C and from more than 4.8 km/h on, with the wind
     * 10 m above the ground.
     */
    public fun windChill(temperature: Float, wind: Float): Float? {
        val t = temperature.toDouble()
        val v = wind.toDouble() * 3.6
        if (t !in -60.0..10.0 || !(v > 4.8 && v < 200)) return null
        val power = v.pow(0.16)
        return (13.12 + 0.6215 * t - 11.37 * power + 0.3965 * t * power).toFloat()
    }
}
