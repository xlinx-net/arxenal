package net.arxenal

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlin.math.max
import kotlin.math.min

/** A part of a whole, in an [ArxDonut] or an [ArxUsageBar]. */
@Immutable
public data class Share(
    /** What it is. */
    val label: String = "",
    /** How much. Less than 0 is 0. */
    val value: Float = 0f,
    /** Its id. Made from the label if left out. */
    val id: String = "",
) {
    // What isn't a number, or less than nothing, has no part of it
    internal val part: Float get() = if (value.isFinite()) max(0f, value) else 0f
}

/** How a whole is divided. */
@Stable
public abstract class SharesState<O : Any> internal constructor(initial: O, private val plain: String) : ComponentState<O>(initial), ArxReads {
    private var all by mutableStateOf(emptyList<Share>())

    /** Its parts, with the ids that were made. */
    public val shares: List<Share> get() = all

    /** Other parts. */
    public fun setShares(shares: List<Share>) {
        val ids = unique(shares.map { it.id.ifEmpty { idOf(it.label) } })
        all = shares.mapIndexed { i, one -> one.copy(id = ids[i]) }
    }

    internal abstract val total: Float
    internal abstract val step: Float
    internal abstract val unit: String
    internal abstract val legend: Boolean

    override val wantedId: String get() = idOr("", label, plain)

    internal val sum: Float get() = all.map(Share::part).sum()
    internal val whole: Float get() = if (total.isFinite()) max(sum, total) else sum

    internal fun text(value: Float) = numberText(value, step, unit)

    private fun percent(value: Float) = numberText(if (whole > 0) value / whole * 100 else 0f, 1f, PERCENT)

    override val reads: String
        get() {
            val says = joined(all.flatMap { listOf(word(Word.NameAndValue, it.label, text(it.part)), percent(it.part)) }).ifEmpty { word(Word.NoPoints) }
            return if (label.isEmpty()) says else word(Word.LabelAndValue, label, says)
        }

    // The legend says it as well, whether it is drawn or not
    override fun voice(): Voice = Voice(reads, Part.Image)

    // --- How it looks

    internal val on: Ground get() = theme.on(behind)

    internal fun color(index: Int): Color = on.shares.let { it[index % it.size] }

    internal open val head: Float get() = 0f

    internal abstract fun picture(width: Float): Float

    internal abstract fun Pen.picture(box: Box)

    private val gap: Float get() = if (theme.tiny) 3f else theme.px(16)
    private val row: Float get() = theme.small.cap + if (theme.tiny) 3f else theme.px(16)

    override fun measure(width: Float?): Extent {
        val column = theme.metrics.column.value
        val wide = width ?: if (legend) column else min(column, narrowest)
        return Extent(wide, head + picture(wide) + if (legend && all.isNotEmpty()) gap + all.size * row else 0f)
    }

    // Without anything beside it
    internal open val narrowest: Float get() = theme.metrics.column.value

    override fun paint(pen: Pen) {
        val t = theme
        val high = picture(wide)
        pen.picture(Box(0f, head, wide, high))
        if (!legend) return
        val small = t.small
        val mark = if (t.tiny) 5f else t.px(14)
        val last = if (t.tiny) 0f else small.width(percent(whole)) + t.px(14)
        all.forEachIndexed { i, one ->
            val top = head + high + gap + i * row
            val box = Box(0f, top + (row - mark) / 2, mark, mark)
            if (t.skin.oneBit && i % 2 == 1) pen.frame(box, 0f, on.text, 1f) else pen.rect(box, t.controlRadius(mark), color(i))
            val value = text(one.part)
            val room = min(small.width(value) + 1, wide / 2)
            val left = mark + if (t.tiny) 3f else t.px(10)
            pen.text(small, percent(one.part), Box(wide - last, top, last, row), Align.Right, on.muted)
            pen.text(small, value, Box(wide - last - room, top, room, row), Align.Right, on.text)
            pen.text(small, one.label, Box(left, top, wide - last - room - left - if (t.tiny) 2f else t.px(10), row), Align.Left, on.text)
        }
    }

    private companion object {
    }
}

// --- Donut ------------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxDonut] after it was made. */
@Stable
public class ArxDonutState : SharesState<ArxDonutOptions>(ArxDonutOptions(), "donut") {
    override val name: String get() = "donut"
    override val width: Width get() = options.width
    override val total: Float get() = options.total
    override val step: Float get() = options.step
    override val unit: String get() = options.unit
    override val legend: Boolean get() = options.legend

    override fun labelOf(options: ArxDonutOptions): String = options.label

    override fun accept(last: ArxDonutOptions?, now: ArxDonutOptions) {
        if (last?.shares != now.shares) setShares(now.shares)
    }

    override val narrowest: Float get() = size.value.let { if (it > 0) it else theme.px(Sizes.sharesRing) }
    private val size: Dp get() = options.size.coerceAtLeast(0.dp)

    override fun picture(width: Float): Float = min(narrowest, width)

    override fun Pen.picture(box: Box) {
        val t = theme
        val tiny = t.tiny
        val bit = t.skin.oneBit
        val radius = box.h / 2 - 1
        val width = max(3f, box.h * 0.13f)
        if (bit) {
            circle(box.cx, box.cy, radius, 1f, on.text)
            circle(box.cx, box.cy, radius - width + 1, 1f, on.text)
        } else {
            arc(box.cx, box.cy, radius, width, 0f, 360f, t.skin.trackEmpty, false)
        }
        var from = 0f
        if (whole > 0) shares.forEachIndexed { i, one ->
            val sweep = one.part / whole * 360
            val gap = if (sweep < 360) min(if (tiny) 6f else 2f, sweep / 2) else 0f
            // With one bit every other part is left empty between its edges
            if (sweep > 0 && (!bit || i % 2 == 0)) arc(box.cx, box.cy, radius, width, from, from + sweep - gap, color(i), false)
            from += sweep
            if (bit && sweep > 0) spoke(box, radius, radius - width, from, 1f, on.text)
        }
        val room = (radius - width) * 1.7f
        val words = text(sum).takeIf { t.small.width(it) <= room } ?: numberText(sum, step) // The legend has the unit
        val face = (if (tiny) emptyList() else listOf(t.title, t.text)).firstOrNull { it.width(words) <= room } ?: t.small
        val named = label.isNotEmpty() && !tiny && box.h >= t.px(130)
        val gap = t.px(12)
        val high = face.cap + if (named) gap + t.small.cap else 0f
        val top = box.cy - high / 2
        text(face, words, Box(box.cx - room / 2, top, room, face.cap), Align.Center, on.text)
        if (named) this.whole(t.small, t.caps(label), Box(box.cx - room * 0.45f, top + face.cap + gap, room * 0.9f, t.small.cap), Align.Center, on.muted)
    }
}

// --- What is used -----------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxUsageBar] after it was made. */
@Stable
public class ArxUsageBarState : SharesState<ArxUsageBarOptions>(ArxUsageBarOptions(), "usage-bar") {
    override val name: String get() = "usage_bar"
    override val width: Width get() = options.width
    override val total: Float get() = options.total
    override val step: Float get() = options.step
    override val unit: String get() = options.unit
    override val legend: Boolean get() = options.legend

    override fun labelOf(options: ArxUsageBarOptions): String = options.label

    override fun accept(last: ArxUsageBarOptions?, now: ArxUsageBarOptions) {
        if (last?.shares != now.shares) setShares(now.shares)
    }

    override val head: Float get() = if (label.isEmpty()) 0f else theme.high(Sizes.sliderHead, theme.body.cap * 1.8f)

    override fun picture(width: Float): Float = theme.px(Sizes.sharesBar)

    override fun Pen.picture(box: Box) {
        val t = theme
        val bit = t.skin.oneBit
        if (head > 0) {
            val words = if (total > sum) word(Word.AmountOf, numberText(sum, step), text(total)) else text(sum)
            val room = min(t.body.width(words) + 1, box.w * 0.7f)
            text(t.body, words, Box(box.w - room, 0f, room, head), Align.Right, on.text)
            text(t.body, label, Box(0f, 0f, box.w - room - t.metrics.gap, head), Align.Left, on.text)
        }
        val radius = min(t.controlRadius(box.h), t.px(8))
        if (bit) frame(box, 0f, on.text, 1f) else rect(box, radius, t.skin.trackEmpty)
        if (whole <= 0) return
        var from = 0f
        shares.forEachIndexed { i, one ->
            val a = from / whole * box.w
            from += one.part
            val b = from / whole * box.w
            if (b <= a) return@forEachIndexed
            if (bit && i % 2 == 1) return@forEachIndexed rect(Box(b - 1, box.y, 1f, box.h), 0f, on.text)
            val gap = if (b < box.w) (if (t.tiny) 1f else t.px(3)) else 0f
            rect(Box(a, box.y, max(1f, b - a - gap), box.h), min(radius, t.px(4)), color(i))
        }
    }
}

// --- A dot with a word ------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxStatusDot] after it was made. */
@Stable
public class ArxStatusDotState : ComponentState<ArxStatusDotOptions>(ArxStatusDotOptions()), ArxReads {
    /** What it means. */
    public var text: String by mutableStateOf("")
        private set

    /** Its colour. */
    public var tone: Tone by mutableStateOf(Tone.Success)
        private set

    /** Only its edge is drawn, for what is off or isn't known. */
    public var hollow: Boolean by mutableStateOf(false)
        private set

    /** Something else. */
    public fun set(text: String, tone: Tone, hollow: Boolean = false) {
        this.text = text
        this.tone = tone
        this.hollow = hollow
    }

    override val name: String get() = "status_dot"
    override val wantedId: String get() = "status"

    override fun accept(last: ArxStatusDotOptions?, now: ArxStatusDotOptions) {
        if (last?.text != now.text || last.tone != now.tone || last.hollow != now.hollow) set(now.text, now.tone, now.hollow)
    }

    override val reads: String get() = text

    override fun voice(): Voice = Voice(reads)

    private val dot: Float get() = theme.px(Sizes.statusDotDot)
    private val gap: Float get() = if (theme.tiny) 3f else theme.px(10)

    override fun measure(width: Float?): Extent {
        val words = if (text.isEmpty()) 0f else gap + theme.body.width(text) + 1
        return Extent(min(dot + words, theme.metrics.column.value), max(dot, theme.body.cap) + 2)
    }

    override fun paint(pen: Pen) {
        val on = theme.on(behind)
        val radius = dot / 2
        if (hollow) {
            pen.circle(radius, tall / 2, radius, if (theme.tiny) 1f else theme.px(3), on.marks[tone])
        } else {
            pen.disc(radius, tall / 2, radius, on.marks[tone])
        }
        pen.text(theme.body, text, Box(dot + gap, 0f, wide - dot - gap, tall), Align.Left, on.text)
    }
}
