package net.arxenal

import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

/** What an [ArxPage] is made from. */
@Immutable
public data class ArxPageOptions(
    /** Drawn at the top, and scrolls with the rest. */
    val title: String = "",
    /** Between what is in it. The gap of the skin if left out. */
    val gap: Dp = Dp.Unspecified,
    /** For a few things: they are in the middle of the screen. */
    val centered: Boolean = false,
    /** 0 is the whole screen; otherwise it is drawn as a sheet with a handle. */
    val height: Dp = 0.dp,
)

/** What an app can do with an [ArxPage] after it was made. */
@Stable
public class ArxPageState : ComponentState<ArxPageOptions>(ArxPageOptions()) {
    private var words by mutableStateOf("")
    internal var scroll = ScrollState(0)
        private set
    internal var density = 1f
    private var job: Job? = null
    private var target = 0

    // What a component put in it, if it opened this
    internal var made: List<Component> = emptyList()
    override val parts: List<Component> get() = made

    override val name: String get() = "page"
    override val wantedId: String get() = "page"
    override val ground: Color? get() = if (sheet) theme.colors.surface.color else null
    internal val sheet: Boolean get() = options.height > 0.dp

    override fun accept(last: ArxPageOptions?, now: ArxPageOptions) {
        if (last?.title != now.title) words = now.title
    }

    override fun save(): Any? = scroll.value

    override fun restore(saved: Any) {
        scroll = ScrollState(saved as? Int ?: return)
    }

    @Composable
    override fun Present(
        options: ArxPageOptions,
        modifier: Modifier,
        reach: Reach,
        values: Values,
        content: (@Composable () -> Unit)?,
    ) {
        super.Present(options, modifier, reach, values) { PageContent(this) { content?.invoke() } }
    }

    /** Changes the title. */
    public fun setTitle(title: String) {
        words = title
    }

    override fun voice(): Voice? = if (words.isEmpty()) null else Voice(words, heading = true)

    /** Scrolls until a stop of a component in it is in the middle, as far as that goes. */
    public fun scrollTo(one: Component, stop: Int = 0, animated: Boolean = true) {
        val there = stage?.middleOf(one, stop) ?: return
        val middle = stage?.locate?.invoke(this, Offset(0f, tall / 2))?.y ?: return
        go(scroll.value + ((there - middle) * density).roundToInt(), animated)
    }

    /** Scrolls by so much. False if it was at the end. */
    public fun scrollBy(distance: Dp): Boolean {
        val from = if (job?.isActive == true) target else scroll.value
        val to = from.plus((distance.value * density).roundToInt(), scroll.maxValue)
        if (to == from) return false
        go(to, true)
        return true
    }

    // What somebody types into has to be seen, also once the keyboard of the system is over the lower half of the screen
    internal fun clearOf(one: Component) {
        val m = theme.metrics
        val top = stage?.locate?.invoke(one, Offset.Zero)?.y ?: return
        val over = top + one.tall + m.gap - (m.high - m.bottom)
        val under = m.top + m.gap - top
        if (over > 0) scrollBy(min(over, -under).coerceAtLeast(0f).dp) else if (under > 0) scrollBy(-under.dp)
    }

    /** Goes back to the top at once. */
    public fun scrollToTop(): Unit = go(0, false)

    private fun go(to: Int, animated: Boolean) {
        target = to.coerceIn(0, scroll.maxValue)
        job?.cancel()
        // At once, so that it is on its way before anything else asks where it is
        job = stage?.scope?.launch(start = CoroutineStart.UNDISPATCHED) {
            if (animated && theme.normal > 0) scroll.animateScrollTo(target) else scroll.scrollTo(target)
        }
    }

    override fun reveal(inside: Component, stop: Int): Unit = if (inside === this) Unit else scrollTo(inside, stop)

    override fun measure(width: Float?): Extent {
        val m = theme.metrics
        return Extent(m.wide, if (sheet) min(options.height.value, m.high) else m.high)
    }

    override fun contentBox(width: Float): Box = measure(width).let { Box(0f, 0f, it.w, it.h) }

    // Where the capitals of the title are: a round screen is wide enough for some words there
    private val titleMiddle: Float
        get() {
            val m = theme.metrics
            return if (m.tiny) m.top + 7 else max(theme.px(if (m.round) 56 else 40), m.top + theme.px(26))
        }

    // From the top of the page to what is in it
    internal val above: Float
        get() {
            val m = theme.metrics
            if (words.isNotEmpty()) return titleMiddle + if (m.tiny) 8f else theme.px(38)
            return max(if (m.round) theme.px(78) else m.pad, m.top + m.pad)
        }

    internal val below: Float get() = theme.metrics.let { (if (it.round) theme.px(130) else it.pad) + it.bottom }

    // How far from the middle of the screen the middle of a few things is
    internal val shift: Float
        get() = theme.metrics.let { (it.top - it.bottom) / 2 + if (words.isEmpty()) 0f else if (it.tiny) 6f else theme.px(18) }

    override fun paint(pen: Pen) {
        val t = theme
        val off = scroll.value / density
        if (sheet) {
            val look = cardLook(t, t.colors.background.color).copy(deep = false)
            pen.box(Box(0f, 0f, wide, tall + t.px(60)), t.px(34), look)
            val width = t.px(56)
            val handle = Box((wide - width) / 2, t.px(14) - off, width, t.px(5))
            pen.rect(handle, t.controlRadius(handle.h), t.on(look.fill).outlineFaint)
        }
        if (words.isNotEmpty()) {
            val face = if (t.tiny) t.small else t.title
            val half = face.cap / 2 + 2
            val room = t.metrics.freeWidth(titleMiddle - half, titleMiddle + half) - t.px(24)
            val box = Box((wide - room) / 2, titleMiddle - off - half, room, 2 * half)
            pen.text(face, words, box, Align.Center, t.colors.background.on)
        }
    }

    override fun paintAfter(pen: Pen) {
        // What scrolls off a round screen would be cut at an angle. It fades instead.
        val t = theme
        if (!t.round || t.skin.oneBit) return
        val color = if (sheet) t.colors.surface.color else t.colors.background.color
        val high = t.px(64)
        if (!sheet && scroll.value > 0) pen.fade(Box(0f, 0f, wide, high), color, Side.Top)
        if (scroll.value < scroll.maxValue) pen.fade(Box(0f, tall - high, wide, high), color, Side.Bottom)
    }
}

/**
 * A scrolling column over the whole screen that knows how wide a round screen is. [ArxPageOptions] says what each option
 * does.
 */
@Composable
public fun ArxPage(
    modifier: Modifier = Modifier,
    title: String = "",
    gap: Dp = Dp.Unspecified,
    centered: Boolean = false,
    height: Dp = 0.dp,
    state: ArxPageState = rememberArxPageState(),
    content: @Composable () -> Unit,
) {
    state.Present(ArxPageOptions(title, gap, centered, height), modifier, Reach(), Values.Said, content)
}

/** The state of an [ArxPage]: how far it is scrolled. It is kept when the activity is made again. */
@Composable
public fun rememberArxPageState(): ArxPageState =
    rememberState({ ArxPageState() }) { ArxPageState() }

@Composable
internal fun PageContent(page: ArxPageState, content: @Composable () -> Unit) {
    page.density = LocalDensity.current.density
    Layout(
        content = { Stack(page.options.gap.orTheme(), content = content) },
        modifier = Modifier.fillMaxSize().verticalScroll(page.scroll),
    ) { measurables, constraints ->
        val column = min(page.theme.metrics.column.value * density, constraints.maxWidth.toFloat()).roundToInt()
        val inside = measurables.first().measure(Constraints.fixedWidth(column))
        val seen = constraints.minHeight
        val above = (page.above * density).roundToInt()
        val centered = page.options.centered
        val high = if (centered) {
            // With a keyboard at the bottom it may not fit any more, and then has to be scrolled as far as its ends
            max(seen, inside.height + 2 * above + (page.theme.metrics.run { max(0f, bottom - top) } * density).roundToInt())
        } else {
            max(seen, above + inside.height + (page.below * density).roundToInt())
        }
        layout(constraints.maxWidth, high) {
            val y = if (centered) max(above, (high - inside.height) / 2 + (page.shift * density).roundToInt()) else above
            inside.place((constraints.maxWidth - column) / 2, y)
        }
    }
}
