package net.arxenal.math

import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.ln
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.round

// A value on its way from the lowest to the highest: where it is, where a step leads, and which values matter

/** Whether two numbers are the same value: within a millionth of it, or 0.000001 if it is below 1. For values as they are held, before anything is rounded. */
public fun sameValue(one: Float, value: Float): Boolean = abs(one.toDouble() - value) <= 1e-6 * max(1.0, abs(value.toDouble()))

/**
 * The app's own words for some values, for everything that asks what to write in place of a number: `WordsFor(89f to "5 ms")`. For all others there are none, and that is an empty text. So one
 * without any says that the app has words, and none yet, which isn't the same as null. Two with the same words are equal.
 */
public class WordsFor(
    /** Each value with its words. */
    public val words: List<Pair<Float, String>>,
) : (Float) -> String {
    public constructor(vararg words: Pair<Float, String>) : this(words.toList())

    override fun invoke(value: Float): String = words.firstOrNull { (one, _) -> one.isFinite() && sameValue(one, value) }?.second.orEmpty()

    /** The same where a value beyond an end is that end, as a component makes it: words for one beyond are those of the end. */
    public fun within(least: Float, most: Float, value: Float): String =
        words.firstOrNull { (one, _) -> one.isFinite() && sameValue(one.coerceIn(least, max(least, most)), value) }?.second.orEmpty()

    override fun equals(other: Any?): Boolean = other is WordsFor && other.words == words

    override fun hashCode(): Int = words.hashCode()

    override fun toString(): String = "$words"
}

/** A point of a [RangeScale]. */
public data class ScalePoint(
    /** A share of the way, from 0 to 1. Not a float, so that 0.8 is where step 160 of 200 is. */
    val at: Double,
    /** The value there. */
    val value: Double,
)

/**
 * How values lie on the way of a range. With one, a range has a whole number of steps, and is at one of them: that number says where it is, and the
 * value follows from it. Others hold themselves to the same: `cases/scales.json` of the catalogue.
 */
public class RangeScale private constructor(
    /** What it is in data: `even`, `log` or `points`. */
    public val name: String,
    /** Its points, if it has some: rising in both, the first at 0 and the last at 1. */
    public val points: List<ScalePoint> = emptyList(),
) {
    // How far on the way a value is, from 0 to 1
    internal fun share(value: Double, min: Double, max: Double): Double {
        if (!(max > min) || value.isNaN()) return 0.0
        val inside = value.coerceIn(min, max)
        return when {
            this === Log -> ln(inside / min) / ln(max / min)
            points.isNotEmpty() -> {
                val (from, to) = points.zipWithNext().first { inside <= it.second.value }
                from.at + (to.at - from.at) * (inside - from.value) / (to.value - from.value)
            }
            else -> (inside - min) / (max - min)
        }
    }

    internal fun value(share: Double, min: Double, max: Double): Double = when {
        !(share > 0) -> min
        share >= 1 -> max
        this === Log -> min * (max / min).pow(share)
        points.isNotEmpty() -> {
            val (from, to) = points.zipWithNext().first { share <= it.second.at }
            from.value + (to.value - from.value) * (share - from.at) / (to.at - from.at)
        }
        else -> (max - min) * share + min
    }

    override fun equals(other: Any?): Boolean = other is RangeScale && other.name == name && other.points == points

    override fun hashCode(): Int = 31 * name.hashCode() + points.hashCode()

    override fun toString(): String = if (points.isEmpty()) name else "$points"

    public companion object {
        /** As far from one value to the next everywhere. */
        public val Even: RangeScale = RangeScale("even")

        /** Ten times as much is as far everywhere: frequencies, lengths of time. Only with a lowest value above 0. */
        public val Log: RangeScale = RangeScale("log")

        /** Straight between these. The first is at 0, the last at 1, and they rise in both. Their first and last value are the ends of the range. */
        public fun of(points: List<ScalePoint>): RangeScale = RangeScale("points", points.toList())

        /** The same with pairs: `RangeScale.of(0.0 to -60.0, 0.8 to 0.0, 1.0 to 6.0)`. */
        public fun of(vararg points: Pair<Double, Double>): RangeScale = of(points.map { (at, value) -> ScalePoint(at, value) })
    }
}

/** The arithmetic of steps on a scale. */
public object Scales {
    /** How many steps there are if nobody says it. */
    public const val STEPS: Int = 200

    /** More than this there never are. */
    public const val MOST_STEPS: Int = 1_000_000

    // Points that don't rise, or don't begin at 0 and end at 1, are no way
    internal fun isWay(points: List<ScalePoint>): Boolean =
        points.size > 1 && points.first().at == 0.0 && points.last().at == 1.0 && points.all { it.at.isFinite() && it.value.isFinite() } &&
            points.zipWithNext().all { (a, b) -> b.at > a.at && b.value > a.value }

    /** The step nearest to a share of the way. In the middle between two it is the lower one, also where a float is a little above that. */
    public fun stepAt(steps: Int, share: Double): Int =
        if (share.isNaN()) 0 else ceil(share.coerceIn(0.0, 1.0) * max(0, steps) - 0.5 - 1e-5).toInt()

    /** So many steps on, as far as there are any. */
    public fun nudged(steps: Int, at: Int, by: Int): Int = (at.toLong() + by).coerceIn(0, max(0, steps).toLong()).toInt()
}

/**
 * A value that matters, such as 0 dB or the middle of a pan. It is always on a step: one that lies between two is at the nearest, and with a scale that
 * step has its very value from then on.
 */
public data class Mark(
    /** The value. One beyond the ends isn't there. */
    val value: Float? = null,
    /** A word for it, drawn where there is room, such as "0 dB". */
    val word: String = "",
    /** Its step in place of the value, on a range with a scale. */
    val at: Int? = null,
)

/** Where what is lit on a track begins. */
public enum class FillFrom {
    /** At 0 if the scale goes from below it to above it, and else at the lowest value. */
    Zero,

    /** At the lowest value, always: so silence isn't lit. */
    Start,

    /** Nothing is lit. */
    None,
}

/** The way of one range, with or without a scale. */
public class Travel(min: Float = 0f, max: Float = 100f, step: Float = 1f, scale: RangeScale? = null, steps: Int = 0, marks: List<Mark> = emptyList()) {
    /** Without a scale how far one step goes. With one it says nothing. */
    public val step: Float = if (step > 0 && step.isFinite()) step else 1f

    /** How many whole steps there are, or 0 without a scale. */
    public val steps: Int = if (scale == null && steps <= 0) 0 else if (steps > 0) min(steps, Scales.MOST_STEPS) else Scales.STEPS

    /** Whether it has a scale. */
    public val scaled: Boolean get() = steps > 0

    private val points = scale?.points.orEmpty().takeIf(Scales::isWay)

    /** The lowest value. */
    public val min: Float = points?.first()?.value?.toFloat() ?: if (min.isFinite()) min else 0f

    /** The highest value. */
    public val max: Float = points?.last()?.value?.toFloat() ?: if (max.isFinite() && max > this.min) max else this.min

    /** The scale, or null without one. What can't be one is even: a logarithm from 0 on, or points that are no way. */
    public val scale: RangeScale? = when {
        !scaled -> null
        points != null -> scale
        scale == RangeScale.Log && this.min > 0 -> scale
        else -> RangeScale.Even
    }

    private val low = this.min.toDouble()
    private val high = this.max.toDouble()

    // The step and the lowest value, as they were meant
    private val each = Units.meant(this.step)
    private val lowest = Units.meant(this.min)

    /** From the lowest on, each with its value, and with its step if there is a scale. Two on one step are one. */
    public val marks: List<Mark> = marks.mapNotNull(::placed).sortedBy { it.value }.distinctBy { if (scaled) it.at else it.value }

    private fun placed(one: Mark): Mark? {
        val value = one.value?.takeIf(Float::isFinite)
        val inside = value != null && value >= this.min && value <= this.max
        if (!scaled) return if (inside) one.copy(value = fit(value)) else null
        val at = one.at ?: if (inside) at(value) else return null
        if (at !in 0..steps) return null
        // The ends are the ends, and the step goes before the value
        val own = value.takeIf { at != 0 && at != steps && it != null && at(it) == at }
        return one.copy(value = own ?: scaleValue(at), at = at)
    }

    /** About how many steps go all the way. */
    public val count: Int get() = if (scaled) steps else min((max - min) / step, 1e9f).toInt()

    private fun shareOf(value: Double) = (scale ?: RangeScale.Even).share(value, low, high)

    /** How far on the way a value is, from 0 to 1. */
    public fun share(value: Float): Float = shareOf(value.toDouble()).toFloat()

    /** Where a value is drawn: at its step, also one that lies between two. */
    public fun place(value: Float): Float = if (scaled) at(value).toFloat() / steps else share(value)

    /** The step nearest to a value. Only with a scale. */
    public fun at(value: Float): Int = Scales.stepAt(steps, shareOf(value.toDouble()))

    /** What is at this share of the way, on a step or not. */
    public fun valueAt(share: Float): Float = (scale ?: RangeScale.Even).value(share.toDouble(), low, high).toFloat()

    // Without its marks
    private fun scaleValue(at: Int): Float {
        val value = (scale ?: RangeScale.Even).value(at.coerceIn(0, steps).toDouble() / steps, low, high)
        // Where it goes through 0 it is that, and not what is left over from adding
        return if (abs(value) < (high - low) * 1e-9) 0f else value.toFloat()
    }

    /** The value of a step. One with a mark has the very value of that: 1000 Hz, and not the 990.9 that the step would have. Only with a scale. */
    public fun value(at: Int): Float = (if (at in 1..<steps) marks.find { it.at == at }?.value else null) ?: scaleValue(at)

    // Without a scale: how many whole steps from the lowest value that is. From the middle up, also where a float is a little below it
    private fun stepOf(value: Float): Double = floor((value.toDouble().coerceIn(low, high) - lowest) / each + 1e-5 + 0.5)

    // And the other way. Exactly the number that somebody would write for it: counted from 0 where 0 is on a step, that is one multiplication, so 0 is 0
    private fun valueOf(steps: Double): Float {
        val below = lowest / each
        val whole = round(below)
        val value = if (abs(below - whole) < 1e-6 * max(1.0, abs(below))) (whole + steps) * each else steps * each + lowest
        return value.toFloat().coerceIn(min, max) + 0f // Not -0
    }

    /** To a step. */
    public fun fit(value: Float): Float = if (value.isNaN()) min else if (scaled) value(at(value)) else valueOf(stepOf(value))

    /**
     * What somebody sent, or said that it is. With a scale it stays as it is, also between two steps: [at] is the nearest one, and a turn goes on from
     * there. Without one it goes to a step. What isn't a number is [otherwise].
     */
    public fun taken(value: Float, otherwise: Float): Float =
        if (!value.isFinite()) otherwise else if (scaled) value.coerceIn(min, max) else fit(value)

    /** What a finger means at this share of the way. */
    public fun under(share: Float): Float =
        if (scaled) value(Scales.stepAt(steps, share.toDouble())) else fit(min + (max - min) * (if (share.isNaN()) 0f else share.coerceIn(0f, 1f)))

    /** So many steps on, as far as there are any. From between two steps, where a spring may have put it, the first one goes to the nearest on that side. */
    public fun moved(from: Float, by: Int): Float {
        if (scaled) return value(Scales.nudged(steps, at(from), by))
        val near = fit(from)
        val there = by != 0 && from.isFinite() && abs(near - from) > step * 1e-3f && (by > 0) == (near > from)
        return valueOf((stepOf(from) + by - if (!there) 0 else if (by > 0) 1 else -1).coerceIn(-1.0, 1e15))
    }

    /** What somebody said, exactly that and also where no step is: where a spring goes back to. Nothing is 0, or the lowest value where 0 isn't on the way. */
    public fun rest(value: Float?): Float = (value?.takeIf(Float::isFinite) ?: 0f).coerceIn(min, max)

    /** The mark that a value is on, or null. */
    public fun markAt(value: Float): Mark? = marks.find { if (scaled) it.at == at(value) else abs((it.value ?: return@find false) - value) <= step * 1e-3f }

    /** Where a dial leads: the value, and in which direction it came to a mark that holds it, or 0. */
    public data class Turned(val value: Float, val leaving: Int)

    /**
     * So many steps on by a dial. It stops on a mark, and one more step in the same direction goes on from it: [leaving] is that direction, and is kept
     * from one turn to the next. So three steps one by one lead to where three at once do.
     */
    public fun turned(from: Float, steps: Int, leaving: Int = 0): Turned {
        if (marks.isEmpty()) return Turned(moved(from, steps), 0)
        val by = if (steps < 0) -1 else 1
        var now = Turned(from, leaving)
        repeat(abs(steps.toLong()).coerceAtMost(2L * count + 2 * marks.size + 2).toInt()) {
            if (now.leaving == by) { // The one more that it takes
                now = now.copy(leaving = 0)
                return@repeat
            }
            val to = moved(now.value, by)
            if (to == now.value) return now.copy(leaving = 0) // Its end
            val on = markAt(to)
            now = if (on != null && on != markAt(now.value)) Turned(on.value ?: to, by) else Turned(to, 0)
        }
        return now
    }

    /**
     * How exact a value is written there. With a scale it is as exact as it takes to tell it from the next step, and has no zeros at its end: 20.7, 8148
     * and 1000. Without one it is the step.
     */
    public fun exact(value: Float): Float {
        if (!scaled) return step
        val here = at(value)
        val next = if (here < steps) here + 1 else here - 1
        val apart = abs(value(next).toDouble() - value(here))
        var digits = EXACT.indexOfFirst { it <= apart * (1 + 1e-6) }.let { if (it < 0) EXACT.lastIndex else it }
        // Without zeros at its end
        val rounded = Units.rounded(value, EXACT[digits])
        while (digits > 0 && abs(rounded - Units.rounded(rounded, EXACT[digits - 1])) < EXACT[digits] / 2) digits--
        return EXACT[digits]
    }

    /** What is lit while the value is at a share of the way: from where to where, in shares. A value of its own to begin at goes before [fill], but not before [FillFrom.None]. */
    public fun lit(share: Float, fill: FillFrom, from: Float? = null): Pair<Float, Float> {
        if (fill == FillFrom.None) return 0f to 0f
        val begins = if (from != null && from.isFinite()) place(from) else if (fill == FillFrom.Zero && min < 0 && max > 0) place(0f) else 0f
        return min(share, begins) to max(share, begins)
    }

    /**
     * The numbers to write beside a track, at most so many: those of the points of a scale, powers of ten on a logarithmic one and what is between them
     * if there is room, or else round ones.
     */
    public fun ruled(most: Int): List<Float> {
        val room = max(2, most)
        val scale = scale
        if (scale != null && scale.points.isNotEmpty()) {
            val every = (scale.points.size + room - 1) / room
            return scale.points.indices.step(every).map { scale.points[it].value.toFloat() }
        }
        if (scale == RangeScale.Log) {
            val powers = generateSequence(10.0.pow(floor(log10(low)))) { it * 10 }.takeWhile { it <= high }.toList()
            val all = TIMES.map { times -> powers.flatMap { power -> times.map { it * power } }.filter { it >= low * (1 - 1e-6) && it <= high * (1 + 1e-6) } }
            return (all.firstOrNull { it.size <= room } ?: all.last()).map(Double::toFloat)
        }
        val round = Series.scaleOf(listOf(min, max), false, room)
        return (0..Math.round((round.high - round.low) / round.step)).map { Units.rounded(round.low + it * round.step, round.step) }
            .filter { it >= min - round.step * 1e-3f && it <= max + round.step * 1e-3f }
    }

    override fun equals(other: Any?): Boolean =
        other is Travel && other.min == min && other.max == max && other.step == step && other.steps == steps && other.scale == scale && other.marks == marks

    override fun hashCode(): Int = listOf(min, max, step, steps, scale, marks).hashCode()

    private companion object {
        val EXACT = listOf(1f, 0.1f, 0.01f, 0.001f, 0.0001f, 0.00001f, 0.000001f)
        val TIMES = listOf(listOf(1, 2, 5), listOf(1, 3), listOf(1))
    }
}

/** From when on a control in the hand has the value. */
public enum class TakesHold {
    /** From where it reaches the value or goes past it on. Until then the way there shows. */
    Pickup,

    /** As soon as a hand has moved it 0.02 of its way: the value goes to where it is. */
    Jump,

    /** As soon as that too, and the value doesn't jump: it goes by a share of the way that is left. */
    Scaled,
}

/**
 * A fader or a dial in the hand that can't be moved for it, such as one without a motor after other values were recalled. Where it stands and what the
 * value is are two things then. From when on it has the value again [TakesHold] says, and until then moving it changes nothing. None of it goes by time.
 * Others hold themselves to the same: `hands` in `cases/ranges.json` of the catalogue.
 */
@ConsistentCopyVisibility
public data class Pickup internal constructor(
    /** Where it stands. */
    val at: Float,
    /** The value follows it. */
    val has: Boolean,
    /** The value that it means, on a step. Only while it [has] it. Whether whoever moved it sets that says [sets]. */
    val means: Float,
    // Where it was when it last held nothing. From there it is counted whether a hand moved it
    private val rest: Float,
    private val bend: Bend? = null,
) {
    // Both in shares of the way: where it was taken, and the value then
    internal data class Bend(val at: Float, val value: Float)

    /** Where it has to go: 1 for up, -1 for down, and 0 if it has the value or doesn't have to reach it. Null is a value that nobody knows. */
    public fun way(way: Travel, value: Float?, takesHold: TakesHold = TakesHold.Pickup): Int =
        if (has || value == null || takesHold != TakesHold.Pickup) 0 else if (way.fit(at) < way.fit(value)) 1 else -1

    /**
     * Whether whoever moved it sets the value to what it [means], after it was as [before] and the value was this one. It trembles, and steps are all that counts. Where it
     * only came to the step that the value counts to it has that value and sets nothing, also if that lies between two steps.
     */
    public fun sets(before: Pickup?, way: Travel, value: Float?): Boolean =
        has && (if (before?.has == true) before.means else if (value == null) null else way.fit(value)) != means

    /** Somebody said this value. It keeps it only if that is what it means, or where it stands. That nobody knows it any more is no reason to let go. */
    public fun valueIs(way: Travel, value: Float?): Pickup {
        if (value == null || has && way.fit(value) == means) return this
        val free = if (has) letGo() else this
        return if (way.fit(at) == way.fit(value)) free.copy(has = true, means = way.fit(value)) else free
    }

    /** It has nothing any more, and has to be moved again from where it is. */
    public fun letGo(): Pickup = copy(has = false, rest = at, bend = null)

    // It has the value, and is there by now
    private fun follow(way: Travel): Pickup {
        val share = way.share(at)
        // At an end both are, and go together from there
        val bend = bend?.takeUnless { (share <= 0 || share >= 1) && share != it.at }
        val means = when {
            bend == null -> way.fit(at)
            share > bend.at -> way.under(bend.value + (1 - bend.value) * (share - bend.at) / (1 - bend.at))
            share < bend.at -> way.under(bend.value * share / bend.at)
            else -> way.under(bend.value)
        }
        return copy(has = true, means = means, bend = bend)
    }

    public companion object {
        /** So far a hand has to move it, as a share of its way, for it to take hold at once. */
        public const val TOUCH: Float = 0.02f

        /** It is there now, after it was as [before]. What isn't a number changes nothing. While nobody knows the [value] there is nothing to reach. */
        public fun moved(before: Pickup?, way: Travel, to: Float, value: Float?, takesHold: TakesHold = TakesHold.Pickup): Pickup? {
            if (!to.isFinite()) return before
            if (before?.has == true) return before.copy(at = to).follow(way)
            val free = Pickup(to, false, to, before?.rest ?: to)
            val share = way.share(to)
            val there = value?.let(way::share)
            val passed = there != null && before != null && (way.share(before.at) - there) * (share - there) <= 0
            if (passed || value != null && way.fit(to) == way.fit(value)) return free.follow(way)
            // It may be what the hardware says by itself, or a hand that moved it while it had to reach the value
            if (value != null && takesHold == TakesHold.Pickup) return free.copy(rest = to)
            val rest = way.share(free.rest)
            // 0.52 less 0.5 isn't quite 0.02 as floats
            if (abs(share - rest) < TOUCH - 1e-5f) return free
            return free.copy(bend = if (there != null && takesHold == TakesHold.Scaled) Bend(rest, there) else null).follow(way)
        }

        /** It is there now, while nothing may be changed by it: that is only remembered, and what it had it has no more. Where it lies on the step of the [value] it has that. */
        public fun lies(before: Pickup?, way: Travel, at: Float, value: Float?): Pickup? = if (at.isFinite()) Pickup(at, false, at, at).valueIs(way, value) else before
    }
}
