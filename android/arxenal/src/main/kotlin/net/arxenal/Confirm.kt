package net.arxenal

import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.dp
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * What can't be undone, and so is never done by one press, neither a person's nor that of another program. To others it is an
 * action that only [Operation.Confirm] does, with the key of what was seen. Whoever stops halfway has done nothing, and it says so
 * until something else happens to it.
 */
@Stable
public abstract class ConfirmState<O : Any> internal constructor(initial: O, private val how: Confirming) : ComponentState<O>(initial) {
    private var turnedAway by mutableStateOf<Reason?>(null)

    /** Why what a person just did came to nothing, or null if it didn't. */
    public val refused: Reason? get() = turnedAway

    internal abstract val tone: Tone

    internal abstract fun told()

    internal open fun confirm() {
        forgive()
        told()
    }

    internal fun refuse(why: String) {
        turnedAway = because(why)
    }

    internal fun forgive() {
        turnedAway = null
    }

    override fun left(): Unit = forgive()

    override fun stopReached(stop: Int): Unit = forgive()

    override fun reachChanged(): Unit = forgive()

    override fun describe(): List<Affordance> = listOf(about(Kind.Action).copy(confirm = how))

    override fun perform(id: String, operation: Operation): Outcome {
        if (operation !is Operation.Confirm) return Outcome.Unsupported
        confirm()
        return Outcome.Done
    }

    // The label, or what it says in its place
    internal fun Pen.words(box: Box, ink: Color) {
        val words = refused?.words ?: label
        text(if (!theme.tiny && theme.text.width(words) <= box.w) theme.text else theme.small, words, box, Align.Center, ink)
    }
}

/**
 * What has to be held or slid. A click has no length, so it never confirms. Who has only that, such as a screen reader, a voice or a switch, is asked: it brings a button that
 * says what will happen and has the focus, and a click or a press on that is the yes. Going elsewhere, beginning to hold or slide, back, and whatever covers, hides or disables
 * it take the button away, and no time does. Others see nothing of it.
 */
@Stable
public abstract class AskingState<O : Any> internal constructor(initial: O, how: Confirming) : ConfirmState<O>(initial, how) {
    private var asked by mutableStateOf(false)

    /** Whether the button that asks is there. */
    public val asks: Boolean get() = asked

    // A press on it, or a click. The button is the second place, for as long as it is there
    override val stops: Int get() = if (asked) 2 else 1

    override fun clicked(stop: Int) {
        if (stop == 1) return reach(1)
        stage?.go(this, 0, false) {
            forgive()
            asked = true
            stage?.turnTo(this, 1) // Whoever doesn't see it hears what it is
        }
    }

    // The dial goes back to what it is about
    internal fun takeBack() {
        if (!asked) return
        asked = false
        stage?.settle()
    }

    override fun confirm() {
        takeBack()
        super.confirm()
    }

    internal abstract fun pressedShort()

    override fun activate(stop: Int): Unit = if (stop == 1) (if (asked) confirm() else Unit) else pressedShort()

    override val pending: Boolean get() = asked

    override fun covered(): Unit = takeBack()

    override fun left() {
        super.left()
        takeBack()
    }

    override fun stopReached(stop: Int) {
        super.stopReached(stop)
        if (stop == 0) takeBack()
    }

    override fun reachChanged() {
        super.reachChanged()
        takeBack()
    }

    private val yesWords: String get() = word(Word.ConfirmIt, called.ifEmpty { word(Word.Button) })
    private val yesHigh: Float get() = theme.control(Size.Medium) + theme.edge

    // How much higher it is with that
    internal val more: Float get() = if (asked) theme.metrics.gap + yesHigh else 0f

    // Without it
    internal val own: Box get() = Box(0f, 0f, wide, tall - more)
    private val yes: Box get() = Box(0f, tall - yesHigh, wide, yesHigh)

    override fun stopBox(stop: Int): Box = if (stop == 1) yes else own

    override fun stopRadius(stop: Int): Float = theme.controlRadius(stopBox(stop).h - theme.edge)

    internal fun isYes(x: Float, y: Float): Boolean = asked && yes.contains(x, y)

    override fun voices(): List<Voice> =
        if (asked) listOf(Voice(yesWords, Part.Button, enabled = enabled, live = true, press = { stage?.click(this, 1) }, box = { yes })) else emptyList()

    override fun paintAfter(pen: Pen) {
        if (!asked) return
        val t = theme
        val look = controlLook(t, Variant.Solid, tone, Now(pressed = pressed && pressedStop == 1, disabled = !enabled), behind)
        val room = pen.box(yes, stopRadius(1), look).inset(if (t.tiny) 2f else t.px(16), 0f)
        pen.text(if (!t.tiny && t.text.width(yesWords) <= room.w) t.text else t.small, yesWords, room, Align.Center, look.ink)
    }
}

private fun percentOf(share: Float) = "${(share * 100).roundToInt()}%"

// --- Hold to confirm --------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxHoldToConfirm] after it was made. */
@Stable
public class ArxHoldToConfirmState : AskingState<ArxHoldToConfirmOptions>(ArxHoldToConfirmOptions(), Confirming.Hold) {
    private var held0 by mutableFloatStateOf(0f)
    private var isDown = false

    // When it went down, if whoever saw that said it
    private var since: Long? = null

    // When somebody last looked, and how long it was held as far as that goes
    private var seen = 0L
    private var looked = 0L
    private var job: Job? = null

    /** How much of its time it has been held, from 0 to 1. */
    public val share: Float get() = held0

    override val name: String get() = "hold_to_confirm"
    override val wantedId: String get() = options.id
    override val width: Width get() = options.width
    override val tone: Tone get() = options.tone
    override val heldDown: Boolean get() = stage?.takeIf { it.focused === this }?.focusedStop != 1

    override fun labelOf(options: ArxHoldToConfirmOptions): String = options.label

    override fun told() {
        options.onConfirm?.takeUnless { isGone }?.invoke()
    }

    // How long it was held is all that counts. That lies between the moments at which it went down and came up, as who saw that says: a program
    // that was busy hears of both late, and a short tap stays a short one. A look at the clock draws the ring, and says that it was held long
    // enough only if somebody looked all the time
    override fun pushed(down: Boolean) {
        if (down) {
            if (isDown || !usable) return
            takeBack()
            forgive()
            isDown = true
            since = stage?.moment
            seen = stage?.clock?.invoke() ?: 0
            looked = 0
            look()
            job = stage?.scope?.launch {
                while (held0 < 1) {
                    delay(TICK)
                    if (usable) look() else stop()
                }
            }
        } else if (isDown) {
            if (!usable) return stop() // Whatever ended it wasn't the hand
            val from = since
            val to = stage?.moment
            if (held0 < 1) if (from != null && to != null) count(to - from) else look()
            if (!isDown) return
            val over = held0 >= 1
            stop()
            if (!over) refuse("hold_longer")
        }
    }

    private fun look() {
        val now = stage?.clock?.invoke() ?: return
        looked += (now - seen).coerceIn(0, UNSEEN)
        seen = now
        count(looked)
    }

    private fun count(ms: Long) {
        val before = held0
        held0 = max(before, (ms.toFloat() / max(1, options.ms)).coerceIn(0f, 1f))
        if (held0 >= 1 && before < 1) confirm() // Once. The ring stays full until it is let go of
    }

    private fun stop() {
        isDown = false
        since = null
        job?.cancel()
        job = null
        held0 = 0f
    }

    override fun reachChanged() {
        stop()
        super.reachChanged()
    }

    override fun removed(): Unit = stop()

    // A press that is over at once
    override fun pressedShort(): Unit = refuse("hold_longer")

    override fun touch(touch: Touch): Boolean {
        if (touch.phase == Touch.Phase.Down) {
            if (!isYes(touch.x, touch.y) && takeDial(0, false)) pushed(true)
        } else if (touch.phase != Touch.Phase.Drag || !own.contains(touch.x, touch.y)) {
            pushed(false)
        }
        return false // The page may be dragged from here, and that ends it
    }

    override val isTouched: Boolean get() = true

    override fun takesTouch(x: Float, y: Float): Boolean = true

    // Down and up have said it all, but for the second yes
    override fun tapped(x: Float, y: Float) {
        if (isYes(x, y)) reach(1)
    }

    // Nobody can hold it with a screen reader, which has a longer press of its own for this. How far it is, is said in four steps
    override fun voice(): Voice = Voice(
        label,
        Part.Button,
        state = if (share > 0) percentOf(quarters) else because("hold_longer").words,
        enabled = enabled,
        live = share > 0 || refused != null,
        press = { stage?.click(this) },
        hold = label to ::confirm,
    )

    private val quarters: Float get() = floor(share * 4) / 4

    override fun measure(width: Float?): Extent {
        val t = theme
        val high = t.control(Size.Medium)
        val natural = min(t.body.width(label) + high + if (t.tiny) 6f else t.px(28), t.metrics.column.value)
        return Extent(width ?: natural, high + t.edge + more)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val look = controlLook(t, if (t.skin.oneBit) Variant.Outline else Variant.Soft, tone, Now(disabled = !enabled), behind)
        val face = pen.box(own, stopRadius(0), look)
        val ground = if (look.filled) look.fill else behind
        val color = if (t.skin.oneBit) look.ink else t.on(ground).marks[if (enabled) tone else Tone.Neutral]
        val radius = face.h * 0.34f
        val cx = face.x + face.h / 2 + if (tiny) 0f else t.px(4)
        pen.circle(cx, face.cy, radius, if (tiny) 1f else max(1f, t.px(2)), color)
        // Somebody who doesn't want anything to move sees how far it is all the same
        val seen = if (t.metrics.animate) share else quarters
        if (seen > 0) pen.arc(cx, face.cy, radius, if (tiny) 2f else max(3f, t.px(5)), 0f, 360 * seen, color, false)
        if (!tiny) pen.icon(options.icon ?: Icons.check, cx, face.cy, radius * 1.1f, look.ink)
        val left = cx + radius + if (tiny) 2f else t.px(8)
        pen.words(Box(left, face.y, face.right - left - if (tiny) 2f else t.px(16), face.h), look.ink)
    }

    private companion object {
        // How often it looks at the clock while it is held, which is only for how it is drawn
        const val TICK = 16L

        // More than that between two looks isn't known to have been held
        const val UNSEEN = 50L
    }
}

// --- Slide to confirm -------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxSlideToConfirm] after it was made. The end of its way is the yes, whoever brings the handle there. */
@Stable
public class ArxSlideToConfirmState : AskingState<ArxSlideToConfirmOptions>(ArxSlideToConfirmOptions(), Confirming.Slide) {
    // Of ten. A finger is between them: `place`
    private var step by mutableIntStateOf(0)
    private var dragged = false

    // It was confirmed, and whoever did that goes on turning or dragging: one yes is all that comes of it
    private var done = false
    private val place = Tween(this, 0f)

    /** Where the handle is, from 0 to 1. */
    public val at: Float get() = step.toFloat() / STEPS

    override val name: String get() = "slide_to_confirm"
    override val wantedId: String get() = options.id
    override val width: Width get() = options.width
    override val tone: Tone get() = options.tone
    override val holds: Boolean get() = stage?.takeIf { it.focused === this }?.focusedStop != 1

    override fun holdsAt(stop: Int): Boolean = stop == 0

    // The dial takes it there
    override fun pressedShort() = Unit

    override fun labelOf(options: ArxSlideToConfirmOptions): String = options.label

    override fun told() {
        options.onConfirm?.takeUnless { isGone }?.invoke()
    }

    // It is all there is for the dial, so that never lets go of it
    private val alone: Boolean get() = held && stage?.nowhereElse == true

    override fun taken() {
        takeBack()
        forgive()
        done = done && alone
    }

    override fun turned(steps: Int) {
        done = done && steps > 0
        if (done) return
        forgive()
        step = step.plus(steps, STEPS)
        place.go(at, theme.quick)
        if (step == STEPS) arrive()
    }

    private fun arrive() {
        done = true
        goBack()
        if (held && !alone) stage?.letGo()
        confirm()
    }

    override fun nextPart(): Boolean {
        if (!done) giveUp()
        done = false
        return false
    }

    private fun giveUp() {
        goBack()
        refuse("slide_further")
    }

    private fun goBack() {
        step = 0
        place.go(0f, theme.normal)
    }

    // Without a press, such as by back or a tap beside it: nobody said that it should be done
    override fun released() {
        if (!dragged) goBack()
    }

    // It begins again from its start, and so does a finger
    override fun reachChanged() {
        dragged = false
        done = false
        goBack()
        super.reachChanged()
    }

    private val way: Float get() = max(1f, wide - own.h)

    override fun touch(touch: Touch): Boolean {
        when (touch.phase) {
            Touch.Phase.Down -> done = false
            Touch.Phase.Drag -> {
                if (done) return true
                if (!dragged && (!touch.across || !own.contains(touch.x - touch.dx, touch.y - touch.dy))) return false
                if (!dragged) {
                    forgive()
                    takeBack()
                    if (!takeDial(0, false)) return true
                }
                dragged = true
                val to = (touch.dx / way).coerceIn(0f, 1f)
                step = floor(to * STEPS + 0.001f).toInt() // Only the end is the end
                place.jump(to)
                if (step == STEPS) {
                    dragged = false
                    arrive()
                }
                return true
            }
            Touch.Phase.Up -> {
                done = false
                if (dragged) giveUp()
                dragged = false
            }
            Touch.Phase.Cancel -> {
                done = false
                if (dragged) goBack()
                dragged = false
            }
        }
        return false
    }

    override fun tapped(x: Float, y: Float) {
        if (isYes(x, y)) reach(1) else if (usable) stage?.go(this, 0, false) { refuse("slide_further") }
    }

    // With a screen reader the handle is moved as a slider's, and its end confirms, too
    override fun voice(): Voice = Voice(
        label,
        Part.Button,
        range = Affordance("", kind = Kind.Range, value = at, max = 1f, step = 1f / STEPS),
        state = refused?.words ?: percentOf(at),
        enabled = enabled,
        live = refused != null,
        press = { if (held) stage?.press() else stage?.click(this) },
        put = { to -> stage?.go(this, 0, true) { turned((to * STEPS).roundToInt() - step) } },
    )

    override fun measure(width: Float?): Extent = Extent(width ?: theme.metrics.column.value, theme.control(Size.Medium) + more)

    override fun paint(pen: Pen) {
        val t = theme
        val now = Now(disabled = !enabled)
        val track = controlLook(t, if (t.skin.oneBit) Variant.Outline else Variant.Soft, tone, now, behind).copy(deep = false)
        pen.box(own, stopRadius(0), track)
        val left = place.now.coerceIn(0f, 1f) * way
        // The words are in what is left of the way, and go as the handle comes
        if (left <= way / 2 || refused != null) {
            val from = left + own.h
            pen.words(Box(from, 0f, wide - from - own.h / 3, own.h), track.ink)
        }
        val ground = if (track.filled) track.fill else behind
        val look = controlLook(t, Variant.Solid, tone, now, ground).copy(deep = false, shines = false)
        val box = Box(left, 0f, own.h, own.h).inset(if (t.tiny) 2f else t.px(5))
        pen.box(box, t.controlRadius(box.h), look)
        pen.icon(options.icon ?: Icons.chevronRight, box.cx, box.cy, if (t.tiny) 11f else box.h / 2, look.ink, 1.2f)
    }

    private companion object {
        const val STEPS = 10
    }
}

// --- Read first -------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxReadFirst] after it was made. */
@Stable
public class ArxReadFirstState : ConfirmState<ArxReadFirstOptions>(ArxReadFirstOptions(), Confirming.Read) {
    private var title by mutableStateOf("")
    private var text by mutableStateOf("")
    private var from by mutableIntStateOf(0)
    private var read by mutableStateOf(false)

    // As it was laid out: its lines, how many are in view, and how high the box of the text is
    private var lines = emptyList<String>()
    private var rows = 1
    private var high = 0f
    private var grip: Int? = null

    // What was read before the activity was made again
    private var kept: List<Any?>? = null

    /** Whether all of it was in view here. */
    public val isRead: Boolean get() = read

    /**
     * Changes the text. If it is another one it has to be read again, and what others were shown before doesn't count: its context
     * gets another key.
     */
    public fun setText(title: String, text: String) {
        if (title == this.title && text == this.text) return
        this.title = title
        this.text = text
        from = 0
        read = false
        forgive()
        stage?.renew(this)
        changed()
    }

    override val name: String get() = "read_first"
    override val wantedId: String get() = options.id.ifEmpty { idOf(options.title) }
    override val width: Width get() = options.width
    override val tone: Tone get() = options.tone
    override val stops: Int get() = 2
    override val holds: Boolean get() = stage?.let { it.focused !== this || it.focusedStop != 1 } ?: true

    override fun labelOf(options: ArxReadFirstOptions): String = options.button

    // One that is made anew is another thing to read, also with the id of one before. Somebody may still have the key of that
    override fun named() {
        stage?.renew(this)
    }

    override fun accept(last: ArxReadFirstOptions?, now: ArxReadFirstOptions) {
        if (last == null) {
            title = now.title
            text = now.text
            kept?.let { (mark, from, read) ->
                if (mark != mark()) return@let
                this.from = from as Int
                this.read = read as Boolean
            }
            kept = null
        } else if (last.title != now.title || last.text != now.text) {
            setText(now.title, now.text)
        }
    }

    // Which text it was, as it may be another one by the time that this is made again. All of it may be too long to keep
    private fun mark() = "${title.length} ${text.length} ${(title to text).hashCode()}"

    override fun save(): Any? = arrayListOf(mark(), from, read)

    override fun restore(saved: Any) {
        kept = (saved as? List<*>)?.takeIf { it.size == 3 && it[0] is String && it[1] is Int && it[2] is Boolean }
    }

    override fun told() {
        options.onConfirm?.takeUnless { isGone }?.invoke()
    }

    override fun describe(): List<Affordance> = super.describe().map { it.copy(readFirst = sentences(title, text)) }

    private val last: Int get() = max(0, lines.size - rows)

    private fun scrollTo(line: Int) {
        from = line.coerceIn(0, last)
        if (!read && lines.isNotEmpty() && from >= last) {
            read = true
            changed()
        }
    }

    override fun turned(steps: Int) {
        forgive()
        scrollTo(from.plus(steps, last))
    }

    override fun activate(stop: Int) {
        if (stop != 1) return
        if (read) confirm() else refuse("read_it_first")
    }

    override fun touch(touch: Touch): Boolean {
        if (touch.phase == Touch.Phase.Down) grip = from.takeIf { touch.y < high }
        val grip = grip
        if (touch.phase != Touch.Phase.Drag || grip == null || !touch.along) return false
        val to = (grip - (touch.dy / max(1f, theme.small.line)).toInt()).coerceIn(0, last)
        if (to == from) return touch.dragging || to != grip // At its end the page under it goes on
        forgive()
        scrollTo(to)
        return true
    }

    override fun tapped(x: Float, y: Float) {
        if (!usable) return
        val stop = if (stopBox(1).contains(x, y)) 1 else 0
        stage?.go(this, stop, stop == 0) { activate(stop) }
    }

    override fun voice(): Voice? = null

    // All of the text at once, and its lines go by as a person says
    override fun voices(): List<Voice> = listOf(
        Voice(
            sentences(title, text),
            range = if (last > 0) Affordance("", kind = Kind.Range, value = from.toFloat(), max = last.toFloat()) else null,
            enabled = enabled,
            put = { scrollTo(it.roundToInt()) },
            box = { stopBox(0) },
        ),
        Voice(
            label,
            Part.Button,
            state = refused?.words,
            enabled = enabled,
            live = refused != null,
            press = { reach(1) },
            box = { stopBox(1) },
        ),
    )

    private val pad: Float get() = if (theme.tiny) 3f else theme.px(20)
    private val head: Float get() = if (title.isEmpty()) 0f else theme.body.cap + if (theme.tiny) 3f else theme.px(18)

    override fun stopBox(stop: Int): Box {
        if (stop == 0) return Box(0f, 0f, wide, high)
        val top = high + theme.metrics.gap
        return Box(0f, top, wide, tall - top)
    }

    override fun stopRadius(stop: Int): Float =
        if (stop == 0) min(theme.cardRadius, high / 2) else theme.controlRadius(tall - high - theme.metrics.gap - theme.edge)

    override fun measure(width: Float?): Extent {
        val t = theme
        val wide = width ?: t.metrics.column.value
        val face = t.small
        lines = face.wrap(text, wide - 2 * pad - if (t.tiny) 4f else t.px(14), MOST_LINES)
        val most = (if (options.height > 0.dp) options.height.value else t.metrics.high / 3) - 2 * pad - head
        rows = (((most - face.cap) / face.line).toInt() + 1).coerceIn(1, max(1, lines.size))
        scrollTo(from) // One that fits is read as soon as it is there
        high = 2 * pad + head + (rows - 1) * face.line + face.cap
        return Extent(wide, high + t.metrics.gap + t.control(Size.Medium) + t.edge)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val pad = pad
        val card = stopBox(0)
        val look = cardLook(t, behind).copy(deep = false)
        val on = t.on(if (look.filled) look.fill else behind)
        pen.box(card, stopRadius(0), look)
        if (title.isNotEmpty()) pen.text(t.body, title, Box(pad, pad, card.w - 2 * pad, t.body.cap), Align.Left, look.ink)
        val top = pad + head
        val shown = lines.drop(from).take(rows)
        pen.lines(t.small, shown, Box(pad, top, card.w - 2 * pad, card.h), Align.Left, on.muted)
        if (last > 0) { // How far it was read
            val thick = if (tiny) 1f else t.px(4)
            val room = card.bottom - pad - top
            val part = max(if (tiny) 3f else t.px(16), room * rows / lines.size)
            val x = card.right - if (tiny) 3f else t.px(12)
            // One bit has only one colour, so the part is wider
            val line = if (t.skin.oneBit) 1f else thick
            pen.rect(Box(x + (thick - line) / 2, top, line, room), line / 2, on.outlineFaintest)
            pen.rect(Box(x, top + (room - part) * from / last, thick, part), thick / 2, on.marks.primary)
        }
        val ready = read && enabled
        val now = Now(pressed = pressed && pressedStop == 1, disabled = !ready)
        val button = controlLook(t, if (read) Variant.Solid else Variant.Outline, tone, now, behind)
        val before = pen.opacity
        val faint = t.skin.states.disabledOpacity
        if (enabled && !read && faint > 0) pen.opacity = faint / 100f
        val face = pen.box(stopBox(1), stopRadius(1), button)
        pen.opacity = before
        val ink = if (refused != null) t.on(behind).text else if (read) button.ink else t.on(behind).muted
        pen.words(face.inset(if (tiny) 2f else t.px(16), 0f), ink)
    }

    private companion object {
        const val MOST_LINES = 1000
    }
}
