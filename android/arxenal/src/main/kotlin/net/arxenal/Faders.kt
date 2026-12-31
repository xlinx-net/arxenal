package net.arxenal

import androidx.compose.runtime.Stable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import net.arxenal.math.TakesHold
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

/**
 * What an app can do with an [ArxFader] after it was made. One that is [sprung][ArxFaderOptions.sprung] goes back when a hand lets go of it: a finger, a
 * press, back, or because it can't be used any more. What others set stays.
 */
@Stable
public class ArxFaderState(value: Float? = 0f) : RangedState<ArxFaderOptions>(ArxFaderOptions(), value), ArxValueState, ArxReads {
    /**
     * Where the control in the hand stands, each time the app hears that it was moved: see [ArxFaderOptions.pickup]. Null: there is none any more.
     */
    public fun controlAt(at: Float?): Unit = handAt(at)

    /** From when on that has the value: see [ArxFaderOptions.takesHold]. Setting it is so until the options say something else, and counts from now on. */
    public var takesHold: TakesHold
        get() = how
        set(value) {
            how = value
        }

    /** Whether somebody knows the value. */
    public val known: Boolean get() = isKnown

    /** Nobody knows the value any more. A control in the hand that has it keeps it. Doesn't call back. */
    public fun setUnknown(): Unit = forget()

    /** That nobody knows the value, or while the control in the hand has to reach it, where that is and which way it has to go. Otherwise nothing. */
    override val reads: String get() = pickupWords

    override val name: String get() = "fader"
    override val wantedId: String get() = options.id
    override val width: Width get() = options.width
    override val unit: String get() = options.unit
    override val sprung: Boolean get() = options.sprung

    override fun labelOf(options: ArxFaderOptions): String = options.label

    override fun told(value: Float) {
        options.onChange?.invoke(value)
    }

    override fun valueOf(options: ArxFaderOptions): Float? = options.value

    override fun accept(last: ArxFaderOptions?, now: ArxFaderOptions) {
        span(now.min, now.max, now.step)
        if (last?.takesHold != now.takesHold) how = now.takesHold
        if (last != null && last.pickup != now.pickup) handSaid(now.pickup, now.value, last.value)
    }

    override fun begin() {
        super.begin()
        options.pickup?.let(::handAt)
    }

    // --- How it looks

    private val shownName: String get() = if (options.showsLabel) label else ""
    private val length: Float get() = if (options.length > 0.dp) options.length.value else theme.px(Sizes.faderLength)
    private val cap: Float get() = theme.px(Sizes.faderCapWidth)
    private val high: Float get() = theme.px(Sizes.faderCapHeight)

    // On a tiny screen its value and its label are beside it
    private val above: Float get() = if (theme.tiny || !options.showsValue) 0f else theme.text.cap + theme.px(14)

    private class Line(val value: Float, val text: String, val mark: Boolean)

    private fun number(value: Float) = if (says != null) words(value) else numberText(value, if (travel.scaled) travel.exact(value) else step)

    // Marks come first, and then as many numbers as have room
    private fun lines(): List<Line> {
        val t = theme
        if (t.tiny) return travel.marks.mapNotNull { one -> one.value?.let { Line(it, "", true) } }
        val apart = (t.small.cap + t.px(8)) / max(1f, length)
        val all = mutableListOf<Line>()
        fun free(value: Float) = all.none { it.text.isNotEmpty() && abs(fraction(it.value) - fraction(value)) < apart }
        for (one in travel.marks) {
            val value = one.value ?: continue
            val text = one.word.ifEmpty { if (options.ruler) number(value) else "" }
            all += Line(value, if (free(value)) text else "", true)
        }
        if (options.ruler) {
            for (value in travel.ruled(max(2, (length / (2 * t.small.cap + t.px(8))).toInt()))) if (free(value)) all += Line(value, number(value), false)
        }
        return all
    }

    // From the middle of its way to its ends
    private val left: Float
        get() {
            val t = theme
            if (t.tiny) return cap / 2
            return maxOf(cap, if (options.showsValue) t.text.width(widest) + 1 else 0f, t.small.width(t.caps(shownName)) + 1) / 2
        }

    private val right: Float
        get() {
            val t = theme
            val small = t.small
            if (t.tiny) {
                if (!options.showsValue && !options.showsLabel) return cap / 2
                return cap / 2 + max(small.width(shownName), if (options.showsValue) small.width(widest) else 0f) + 6
            }
            val words = lines().maxOfOrNull { if (it.text.isEmpty()) 0f else cap / 2 + t.px(24) + small.width(it.text) + 1 } ?: 0f
            return max(left, words)
        }

    override fun measure(width: Float?): Extent {
        val t = theme
        val below = if (t.tiny || shownName.isEmpty()) 2f else t.px(14) + t.small.cap + 2
        return Extent(width ?: min(left + right, t.metrics.column.value), above + length + high + below)
    }

    private val track: Box
        get() {
            val thick = if (theme.tiny) 3f else max(3f, theme.trackWidth)
            val middle = max(0f, (wide - left - right) / 2) + left
            return Box(middle - thick / 2, above + high / 2, thick, length)
        }

    override fun stopBox(stop: Int): Box = track.let { Box(it.cx - cap / 2, it.y - high / 2, cap, it.h + high) }

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val small = t.small
        val box = track
        val on = t.on(behind)
        val color = t.tone(options.tone).color
        val name = t.caps(shownName)
        if (tiny) {
            val from = box.cx + cap / 2 + 4
            pen.text(small, name, Box(from, 1f, wide - from, small.cap), Align.Left, on.muted)
            if (options.showsValue) pen.text(small, shownWords, Box(from, if (name.isEmpty()) 1f else small.cap + 4, wide - from, small.cap), Align.Left, on.text)
        } else {
            val half = min(box.cx, wide - box.cx)
            if (options.showsValue) {
                val ink = if (held) on.words.primary else on.text
                pen.text(t.text, shownWords, Box(box.cx - half, 0f, 2 * half, t.text.cap + 1), Align.Center, ink)
            }
            pen.text(small, name, Box(box.cx - half, tall - small.cap - 1, 2 * half, small.cap), Align.Center, on.muted)
        }
        val (begins, ends) = lit(options.fill, options.fillFrom)
        pen.track(box, begins, ends, color)
        fun y(share: Float) = box.bottom - share * box.h
        val mark = onMark?.value
        for (one in lines()) {
            val here = one.mark && one.value == mark
            val thick = if (tiny) 1f else max(1f, t.px(if (one.mark) 4 else 2))
            val out = if (tiny) 2f else t.px(if (one.mark) 14 else 8)
            val gap = box.w / 2 + if (tiny) 2f else t.px(6)
            val at = y(fraction(one.value))
            // A mark is on both sides of the way
            for (side in if (one.mark) listOf(-1, 1) else listOf(1)) {
                pen.rect(Box(if (side < 0) box.cx - gap - out else box.cx + gap, at - thick / 2, out, thick), 0f, t.markColor(here, behind))
            }
            val from = box.cx + cap / 2 + t.px(24)
            pen.text(small, one.text, Box(from, at - small.cap / 2, wide - from, small.cap), Align.Left, if (here) on.text else on.muted)
        }
        control?.takeIf { pickupWay != 0 }?.let { pen.hand(Box(box.cx - cap / 2, y(fraction(it.at)) - high / 2, cap, high), pickupWay > 0, behind) }
        if (isKnown) pen.cap(Box(box.cx - cap / 2, y(drawn.coerceIn(0f, 1f)) - high / 2, cap, high), options.tone, behind)
    }

    // --- A finger

    private var dragged = false

    override fun touch(touch: Touch): Boolean {
        if (touch.phase != Touch.Phase.Drag) {
            val left = leftAt.takeIf { dragged && touch.phase != Touch.Phase.Down }
            dragged = false
            if (left != null && !isGone) options.onControl?.invoke(left)
            if (sprung && held && touch.phase != Touch.Phase.Down) stage?.letGo()
            return false
        }
        val box = track
        // A drag beside its cap is for the page
        val beside = max(cap, theme.px(60)) / 2
        if (!touch.along || !takenBefore(touch) && abs(touch.x - touch.dx - box.cx) > beside) return false
        if (!takeDial()) return true
        fun share(y: Float) = (box.bottom - y) / max(1f, box.h)
        if (!dragged) pullFrom(share(touch.y - touch.dy))
        dragged = true
        pull(share(touch.y))
        return true
    }

    // A tap holds nothing for long enough to move a spring
    override fun tapped(x: Float, y: Float): Unit = reach(0) {
        if (!sprung && stopBox(0).contains(x, y)) point((track.bottom - y) / max(1f, track.h), true)
    }
}

// The part of a fader that a hand takes
internal fun Pen.cap(handle: Box, tone: Tone, behind: Color) {
    val t = theme
    val tiny = t.tiny
    val look = t.on(behind).faderCaps[tone.ordinal]
    val radius = if (tiny) 1f else min(t.controlRadius(handle.h), t.px(8))
    val edge = if (tiny) 1f else max(1f, t.px(if (t.skin.thumb == Thumb.Ring) 5 else 2))
    t.skin.anywhere.thumbShade?.let { rect(handle.copy(y = handle.y + t.px(it.down)), radius, it.color, it.percent) }
    rect(handle, radius, look.edge)
    rect(handle.inset(edge), max(0f, radius - edge), look.fill)
    val thick = if (tiny) 1f else max(2f, t.px(4))
    val inset = edge + if (tiny) 1f else t.px(4)
    rect(Box(handle.x + inset, handle.cy - thick / 2, handle.w - 2 * inset, thick), 0f, look.line)
}

// The control in the hand, where it stands, and which way it has to go: hollow, so that nobody takes it for the value
internal fun Pen.hand(ghost: Box, up: Boolean, behind: Color) {
    val t = theme
    val tiny = t.tiny
    val ink = t.markColor(false, behind)
    rect(ghost.inset(if (tiny) 1f else t.px(3)), 0f, behind)
    frame(ghost, if (tiny) 1f else min(t.controlRadius(ghost.h), t.px(8)), ink, if (tiny) 1f else max(1f, t.px(3)))
    icon(if (up) Icons.chevronUp else Icons.chevronDown, ghost.cx, ghost.cy, if (tiny) 7f else ghost.h - t.px(4), ink, 1.3f)
}
