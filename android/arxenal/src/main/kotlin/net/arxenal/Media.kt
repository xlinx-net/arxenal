package net.arxenal

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.Constraints
import net.arxenal.math.Colour
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sqrt

// --- Now playing ------------------------------------------------------------------------------------------------------

/** What an [ArxNowPlaying] is made from. */
@Immutable
public data class ArxNowPlayingOptions(
    /** What is playing. */
    val title: String = "",
    /** Who plays it. */
    val artist: String = "",
    /** Its cover. */
    val picture: Painter? = null,
    /** How long it is. 0 is without a position, such as for radio. */
    val seconds: Float = 0f,
    /** Where it is, in seconds. */
    val at: Float = 0f,
    /** Called when a person went to another position. Without it the position is only shown. */
    val onSeek: ((Float) -> Unit)? = null,
    /** Its buttons. */
    val transport: ArxTransportOptions = ArxTransportOptions(),
)

/** What an app can do with an [ArxNowPlaying] after it was made. */
@Stable
public class ArxNowPlayingState(at: Float = 0f, playing: Boolean = false) :
    ComponentState<ArxNowPlayingOptions>(ArxNowPlayingOptions()) {
    private var shown by mutableStateOf(ArxNowPlayingOptions())
    private var place by mutableFloatStateOf(if (at.isFinite()) max(0f, at) else 0f)

    // Others were told of a place that a person went to
    private var sought = false

    /** Its buttons. */
    public val transport: ArxTransportState = ArxTransportState(playing)

    override val name: String get() = "now_playing"
    override val wantedId: String get() = options.transport.id + "-position"
    override val parts: List<Component> get() = listOf(transport)
    override val describedLast: Boolean get() = true
    override val stops: Int get() = if (options.onSeek != null && shown.seconds > 0) 1 else 0
    override val holds: Boolean get() = true
    override val upIsMore: Boolean get() = true

    override val ownName: String get() = word(Word.Position)

    override fun accept(last: ArxNowPlayingOptions?, now: ArxNowPlayingOptions) {
        val same = last != null && last.title == now.title && last.artist == now.artist &&
            last.seconds == now.seconds && last.picture == now.picture
        if (!same) shown = now
        // Something else starts at its start
        if (last != null && (last.title != now.title || last.artist != now.artist)) place = 0f
        place = inside(place)
    }

    private fun inside(at: Float) = at.coerceIn(0f, max(0f, shown.seconds))

    override fun sayingOf(options: ArxNowPlayingOptions): Any? = options.at

    override fun assign(now: ArxNowPlayingOptions, first: Boolean) {
        if (!now.at.isFinite() || waits { assign(now, first) } || inside(now.at) == place) return
        place = inside(now.at)
        if (sought) changed()
        sought = false
    }

    override fun passOn(now: ArxNowPlayingOptions, values: Values): Unit = transport.take(now.transport, values)

    override fun reachChanged() {
        transport.whyDisabled = whyDisabled
        transport.enabled = enabled
    }

    override fun save(): Any? = arrayListOf(place, transport.save())

    override fun restore(saved: Any) {
        val (at, buttons) = (saved as? List<*>)?.takeIf { it.size == 2 } ?: return
        place = at as? Float ?: return
        transport.restore(buttons ?: return)
        transport.restored = true
    }

    @Composable
    override fun Present(
        options: ArxNowPlayingOptions,
        modifier: Modifier,
        reach: Reach,
        values: Values,
        content: (@Composable () -> Unit)?,
    ) {
        super.Present(options, modifier, reach, values) { Buttons() }
    }

    @Composable
    private fun Buttons() {
        Layout(content = { Place(transport) }, modifier = Modifier.fillMaxSize()) { measurables, constraints ->
            val one = measurables.first().measure(Constraints(maxWidth = constraints.maxWidth, maxHeight = constraints.maxHeight))
            layout(constraints.maxWidth, constraints.maxHeight) {
                val middle = constraints.maxHeight / 2 + (buttons * density).roundToInt()
                one.place((constraints.maxWidth - one.width) / 2, middle - one.height / 2)
            }
        }
    }

    /** Says what is playing now, from its start. */
    public fun setTrack(title: String, artist: String, seconds: Float, picture: Painter? = null) {
        shown = shown.copy(title = title, artist = artist, seconds = seconds, picture = picture)
        place = 0f
        changed()
    }

    /** Says where it is now, in seconds. Doesn't call back, and isn't told to others as a change. */
    public fun setAt(at: Float) {
        if (!at.isFinite() || waits { setAt(at) }) return // Who seeks isn't pulled back by what plays meanwhile
        place = if (begun) inside(at) else max(0f, at)
        lookAgain() // Not told to others, but what the app gives is looked at again
    }

    /** Says whether something is playing. Doesn't call back. */
    public fun setPlaying(playing: Boolean): Unit = transport.setPlaying(playing)

    // What a person did
    private fun put(at: Float): Boolean {
        val to = inside(at)
        if (to == place || to.isNaN()) return false
        place = to
        sought = true
        changed()
        outdated()
        options.onSeek?.takeUnless { isGone }?.invoke(to)
        return true
    }

    override fun turned(steps: Int) {
        put(place + steps * STEP)
    }

    private val edge: Float get() = if (theme.tiny) 1f else theme.px(if (theme.round) 14 else 24)
    private val ring: Float get() = if (theme.tiny) 2f else min(theme.trackWidth, theme.px(12))

    // Where the position starts and ends on a round screen: all around, or beside what the system has at the top
    private val start: Float
        get() {
            val radius = wide / 2 - edge
            val up = tall / 2 - theme.metrics.top
            if (up >= radius || up <= 0) return 0f
            return atan2(sqrt(radius * radius - up * up), up) * 180 / PI.toFloat() + 2
        }

    override fun measure(width: Float?): Extent = theme.metrics.let { Extent(it.wide, it.high) }

    override fun contentBox(width: Float): Box = measure(width).let { Box(0f, 0f, it.w, it.h) }

    override fun stopBox(stop: Int): Box {
        val t = theme
        if (t.round) return bounds.inset(edge + ring + t.px(12))
        val high = if (t.tiny) 6f else t.px(30)
        return Box(edge, tall - high - edge - t.metrics.bottom, wide - 2 * edge, high)
    }

    override fun stopRadius(stop: Int): Float = if (theme.round) CIRCLE else theme.controlRadius(stopBox(0).h)

    // Where the middle of the buttons is, from the middle of the screen
    private val buttons: Float get() = if (theme.tiny) 12f else theme.px(98) - lift

    // How far all of it goes up on a screen that is wider than high, where the bars of the system leave less than it needs above the time
    private val lift: Float
        get() {
            val t = theme
            if (t.round || t.tiny || shown.seconds <= 0) return 0f
            val time = stopBox(0).y - t.px(10) - t.small.cap / 2
            val below = tall / 2 + t.px(98) + t.control(Size.Large) / 2
            return max(0f, below + t.px(8) - time)
        }

    override fun paint(pen: Pen) {
        val t = theme
        val colors = t.colors
        val m = t.metrics
        val c = wide / 2
        val cy = tall / 2 - lift
        val color = colors.primary.color
        val under = behind
        val one = t.skin.oneBit
        val quiet = t.on(under).muted
        if (shown.seconds > 0) {
            val done = place / shown.seconds
            val line = stopBox(0)
            if (m.round) {
                val radius = c - edge
                pen.arcTrack(c, cy, radius, ring, start, 360 - 2 * start, 0f, done, color)
                if (stops > 0) {
                    val angle = start + (360 - 2 * start) * done
                    val away = radius - ring / 2
                    val dot = t.skin.anywhere.positionHandle
                    pen.disc(circleX(c, away, angle), circleY(cy, away, angle), ring / 2 + t.px(5), dot)
                }
            } else if (t.tiny) {
                pen.rect(Box(line.x, line.cy, line.w, 1f), 0f, colors.outline)
                pen.rect(Box(line.x, line.cy - 1, line.w * done, 3f), 0f, color)
            } else {
                pen.track(Box(line.x, line.cy - ring / 2, line.w, ring), 0f, done, color)
            }
            if (!t.tiny) {
                val high = if (m.round) tall * 0.85f else line.y - t.px(10)
                val box = Box(wide / 4, high - t.px(16), wide / 2, t.px(32))
                pen.text(t.small, "${clockText(place)} / ${clockText(shown.seconds)}", box, Align.Center, quiet)
            }
        }
        if (t.tiny) {
            val title = Box(2f, 2f, wide - 4, t.small.cap + 3)
            pen.text(t.small, shown.title, title, Align.Center, colors.background.on)
            pen.text(t.small, shown.artist, title.copy(y = t.small.cap + 7), Align.Center, colors.background.on)
            return
        }
        val room = if (m.round) m.freeWidth(cy - t.px(40), cy + t.px(40)) - t.px(110) else wide - 2 * m.pad
        val cover = t.px(118)
        val art = Box(c - cover / 2, cy - t.px(176), cover, cover)
        val radius = min(t.cardRadius, cover / 5)
        val picture = shown.picture
        if (picture != null) {
            pen.picture(picture, art, radius)
        } else {
            val look = t.on(under).art.drawn(t).copy(deep = false)
            pen.box(art, radius, look)
            pen.icon(Icons.music, art.cx, art.cy, cover * 0.45f, look.ink)
        }
        val title = Box(c - room / 2, cy - t.px(38), room, t.title.cap + t.px(12))
        pen.text(t.title, shown.title, title, Align.Center, colors.background.on)
        val artist = Box(c - room / 2, cy + t.px(8), room, t.small.cap + t.px(8))
        pen.text(t.small, shown.artist, artist, Align.Center, quiet)
    }

    // The position under a finger, or null if it isn't on it
    private fun there(x: Float, y: Float): Float? {
        if (stops == 0) return null
        if (!theme.round) {
            val line = stopBox(0)
            return if (line.inset(0f, -theme.px(10)).contains(x, y)) shown.seconds * (x - line.x) / line.w else null
        }
        val dx = x - wide / 2
        val dy = y - tall / 2
        if (sqrt(dx * dx + dy * dy) < wide / 2 - theme.px(56)) return null
        val angle = degrees(dx, dy).let { if (it < 0) it + 360 else it }
        return shown.seconds * ((angle - start) / (360 - 2 * start)).coerceIn(0f, 1f)
    }

    override val isTouched: Boolean get() = true

    override fun takesTouch(x: Float, y: Float): Boolean = there(x, y) != null

    override fun touch(touch: Touch): Boolean {
        if (touch.phase != Touch.Phase.Drag || there(touch.x - touch.dx, touch.y - touch.dy) == null) return false
        if (!takeDial()) return true
        fingerHas()
        // Not over the top from the end to the start
        there(touch.x, touch.y)?.let { if (abs(it - place) < shown.seconds / 2) put(it) }
        return true
    }

    override fun tapped(x: Float, y: Float) {
        if (!usable) return
        val at = there(x, y) ?: return
        stage?.go(this, 0, true) { put(at) }
    }

    override fun describe(): List<Affordance> =
        if (stops > 0) listOf(about(Kind.Range).copy(value = place, max = shown.seconds, step = STEP, unit = "s", passing = true)) else emptyList()

    override fun voice(): Voice = Voice(joined(shown.title, shown.artist))

    override fun voices(): List<Voice> = describe().map { one ->
        val box = { if (theme.round) Box(wide / 4, tall * 0.8f, wide / 2, tall * 0.12f) else stopBox(0) }
        voiceOf(one, box).copy(state = "${clockText(place)} / ${clockText(shown.seconds)}")
    }

    override fun perform(id: String, operation: Operation): Outcome {
        when (operation) {
            is Operation.Nudge -> {
                if (!put(place + operation.steps * STEP)) return Outcome.NoEffect
            }
            is Operation.Set -> {
                if (!operation.value.isFinite() || operation.option.isNotEmpty()) return Outcome.BadArguments
                put(operation.value)
            }
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }

    private companion object {
        // How many seconds the dial goes at once
        const val STEP = 5f
    }
}

/**
 * A whole screen: the picture, what is playing, the buttons, and the position around the edge. [ArxNowPlayingOptions]
 * says what each option does. What is given as [at] and in [transport] is so: if the app doesn't take over a change
 * that it is told, that is undone.
 */
@Composable
public fun ArxNowPlaying(
    title: String,
    artist: String,
    at: Float,
    modifier: Modifier = Modifier,
    picture: Painter? = null,
    seconds: Float = 0f,
    transport: ArxTransportOptions = ArxTransportOptions(),
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    state: ArxNowPlayingState = remember { ArxNowPlayingState() },
    onSeek: ((Float) -> Unit)? = null,
) {
    val options = ArxNowPlayingOptions(title, artist, picture, seconds, at, onSeek, transport)
    state.Present(options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Said, null)
}

/**
 * The same with a position of its own, also for whether it plays. The [state] has both: say [ArxNowPlayingState.setAt]
 * and [ArxNowPlayingState.setPlaying] to it. What [transport] says about playing isn't used.
 */
@Composable
public fun ArxNowPlaying(
    title: String,
    artist: String,
    modifier: Modifier = Modifier,
    picture: Painter? = null,
    seconds: Float = 0f,
    transport: ArxTransportOptions = ArxTransportOptions(),
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    state: ArxNowPlayingState = rememberArxNowPlayingState(),
    onSeek: ((Float) -> Unit)? = null,
) {
    val options = ArxNowPlayingOptions(title, artist, picture, seconds, onSeek = onSeek, transport = transport)
    state.Present(options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Own, null)
}

/** The state of an [ArxNowPlaying] that has a value of its own. It is kept when the activity is made again. */
@Composable
public fun rememberArxNowPlayingState(at: Float = 0f, playing: Boolean = false): ArxNowPlayingState =
    rememberState({ ArxNowPlayingState() }) { ArxNowPlayingState(at, playing) }
