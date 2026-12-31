package net.arxenal

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import net.arxenal.math.Measures
import net.arxenal.math.Series
import net.arxenal.math.measured
import kotlin.math.max
import kotlin.math.min

// --- Distance ---------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxDistance] after it was made. */
@Stable
public class ArxDistanceState : MeasuredState<ArxDistanceOptions>(ArxDistanceOptions(), "distance"), ArxSensorState {
    /** Metres. Null: it isn't known. */
    public var value: Float? by mutableStateOf(null)
        private set
    private val at = Known(this)

    /** Another distance. Null: it isn't known. */
    public fun set(value: Float?) {
        this.value = value.orUnknown()
        at.go(this.value, theme.quick)
    }

    /** Whether the sensor sees something. */
    public val inRange: Boolean get() = value?.let { it >= options.min && it <= options.max } ?: false

    /** Whether that is near. */
    public val isNear: Boolean get() = inRange && (value ?: 0f) <= (options.nearAt.orUnknown() ?: return false)

    override val name: String get() = "distance"
    override val width: Width get() = options.width

    override fun labelOf(options: ArxDistanceOptions): String = options.label

    override fun accept(last: ArxDistanceOptions?, now: ArxDistanceOptions) {
        super.accept(last, now)
        if (last?.value != now.value) set(now.value)
    }

    private fun text(value: Float) = written(value, options.unit.measured, options.step)

    override val valueText: String
        get() {
            val value = value ?: return ""
            return if (inRange) text(value) else if (value > options.max) "> ${text(options.max)}" else "< ${text(options.min)}"
        }
    override val valueColor: Color get() = if (isNear) on.words.warning else if (inRange) on.text else on.muted
    override val note: String get() = if (!inRange) word(Word.OutOfRange) else if (isNear) word(Word.Near) else ""
    override val says: String get() = value?.let { if (inRange) joined(text(it), note) else note }.orEmpty()
    override val picture: Float get() = theme.px(Sizes.sensorsDistance)

    override fun Pen.picture(box: Box) {
        val t = theme
        val tiny = t.tiny
        val eye = if (tiny) 4f else t.px(14)
        val high = if (tiny) 9f else t.px(38)
        val line = if (tiny) 1f else t.px(3)
        val radius = if (tiny) 0f else t.px(4)
        val color = on.marks[if (isNear) Tone.Warning else Tone.Primary]
        // The sensor at the left, and what it sees up to its end at the right
        rect(Box(box.x, box.cy - high / 2, eye, high), radius, on.outlineFaint)
        val left = box.x + eye + if (tiny) 2f else t.px(6)
        val room = box.right - left - line
        fun x(value: Float) = left + Series.shareOf(value, options.min, options.max) * room
        options.nearAt.orUnknown()?.let { near ->
            if (t.skin.oneBit) {
                rect(Box(x(near), box.cy - high / 2, 1f, high), 0f, on.text)
            } else {
                rect(Box(left, box.cy - high / 2, x(near) - left, high), radius, on.nearArea)
            }
        }
        val thin = if (tiny) 1f else max(1f, t.px(2))
        rect(Box(left, box.cy - thin / 2, room, thin), 0f, on.outlineFaint)
        rect(Box(box.right - line, box.cy - high / 4, line, high / 2), 0f, on.outlineFaint)
        if (!inRange) return
        val now = x(at.now).coerceIn(left, box.right - line)
        val wide = if (tiny) 3f else t.px(10)
        rect(Box(left, box.cy - line, now - left, 2 * line), line, color)
        rect(Box(now - wide / 2, box.cy - high / 2, wide, high), wide / 2, color)
    }
}

// --- Presence ---------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxPresence] after it was made. */
@Stable
public class ArxPresenceState : SensedState<ArxPresenceOptions>(ArxPresenceOptions(), "presence"), ArxSensorState {
    /** Whether somebody is there. Null: it isn't known. */
    public var there: Boolean? by mutableStateOf(null)
        private set

    /** Since when that is so, as the app writes a time. Empty: it isn't said. */
    public var since: String by mutableStateOf("")
        private set

    /** Somebody came or went. Null: it isn't known. */
    public fun set(there: Boolean?, since: String = "") {
        this.there = there
        this.since = since
    }

    override val name: String get() = "presence"
    override val width: Width get() = options.width

    override fun labelOf(options: ArxPresenceOptions): String = options.label

    override fun accept(last: ArxPresenceOptions?, now: ArxPresenceOptions) {
        super.accept(last, now)
        if (last?.there != now.there || last?.since != now.since) set(now.there, now.since)
    }

    private val stateWords: String get() = word(there?.let { if (it) Word.Somebody else Word.Nobody } ?: Word.NotKnown)
    private val sinceWords: String get() = if (there == null || since.isEmpty()) "" else word(Word.Since, since)
    override val says: String get() = if (there == null) "" else joined(stateWords, sinceWords)

    override fun body(width: Float?): Extent {
        val lines = if (sinceWords.isNotEmpty() && label.isNotEmpty()) 3 else 2
        return Extent(width ?: filled, if (theme.tiny) lines * (theme.small.cap + 3) - 1 else theme.px(76))
    }

    override fun paintBody(pen: Pen, box: Box) {
        val t = theme
        val tiny = t.tiny
        val small = t.small
        val here = there == true
        val size = if (tiny) 2 * small.cap + 5 else box.h
        val middle = size / 2
        if (here) {
            pen.disc(middle, middle, middle - 1, on.marks.success)
        } else {
            pen.circle(middle, middle, middle - 1, if (tiny) 1f else t.px(3), on.outlineFaint)
        }
        val ink = if (here) on.presenceIcon else on.muted
        pen.icon(Icons.person, middle, middle, if (tiny) 11f else t.icon(Size.Medium), ink)
        val left = size + if (tiny) 4f else t.px(18)
        val room = box.w - left
        if (tiny) {
            listOf(label, stateWords, sinceWords).filter(String::isNotEmpty).forEachIndexed { i, words ->
                pen.text(small, capital(words), Box(left, 1 + i * (small.cap + 3), room, small.cap), Align.Left, if (i == 0) on.text else on.muted)
            }
            return
        }
        val first = label.ifEmpty { capital(stateWords) }
        val second = capital(if (label.isEmpty()) sinceWords else joined(stateWords, sinceWords))
        val high = t.body.cap + if (second.isEmpty()) 0f else between + small.cap
        val top = (box.h - high) / 2
        pen.text(t.body, first, Box(left, top, room, t.body.cap), Align.Left, on.text)
        pen.whole(small, second, Box(left, top + t.body.cap + between, room, small.cap), Align.Left, on.muted)
    }
}

// --- Tank -------------------------------------------------------------------------------------------------------------

/** A line at the side of an [ArxTank]. */
@Immutable
public data class TankMark(
    /** Percent. */
    val at: Float,
    /** Beside the line. */
    val label: String = "",
)

/** What an app can do with an [ArxTank] after it was made. */
@Stable
public class ArxTankState : SensedState<ArxTankOptions>(ArxTankOptions(), "tank"), ArxSensorState {
    /** Percent. Null: it isn't known. */
    public var level: Float? by mutableStateOf(null)
        private set
    private val at = Known(this)

    /** Another level. Null: it isn't known. */
    public fun set(level: Float?) {
        this.level = level.orUnknown()
        at.go(this.level, theme.slow)
    }

    override val name: String get() = "tank"
    override val width: Width get() = options.width

    override fun labelOf(options: ArxTankOptions): String = options.label

    override fun accept(last: ArxTankOptions?, now: ArxTankOptions) {
        super.accept(last, now)
        if (last?.level != now.level) set(now.level)
    }

    private val zone: Zone? get() = options.zones.at(level?.let { Measures.rounded(it, 1f) })

    private val amount: String
        get() {
            val level = level ?: return ""
            if (!(options.capacity > 0)) return ""
            val unit = options.unit.measured
            return word(Word.AmountOf, written(level / 100 * options.capacity, unit, withUnit = false), written(options.capacity, unit))
        }

    override val says: String get() = level?.let { joined(numberOf(it, 1f, PERCENT), wordsOf(zone), amount) }.orEmpty()

    override fun body(width: Float?): Extent =
        Extent(width ?: filled, if (options.height > 0.dp) options.height.value else theme.px(Sizes.sensorsVessel))

    override fun paintBody(pen: Pen, box: Box) {
        val t = theme
        val tiny = t.tiny
        val small = t.small
        val marks = options.marks.filter { it.at.isFinite() }
        val line = if (tiny) 1f else t.px(4)
        val tick = if (marks.isEmpty()) 0f else if (tiny) 3f else t.px(10)
        val labels = min(marks.maxOfOrNull { small.width(it.label) + 1 } ?: 0f, box.w / 3)
        val can = Box(0f, 0f, min(box.h * 0.7f, box.w / 3), box.h)
        val radius = min(t.cardRadius, box.h / 5)
        pen.frame(can, radius, on.outlineFaint, line)
        val inside = can.inset(2 * line)
        fun y(percent: Float) = inside.bottom - (percent / 100).coerceIn(0f, 1f) * inside.h
        if (at.known && at.now > 0) {
            val top = min(y(at.now), inside.bottom - if (tiny) 1f else t.px(3))
            val color = on.marks[zone?.tone ?: options.tone]
            // Its corners follow those of the vessel, and what is in it is flat above
            pen.within(Box(inside.x, top, inside.w, inside.bottom - top)) { pen.rect(inside, max(0f, radius - line), color) }
        }
        for (one in marks) {
            val at = y(one.at)
            pen.rect(Box(can.right, at - line / 2, tick, line), 0f, on.outlineFaint)
            val words = Box(can.right + tick + if (tiny) 2f else t.px(5), (at - small.cap / 2).coerceIn(0f, max(0f, box.h - small.cap)), labels, small.cap)
            pen.text(small, one.label, words, Align.Left, on.muted)
        }
        val left = can.right + tick + labels + if (tiny) 6f else t.px(if (labels > 0) 24 else 28)
        val room = box.w - left
        val number = if (tiny) small.cap else t.display.cap
        val name = t.caps(label)
        val notes = listOf(capital(if (level == null) word(Word.NotKnown) else wordsOf(zone)), amount).filter(String::isNotEmpty)
        val lines = notes.size + if (name.isEmpty()) 0 else 1
        var top = (box.h - number - lines * (small.cap + between)) / 2
        if (name.isNotEmpty()) {
            pen.text(small, name, Box(left, top, room, small.cap), Align.Left, on.muted)
            top += small.cap + between
        }
        val place = Box(left, top, room, number)
        val level = level
        if (level == null) pen.number(place, UNKNOWN, "", on.muted, Align.Left) else pen.number(place, numberOf(level, 1f), PERCENT, on.text, Align.Left)
        top += number + between
        for (words in notes) {
            pen.text(small, words, Box(left, top, room, small.cap), Align.Left, on.muted)
            top += small.cap + between
        }
    }
}

// --- Scale ------------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxScale] after it was made. */
@Stable
public class ArxScaleState : SensedState<ArxScaleOptions>(ArxScaleOptions(), "scale"), ArxSensorState {
    private var taken by mutableFloatStateOf(0f)

    /** Grams, without the tare. Null: it isn't known. */
    public var weight: Float? by mutableStateOf(null)
        private set

    /** Whether it doesn't change any more. */
    public var stable: Boolean by mutableStateOf(true)
        private set

    /** Grams that were taken away. */
    public var tare: Float
        get() = taken
        set(value) {
            if (value.isFinite()) taken = value
        }

    /** Another weight. Null: it isn't known. */
    public fun set(weight: Float?, stable: Boolean = true) {
        this.weight = weight.orUnknown()
        this.stable = stable
    }

    /** Whether it is more than it can carry. */
    public val tooHeavy: Boolean get() = weight?.let { options.capacity > 0 && it + tare > options.capacity } ?: false

    override val name: String get() = "scale"
    override val ownId: String get() = options.id
    override val width: Width get() = options.width
    override val middle: Boolean get() = true

    override fun labelOf(options: ArxScaleOptions): String = options.label

    override fun accept(last: ArxScaleOptions?, now: ArxScaleOptions) {
        super.accept(last, now)
        if (last?.weight != now.weight || last?.stable != now.stable) set(now.weight, now.stable)
        if (last?.tare != now.tare) tare = now.tare
    }

    override val idEnds: List<String> get() = listOf("-tare")

    override fun toldOf(options: ArxScaleOptions): Told? = options.onTare?.let { Told(Word.Tare, true, it) }

    private fun text(weight: Float, withUnit: Boolean = true) = written(weight, options.unit.measured, options.step, withUnit)

    private val note: String
        get() = if (weight == null) word(Word.NotKnown) else joined(
            word(if (tooHeavy) Word.TooHeavy else if (stable) Word.Stable else Word.Settling),
            if (tare > 0) word(Word.TareOf, text(tare)) else "",
        )

    override val says: String get() = weight?.let { if (tooHeavy) note else joined(text(it), note) }.orEmpty()

    private val high: Float get() = if (theme.tiny) theme.small.cap else theme.display.cap
    private val nameHigh: Float get() = if (label.isEmpty()) 0f else theme.small.cap + between

    private fun notes(width: Float) = theme.small.wrap(capital(note), width, if (theme.tiny) 2 else 1)

    override fun body(width: Float?): Extent {
        val wide = width ?: filled
        return Extent(wide, nameHigh + high + notes(wide).size * (between + theme.small.cap) + 2)
    }

    override fun paintBody(pen: Pen, box: Box) {
        val small = theme.small
        pen.text(small, theme.caps(label), Box(0f, 1f, box.w, small.cap), Align.Center, on.muted)
        val place = Box(0f, 1 + nameHigh, box.w, high)
        val shown = weight.takeIf { !tooHeavy }
        if (shown == null) {
            pen.number(place, UNKNOWN, "", on.muted)
        } else {
            pen.number(place, text(shown, false), options.unit.measured.label, if (stable) on.text else on.muted)
        }
        notes(box.w).forEachIndexed { i, line ->
            val at = Box(0f, place.bottom + between + i * (small.cap + between), box.w, small.cap)
            pen.text(small, line, at, Align.Center, if (tooHeavy) on.words.danger else on.muted)
        }
    }
}

// --- Pulse ------------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxPulse] after it was made. It shows what a sensor says, and isn't for a diagnosis. */
@Stable
public class ArxPulseState : SensedState<ArxPulseOptions>(ArxPulseOptions(), "pulse"), ArxSensorState {
    private var isOn by mutableStateOf(true)

    /** Beats per minute. Null: it is still measuring. */
    public var rate: Float? by mutableStateOf(null)
        private set

    /** Percent. Null: it isn't known. */
    public var oxygen: Float? by mutableStateOf(null)
        private set

    /** Whether it is on a finger or a wrist. If that changes, what was measured before is gone. */
    public var worn: Boolean
        get() = isOn
        set(value) {
            if (value == isOn) return
            isOn = value
            set(null, null)
        }

    /** Other values. Null: it isn't known. */
    public fun set(rate: Float?, oxygen: Float? = null) {
        this.rate = rate.orUnknown()
        this.oxygen = oxygen.orUnknown()
    }

    override val name: String get() = "pulse"
    override val width: Width get() = options.width

    override fun labelOf(options: ArxPulseOptions): String = options.label

    override fun accept(last: ArxPulseOptions?, now: ArxPulseOptions) {
        super.accept(last, now)
        val another = last?.worn != now.worn
        if (another) worn = now.worn
        if (another || last.rate != now.rate || last.oxygen != now.oxygen) set(now.rate, now.oxygen)
    }

    private val shownRate: Float? get() = rate.takeIf { worn }
    private val shownOxygen: Float? get() = oxygen.takeIf { worn }
    private val zone: Zone? get() = options.zones.at(shownRate?.let { Measures.rounded(it, 1f) })
    private val note: String get() = if (!worn) word(Word.NotWorn) else if (rate == null) word(Word.Measuring) else wordsOf(zone)

    override val says: String
        get() = if (!worn) word(Word.NotWorn) else joined(
            rate?.let { word(Word.Beats, numberOf(it, 1f)) }.orEmpty(),
            wordsOf(zone),
            oxygen?.let { word(Word.OxygenIs, numberOf(it, 1f, PERCENT)) }.orEmpty(),
        )

    private val high: Float get() = if (theme.tiny) 11f else theme.display.cap
    private val nameHigh: Float get() = if (label.isEmpty()) 0f else theme.small.cap + between

    override fun body(width: Float?): Extent = Extent(width ?: filled, nameHigh + high + between + theme.small.cap + 2)

    override fun paintBody(pen: Pen, box: Box) {
        val t = theme
        val tiny = t.tiny
        val small = t.small
        val gap = between
        val both = options.withOxygen || oxygen != null
        val heart = if (tiny) 11f else t.icon(Size.Large)
        val top = 1 + nameHigh
        val below = top + high + gap
        pen.text(small, t.caps(label), Box(0f, 1f, box.w, small.cap), Align.Left, on.muted)
        val rate = shownRate
        val color = if (rate == null) on.muted else on.marks[zone?.tone ?: Tone.Danger]
        pen.icon(Icons.heart, heart / 2, top + high / 2, heart, color, if (rate == null) 1f else 1.5f)
        val left = heart + gap
        val room = (box.w - left) * if (!both) 1f else if (tiny) 0.5f else 0.55f

        fun value(x: Float, wide: Float, value: Float?, unit: String) {
            val place = Box(x, top, wide, high)
            if (value == null) pen.number(place, UNKNOWN, "", on.muted, Align.Left) else pen.number(place, numberOf(value, 1f), unit, on.text, Align.Left)
        }
        value(left, room, rate, word(Word.Bpm))
        if (both) {
            val from = left + room + gap
            value(from, box.w - from, shownOxygen, PERCENT)
            pen.text(small, capital(word(Word.Oxygen)), Box(from, below, box.w - from, small.cap), Align.Left, on.muted)
        }
        // A tiny one needs all of it
        val from = if (tiny) 0f else left
        pen.text(small, capital(note), Box(from, below, (if (both) left + room else box.w) - from, small.cap), Align.Left, on.muted)
    }
}
