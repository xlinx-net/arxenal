package net.arxenal

import androidx.compose.animation.core.withInfiniteAnimationFrameMillis
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import net.arxenal.math.Marquees
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * What an app can do with an [ArxMarquee] after it was made. Nothing follows from where the words are: it calls nobody, and others hear nothing of it. Who
 * doesn't see them hears all of them, once, and never a part.
 */
@Stable
public class ArxMarqueeState : ComponentState<ArxMarqueeOptions>(ArxMarqueeOptions()), ArxReads {
    private var words by mutableStateOf("")
    private var may by mutableStateOf(true)
    private var at by mutableIntStateOf(0)

    // When they began, by the clock. Null while they stand still
    private var since: Long? = null

    // How wide its place was when it was laid out, for what has to look again then
    private var room by mutableFloatStateOf(0f)

    /** Other words, from their beginning. */
    public fun setText(text: String) {
        if (text == words) return
        words = text
        since = null
        at = 0
    }

    /** Off: it stands still, such as after somebody has stopped it. Setting it is so until the options say something else. */
    public var moves: Boolean
        get() = may
        set(value) {
            may = value
            tick()
        }

    /** The words are too long for their place, and nothing says that they stand still: neither [moves], nor the system, nor the skin. */
    public val isMoving: Boolean get() = may && theme.normal > 0 && room >= 0 && wide > 0 && face.width(words) > wide

    /** How many pixels of the kit they have gone to the left. */
    public val gone: Int get() = if (isMoving) at else 0

    /** Looks at the clock now, and goes to where the words are by then. It does so by itself for each picture while it is on the screen. */
    public fun tick() {
        if (!isMoving) {
            since = null
            at = 0
            return
        }
        val now = (options.clock ?: stage?.clock ?: return)()
        val from = since?.takeIf { now >= it } ?: now
        since = from
        val each = if (options.speed > 0) options.speed else if (theme.tiny) 20 else max(1, theme.px(60).roundToInt())
        at = Marquees.goneBy(now - from, face.width(words).roundToInt(), gap, each)
    }

    override val name: String get() = "marquee"
    override val wantedId: String get() = "marquee"
    override val width: Width get() = options.width

    override fun accept(last: ArxMarqueeOptions?, now: ArxMarqueeOptions) {
        if (last?.text != now.text) setText(now.text)
        if (last?.moves != now.moves) moves = now.moves
    }

    /** All of the words, whatever shows of them. */
    override val reads: String get() = words

    override fun voice(): Voice = Voice(words)

    private val face: Face get() = if (theme.tiny) theme.small else if (options.title) theme.title else theme.text

    // To the same words again, which follow
    private val gap: Int get() = if (theme.tiny) 12 else max(1, theme.px(60).roundToInt())

    override fun measure(width: Float?): Extent =
        Extent(width ?: min(face.width(words) + 1, theme.metrics.column.value), face.cap + if (theme.tiny) 4f else theme.px(18))

    override fun laidOut() {
        room = wide
    }

    override fun paint(pen: Pen) {
        val ink = if (options.muted) theme.on(behind).muted else theme.on(behind).text
        if (!isMoving) return pen.text(face, words, bounds, options.align, ink) // Cut, if they are too long
        val long = face.width(words) + 1
        pen.within(bounds) {
            for (left in listOf(-gone.toFloat(), long - 1 + gap - gone)) if (left < wide) pen.text(face, words, Box(left, 0f, long, tall), Align.Left, ink)
        }
    }

    @Composable
    override fun Present(options: ArxMarqueeOptions, modifier: Modifier, reach: Reach, values: Values, content: (@Composable () -> Unit)?) {
        super.Present(options, modifier, reach, values, content)
        val moving = isMoving
        LaunchedEffect(this, moving) {
            tick()
            while (moving) withInfiniteAnimationFrameMillis { tick() }
        }
    }
}
