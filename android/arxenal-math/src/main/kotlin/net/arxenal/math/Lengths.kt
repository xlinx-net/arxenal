package net.arxenal.math

/** Lengths of time as numbers and as text. */
public object Lengths {
    /** The most days that a length has here. */
    public const val MOST_DAYS: Int = 99

    /** The most hours, where there are no days. Where there are it is 23. */
    public const val MOST_HOURS: Int = 99
    private const val DAY = 86400

    /**
     * Whether a length can go in steps of so many seconds: so many go into a minute, or they are whole minutes of which so many go into an hour. That is 1, 2, 3, 4, 5, 6, 10, 12, 15, 20 and 30 of either. With any other, such as a minute and a half, one part would
     * go by the next.
     */
    public fun isStep(seconds: Int): Boolean = (if (seconds % 60 == 0) seconds / 60 else seconds).let { it in 1 until 60 && 60 % it == 0 }

    /** Days, hours, minutes and seconds. Without [days] there are more hours. */
    public fun split(seconds: Int, days: Boolean): List<Int> = listOf(
        if (days) seconds / DAY else 0,
        if (days) seconds % DAY / 3600 else seconds / 3600,
        seconds / 60 % 60,
        seconds % 60,
    )

    /** All four of them in seconds. */
    public fun together(parts: List<Int>): Int = parts[0] * DAY + parts[1] * 3600 + parts[2] * 60 + parts[3]

    /**
     * What a clock shows: 3:20, 1:03:20, and with [tenths] 3:20.5. Rounded up, for what runs down, it shows nothing only once nothing
     * is left.
     */
    public fun shown(milliseconds: Long, tenths: Boolean = false, up: Boolean = false): String {
        val each = if (tenths) 100L else 1000L
        val all = (milliseconds.coerceAtLeast(0) + if (up) each - 1 else 0) / each
        val seconds = if (tenths) all / 10 else all
        fun two(number: Long) = number.toString().padStart(2, '0')
        val minutes = if (seconds >= 3600) "${seconds / 3600}:${two(seconds / 60 % 60)}" else "${seconds / 60}"
        return "$minutes:${two(seconds % 60)}" + if (tenths) ".${all % 10}" else ""
    }
}

/** A length of time in seconds, by its days, hours, minutes and seconds. */
public class DurationParts(
    private val days: Boolean = false,
    seconds: Boolean = true,
    private val min: Int = 0,
    private val max: Int = 0,
    step: Int = 1,
) : Parts<Int>() {
    /** It goes in steps of so many seconds. What is no step counts as 1: see [Lengths.isStep]. Without [seconds] it is a minute at least. */
    public val step: Int = (if (Lengths.isStep(step)) step else 1).coerceAtLeast(if (seconds) 1 else 60)

    // Whole minutes need no part for seconds
    private val seconds = this.step < 60

    /** Which of days, hours, minutes and seconds a part is, from 0. */
    public fun what(part: Int): Int = part + if (days) 0 else 1

    /** The highest number of a part. */
    public fun most(part: Int): Int = when (what(part)) {
        0 -> Lengths.MOST_DAYS
        1 -> if (days) 23 else Lengths.MOST_HOURS
        else -> 59
    }

    /** How far one step of a part goes. The last one has the steps, and all others go by one. */
    public fun each(part: Int): Int = if (part + 1 < count) 1 else if (seconds) step else step / 60

    /** One part as a number. */
    public fun number(value: Int, part: Int): Int = Lengths.split(value, days)[what(part)]

    private val count get() = 2 + (if (days) 1 else 0) + if (seconds) 1 else 0
    private val longest get() = (0 until count).fold(0) { all, part -> with(all, part, most(part)) }

    override val start: Int get() = 0

    // With all its parts, or as a number of seconds: a : tells them apart
    override fun read(text: String): Int? {
        if (':' !in text) return Dates.digits(text, 8)?.takeIf { it <= longest && (seconds || it % 60 == 0) }
        val all = text.split(':')
        if (all.size != count) return null
        return all.foldIndexed(0) { part, sum: Int, one ->
            val number = Dates.digits(one, 2) ?: return null
            if (number > most(part) || part > 0 && one.length != 2) return null
            with(sum, part, number)
        }
    }

    override fun write(value: Int): String =
        (0 until count).joinToString(":") { part -> number(value, part).toString().padStart(if (part == 0) 1 else 2, '0') }

    override fun whyNot(text: String): String? = if (text.isEmpty()) "required" else read(text).let { if (it == null) "not_a_duration" else problem(it) }

    override fun problem(value: Int): String? = if (value < min) "too_short" else if (max > 0 && value > max) "too_long" else if (value % step != 0) "between_steps" else null

    override fun count(value: Int): Int = count

    /** The value with another number for one part. */
    public fun with(value: Int, part: Int, number: Int): Int =
        Lengths.together(Lengths.split(value, days).mapIndexed { i, one -> if (i == what(part)) number else one })

    // From between two steps to the next one that way
    override fun turned(value: Int, part: Int, steps: Int, place: Int): Int {
        val each = each(part)
        val now = number(value, part)
        val from = now / each + if (steps < 0 && now % each != 0) 1 else 0
        return with(value, part, turnedBy(from, steps, (most(part) + 1) / each) * each)
    }

    override fun entered(value: Int, part: Int, typed: String): Int? =
        Dates.digits(typed, 2)?.takeIf { it <= most(part) }?.let { with(value, part, it) }

    override fun after(value: Int, part: Int, letter: Char): Int = if (letter in ":. ") part + 1 else -1
}
