package net.arxenal.math

import java.math.BigDecimal
import java.math.MathContext
import java.math.RoundingMode
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.min
import kotlin.math.round

/** Numbers in one unit and in another. A unit is so many of the first one for each, and so much of it for none. */
public object Units {
    /** The decimal number that somebody wrote: 0.1, and not 0.100000001490116. What isn't a number is 0. */
    public fun meant(number: Float): Double = when {
        !number.isFinite() -> 0.0
        number == round(number) && abs(number) < 1e7f -> number.toDouble()
        else -> BigDecimal(number.toDouble()).round(MathContext(7)).toDouble()
    }

    /**
     * To a whole number of steps, and from the middle between two away from 0: 2.5 is 3, and -2.5 is -3. The middle is that of the decimal
     * numbers that were meant, and not of the floats that stand for them: 273.15 to a tenth is 273.2, though as a float it is a little less.
     * Everything that the kit writes or counts goes by this.
     */
    public fun rounded(value: Float, step: Float): Float {
        if (!(step > 0) || !step.isFinite() || !value.isFinite()) return value
        val each = meant(step)
        val steps = value / each
        // As far as a few floats are from each other there, and never so far that somebody could mean something else
        val unsure = min(1e-4 + abs(steps) * 4e-7, 0.01)
        val whole = floor(abs(steps) + unsure + 0.5)
        return ((if (steps < 0) -whole else whole) * each).toFloat() + 0f // Not -0
    }

    /**
     * How many digits after the point a step has: 2 for 0.05, 3 for 0.001. The fewest with which it is exact, up to 6. One that isn't exact with any,
     * such as a third, has 3.
     */
    public fun digitsOf(step: Float): Int {
        if (!step.isFinite()) return 0
        var rest = abs(step.toDouble())
        for (digits in 0..MOST_DIGITS) {
            val whole = round(rest)
            if (rest == 0.0 || whole > 0 && abs(rest - whole) <= rest * 1e-6) return digits
            rest *= 10
        }
        return 3
    }

    private const val MOST_DIGITS = 6

    /** What stands in place of a number that isn't known. */
    public const val UNKNOWN: String = "--"

    /** A number with as many digits after the point as its [step] needs, and its [unit]: 21.5 °C is `21.5°C`, and 38 µT is `38 µT`. */
    public fun text(value: Float, step: Float, unit: String = ""): String {
        if (!value.isFinite()) return UNKNOWN
        val digits = digitsOf(step)
        val near = rounded(value, 1f / TENS[digits])
        return BigDecimal(near.toDouble()).setScale(digits, RoundingMode.HALF_EVEN).toPlainString() + after(unit)
    }

    private val TENS = listOf(1, 10, 100, 1000, 10_000, 100_000, 1_000_000)

    /** A unit as it stands after a number: a space before it, but for one that begins with %, °, ′ or ″. */
    public fun after(unit: String): String = if (unit.isEmpty() || unit[0] in CLOSE) unit else " $unit"

    private const val CLOSE = "%\u00B0\u2032\u2033"

    /** In the first unit. */
    public fun toBase(value: Float, factor: Float, offset: Float): Float = (value.toDouble() * factor + offset).toFloat()

    /** From the first unit. */
    public fun fromBase(value: Float, factor: Float, offset: Float): Float =
        ((value.toDouble() - offset) / (if (factor != 0f) factor.toDouble() else 1.0)).toFloat()

    /**
     * So many steps from there. From between two steps the first one goes to the nearest on that side: from 20.4 one up is 21, and one
     * down 20.
     */
    public fun stepped(value: Float, step: Float, steps: Int): Float {
        val each = if (step > 0 && step.isFinite()) meant(step) else 1.0
        val at = value / each
        val near = round(at)
        // Converted numbers are a little beside the step that they stand for
        val from = if (abs(at - near) < 1e-3) near else if (steps > 0) floor(at) else if (steps < 0) ceil(at) else at
        return ((from + steps) * each).toFloat()
    }
}
