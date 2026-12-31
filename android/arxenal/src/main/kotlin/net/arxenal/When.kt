package net.arxenal

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import net.arxenal.math.Clocks
import net.arxenal.math.DateOrder
import net.arxenal.math.DatePart
import net.arxenal.math.DateParts
import net.arxenal.math.Dates
import net.arxenal.math.DurationParts
import net.arxenal.math.Lengths
import net.arxenal.math.Parts
import net.arxenal.math.TimePart
import net.arxenal.math.TimeParts
import kotlin.math.max
import kotlin.math.min
import kotlinx.coroutines.delay

// --- Dates ------------------------------------------------------------------------------------------------------------

/** What a field for a date and one for a range of dates share: days, months and years as parts, in one order. */
@Stable
public abstract class DaysState<O : ArxFieldOptions> internal constructor(initial: O, begins: String?) : FieldState<O, DateParts.Days>(initial, begins) {
    internal val dates: DateParts get() = how as DateParts

    /** What is in it, as ISO 8601 writes it in whatever order it is shown. Empty if there is none, or while nobody knows it: [known]. */
    public val value: String get() = text

    /** Sets it from code. False, and nothing changed, if it isn't valid. Doesn't call back. */
    public fun setValue(text: String): Boolean = put(text)

    internal abstract fun datesOf(options: O): DateParts

    override fun partsOf(options: O, needed: Boolean): Parts<DateParts.Days> = datesOf(options)

    private fun endOf(part: Int): String {
        val name = "-" + dates.what(part).name.lowercase()
        return if (dates.dates == 1) name else (if (part < 3) FROM else UNTIL) + name
    }

    override val idEnds: List<String>
        get() = DatePart.entries.map { "-" + it.name.lowercase() }.let { all -> if (dates.dates == 1) all else listOf(FROM, UNTIL).flatMap { end -> all.map { end + it } } }

    override fun amountOf(part: Int): Amount =
        dates.number(current, part).let { Amount(it, dates.least(part), dates.most(current, part), end = endOf(part)) }

    // It is that number, also where there is no date yet, and the rest is that of today. The 31st in a month without one is its last day, and comes back in a longer one
    override fun set(part: Int, to: Int, from: Int): Boolean {
        become(dates.with(goesFrom, part, to))
        return true
    }

    override fun partLabel(part: Int): String {
        val name = word(
            when (dates.what(part)) {
                DatePart.Day -> Word.PartDay
                DatePart.Month -> Word.PartMonth
                DatePart.Year -> Word.PartYear
            },
        )
        return if (dates.dates == 1) name else word(if (part < 3) Word.PartFrom else Word.PartUntil, name)
    }

    override fun pieces(open: Boolean): List<Piece> = (0 until partCount).flatMap { part ->
        val digits = if (dates.what(part) == DatePart.Year) 4 else 2
        // What is typed may not be a year yet
        val typed = if (open && part == dialed) typedSoFar else ""
        val text = typed.ifEmpty { if (!hasValue) "-".repeat(digits) else dates.number(current, part).toString().padStart(digits, '0') }
        val number = Piece(text, part, digits = digits)
        when {
            part == 0 -> listOf(number)
            part % 3 == 0 -> listOf(Piece("-", part, 0, pad = 8), number)
            else -> listOf(Piece(dates.separator, part, 0, pad = -1), number)
        }
    }

    override val hasNote: Boolean get() = true

    private companion object {
        const val FROM = "-from"
        const val UNTIL = "-until"
    }
}

/** What an app can do with an [ArxDateField] after it was made. */
@Stable
public class ArxDateFieldState(value: String? = "") : DaysState<ArxDateFieldOptions>(ArxDateFieldOptions(), value) {
    override val name: String get() = "date_field"
    override val what: Word get() = Word.Date
    override val plainId: String get() = "date"

    override fun datesOf(options: ArxDateFieldOptions): DateParts = options.run { DateParts(1, order, first, last, today) }

    override fun valueOf(options: ArxDateFieldOptions): String? = options.value

    override fun allowOf(options: ArxDateFieldOptions): Boolean = options.allowEmpty

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value, isValid)
    }

    override val ends: Boolean get() = true

    override fun tellDone(): Boolean = options.onDone?.takeUnless { isGone }?.invoke(value) != null

    // Which day of the week it is
    override val note: String
        get() {
            if (!hasValue) return ""
            val day = current.all[0].day
            val weekday = word(WEEKDAYS[Dates.weekdayOf(day)])
            return if (options.week) word(Word.WeekdayAndWeek, weekday, "${Dates.weekOf(day, options.firstWeekday).week}") else weekday
        }

    private companion object {
        val WEEKDAYS = listOf(Word.Sunday, Word.Monday, Word.Tuesday, Word.Wednesday, Word.Thursday, Word.Friday, Word.Saturday)
    }
}

/** What an app can do with an [ArxDateRange] after it was made. Neither date moves the other. */
@Stable
public class ArxDateRangeState(value: String? = "") : DaysState<ArxDateRangeOptions>(ArxDateRangeOptions(), value) {
    override val name: String get() = "date_range"
    override val what: Word get() = Word.Dates
    override val plainId: String get() = "dates"

    /** How many days it has. Both ends count. 0 if it is empty, or ends before it begins. */
    public val days: Int get() = if (!hasValue) 0 else max(0, current.all.let { (from, until) -> Dates.daysBetween(from.day, until.day) } + 1)

    override fun datesOf(options: ArxDateRangeOptions): DateParts = options.run { DateParts(2, order, first, last, today) }

    override fun valueOf(options: ArxDateRangeOptions): String? = options.value

    override fun allowOf(options: ArxDateRangeOptions): Boolean = options.allowEmpty

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value, isValid)
    }

    override val ends: Boolean get() = true

    override fun tellDone(): Boolean = options.onDone?.takeUnless { isGone }?.invoke(value) != null

    override val note: String get() = if (!hasValue) "" else word(Word.DaysLong, "$days")
    override val breaks: Boolean get() = true
    override val keepsRows: Boolean get() = true

    override fun rowOf(part: Int, rows: Int): Int = part * rows / 6
}

// --- A length of time -------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxDurationField] after it was made. */
@Stable
public class ArxDurationFieldState(value: FieldNumber = FieldNumber(0)) : FieldState<ArxDurationFieldOptions, Int>(ArxDurationFieldOptions(), value.text) {
    /** One that starts with so many seconds. */
    public constructor(value: Int) : this(FieldNumber(value))

    override val name: String get() = "duration_field"
    override val what: Word get() = Word.Duration
    override val plainId: String get() = "duration"
    private val length: DurationParts get() = how as DurationParts

    /** The length in seconds, or that there is none, or that nobody knows it. */
    public val value: FieldNumber get() = numberOf(current)

    /** Sets it from code. False, and nothing changed, if that won't do or can't be shown. Doesn't call back. */
    public fun setValue(seconds: Int): Boolean = put("$seconds")

    /** The same, also to none, if that is allowed, and to one that nobody knows. */
    public fun setValue(seconds: FieldNumber): Boolean = putNumber(seconds)

    override fun partsOf(options: ArxDurationFieldOptions, needed: Boolean): Parts<Int> =
        options.run { DurationParts(days, seconds, min, max, step) }

    override fun valueOf(options: ArxDurationFieldOptions): String? = options.value.text

    override fun allowOf(options: ArxDurationFieldOptions): Boolean = options.allowEmpty

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value, isValid)
    }

    override val ends: Boolean get() = true

    override fun tellDone(): Boolean = options.onDone?.takeUnless { isGone }?.invoke(value) != null

    override val idEnds: List<String> get() = PARTS.map { it.end }

    // One beyond the last step is a number of it all the same
    override fun amountOf(part: Int): Amount {
        val number = length.number(current, part)
        val each = length.each(part)
        return Amount(number, 0, max(number, length.most(part) + 1 - each), end = PARTS[length.what(part)].end, step = each)
    }

    override fun set(part: Int, to: Int, from: Int): Boolean {
        if (to % length.each(part) != 0) return false
        become(length.with(goesFrom, part, to))
        return true
    }

    override fun partLabel(part: Int): String = word(PARTS[length.what(part)].part)

    override fun pieces(open: Boolean): List<Piece> = (0 until partCount).flatMap { part ->
        val number = Piece(if (hasValue) length.number(current, part).toString().padStart(2, '0') else "--", part, digits = 2)
        if (part == 0) listOf(number) else listOf(Piece(":", part, 0), number)
    }

    // What the dial is on
    override val note: String get() = if (focusedStop < 0) "" else word(PARTS[length.what(dialed)].name)
    override val hasNote: Boolean get() = true

    private class Said(val end: String, val name: Word, val part: Word)

    private companion object {
        val PARTS = listOf(
            Said("-days", Word.Days, Word.PartDays),
            Said("-hours", Word.Hours, Word.PartHours),
            Said("-minutes", Word.Minutes, Word.PartMinutes),
            Said("-seconds", Word.Seconds, Word.PartSeconds),
        )
    }
}

// --- A time of a day --------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxTimeField] after it was made. Seconds never come or go by a hand: 06:45 and 06:45:00 are two values. */
@Stable
public class ArxTimeFieldState(value: String? = "") : FieldState<ArxTimeFieldOptions, Clocks.Time>(ArxTimeFieldOptions(), value) {
    override val name: String get() = "time_field"
    override val what: Word get() = Word.Time
    override val plainId: String get() = "time"
    private val time: TimeParts get() = how as TimeParts

    /** The time as 06:45 or 06:45:30, whatever `twelve` says. Empty if there is none, or while nobody knows it: [known]. */
    public val value: String get() = text

    /** Sets it from code. False, and nothing changed, if it won't do. One without seconds won't do where there are some, and the other way: for that there is [holdValue]. Doesn't call back. */
    public fun setValue(text: String): Boolean = put(text)

    /** Whether it has a part for seconds now. */
    public val hasSeconds: Boolean get() = current.second != null

    override fun whyNot(text: String): Reason? = if (text.isEmpty()) whyNone() else time.whyNot(text, hasSeconds)?.let { because(it) }

    override fun partsOf(options: ArxTimeFieldOptions, needed: Boolean): Parts<Clocks.Time> =
        options.run { TimeParts(step, first, last, twelve, word(Word.Am), word(Word.Pm)) }

    override fun valueOf(options: ArxTimeFieldOptions): String? = options.value

    override fun allowOf(options: ArxTimeFieldOptions): Boolean = options.allowEmpty

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value, isValid)
    }

    override val ends: Boolean get() = true

    override fun tellDone(): Boolean = options.onDone?.takeUnless { isGone }?.invoke(value) != null

    override val idEnds: List<String> get() = PARTS.mapNotNull { it.end }

    private fun what(part: Int): Said = PARTS[time.what(current, part).ordinal]

    private fun half(value: Clocks.Time): String = word(if (value.hour < 12) Word.Am else Word.Pm)

    // Others get the hours of all of the day, so which half it is follows from that. A screen reader has it as a part
    override fun amountOf(part: Int): Amount {
        val number = time.number(current, part)
        return Amount(number, 0, time.most(current, part), if (time.what(current, part) == TimePart.Half) half(current) else "$number", what(part).end)
    }

    override fun partLabel(part: Int): String = word(what(part).part)

    override fun pieces(open: Boolean): List<Piece> = (0 until partCount).flatMap { part ->
        val number = time.number(current, part)
        when (time.what(current, part)) {
            TimePart.Half -> listOf(Piece(if (hasValue) half(current) else "--", part, pad = 8))
            TimePart.Hour -> listOf(Piece(if (!hasValue) "--" else if (options.twelve) "${Clocks.hourOfTwelve(number)}" else number.toString().padStart(2, '0'), part, digits = 2))
            else -> listOf(Piece(":", part, 0), Piece(if (hasValue) number.toString().padStart(2, '0') else "--", part, digits = 2))
        }
    }

    // What the dial is on
    override val note: String get() = if (focusedStop < 0) "" else what(dialed).name?.let { word(it) }.orEmpty()
    override val hasNote: Boolean get() = true

    private class Said(val end: String?, val name: Word?, val part: Word)

    private companion object {
        // By the parts of a time
        val PARTS = listOf(
            Said("-hour", Word.Hours, Word.PartHours),
            Said("-minute", Word.Minutes, Word.PartMinutes),
            Said("-second", Word.Seconds, Word.PartSeconds),
            Said(null, null, Word.PartHalf),
        )
    }
}

// --- What counts time -------------------------------------------------------------------------------------------------

/**
 * Something that counts time. It asks the clock that it was given, and stands still without one. When the activity is made again it
 * goes on, without losing the time in between, if the clock went on, too.
 */
@Stable
public abstract class CountingState<O : Any> internal constructor(initial: O) : ComponentState<O>(initial), ArxReads {
    private var clock: (() -> Long)? = null

    // What had gone when it was started last, and what the clock said then
    private var gone by mutableLongStateOf(0)
    private var since = 0L
    private var runs by mutableStateOf(false)

    // As it was when it looked at the clock last, which is what is drawn
    private var seen by mutableLongStateOf(0)
    private var kept: Long? = null

    /** Whether it runs. */
    public val running: Boolean get() = runs

    /** The milliseconds that have gone, without the time that it stood still. */
    public val elapsed: Long get() = gone + if (runs) max(0L, now() - since) else 0

    internal val drawn: Long get() = seen

    private fun now(): Long = clock?.invoke() ?: 0

    /** It goes on from where it stands. */
    public fun start() {
        if (runs) return
        since = now()
        runs = true
        look()
    }

    /** It stands still. */
    public fun stop() {
        gone = elapsed
        runs = false
        look()
    }

    /** Nothing has gone, whether it runs or not. */
    public fun reset() {
        gone = 0
        since = now()
        tick()
    }

    /** Looks at the clock now. It does so by itself ten times in a second while it runs. */
    public fun tick() {
        look()
        ticked()
    }

    private fun look() {
        seen = elapsed
    }

    internal open fun ticked() = Unit

    // What the options have of it
    internal class Given(val clock: (() -> Long)?, val elapsed: Long, val running: Boolean)

    internal abstract fun givenOf(options: O): Given

    override fun accept(last: O?, now: O) {
        val to = givenOf(now)
        val before = last?.let(::givenOf)
        // The app's clock goes on, also if it is another function that asks it
        val first = clock == null
        clock = to.clock
        if (first) since = now()
        if (before == null) {
            if (!restored) {
                gone = max(0L, to.elapsed)
                runs = to.running
            } else {
                since = kept?.coerceAtMost(now()) ?: now()
            }
        } else {
            if (before.elapsed != to.elapsed) {
                gone = max(0L, to.elapsed)
                since = now()
            }
            if (before.running != to.running) if (to.running) start() else stop()
        }
        look()
    }

    override fun save(): Any? = arrayListOf(elapsed, running, clock?.invoke())

    override fun restore(saved: Any) {
        val (elapsed, running, at) = (saved as? List<*>)?.takeIf { it.size == 3 } ?: return
        gone = elapsed as? Long ?: return
        runs = running as? Boolean ?: return
        kept = at as? Long
    }

    @Composable
    override fun Present(options: O, modifier: Modifier, reach: Reach, values: Values, content: (@Composable () -> Unit)?) {
        super.Present(options, modifier, reach, values, content)
        val runs = running
        LaunchedEffect(this, runs) {
            while (runs) {
                delay(TICK)
                tick()
            }
        }
    }

    override fun voice(): Voice = Voice(reads)

    // "1 hour, 3 minutes, 20 seconds"
    internal fun spoken(seconds: Long): String {
        val all = seconds.coerceIn(0, Int.MAX_VALUE.toLong()).toInt()
        val parts = Lengths.split(all, all >= DAY).zip(COUNTED).filter { (count, _) -> count > 0 }
        return if (parts.isEmpty()) word(Word.NSeconds, "0") else joined(parts.map { (count, word) -> word(word, "$count") })
    }

    private companion object {
        const val TICK = 100L
        const val DAY = 86400
        val COUNTED = listOf(Word.NDays, Word.NHours, Word.NMinutes, Word.NSeconds)
    }
}

// The largest of these letters that fits, from this one on
private fun Theme.facesFrom(first: Face) = listOf(first, title, text, small)

/** What an app can do with an [ArxCountdown] after it was made. */
@Stable
public class ArxCountdownState : CountingState<ArxCountdownOptions>(ArxCountdownOptions()) {
    private var full by mutableLongStateOf(0)
    private var done = false

    /** The milliseconds that are left. */
    public val remaining: Long get() = max(0L, full - elapsed)

    /** Another length, in milliseconds. What has gone stays gone. */
    public fun setLength(milliseconds: Long) {
        full = max(0L, milliseconds)
        tick()
    }

    override val name: String get() = "countdown"

    override fun labelOf(options: ArxCountdownOptions): String = options.label

    override fun givenOf(options: ArxCountdownOptions): Given = Given(options.clock, options.elapsed, options.running)

    override fun accept(last: ArxCountdownOptions?, now: ArxCountdownOptions) {
        super.accept(last, now)
        if (last == null) {
            full = max(0L, now.length)
            done = remaining == 0L // Before it was here. Whoever made it knows that
        } else if (last.length != now.length) {
            setLength(now.length)
        }
    }

    override fun ticked() {
        if (remaining > 0) {
            done = false
        } else if (!done) {
            done = true
            options.onDone?.takeUnless { isGone }?.invoke()
        }
    }

    private val left: Long get() = max(0L, full - drawn)

    // It is over only when it is over
    private val leftSeconds: Long get() = (left + 999) / 1000

    override val reads: String
        get() {
            val over = left == 0L
            val says = if (over) word(Word.TimeOver) else word(Word.TimeLeft, spoken(leftSeconds))
            return joined(label, says, if (running || over) "" else word(Word.Paused))
        }

    override fun measure(width: Float?): Extent {
        val size = if (options.size > 0.dp) options.size.value else if (theme.tiny) 50f else theme.px(200)
        return Extent(size, size)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val on = t.on(behind)
        val size = wide
        val middle = size / 2
        val width = if (t.tiny) 3f else max(4f, size * 0.07f)
        // Somebody who doesn't want anything to move sees it go once a second
        val now = if (t.metrics.animate) left else leftSeconds * 1000
        val share = if (full > 0) now.toFloat() / full else 0f
        val color = on.marks[if (running) options.tone else Tone.Neutral]
        pen.arcTrack(middle, middle, middle - 1, width, 0f, 360f, 0f, share, color)
        val words = Lengths.shown(left, up = true)
        val inner = (size - 2 * width) * 0.9f
        val faces = t.facesFrom(if (t.tiny) t.small else t.display)
        val face = faces.firstOrNull { it.width(words) <= inner } ?: t.small
        val named = label.isNotEmpty() && !t.tiny && size >= t.px(150)
        val gap = t.px(16)
        val top = middle - (face.cap + if (named) gap + t.small.cap else 0f) / 2
        pen.text(face, words, Box(middle - inner / 2, top, inner, face.cap), Align.Center, if (running) on.text else on.muted)
        if (!named) return
        val room = inner * 0.8f
        pen.text(t.small, t.caps(label), Box(middle - room / 2, top + face.cap + gap, room, t.small.cap), Align.Center, on.muted)
    }
}

/** What an app can do with an [ArxStopwatch] after it was made. */
@Stable
public class ArxStopwatchState : CountingState<ArxStopwatchOptions>(ArxStopwatchOptions()) {
    override val name: String get() = "stopwatch"
    override val width: Width get() = options.width

    override fun labelOf(options: ArxStopwatchOptions): String = options.label

    override fun givenOf(options: ArxStopwatchOptions): Given = Given(options.clock, options.elapsed, options.running)

    override val reads: String get() = joined(label, spoken(drawn / 1000), if (running) "" else word(Word.Paused))

    private val head: Float get() = if (label.isEmpty()) 0f else theme.small.cap + if (theme.tiny) 3f else theme.px(14)
    private val face: Face get() = if (theme.tiny) theme.title else theme.display

    override fun measure(width: Float?): Extent {
        val t = theme
        // For hours as well, so that nothing moves when they come
        val longest = if (options.tenths) "0:00:00.0" else "0:00:00"
        val natural = min(max(face.width(longest), t.small.width(label)) + 8, t.metrics.column.value)
        return Extent(width ?: natural, face.cap + 2 + head)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val on = t.on(behind)
        if (head > 0) pen.text(t.small, t.caps(label), Box(0f, 1f, wide, t.small.cap), Align.Center, on.muted)
        val words = Lengths.shown(drawn, options.tenths)
        // Each digit in the middle of as much room as the widest needs, so that they stand still
        fun widths(face: Face): List<Float> {
            val digit = ('0'..'9').maxOf { face.width("$it") }
            return words.map { if (it.isDigit()) digit else face.width("$it") + 2 }
        }
        val faces = t.facesFrom(face)
        val face = faces.firstOrNull { widths(it).sum() <= wide } ?: t.small
        val wides = widths(face)
        var x = (wide - wides.sum()) / 2
        words.forEachIndexed { i, one ->
            pen.text(face, "$one", Box(x - 1, 1 + head, wides[i] + 2, face.cap), Align.Center, if (running) on.text else on.muted)
            x += wides[i]
        }
    }
}
