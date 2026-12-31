package net.arxenal

import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.isSpecified
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.round
import kotlin.math.roundToInt

internal fun around(index: Int, count: Int): Int = if (count <= 0) 0 else index.mod(count)

// The items an affordance has room for. Of a choice others have all, or it is none
internal fun Affordance.window(count: Int, now: Int, isChoice: Boolean = false, items: (IntRange) -> List<Item>): Affordance {
    val all = isChoice && count <= Registry.MOST_OPTIONS
    val from = if (all) 0 else max(0, now - Registry.WINDOW / 2)
    val to = if (all) count else min(count, from + Registry.WINDOW)
    return copy(items = items(from until to), itemsStart = from, focused = if (count > 0) now else -1, total = count)
}

// The items of a list that may be long, each with an id of its own. All are only asked for if there are few of them, or
// if some have no id: whether "intro" is there already takes asking those before it.
internal class Names(private val count: () -> Int, private val item: (Int) -> Item) {
    private val ids by derivedStateOf { unique(List(count()) { wanted(item(it)) }) }

    private fun wanted(one: Item) = one.id.ifEmpty { idOf(one.label) }

    fun from(range: IntRange): List<Item> {
        if (count() <= Registry.WINDOW) {
            val all = List(count()) { item(it) }
            val ids = unique(all.map(::wanted))
            return range.map { all[it].copy(id = ids[it]) }
        }
        val some = range.map(item)
        return if (some.all { it.id.isNotEmpty() }) some else some.mapIndexed { i, one -> one.copy(id = ids[range.first + i]) }
    }

    // The index of the one with this id, or -1
    fun find(id: String): Int {
        if (count() <= Registry.WINDOW) return from(0 until count()).indexOfFirst { it.id == id }
        for (i in 0 until count()) {
            val own = item(i).id
            if (own == id) return i
            if (own.isEmpty()) return ids.indexOf(id)
        }
        return -1
    }

    fun at(index: Int): String = from(index..index).first().id
}

// The same place on a wheel as `to`, but the one that is nearest to where it is now
internal fun nearest(now: Float, to: Int, count: Int): Float = to + round((now - to) / max(1, count)) * max(1, count)

// Follows a finger that drags something in steps. The row nearest to where it lets go is meant, however fast it was
internal class Dragged {
    private var start = 0f
    private var at = 0f

    fun down(at: Float) {
        start = at
        this.at = at
    }

    // Where it is now. `delta` since down()
    fun drag(delta: Float, pitch: Float, count: Int, loops: Boolean): Float {
        val to = start - delta / max(1f, pitch)
        val end = max(0f, count - 1f)
        // Beyond the end it only gives a little
        at = if (!loops && to < 0) to * GIVES else if (!loops && to > end) end + (to - end) * GIVES else to
        return at
    }

    // Where it ends
    fun up(count: Int, loops: Boolean): Float = round(at).let { if (loops) it else it.coerceIn(0f, max(0f, count - 1f)) }

    private companion object {
        const val GIVES = 0.35f
    }
}

// --- Tabs -------------------------------------------------------------------------------------------------------------

/** What an [ArxTabs] is made from. */
@Immutable
public data class ArxTabsOptions(
    /** What is chosen here, for others. It isn't drawn. */
    val label: String = "",
    /** Its id for others. Made from the label if left out. */
    val id: String = "",
    /** What can be chosen, in order. */
    val choices: List<Choice> = emptyList(),
    /** The index of the one that is chosen. -1 is none. */
    val chosen: Int = 0,
    /** How wide it is. */
    val width: Width = Width.Fill,
    /** Called when a person chose one, also if it was the chosen one already. */
    val onChange: ((Int) -> Unit)? = null,
)

// At both sides of the words of one, and how wide it is with these
private val Theme.tabPad: Float get() = if (tiny) 3f else px(16)

internal fun Theme.tabWide(one: Choice): Float {
    val words = body.width(one.label)
    return words + (if (one.icon != null) icon(Size.Small) + (if (words > 0) wordsGap / 2 else 0f) else 0f) + 2 * tabPad
}

/** What an app can do with an [ArxTabs] after it was made. */
@Stable
public class ArxTabsState(chosen: Int = 0) : ChoosingState<ArxTabsOptions>(ArxTabsOptions(), chosen) {
    private var boxes = emptyList<Box>()
    private var whole = 0f
    private var from = 0f
    private val place = Tween(this, 0f)
    private val scroll = Tween(this, 0f)

    override val name: String get() = "tabs"
    override val wantedId: String get() = options.id
    override val width: Width get() = options.width
    override val part: Part get() = Part.Tab

    override fun labelOf(options: ArxTabsOptions): String = options.label

    override fun told(index: Int) {
        options.onChange?.takeUnless { isGone }?.invoke(index)
    }

    override fun choicesOf(options: ArxTabsOptions): List<Choice> = options.choices

    override fun chosenOf(options: ArxTabsOptions): Int = options.chosen

    override fun begin(): Unit = place.jump(max(0, chosen).toFloat())

    private val pad: Float get() = theme.tabPad

    override fun measure(width: Float?): Extent {
        val t = theme
        val high = t.control(Size.Medium)
        val wides = choices.map(t::tabWide)
        val wanted = wides.sum()
        val have = width ?: min(wanted, t.metrics.column.value)
        val more = if (wides.isNotEmpty() && wanted < have) (have - wanted) / wides.size else 0f
        var left = 0f
        boxes = wides.map { Box(left, 0f, it + more, high).also { box -> left += box.w } }
        whole = max(wanted, have)
        return Extent(have, high)
    }

    private val most: Float get() = max(0f, whole - wide)
    private val scrolled: Float get() = scroll.now.coerceIn(0f, most)

    override fun stopBox(stop: Int): Box {
        val box = boxes.getOrNull(stop) ?: return Box.None
        return box.copy(x = box.x - scrolled).inset(0f, if (theme.tiny) 0f else theme.px(6))
    }

    private fun aim(stop: Int) {
        val box = boxes.getOrNull(stop) ?: return
        if (most > 0) scroll.go((box.cx - wide / 2).coerceIn(0f, most), theme.normal)
    }

    override fun stopReached(stop: Int): Unit = aim(stop)

    override fun moved() {
        place.go(max(0, chosen).toFloat(), theme.quick * 3 / 2)
        aim(chosen)
    }

    override fun touch(touch: Touch): Boolean {
        if (touch.phase == Touch.Phase.Down) from = scrolled
        if (touch.phase != Touch.Phase.Drag || most <= 0 || !touch.across) return false
        scroll.jump((from - touch.dx).coerceIn(0f, most))
        return true
    }

    override fun paint(pen: Pen) {
        val t = theme
        val colors = t.colors
        if (boxes.isEmpty()) return
        val under = behind
        val off = scrolled
        val line = if (t.tiny) 1f else max(2f, t.px(5))
        val base = max(1f, t.px(2))
        pen.rect(Box(0f, tall - base, wide, base), 0f, t.on(under).dividingLine)
        pen.within(Box(-t.focusReach, 0f, wide + 2 * t.focusReach, tall)) {
            // The line under it goes from one tab to the next, as wide as the words over it
            if (chosen >= 0) {
                val at = place.now.coerceIn(0f, boxes.lastIndex.toFloat())
                val a = boxes[at.toInt()]
                val b = boxes[min(boxes.lastIndex, at.toInt() + 1)]
                val part = at - floor(at)
                val left = a.x + (b.x - a.x) * part + pad / 2 - off
                val words = a.w + (b.w - a.w) * part - pad
                val primary = t.on(under).marks.primary
                t.skin.anywhere.tabShine?.let {
                    pen.rect(Box(left, tall - line - t.px(it.height), words, line + t.px(it.height)), 0f, primary, it.percent)
                }
                pen.rect(Box(left, tall - line, words, line), t.controlRadius(line), primary)
            }
            choices.forEachIndexed { i, one ->
                val box = boxes.getOrNull(i)?.let { it.copy(x = it.x - off, h = tall - line) } ?: return@forEachIndexed
                if (box.right < 0 || box.x > wide) return@forEachIndexed
                val plain = t.skin.surface == Surface.Flat || t.skin.surface == Surface.Chunky
                val color = t.on(under).run {
                    when {
                        i == chosen -> if (plain) text else words.primary
                        pressed && pressedStop == i -> text
                        else -> muted
                    }
                }
                pen.iconAndWords(t.body, one, box, t.icon(Size.Small), t.wordsGap / 2, box.w, color)
            }
            // There is more on this side
            val beyond = t.focusReach
            val soft = t.px(34)
            if (off > 0.5f) {
                pen.rect(Box(-beyond, 0f, beyond, tall), 0f, under)
                if (!t.skin.oneBit) pen.fade(Box(0f, 0f, soft, tall), under, Side.Left)
            }
            if (off < most - 0.5f) {
                pen.rect(Box(wide, 0f, beyond, tall), 0f, under)
                if (!t.skin.oneBit) pen.fade(Box(wide - soft, 0f, soft, tall), under, Side.Right)
            }
        }
    }
}

/**
 * Names of a few places beside each other, one of them chosen; scrolls when there are more than fit. [ArxTabsOptions]
 * says what each option does. What is given as [chosen] is so: if the app doesn't take over a change that it is told,
 * that is undone.
 */
@Composable
public fun ArxTabs(
    choices: List<Choice>,
    chosen: Int,
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    width: Width = Width.Fill,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    state: ArxTabsState = remember { ArxTabsState() },
    onChange: ((Int) -> Unit)? = null,
) {
    val options = ArxTabsOptions(label, id, choices, chosen, width, onChange)
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning))
}

/**
 * The same with a value of its own. The [state] has it, knows where it starts, and keeps it when the activity is made
 * again.
 */
@Composable
public fun ArxTabs(
    choices: List<Choice>,
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    width: Width = Width.Fill,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    state: ArxTabsState = rememberArxTabsState(),
    onChange: ((Int) -> Unit)? = null,
) {
    val options = ArxTabsOptions(label = label, id = id, choices = choices, width = width, onChange = onChange)
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Own)
}

/** The state of an [ArxTabs] that has a value of its own. It is kept when the activity is made again. */
@Composable
public fun rememberArxTabsState(chosen: Int = 0): ArxTabsState =
    rememberState({ ArxTabsState() }) { ArxTabsState(chosen) }

// --- Dots -------------------------------------------------------------------------------------------------------------

/** What an [ArxDots] is made from. */
@Immutable
public data class ArxDotsOptions(
    /** How many pages there are. At most nine dots are drawn at once. */
    val count: Int,
    /** The index of this one. */
    val now: Int = 0,
)

internal val Theme.dotsHeight: Float get() = if (tiny) 5f else px(26)

internal fun Pen.dots(box: Box, count: Int, at: Float, behind: Color) {
    if (count <= 0) return
    val t = theme
    val size = if (t.tiny) 3f else t.px(10)
    val shown = min(count, 9)
    val each = size * 2.5f
    val more = if (t.tiny) 4f else t.px(16) // The one that is on is longer
    val first = (at - (shown - 1) / 2f).coerceIn(0f, (count - shown).toFloat())
    var left = box.cx - (each * (shown - 1) + size + more) / 2
    for (i in 0 until shown) {
        val near = max(0f, 1 - abs(at - first - i))
        val wide = size + near * more
        val dot = Box(left, box.cy - size / 2, wide, size)
        if (t.skin.oneBit && near < 0.5f) {
            frame(dot, 0f, Color.White, max(1f, t.px(2)))
        } else {
            rect(dot, t.controlRadius(size), t.on(behind).run { outlineFaint.toward(marks.primary, near) })
        }
        left += wide + each - size
    }
}

/** What an app can do with an [ArxDots] after it was made. */
@Stable
public class ArxDotsState : ComponentState<ArxDotsOptions>(ArxDotsOptions(0)) {
    private var many by mutableIntStateOf(0)
    private var at by mutableIntStateOf(0)
    private val place = Tween(this, 0f)

    override val name: String get() = "dots"
    override val wantedId: String get() = "dots"
    override val width: Width get() = Width.Fill

    override fun accept(last: ArxDotsOptions?, now: ArxDotsOptions) {
        if (last?.count != now.count) many = max(0, now.count)
        if (last?.now != now.now) set(now.now)
        if (last == null) place.jump(now.now.toFloat())
    }

    /** Goes to another page. */
    public fun set(now: Int) {
        at = now
        place.go(now.toFloat(), theme.normal)
    }

    /** Changes how many there are. */
    public fun setCount(count: Int) {
        many = count
    }

    override fun voice(): Voice = Voice("", state = "${at + 1} / $many")

    override fun measure(width: Float?): Extent = Extent(width ?: theme.metrics.column.value, theme.dotsHeight)

    override fun paint(pen: Pen): Unit = pen.dots(bounds, many, place.now, behind)
}

/** Which of a few pages this is. [ArxDotsOptions] says what each option does. */
@Composable
public fun ArxDots(count: Int, now: Int, modifier: Modifier = Modifier, state: ArxDotsState = remember { ArxDotsState() }) {
    Place(state, ArxDotsOptions(count, now), modifier)
}

// --- Carousel ---------------------------------------------------------------------------------------------------------

/** What an [ArxCarousel] is made from. */
@Immutable
public data class ArxCarouselOptions(
    /** What the pages are, for others. It isn't drawn. */
    val label: String = "",
    /** Its id for others. Made from the label if left out. */
    val id: String = "",
    /** How wide it is. */
    val width: Width = Width.Fill,
    /** How high it is. 0 is 240 on a screen of 466, and as much smaller as the screen is. */
    val height: Dp = 0.dp,
    /** Called when a person went to another page. */
    val onChange: ((Int) -> Unit)? = null,
    /** The index of the page that shows. */
    val chosen: Int = 0,
)

/** Where the pages of an [ArxCarousel] are written down. */
public interface ArxCarouselPages {
    /** Adds a page at the end. The [label] is what it is called to others. */
    public fun page(label: String, content: @Composable () -> Unit)
}

// What the components of one page are in
private class CarouselPage(carousel: ArxCarouselState, var index: Int) : Component() {
    override val name = "carousel page"

    init {
        parent = carousel
    }

    override fun measure(width: Float?) = Extent(0f, 0f)
}

/** What an app can do with an [ArxCarousel] after it was made. */
@Stable
public class ArxCarouselState(now: Int = 0) : ComponentState<ArxCarouselOptions>(ArxCarouselOptions()) {
    private var names by mutableStateOf(emptyList<String>())
    private val ids by derivedStateOf { unique(names.map(::idOf), "page") }
    private var at by mutableIntStateOf(max(0, now))
    private var start = 0f
    private val place = Tween(this, at.toFloat())

    /** The index of the page that shows. */
    public val now: Int get() = at

    override val name: String get() = "carousel"
    override val wantedId: String get() = options.id
    override val width: Width get() = options.width
    override val stops: Int get() = 1
    override val holds: Boolean get() = true

    override fun labelOf(options: ArxCarouselOptions): String = options.label

    internal fun take(names: List<String>) {
        if (names == this.names) return
        // The page that shows stays, wherever it is now
        val id = ids.getOrNull(at)
        this.names = names
        val to = if (id == null) -1 else ids.indexOf(id)
        val now = if (to >= 0) to else at.coerceIn(0, max(0, names.lastIndex))
        if (now != at) {
            at = now
            place.jump(at.toFloat())
        }
        changed()
    }

    override fun sayingOf(options: ArxCarouselOptions): Any? = options.chosen

    override fun assign(now: ArxCarouselOptions, first: Boolean) {
        show(now.chosen)
        if (first) place.jump(at.toFloat())
    }

    override fun save(): Any? = at

    override fun restore(saved: Any) {
        at = saved as? Int ?: return
        place.jump(at.toFloat())
    }

    /** Goes to a page from code. Doesn't call back. */
    public fun show(page: Int) {
        val to = if (names.isEmpty()) max(0, page) else page.coerceIn(0, names.lastIndex)
        place.go(to.toFloat(), theme.normal)
        if (to == at) return
        at = to
        changed()
    }

    // What a person did
    private fun go(page: Int) {
        val before = at
        show(page)
        if (at != before) options.onChange?.takeUnless { isGone }?.invoke(at)
    }

    override fun turned(steps: Int): Unit = go(at.plus(steps, names.lastIndex))

    // All that is given is one page. The composable of the same name can have more.
    @Composable
    override fun Present(
        options: ArxCarouselOptions,
        modifier: Modifier,
        reach: Reach,
        values: Values,
        content: (@Composable () -> Unit)?,
    ) {
        Pages(options, modifier, reach, values, if (content == null) emptyList() else listOf(options.label to content))
    }

    @Composable
    internal fun Pages(
        options: ArxCarouselOptions,
        modifier: Modifier,
        reach: Reach,
        values: Values,
        all: List<Pair<String, @Composable () -> Unit>>,
    ) {
        val names = all.map { it.first }
        remember(this) {
            take(names)
            true
        }
        SideEffect { take(names) }
        val density = LocalDensity.current.density
        val swipe = Modifier.draggable(
            rememberDraggableState { drag(it / density) },
            Orientation.Horizontal,
            enabled = this.enabled && LocalStage.current.metrics.input == Input.TouchAndDial,
            onDragStarted = { grab() },
            onDragStopped = { drop() },
        )
        super.Present(options, modifier.then(swipe), reach, values) {
            Layout(
                content = {
                    val keys = unique(names.map(::idOf), "page")
                    all.forEachIndexed { i, (_, content) ->
                        key(keys[i]) {
                            val page = remember(this) { CarouselPage(this, i) }
                            SideEffect { page.index = i }
                            CompositionLocalProvider(LocalParent provides page) { Stack(null, content = content) }
                        }
                    }
                },
                modifier = Modifier.clipToBounds(),
            ) { measurables, constraints ->
                val w = constraints.maxWidth
                val h = constraints.maxHeight
                val placed = measurables.map { it.measure(Constraints(minWidth = w, maxWidth = w, maxHeight = h)) }
                layout(w, h) {
                    placed.forEachIndexed { i, one -> one.place(((i - place.now) * w).roundToInt(), (h - one.height) / 2) }
                }
            }
        }
    }

    // The dial went to something on a page that doesn't show
    override fun reveal(inside: Component, stop: Int) {
        generateSequence(inside) { it.parent }.firstNotNullOfOrNull { it as? CarouselPage }?.let { go(it.index) }
    }

    private fun grab() {
        start = place.now
        place.jump(start)
    }

    private fun drag(by: Float) {
        if (usable) place.jump((place.now - by / max(1f, wide)).coerceIn(0f, max(0f, names.lastIndex.toFloat())))
    }

    // One page at a time, and only if it was meant: a sixth of the way is enough
    private fun drop() {
        val moved = place.now - start
        if (!usable) return place.go(at.toFloat(), theme.normal) // It was disabled or covered under the finger
        go(if (moved > 1 / 6f) at + 1 else if (moved < -1 / 6f) at - 1 else at)
    }

    override fun measure(width: Float?): Extent {
        val m = theme.metrics
        val high = if (options.height > 0.dp) options.height.value else if (m.tiny) m.high else theme.px(240)
        return Extent(width ?: m.column.value, high)
    }

    override fun contentBox(width: Float): Box = measure(width).let { Box(0f, 0f, it.w, max(1f, it.h - theme.dotsHeight)) }

    override fun paintAfter(pen: Pen) {
        val high = theme.dotsHeight
        pen.dots(Box(0f, tall - high, wide, high), names.size, place.now, behind)
    }

    private fun item(i: Int) = Item(ids[i], names[i], i == at)

    override fun describe(): List<Affordance> = listOf(about(Kind.List).window(names.size, at) { it.map(::item) })

    override fun voice(): Voice = Voice(
        label,
        state = joined(names.getOrElse(at) { "" }, "${at + 1} / ${names.size}"),
        range = Affordance("", kind = Kind.Range, value = at.toFloat(), max = max(0, names.lastIndex).toFloat()),
        enabled = enabled,
        put = { go(it.roundToInt()) },
    )

    override fun perform(id: String, operation: Operation): Outcome {
        when (operation) {
            is Operation.Move -> turned(operation.by)
            is Operation.Focus -> if (operation.index in names.indices) go(operation.index) else return Outcome.BadArguments
            is Operation.Select -> {
                if (operation.option.isEmpty()) return Outcome.Done
                val to = ids.indexOf(operation.option)
                if (to < 0) return Outcome.UnknownOption
                go(to)
            }
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }
}

/**
 * Pages beside each other to swipe through, with their own dots. [ArxCarouselOptions] says what each option does. What is
 * given as [chosen] is so: if the app doesn't take over a change that it is told, that is undone.
 *
 * ```
 * ArxCarousel(room, onChange = { room = it }) {
 *     page("Kitchen") { ArxStat("Kitchen", "21") }
 *     page("Attic") { ArxStat("Attic", "17") }
 * }
 * ```
 */
@Composable
public fun ArxCarousel(
    chosen: Int,
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    width: Width = Width.Fill,
    height: Dp = 0.dp,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    state: ArxCarouselState = remember { ArxCarouselState() },
    onChange: ((Int) -> Unit)? = null,
    pages: ArxCarouselPages.() -> Unit,
) {
    val options = ArxCarouselOptions(label, id, width, height, onChange, chosen)
    state.Pages(options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Said, listed(pages))
}

/** The same with a page of its own. The [state] has it, and keeps it when the activity is made again. */
@Composable
public fun ArxCarousel(
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    width: Width = Width.Fill,
    height: Dp = 0.dp,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    state: ArxCarouselState = rememberArxCarouselState(),
    onChange: ((Int) -> Unit)? = null,
    pages: ArxCarouselPages.() -> Unit,
) {
    val options = ArxCarouselOptions(label, id, width, height, onChange)
    state.Pages(options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Own, listed(pages))
}

internal fun listed(pages: ArxCarouselPages.() -> Unit): List<Pair<String, @Composable () -> Unit>> = buildList {
    object : ArxCarouselPages {
        override fun page(label: String, content: @Composable () -> Unit) {
            add(label to content)
        }
    }.pages()
}

/** The state of an [ArxCarousel]: which page shows, the first one being 0. It is kept when the activity is made again. */
@Composable
public fun rememberArxCarouselState(now: Int = 0): ArxCarouselState =
    rememberState({ ArxCarouselState() }) { ArxCarouselState(now) }

// --- List -------------------------------------------------------------------------------------------------------------

/** One thing in an [ArxList] or an [ArxRadial]. */
@Immutable
public data class ArxListItem(
    /** Its words. */
    val label: String = "",
    /** A second line below the label. */
    val detail: String = "",
    /** Drawn before its words. */
    val icon: Icon? = null,
    /** The colour of its icon. Danger also colours the label. */
    val tone: Tone = Tone.Neutral,
    /** Marks it as the one that is chosen now. */
    val chosen: Boolean = false,
    /** Its id. Made from its label if left out, so that each has another one. Give it for a list of more than 101. */
    val id: String = "",
)

/** What an [ArxList] is made from. */
@Immutable
public data class ArxListOptions(
    /** Drawn before the first item. */
    val title: String = "",
    /** Its id for others. Made from the title if left out. */
    val id: String = "",
    /** How many items there are. */
    val count: Int = 0,
    /**
     * Asked for the item at an index whenever it is needed. If it reads what Compose watches, such as a
     * `SnapshotStateList`, everyone hears of changes. If not, call [ArxListState.setCount].
     */
    val item: ((Int) -> ArxListItem)? = null,
    /** The index of the item that is in the window at first. Another one later brings that there. */
    val focused: Int = 0,
    /** Called when a person picked one. */
    val onPick: ((Int) -> Unit)? = null,
    /** Called when a person moved to another one without picking it. */
    val onFocus: ((Int) -> Unit)? = null,
)

/**
 * What an app can do with an [ArxList] after it was made. It stays with its row: when others come or go above that, the
 * dial and others are still on the same one, by its id. Only if that row is gone, they are on what is there now.
 */
@Stable
public class ArxListState : ComponentState<ArxListOptions>(ArxListOptions()) {
    private var many by mutableIntStateOf(0)
    private var renewed by mutableIntStateOf(0)
    private var fits by mutableStateOf<((ArxListItem) -> Boolean)?>(null)
    private var given by mutableStateOf<((Int) -> ArxListItem)?>(null)

    // Among those that are shown
    private var at by mutableIntStateOf(0)

    // The id of the row there, once there was one
    private var row by mutableStateOf<String?>(null)
    private val place = Tween(this, 0f)
    private val dragged = Dragged()

    // Which of all are shown. Null is all of them.
    private val shown: List<Int>? by derivedStateOf { fits?.let { fits -> (0 until many).filter { fits(own(it)) } } }
    private val total: Int get() = shown?.size ?: many

    private fun index(at: Int): Int = shown?.getOrNull(at) ?: at

    // Where the row is by now, from where it was outwards. -1 if it isn't shown.
    private val there: Int by derivedStateOf {
        val row = row
        val last = total - 1
        if (row == null || last < 0) return@derivedStateOf at.coerceIn(0, max(0, last))
        val near = (0..max(at, last)).asSequence().flatMap { sequenceOf(at - it, at + it) }
        near.firstOrNull { it in 0..last && names.at(index(it)) == row } ?: -1
    }

    private val now0: Int get() = if (there >= 0) there else at.coerceIn(0, max(0, total - 1))

    /** The index of the item in the window, among all of them. */
    public val now: Int get() = index(now0)

    /** How many items are shown. Fewer than there are while [showOnly] says so. */
    public val count: Int get() = total

    override val name: String get() = "list"
    override val wantedId: String get() = options.id
    override val stops: Int get() = if (total > 0) 1 else 0
    override val holds: Boolean get() = true
    override val keepsDial: Boolean get() = true
    override val marksFocus: Boolean get() = true

    override fun labelOf(options: ArxListOptions): String = options.title

    override fun accept(last: ArxListOptions?, now: ArxListOptions) {
        if (last?.count != now.count) many = max(0, now.count)
        if (last == null) {
            if (!restored) at = max(0, now.focused)
            follow()
            place.jump(now0.toFloat())
        } else if (last.focused != now.focused) {
            show(now.focused)
        }
    }

    // Goes to where the row is. Nothing on the screen moves.
    override fun follow() {
        if (total <= 0) return
        val gone = there < 0
        val to = now0
        if (to != at) {
            place.jump((place.now + to - at).coerceIn(0f, total - 1f))
            place.go(to.toFloat(), 0)
            at = to
        } else if (place.target > total - 1) {
            place.jump(to.toFloat())
        }
        // One that is only left out of a search is still what it is on, for when it shows again
        if (gone && fits != null && row?.let(names::find) != -1) return
        val before = row
        row = names.at(index(at))
        if (gone && before != null) stage?.renew(this)
    }

    override fun save(): Any? = arrayListOf(now, row ?: return null)

    override fun restore(saved: Any) {
        val (index, id) = saved as? List<*> ?: return
        at = index as? Int ?: return
        row = id as? String
    }

    private fun own(index: Int): ArxListItem {
        renewed // Asked again after setCount()
        return (options.item ?: given)?.invoke(index) ?: ArxListItem()
    }

    // One of those that are shown
    private fun item(at: Int): ArxListItem = own(index(at))

    private val names = Names({ many }) { i -> own(i).run { Item(id, label, chosen) } }

    /** Says from code what the items are, for a list that wasn't given any where it is composed. */
    public fun setItem(item: ((Int) -> ArxListItem)?) {
        given = item
        follow()
        changed()
    }

    /** Says how many items there are now. Call it also when items changed. */
    public fun setCount(count: Int) {
        many = max(0, count)
        renewed++
        follow()
        changed()
    }

    /**
     * Shows only the items that fit, such as those that someone searches for. Null shows all again. It asks for every
     * item. [ArxListOptions.onPick] still gets the number among all.
     */
    public fun showOnly(fits: ((ArxListItem) -> Boolean)?) {
        if (fits == null && this.fits == null) return
        this.fits = fits
        follow()
        changed()
    }

    /** Brings an item into the window from code, by its index among all. Doesn't call back. */
    public fun show(index: Int) {
        val to = shown?.indexOf(index) ?: index
        if (to >= 0) go(to)
    }

    private fun go(to: Int) {
        val next = to.coerceIn(0, max(0, total - 1))
        place.go(next.toFloat(), theme.quick * 3 / 2)
        if (next == now0) return
        at = next
        row = if (total > 0) names.at(index(next)) else null
        changed()
    }

    // What a person did without picking anything
    private fun move(to: Int) {
        val before = now0
        go(to)
        if (now0 != before) options.onFocus?.takeUnless { isGone }?.invoke(now)
    }

    private fun pick(at: Int) {
        options.onPick?.takeUnless { isGone }?.invoke(index(at))
    }

    override fun turned(steps: Int): Unit = move(now0.plus(steps, total - 1))

    override fun nextPart(): Boolean {
        if (total > 0) pick(now0)
        return true
    }

    override fun measure(width: Float?): Extent = theme.metrics.let { Extent(it.wide, it.high) }

    internal val rowHigh: Float get() = pitch

    private val pitch: Float
        get() {
            val t = theme
            val detail = !t.tiny && total > 0 && item(0).detail.isNotEmpty()
            val words = if (detail) t.body.cap + t.px(12) + t.small.cap + t.px(26) else 0f
            return max(words, t.control(Size.Medium) + if (t.tiny) 1f else t.px(if (detail) 24 else 8))
        }

    override fun paint(pen: Pen) {
        val t = theme
        val m = t.metrics
        val colors = t.colors
        val each = pitch
        val middle = tall / 2
        val column = min(wide, m.column.value + if (m.tiny) 6f else t.px(16))
        val at = if (total > 0) place.now else 0f // Without any it may wait for where it was
        val under = behind
        val one = t.skin.oneBit
        val looks = t.on(under).list

        // The window. What is in it is what a press picks.
        val look = looks.window.drawn(t).copy(deep = false)
        val window = Box((wide - column) / 2, middle - (each - t.px(4)) / 2, column, each - t.px(4))
        val round = min(t.controlRadius(window.h), t.px(36))
        if (total > 0) pen.box(window, round, look)
        // The dial would take hold of it. Held, the window itself is the mark.
        if (total > 0 && focusedStop >= 0 && !held) pen.focus(window, round, false)

        val pad = if (m.tiny) 4f else t.px(20)
        val from = max(-1, floor(at - middle / each).toInt() - 1)
        val to = min(total - 1, ceil(at + middle / each).toInt() + 1)
        for (i in from..to) {
            val away = i - at
            val y = middle + away * each
            val half = t.text.cap
            if (y + half < 0 || y - half > tall) continue
            val free = min(m.freeWidth(y - half, y + half) - if (m.round) t.px(30) else 0f, column)
            if (free < t.px(90)) continue
            val box = Box((wide - free) / 2, y - each / 2, free, each)
            // Fainter the further it is from the window
            val share = if (one) 0f else (FULL - (LEAD - abs(away) * each / middle * FADES).coerceIn(FARTHEST, FULL)) / (FULL - FARTHEST)
            fun ink(of: (RowInks) -> Color) = of(looks.beside).toward(of(looks.farthest), share)
            if (i < 0) {
                val face = if (m.tiny) t.small else t.title
                pen.text(face, options.title, box.copy(y = box.y - if (m.tiny) 0f else t.px(4)), Align.Center, ink(RowInks::text))
                continue
            }
            val item = item(i)
            val inside = abs(away) < 0.5f
            fun row(of: (RowInks) -> Color) = if (inside) of(looks.inside) else ink(of)
            val ink = row(if (item.tone == Tone.Danger) RowInks::danger else RowInks::text)
            var left = box.x + pad
            var right = box.right - pad
            item.icon?.let {
                val size = t.icon(Size.Medium)
                pen.icon(it, left + size / 2, y, size, row { inks -> inks.icons[item.tone] })
                left += size + t.wordsGap
            }
            if (item.chosen) {
                val size = t.icon(Size.Small)
                pen.icon(Icons.check, right - size / 2, y, size, row(RowInks::chosen), 1.4f)
                right -= size + t.wordsGap / 2
            }
            val face = t.body
            if (item.detail.isEmpty() || m.tiny) {
                pen.text(face, item.label, Box(left, box.y, right - left, box.h), Align.Left, ink)
            } else {
                val top = y - (face.cap + t.px(12) + t.small.cap) / 2
                pen.text(face, item.label, Box(left, top, right - left, face.cap), Align.Left, ink)
                val below = Box(left, top + face.cap + t.px(12), right - left, t.small.cap)
                pen.text(t.small, item.detail, below, Align.Left, row(RowInks::detail))
            }
        }
    }

    override val isTouched: Boolean get() = true

    override fun takesTouch(x: Float, y: Float): Boolean = true

    // Where a finger left it
    private fun settle(to: Float) {
        if (!takeDial()) return backToRow()
        move(to.roundToInt())
        place.go(to, theme.slow)
    }

    private fun backToRow(): Unit = place.go(now0.toFloat(), theme.quick)

    override fun touch(touch: Touch): Boolean {
        if (total <= 0) return false
        when (touch.phase) {
            Touch.Phase.Down -> {
                place.jump(place.now)
                dragged.down(place.now)
            }
            Touch.Phase.Drag -> {
                place.jump(dragged.drag(touch.dy, pitch, total, false))
                return true
            }
            Touch.Phase.Up -> settle(dragged.up(total, false))
            // One that was covered goes back to its row. After a tap, which may have stopped it between two, it goes to the nearest
            Touch.Phase.Cancel -> if (touch.dragging || !usable) backToRow() else settle(round(place.now).coerceIn(0f, max(0f, total - 1f)))
        }
        return false
    }

    override fun tapped(x: Float, y: Float) {
        if (!usable || total <= 0) return
        val to = (place.now + (y - tall / 2) / pitch).roundToInt()
        if (to !in 0 until total) return
        stage?.go(this, 0, true) {
            go(to)
            pick(to)
        }
    }

    override fun describe(): List<Affordance> =
        listOf(about(Kind.List).window(total, now0) { range -> shown?.let { all -> range.map { names.from(all[it]..all[it]).first() } } ?: names.from(range) })

    override fun voice(): Voice = Voice(
        label,
        state = if (total > 0) item(now0).label else null,
        range = Affordance("", kind = Kind.Range, value = now0.toFloat(), max = max(0f, total - 1f)),
        enabled = enabled,
        put = { move(it.roundToInt()) },
    )

    override fun voices(): List<Voice> = (max(0, now0 - NEAR)..min(total - 1, now0 + NEAR)).map { i ->
        val one = item(i)
        Voice(
            joined(one.label, one.detail),
            Part.Button,
            selected = one.chosen,
            enabled = enabled,
            press = {
                go(i)
                pick(i)
            },
            box = {
                val each = pitch
                val top = tall / 2 + (i - now0 - 0.5f) * each
                Box(0f, top.coerceIn(0f, tall), wide, ((top + each).coerceIn(0f, tall) - top.coerceIn(0f, tall)))
            },
        )
    }

    override fun perform(id: String, operation: Operation): Outcome {
        when (operation) {
            is Operation.Move -> if (total > 0) turned(operation.by) else return Outcome.NoEffect
            is Operation.Focus -> if (operation.index in 0 until total) move(operation.index) else return Outcome.BadArguments
            is Operation.Select -> {
                if (total <= 0) return Outcome.NoEffect
                val own = if (operation.option.isEmpty()) now else names.find(operation.option)
                val to = shown?.indexOf(own) ?: own
                if (to < 0) return Outcome.UnknownOption
                go(to)
                pick(to)
            }
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }

    private companion object {
        // How many items to each side a screen reader is told about
        const val NEAR = 4

        // How strong a row is: at first a little more than there is, less the further it is from the window, and never less than that
        // of the farthest
        const val FULL = 1f
        const val LEAD = 1.15f
        const val FADES = 0.7f
        const val FARTHEST = 0.62f
    }
}

/**
 * A list that fills the screen and turns behind a window in the middle. It only asks for the items it needs, so they can
 * be thousands. [ArxListOptions] says what each option does.
 */
@Composable
public fun ArxList(
    count: Int,
    modifier: Modifier = Modifier,
    title: String = "",
    id: String = "",
    focused: Int = 0,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    state: ArxListState = rememberArxListState(),
    onFocus: ((Int) -> Unit)? = null,
    onPick: ((Int) -> Unit)? = null,
    item: ((Int) -> ArxListItem)? = null,
) {
    Place(state, ArxListOptions(title, id, count, item, focused, onPick, onFocus), modifier, Reach(enabled, hidden, whyDisabled, learning))
}

/** The same with all its [items] at hand. */
@Composable
public fun ArxList(
    items: List<ArxListItem>,
    modifier: Modifier = Modifier,
    title: String = "",
    id: String = "",
    focused: Int = 0,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    state: ArxListState = rememberArxListState(),
    onFocus: ((Int) -> Unit)? = null,
    onPick: ((Int) -> Unit)? = null,
) {
    val item = remember(items) { { i: Int -> items[i] } }
    Place(state, ArxListOptions(title, id, items.size, item, focused, onPick, onFocus), modifier, Reach(enabled, hidden, whyDisabled, learning))
}

/** The state of an [ArxList]: which item is in its window. It is kept when the activity is made again. */
@Composable
public fun rememberArxListState(): ArxListState =
    rememberState({ ArxListState() }) { ArxListState() }

// --- Wheel ------------------------------------------------------------------------------------------------------------

/** What an [ArxWheel] is made from. */
@Immutable
public data class ArxWheelOptions(
    /** What is chosen here, for others. It isn't drawn. */
    val label: String = "",
    /** Its id for others. Made from the label if left out. */
    val id: String = "",
    /** The values. Their ids are made from them, unless there are [ids]. */
    val items: List<String> = emptyList(),
    /** With [item]: how many there are. Otherwise it follows [items]. */
    val count: Int = 0,
    /** In place of [items]: asked for the value at an index. */
    val item: ((Int) -> String)? = null,
    /** The index of the one that is chosen. */
    val chosen: Int = 0,
    /** How many are seen at once. */
    val rows: Int = 3,
    /** The first one follows the last. */
    val loops: Boolean = false,
    /** How wide it is. */
    val width: Width = Width.Natural,
    /** Called when a person chose another one. */
    val onChange: ((Int) -> Unit)? = null,
    override val changed: Boolean = false,
    override val now: String = "",
    /** The ids of the values for others, in their order. Made from their words if left out. For words that are translated. */
    val ids: List<String> = emptyList(),
    /** The id of the item that it is put back to: `reset()` of its state. Others get it. */
    val resetTo: String = "",
) : ArxValueOptions

internal val Theme.wheelPitch: Float get() = title.cap + if (tiny) 6f else px(32)

// What is in the middle of a wheel
internal fun Pen.wheelWindow(box: Box, behind: Color) {
    val look = theme.on(behind).wheel.window
    if (look.fill.isSpecified) {
        rect(box, min(theme.controlRadius(box.h), theme.px(24)), look.fill)
    } else {
        rect(Box(box.x, box.y, box.w, theme.line), 0f, look.line)
        rect(Box(box.x, box.bottom - theme.line, box.w, theme.line), 0f, look.line)
    }
}

internal fun Pen.wheel(box: Box, at: Float, count: Int, loops: Boolean, behind: Color, item: (Int) -> String) {
    val t = theme
    val each = t.wheelPitch
    val half = box.h / 2 / each
    val on = t.on(behind)
    // Fainter the further it is from the middle
    val fading = on.wheel.fading
    fun beside(share: Float) = fading[(share * fading.lastIndex).roundToInt().coerceIn(fading.indices)]
    for (i in ceil(at - half - 0.4f).toInt()..floor(at + half + 0.4f).toInt()) {
        if (!loops && i !in 0 until count) continue
        val away = abs(i - at)
        val y = box.cy + (i - at) * each
        if (y - t.title.cap / 2 < box.y || y + t.title.cap / 2 > box.bottom) continue
        val ink = if (away < 0.5f) on.wheel.window.ink else beside(away / half)
        text(t.title, item(if (loops) around(i, count) else i), Box(box.x, y - each / 2, box.w, each), Align.Center, ink)
    }
}

/** What an app can do with an [ArxWheel] after it was made. */
@Stable
public class ArxWheelState(chosen: Int = 0) : ComponentState<ArxWheelOptions>(ArxWheelOptions()), ArxValueState {
    private var at by mutableIntStateOf(max(0, chosen))
    private val place = Tween(this, 0f)
    private val dragged = Dragged()

    /** The index of the chosen one. Before there are any, it is the one that will be. */
    public val chosen: Int get() = at

    override val name: String get() = "wheel"
    override val wantedId: String get() = options.id
    override val width: Width get() = options.width
    override val stops: Int get() = 1
    override val holds: Boolean get() = true
    private val count: Int get() = countOf(options)

    private fun countOf(options: ArxWheelOptions): Int = if (options.item != null) max(0, options.count) else options.items.size

    override fun labelOf(options: ArxWheelOptions): String = options.label

    // What is chosen, for when others come before it
    private var kept: String? = null

    // Its id, or its words if it has none
    private fun keyOf(index: Int): String = options.ids.getOrElse(index) { "" }.ifEmpty { item(index) }

    // Goes to where what is chosen is by now, from where it was outwards. If it is gone something else is in the middle, so
    // whoever meant what was there has to be told. What was said to be chosen before there was anything counts once there is.
    override fun follow() {
        val last = count - 1
        if (last < 0) return
        val kept = kept
        val found = when {
            kept == null || at <= last && keyOf(at) == kept -> min(at, last)
            else -> (0..max(at, last)).asSequence().flatMap { sequenceOf(at - it, at + it) }.firstOrNull { it in 0..last && keyOf(it) == kept }
        }
        val to = found ?: min(at, last)
        if (to != at) {
            at = to
            place.jump(at.toFloat())
        }
        this.kept = keyOf(at)
        if (found == null) stage?.renew(this)
    }

    // Around and around it stands somewhere beyond its end, which is another place once there are more or fewer
    override fun accept(last: ArxWheelOptions?, now: ArxWheelOptions) {
        val before = last?.let(::countOf) ?: return
        if (!now.loops || before == count || before <= 0 || hasHand()) return
        place.jump(place.now.mod(before.toFloat()))
        place.go(rest, theme.normal)
    }

    override fun sayingOf(options: ArxWheelOptions): Any? = options.chosen

    override fun assign(now: ArxWheelOptions, first: Boolean): Unit = choose(now.chosen)

    override fun begin(): Unit = place.jump(at.toFloat())

    override fun save(): Any? = at

    override fun restore(saved: Any) {
        at = saved as? Int ?: return
    }

    private fun item(index: Int): String = options.item?.invoke(index) ?: options.items.getOrElse(index) { "" }

    private val names = Names({ count }) { Item(options.ids.getOrElse(it) { "" }, item(it)) }

    /** Chooses from code. One that isn't there is the nearest end, as something is always in the middle. Doesn't call back. */
    public fun choose(index: Int) {
        if (waits { choose(index) }) return
        val to = max(0, if (begun && count > 0) min(index, count - 1) else index)
        if (to == at) return
        at = to
        kept = if (to < count) keyOf(to) else null
        place.go(rest, theme.normal)
        changed()
    }

    // Where the wheel stands for the chosen one
    private val rest: Float get() = place(at)

    private fun place(index: Int) = if (options.loops) nearest(place.now, index, count) else index.toFloat()

    // As a part of a picker whose value isn't there it has two hyphens in its middle, and none of its items is chosen. Where there is none a hand begins with the one that it is on. Where nobody knows it a step does nothing, and who says which one sets it
    private var there by mutableStateOf(There.Value)

    internal fun showAs(there: There) {
        if (there == this.there) return
        this.there = there
        changed()
    }

    // A finger pulls its rows
    private var rolls by mutableStateOf(false)

    // What a person did
    private fun put(to: Float) {
        place.go(to, theme.normal)
        val index = around(to.roundToInt(), count)
        if (index == at && there == There.Value) return
        at = index
        kept = keyOf(index)
        changed()
        outdated()
        options.onChange?.takeUnless { isGone }?.invoke(index)
    }

    /** Back to [ArxWheelOptions.resetTo], as if a person did it: calls back if that is another one. Nothing if there is no such item. */
    public fun reset() {
        val to = if (options.resetTo.isEmpty() || !enabled) -1 else names.find(options.resetTo)
        if (to in 0 until count) put(place(to))
    }

    override fun turned(steps: Int) {
        if (count <= 0 || !known) return
        // Once around is where it was
        put(if (options.loops) round(place.target) + steps.rem(count) else at.plus(steps, count - 1).toFloat())
    }

    override fun measure(width: Float?): Extent {
        val t = theme
        val high = options.rows * t.wheelPitch
        if (width != null) return Extent(width, high)
        val widest = (0 until min(count, 200)).maxOfOrNull { t.title.width(item(it)) } ?: 0f
        return Extent(min(widest + if (t.tiny) 8f else t.px(56), t.metrics.column.value), high)
    }

    override fun paint(pen: Pen) {
        val each = theme.wheelPitch
        val window = Box(0f, (tall - each) / 2, wide, each)
        pen.wheelWindow(window, behind)
        if (there != There.Value && !rolls) {
            pen.text(theme.title, "--", window, Align.Center, theme.on(behind).wheel.window.ink)
        } else if (count > 0) {
            pen.wheel(bounds, place.now, count, options.loops, behind, ::item)
        }
    }

    override fun touch(touch: Touch): Boolean {
        if (count <= 0 || !known) return false
        if (touch.phase != Touch.Phase.Drag) rolls = false
        when (touch.phase) {
            Touch.Phase.Down -> dragged.down(place.now)
            Touch.Phase.Drag -> if (touch.along || takenBefore(touch)) {
                if (takeDial()) {
                    fingerHas()
                    rolls = true
                    place.jump(dragged.drag(touch.dy, theme.wheelPitch, count, options.loops))
                }
                return true
            }
            Touch.Phase.Up -> put(dragged.up(count, options.loops))
            Touch.Phase.Cancel -> if (touch.dragging) place.go(rest, theme.normal)
        }
        return false
    }

    override fun tapped(x: Float, y: Float) {
        val rows = ((y - tall / 2) / theme.wheelPitch).roundToInt()
        reach(0) { if (rows != 0) turned(rows) }
    }

    override fun describe(): List<Affordance> =
        listOf(
            about(Kind.List).window(count, at, isChoice = true) { range ->
                names.from(range).mapIndexed { i, one -> one.copy(chosen = range.first + i == at && there == There.Value) }
            }.let { if (there == There.Value) it else it.copy(focused = -1) }.asChoice(options.resetTo),
        )

    override fun voice(): Voice = Voice(
        label,
        state = if (!known) word(Word.NotKnown) else if (there == There.None) word(Word.NotSet) else if (count > 0) item(at) else null,
        range = if (known) Affordance("", kind = Kind.Range, value = at.toFloat(), max = max(0f, count - 1f)) else null,
        enabled = enabled,
        put = if (known) ({ if (count > 0) put(place(it.roundToInt().coerceIn(0, count - 1))) }) else null,
    )

    private val known: Boolean get() = there != There.Unknown

    override fun perform(id: String, operation: Operation): Outcome {
        when (operation) {
            is Operation.Move -> if (count > 0 && known) turned(operation.by) else return Outcome.NoEffect
            is Operation.Focus ->
                if (operation.index in 0 until count) put(place(operation.index)) else return Outcome.BadArguments
            is Operation.Select -> {
                if (count <= 0) return Outcome.NoEffect
                if (operation.option.isEmpty()) return if (there == There.Value) Outcome.Done else Outcome.UnknownOption // What is in the middle is chosen already
                val to = names.find(operation.option)
                if (to < 0) return Outcome.UnknownOption
                put(place(to))
            }
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }
}

/**
 * A few values that turn behind a window; the one in the middle is chosen. For many, give no [items] but [count] and
 * [item]. [ArxWheelOptions] says what each option does. What is given as [chosen] is so: if the app doesn't take over
 * a change that it is told, that is undone.
 */
@Composable
public fun ArxWheel(
    items: List<String>,
    chosen: Int,
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    count: Int = 0,
    item: ((Int) -> String)? = null,
    rows: Int = 3,
    loops: Boolean = false,
    width: Width = Width.Natural,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    ids: List<String> = emptyList(),
    resetTo: String = "",
    state: ArxWheelState = remember { ArxWheelState() },
    onChange: ((Int) -> Unit)? = null,
) {
    val options = ArxWheelOptions(label, id, items, count, item, chosen, rows, loops, width, onChange, changed, now, ids, resetTo)
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning))
}

/**
 * The same with a value of its own. The [state] has it, knows where it starts, and keeps it when the activity is made
 * again.
 */
@Composable
public fun ArxWheel(
    items: List<String>,
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    count: Int = 0,
    item: ((Int) -> String)? = null,
    rows: Int = 3,
    loops: Boolean = false,
    width: Width = Width.Natural,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    ids: List<String> = emptyList(),
    resetTo: String = "",
    state: ArxWheelState = rememberArxWheelState(),
    onChange: ((Int) -> Unit)? = null,
) {
    val options = ArxWheelOptions(
        label = label,
        id = id,
        items = items,
        count = count,
        item = item,
        rows = rows,
        loops = loops,
        width = width,
        onChange = onChange,
        changed = changed,
        now = now,
        ids = ids,
        resetTo = resetTo,
    )
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Own)
}

/** The state of an [ArxWheel] that has a value of its own. It is kept when the activity is made again. */
@Composable
public fun rememberArxWheelState(chosen: Int = 0): ArxWheelState =
    rememberState({ ArxWheelState() }) { ArxWheelState(chosen) }

// --- What opens a list ------------------------------------------------------------------------------------------------

/** Something that opens a list to pick from. */
@Stable
public abstract class OpeningState<O : Any> internal constructor(initial: O) : ComponentState<O>(initial) {
    internal abstract val items: List<ArxListItem>
    internal open val picked: Int get() = -1
    internal open val radial: Boolean get() = false

    // What it is called to others, if that is more than what is drawn
    internal var toOthers: String by mutableStateOf("")
    override val ownName: String get() = toOthers.ifEmpty { label }

    // What it opened, and what was in the window then
    private var opened: ArxChooserState? = null
    private var first = 0

    internal abstract fun pick(index: Int)

    override val stops: Int get() = 1
    override val idEnds: List<String> get() = listOf(OPTIONS)

    override fun activate(stop: Int): Unit = open()

    /** Opens the list, as a press does. Disabled, or if it is open, it does nothing. */
    public fun open() {
        val stage = stage ?: return
        if (items.isEmpty() || !enabled || opened?.let { it in stage.floating } == true) return
        first = max(0, picked)
        opened = chooser(list()).also { stage.show(it, this) }
    }

    internal open fun chooser(options: ArxChooserOptions): ArxChooserState = ArxChooserState(options)

    private fun list(): ArxChooserOptions {
        val list = ArxListOptions(
            title = called,
            count = items.size,
            item = { i -> items.getOrElse(i) { ArxListItem() }.copy(chosen = i == picked) },
            focused = first,
            onPick = { i -> if (i in items.indices && enabled && offered && stage?.find(id) === this) pick(i) },
        )
        return ArxChooserOptions(id + OPTIONS, id, list, radial)
    }

    // Others can be chosen while it is open
    override fun accept(last: O?, now: O) {
        val open = opened?.takeIf { it in stage?.floating.orEmpty() } ?: return
        if (items.isEmpty()) open.close() else open.take(list())
    }

    // Nobody chooses for what can't be used any more
    override fun reachChanged() {
        if (!inReach) opened?.close()
    }

    override fun removed() {
        opened?.close()
        opened = null
    }

    override fun describe(): List<Affordance> {
        val now = items.getOrNull(picked)?.label
        val said = if (now == null) called else if (called.isEmpty()) now else word(Word.LabelAndValue, called, now)
        val all = items
        val list = about(Kind.List).copy(id = id + OPTIONS, changed = false, now = "").window(all.size, max(0, picked)) { range ->
            range.map { i -> all[i].run { Item(id, label, i == picked) } }
        }
        // Whoever chooses keeps where they are to themselves
        return listOf(about(Kind.Action).copy(label = said, chooseFrom = id + OPTIONS), list.copy(focused = -1))
    }

    override fun voice(): Voice =
        Voice(called, Part.DropdownList, state = items.getOrNull(picked)?.label, enabled = enabled, press = { reach(0) })

    override fun perform(id: String, operation: Operation): Outcome {
        if (operation !is Operation.Invoke || id != this.id) return Outcome.Unsupported // The list only says what there is
        if (operation.option.isEmpty()) {
            if (items.isEmpty()) return Outcome.NoEffect
            open()
            return Outcome.Done
        }
        val index = items.indexOfFirst { it.id == operation.option }
        if (index < 0) return Outcome.UnknownOption
        pick(index)
        return Outcome.Done
    }

    private companion object {
        const val OPTIONS = "-options"
    }
}

/** What an [ArxSelect] is made from. */
@Immutable
public data class ArxSelectOptions(
    /** Drawn above what is chosen, and the title of the list. */
    val label: String = "",
    /** Its id for others. Made from the label if left out. */
    val id: String = "",
    /** What can be chosen, in order. */
    val choices: List<Choice> = emptyList(),
    /** The index of the one that is chosen. -1 is none. */
    val chosen: Int = 0,
    /** Drawn while nothing is chosen. The kit has a word for it if left out. */
    val hint: String? = null,
    /** How wide it is. */
    val width: Width = Width.Fill,
    /** Called when a person chose another one. */
    val onChange: ((Int) -> Unit)? = null,
    override val changed: Boolean = false,
    override val now: String = "",
) : ArxValueOptions

/** One of several that stand in a list, which opens to choose another. */
@Stable
public abstract class SelectingState<O : ArxValueOptions> internal constructor(initial: O, chosen: Int) : OpeningState<O>(initial), ArxValueState {
    // What the options of all of them have
    internal class Given(val choices: List<Choice>, val chosen: Int, val hint: String?, val told: ((Int) -> Unit)?)

    internal abstract fun givenOf(options: O): Given

    // At its end
    internal abstract val mark: Icon

    private var all by mutableStateOf(emptyList<ArxListItem>())
    private var at by mutableIntStateOf(chosen)

    /** The index of the chosen one, or -1 for none. */
    public val chosen: Int get() = if (at in all.indices || !begun) at else -1

    override val items: List<ArxListItem> get() = all
    override val picked: Int get() = chosen

    override fun accept(last: O?, now: O) {
        val choices = givenOf(now).choices
        if (last == null || givenOf(last).choices != choices) {
            val wasEmpty = all.isEmpty()
            val one = all.getOrNull(at)?.id
            all = choices.named().map { ArxListItem(it.label, icon = it.icon, id = it.id) }
            at = keptChosen(at, wasEmpty, one, all.map { it.id })
        }
        super.accept(last, now)
    }

    override fun sayingOf(options: O): Any? = givenOf(options).chosen

    override fun assign(now: O, first: Boolean): Unit = choose(givenOf(now).chosen)

    override fun save(): Any? = at

    override fun restore(saved: Any) {
        at = saved as? Int ?: return
    }

    /**
     * Chooses from code; -1, or one that isn't there, chooses none. Doesn't call back. Before there is anything to choose from, it counts once there
     * is.
     */
    public fun choose(index: Int) {
        val to = meantBy(index, if (begun) all.size else 0)
        if (to == at) return
        at = to
        changed()
    }

    override fun pick(index: Int) {
        if (index == at) return
        choose(index)
        givenOf(options).told?.invoke(index)
    }

    override fun measure(width: Float?): Extent {
        val t = theme
        val widest = all.maxOfOrNull { t.body.width(it.label) } ?: 0f
        val natural = min(widest + t.icon(Size.Small) + 2 * t.metrics.pad + t.wordsGap, t.metrics.column.value)
        val words = if (label.isEmpty() || t.tiny) 0f else t.small.cap + t.body.cap + t.px(46)
        return Extent(width ?: natural, max(t.control(Size.Medium), words))
    }

    override fun stopRadius(stop: Int): Float = min(theme.controlRadius(tall), theme.px(24))

    override fun paint(pen: Pen) {
        val t = theme
        val one = t.skin.oneBit
        val variant = if (one || t.skin.surface == Surface.Paper) Variant.Outline else Variant.Soft
        val look = controlLook(t, variant, Tone.Neutral, standing, behind).copy(deep = false)
        pen.box(bounds, stopRadius(0), look)
        val on = t.on(if (look.filled) look.fill else behind)
        val pad = if (t.tiny) 4f else t.metrics.pad
        val size = t.icon(Size.Small)
        pen.icon(mark, wide - pad - size / 2, tall / 2, size, if (one) look.ink else on.marks.neutral)
        var left = pad
        val right = wide - pad - size - t.wordsGap
        val now = all.getOrNull(at)
        now?.icon?.let {
            val icon = t.icon(Size.Medium)
            pen.icon(it, left + icon / 2, tall / 2, icon, if (one) look.ink else on.marks.primary)
            left += icon + t.wordsGap
        }
        val value = now?.label ?: givenOf(options).hint ?: word(Word.Choose)
        val quiet = if (one) look.ink else on.muted
        val ink = if (now != null) look.ink else quiet
        if (label.isEmpty() || t.tiny) return pen.text(t.body, value, Box(left, 0f, right - left, tall), Align.Left, ink)
        val top = (tall - (t.small.cap + t.px(14) + t.body.cap)) / 2
        pen.text(t.small, t.caps(label), Box(left, top, right - left, t.small.cap), Align.Left, quiet)
        pen.text(t.body, value, Box(left, top + t.small.cap + t.px(14), right - left, t.body.cap), Align.Left, ink)
    }
}

/** What an app can do with an [ArxSelect] after it was made. */
@Stable
public class ArxSelectState(chosen: Int = 0) : SelectingState<ArxSelectOptions>(ArxSelectOptions(), chosen) {
    override val name: String get() = "select"
    override val wantedId: String get() = options.id
    override val width: Width get() = options.width
    override val mark: Icon get() = Icons.chevronDown

    override fun labelOf(options: ArxSelectOptions): String = options.label

    override fun givenOf(options: ArxSelectOptions): Given = options.run { Given(choices, chosen, hint, onChange) }
}

/**
 * Shows what is chosen, and opens a list to choose another. [ArxSelectOptions] says what each option does. What is
 * given as [chosen] is so: if the app doesn't take over a change that it is told, that is undone.
 */
@Composable
public fun ArxSelect(
    choices: List<Choice>,
    chosen: Int,
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    hint: String? = null,
    width: Width = Width.Fill,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    state: ArxSelectState = remember { ArxSelectState() },
    onChange: ((Int) -> Unit)? = null,
) {
    val options = ArxSelectOptions(label, id, choices, chosen, hint, width, onChange, changed, now)
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning))
}

/**
 * The same with a value of its own. The [state] has it, knows where it starts, and keeps it when the activity is made
 * again.
 */
@Composable
public fun ArxSelect(
    choices: List<Choice>,
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    hint: String? = null,
    width: Width = Width.Fill,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    state: ArxSelectState = rememberArxSelectState(),
    onChange: ((Int) -> Unit)? = null,
) {
    val options = ArxSelectOptions(
        label = label,
        id = id,
        choices = choices,
        hint = hint,
        width = width,
        onChange = onChange,
        changed = changed,
        now = now,
    )
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Own)
}

/** The state of an [ArxSelect] that has a value of its own. It is kept when the activity is made again. */
@Composable
public fun rememberArxSelectState(chosen: Int = 0): ArxSelectState =
    rememberState({ ArxSelectState() }) { ArxSelectState(chosen) }

/** One thing to do in an [ArxMenu]. */
@Immutable
public data class ArxMenuItem(
    /** Its words. */
    val label: String = "",
    /** Drawn before the words, or alone in a circle. */
    val icon: Icon? = null,
    /** Danger for what can't be undone. */
    val tone: Tone = Tone.Neutral,
    /** Its id. Made from its label if left out. */
    val id: String = "",
    /** Called when it was picked. */
    val onPress: (() -> Unit)? = null,
)

/** What an [ArxMenu] is made from. */
@Immutable
public data class ArxMenuOptions(
    /** Its words, and the title of the list. The kit has a word for others if left out. */
    val label: String = "",
    /** Its id for others. Made from the label if left out. */
    val id: String = "",
    /** Alone it is a round button. Three dots if there is neither label nor icon. */
    val icon: Icon? = null,
    /** What can be done, in order. */
    val items: List<ArxMenuItem> = emptyList(),
    /** Opens them in a circle, which holds up to eight. */
    val radial: Boolean = false,
    /** How strongly it is drawn. */
    val variant: Variant = Variant.Soft,
    /** Whether the label is drawn. */
    val showsLabel: Boolean = true,
)

/** What an app can do with an [ArxMenu] after it was made. */
@Stable
public class ArxMenuState : OpeningState<ArxMenuOptions>(ArxMenuOptions()) {
    override val name: String get() = "menu"
    override val wantedId: String get() = idOr(options.id, options.label, "more")
    override val ownName: String get() = label.ifEmpty { word(Word.More) }
    override val radial: Boolean get() = options.radial
    override val items: List<ArxListItem>
        get() {
            val ids = unique(options.items.map { it.id.ifEmpty { idOf(it.label) } })
            return options.items.mapIndexed { i, one -> ArxListItem(one.label, icon = one.icon, tone = one.tone, id = ids[i]) }
        }
    private val words: Boolean get() = options.showsLabel && options.label.isNotEmpty()

    override fun labelOf(options: ArxMenuOptions): String = options.label

    override fun pick(index: Int) {
        options.items[index].onPress?.invoke()
    }

    override fun measure(width: Float?): Extent {
        val t = theme
        val high = t.control(Size.Medium)
        if (!words) return Extent(high, high + t.edge)
        val gap = t.wordsGap * 2 / 3
        val icon = if (options.icon != null) t.icon(Size.Small) + gap else 0f
        val wanted = t.body.width(label) + icon + t.icon(Size.Small) * 0.8f + gap + high * 0.75f
        return Extent(min(wanted, t.metrics.column.value), high + t.edge)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val look = controlLook(t, options.variant, Tone.Neutral, standing, behind)
        val box = pen.box(bounds, t.controlRadius(tall - t.edge), look)
        if (!words) return pen.icon(options.icon ?: Icons.more, box.cx, box.cy, t.icon(Size.Medium), look.ink)
        val size = t.icon(Size.Small)
        val gap = t.wordsGap * 2 / 3
        val arrow = size * 0.8f
        val pad = t.control(Size.Medium) * 3 / 8
        var left = box.x + pad
        options.icon?.let {
            pen.icon(it, left + size / 2, box.cy, size, look.ink)
            left += size + gap
        }
        pen.icon(Icons.chevronDown, box.right - pad - arrow / 2, box.cy, arrow, look.ink)
        pen.text(t.body, label, Box(left, box.y, box.right - pad - arrow - gap - left, box.h), Align.Left, look.ink)
    }
}

/** A button that opens a list of things to do. [ArxMenuOptions] says what each option does. */
@Composable
public fun ArxMenu(
    items: List<ArxMenuItem>,
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    icon: Icon? = null,
    radial: Boolean = false,
    variant: Variant = Variant.Soft,
    showsLabel: Boolean = true,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    state: ArxMenuState = remember { ArxMenuState() },
) {
    Place(state, ArxMenuOptions(label, id, icon, items, radial, variant, showsLabel), modifier, Reach(enabled, hidden, whyDisabled, learning))
}

// --- Radial -----------------------------------------------------------------------------------------------------------

internal const val RADIAL_ITEMS = ArxCatalogue.RADIAL_MOST

/** What an [ArxRadial] is made from. */
@Immutable
public data class ArxRadialOptions(
    /** In the middle until something has the focus. */
    val label: String = "",
    /** Its id for others. Made from the label if left out. */
    val id: String = "",
    /** What is in the circle, clockwise from the top. Only the first eight are used. Without an icon it is initials. */
    val items: List<ArxListItem> = emptyList(),
    /** How wide and high it is. 0 is the whole screen. */
    val size: Dp = 0.dp,
    /**
     * A finger that comes down beside its items, in the middle of them or outside, isn't for it, but for what is behind, as if nothing were there. For an app that puts it into a scene of its own, over
     * something else that takes fingers. What a finger began on stays with it wherever it goes. The dial, keys and others don't notice.
     */
    val letsThrough: Boolean = false,
    /** Called when a person pressed one. */
    val onPick: ((Int) -> Unit)? = null,
)

/** Holds an [ArxRadial]. What an app can do with it is what all components have. */
@Stable
public class ArxRadialState : ComponentState<ArxRadialOptions>(ArxRadialOptions()) {
    private var items by mutableStateOf(emptyList<ArxListItem>())

    override val name: String get() = "radial"
    override val wantedId: String get() = options.id
    override val stops: Int get() = items.size

    override fun nameOf(stop: Int): Any? = items.getOrNull(stop)?.id

    override fun labelOf(options: ArxRadialOptions): String = options.label

    override fun accept(last: ArxRadialOptions?, now: ArxRadialOptions) {
        if (last?.items == now.items) return
        val some = now.items.take(RADIAL_ITEMS)
        val ids = unique(some.map { it.id.ifEmpty { idOf(it.label) } })
        items = some.mapIndexed { i, one -> one.copy(id = ids[i]) }
    }

    override fun activate(stop: Int) {
        options.onPick?.takeUnless { isGone }?.invoke(stop)
    }

    override val letsThrough: Boolean get() = options.letsThrough

    override fun drawn(density: Float): Path = Path().apply { for (stop in 0 until stops) addRect(stopBox(stop).pixels(density)) }

    override fun measure(width: Float?): Extent {
        val size = if (options.size > 0.dp) options.size.value else min(theme.metrics.wide, theme.metrics.high)
        return Extent(size, size)
    }

    override fun stopBox(stop: Int): Box {
        val t = theme
        val count = max(1, stops)
        val size = if (t.tiny) {
            t.control(Size.Small)
        } else {
            t.control(if (count > 6) Size.Medium else Size.Large) * min(1f, wide / t.px(400))
        }
        val edge = if (t.tiny) 1f else if (options.size > 0.dp) t.focusReach else max(t.px(34), t.metrics.top)
        val radius = wide / 2 - size / 2 - edge
        val angle = 360f * stop / count
        return Box(circleX(wide / 2, radius, angle) - size / 2, circleY(wide / 2, radius, angle) - size / 2, size, size)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val now = if (pressed) pressedStop else focusedStop
        items.forEachIndexed { i, item ->
            val box = stopBox(i)
            val lit = i == now || item.chosen
            val variant = if (lit) Variant.Solid else if (t.skin.oneBit) Variant.Outline else Variant.Soft
            val look = controlLook(t, variant, if (lit) Tone.Primary else item.tone, Now(), behind)
            pen.box(box, stopRadius(i), look.copy(deep = false, shines = false))
            if (item.icon != null) {
                pen.icon(item.icon, box.cx, box.cy, box.h * 0.48f, look.ink)
            } else {
                pen.text(t.small, initials(item.label), box, Align.Center, look.ink)
            }
        }
        val room = wide - 2 * (stopBox(0).h + if (t.tiny) 3f else t.px(56))
        val some = items.getOrNull(now)
        val words = some?.label ?: label
        val face = if (!t.tiny && t.title.width(words) <= room) t.title else t.body
        val lines = face.wrap(words, room, 2)
        val high = face.height(lines.size)
        val ink = if (some != null) t.colors.background.on else t.on(behind).muted
        pen.lines(face, lines, Box((wide - room) / 2, (tall - high) / 2, room, high), Align.Center, ink)
    }

    override fun describe(): List<Affordance> =
        listOf(
            about(Kind.List).window(stops, max(0, focusedStop)) { range ->
                range.map { i -> items[i].run { Item(id, label, chosen) } }
            },
        )

    override fun voice(): Voice? = if (label.isEmpty()) null else Voice(label)

    override fun voices(): List<Voice> = items.mapIndexed { i, one ->
        Voice(one.label, Part.Button, selected = one.chosen, enabled = enabled, press = { reach(i) }, box = { stopBox(i) })
    }

    override fun perform(id: String, operation: Operation): Outcome {
        val now = max(0, focusedStop)
        when (operation) {
            is Operation.Move, is Operation.Focus -> {
                if (operation is Operation.Move && stops == 0) return Outcome.NoEffect
                val to = if (operation is Operation.Move) {
                    now.plus(operation.by, stops - 1)
                } else {
                    (operation as Operation.Focus).index
                }
                if (to !in 0 until stops) return Outcome.BadArguments
                stage?.turnTo(this, to)
                changed()
            }
            is Operation.Select -> {
                if (stops == 0) return Outcome.NoEffect
                val to = if (operation.option.isEmpty()) now else items.indexOfFirst { it.id == operation.option }
                if (to !in 0 until stops) return Outcome.UnknownOption
                activate(to)
            }
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }
}

/**
 * A few things in a circle, with the name of the focused one in the middle. [ArxRadialOptions] says what each option does.
 */
@Composable
public fun ArxRadial(
    items: List<ArxListItem>,
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    size: Dp = 0.dp,
    letsThrough: Boolean = false,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    state: ArxRadialState = remember { ArxRadialState() },
    onPick: ((Int) -> Unit)? = null,
) {
    Place(state, ArxRadialOptions(label, id, items, size, letsThrough, onPick), modifier, Reach(enabled, hidden, whyDisabled, learning))
}

// --- Accordion --------------------------------------------------------------------------------------------------------

/** What an [ArxAccordion] is made from. */
@Immutable
public data class ArxAccordionOptions(
    /** The heading. */
    val label: String = "",
    /** Its id for others. Made from the label if left out. */
    val id: String = "",
    /** Drawn before the heading. */
    val icon: Icon? = null,
    /** What it hides, unless it has content. */
    val text: String = "",
    /** Whether it is open. */
    val open: Boolean = false,
    /** Opening it by a tap or the dial closes the ones beside it that say the same, and calls them back. */
    val alone: Boolean = true,
    /** Called when a person opened or closed it. */
    val onChange: ((Boolean) -> Unit)? = null,
)

/** What an app can do with an [ArxAccordion] after it was made. */
@Stable
public class ArxAccordionState(open: Boolean = false) : TogglingState<ArxAccordionOptions>(ArxAccordionOptions(), open) {
    private var lines = emptyList<String>()
    internal var filled by mutableStateOf(false)

    override val name: String get() = "accordion"
    override val wantedId: String get() = options.id
    override val width: Width get() = Width.Fill
    override val showsInside: Boolean get() = on
    private val head: Float get() = theme.control(Size.Medium) + if (theme.tiny) 0f else theme.px(4)
    private val pad: Float get() = if (theme.tiny) 2f else theme.px(18)

    override fun labelOf(options: ArxAccordionOptions): String = options.label

    override fun told(on: Boolean) {
        options.onChange?.takeUnless { isGone }?.invoke(on)
    }

    override fun onOf(options: ArxAccordionOptions): Boolean = options.open

    // What is in it is as if hidden while it is closed
    private var wasOpen = open

    override fun changed() {
        if (wasOpen != on) {
            wasOpen = on
            stage?.passOn(this)
        }
        super.changed()
    }

    @Composable
    override fun Present(
        options: ArxAccordionOptions,
        modifier: Modifier,
        reach: Reach,
        values: Values,
        content: (@Composable () -> Unit)?,
    ) {
        filled = content != null
        val inside: (@Composable () -> Unit)? = content?.let { { Stack(null, content = it) } }
        super.Present(options, modifier, reach, values, inside)
    }

    override fun activate(stop: Int) {
        if (!on && options.alone) {
            stage?.siblings(this).orEmpty().forEach { if (it is ArxAccordionState && it.options.alone && it.on) it.flip() }
        }
        flip()
    }

    override fun voice(): Voice? = if (on && !filled && options.text.isNotEmpty()) Voice(options.text) else null

    override fun voices(): List<Voice> = describe().map { one ->
        voiceOf(one) { stopBox(0) }.copy(part = Part.Button, on = null, state = word(if (on) Word.IsOpen else Word.IsClosed))
    }

    override fun contentBox(width: Float): Box = Box(pad, head, width - 2 * pad, 0f)

    override fun measure(width: Float?): Extent {
        val t = theme
        val wide = width ?: t.metrics.column.value
        lines = if (filled || !on) emptyList() else t.small.wrap(options.text, wide - 2 * pad, 100)
        val below = when {
            !on -> 0f
            filled -> contentTall + pad
            lines.isEmpty() -> 0f
            else -> lines.size * t.small.line + if (t.tiny) 0f else t.px(14)
        }
        return Extent(wide, head + below)
    }

    override fun stopBox(stop: Int): Box = Box(0f, 0f, wide, head)

    override fun stopRadius(stop: Int): Float = min(theme.controlRadius(head), theme.cardRadius)

    override val isTouched: Boolean get() = true

    override fun takesTouch(x: Float, y: Float): Boolean = stopBox(0).contains(x, y)

    override fun paint(pen: Pen) {
        val t = theme
        val colors = t.colors
        val under = behind
        val size = t.icon(Size.Small)
        if (pressed) pen.rect(stopBox(0), stopRadius(0), t.on(under).lightlyPressed)
        var left = pad
        options.icon?.let {
            val icon = t.icon(Size.Medium)
            pen.icon(it, left + icon / 2, head / 2, icon, t.on(under).run { if (on) marks.primary else marks.neutral })
            left += icon + t.wordsGap
        }
        val words = Box(left, 0f, wide - left - pad - size - t.wordsGap, head)
        pen.text(t.body, label, words, Align.Left, colors.background.on)
        // An arrow that turns over
        val cx = wide - pad - size / 2
        val half = size * 0.3f
        val rise = size * 0.15f * (1 - 2 * sway.coerceIn(0f, 1f))
        val color = t.on(under).marks.neutral
        pen.line(cx - half, head / 2 - rise, cx, head / 2 + rise, t.line, color)
        pen.line(cx, head / 2 + rise, cx + half, head / 2 - rise, t.line, color)
        pen.lines(t.small, lines, Box(pad, head, wide - 2 * pad, tall), Align.Left, t.on(under).muted)
        if (!t.tiny && focusedStop < 0) {
            pen.rect(Box(0f, tall - 1, wide, 1f), 0f, t.on(under).dividingLine)
        }
    }
}

/**
 * A heading that opens to show what is below it: its text, or [content] in place of that. What is in it is only
 * offered while it is open. [ArxAccordionOptions] says what each option does. What is given as [open] is so: if the
 * app doesn't take over a change that it is told, that is undone.
 */
@Composable
public fun ArxAccordion(
    label: String,
    open: Boolean,
    modifier: Modifier = Modifier,
    text: String = "",
    id: String = "",
    icon: Icon? = null,
    alone: Boolean = true,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    state: ArxAccordionState = remember { ArxAccordionState() },
    onChange: ((Boolean) -> Unit)? = null,
    content: (@Composable () -> Unit)? = null,
) {
    val options = ArxAccordionOptions(label, id, icon, text, open, alone, onChange)
    state.Present(options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Said, content)
}

/**
 * The same with a value of its own. The [state] has it, knows where it starts, and keeps it when the activity is made
 * again.
 */
@Composable
public fun ArxAccordion(
    label: String,
    modifier: Modifier = Modifier,
    text: String = "",
    id: String = "",
    icon: Icon? = null,
    alone: Boolean = true,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    state: ArxAccordionState = rememberArxAccordionState(),
    onChange: ((Boolean) -> Unit)? = null,
    content: (@Composable () -> Unit)? = null,
) {
    val options = ArxAccordionOptions(label, id, icon, text, alone = alone, onChange = onChange)
    state.Present(options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Own, content)
}

/** The state of an [ArxAccordion] that has a value of its own. It is kept when the activity is made again. */
@Composable
public fun rememberArxAccordionState(open: Boolean = false): ArxAccordionState =
    rememberState({ ArxAccordionState() }) { ArxAccordionState(open) }
