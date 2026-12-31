package net.arxenal

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import net.arxenal.math.MeasuredUnit
import net.arxenal.math.Measures
import net.arxenal.math.Orientation
import kotlin.math.max
import kotlin.math.min

// What everything that shows what a sensor says has in common. None of it asks a sensor, a clock or a radio: an app hands in what it knows, and what
// it doesn't know is null. That is drawn as two hyphens and said as "not known", and never as 0.

/** What the options of everything that shows what a sensor says have. */
public interface ArxSensorOptions {
    /** How old what it shows is, in seconds, as the app says. Null: it isn't written. */
    public val age: Int?
}

/** What an app can do with everything that shows what a sensor says. */
public sealed interface ArxSensorState : ArxReads {
    /** How old what it shows is, in seconds, as the app says. It is written below, and nothing else follows from it. Null: it isn't written. */
    public var age: Int?
        get() = (this as SensedState<*>).seconds
        set(value) {
            (this as SensedState<*>).seconds = value
        }
}

/** A part of a scale with a word. What is below the lowest belongs to that, and what is above the highest to that one. */
@Immutable
public data class Zone(
    /** Where it begins. This is in it. */
    val from: Float = 0f,
    /** Where it ends. This isn't in it any more. */
    val to: Float = 0f,
    /** The id of a word of the kit, as in `words.json` of the catalogue, or the app's own words if there is none with that id. */
    val word: String = "",
    /** Its colour. */
    val tone: Tone = Tone.Neutral,
)

private val wordsById = Word.entries.associateBy(Word::id)

// The word with this id, or null if there is none
internal fun Component.wordNamed(id: String): String? = wordsById[id]?.let { word(it) }

internal fun Component.wordsOf(zone: Zone?): String = zone?.let { one -> wordsById[one.word]?.let { word(it) } ?: one.word }.orEmpty()

// None where there is none
internal fun List<Zone>.at(value: Float?): Zone? =
    if (value == null) null else getOrNull(Measures.among(map { Measures.Span(it.from, it.to) }, value))

// What isn't a number, as some sensors say while they have nothing to say, isn't known either
internal fun Float?.orUnknown(): Float? = this?.takeIf(Float::isFinite)

// With a capital, for what stands alone
internal fun capital(words: String): String = words.replaceFirstChar(Char::uppercaseChar)

internal const val DEGREE = "\u00B0"
internal const val PERCENT = "%"

// In place of a number that isn't known
internal const val UNKNOWN = "--"

internal fun numberOf(value: Float, step: Float, unit: String = ""): String = numberText(Measures.rounded(value, step), step, unit)

// A value of the first unit in this one. Without a step it has that of the unit
internal fun written(value: Float, unit: MeasuredUnit, step: Float = 0f, withUnit: Boolean = true): String {
    val each = if (step > 0) step else unit.step
    return numberOf(Measures.shown(value, unit), each, if (withUnit) unit.label else "")
}

// By the largest unit that it has
internal fun Component.ageWords(seconds: Int): String {
    val (length, words) = LENGTHS.firstOrNull { seconds >= it.first } ?: return word(Word.JustNow)
    return word(Word.Ago, word(words, "${seconds / length}"))
}

private val LENGTHS = listOf(86400 to Word.NDays, 3600 to Word.NHours, 60 to Word.NMinutes, 1 to Word.NSeconds)

// A value that may not be known, on its way to another. One that wasn't known is there at once
internal class Known(owner: Component) {
    private val at = Tween(owner, 0f)
    var known by mutableStateOf(false)
        private set

    // Where a turn ends, as it was said: 0, and not once around, which isn't the same to the last digit
    private var end: Float? = null
    val now: Float get() = end?.takeIf { at.now == at.target } ?: at.now

    fun go(to: Float?, ms: Int) {
        end = null
        if (to != null) at.go(to, if (known) ms else 0)
        known = to != null
    }

    // The same for degrees: the shorter way around
    fun turn(to: Float?, ms: Int) {
        if (to != null) {
            val from = Orientation.around(at.now)
            at.jump(from)
            at.go(if (known) from + Orientation.turn(from, Orientation.around(to)) else Orientation.around(to), if (known) ms else 0)
            end = Orientation.around(to)
        }
        known = to != null
    }
}

// Something that a sensor can be told, as a button. What can't be undone has to be held
internal class Told(val word: Word, val undone: Boolean, val tell: () -> Unit)

/** Something that shows values which may not be known, with how old they are, and with a button below for what can be told to where they come from. */
@Stable
public abstract class SensedState<O : Any> internal constructor(initial: O, private val plain: String) : ComponentState<O>(initial) {
    internal var seconds: Int? by mutableStateOf(null)

    // Its id, if the app gave one
    internal open val ownId: String get() = ""
    override val wantedId: String get() = idOr(ownId, label, plain)

    // What it shows, in words and without its label. Empty: it isn't known
    internal abstract val says: String

    /** What it shows in words, for who doesn't see it. A screen reader says this. */
    public open val reads: String
        get() {
            val value = says.ifEmpty { word(Word.NotKnown) }
            return joined(if (label.isEmpty()) value else word(Word.LabelAndValue, label, value), seconds?.let { ageWords(it) }.orEmpty())
        }

    override fun voice(): Voice = Voice(reads)

    override fun accept(last: O?, now: O) {
        if (now is ArxSensorOptions && (last as ArxSensorOptions?)?.age != now.age) seconds = now.age
        fitPart()
    }

    // --- What is below it: a component of its own, whose id is its own and what it is for

    private var part by mutableStateOf<Component?>(null)
    override val parts: List<Component> get() = listOfNotNull(part)

    // Null: the app doesn't want to hear of it
    internal open fun toldOf(options: O): Told? = null

    internal open fun hasPart(options: O): Boolean = toldOf(options) != null

    internal open fun makePart(): Component = if (toldOf(options)?.undone == true) ArxButtonState() else ArxHoldToConfirmState()

    private val tell: () -> Unit = { toldOf(options)?.tell?.invoke() }

    // Tells it what it is made from. It has to have its id by then
    internal open fun dress(part: Component) {
        val told = toldOf(options) ?: return
        val words = word(told.word)
        when (part) {
            is ArxButtonState -> part.take(
                ArxButtonOptions(words, id + idEnds.single(), variant = Variant.Soft, tone = Tone.Neutral, size = Size.Small, onPress = tell),
            )
            is ArxHoldToConfirmState -> part.take(ArxHoldToConfirmOptions(words, id + idEnds.single(), onConfirm = tell))
        }
    }

    private fun fitPart() {
        val before = part
        val wanted = hasPart(options)
        if (wanted && before == null) part = makePart().also(::reachPart)
        if (!wanted) part = null
        val stage = stage?.takeIf { it.find(id) === this } ?: return // Its parts come there with it
        if (before != null && !wanted) stage.remove(before)
        part?.let {
            dress(it)
            if (before == null) stage.add(it, this)
        }
    }

    override fun named() {
        part?.let(::dress)
    }

    private fun reachPart(part: Component) {
        part.whyDisabled = whyDisabled
        part.enabled = enabled
    }

    override fun reachChanged() {
        part?.let(::reachPart)
    }

    @Composable
    override fun Present(options: O, modifier: Modifier, reach: Reach, values: Values, content: (@Composable () -> Unit)?) {
        super.Present(options, modifier, reach, values, if (hasPart(options)) ({ Below() }) else null)
    }

    @Composable
    private fun Below() {
        Layout(content = { part?.let { Place(it) } }) { measurables, constraints ->
            val one = measurables.firstOrNull()?.measure(Constraints(maxWidth = constraints.maxWidth))
            layout(constraints.maxWidth, one?.height ?: 0) { one?.place(if (middle) (constraints.maxWidth - one.width) / 2 else 0, 0) }
        }
    }

    // --- How it looks

    // What is below stands in the middle
    internal open val middle: Boolean get() = false

    // Without what is below: how old it is, and what the sensor can be told
    internal abstract fun body(width: Float?): Extent

    internal abstract fun paintBody(pen: Pen, box: Box)

    private var own = 0f
    private val ageHigh: Float get() = if (seconds == null) 0f else theme.small.cap + between
    private val partGap: Float get() = if (theme.tiny) 3f else theme.px(16)

    override fun contentBox(width: Float): Box {
        val size = body(if (this.width == Width.Natural) null else width)
        return Box(0f, size.h + ageHigh + partGap, min(width, size.w), 0f)
    }

    override fun measure(width: Float?): Extent {
        val size = body(width)
        own = size.h
        return Extent(size.w, size.h + ageHigh + if (contentTall > 0) partGap + contentTall else 0f)
    }

    override fun paint(pen: Pen) {
        paintBody(pen, Box(0f, 0f, wide, own))
        val seconds = seconds ?: return
        val small = theme.small
        val line = Box(0f, own + ageHigh - small.cap - 1, wide, small.cap)
        pen.text(small, capital(ageWords(seconds)), line, if (middle) Align.Center else Align.Left, on.muted)
    }

    // --- What several of them use

    internal val on: Ground get() = theme.on(behind)
    internal val filled: Float get() = theme.metrics.column.value

    // Between a line of small letters and what is above it
    internal val between: Float get() = if (theme.tiny) 3f else theme.px(14)

    // A number as large as fits, with a smaller unit after it, in the middle of the box or at its left
    internal fun Pen.number(box: Box, number: String, unit: String, color: Color, align: Align = Align.Center) {
        val t = theme
        val close = unitAfter(unit) == unit // As in 50% and 21°
        val after = if (unit.isEmpty()) 0f else t.body.width(unit) + if (t.tiny) (if (close) 1f else 3f) else t.px(if (close) 3 else 8)
        val face = listOf(t.display, t.title, t.text).firstOrNull { it.width(number) + after + 2 <= box.w && it.cap <= box.h } ?: t.small
        val room = min(face.width(number) + 2, box.w - after)
        val left = if (align == Align.Left) box.x else box.x + (box.w - room - after) / 2
        val top = box.cy - face.cap / 2
        text(face, number, Box(left, top, room, face.cap), Align.Left, color)
        // On the same baseline
        if (after > 0) text(t.body, unit, Box(left + room, top + face.cap - t.body.cap, after, t.body.cap), Align.Right, on.muted)
    }
}

/** A label with its value across from it, a picture below, and up to two notes under that. */
@Stable
public abstract class MeasuredState<O : Any> internal constructor(initial: O, plain: String) : SensedState<O>(initial, plain) {
    // Empty: it isn't known
    internal abstract val valueText: String
    internal open val valueColor: Color get() = on.text
    internal open val note: String get() = ""
    internal open val aside: String get() = ""
    internal open val title: String get() = label
    internal open val hasNotes: Boolean get() = true

    // How high it is
    internal abstract val picture: Float

    internal abstract fun Pen.picture(box: Box)

    private val head: Float get() = theme.high(Sizes.sliderHead, theme.body.cap * 1.8f)

    // Beside each other if both fit, and otherwise below each other
    private fun notes(width: Float): List<List<String>> {
        val both = listOf(if (valueText.isEmpty()) word(Word.NotKnown) else note, aside).map(::capital)
        val fit = !theme.tiny && both.sumOf { theme.small.width(it).toDouble() } + theme.metrics.gap + 2 <= width
        if (fit || !theme.tiny && both.any(String::isEmpty)) return listOf(both)
        return both.flatMap { theme.small.wrap(it, width, 2) }.map { listOf(it, "") }
    }

    private val noteLine: Float get() = theme.small.cap + if (theme.tiny) 3f else theme.px(12)

    override fun body(width: Float?): Extent {
        val wide = width ?: filled
        return Extent(wide, head + picture + if (hasNotes) notes(wide).size * noteLine else 0f)
    }

    override fun paintBody(pen: Pen, box: Box) {
        val t = theme
        val small = t.small
        val face = if (t.tiny) small else t.title
        val value = valueText.ifEmpty { UNKNOWN }
        val room = min(face.width(value) + 1, box.w * 0.7f)
        pen.text(face, value, Box(box.w - room, 0f, room, head), Align.Right, if (valueText.isEmpty()) on.muted else valueColor)
        pen.text(t.body, title, Box(0f, 0f, box.w - room - t.metrics.gap, head), Align.Left, on.text)
        pen.picture(Box(0f, head, box.w, picture))
        if (!hasNotes) return
        val first = head + picture + noteLine - small.cap - 1
        notes(box.w).forEachIndexed { i, (left, right) ->
            val line = Box(0f, first + i * noteLine, box.w, small.cap)
            pen.text(small, left, line, Align.Left, on.muted)
            pen.text(small, right, line, Align.Right, on.muted)
        }
    }

    // The zones along a line with where the value is, or a track if there are none. `share` says where a value is, from 0 to 1
    internal fun Pen.zones(box: Box, zones: List<Zone>, at: Known, tone: Tone, share: (Float) -> Float) {
        val t = theme
        val bit = t.skin.oneBit
        val high = t.px(Sizes.sensorsZonesLine)
        val thumb = t.px(Sizes.sensorsZonesValue)
        if (zones.isEmpty()) return track(Box(box.x, box.cy - high / 2, box.w, high), 0f, if (at.known) share(at.now) else 0f, on.marks[tone])
        val line = Box(box.x + thumb / 2, box.cy - high / 2, box.w - thumb, high)
        fun x(value: Float) = line.x + share(value).coerceIn(0f, 1f) * line.w
        val gap = if (t.tiny) 1f else max(1f, t.px(3))
        if (bit) rect(Box(line.x, box.cy, line.w, 1f), 0f, on.text)
        val lowest = zones.minOf { it.from }
        val highest = zones.maxOf { it.to }
        for (one in zones) {
            val from = if (one.from == lowest) line.x else x(one.from)
            val to = if (one.to == highest) line.right else x(one.to)
            if (to <= from) continue
            if (bit) { // Where one ends and the next begins
                for (end in listOf(from, to - 1)) rect(Box(end, line.y - 1, 1f, high + 2), 0f, on.text)
            } else {
                val room = max(1f, to - from - if (to < line.right) gap else 0f)
                rect(Box(from, line.y, room, high), min(t.controlRadius(high), t.px(4)), if (at.known) on.marks[one.tone] else on.dividingLine)
            }
        }
        if (!at.known) return
        val middle = x(at.now)
        disc(middle, box.cy, thumb / 2, on.color)
        disc(middle, box.cy, thumb / 2 - if (t.tiny) 1f else t.px(4), on.marks[tone])
        if (bit) circle(middle, box.cy, thumb / 2, 1f, on.text)
    }
}

/** Something round or wide, with its label and a line of words under it. On a tiny screen they are beside it. */
@Stable
public abstract class FacedState<O : Any> internal constructor(initial: O, plain: String) : SensedState<O>(initial, plain) {
    override val middle: Boolean get() = true

    // How large the app wants it. 0: as the catalogue has it
    internal abstract val faceSize: Dp

    // Square, unless it says something else
    internal open fun face(width: Float?): Extent = sized(Sizes.sensorsFace, width).let { Extent(it, it) }

    internal fun sized(plain: Measure, width: Float?): Float =
        min(if (faceSize > 0.dp) faceSize.value else theme.px(plain), width ?: Float.MAX_VALUE)

    internal abstract fun Pen.face(box: Box)

    // Lines, or empty
    internal abstract val caption: String

    private val captionLine: Float get() = theme.text.cap + theme.px(12)

    override fun body(width: Float?): Extent {
        val t = theme
        val face = face(width)
        if (t.tiny) { // Beside each other
            val wide = width ?: min(filled, face.w + 60)
            val rows = (if (label.isEmpty()) 0 else 1) + t.small.wrap(caption, wide - face.w - 4, TINY_LINES).size
            return Extent(wide, max(face.h, rows * (t.small.cap + 3)))
        }
        val wide = width ?: face.w
        val lines = max(1, t.text.wrap(caption, wide, LINES).size)
        val words = if (caption.isEmpty()) 0f else between + lines * captionLine - t.px(10)
        return Extent(wide, face.h + words + if (label.isEmpty()) 0f else between + t.small.cap)
    }

    override fun paintBody(pen: Pen, box: Box) {
        val t = theme
        val small = t.small
        val face = face(box.w)
        val name = t.caps(label)
        if (t.tiny) {
            pen.face(Box(0f, (box.h - face.h) / 2, face.w, face.h))
            val left = face.w + 4
            val names = if (label.isEmpty()) emptyList() else listOf(name)
            (names + small.wrap(caption, box.w - left, TINY_LINES)).forEachIndexed { i, line ->
                val place = Box(left, 1 + i * (small.cap + 3), box.w - left, small.cap)
                pen.text(small, line, place, Align.Left, if (i < names.size) on.muted else on.text)
            }
            return
        }
        pen.face(Box((box.w - face.w) / 2, 0f, face.w, face.h))
        var top = face.h + between
        if (label.isNotEmpty()) {
            pen.text(small, name, Box(0f, top, box.w, small.cap), Align.Center, on.muted)
            top += small.cap + between
        }
        t.text.wrap(caption, box.w, LINES).forEachIndexed { i, line ->
            pen.text(t.text, line, Box(0f, top + i * captionLine, box.w, t.text.cap), Align.Center, on.text)
        }
    }

    internal val Box.radius: Float get() = w / 2 - 1

    private companion object {
        // Two are enough for all of them, unless somebody has large letters
        const val LINES = 4
        const val TINY_LINES = 5
    }
}

// From a point of a circle to another on the same line through its middle, both by how far they are from that
internal fun Pen.spoke(box: Box, from: Float, to: Float, degrees: Float, width: Float, color: Color, roundEnds: Boolean = false): Unit = line(
    circleX(box.cx, from, degrees),
    circleY(box.cy, from, degrees),
    circleX(box.cx, to, degrees),
    circleY(box.cy, to, degrees),
    width,
    color,
    roundEnds,
)
