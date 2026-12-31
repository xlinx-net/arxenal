package net.arxenal

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import net.arxenal.math.Series
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** One value of a chart. */
@Immutable
public data class ChartPoint(
    /** What it stands for, such as a day. The first and the last are written below. */
    val label: String = "",
    /** Its value. Null, or what isn't a number: nobody knew it then, a hole. No line goes through it. With several lines it counts for nothing. */
    val value: Float? = 0f,
    /** Its id. Made from its label if left out. */
    val id: String = "",
)

/** One of several lines of an [ArxLineChart]. */
@Immutable
public data class ChartSeries(
    /** What it is, such as Outside. Left out: line 2. */
    val label: String = "",
    /** One for each point, the oldest first. Null, or one that isn't there, is a hole. */
    val values: List<Float?> = emptyList(),
    /** Its colour. Null: by its place among them, as the parts of an [ArxDonut] have theirs. */
    val tone: Tone? = null,
    /** How exact its values are written. 0: as the chart's. */
    val step: Float = 0f,
    /** Written after its values. Left out: that of the chart. */
    val unit: String = "",
    /** The smallest step of its values: see [ArxLineChartOptions.leastStep]. Null: that of the chart. Of several on one scale the largest counts. */
    val leastStep: Float? = null,
)

// What a line shows in words: how many somebody knew, between what, the last one, and how many nobody knew
internal fun Component.summaryOf(label: String, values: List<Float?>, step: Float, unit: String): String {
    val all = Series.summaryOf(values)
    fun text(value: Float) = numberText(value, step, unit)
    val says = if (all.count == 0) {
        word(if (all.holes > 0) Word.NotKnown else Word.NoPoints)
    } else { // The last one that somebody knew isn't how it is now
        val last = if (all.endsInAHole && all.count > 1) word(Word.NotKnown) else text(all.last)
        joined(word(Word.Points, "${all.count}", text(all.low), text(all.high), last), if (all.holes > 0) word(Word.PointsUnknown, "${all.holes}") else "")
    }
    return if (label.isEmpty()) says else word(Word.LabelAndValue, label, says)
}

private val Theme.chartHead: Float get() = high(Sizes.sliderHead, text.cap * 1.8f)

// A label, and across from it a value
private fun Pen.chartHead(label: String, value: String, width: Float, behind: Color, ink: Color, pad: Float = 0f) {
    val t = theme
    val high = t.chartHead
    val words = min(t.body.width(value) + 1, width * 0.7f)
    text(t.body, value, Box(width - pad - words, 0f, words, high), Align.Right, ink)
    text(t.body, label, Box(pad, 0f, width - 2 * pad - words - t.metrics.gap, high), Align.Left, t.on(behind).text)
}

// --- Charts -----------------------------------------------------------------------------------------------------------

/**
 * What charts share. A press of the dial holds one, and turning goes from point to point, whose value stands across from the label. To
 * others it is a list of its points. It is on the last one until somebody goes elsewhere, and then stays on that by its id. A hole is a point as any
 * other: it can be gone to, and says that nobody knew it.
 */
@Stable
public abstract class ChartState<O : Any> internal constructor(initial: O, point: Int) : ComponentState<O>(initial), ArxReads {
    private var all by mutableStateOf(emptyList<ChartPoint>())
    private var at by mutableIntStateOf(point)

    // Somebody went to it. Otherwise it is on whichever is the last
    private var moved = point >= 0

    // What it was on before the activity was made again
    private var kept: String? = null

    // What the options of both have
    internal class Drawing(
        val points: List<ChartPoint>,
        val point: Int,
        val min: Float,
        val max: Float,
        val step: Float,
        val unit: String,
        val tone: Tone,
        val height: Dp,
        val bars: Boolean,
        val told: ((Int) -> Unit)?,
        val series: List<ChartSeries> = emptyList(),
        val leastStep: Float? = null,
        val ownScales: Boolean = false,
    )

    internal abstract fun lookOf(options: O): Drawing

    internal val look: Drawing get() = lookOf(options)

    /** What it shows, with the ids that were made. */
    public val points: List<ChartPoint> get() = all

    /** The index of the point that it is on, or -1 without any. */
    public val point: Int get() = if (all.isEmpty()) -1 else at.coerceIn(0, all.lastIndex)

    // Several lines. The points only say what the values of each stand for then
    internal var several: List<ChartSeries> by mutableStateOf(emptyList())
        private set

    // The numbers of the lines: one, if there aren't several
    internal val lines: IntRange get() = 0..max(0, several.lastIndex)

    // As many as there are points
    internal fun valuesOf(line: Int): List<Float?> {
        val own = several.getOrNull(line)?.values
        return if (own == null) all.map { it.value.orUnknown() } else List(all.size) { own.getOrNull(it).orUnknown() }
    }

    private fun stepOf(line: Int): Float = several.getOrNull(line)?.step?.takeIf { it > 0 } ?: look.step

    private fun unitOf(line: Int): String = several.getOrNull(line)?.unit.orEmpty().ifEmpty { look.unit }

    private fun titleOf(line: Int): String = several[line].label.ifEmpty { word(Word.LineN, "${line + 1}") }

    override val reads: String
        get() {
            if (several.isEmpty()) return summaryOf(label, valuesOf(0), look.step, look.unit)
            val says = sentences(lines.map { summaryOf(titleOf(it), valuesOf(it), stepOf(it), unitOf(it)) })
            return if (label.isEmpty()) says else word(Word.LabelAndValue, label, says)
        }

    // Both at once, as one goes with the other
    internal fun show(series: List<ChartSeries>, points: List<ChartPoint>) {
        several = series.map { it.copy(values = it.values.toList()) }
        setPoints(points)
    }

    /**
     * Changes the points. It stays on its own by the id. If that is gone it stays at the number, and its context gets another key.
     * Doesn't call back.
     */
    public fun setPoints(points: List<ChartPoint>) {
        val wasEmpty = all.isEmpty()
        val before = all.getOrNull(at)?.id
        // As many as the longest line has values
        val points = points + List(max(0, (several.maxOfOrNull { it.values.size } ?: 0) - points.size)) { ChartPoint() }
        val ids = unique(points.map { it.id.ifEmpty { idOf(it.label) } })
        all = points.mapIndexed { i, one -> one.copy(id = ids[i]) }
        val last = all.lastIndex
        if (wasEmpty) { // What was said before there was anything counts now
            if (last < 0) return changed()
            kept?.let(ids::indexOf)?.let { if (it >= 0) at = it }
            kept = null
            moved = moved && at in 0 until last
            at = if (moved) at else last
            return changed()
        }
        val same = ids.indexOf(before)
        val gone = moved && same < 0 && last >= 0
        at = if (!moved) last else if (same >= 0) same else min(at, last)
        moved = moved && at < last
        changed()
        if (gone) stage?.renew(this)
    }

    /** Goes to a point from code. One that isn't there is the last. Doesn't call back. */
    public fun show(point: Int) {
        if (waits { show(point) }) return
        place(point)
    }

    private fun place(point: Int) {
        if (all.isEmpty()) { // Once there are any it counts
            at = point
            moved = point >= 0
            return
        }
        val to = if (point in all.indices) point else all.lastIndex
        moved = to < all.lastIndex
        if (to == this.point) return
        at = to
        changed()
    }

    // What a person did
    private fun go(point: Int) {
        if (point == this.point) return
        place(point)
        outdated()
        look.told?.invoke(point)
    }

    override fun accept(last: O?, now: O) {
        val to = lookOf(now)
        val from = last?.let(::lookOf)
        if (from == null || from.points != to.points || from.series != to.series) show(to.series, to.points)
    }

    override fun sayingOf(options: O): Any? = lookOf(options).point

    // -1 is the last, whichever that is
    override fun assign(now: O, first: Boolean): Unit = show(lookOf(now).point)

    override fun save(): Any? = if (moved) arrayListOf(at, all.getOrNull(at)?.id ?: kept) else arrayListOf(-1, null)

    override fun restore(saved: Any) {
        val (index, id) = (saved as? List<*>)?.takeIf { it.size == 2 } ?: return
        at = index as? Int ?: return
        kept = id as? String
        moved = at >= 0
    }

    // --- The dial, and others

    override val stops: Int get() = if (all.isEmpty()) 0 else 1
    override val holds: Boolean get() = true

    override fun turned(steps: Int) {
        if (all.isNotEmpty()) go(point.plus(steps, all.lastIndex))
    }

    private fun text(line: Int, value: Float?): String = if (value == null) UNKNOWN else numberText(value, stepOf(line), unitOf(line))

    private fun calledAt(index: Int): String = all[index].label.ifEmpty { word(Word.PointN, "${index + 1}") }

    // "Mon: 12", or with the value of each line. On the screen what isn't known is two hyphens, and to who hears it a word
    private fun wordsOf(index: Int, read: Boolean): String {
        val each = lines.map { line ->
            val value = valuesOf(line)[index]
            val says = if (value == null && read) word(Word.NotKnown) else text(line, value)
            if (several.isEmpty()) says else word(Word.NameAndValue, titleOf(line), says)
        }
        return word(Word.LabelAndValue, calledAt(index), joined(each))
    }

    override fun describe(): List<Affordance> = listOf(
        about(Kind.List).window(all.size, point) { range -> range.map { Item(all[it].id, wordsOf(it, true)) } }.copy(label = reads),
    )

    override fun perform(id: String, operation: Operation): Outcome {
        when (operation) {
            is Operation.Move -> if (all.isEmpty()) return Outcome.NoEffect else turned(operation.by)
            is Operation.Focus -> if (operation.index in all.indices) go(operation.index) else return Outcome.BadArguments
            is Operation.Select -> {
                if (all.isEmpty()) return Outcome.NoEffect
                if (operation.option.isEmpty()) return Outcome.Done // It is on that already
                val to = all.indexOfFirst { it.id == operation.option }
                if (to < 0) return Outcome.UnknownOption
                go(to)
            }
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }

    // The whole of it, and then its points one by one
    override fun voice(): Voice = if (all.isEmpty()) {
        Voice(reads, Part.Image, enabled = enabled)
    } else {
        Voice(
            reads,
            state = wordsOf(point, true),
            range = Affordance("", kind = Kind.Range, value = point.toFloat(), max = all.lastIndex.toFloat()),
            enabled = enabled,
            put = { go(it.roundToInt()) },
        )
    }

    // --- How it looks

    private val pad: Float get() = if (theme.tiny) 0f else theme.px(8) // The mark around it has round corners
    private val picture: Float get() = look.height.value.let { if (it > 0) it else theme.px(Sizes.chartPicture) }

    override fun measure(width: Float?): Extent {
        val t = theme
        val below = if (!t.tiny && all.any { it.label.isNotEmpty() }) t.small.cap + t.px(20) else 0f
        return Extent(width ?: t.metrics.column.value, t.chartHead + picture + below + legend)
    }

    private val legendRow: Float get() = theme.small.cap + if (theme.tiny) 3f else theme.px(16)
    private val legend: Float get() = if (several.isEmpty()) 0f else several.size * legendRow + if (theme.tiny) 3f else theme.px(12)

    override fun stopRadius(stop: Int): Float = if (theme.tiny) 0f else min(theme.cardRadius, theme.px(16))

    // Each line has a scale of its own. No number is true for all of them then
    internal val apart: Boolean get() = look.ownScales && several.size > 1

    // Of all lines, or of this one if each has its own
    internal fun scaleOf(line: Int): Series.Scale {
        val look = look
        if (look.max > look.min && look.min.isFinite() && look.max.isFinite()) return Series.Scale(look.min, look.max, (look.max - look.min) / 2)
        val on = if (apart) line..line else lines
        val values = on.flatMap(::valuesOf)
        val least = on.maxOf { (several.getOrNull(it)?.leastStep ?: look.leastStep).orUnknown() ?: 0f }
        val span = Series.spanOf(values, least)
        return Series.scaleOf(if (span == null) values else values + span.low + span.high, look.bars, 3)
    }

    // Without the numbers at its left and the words below
    private fun plot(scale: Series.Scale): Box {
        val t = theme
        if (t.tiny) return Box(1f, t.chartHead, wide - 2, tall - t.chartHead - legend)
        val left = if (apart) pad else listOf(scale.low, scale.high).maxOf { t.small.width(numberText(it, scale.step)) } + t.px(12) + pad
        val above = t.small.cap / 2 + t.px(2)
        return Box(left, t.chartHead + above, wide - left - pad, picture - 2 * above)
    }

    // The middle of a point
    internal fun xOf(box: Box, index: Int): Float {
        if (look.bars) return box.x + box.w * (2 * index + 1) / max(2, 2 * all.size)
        val inset = if (theme.tiny) 1f else theme.px(8)
        return if (all.size < 2) box.cx else box.x + inset + (box.w - 2 * inset) * index / all.lastIndex
    }

    internal fun yOf(box: Box, scale: Series.Scale, value: Float): Float = box.bottom - Series.shareOf(value, scale.low, scale.high) * box.h

    internal abstract fun paintPoints(pen: Pen, box: Box, scale: Series.Scale)

    override fun paint(pen: Pen) {
        val t = theme
        val on = t.on(behind)
        val now = all.getOrNull(point)
        val value = when {
            now == null -> word(Word.NoPoints)
            several.isNotEmpty() -> calledAt(point) // The values are below, each with its line
            now.label.isEmpty() || t.tiny -> text(0, now.value.orUnknown())
            else -> wordsOf(point, false)
        }
        pen.chartHead(label, value, wide, behind, if (now == null) on.muted else if (held) on.words.primary else on.text, pad)
        if (several.isNotEmpty()) pen.legend()
        if (now == null) return
        val scale = scaleOf(0)
        val box = plot(scale)
        if (!t.tiny) {
            val lines = if (scale.step > 0) ((scale.high - scale.low) / scale.step).roundToInt().coerceAtMost(10) else 0
            for (i in 0..lines) {
                val at = scale.low + scale.step * i
                val y = yOf(box, scale, at)
                if (apart && i > 0 && i < lines) continue // Only where all of them end
                pen.rect(Box(box.x, y - 0.5f, box.w, 1f), 0f, on.dividingLine)
                if (apart) continue
                val place = Box(0f, y - t.small.cap / 2, box.x - t.px(10), t.small.cap)
                pen.text(t.small, numberText(at, scale.step), place, Align.Right, on.muted)
            }
            // The first and the last, and the one that it is on if there is room for it between them
            val below = tall - legend - t.small.cap - t.px(6)
            val taken = mutableListOf<Box>()
            for (i in listOf(point, 0, all.lastIndex)) {
                val words = t.small.width(all[i].label) + 1
                val x = (xOf(box, i) - words / 2).coerceIn(pad, max(pad, wide - pad - words))
                val place = Box(x, below, words, t.small.cap)
                if (taken.any { place.x < it.right + t.px(10) && it.x < place.right + t.px(10) }) continue
                pen.text(t.small, all[i].label, place, Align.Center, if (i == point) on.text else on.muted)
                taken += place
            }
        }
        paintPoints(pen, box, scale)
    }

    // By its place among them, or as the app says
    internal fun colorOf(line: Int): Color {
        val on = theme.on(behind)
        val one = several.getOrNull(line) ?: return on.marks[look.tone]
        return one.tone?.let { on.marks[it] } ?: on.shares[line % on.shares.size]
    }

    internal fun strokeOf(line: Int): Series.Stroke = Series.strokes[line % Series.strokes.size]

    internal val lineWidth: Float get() = if (theme.tiny) 1f else theme.px(4)

    internal fun Pen.stroke(line: Int, points: List<Pair<Float, Float>>) {
        val stroke = strokeOf(line)
        way(points, lineWidth, colorOf(line), if (theme.tiny) stroke.tiny.map(Int::toFloat) else stroke.lengths.map { theme.px(it) })
    }

    // What each line is, how it is drawn, and its value at the point that it is on
    private fun Pen.legend() {
        val t = theme
        val on = t.on(behind)
        val small = t.small
        val sample = if (t.tiny) 13f else t.px(56)
        val gap = if (t.tiny) 3f else t.px(12)
        for (line in lines) {
            val top = tall - (several.size - line) * legendRow
            val y = top + legendRow / 2
            stroke(line, listOf(pad to y, pad + sample to y))
            dot(strokeOf(line).dot, pad + sample / 2, y, if (t.tiny) 1f else t.px(6), colorOf(line), behind)
            val value = if (point < 0) "" else text(line, valuesOf(line)[point])
            val room = min(small.width(value) + 1, wide / 2)
            val left = pad + sample + gap
            text(small, value, Box(wide - pad - room, top, room, legendRow), Align.Right, on.text)
            text(small, titleOf(line), Box(left, top, wide - pad - room - gap - left, legendRow), Align.Left, on.muted)
        }
    }

    // --- A finger

    private fun goTo(x: Float) {
        val box = plot(scaleOf(0))
        val first = xOf(box, 0)
        go(Series.nearest((x - first) / max(1f, xOf(box, all.lastIndex) - first), all.size))
    }

    override fun touch(touch: Touch): Boolean {
        if (touch.phase != Touch.Phase.Drag || all.isEmpty() || !touch.across) return false
        if (takeDial()) {
            fingerHas()
            goTo(touch.x)
        }
        return true
    }

    override fun tapped(x: Float, y: Float) {
        if (all.isNotEmpty()) reach(0) { goTo(x) }
    }
}

/** What an app can do with an [ArxLineChart] after it was made. */
@Stable
public class ArxLineChartState(point: Int = -1) : ChartState<ArxLineChartOptions>(ArxLineChartOptions(), point) {
    override val name: String get() = "line_chart"
    override val wantedId: String get() = options.id
    override val width: Width get() = options.width

    override fun labelOf(options: ArxLineChartOptions): String = options.label

    override fun lookOf(options: ArxLineChartOptions): Drawing =
        options.run { Drawing(points, point, min, max, step, unit, tone, height, false, onChange, series, leastStep, ownScales) }

    /** Its lines, if there are several. */
    public val series: List<ChartSeries> get() = several

    /**
     * Other lines and points at once, as one goes with the other. There are as many points as the longest line has values, and those that aren't given
     * have no label. Doesn't call back.
     */
    public fun setSeries(series: List<ChartSeries>, points: List<ChartPoint> = emptyList()): Unit = show(series, points)

    override fun paintPoints(pen: Pen, box: Box, scale: Series.Scale) {
        val t = theme
        val on = t.on(behind)
        for (line in lines) {
            val own = if (apart) scaleOf(line) else scale
            val values = valuesOf(line)
            // From one hole to the next, and never through one. What stands alone between two is a dot
            for (piece in Series.piecesOf(values)) {
                val way = piece.map { xOf(box, it) to yOf(box, own, values[it] ?: 0f) }
                if (options.filled && several.isEmpty() && !t.skin.oneBit) pen.below(way, box.bottom, on.areas[options.tone])
                if (way.size > 1) pen.stroke(line, way) else pen.dot(strokeOf(line).dot, way[0].first, way[0].second, max(1f, lineWidth * 0.75f), colorOf(line), behind)
            }
        }
        val x = xOf(box, point)
        val dot = if (t.tiny) 1f else t.px(8)
        if (held || !t.tiny) {
            val thick = if (t.tiny) 1f else max(1f, t.px(2))
            pen.rect(Box(x - thick / 2, box.y, thick, box.h), 0f, if (held) t.colors.focus else on.dividingLine)
        }
        for (line in lines) {
            val y = yOf(box, if (apart) scaleOf(line) else scale, valuesOf(line)[point] ?: continue)
            pen.disc(x, y, dot + if (t.tiny) 0f else t.px(3), behind)
            pen.dot(strokeOf(line).dot, x, y, dot, colorOf(line), behind)
        }
    }
}

/** What an app can do with an [ArxBarChart] after it was made. */
@Stable
public class ArxBarChartState(point: Int = -1) : ChartState<ArxBarChartOptions>(ArxBarChartOptions(), point) {
    override val name: String get() = "bar_chart"
    override val wantedId: String get() = options.id
    override val width: Width get() = options.width

    override fun labelOf(options: ArxBarChartOptions): String = options.label

    override fun lookOf(options: ArxBarChartOptions): Drawing = options.run { Drawing(points, point, min, max, step, unit, tone, height, true, onChange) }

    override fun paintPoints(pen: Pen, box: Box, scale: Series.Scale) {
        val t = theme
        val on = t.on(behind)
        val each = box.w / points.size
        val gap = if (each < 2) 0f else max(1f, each / 4)
        val zero = yOf(box, scale, 0f)
        points.forEachIndexed { i, one ->
            val y = yOf(box, scale, one.value.orUnknown() ?: return@forEachIndexed)
            val high = max(abs(zero - y), if (t.tiny) 1f else t.px(2))
            val bar = Box(box.x + each * i + gap / 2, if (y > zero) zero else zero - high, max(1f, each - gap), high)
            val here = i == point
            if (t.skin.oneBit && !here && bar.w > 2 && bar.h > 2) {
                pen.frame(bar, 0f, on.marks[options.tone], 1f)
            } else {
                pen.rect(bar, min(t.controlRadius(bar.w), t.px(6)), if (here) on.marks[options.tone] else on.pastBars[options.tone])
            }
        }
    }
}

// --- Level meter ------------------------------------------------------------------------------------------------------

// Where a value is on its scale, for a screen reader
private fun scaleOf(value: Float, min: Float, max: Float) =
    Affordance("", kind = Kind.Range, value = value.coerceIn(min, max(min, max)), min = min, max = max(min, max), step = 0f)

/** What an app can do with an [ArxLevelMeter] after it was made. It remembers nothing: what the peak is, is for the app to say. */
@Stable
public class ArxLevelMeterState : ComponentState<ArxLevelMeterOptions>(ArxLevelMeterOptions()), ArxReads {
    private var at by mutableFloatStateOf(0f)
    private var most by mutableStateOf<Float?>(null)
    private val way = Tween(this, 0f)

    /** The value. */
    public val value: Float get() = at

    /** Goes to another value, and another peak. Null: there is none. */
    public fun set(value: Float, peak: Float? = null) {
        at = value
        most = peak
        way.go(shareOf(value), theme.quick)
    }

    override val name: String get() = "level_meter"
    override val width: Width get() = options.width

    override fun meant(options: ArxLevelMeterOptions): ArxLevelMeterOptions = options.run { copy(min = min.or(0f), max = max.or(100f), step = step.or(1f)) }

    override fun labelOf(options: ArxLevelMeterOptions): String = options.label

    override fun accept(last: ArxLevelMeterOptions?, now: ArxLevelMeterOptions) {
        if (last == null || last.value != now.value || last.peak != now.peak) set(now.value, now.peak)
        if (last == null || last.min != now.min || last.max != now.max) way.jump(shareOf(at))
    }

    private fun shareOf(value: Float) = Series.shareOf(value, options.min, options.max)

    // One that isn't more than the value says nothing
    private val peak: Float? get() = most.orUnknown()?.takeIf { !(it <= at) }

    private fun text(value: Float) = numberText(value, options.step, options.unit)

    override val reads: String
        get() = joined(
            if (label.isEmpty()) text(at) else word(Word.LabelAndValue, label, text(at)),
            peak?.let { word(Word.Peak, text(it)) }.orEmpty(),
        )

    override fun voice(): Voice = Voice(reads, range = scaleOf(at, options.min, options.max))

    private fun toneAt(value: Float): Tone = options.bands.run { find { value <= it.to } ?: lastOrNull() }?.tone ?: options.tone

    override fun measure(width: Float?): Extent =
        Extent(width ?: theme.metrics.column.value, theme.chartHead + if (theme.tiny) 9f else theme.px(30))

    override fun paint(pen: Pen) {
        val t = theme
        val on = t.on(behind)
        val top = t.chartHead
        val high = t.px(Sizes.levelMeterHeight)
        pen.chartHead(label, text(at), wide, behind, on.text)
        val box = Box(0f, top + (tall - top - high) / 2, wide, high)
        pen.track(box, 0f, way.now, on.marks[toneAt(at)])
        val most = peak ?: return
        val thick = if (t.tiny) 1f else t.px(4)
        val more = if (t.tiny) 1f else t.px(5)
        val x = (shareOf(most) * box.w - thick).coerceIn(0f, box.w - thick)
        pen.rect(Box(x, box.y - more, thick, box.h + 2 * more), thick / 2, on.marks[toneAt(most)])
    }
}

// --- Range bar --------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxRangeBar] after it was made. */
@Stable
public class ArxRangeBarState : ComponentState<ArxRangeBarOptions>(ArxRangeBarOptions()), ArxReads {
    private var at by mutableFloatStateOf(0f)
    private val way = Tween(this, 0f)

    /** The value. */
    public val value: Float get() = at

    /** Whether it is within what is usual, both ends included. */
    public val isInside: Boolean get() = at >= options.low && at <= options.high

    /** Goes to another value. */
    public fun set(value: Float) {
        at = value
        way.go(shareOf(value), theme.normal)
    }

    override val name: String get() = "range_bar"
    override val width: Width get() = options.width

    override fun meant(options: ArxRangeBarOptions): ArxRangeBarOptions = options.run { copy(low = low.or(25f), high = high.or(75f), min = min.or(0f), max = max.or(100f), step = step.or(1f)) }

    override fun labelOf(options: ArxRangeBarOptions): String = options.label

    override fun accept(last: ArxRangeBarOptions?, now: ArxRangeBarOptions) {
        if (last?.value != now.value) set(now.value)
        if (last == null || last.min != now.min || last.max != now.max) way.jump(shareOf(at))
    }

    private fun shareOf(value: Float) = Series.shareOf(value, options.min, options.max)

    private fun text(value: Float) = numberText(value, options.step, options.unit)

    // That it is beside what is usual is said in words as well, as its colour isn't for everybody
    override val reads: String
        get() {
            val says = when {
                isInside -> word(Word.Between, text(at), text(options.low), text(options.high))
                at < options.low -> word(Word.Below, text(at), text(options.low))
                else -> word(Word.Above, text(at), text(options.high))
            }
            return if (label.isEmpty()) says else word(Word.LabelAndValue, label, says)
        }

    override fun voice(): Voice = Voice(reads, range = scaleOf(at, options.min, options.max))

    override fun measure(width: Float?): Extent =
        Extent(width ?: theme.metrics.column.value, theme.chartHead + if (theme.tiny) 9f else theme.px(34) + theme.small.cap)

    override fun paint(pen: Pen) {
        val t = theme
        val on = t.on(behind)
        val one = t.skin.oneBit
        val high = t.px(Sizes.rangeBarHeight)
        val thumb = t.px(Sizes.rangeBarValue)
        val middle = t.chartHead + if (t.tiny) 5f else thumb / 2 + t.px(1)
        val tone = if (isInside) options.tone else options.outside
        pen.chartHead(label, text(at), wide, behind, if (isInside) on.text else on.words[tone])
        val box = Box(thumb / 2, middle - high / 2, wide - thumb, high)
        fun x(share: Float) = box.x + share * box.w
        val radius = t.controlRadius(high)
        val low = x(shareOf(options.low))
        val end = x(shareOf(options.high))
        if (one) pen.rect(Box(box.x, middle - 0.5f, box.w, 1f), 0f, on.text) else pen.rect(box, radius, t.skin.trackEmpty)
        pen.rect(Box(low, box.y, max(1f, end - low), high), radius, on.marks[options.tone])
        val here = x(way.now)
        pen.disc(here, middle, thumb / 2, behind)
        pen.disc(here, middle, thumb / 2 - if (t.tiny) 1f else t.px(4), on.marks[tone])
        if (one) pen.circle(here, middle, thumb / 2, 1f, on.text)
        if (t.tiny) return
        // The two ends of what is usual, below them
        val face = t.small
        val below = tall - face.cap - 1
        val from = numberText(options.low, options.step)
        val to = numberText(options.high, options.step)
        val a = face.width(from) + 1
        val b = face.width(to) + 1
        val first = (low - a / 2).coerceIn(0f, max(0f, wide - a))
        val second = (end - b / 2).coerceIn(0f, max(0f, wide - b))
        if (second > first + a + t.px(8)) {
            pen.text(face, from, Box(first, below, a, face.cap), Align.Left, on.muted)
            pen.text(face, to, Box(second, below, b, face.cap), Align.Left, on.muted)
        } else { // They are too near to each other
            val both = word(Word.LowToHigh, from, to)
            val room = min(wide, face.width(both) + 1)
            pen.text(face, both, Box(((low + end - room) / 2).coerceIn(0f, wide - room), below, room, face.cap), Align.Left, on.muted)
        }
    }
}
