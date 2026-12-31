package net.arxenal.math

/** One day. Nothing here asks which one it is today, and nothing goes by a time zone. */
public data class CalendarDay(
    /** From 1 to 9999. */
    val year: Int = 2000,
    /** From 1 to 12. */
    val month: Int = 1,
    /** From 1. */
    val day: Int = 1,
) : Comparable<CalendarDay> {
    override fun compareTo(other: CalendarDay): Int = compareValuesBy(this, other, CalendarDay::year, CalendarDay::month, CalendarDay::day)

    /** As ISO 8601 writes it: 2026-12-28. */
    override fun toString(): String = Dates.text(this)
}

/** What a date is made of, in the order in which it is shown. */
public enum class DateOrder(
    /** Its three parts, in this order. */
    public val parts: List<DatePart>,
    internal val separator: Char,
) {
    /** 28.12.2026. */
    DayMonthYear(listOf(DatePart.Day, DatePart.Month, DatePart.Year), '.'),

    /** 12/28/2026. */
    MonthDayYear(listOf(DatePart.Month, DatePart.Day, DatePart.Year), '/'),

    /** 2026-12-28. */
    YearMonthDay(listOf(DatePart.Year, DatePart.Month, DatePart.Day), '-'),
}

/** One of the three parts of a date. */
public enum class DatePart { Day, Month, Year }

/** Which week a day is in. */
public data class Week(
    /** The year that the week counts for, which the day needn't be in. */
    val year: Int,
    /** Its number, from 1. */
    val week: Int,
)

/** Days as numbers and as text. */
public object Dates {
    /** The last year that there is here. The first is 1. */
    public const val LAST_YEAR: Int = 9999
    private const val DIGITS = "0123456789"

    /** Whether the year has 29 February. */
    public fun isLeap(year: Int): Boolean = year % 4 == 0 && (year % 100 != 0 || year % 400 == 0)

    /** How many days a month has. */
    public fun daysIn(year: Int, month: Int): Int = when (month) {
        2 -> if (isLeap(year)) 29 else 28
        4, 6, 9, 11 -> 30
        else -> 31
    }

    /** Whether there is such a day. */
    public fun exists(day: CalendarDay): Boolean =
        day.year in 1..LAST_YEAR && day.month in 1..12 && day.day in 1..daysIn(day.year, day.month)

    /** 2026-12-28. */
    public fun text(day: CalendarDay): String =
        "${day.year.toString().padStart(4, '0')}-${day.month.toString().padStart(2, '0')}-${day.day.toString().padStart(2, '0')}"

    /**
     * Reads a day that is written like that, or in this order with the same one of `.`, `/`, `-` and a space between its parts and a
     * year of four digits. Null for anything else.
     */
    public fun parse(text: String, order: DateOrder = DateOrder.YearMonthDay): CalendarDay? {
        val separator = text.firstOrNull { it !in DIGITS } ?: return null
        val all = text.split(separator, limit = 3)
        if (separator !in "./- " || all.size != 3) return null
        val parts = if (all[0].length == 4 && separator == '-') DateOrder.YearMonthDay.parts else order.parts
        fun of(part: DatePart) = all[parts.indexOf(part)]
        if (of(DatePart.Year).length != 4) return null
        return CalendarDay(
            digits(of(DatePart.Year), 4) ?: return null,
            digits(of(DatePart.Month), 2) ?: return null,
            digits(of(DatePart.Day), 2) ?: return null,
        ).takeIf(::exists)
    }

    // Digits only, and at most so many
    internal fun digits(text: String, most: Int): Int? = text.takeIf { it.length in 1..most && it.all { one -> one in DIGITS } }?.toInt()

    /** Which day of its year it is, from 1. */
    public fun dayOfYear(day: CalendarDay): Int = (1 until day.month).sumOf { daysIn(day.year, it) } + day.day

    // Since the last day before the year 1
    private fun count(day: CalendarDay): Int = (day.year - 1).let { it * 365 + it / 4 - it / 100 + it / 400 } + dayOfYear(day)

    /** Which day of the week it is: 0 is Sunday, 1 Monday. */
    public fun weekdayOf(day: CalendarDay): Int = count(day) % 7

    /** How many days later the second one is: tomorrow is 1, and yesterday -1. */
    public fun daysBetween(from: CalendarDay, to: CalendarDay): Int = count(to) - count(from)

    /** The same day so many months later, or the last day of a month that is too short for it. */
    public fun monthsAfter(day: CalendarDay, months: Int): CalendarDay {
        val all = day.year * 12 + day.month - 1 + months
        val year = all.floorDiv(12)
        val month = all.mod(12) + 1
        return CalendarDay(year, month, minOf(day.day, daysIn(year, month)))
    }

    // Where the first week of a year begins, as a day of that year. 0 is the last day of the year before
    private fun firstWeek(year: Int, firstWeekday: Int, least: Int): Int {
        val before = (weekdayOf(CalendarDay(year, 1, 1)) - firstWeekday).mod(7)
        return if (7 - before >= least) 1 - before else 8 - before
    }

    /**
     * Which week a day is in.
     *
     * @param firstWeekday the day that weeks begin with: 0 is Sunday, 1 Monday.
     * @param least how many days of the year its first week has at least. Left out it is 4 for weeks from Monday, as ISO 8601 has
     * it, and 1 for others: the week with 1 January.
     */
    public fun weekOf(day: CalendarDay, firstWeekday: Int = 1, least: Int = if (firstWeekday == 1) 4 else 1): Week {
        fun length(year: Int) = if (isLeap(year)) 366 else 365
        val at = dayOfYear(day)
        val first = firstWeek(day.year, firstWeekday, least)
        return when {
            at < first -> Week(day.year - 1, (at + length(day.year - 1) - firstWeek(day.year - 1, firstWeekday, least)) / 7 + 1)
            at - length(day.year) >= firstWeek(day.year + 1, firstWeekday, least) -> Week(day.year + 1, 1)
            else -> Week(day.year, (at - first) / 7 + 1)
        }
    }
}

/** A date that is set part by part. It is always one that exists, and the day that was wanted comes back after a shorter month. */
public data class SetDay(
    /** The day that it is. */
    val day: CalendarDay,
    /** The day of the month that was wanted: from 31 January over February to March is 31 March. */
    val wanted: Int = day.day,
) {
    /** One part as a number. */
    public operator fun get(part: DatePart): Int = when (part) {
        DatePart.Day -> day.day
        DatePart.Month -> day.month
        DatePart.Year -> day.year
    }

    /** The same with another number for one of its parts. */
    public fun with(part: DatePart, value: Int): SetDay = when (part) {
        DatePart.Day -> fitted(day.year, day.month, value)
        DatePart.Month -> fitted(day.year, value, wanted)
        DatePart.Year -> fitted(value, day.month, wanted)
    }

    private fun fitted(year: Int, month: Int, wanted: Int) =
        SetDay(CalendarDay(year, month, minOf(wanted, Dates.daysIn(year, month))), wanted)
}

/** One date or two, each in three parts. */
public class DateParts(
    /** How many dates: one, or from one until another. */
    public val dates: Int = 1,
    /** How they are shown, and typed. */
    public val order: DateOrder = DateOrder.DayMonthYear,
    first: String = "",
    last: String = "",
    today: String = "",
    private val allowEmpty: Boolean = false,
    private val required: Boolean = false,
) : Parts<DateParts.Days>() {
    /** The dates. An empty one goes on from the day that it has as soon as somebody turns it. */
    public data class Days(val all: List<SetDay>, val empty: Boolean = false)

    private val first = Dates.parse(first, order)
    private val last = Dates.parse(last, order)
    private val today = Dates.parse(today, order)
    private val bounded = this.first != null && this.last != null && this.first.year <= this.last.year

    /** Turning a year goes from here on, through those that can be right if both ends are known. */
    public val firstYear: Int = if (bounded && this.first != null) this.first.year else 1

    /** The last one that it goes to. */
    public val lastYear: Int = if (bounded && this.last != null) this.last.year else Dates.LAST_YEAR

    // One that has to have something in it may be empty, too: then it says so
    private val canBeEmpty get() = allowEmpty || required

    override val start: Days
        get() = SetDay(if (bounded) CalendarDay(firstYear, 1, 1) else CalendarDay()).let { one -> Days(List(dates) { one }, canBeEmpty) }

    // Today, if somebody said which day that is
    override val begun: Days get() = if (today == null) start.copy(empty = false) else Days(List(dates) { SetDay(today) })

    /** Which part of a date it is. */
    public fun what(part: Int): DatePart = order.parts[part % 3]

    /** What stands between two parts of a date. */
    public val separator: String get() = "${order.separator}"

    /** The lowest number of a part. */
    public fun least(part: Int): Int = if (what(part) == DatePart.Year) firstYear else 1

    /** The highest. A month has as many days as it has. */
    public fun most(value: Days, part: Int): Int = when (what(part)) {
        DatePart.Day -> value.all[part / 3].day.let { Dates.daysIn(it.year, it.month) }
        DatePart.Month -> 12
        DatePart.Year -> lastYear
    }

    /** One part as a number. */
    public fun number(value: Days, part: Int): Int = value.all[part / 3][what(part)]

    // Of two, the first / that has a date at both sides, as one may be between the parts of a date
    private fun days(text: String): List<CalendarDay>? {
        if (dates == 1) return Dates.parse(text, order)?.let(::listOf)
        return text.indices.asSequence().filter { text[it] == '/' }.firstNotNullOfOrNull { at ->
            val from = Dates.parse(text.substring(0, at).trim(' '), order)
            val until = Dates.parse(text.substring(at + 1).trim(' '), order)
            if (from == null || until == null) null else listOf(from, until)
        }
    }

    override fun read(text: String): Days? =
        if (text.isEmpty()) start.copy(empty = true).takeIf { canBeEmpty } else days(text)?.let { all -> Days(all.map { SetDay(it) }) }

    override fun write(value: Days): String = if (value.empty) "" else value.all.joinToString("/") { "${it.day}" }

    // The day that was wanted isn't told to anybody
    override fun same(a: Days, b: Days): Boolean = write(a) == write(b)

    override fun whyNot(text: String): String? {
        if (text.isEmpty()) return if (required || !allowEmpty) "required" else null
        return problem(days(text) ?: return if (dates == 1) "not_a_date" else "not_a_range")
    }

    override fun problem(value: Days): String? = if (value.empty) whyNot("") else problem(value.all.map(SetDay::day))

    private fun problem(all: List<CalendarDay>): String? {
        for (day in all) {
            if (first != null && day < first) return "too_early"
            if (last != null && day > last) return "too_late"
        }
        return if (all.size > 1 && all[1] < all[0]) "ends_before_it_begins" else null
    }

    override fun count(value: Days): Int = 3 * dates

    // An empty one begins with today
    private fun begun(value: Days) = if (value.empty) begun else value

    /** The value with another number for one part. */
    public fun with(value: Days, part: Int, number: Int): Days =
        begun(value).let { now -> now.copy(all = now.all.mapIndexed { i, one -> if (i == part / 3) one.with(what(part), number) else one }) }

    override fun turned(value: Days, part: Int, steps: Int, place: Int): Days {
        val now = begun(value)
        val from = least(part)
        val count = most(now, part) - from + 1
        return with(now, part, from + turnedBy((number(now, part) - from).mod(count), steps, count))
    }

    // A month may still come that has a 31st, and a year counts once it has all its digits
    override fun entered(value: Days, part: Int, typed: String): Days? {
        val year = what(part) == DatePart.Year
        val digits = if (year) 4 else 2
        val full = typed.length == digits
        val number = Dates.digits(typed, digits) ?: return null
        val most = if (what(part) == DatePart.Day) 31 else if (year) lastYear else 12
        if (number > most || full && year && number < firstYear) return null
        if (year && !full || !year && number == 0) return if (full) null else value
        return with(value, part, number)
    }

    override fun counts(value: Days, part: Int, typed: String): Boolean = if (what(part) == DatePart.Year) typed.length == 4 else typed.any { it != '0' }

    override fun isHalf(value: Days, part: Int, typed: String): Boolean = what(part) == DatePart.Year && typed.length in 1..3

    override fun isFull(value: Days, part: Int, typed: String): Boolean = when (what(part)) {
        DatePart.Year -> typed.length == 4
        DatePart.Month -> typed.length == 2 || typed.toInt() * 10 > 12
        DatePart.Day -> typed.length == 2 || typed.toInt() * 10 > 31
    }

    override fun after(value: Days, part: Int, letter: Char): Int = if (letter in ".-/ ") part + 1 else -1

    // No year is the least, so that one stays
    override fun emptied(value: Days, part: Int): Days = if (value.empty || what(part) == DatePart.Year) value else with(value, part, 1)
}
