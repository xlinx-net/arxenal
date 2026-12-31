package net.arxenal.math

/** A time of the day as text, as hands and by its parts. None of it asks what time it is. */
public object Clocks {
    /** A time of the day. */
    public data class Time(
        /** From 0 to 23. */
        val hour: Int,
        /** From 0 to 59. */
        val minute: Int,
        /** From 0 to 59. Null: it isn't said. */
        val second: Int? = null,
    )

    /** Where hands point, in degrees clockwise from the top. */
    public data class Hands(val hour: Float, val minute: Float, val second: Float)

    private val TIME = Regex("([0-9]{1,2}):([0-9]{2})(?::([0-9]{2}))?")

    /** 10:09 or 10:09:30, from 00:00 to 23:59:59, as ISO 8601 has it. 9:05 is fine as well. Null for anything else. */
    public fun parse(text: String): Time? {
        val (hour, minute, second) = TIME.matchEntire(text)?.destructured ?: return null
        return Time(hour.toInt(), minute.toInt(), second.toIntOrNull()).takeIf { it.hour <= 23 && it.minute <= 59 && (it.second ?: 0) <= 59 }
    }

    /** What a clock with twelve hours says: 0 is 12, and 13 is 1. */
    public fun hourOfTwelve(hour: Int): Int = if (hour % 12 == 0) 12 else hour % 12

    /** The hour hand goes on with the minutes, and the minute hand with the seconds if they are said. */
    public fun handsOf(time: Time): Hands {
        val second = (time.second ?: 0).toFloat()
        val minute = time.minute + second / 60
        return Hands((time.hour % 12 + minute / 60) * 30, minute * 6, second * 6)
    }

    /** 06:45 or 06:45:30. */
    public fun text(time: Time): String = listOfNotNull(time.hour, time.minute, time.second).joinToString(":") { it.toString().padStart(2, '0') }

    internal fun secondsIn(time: Time): Int = time.hour * 3600 + time.minute * 60 + (time.second ?: 0)
}

/** One part of a time of the day. */
public enum class TimePart { Hour, Minute, Second, Half }

/**
 * A time of the day by its hours, minutes, and seconds if it has some. Those never come or go: 06:45 and 06:45:00 are two values.
 *
 * @param step 60: whole minutes. 1: with seconds. It says that while there is no value; one that is there has them or hasn't.
 * @param first the first time that will do. One before it can be held, and is too early.
 * @param last the last that will do, of the same day. With [first] after it no time will do.
 * @param twelve hours from 1 to 12, and which half of the day as a part after all others. What is written is 18:45 all the same.
 * @param am what the first half of the day is called.
 * @param pm the same of the second.
 */
public class TimeParts(
    step: Int = 60,
    first: String = "",
    last: String = "",
    private val twelve: Boolean = false,
    private val am: String = "AM",
    private val pm: String = "PM",
) : Parts<Clocks.Time>() {
    private val first = Clocks.parse(first)
    private val last = Clocks.parse(last)
    private val whole = step >= 60

    override val start: Clocks.Time
        get() = (first ?: Clocks.Time(0, 0)).let { it.copy(second = if (whole) null else it.second ?: 0) }

    /** Which part of the time it is. */
    public fun what(value: Clocks.Time, part: Int): TimePart = if (part == 2 && value.second == null) TimePart.Half else TimePart.entries[part]

    /** One part as a number: its hour of all of the day, and 0 or 1 for its half. */
    public fun number(value: Clocks.Time, part: Int): Int = when (what(value, part)) {
        TimePart.Hour -> value.hour
        TimePart.Minute -> value.minute
        TimePart.Second -> value.second ?: 0
        TimePart.Half -> value.hour / 12
    }

    /** The highest number of a part. */
    public fun most(value: Clocks.Time, part: Int): Int = when (what(value, part)) {
        TimePart.Hour -> 23
        TimePart.Half -> 1
        else -> 59
    }

    // With twelve also 6:45 PM, in the words of who reads it or in those letters
    private fun timeOf(text: String): Clocks.Time? {
        Clocks.parse(text)?.let { return it }
        if (!twelve) return null
        for ((half, words) in listOf(listOf(am, "am"), listOf(pm, "pm")).withIndex()) for (word in words) {
            if (word.isEmpty() || text.length <= word.length || Letters.upper(text.takeLast(word.length)) != Letters.upper(word)) continue
            val time = Clocks.parse(text.dropLast(word.length).trim(' ')) ?: continue
            if (time.hour in 1..12) return time.copy(hour = time.hour % 12 + 12 * half)
        }
        return null
    }

    // Nobody said that one without seconds is on the minute, so where they are asked for it is none
    override fun read(text: String): Clocks.Time? = timeOf(text)?.takeIf { it.second != null || whole }

    override fun write(value: Clocks.Time): String = Clocks.text(value)

    override fun whyNot(text: String): String? = whyNot(text, !whole)

    /** The same for a field that has a part for seconds now, or hasn't: neither changes by what somebody enters. */
    public fun whyNot(text: String, seconds: Boolean): String? {
        if (text.isEmpty()) return "required"
        val time = timeOf(text)
        return if (time == null || (time.second != null) != seconds) "not_a_time" else problem(time)
    }

    override fun problem(value: Clocks.Time): String? = when {
        first != null && Clocks.secondsIn(value) < Clocks.secondsIn(first) -> "too_early"
        last != null && Clocks.secondsIn(value) > Clocks.secondsIn(last) -> "too_late"
        else -> null
    }

    override fun count(value: Clocks.Time): Int = 2 + (if (value.second != null) 1 else 0) + if (twelve) 1 else 0

    override fun fits(value: Clocks.Time): Boolean = value.second != null || whole

    /** The value with another number for one part. */
    public fun with(value: Clocks.Time, part: Int, number: Int): Clocks.Time = when (what(value, part)) {
        TimePart.Hour -> value.copy(hour = number)
        TimePart.Minute -> value.copy(minute = number)
        TimePart.Second -> value.copy(second = number)
        TimePart.Half -> value.copy(hour = value.hour % 12 + 12 * number)
    }

    // Hours go through all of the day, also with twelve
    override fun turned(value: Clocks.Time, part: Int, steps: Int, place: Int): Clocks.Time =
        with(value, part, turnedBy(number(value, part), steps, most(value, part) + 1))

    private fun mostTyped(value: Clocks.Time, part: Int) = if (what(value, part) != TimePart.Hour) 59 else if (twelve) 12 else 23

    override fun entered(value: Clocks.Time, part: Int, typed: String): Clocks.Time? {
        val what = what(value, part)
        val number = Dates.digits(typed, 2)?.takeIf { what != TimePart.Half && it <= mostTyped(value, part) } ?: return null
        if (!twelve || what != TimePart.Hour) return with(value, part, number)
        if (number == 0) return if (typed.length == 2) null else value // 0, and then a digit
        return value.copy(hour = number % 12 + if (value.hour >= 12) 12 else 0)
    }

    override fun counts(value: Clocks.Time, part: Int, typed: String): Boolean = !twelve || what(value, part) != TimePart.Hour || typed.any { it != '0' }

    override fun isFull(value: Clocks.Time, part: Int, typed: String): Boolean =
        typed.length == 2 || counts(value, part, typed) && typed.toInt() * 10 > mostTyped(value, part)

    override fun after(value: Clocks.Time, part: Int, letter: Char): Int = if (letter in ":. ") part + 1 else -1

    // An A or a P, or the letter that begins only one of the two words
    override fun anywhere(value: Clocks.Time, letter: String): Clocks.Time? {
        val big = Letters.upper(letter)
        if (!twelve || big.isEmpty() || big[0] in '0'..'9') return null
        val (first, second) = listOf(am, pm).map { Letters.upper(it).startsWith(big) }
        val isAm = big == "A" || first && !second
        val isPm = big == "P" || second && !first
        return if (isAm == isPm) null else value.copy(hour = value.hour % 12 + if (isPm) 12 else 0)
    }

    // Zero, or twelve where there is no zero. Which half of the day it is stays
    override fun emptied(value: Clocks.Time, part: Int): Clocks.Time = when (what(value, part)) {
        TimePart.Hour -> value.copy(hour = if (twelve && value.hour >= 12) 12 else 0)
        TimePart.Half -> value
        else -> with(value, part, 0)
    }
}
