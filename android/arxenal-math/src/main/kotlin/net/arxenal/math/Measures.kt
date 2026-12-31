package net.arxenal.math

/** One of the units that something is measured in: so many of the first one for each, and so much of it for none. */
public data class MeasuredUnit(
    /** What it is in data, such as `kmh`. */
    val id: String,
    /** What is written after a number. It is the same in every language. */
    val label: String,
    /** So many of the first unit for each. */
    val factor: Float = 1f,
    /** So much of the first unit for none. */
    val offset: Float = 0f,
    /** How exact it is written if nobody says it. */
    val step: Float = 1f,
)

/**
 * What sensors measure, with the units that it is written in. What an app hands in is always in the first one.
 *
 * The factors are those of NIST Special Publication 811 (2008), appendix B.8, or follow from the exact ones there: a foot is 0.3048 m, an inch
 * 0.0254 m, a pound 453.59237 g, a nautical mile 1852 m, a mile 1609.344 m, a US gallon 231 cubic inches, an imperial one 4.54609 l, standard
 * gravity 9.80665 m/s², a millimetre of mercury 133.3224 Pa and an inch of it 3386.389 Pa.
 */
public enum class Quantity(
    /** Its units, the first one with the factor 1. */
    public val units: List<MeasuredUnit>,
) {
    /** °C, °F, K. */
    Temperature(
        listOf(
            MeasuredUnit("c", "\u00B0C", step = 0.1f),
            MeasuredUnit("f", "\u00B0F", 0.5555555556f, -17.7777777778f, 0.1f),
            MeasuredUnit("k", "K", 1f, -273.15f, 0.1f),
        ),
    ),

    /** hPa, kPa, inHg, mmHg. */
    Pressure(
        listOf(
            MeasuredUnit("hpa", "hPa"),
            MeasuredUnit("kpa", "kPa", 10f, step = 0.1f),
            MeasuredUnit("inhg", "inHg", 33.86389f, step = 0.01f),
            MeasuredUnit("mmhg", "mmHg", 1.333224f),
        ),
    ),

    /** m, cm, ft, in. */
    Length(
        listOf(
            MeasuredUnit("m", "m", step = 0.01f),
            MeasuredUnit("cm", "cm", 0.01f),
            MeasuredUnit("ft", "ft", 0.3048f, step = 0.1f),
            MeasuredUnit("in", "in", 0.0254f, step = 0.1f),
        ),
    ),

    /** m/s, km/h, mph, kn. */
    Speed(
        listOf(
            MeasuredUnit("ms", "m/s", step = 0.1f),
            MeasuredUnit("kmh", "km/h", 0.2777777778f),
            MeasuredUnit("mph", "mph", 0.44704f),
            MeasuredUnit("kn", "kn", 0.5144444444f),
        ),
    ),

    /** m/s², g. */
    Acceleration(listOf(MeasuredUnit("ms2", "m/s\u00B2", step = 0.1f), MeasuredUnit("g", "g", 9.80665f, step = 0.01f))),

    /** °/s, rad/s. */
    Rotation(listOf(MeasuredUnit("dps", "\u00B0/s"), MeasuredUnit("rads", "rad/s", 57.2957795f, step = 0.01f))),

    /** µT, G. */
    Magnetism(listOf(MeasuredUnit("ut", "\u00B5T"), MeasuredUnit("gauss", "G", 100f, step = 0.01f))),

    /** g, kg, oz, lb. */
    Mass(
        listOf(
            MeasuredUnit("g", "g"),
            MeasuredUnit("kg", "kg", 1000f, step = 0.01f),
            MeasuredUnit("oz", "oz", 28.349523125f, step = 0.1f),
            MeasuredUnit("lb", "lb", 453.59237f, step = 0.01f),
        ),
    ),

    /** l, m³, US gallons, imperial gallons. */
    Volume(
        listOf(
            MeasuredUnit("l", "l"),
            MeasuredUnit("m3", "m\u00B3", 1000f, step = 0.01f),
            MeasuredUnit("gal", "gal", 3.785411784f, step = 0.1f),
            MeasuredUnit("impgal", "imp gal", 4.54609f, step = 0.1f),
        ),
    ),

    /** Wh, kWh, kJ. */
    Energy(
        listOf(
            MeasuredUnit("wh", "Wh"),
            MeasuredUnit("kwh", "kWh", 1000f, step = 0.01f),
            MeasuredUnit("kj", "kJ", 0.2777777778f),
        ),
    ),
    ;

    /** The one with this id, or the first. */
    public fun unit(id: String): MeasuredUnit = units.find { it.id == id } ?: units.first()
}

/** The units of a temperature. */
public enum class TemperatureUnit { C, F, K }

/** The units of a pressure. */
public enum class PressureUnit { Hpa, Kpa, Inhg, Mmhg }

/** The units of a length. */
public enum class LengthUnit { M, Cm, Ft, In }

/** The units of a speed. */
public enum class SpeedUnit { Ms, Kmh, Mph, Kn }

/** The units of a mass. */
public enum class MassUnit { G, Kg, Oz, Lb }

/** The units of a volume. */
public enum class VolumeUnit { L, M3, Gal, Impgal }

/** The units of an energy. */
public enum class EnergyUnit { Wh, Kwh, Kj }

/** What it is written in. */
public val TemperatureUnit.measured: MeasuredUnit get() = Quantity.Temperature.units[ordinal]

/** What it is written in. */
public val PressureUnit.measured: MeasuredUnit get() = Quantity.Pressure.units[ordinal]

/** What it is written in. */
public val LengthUnit.measured: MeasuredUnit get() = Quantity.Length.units[ordinal]

/** What it is written in. */
public val SpeedUnit.measured: MeasuredUnit get() = Quantity.Speed.units[ordinal]

/** What it is written in. */
public val MassUnit.measured: MeasuredUnit get() = Quantity.Mass.units[ordinal]

/** What it is written in. */
public val VolumeUnit.measured: MeasuredUnit get() = Quantity.Volume.units[ordinal]

/** What it is written in. */
public val EnergyUnit.measured: MeasuredUnit get() = Quantity.Energy.units[ordinal]

/** What follows from numbers that a sensor says. */
public object Measures {
    /** A part of a scale. [from] is in it, and [to] isn't. */
    public data class Span(val from: Float, val to: Float)

    /** What it was at some time. */
    public data class Sample(
        /** Seconds since anything, the same for all. */
        val at: Long,
        /** What it was then. */
        val value: Float,
    )

    /** A value of the first unit in another one. */
    public fun shown(value: Float, unit: MeasuredUnit): Float = Units.fromBase(value, unit.factor, unit.offset)

    /** To a whole number of steps: see [Units.rounded]. What is written and what a value counts as both go by this. */
    public fun rounded(value: Float, step: Float): Float = Units.rounded(value, step)

    /**
     * Which one the value is in, or -1 between two of them. What is below all of them belongs to the lowest, and what is above all to the highest.
     */
    public fun among(spans: List<Span>, value: Float): Int {
        if (!value.isFinite() || spans.isEmpty()) return -1
        val inside = spans.indexOfFirst { value >= it.from && value < it.to }
        if (inside >= 0) return inside
        val lowest = spans.indices.minBy { spans[it].from }
        val highest = spans.indices.maxBy { spans[it].to }
        return if (value < spans[lowest].from) lowest else if (value >= spans[highest].to) highest else -1
    }

    /**
     * How much it changed in the last so many seconds, up to the last of the samples. They come in order, and the value back then is taken from the
     * two around that time. Null if they don't go back that far, or aren't in order.
     */
    public fun change(samples: List<Sample>, seconds: Long): Float? {
        if (samples.size < 2 || seconds <= 0 || samples.any { !it.value.isFinite() }) return null
        val pairs = samples.zipWithNext()
        if (pairs.any { (before, after) -> after.at <= before.at }) return null
        val last = samples.last()
        val then = last.at - seconds
        val (before, after) = pairs.lastOrNull { it.first.at <= then } ?: return null
        val share = (then - before.at).toDouble() / (after.at - before.at)
        return (last.value.toDouble() - (before.value.toDouble() + (after.value.toDouble() - before.value) * share)).toFloat()
    }
}
