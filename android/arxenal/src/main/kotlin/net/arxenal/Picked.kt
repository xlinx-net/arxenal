package net.arxenal

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role as Part
import java.time.LocalDate
import kotlin.math.min

/**
 * What is in an [ArxCalendar]: a day, or [None], where there may be none, or [Unknown], as nobody knows it. Those two aren't the same, and neither is a day. An app that has always a day and never says `allowEmpty` writes that day itself: there is a composable
 * for it.
 */
@Immutable
public class FieldDate private constructor(
    /** The day, or null if there is none and if nobody knows it. */
    public val day: LocalDate?,
    // As others write it: null is unknown, and the empty text is none
    internal val text: String?,
) {
    /** A day. */
    public constructor(day: LocalDate) : this(day, "$day")

    /** There is none, and that is known. */
    public val isNone: Boolean get() = day == null && text != null

    /** Whether somebody knows it. None is known. */
    public val isKnown: Boolean get() = text != null

    override fun equals(other: Any?): Boolean = other is FieldDate && other.text == text

    override fun hashCode(): Int = text.hashCode()

    override fun toString(): String = if (!isKnown) "unknown" else if (isNone) "none" else "$day"

    public companion object {
        /** There is none. */
        public val None: FieldDate = FieldDate(null, "")

        /** Nobody knows it. */
        public val Unknown: FieldDate = FieldDate(null, null)
    }
}

/**
 * What the pickers of one value share: a colour well, a date on wheels and a calendar. There is a value, or none, or nobody knows it, by the same words as in a field: see [FieldState]. While there is no value they have the one that a hand begins with, and don't
 * show it as chosen. None of them is ever empty on the way, so there is no `required`: who needs that draws the field.
 */
@Stable
public abstract class PickedState<O : ArxValueOptions> internal constructor(initial: O) : ComponentState<O>(initial), ArxValueState {
    private var allows by mutableStateOf(false)
    internal var there by mutableStateOf(There.Value)

    /** Whether somebody knows what is chosen. */
    public val known: Boolean get() = there != There.Unknown

    /** Whether there is none, and that is known. */
    public val isEmpty: Boolean get() = there == There.None

    internal val hasValue: Boolean get() = there == There.Value

    // It has the place that says that there is none
    internal val hasNonePlace: Boolean get() = allows && !isEmpty

    // The value as a text, or that of the one that a hand begins with
    internal abstract val plain: String

    /** The value as a text. Empty while there is none, or nobody knows it: [known]. */
    public val value: String get() = if (hasValue) plain else ""

    /**
     * Whether there may be none: the empty text is a value like any other then, and there is a place that says so at once, by a dial and by a finger. If there may be none no more and there was none, it is what it begins with. Doesn't call back.
     */
    public var allowEmpty: Boolean
        get() = allows
        set(value) {
            if (value == allows) return
            allows = value
            if (!value && isEmpty) there = There.Value
            changed()
        }

    /** Nobody knows any more what is chosen, which isn't the same as none. Doesn't call back. */
    public fun setUnknown() {
        if (known) loseTo(There.Unknown)
    }

    /** There is none from now on, if [allowEmpty] lets it have none. Doesn't call back. */
    public fun clear() {
        if (allows && !isEmpty) loseTo(There.None)
    }

    private fun loseTo(to: There) {
        there = to
        beginAgain()
        changed()
    }

    // It has the value that a hand begins with where there is none
    internal abstract fun beginAgain()

    // All of it at once, from code. The empty text is none. False, and nothing changed, if it won't do
    internal abstract fun putText(text: String): Boolean

    // What somebody else hears in place of a value
    internal val toldValue: String get() = when (there) {
        There.Value -> plain
        There.None -> word(Word.NotSet)
        There.Unknown -> word(Word.NotKnown)
    }

    // The same for who sees it, across from its label
    internal val across: String get() = when (there) {
        There.Value -> ""
        There.None -> word(Word.None)
        There.Unknown -> because("not_known").words
    }

    // --- What a person does, and when they are done with it

    // Calls back
    internal abstract fun told()

    // The same for being done. True if there was somebody to call
    internal abstract fun tellDone(): Boolean

    private val visit = Visit()
    private var isByPerson = false

    // What nobody knows is another thing than none
    private val inIt: String get() = if (known) value else UNKNOWN

    internal fun byPerson(does: () -> Unit) {
        isByPerson = true
        does()
        isByPerson = false
    }

    override fun changed() {
        super<ComponentState>.changed()
        visit.become(inIt, isByPerson)
    }

    // Somebody begins with it
    override fun cameTo(): Unit = visit.at(inIt)

    // And is done with it. What the app says of the last change may be a no, and that is waited for
    override fun goneFrom(): Boolean {
        if (!usable || !isAnother) return false
        var told = true
        onceAnswered { told = usable && isAnother && sayDone() }
        return told
    }

    internal val isAnother: Boolean get() = known && visit.isOther

    internal fun sayDone(): Boolean {
        visit.at(inIt)
        return tellDone()
    }

    // In one go, so they are done with it as well. The dial is on [first] then, which is where it goes on from
    internal fun takeNone(first: Component) {
        stage?.go(first, 0, false) {
            byPerson(::clear)
            told()
            onceAnswered { if (isEmpty) sayDone() }
        }
    }

    // Somebody gave all of it at once, so they are done, also if it is so already. Another one is what the app answered
    internal fun takeWhole(text: String): Boolean {
        val before = inIt
        if (!putText(text)) return false
        val to = inIt
        if (to != before) told()
        onceAnswered { if (inIt == to) sayDone() }
        return true
    }

    // As an action that has all of it. [leads]: without a value it brings somebody there
    internal fun performWhole(operation: Operation, leads: () -> Unit): Outcome {
        val (text, isNone) = when (operation) {
            is Operation.Set -> operation.option to operation.none
            is Operation.Invoke -> operation.option to operation.none
            else -> return Outcome.Unsupported
        }
        if (text.isEmpty() && !isNone) { // Nothing was said, and that isn't none
            if (operation is Operation.Set) return Outcome.BadArguments
            leads()
            return Outcome.Done
        }
        return if (takeWhole(text)) Outcome.Done else Outcome.BadArguments
    }

    // The place for none is a button of its own to a screen reader
    internal fun noneVoice(press: () -> Unit, box: (() -> Box)? = null): Voice = Voice(word(Word.LabelAndPart, called, word(Word.None)), Part.Button, enabled = enabled, press = press, box = box)

    internal companion object {
        // No text has this in it
        const val UNKNOWN = "\u0000"
    }
}

/**
 * The place for none of a picker that has no box: a cross and the word. It is there while there is something, and the picker writes the word by itself where it was. Others say none to the picker, and hear nothing of this.
 */
internal class NonePlace(private val of: PickedState<*>, private val first: () -> Component, private val high: () -> Float) : Component() {
    override val name: String get() = "none_place"
    override val wantedId: String get() = of.id + "-none"
    override val width: Width get() = Width.Fill
    override val stops: Int get() = 1
    override val away: Boolean get() = !of.hasNonePlace

    override fun activate(stop: Int): Unit = of.takeNone(first())

    override fun voice(): Voice = of.noneVoice({ reach(0) })

    override fun measure(width: Float?): Extent = Extent(width ?: theme.metrics.column.value, high())

    override fun stopBox(stop: Int): Box {
        val across = min(wide, theme.wideWith(word(Word.None)) + 2 * if (theme.tiny) 2f else theme.px(16))
        return Box((wide - across) / 2, 0f, across, tall)
    }

    override fun stopRadius(stop: Int): Float = theme.controlRadius(tall)

    override fun paint(pen: Pen) {
        if (pressed) pen.rect(stopBox(0), stopRadius(0), theme.on(behind).rowPressed)
        pen.noneWord(bounds, behind, word(Word.None), true)
    }
}

// How wide that place is in a box, or how high below others
internal val Theme.noneWide: Float get() = if (tiny) 13f else px(48)

private val Theme.cross: Float get() = if (tiny) 13f else icon(Size.Small)

private fun Theme.wideWith(words: String): Float = cross + (if (tiny) 1f else px(8)) + small.width(words)

// The cross in it
internal fun Pen.none(box: Box, ground: Color): Unit = icon(Icons.cross, box.cx, box.cy, theme.cross, theme.on(ground).muted)

// In the middle. Without the cross the word is where it was, so that nothing moves
internal fun Pen.noneWord(room: Box, ground: Color, words: String, withCross: Boolean) {
    val all = theme.wideWith(words)
    val left = room.x + (room.w - all) / 2
    if (withCross) none(Box(left, room.y, theme.cross, room.h), ground)
    val wide = theme.small.width(words)
    text(theme.small, words, Box(left + all - wide, room.y, wide + 1, room.h), Align.Left, theme.on(ground).muted)
}
