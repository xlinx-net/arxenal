package net.arxenal.math

import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow

/**
 * Numbers after each other: what a chart needs to know about them. Null, and what isn't a number, is a hole: nobody knew the value then. It is in no
 * scale, and no line goes through it.
 */
public object Series {
    /** How many somebody knew, and between what they are. */
    public data class Summary(
        /** How many somebody knew. */
        val count: Int = 0,
        /** The lowest of them. */
        val low: Float = 0f,
        /** The highest of them. */
        val high: Float = 0f,
        /** The last one that somebody knew. */
        val last: Float = 0f,
        /** How many nobody knew. */
        val holes: Int = 0,
        /** Nobody knew the last one, so nobody knows how it is now. */
        val endsInAHole: Boolean = false,
    )

    /** The ends of a scale, and how far it is between two of its lines: 1, 2 or 5 times a power of ten. */
    public data class Scale(val low: Float = 0f, val high: Float = 1f, val step: Float = 1f)

    /** What there is to say about them. */
    public fun summaryOf(values: List<Float?>): Summary {
        val known = values.filter { isKnown(it) }.filterNotNull()
        val holes = values.size - known.size
        val ends = values.isNotEmpty() && !isKnown(values.last())
        return if (known.isEmpty()) Summary(holes = holes, endsInAHole = ends) else Summary(known.size, known.min(), known.max(), known.last(), holes, ends)
    }

    private fun isKnown(value: Float?) = value != null && value.isFinite()

    /**
     * Round ends around all of the values, with at most so many steps between them, and never less than two allowed.
     *
     * @param fromZero 0 is on it, as bars need. Values that are all the same have a step below and one above them.
     */
    public fun scaleOf(values: List<Float?>, fromZero: Boolean, most: Int = 4): Scale {
        val all = summaryOf(values)
        if (all.count == 0) return Scale()
        var low = (if (fromZero) min(0f, all.low) else all.low).toDouble()
        var high = (if (fromZero) max(0f, all.high) else all.high).toDouble()
        val steps = max(2, most) // From below 0 to above it takes two
        if (low == high) {
            val step = if (low == 0.0) 1.0 else 10.0.pow(floor(log10(abs(low)) + 1e-9))
            if (!fromZero) low -= step
            high += step
        }
        // The smallest step that is round and enough
        val least = 10.0.pow(floor(log10((high - low) / steps)) - 1)
        return generateSequence(least) { it * 10 }.flatMap { sequenceOf(it, 2 * it, 5 * it) }.firstNotNullOf { step ->
            val first = floor(low / step + 1e-6) * step
            val last = ceil(high / step - 1e-6) * step
            if (Math.round((last - first) / step) <= steps) Scale(first.toFloat() + 0f, last.toFloat() + 0f, step.toFloat()) else null
        }
    }

    /** Where a value is between the two, from 0 to 1. Beyond an end is the end. */
    public fun shareOf(value: Float, low: Float, high: Float): Float =
        if (high > low && value.isFinite()) ((value - low) / (high - low)).coerceIn(0f, 1f) else 0f

    /** Which of so many points at equal distances is nearest, the first one at 0 and the last at 1. */
    public fun nearest(share: Float, count: Int): Int =
        if (count < 2 || !share.isFinite()) 0 else Math.round(share.coerceIn(0f, 1f).toDouble() * (count - 1)).toInt()

    /** From where to where a line goes that fills its height. */
    public data class Span(val low: Float, val high: Float)

    /** A line never spans less than so many of the smallest steps of its values. */
    public const val LEAST_STEPS: Int = 10

    /**
     * From the lowest value to the highest one. With the values' own smallest step, as somebody said it, that is never less than [LEAST_STEPS] of
     * these, around the middle of what is known: 21.0 to 21.1 in steps of 0.1 is nearly flat, and 15 to 25 isn't. Null if nobody knew any.
     */
    public fun spanOf(values: List<Float?>, leastStep: Float? = null): Span? {
        val all = summaryOf(values)
        if (all.count == 0) return null
        val half = if (leastStep != null && leastStep.isFinite() && leastStep > 0) Units.meant(leastStep) * LEAST_STEPS / 2 else 0.0
        val low = all.low.toDouble()
        val high = all.high.toDouble()
        if (high - low >= 2 * half) return Span(all.low, all.high)
        val middle = (low + high) / 2
        return Span((middle - half).toFloat(), (middle + half).toFloat())
    }

    /** What a line is drawn through, from one hole to the next, by the indices of the values. One that is alone is a dot. */
    public fun piecesOf(values: List<Float?>): List<IntRange> {
        val all = mutableListOf<IntRange>()
        var from = -1
        for (i in 0..values.size) {
            val known = i < values.size && isKnown(values[i])
            if (known && from < 0) from = i
            if (!known && from >= 0) {
                all += from until i
                from = -1
            }
        }
        return all
    }

    /**
     * The index of the first of [count] values that is drawn in so much [room], if [each] has so much of its own. The newest stay: none are left out in
     * between, and none become one.
     */
    public fun newest(count: Int, room: Int, each: Int): Int = max(0, count - max(0, room) / max(1, each))

    /** The shape of a point. */
    public enum class Dot { Disc, Square, Triangle, Ring }

    /** How a line is drawn, so that somebody who can't go by its colour knows which one it is. */
    public data class Stroke(
        /** So much line, so much of nothing, and so on, on a screen of 466. Empty: without a break. */
        val lengths: List<Int>,
        /** The same on a tiny screen. */
        val tiny: List<Int>,
        /** Its points: the one that the chart is on, and those that stand alone. */
        val dot: Dot,
    )

    /** Of the lines of one chart, in their order. After the last it begins again. */
    public val strokes: List<Stroke> = listOf(
        Stroke(emptyList(), emptyList(), Dot.Disc),
        Stroke(listOf(16, 10, 16, 10), listOf(4, 2, 4, 2), Dot.Square),
        Stroke(listOf(2, 9, 2, 9), listOf(1, 2, 1, 2), Dot.Triangle),
        Stroke(listOf(18, 8, 2, 8), listOf(5, 2, 1, 2), Dot.Ring),
    )
}
