package net.arxenal

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpOffset
import androidx.compose.ui.unit.DpRect
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp

/** What every [ArxOwn] is made from. What it is about besides is in its state. */
@Immutable
public data class ArxOwnOptions(
    /** What it is called, on the screen and to others. */
    val label: String = "",
    /** Its id for others. Made from the label if left out. */
    val id: String = "",
    /** How wide it is. */
    val width: Width = Width.Fill,
)

/** The three sizes of letters that a component draws with. */
public enum class ArxLetters {
    /** For what is beside something. */
    Small,

    /** For what is read. */
    Text,

    /** For what is most important. */
    Title,
}

private fun DpRect.box() = Box(left.value, top.value, (right - left).value, (bottom - top).value)

private fun Box.rect() = DpRect(x.dp, y.dp, right.dp, bottom.dp)

/** Draws a component of an app's own in the look of the skin that it is in. Everything is in dp from its top left corner. */
public class ArxDrawing internal constructor(private val pen: Pen, private val behind: Color, private val disabled: Boolean, private val whole: DpSize) {
    private val theme get() = pen.theme

    /** How large the component is. */
    public val size: DpSize get() = whole

    /** Its colours, and all the rest of the look. */
    public val skin: Skin get() = theme.skin

    /** Every colour that is made for what is behind it. */
    public val ground: Ground get() = theme.on(behind)

    /** So few pixels that nothing but lines and small letters fits. */
    public val isTiny: Boolean get() = theme.tiny

    /** Something as large as this on a screen of 466, and as much smaller as this screen is. */
    public fun px(size: Int): Dp = theme.px(size).dp

    /** The face of a button or a field, with everything that the skin gives it. Its ink is returned, for what is on it. */
    public fun face(at: DpRect, variant: Variant = Variant.Soft, tone: Tone = Tone.Neutral, pressed: Boolean = false): Color {
        val look = controlLook(theme, variant, tone, Now(pressed = pressed, disabled = disabled), behind)
        val box = at.box()
        pen.box(box, theme.controlRadius(box.h), look)
        return look.ink
    }

    /** A box in one colour. */
    public fun fill(at: DpRect, color: Color, radius: Dp = 0.dp): Unit = pen.rect(at.box(), radius.value, color)

    /** One line of text, its capitals in the middle of the box, cut if it is too long. */
    public fun text(text: String, at: DpRect, color: Color = ground.text, letters: ArxLetters = ArxLetters.Text, align: Align = Align.Center): Unit =
        pen.text(faceOf(letters), text, at.box(), align, color)

    /** An icon in the middle of a box, as high as [size]. */
    public fun icon(icon: Icon, at: DpRect, size: Dp, color: Color = ground.text): Unit = at.box().let { pen.icon(icon, it.cx, it.cy, size.value, color) }

    /** How wide a text is. */
    public fun widthOf(text: String, letters: ArxLetters = ArxLetters.Text): Dp = faceOf(letters).width(text).dp

    /** Anything else, with Compose. */
    public fun draw(draw: DrawScope.() -> Unit): Unit = pen.draw(draw)

    private fun faceOf(letters: ArxLetters) = when (letters) {
        ArxLetters.Small -> theme.small
        ArxLetters.Text -> theme.text
        ArxLetters.Title -> theme.title
    }
}

/**
 * The state of a component that isn't the kit's: a base for a class of the app, put on the screen with [ArxOwn]. The stage, the dial, a finger, a screen reader and
 * the registry treat it as they treat the kit's own.
 *
 * It says how large it is and draws itself, where the dial stops and what happens there, and what it is to others. Whenever something that others can see changes it calls
 * [tell], and calls the app after that, as last.
 */
@Stable
public abstract class ArxOwnState : ComponentState<ArxOwnOptions>(ArxOwnOptions()), ArxReads {
    // --- How large it is, and how it looks

    /** How large it wants to be. [width] is what there is, or null if it can be as wide as it likes. [px] scales a size as [ArxDrawing.px]. */
    protected abstract fun sizeFor(width: Dp?, px: (Int) -> Dp): DpSize

    /** Draws it. What it reads of any state is looked at again when that changes. */
    protected abstract fun ArxDrawing.draw()

    // --- The dial

    /** How many places the dial can be on. */
    protected open val places: Int get() = 0

    /** Where one of them is, for the mark of the dial, for fingers and for a screen reader. */
    protected open fun placeAt(place: Int, size: DpSize): DpRect = DpRect(DpOffset.Zero, size)

    /** A press, a tap, or a click of a screen reader on one of them. Not where the dial takes hold. */
    protected open fun press(place: Int): Unit = Unit

    /** A press takes hold of this one: then turning is for it, until the next press. */
    protected open fun takesHold(place: Int): Boolean = false

    /** Somebody turns while it is held, by so many steps. */
    protected open fun turn(place: Int, steps: Int): Unit = Unit

    /** What a place is, where others can come before it: the dial stays on that, and not on its number. */
    protected open fun nameOfPlace(place: Int): Any? = null

    /**
     * A finger is dragged on it: where it is, and how far that is from where it came down. True takes the drag from the page. It ends where something covers this, or
     * where it can't be used any more. Call [hold] before anything is changed.
     */
    protected open fun drag(at: DpOffset, by: DpOffset): Boolean = false

    /** The dial holds this place from now on, for a finger. False if there is nothing to do yet: ask again with the next move. */
    protected fun hold(place: Int): Boolean = takeDial(place)

    /** The place that the dial holds, or -1. */
    protected val heldPlace: Int get() = if (held) stage?.focusedStop ?: -1 else -1

    // --- What it is to others

    /** What it is to others, each made with [affordance]. In the order of its places, if there is one for each. */
    protected open fun affordances(): List<Affordance> = emptyList()

    /** What comes after its own id in the ids of [affordances], so that nothing else gets one of them. */
    protected open val endings: List<String> get() = emptyList()

    /** Another program, or a screen reader, does this. [ending] is what the id has after that of this. Never does more than a person could. */
    protected open fun operate(ending: String, operation: Operation): Outcome = Outcome.Unsupported

    /** One of [affordances], with everything that this says of itself already in it: whether it can be used, and why not. Copy it with what it is. */
    protected fun affordance(kind: Kind, ending: String = "", label: String = this.label): Affordance = about(kind).copy(id = id + ending, label = label)

    /** Something that others can see is another one now. */
    protected fun tell(): Unit = changed()

    /** Whether it is on the screen. What isn't any more calls nobody. */
    protected val isThere: Boolean get() = !isGone

    /** What it shows, in words. Left out, a screen reader has its label and what it is to others. */
    override val reads: String get() = ""

    // --- For the stage

    final override val name: String get() = "own"
    final override val wantedId: String get() = options.id
    final override val width: Width get() = options.width
    final override val idEnds: List<String> get() = endings
    final override val stops: Int get() = places
    final override val isTogether: Boolean get() = places > 1

    // It has more than one place, or none: then what is held depends on where the dial is
    final override val holds: Boolean get() = holdsAt(stage?.takeIf { it.focused === this }?.focusedStop ?: 0)

    final override fun holdsAt(stop: Int): Boolean = stop in 0 until places && takesHold(stop)

    final override fun labelOf(options: ArxOwnOptions): String = options.label

    final override fun nameOf(stop: Int): Any? = nameOfPlace(stop)

    final override fun stopBox(stop: Int): Box = placeAt(stop, DpSize(wide.dp, tall.dp)).box()

    final override fun activate(stop: Int): Unit = press(stop)

    final override fun turned(steps: Int): Unit = turn(stage?.focusedStop ?: 0, steps)

    final override fun touch(touch: Touch): Boolean =
        touch.phase == Touch.Phase.Drag && drag(DpOffset(touch.x.dp, touch.y.dp), DpOffset(touch.dx.dp, touch.dy.dp))

    final override fun tapped(x: Float, y: Float) {
        if ((0 until places).none { stopBox(it).contains(x, y) }) stage?.tappedBeside() else super.tapped(x, y)
    }

    final override fun describe(): List<Affordance> = affordances()

    final override fun perform(id: String, operation: Operation): Outcome = operate(id.removePrefix(this.id), operation)

    final override fun voice(): Voice? = if (reads.isNotEmpty()) Voice(reads) else if (affordances().size == 1) voiceOf(affordances()[0]) else if (label.isEmpty()) null else Voice(label)

    final override fun voices(): List<Voice> {
        val all = affordances()
        if (all.size == 1 && reads.isEmpty()) return emptyList()
        return all.mapIndexed { i, one -> voiceOf(one) { if (all.size == places) stopBox(i) else bounds }.copy(key = one.id) }
    }

    final override fun measure(width: Float?): Extent = sizeFor(width?.dp) { theme.px(it).dp }.let { Extent(it.width.value, it.height.value) }

    final override fun paint(pen: Pen): Unit = ArxDrawing(pen, behind, !enabled, bounds.rect().run { DpSize(right, bottom) }).draw()
}

/**
 * A component of an app's own on an [ArxStage]: see [ArxOwnState].
 *
 * @param state what it is, does and looks like. Remember it.
 */
@Composable
public fun ArxOwn(
    state: ArxOwnState,
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    width: Width = Width.Fill,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
) {
    Place(state, ArxOwnOptions(label, id, width), modifier, Reach(enabled, hidden, whyDisabled, learning))
}
