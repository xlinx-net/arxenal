package net.arxenal

import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size as Area
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.dp
import net.arxenal.math.Series
import net.arxenal.math.Travel
import net.arxenal.math.Units
import kotlin.math.max
import kotlin.math.min
import kotlin.math.round
import kotlin.math.roundToInt
import kotlinx.coroutines.launch

// --- Pad --------------------------------------------------------------------------------------------------------------

/**
 * What an app can do with an [ArxPad] after it was made. A press holds x, the next one y. Where there are two dials, one for each, send them to
 * [nudge].
 */
@Stable
public class ArxPadState(x: Float = 0f, y: Float = 0f) : ComponentState<ArxPadOptions>(ArxPadOptions()), ArxValueState, ArxPartsState {
    private var right by mutableFloatStateOf(if (x.isFinite()) x else 0f)
    private var up by mutableFloatStateOf(if (y.isFinite()) y else 0f)

    // The dial sets y
    private var second by mutableStateOf(false)

    /** To the right. */
    public val x: Float get() = right

    /** Upwards. */
    public val y: Float get() = up

    /** Another place, kept between the edges. Doesn't call back. */
    public fun set(x: Float, y: Float) {
        if (!x.isFinite() || !y.isFinite()) return
        // What a finger has goes by the finger
        val hasX = waits(ACROSS) { set(x, up) }
        val hasY = waits(ALONG) { set(right, y) }
        go(if (hasX) right else x, if (hasY) up else y)
    }

    private fun go(x: Float, y: Float) {
        val (toX, toY) = if (begun) insideX(x) to insideY(y) else x to y
        if (toX == right && toY == up) return
        right = toX
        up = toY
        changed()
    }

    /** A person at two dials went so many steps with each. Calls back. Where the focus is stays so. Disabled, it does nothing. */
    public fun nudge(x: Int, y: Int) {
        if (enabled) nudged(x, y)
    }

    private fun insideX(value: Float) = value.coerceIn(options.minX, max(options.minX, options.maxX))

    private fun insideY(value: Float) = value.coerceIn(options.minY, max(options.minY, options.maxY))

    private val step: Float get() = if (options.step > 0) options.step else 1f

    override val name: String get() = "pad"
    override val wantedId: String get() = idOr(options.id, label, "pad")
    override val idEnds: List<String> get() = listOf(X, Y)
    override val width: Width get() = options.width
    override val stops: Int get() = 1
    override val holds: Boolean get() = canUse(0)
    override val upIsMore: Boolean get() = true

    override fun canUse(stop: Int): Boolean = can(ACROSS) || can(ALONG)

    override fun partsChanged() {
        val (now, other) = if (second) ALONG to ACROSS else ACROSS to ALONG
        if (!holding || can(now)) return
        if (can(other) && hasHand(other)) second = !second else stage?.letGo() // A finger goes on with the other way
    }

    // Around the line that it goes along
    override fun partMark(part: String): PartMark? = if (part != ACROSS && part != ALONG) null else puck.let { (x, y) -> theme.lineMark(stopBox(0), x, y, part == ALONG) }

    override fun meant(options: ArxPadOptions): ArxPadOptions = options.run { copy(minX = minX.or(-100f), maxX = maxX.or(100f), minY = minY.or(-100f), maxY = maxY.or(100f), step = step.or(1f)) }

    override fun labelOf(options: ArxPadOptions): String = options.label

    override fun accept(last: ArxPadOptions?, now: ArxPadOptions) {
        right = insideX(right)
        up = insideY(up)
    }

    override fun sayingOf(options: ArxPadOptions): Any? = options.x to options.y

    override fun assign(now: ArxPadOptions, first: Boolean): Unit = set(now.x, now.y)

    override fun save(): Any? = arrayListOf(x, y)

    override fun restore(saved: Any) {
        val (x, y) = (saved as? List<*>)?.filterIsInstance<Float>()?.takeIf { it.size == 2 } ?: return
        right = x
        up = y
    }

    // --- What a person does

    // False if nothing changed. The one that nobody touched stays as the app gave it, also between two steps
    private fun put(x: Float, y: Float): Boolean {
        if (!x.isFinite() || !y.isFinite()) return false
        fun stepped(value: Float, now: Float, way: Travel) =
            if (value == now) now else if (value >= way.max) way.max else if (value <= way.min) way.min else way.fit(value)
        val toX = stepped(x, right, Travel(options.minX, options.maxX, step))
        val toY = stepped(y, up, Travel(options.minY, options.maxY, step))
        if (toX == right && toY == up) return false
        if (toX != right) outdated(ACROSS)
        if (toY != up) outdated(ALONG)
        go(toX, toY)
        options.onChange?.takeUnless { isGone }?.invoke(right, up)
        return true
    }

    private fun nudged(x: Int, y: Int): Boolean {
        fun from(value: Float, least: Float, steps: Int) = if (steps == 0) value else least + Units.stepped(value - least, step, steps)
        return put(from(right, options.minX, if (can(ACROSS)) x else 0), from(up, options.minY, if (can(ALONG)) y else 0))
    }

    override fun taken() {
        second = !can(ACROSS)
    }

    override fun turned(steps: Int) {
        if (second) nudged(0, steps) else nudged(steps, 0)
    }

    // The second press is for y, the third lets go
    override fun nextPart(): Boolean {
        if (second || !can(ALONG)) return false
        second = true
        return true
    }

    private val inset: Float get() = if (theme.tiny) 5f else theme.px(20)

    private fun goTo(x: Float, y: Float) {
        val box = stopBox(0).inset(inset)
        val across = Series.shareOf(x, box.x, box.right)
        val along = 1 - Series.shareOf(y, box.y, box.bottom)
        for (part in listOf(ACROSS, ALONG)) if (can(part)) fingerHas(part)
        put(if (can(ACROSS)) options.minX + across * (options.maxX - options.minX) else right, if (can(ALONG)) options.minY + along * (options.maxY - options.minY) else up)
    }

    override fun touch(touch: Touch): Boolean {
        if (touch.phase != Touch.Phase.Drag || !touch.dragging && !stopBox(0).contains(touch.x - touch.dx, touch.y - touch.dy) || !canUse(0)) return false
        if (takeDial()) goTo(touch.x, touch.y)
        return true
    }

    override fun tapped(x: Float, y: Float) {
        if (!usable) return
        if (!stopBox(0).contains(x, y)) return stage?.tappedBeside() ?: Unit
        reach(0) { goTo(x, y) }
    }

    // --- To others: two ranges

    override fun describe(): List<Affordance> {
        val one = about(Kind.Range).copy(step = step, unit = options.unit)
        fun called(part: String, otherwise: Word) = heardName(part, word(otherwise)).let { if (label.isEmpty()) it else word(Word.LabelAndPart, label, it) }
        return listOf(
            one.copy(id = id + X, label = called(ACROSS, Word.PartX), value = x, min = options.minX, max = max(options.minX, options.maxX)).unless(ACROSS),
            one.copy(id = id + Y, label = called(ALONG, Word.PartY), value = y, min = options.minY, max = max(options.minY, options.maxY)).unless(ALONG),
        )
    }

    override fun perform(id: String, operation: Operation): Outcome {
        val upwards = id == this.id + Y
        when (operation) {
            is Operation.Set -> {
                if (!operation.value.isFinite() || operation.option.isNotEmpty()) return Outcome.BadArguments
                if (upwards) put(x, operation.value) else put(operation.value, y)
            }
            is Operation.Nudge -> if (!(if (upwards) nudged(0, operation.steps) else nudged(operation.steps, 0))) return Outcome.NoEffect
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }

    override fun voice(): Voice? = if (label.isEmpty()) null else Voice(label)

    // The left half is for x, and the right one for y
    override fun voices(): List<Voice> = describe().mapIndexed { i, one ->
        voiceOf(one) { stopBox(0).let { Box(it.x + it.w / 2 * i, it.y, it.w / 2, it.h) } }
    }

    // --- How it looks

    private val head: Float get() = theme.high(Sizes.sliderHead, theme.body.cap * 1.8f)
    private val size: Float get() = if (options.size > 0.dp) options.size.value else theme.px(Sizes.padSide)

    override fun measure(width: Float?): Extent {
        val wide = width ?: min(size, theme.metrics.column.value)
        return Extent(wide, head + min(size, wide))
    }

    override fun stopBox(stop: Int): Box {
        val high = tall - head
        val room = if (theme.tiny) wide - 2 else high
        return Box((wide - room) / 2, head, room, high)
    }

    override fun stopRadius(stop: Int): Float = min(theme.controlRadius(tall - head), theme.px(24))

    // Where it is on the field
    private val puck: Pair<Float, Float>
        get() = stopBox(0).inset(inset).let { it.x + Series.shareOf(right, options.minX, options.maxX) * it.w to it.bottom - Series.shareOf(up, options.minY, options.maxY) * it.h }

    override fun paint(pen: Pen) {
        val t = theme
        val on = t.on(behind)
        val box = stopBox(0)
        val values = joined(numberText(x, step, options.unit), numberText(y, step, options.unit))
        val room = min(t.body.width(values) + 1, wide * 0.7f)
        pen.text(t.body, values, Box(wide - room, 0f, room, head), Align.Right, if (held) on.words.primary else on.text)
        pen.text(t.body, label, Box(0f, 0f, wide - room - t.metrics.gap, head), Align.Left, on.text)
        val look = controlLook(t, if (t.skin.oneBit) Variant.Outline else Variant.Soft, Tone.Neutral, Now(disabled = !enabled), behind).copy(deep = false)
        pen.box(box, stopRadius(0), look)
        val ground = if (look.filled) look.fill else behind
        val line = t.on(ground).outline
        val thick = if (t.tiny) 1f else max(1f, t.px(2))
        val inside = box.inset(inset)
        val (x, y) = puck
        if (!t.tiny) {
            pen.rect(Box(inside.x, box.cy, inside.w, 1f), 0f, line)
            pen.rect(Box(box.cx, inside.y, 1f, inside.h), 0f, line)
        }
        // A line through the point along what the dial moves: across for x, upright for y
        val held = held
        val color = if (held) t.colors.focus else line
        val broad = if (held) 2 * thick else thick
        if (!held || !second) Box(box.x + thick, y - broad / 2, box.w - 2 * thick, broad).let { way -> pen.part(can(ACROSS), way) { pen.rect(way, 0f, color) } }
        if (!held || second) Box(x - broad / 2, box.y + thick, broad, box.h - 2 * thick).let { way -> pen.part(can(ALONG), way) { pen.rect(way, 0f, color) } }
        val radius = if (t.tiny) 3f else t.metrics.thumb / 2
        pen.disc(x, y, radius + if (t.tiny) 1f else t.px(3), ground)
        pen.part(canUse(0), Box(x - radius, y - radius, 2 * radius, 2 * radius)) { pen.disc(x, y, radius, on.marks.primary) }
    }

    private companion object {
        const val X = "-x"
        const val Y = "-y"

        // What an app calls them where it says that one can't be changed
        const val ACROSS = "x"
        const val ALONG = "y"
    }
}

// --- A list in an order -----------------------------------------------------------------------------------------------

/**
 * What an app can do with an [ArxReorderList] after it was made. A press takes an item, turning moves it, and the next press leaves it there. A
 * finger drags it by its handle.
 */
@Stable
public class ArxReorderListState : ComponentState<ArxReorderListOptions>(ArxReorderListOptions()), ArxValueState {
    private var all by mutableStateOf(emptyList<Choice>())
    private var kept: List<String>? = null

    // The one that a finger has
    private var dragged by mutableStateOf<String?>(null)

    /** The ids of the items in their order. */
    public val order: List<String> get() = all.map { it.id }

    /** Others, or the same in another order. The dial stays on its item, by the id. Doesn't call back. */
    public fun setItems(items: List<Choice>) {
        if (waits { setItems(items) }) return // The order is one thing, and a finger is changing it
        val to = items.named()
        if (to == all) return
        all = to
        changed()
    }

    override val name: String get() = "reorder_list"
    override val wantedId: String get() = idOr(options.id, label, "order")
    override val idEnds: List<String> get() = listOf(UP, DOWN)
    override val width: Width get() = options.width
    override val stops: Int get() = all.size
    override val holds: Boolean get() = true

    // With Tab one goes from item to item, and only a press takes one
    override val heldByTab: Boolean get() = false

    override fun nameOf(stop: Int): Any? = all.getOrNull(stop)?.id

    override fun labelOf(options: ArxReorderListOptions): String = options.label

    // With an order of its own, what the app adds comes after what it has it after
    override fun accept(last: ArxReorderListOptions?, now: ArxReorderListOptions) {
        if (last != null && last.items == now.items) return
        merge(now.items.named())
    }

    private fun merge(items: List<Choice>) {
        if (waits { merge(items) }) return
        val before = kept ?: order
        kept = null
        val merged = items.filter { it.id in before }.sortedBy { before.indexOf(it.id) }.toMutableList()
        items.forEachIndexed { i, one ->
            if (one.id !in before) merged.add(merged.indexOfFirst { it.id == items.getOrNull(i - 1)?.id } + 1, one)
        }
        all = merged
    }

    override fun sayingOf(options: ArxReorderListOptions): Any? = options.items

    override fun assign(now: ArxReorderListOptions, first: Boolean): Unit = setItems(now.items)

    override fun save(): Any? = ArrayList(order)

    override fun restore(saved: Any) {
        kept = (saved as? List<*>)?.filterIsInstance<String>()
    }

    // --- What a person does

    // False if it can't go there. The dial goes with it
    private fun move(from: Int, to: Int): Boolean {
        val end = to.coerceIn(0, max(0, all.lastIndex))
        if (from !in all.indices || from == end) return false
        all = all.toMutableList().apply { add(end, removeAt(from)) }
        changed()
        outdated()
        options.onChange?.takeUnless { isGone }?.invoke(order)
        return true
    }

    override fun turned(steps: Int) {
        val at = stage?.focusedStop ?: return
        move(at, at.plus(steps, all.lastIndex))
    }

    private val grip: Float get() = if (theme.tiny) 20f else theme.px(70)

    // Only by its handle, as a drag elsewhere is for the page
    override fun touch(touch: Touch): Boolean {
        if (touch.phase != Touch.Phase.Drag) {
            dragged = null
            return false
        }
        if (dragged == null) {
            val from = (0 until stops).firstOrNull { stopBox(it).contains(touch.x - touch.dx, touch.y - touch.dy) } ?: return false
            if (touch.x - touch.dx < wide - grip) return false
            if (!takeDial(from, false)) return true
            dragged = all[from].id
        }
        val at = all.indexOfFirst { it.id == dragged }
        fingerHas()
        move(at, ((touch.y - head) / pitch).toInt().coerceIn(0, max(0, all.lastIndex)))
        return true
    }

    // --- To others: they say which one goes up or down

    override fun describe(): List<Affordance> {
        val list = about(Kind.List).copy(items = all.map { Item(it.id, it.label) }, total = all.size, focused = focusedStop)
        if (all.size < 2) return listOf(list)
        return listOf(list) + listOf(UP to Word.PartUp, DOWN to Word.PartDown).map { (end, part) ->
            about(Kind.Action).copy(
                id = id + end,
                label = if (label.isEmpty()) word(part) else word(Word.LabelAndPart, label, word(part)),
                chooseFrom = id,
                changed = false,
                now = "",
            )
        }
    }

    override fun perform(id: String, operation: Operation): Outcome {
        if (id == this.id) {
            val to = when (operation) {
                is Operation.Focus -> operation.index
                is Operation.Move -> if (all.isEmpty()) return Outcome.NoEffect else focusedStop.plus(operation.by, all.lastIndex)
                else -> return Outcome.Unsupported // Selecting one does nothing: nobody could say what it should do
            }
            if (to !in all.indices) return Outcome.BadArguments
            stage?.turnTo(this, to)
            changed()
            return Outcome.Done
        }
        if (operation !is Operation.Invoke) return Outcome.Unsupported
        if (operation.option.isEmpty()) return Outcome.BadArguments
        val at = order.indexOf(operation.option)
        if (at < 0) return Outcome.UnknownOption
        return if (move(at, at + if (id == this.id + DOWN) 1 else -1)) Outcome.Done else Outcome.NoEffect
    }

    override fun voice(): Voice? = if (label.isEmpty()) null else Voice(label)

    // A screen reader has an action for each way that an item can go
    override fun voices(): List<Voice> = all.mapIndexed { i, one ->
        Voice(
            one.label.ifEmpty { one.id },
            state = word(Word.DigitsOf, "${i + 1}", "${all.size}"),
            enabled = enabled,
            actions = listOfNotNull(
                if (i > 0) capital(word(Word.PartUp)) to { step(one.id, -1) } else null,
                if (i < all.lastIndex) capital(word(Word.PartDown)) to { step(one.id, 1) } else null,
            ),
            key = one.id,
            box = { stopBox(all.indexOfFirst { it.id == one.id }.coerceAtLeast(0)) },
        )
    }

    private fun step(id: String, by: Int) {
        val at = order.indexOf(id)
        if (at >= 0) move(at, at + by)
    }

    // --- How it looks

    private val head: Float get() = if (label.isEmpty()) 0f else theme.high(Sizes.sliderHead, theme.body.cap * 1.8f)
    private val pitch: Float get() = theme.high(Sizes.reorderListRow, theme.body.cap * 2f)

    override fun measure(width: Float?): Extent = Extent(width ?: theme.metrics.column.value, head + max(1, all.size) * pitch)

    override fun stopBox(stop: Int): Box = Box(0f, head + stop * pitch, wide, pitch)

    override fun stopRadius(stop: Int): Float = min(theme.controlRadius(pitch), theme.px(16))

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val on = t.on(behind)
        val pad = if (tiny) 1f else t.px(10)
        val size = t.icon(Size.Small)
        val grip = if (tiny) 7f else t.px(24)
        pen.text(t.body, label, Box(0f, 0f, wide, head), Align.Left, on.text)
        if (all.isEmpty()) pen.text(t.small, word(Word.None), Box(pad, head, wide - 2 * pad, pitch), Align.Left, on.muted)
        all.forEachIndexed { i, one ->
            val box = stopBox(i)
            val taken = held && focusedStop == i || dragged == one.id
            if (i > 0 && !tiny) pen.rect(Box(box.x + pad, box.y, box.w - 2 * pad, 1f), 0f, on.dividingLine)
            if (taken || pressed && pressedStop == i) {
                if (t.skin.oneBit) pen.frame(box, 0f, on.text, 1f) else pen.rect(box, stopRadius(i), on.rowPressed)
            }
            var left = box.x + pad
            if (one.icon != null) {
                pen.icon(one.icon, left + size / 2, box.cy, size, if (taken) on.marks.primary else on.muted)
                left += size + if (tiny) 3f else t.px(14)
            }
            val handle = box.right - pad - grip
            pen.text(t.body, one.label, Box(left, box.y, handle - pad - left, box.h), Align.Left, on.text)
            // Where it is dragged by
            for (line in -1..1) {
                val thick = if (tiny) 1f else max(1f, t.px(2))
                pen.rect(Box(handle, box.cy + line * (if (tiny) 2f else t.px(7)) - thick / 2, grip, thick), 0f, if (taken) on.marks.primary else on.muted)
            }
        }
    }

    private companion object {
        const val UP = "-up"
        const val DOWN = "-down"
    }
}

// --- Pages ------------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxPager] after it was made. */
@Stable
public class ArxPagerState(page: Int = 0) : ComponentState<ArxPagerOptions>(ArxPagerOptions()) {
    private var at by mutableIntStateOf(max(0, page))
    private var all by mutableIntStateOf(1)

    /** Which one it is, from 0. */
    public val page: Int get() = at

    /** How many there are. */
    public val count: Int get() = all

    /** Another page, or more of them. Doesn't call back. */
    public fun set(page: Int, count: Int) {
        val many = max(0, count)
        val to = if (begun) page.coerceIn(0, max(0, many - 1)) else max(0, page)
        if (to == at && many == all) return
        all = many
        at = to
        changed()
    }

    override val name: String get() = "pager"
    override val wantedId: String get() = idOr(options.id, label, "pager")
    override val width: Width get() = options.width
    override val stops: Int get() = if (all > 1) 1 else 0
    override val holds: Boolean get() = true
    override val ownName: String get() = label.ifEmpty { word(Word.Page) }

    override fun labelOf(options: ArxPagerOptions): String = options.label

    override fun accept(last: ArxPagerOptions?, now: ArxPagerOptions) {
        if (last?.count != now.count) set(at, now.count)
    }

    override fun sayingOf(options: ArxPagerOptions): Any? = options.page

    override fun assign(now: ArxPagerOptions, first: Boolean): Unit = set(now.page, all)

    override fun save(): Any? = at

    override fun restore(saved: Any) {
        at = saved as? Int ?: return
    }

    // What a person did. False if it is that one already
    private fun put(page: Int): Boolean {
        val before = at
        set(page, all)
        if (at == before) return false
        options.onChange?.takeUnless { isGone }?.invoke(at)
        return true
    }

    override fun turned(steps: Int) {
        put(at.plus(steps, all - 1))
    }

    // At its sides are the arrows
    override fun tapped(x: Float, y: Float) {
        if (!usable || stops == 0) return super.tapped(x, y)
        reach(0) { if (x < wide / 3) put(at - 1) else if (x >= wide * 2 / 3) put(at + 1) }
    }

    override fun describe(): List<Affordance> =
        if (stops == 0) emptyList() else listOf(about(Kind.Range).copy(value = at + 1f, min = 1f, max = all.toFloat()))

    override fun perform(id: String, operation: Operation): Outcome = when (operation) {
        is Operation.Set -> if (!operation.value.isFinite() || operation.option.isNotEmpty()) {
            Outcome.BadArguments
        } else {
            put(operation.value.coerceIn(1f, all.toFloat()).roundToInt() - 1)
            Outcome.Done
        }
        is Operation.Nudge -> if (put(at.plus(operation.steps, all - 1))) Outcome.Done else Outcome.NoEffect
        else -> Outcome.Unsupported
    }

    private val words: String get() = if (all == 0) word(Word.None) else word(Word.DigitsOf, "${at + 1}", "$all")

    override fun voice(): Voice = super.voice()?.copy(state = words) ?: Voice(called, state = words)

    override fun measure(width: Float?): Extent {
        val high = theme.control(Size.Medium)
        return Extent(width ?: min(theme.metrics.column.value, 2 * high + if (theme.tiny) 60f else theme.px(150)), high)
    }

    override fun paint(pen: Pen) {
        val on = theme.on(behind)
        for ((icon, x, possible) in listOf(Triple(Icons.chevronLeft, tall / 2, at > 0), Triple(Icons.chevronRight, wide - tall / 2, at + 1 < all))) {
            pen.icon(icon, x, tall / 2, theme.icon(Size.Medium), if (possible) on.marks.primary else on.noFurther, 1.2f)
        }
        pen.text(theme.body, words, Box(tall, 0f, wide - 2 * tall, tall), Align.Center, if (held) on.words.primary else on.text)
    }
}

// --- Bottom bar -------------------------------------------------------------------------------------------------------

// One of the parts of a bar, and what the words of one have in it
internal fun Theme.barPart(all: Box, count: Int, stop: Int): Box = partOf(all.w, max(1, count), stop).let { (left, right) -> Box(left, 0f, right - left, all.h) }

internal fun Theme.barRoom(part: Box): Float = if (tiny) part.w else part.w - 4

/** What an app can do with an [ArxBottomBar] after it was made. */
@Stable
public class ArxBottomBarState(chosen: Int = 0) : ChoosingState<ArxBottomBarOptions>(ArxBottomBarOptions(), chosen) {
    override val name: String get() = "bottom_bar"
    override val wantedId: String get() = idOr(options.id, label, "bottom-bar")
    override val width: Width get() = options.width
    override val part: Part get() = Part.Tab

    override fun labelOf(options: ArxBottomBarOptions): String = options.label

    override fun told(index: Int) {
        options.onChange?.takeUnless { isGone }?.invoke(index)
    }

    override fun choicesOf(options: ArxBottomBarOptions): List<Choice> = options.choices

    override fun chosenOf(options: ArxBottomBarOptions): Int = options.chosen

    override fun measure(width: Float?): Extent = Extent(width ?: theme.metrics.column.value, theme.px(Sizes.bottomBarHeight))

    override fun stopBox(stop: Int): Box = theme.barPart(bounds, choices.size, stop)

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val on = t.on(behind)
        val small = t.small
        pen.rect(Box(0f, 0f, wide, if (tiny) 1f else max(1f, t.px(2))), 0f, on.dividingLine)
        choices.forEachIndexed { i, one ->
            val box = stopBox(i)
            val here = i == chosen
            val color = if (here) on.words.primary else if (pressed && pressedStop == i) on.text else on.muted
            if (tiny) { // One line has room for one of them
                if (one.icon != null) pen.icon(one.icon, box.cx, box.cy + 1, 9f, color) else pen.text(small, one.label, box, Align.Center, color)
            } else {
                val size = if (one.icon == null) 0f else t.icon(Size.Medium)
                val gap = if (one.icon == null || one.label.isEmpty()) 0f else t.px(8)
                val top = (box.h - size - gap - if (one.label.isEmpty()) 0f else small.cap) / 2
                if (one.icon != null) pen.icon(one.icon, box.cx, top + size / 2, size, color, if (here) 1.4f else 1f)
                pen.text(small, one.label, Box(box.x + 2, top + size + gap, t.barRoom(box), small.cap), Align.Center, color)
            }
            if (!here) return@forEachIndexed
            // Not by its colour alone
            val line = if (tiny) box.w - 4 else box.w * 0.4f
            pen.rect(Box(box.cx - line / 2, 0f, line, if (tiny) 2f else t.px(4)), if (tiny) 0f else t.px(2), color)
        }
    }
}

// --- Drawer -----------------------------------------------------------------------------------------------------------

/** Where an [ArxDrawer] comes from. */
public enum class DrawerSide {
    /** The left. */
    Left,

    /** The right. */
    Right,
}

// The places in it, below each other
private class Places(private val drawer: ArxDrawerState) : ChoosingState<ArxDrawerOptions>(ArxDrawerOptions(), -1) {
    override val name: String get() = "drawer_places"
    override val wantedId: String get() = "${options.id}-list"
    override val width: Width get() = Width.Fill
    override val part: Part get() = Part.Tab

    override fun labelOf(options: ArxDrawerOptions): String = options.title

    override fun told(index: Int): Unit = drawer.went(index)

    // Where somebody is, is for the app to say. It is closed by then
    override fun activate(stop: Int): Unit = told(stop)

    override fun choicesOf(options: ArxDrawerOptions): List<Choice> = options.choices

    override fun chosenOf(options: ArxDrawerOptions): Int = options.chosen

    // The drawer says that
    override fun voice(): Voice? = null

    private val head: Float get() = if (label.isEmpty()) 0f else theme.title.cap + if (theme.tiny) 4f else theme.px(36)
    private val pitch: Float get() = theme.high(Sizes.drawerRow, theme.body.cap * 2f)

    override fun measure(width: Float?): Extent = Extent(width ?: theme.metrics.column.value, head + max(1, choices.size) * pitch)

    override fun stopBox(stop: Int): Box = Box(0f, head + stop * pitch, wide, pitch)

    override fun stopRadius(stop: Int): Float = min(theme.controlRadius(pitch), theme.px(20))

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val pad = if (tiny) 2f else t.px(16)
        val size = t.icon(Size.Small)
        pen.text(t.title, label, Box(pad, 0f, wide - 2 * pad, t.title.cap + 2), Align.Left, t.on(behind).text)
        choices.forEachIndexed { i, one ->
            val box = stopBox(i).inset(0f, if (tiny) 0f else t.px(3))
            val here = i == chosen
            var ink = t.on(behind).text
            if (here || pressed && pressedStop == i) {
                val variant = if (t.skin.oneBit) Variant.Outline else Variant.Soft
                val look = controlLook(t, variant, if (here) Tone.Primary else Tone.Neutral, Now(), behind).copy(deep = false, shines = false)
                pen.box(box, stopRadius(i), look)
                if (here) ink = look.ink
            }
            var left = pad
            if (one.icon != null) {
                pen.icon(one.icon, left + size / 2, box.cy, size, ink)
                left += size + if (tiny) 3f else t.px(16)
            }
            pen.text(t.body, one.label, Box(left, box.y, box.w - left - pad, box.h), Align.Left, ink)
        }
    }
}

/** The places of an app, from the side. Made with options, it can be given to [Stage.show]. */
@Stable
public class ArxDrawerState() : Overlay<ArxDrawerOptions>(ArxDrawerOptions()) {
    private val places = Places(this)
    private val scroll = ScrollState(0)
    private var density = 1f

    /** A drawer with these options. */
    public constructor(options: ArxDrawerOptions) : this() {
        take(options)
    }

    override val closedToo: (() -> Unit)? get() = options.onClosed
    override val name: String get() = "drawer"
    override val wantedId: String get() = options.id
    override val parts: List<Component> get() = listOf(places)

    // It has all of a round and of a tiny screen
    override val opaque: Boolean get() = theme.round || theme.tiny
    override val ground: Color get() = theme.colors.background.color
    override val from: Float get() = if (options.side == DrawerSide.Left) -1f else 1f

    override fun labelOf(options: ArxDrawerOptions): String = options.title

    override fun passOn(now: ArxDrawerOptions, values: Values): Unit = places.take(now, values)

    // It closes first, so that what is told can open something else
    internal fun went(index: Int) {
        val told = options.onChange
        close()
        told?.invoke(index)
    }

    private val start: Int get() = max(0, places.chosen)

    override fun opened() {
        super.opened()
        if (places.stops > 0) stage?.focus(places, start)
    }

    private val panelWide: Float get() = theme.metrics.wide.let { if (opaque) it else min(it * 0.8f, theme.px(400)) }

    override fun spot(size: Extent): Offset = Offset(if (options.side == DrawerSide.Left) 0f else theme.metrics.wide - size.w, 0f)

    // On a round one the first and the last have to come to where it is wide enough
    private val ends: Float get() = if (theme.tiny) 4f else if (theme.round) theme.metrics.high * 0.22f else theme.px(28)

    // Until it is as far from an edge as the first one is
    override fun reveal(inside: Component, stop: Int) {
        if (inside !== places || places.tall <= 0) return
        val m = theme.metrics
        val box = places.stopBox(stop)
        val top = box.y + m.top
        val bottom = box.bottom + m.top + 2 * ends - m.high
        val now = scroll.value / density
        val to = if (now > top) top else if (now < bottom) bottom else return
        val pixels = (if (stop == 0) 0f else to * density).roundToInt()
        stage?.scope?.launch { if (theme.normal > 0) scroll.animateScrollTo(pixels) else scroll.scrollTo(pixels) }
    }

    @Composable
    override fun Panel() {
        val t = theme
        val m = t.metrics
        density = LocalDensity.current.density
        val sides = if (t.tiny) 4f else if (t.round) (m.wide - m.column.value) / 2 else t.px(20)
        Frame(
            Modifier
                .size(panelWide.dp, m.high.dp)
                // It comes from the edge of the glass, also where a cutout is
                .drawBehind {
                    val left = if (options.side == DrawerSide.Left) m.insetLeft.toPx() else 0f
                    val right = if (options.side == DrawerSide.Right) m.insetRight.toPx() else 0f
                    drawRect(t.colors.background.color, Offset(-left, 0f), Area(size.width + left + right, size.height))
                }
                .verticalScroll(scroll)
                .padding(sides.dp, (ends + m.top).dp, sides.dp, (ends + m.bottom).dp),
        ) { Place(places) }
        LaunchedEffect(Unit) { if (places.stops > 0) reveal(places, start) }
    }
}
