package net.arxenal

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import net.arxenal.math.CalendarDay
import net.arxenal.math.Clocks
import net.arxenal.math.DatePart
import net.arxenal.math.Dates
import net.arxenal.math.SetDay
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

// --- Clock ------------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxClock] after it was made. It never asks what time it is, and stands still until it is given another one. */
@Stable
public class ArxClockState : FacedState<ArxClockOptions>(ArxClockOptions(), "clock"), ArxReads {
    private var time by mutableStateOf<Clocks.Time?>(null)

    /** Another time, such as 10:09 or 10:09:30. False if it isn't one: then the clock doesn't know it. */
    public fun set(time: String): Boolean {
        this.time = Clocks.parse(time)
        return known
    }

    /** Whether it knows what time it is. */
    public val known: Boolean get() = time != null

    override val name: String get() = "clock"
    override val width: Width get() = options.width
    override val faceSize: Dp get() = options.size

    override fun labelOf(options: ArxClockOptions): String = options.label

    override fun accept(last: ArxClockOptions?, now: ArxClockOptions) {
        super.accept(last, now)
        if (last?.time != now.time) set(now.time)
    }

    private fun two(number: Int) = number.toString().padStart(2, '0')

    private fun digits(time: Clocks.Time): String {
        val hour = if (options.twelve) "${Clocks.hourOfTwelve(time.hour)}" else two(time.hour)
        return listOfNotNull(hour, two(time.minute), time.second?.let(::two)).joinToString(":")
    }

    private fun half(time: Clocks.Time): String = if (options.twelve) word(if (time.hour < 12) Word.Am else Word.Pm) else ""

    override val says: String get() = time?.let { "${digits(it)} ${half(it)}".trimEnd() }.orEmpty()
    override val caption: String get() = if (known) "" else capital(word(Word.NotKnown))

    override fun face(width: Float?): Extent {
        if (!options.digits) return super.face(width)
        val t = theme
        val widest = if (time?.second == null) "00:00" else "00:00:00"
        val halves = if (options.twelve) maxOf(t.body.width(word(Word.Am)), t.body.width(word(Word.Pm))) + if (t.tiny) 4f else t.px(20) else 0f
        val numbers = if (t.tiny) t.small else t.display
        val wide = numbers.width(widest) + halves + if (t.tiny) 3f else t.px(16)
        return Extent(min(wide, width ?: wide), numbers.cap + if (t.tiny) 3f else t.px(12))
    }

    override fun Pen.face(box: Box) {
        val t = theme
        val tiny = t.tiny
        val time = time
        if (options.digits) return if (time == null) number(box, NO_TIME, "", on.muted) else number(box, digits(time), half(time), on.text)
        val radius = box.radius
        circle(box.cx, box.cy, radius, if (tiny) 1f else t.px(3), on.outlineFaint)
        val out = radius - if (tiny) 2f else t.px(8)
        for (i in 0 until 60 step if (tiny) 15 else if (box.w < t.px(150)) 5 else 1) {
            val hour = i % 5 == 0
            val long = if (tiny) 2f else t.px(if (i % 15 == 0) 18 else if (hour) 12 else 5)
            spoke(box, out, out - long, i * 6f, if (tiny) 1f else t.px(if (hour) 4 else 2), if (hour) on.muted else on.outlineFaint)
        }
        if (time == null) return
        val hands = Clocks.handsOf(time)
        spoke(box, 0f, out * 0.52f, hands.hour, max(3f, if (tiny) 3f else box.w * 0.04f), on.text, true)
        spoke(box, 0f, out * 0.8f, hands.minute, if (tiny) 1f else max(2f, box.w * 0.025f), on.text, true)
        if (time.second != null) spoke(box, -out * 0.16f, out * 0.88f, hands.second, if (tiny) 1f else max(1f, box.w / 100), on.marks.primary, true)
        disc(box.cx, box.cy, if (tiny) 2f else max(3f, box.w * 0.03f), on.marks.primary)
    }

    private companion object {
        const val NO_TIME = "--:--"
    }
}

// --- Days of the week -------------------------------------------------------------------------------------------------

// From Sunday, as weekdays are counted here
private enum class Weekday(val id: String, val word: Word, val letter: Word) {
    Sunday("sunday", Word.Sunday, Word.SundayLetter),
    Monday("monday", Word.Monday, Word.MondayLetter),
    Tuesday("tuesday", Word.Tuesday, Word.TuesdayLetter),
    Wednesday("wednesday", Word.Wednesday, Word.WednesdayLetter),
    Thursday("thursday", Word.Thursday, Word.ThursdayLetter),
    Friday("friday", Word.Friday, Word.FridayLetter),
    Saturday("saturday", Word.Saturday, Word.SaturdayLetter),
}

/** What an app can do with an [ArxWeekdays] after it was made. */
@Stable
public class ArxWeekdaysState(days: List<String> = emptyList()) : ComponentState<ArxWeekdaysOptions>(ArxWeekdaysOptions()), ArxValueState, ArxPartsState {
    private var on by mutableStateOf(daysOf(days))

    /** Those that are on, from Monday: `monday` to `sunday`, in every language. */
    public val days: List<String> get() = FROM_MONDAY.filter { it in on }.map(Weekday::id)

    /** Others. What isn't a day is left out. Doesn't call back. */
    public fun setDays(days: List<String>) {
        val to = daysOf(days)
        if (to == on) return
        on = to
        changed()
    }

    // As they are on the screen
    private val week: List<Weekday> get() = List(DAYS) { Weekday.entries[(it + options.firstWeekday).mod(DAYS)] }

    override val name: String get() = "weekdays"
    override val wantedId: String get() = idOr(options.id, label, "weekdays")
    override val idEnds: List<String> get() = Weekday.entries.map(::endOf)
    override val width: Width get() = options.width
    override val stops: Int get() = DAYS

    private fun endOf(day: Weekday) = "-${day.id}"

    override fun labelOf(options: ArxWeekdaysOptions): String = options.label

    override fun assign(now: ArxWeekdaysOptions, first: Boolean): Unit = setDays(now.days)

    override fun sayingOf(options: ArxWeekdaysOptions): Any? = options.days

    override fun save(): Any? = ArrayList(days)

    override fun restore(saved: Any) {
        on = daysOf((saved as? List<*>)?.filterIsInstance<String>() ?: return)
    }

    override fun canUse(stop: Int): Boolean = week.getOrNull(stop)?.let { can(it.id) } != false

    override fun partMark(part: String): PartMark? = week.indexOfFirst { it.id == part }.let { if (it < 0) null else markOf(it) }

    // What a person did
    private fun flip(day: Weekday) {
        if (!can(day.id)) return
        on = if (day in on) on - day else on + day
        changed()
        options.onChange?.takeUnless { isGone }?.invoke(days)
    }

    override fun nameOf(stop: Int): Any? = week.getOrNull(stop)

    override fun activate(stop: Int) {
        week.getOrNull(stop)?.let(::flip)
    }

    // Each of them is a part of the value, so each says what is new about it
    override fun describe(): List<Affordance> = week.map { day ->
        val name = heardName(day.id, word(day.word))
        about(Kind.Toggle).copy(id = id + endOf(day), label = if (label.isEmpty()) name else word(Word.LabelAndPart, label, name), on = day in on).unless(day.id)
    }

    override fun perform(id: String, operation: Operation): Outcome {
        val day = week.first { id == this.id + endOf(it) }
        return switched(operation, day in on) { flip(day) }
    }

    override fun voice(): Voice? = if (label.isEmpty()) null else Voice(label)

    override fun voices(): List<Voice> = describe().mapIndexed { i, one ->
        voiceOf(one) { stopBox(i) }.copy(label = heardName(week[i].id, word(week[i].word)), part = Part.Checkbox)
    }

    private val head: Float get() = if (label.isEmpty()) 0f else theme.high(Sizes.sliderHead, theme.body.cap * 1.8f)

    override fun measure(width: Float?): Extent {
        val wide = width ?: theme.metrics.column.value
        return Extent(wide, head + if (theme.tiny) 13f else min(wide / DAYS, theme.control(Size.Medium)))
    }

    override fun stopBox(stop: Int): Box {
        val high = tall - head
        val each = wide / DAYS
        val side = min(each - 2 * if (theme.tiny) 1f else theme.px(3), high)
        return Box(each * (stop + 0.5f) - side / 2, head + (high - side) / 2, side, side)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val pad = if (t.tiny) 0f else t.px(4)
        pen.text(t.body, label, Box(pad, 0f, wide - pad, head), Align.Left, t.on(behind).text)
        week.forEachIndexed { i, day ->
            val lit = day in on
            val now = Now(pressed = pressed && pressedStop == i && can(day.id), disabled = !enabled)
            val variant = if (lit) Variant.Solid else if (t.skin.oneBit) Variant.Outline else Variant.Soft
            val look = controlLook(t, variant, if (lit) Tone.Primary else Tone.Neutral, now, behind).copy(deep = false, shines = false)
            pen.part(can(day.id), stopBox(i)) {
                val box = pen.box(stopBox(i), stopRadius(i), look)
                pen.text(if (t.tiny || box.w < t.px(38)) t.small else t.text, letterFor(day.id, word(day.letter)), box, Align.Center, look.ink)
            }
        }
    }

    private companion object {
        const val DAYS = 7
        val FROM_MONDAY = Weekday.entries.drop(1) + Weekday.Sunday

        fun daysOf(ids: List<String>): Set<Weekday> = Weekday.entries.filter { it.id in ids }.toSet()
    }
}

// --- A date on wheels -------------------------------------------------------------------------------------------------

/**
 * What an app can do with an [ArxDatePicker] after it was made. It is always a day that there is. The one that was wanted comes back after a
 * shorter month, and beyond the first or the last it stays on that. Where there is none, or nobody knows it, all three wheels show two hyphens.
 */
@Stable
public class ArxDatePickerState(value: String? = "") : PickedState<ArxDatePickerOptions>(ArxDatePickerOptions()) {
    private val start = value
    private var kept: Pair<There, SetDay>? = null
    private var date by mutableStateOf(SetDay(CalendarDay()))
    private var least by mutableStateOf(CalendarDay())
    private var most by mutableStateOf(CalendarDay())
    private val wheels = DatePart.entries.associateWith { ArxWheelState() }
    private val none = NonePlace(this, { parts.first() }) { theme.noneWide }

    // As ISO 8601 writes it: 2026-12-28
    override val plain: String get() = "${date.day}"

    /** Another date. False, and nothing changed, if it isn't one from the first to the last. The empty text is none, where there may be none. Doesn't call back. */
    public fun setValue(text: String): Boolean = putText(text)

    override fun putText(text: String): Boolean {
        if (text.isEmpty() && allowEmpty) return true.also { clear() }
        val day = Dates.parse(text, options.order)?.takeIf { it in least..most } ?: return false
        if (!hasValue || day != date.day) { // The same again changes nothing, not even which day was wanted
            there = There.Value
            show(SetDay(day))
        }
        return true
    }

    override fun beginAgain() {
        date = SetDay(beginning(options))
    }

    // What a hand begins with, and one without a value
    private fun beginning(options: ArxDatePickerOptions): CalendarDay = (Dates.parse(options.today, options.order) ?: CalendarDay()).coerceIn(least, most)

    override val name: String get() = "date_picker"
    override val wantedId: String get() = idOr(options.id, label, "date")
    override val width: Width get() = options.width
    private val turning: List<ArxWheelState> get() = options.order.parts.map(wheels::getValue)
    override val parts: List<Component> get() = if (allowEmpty) turning + none else turning
    override val idEnds: List<String> get() = DatePart.entries.map(::endOf)

    private fun endOf(part: DatePart) = "-${part.name.lowercase()}"

    override fun labelOf(options: ArxDatePickerOptions): String = options.label

    override fun sayingOf(options: ArxDatePickerOptions): Any? = options.value

    override fun accept(last: ArxDatePickerOptions?, now: ArxDatePickerOptions) {
        // By the options alone. By the value one that is made anew would have other years than this one
        val from = Dates.parse(now.first, now.order)
        val until = Dates.parse(now.last, now.order)
        least = from ?: CalendarDay(if (until != null && until.year < FIRST_YEAR) max(1, until.year - YEARS + 1) else FIRST_YEAR, 1, 1)
        most = maxOf(least, until ?: CalendarDay(if (least.year > LAST_YEAR) min(Dates.LAST_YEAR, least.year + YEARS - 1) else LAST_YEAR, 12, 31))
        if (last?.allowEmpty != now.allowEmpty) allowEmpty = now.allowEmpty
        if (last == null) {
            beginWith(start, now)
            kept?.let { (was, day) ->
                there = was
                date = day
            }
            kept = null
        } else if (forgets) {
            beginWith(now.value, now)
        }
        if (!hasValue) date = SetDay(beginning(now)) else if (date.day !in least..most) date = SetDay(date.day.coerceIn(least, most))
        dress()
    }

    // As one that is made with this. A day beyond an end is the nearest one, and what is no day is as nothing said
    private fun beginWith(value: String?, options: ArxDatePickerOptions) {
        forgets = false
        val day = value?.let { Dates.parse(it, options.order) }
        there = if (value == null) There.Unknown else if (day == null && allowEmpty) There.None else There.Value
        date = SetDay(day?.coerceIn(least, most) ?: beginning(options))
    }

    override fun assign(now: ArxDatePickerOptions, first: Boolean) {
        val value = now.value
        when {
            value == null -> setUnknown()
            putText(value) -> forgets = false
            forgets || first && value.isNotEmpty() -> {
                beginWith(value, now)
                show(date)
            }
        }
        forgets = false
    }

    // What is said from now on is that of another one
    private var forgets = false

    override fun canShow(options: ArxDatePickerOptions): Boolean {
        fun read(text: String) = Dates.parse(text, options.order)
        val value = options.value ?: return true
        val day = read(value) ?: return value.isEmpty() && options.allowEmpty
        val from = read(options.first)
        val until = read(options.last)
        return (from == null || day >= from) && (until == null || day <= until)
    }

    override fun unsay() {
        forgets = true
    }

    override fun save(): Any? = arrayListOf(there.name, plain, date.wanted)

    override fun restore(saved: Any) {
        val (was, day, wanted) = (saved as? List<*>)?.takeIf { it.size == 3 } ?: return
        kept = (There.entries.find { it.name == was } ?: return) to SetDay(Dates.parse(day as? String ?: return) ?: return, wanted as? Int ?: return)
    }

    // --- What a person does

    private fun turned(part: DatePart, value: Int) {
        val before = this.value
        val to = date.with(part, value)
        // Without forgetting the day that was wanted
        val day = to.day.coerceIn(least, most)
        there = There.Value
        byPerson { show(if (day == to.day) to else SetDay(day, if (part == DatePart.Day) day.day else to.wanted)) }
        if (this.value != before) told()
    }

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value)
    }

    override fun tellDone(): Boolean = options.onDone?.takeUnless { isGone }?.invoke(value) != null

    private fun show(to: SetDay) {
        date = to
        changed()
    }

    // Whoever changed it: the wheels are on that
    override fun changed() {
        dress()
        super.changed()
    }

    // --- Its wheels

    private fun leastOf(part: DatePart) = if (part == DatePart.Year) least.year else 1

    private val turnedTo = DatePart.entries.associateWith { part -> { index: Int -> turned(part, leastOf(part) + index) } }

    // Months have a name if there is room for all of them, and a number otherwise
    private var named by mutableStateOf(true)
    private val items = DatePart.entries.associateWith { part ->
        { index: Int -> if (part == DatePart.Month && named) word(MONTHS[index]) else "${leastOf(part) + index}" }
    }

    // What each is made from, as it is now
    private fun dress() {
        if (id.isEmpty()) return
        for ((part, wheel) in wheels) {
            val what = when (part) {
                DatePart.Day -> Word.PartDay
                DatePart.Month -> Word.PartMonth
                DatePart.Year -> Word.PartYear
            }
            val count = when (part) {
                DatePart.Day -> Dates.daysIn(date.day.year, date.day.month)
                DatePart.Month -> MONTHS.size
                DatePart.Year -> most.year - least.year + 1
            }
            val chosen = date[part] - leastOf(part)
            // First where it is, so that it is still there when there are fewer
            if (wheel.begun) wheel.choose(chosen)
            wheel.take(
                ArxWheelOptions(
                    label = if (label.isEmpty()) capital(word(what)) else word(Word.LabelAndPart, label, word(what)),
                    id = id + endOf(part),
                    count = count,
                    item = items.getValue(part),
                    chosen = chosen,
                    rows = options.rows,
                    loops = part != DatePart.Year,
                    width = Width.Fill,
                    onChange = turnedTo.getValue(part),
                    // Not from its name, as that is another one in each language
                    ids = if (part == DatePart.Month) MONTH_IDS else emptyList(),
                ),
            )
            wheel.showAs(there)
        }
    }

    override fun named(): Unit = dress()

    // --- To others: the whole is an action, as with a field. It alone says what a form knows, and takes a date at once

    override val ownName: String get() = label.ifEmpty { word(Word.Date) }

    override fun describe(): List<Affordance> = listOf(about(Kind.Action).copy(label = word(Word.LabelAndValue, called, toldValue)))

    override fun perform(id: String, operation: Operation): Outcome = performWhole(operation) { stage?.turnTo(parts.first()) }

    override fun reachChanged() {
        for (wheel in wheels.values) {
            wheel.whyDisabled = whyDisabled
            wheel.enabled = enabled
        }
    }

    // --- How it looks

    // The mark around a wheel needs some room
    private val head: Float
        get() = if (label.isEmpty()) 0f else theme.high(Sizes.sliderHead, theme.body.cap * 1.8f) + if (theme.tiny) 0f else theme.px(10)
    private val high: Float get() = options.rows * theme.wheelPitch
    private val gap: Float get() = if (theme.tiny) 2f else theme.px(8)

    // The place for none keeps its room while there is none, so that nothing moves
    private val below: Float get() = if (allowEmpty) theme.noneWide else 0f

    override fun measure(width: Float?): Extent = Extent(width ?: theme.metrics.column.value, head + high + below)

    override fun contentBox(width: Float): Box = Box(0f, head, if (this.width == Width.Natural) min(width, theme.metrics.column.value) else width, high + below)

    override fun voice(): Voice = Voice(called, state = toldValue, enabled = enabled, write = ::takeWhole)

    override fun paint(pen: Pen) {
        val t = theme
        val pad = if (t.tiny) 0f else t.px(4)
        val on = t.on(behind)
        val words = if (hasValue) 0f else t.small.width(across) + 1 // As across from the label of a field
        pen.text(t.body, label, Box(pad, 0f, max(0f, wide - pad - words), head), Align.Left, on.text)
        if (hasValue) return
        if (label.isNotEmpty()) pen.text(t.small, across, Box(wide - pad - words, 0f, words, head), Align.Right, on.muted)
        else if (isEmpty) pen.noneWord(Box(0f, tall - below, wide, below), behind, word(Word.None), false)
    }

    private fun shareOf(part: DatePart) = if (theme.tiny) 1f / 3 else when (part) {
        DatePart.Day -> 0.17f
        DatePart.Month -> 0.57f
        DatePart.Year -> 0.26f
    }

    @Composable
    override fun Present(options: ArxDatePickerOptions, modifier: Modifier, reach: Reach, values: Values, content: (@Composable () -> Unit)?) {
        super.Present(options, modifier, reach, values) { Wheels() }
    }

    @Composable
    private fun Wheels() {
        Layout(content = { parts.forEach { key(it) { Place(it) } } }) { measurables, constraints ->
            val room = constraints.maxWidth - 2 * gap * density
            named = !theme.tiny && MONTHS.all { theme.title.width(word(it)) * density <= room * shareOf(DatePart.Month) }
            val placed = measurables.zip(options.order.parts) { one, part -> one.measure(Constraints.fixedWidth((room * shareOf(part)).roundToInt())) }
            val none = measurables.getOrNull(placed.size)?.measure(Constraints.fixedWidth(constraints.maxWidth))
            val wheels = placed.maxOfOrNull { it.height } ?: 0
            layout(constraints.maxWidth, wheels + (none?.height ?: 0)) {
                var left = 0f
                for (one in placed) {
                    one.place(left.roundToInt(), 0)
                    left += one.width + gap * density
                }
                none?.place(0, wheels)
            }
        }
    }

    private companion object {
        // Where nobody says others. If the other end lies outside of these there are so many years from that
        const val FIRST_YEAR = 1900
        const val LAST_YEAR = 2099
        const val YEARS = 200
        val MONTH_IDS = List(12) { "${it + 1}" }
    }
}
