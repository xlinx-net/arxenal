package net.arxenal

import androidx.compose.animation.core.withInfiniteAnimationFrameMillis
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.isSpecified
import androidx.compose.ui.semantics.Role as Part
import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

// --- What several components share ------------------------------------------------------------------------------------

/** Something that is on or off. */
@Stable
public abstract class TogglingState<O : Any> internal constructor(initial: O, on: Boolean) : ComponentState<O>(initial) {
    private var lit by mutableStateOf(on)

    // Somebody knows it. Otherwise it is neither on nor off, which only an ArxToggle can say
    internal var isKnown: Boolean by mutableStateOf(true)
        private set
    private val way = Tween(this, if (on) 1f else 0f)

    /** Whether it is on. False as well while nobody knows it. */
    public val on: Boolean get() = lit

    // 0 off, 1 on, and between them on the way
    internal val sway: Float get() = way.now

    /** Switches it from code. Doesn't call back. */
    public fun setOn(on: Boolean) {
        if (on == lit && isKnown) return
        way.go(if (on) 1f else 0f, if (isKnown) theme.quick else 0)
        lit = on
        isKnown = true
        changed()
    }

    // Nobody knows any more whether it is on
    internal fun forget() {
        if (!isKnown) return
        lit = false
        isKnown = false
        way.jump(0f)
        changed()
    }

    // To that, as a person or somebody else says it
    private fun land(on: Boolean) {
        if (!enabled || on == lit && isKnown) return
        setOn(on)
        told(on)
    }

    /** Switches it over as if someone pressed it, and calls back. Disabled, it does nothing, nor while nobody knows how it is: nothing says what the other way is. */
    public fun flip() {
        if (isKnown) land(!on)
    }

    internal abstract fun told(on: Boolean)

    // Null: nobody knows it
    internal abstract fun onOf(options: O): Boolean?

    override fun sayingOf(options: O): Any? = onOf(options)

    override fun assign(now: O, first: Boolean): Unit = onOf(now)?.let(::setOn) ?: forget()

    override fun begin(): Unit = way.jump(if (on) 1f else 0f)

    override fun save(): Any? = if (isKnown) on else NOBODY

    override fun restore(saved: Any) {
        isKnown = saved != NOBODY
        lit = saved as? Boolean ?: false
    }

    override val stops: Int get() = 1

    override fun activate(stop: Int): Unit = flip()

    // How it begins, or is put back to, and whether it is of the moment
    internal open val resetsTo: Boolean? get() = null
    internal open val passes: Boolean get() = false

    // To that, as if a person did it
    internal fun goBack() {
        resetsTo?.let(::land)
    }

    override fun describe(): List<Affordance> = listOf(about(Kind.Toggle).copy(on = on, unknown = !isKnown, defaultOn = resetsTo, passing = passes))

    override fun perform(id: String, operation: Operation): Outcome = switched(operation, if (isKnown) on else null, ::land)
}

// What is kept of a value that nobody knows
internal const val NOBODY = "unknown"

// Which way is always said, so that nothing is switched over blindly. Nor is what nobody knows, which is null: it is set to that
internal fun switched(operation: Operation, on: Boolean?, land: (Boolean) -> Unit): Outcome {
    val to = when (operation) {
        is Operation.Flip -> operation.on
        is Operation.Set -> when {
            operation.option.isNotEmpty() -> null
            operation.value == 1f -> true
            operation.value == 0f -> false
            else -> null
        } ?: return Outcome.BadArguments
        else -> return Outcome.Unsupported
    }
    if (to != on) land(to)
    return Outcome.Done
}

internal fun pressed(operation: Operation, press: () -> Unit): Outcome = when {
    operation !is Operation.Invoke -> Outcome.Unsupported
    operation.option.isNotEmpty() -> Outcome.BadArguments // There is nothing to choose here
    else -> {
        press()
        Outcome.Done
    }
}

/** One of a few things to choose. */
@Immutable
public data class Choice(
    /** Its words. */
    val label: String = "",
    /** Its id. Made from its label if left out. */
    val id: String = "",
    /** Drawn before its words. */
    val icon: Icon? = null,
)

internal fun List<Choice>.named(): List<Choice> {
    val ids = unique(map { it.id.ifEmpty { idOf(it.label) } })
    return mapIndexed { i, one -> one.copy(id = ids[i]) }
}

// What is chosen stays so by its id, wherever it is now, and none is if it is gone. What was said to be chosen before there was
// anything counts once there is.
internal fun keptChosen(at: Int, wasEmpty: Boolean, one: String?, now: List<String>): Int = when {
    !wasEmpty -> if (one == null) -1 else now.indexOf(one)
    now.isEmpty() || at in now.indices -> at
    else -> -1
}

// What a number that an app chooses means: a number that none of them has is none. Before there are any it waits for them
internal fun meantBy(index: Int, count: Int): Int = if (index < 0 || count in 1..index) -1 else index

/** One of a few, all of them visible. Each can have the focus, and a press chooses it. */
@Stable
public abstract class ChoosingState<O : Any> internal constructor(initial: O, chosen: Int) : ComponentState<O>(initial) {
    private var all by mutableStateOf(emptyList<Choice>())
    private var at by mutableIntStateOf(chosen)

    /** What can be chosen, with the ids that were made. */
    public val choices: List<Choice> get() = all

    /** The index of the chosen one, or -1 for none. */
    public val chosen: Int get() = if (at in all.indices || !begun) at else -1

    /**
     * Chooses from code; -1, or one that isn't there, chooses none. Doesn't call back. Before there is anything to choose from, it counts once there
     * is.
     */
    public fun choose(index: Int) {
        val to = meantBy(index, if (begun) all.size else 0)
        if (to == at) return
        at = to
        moved()
        changed()
    }

    internal abstract fun told(index: Int)

    // Something else was chosen
    internal open fun moved() = Unit

    internal abstract fun choicesOf(options: O): List<Choice>

    internal abstract fun chosenOf(options: O): Int

    override fun accept(last: O?, now: O) {
        if (last != null && choicesOf(last) == choicesOf(now)) return
        val before = all
        val one = before.getOrNull(at)?.id
        all = choicesOf(now).named()
        val to = keptChosen(at, before.isEmpty(), one, all.map { it.id })
        if (to == at && (at < 0 || before.isNotEmpty())) return
        at = to
        moved()
    }

    override fun sayingOf(options: O): Any? = chosenOf(options)

    override fun assign(now: O, first: Boolean): Unit = choose(chosenOf(now))

    override fun save(): Any? = at

    override fun restore(saved: Any) {
        at = saved as? Int ?: return
    }

    override val stops: Int get() = all.size

    override fun nameOf(stop: Int): Any? = all.getOrNull(stop)?.id

    override fun activate(stop: Int) {
        if (stop !in all.indices) return
        choose(stop)
        told(stop)
    }

    private val at0: Int get() = if (focusedStop >= 0) focusedStop else chosen

    // One of them is what is set. A path is only gone through
    internal open val isChoice: Boolean get() = true

    // The id of the one that it is put back to
    internal open val resetTo: String get() = ""

    // To that, as if a person did it
    internal fun goBack() {
        val to = all.indexOfFirst { it.id == resetTo }
        if (!enabled || to < 0 || to == chosen) return
        choose(to)
        told(to)
    }

    override fun describe(): List<Affordance> = listOf(
        about(Kind.List).copy(
            items = all.mapIndexed { i, one -> Item(one.id, one.label, i == chosen) },
            total = all.size,
            focused = at0,
        ).let { if (isChoice) it.asChoice(resetTo) else it },
    )

    override fun perform(id: String, operation: Operation): Outcome {
        when (operation) {
            is Operation.Move, is Operation.Focus -> {
                if (operation is Operation.Move && all.isEmpty()) return Outcome.NoEffect
                val to = when (operation) {
                    is Operation.Focus -> operation.index
                    is Operation.Move -> at0.plus(operation.by, all.lastIndex)
                }
                if (to !in all.indices) return Outcome.BadArguments
                if (to >= stops) return Outcome.NoEffect // Where one is already, at the end of a path
                if (stage?.onTop(this) == true) stage?.turnTo(this, to)
                changed()
            }
            is Operation.Select -> {
                if (all.isEmpty()) return Outcome.NoEffect
                val to = if (operation.option.isEmpty()) at0 else all.indexOfFirst { it.id == operation.option }
                if (to !in all.indices) return Outcome.UnknownOption
                activate(to)
            }
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }

    internal open val part: Part get() = Part.RadioButton

    override fun voices(): List<Voice> = all.take(stops).mapIndexed { i, one ->
        Voice(
            one.label.ifEmpty { one.id },
            part,
            selected = i == chosen,
            enabled = enabled,
            press = { reach(i) },
            box = { stopBox(i) },
        )
    }

    override fun voice(): Voice? = if (label.isEmpty()) null else Voice(label, ofChoices = isChoice)
}

// --- Buttons ----------------------------------------------------------------------------------------------------------

/** What an [ArxButton] is made from. */
@Immutable
public data class ArxButtonOptions(
    /** Its words. Without them but with an icon it is a circle: then give it an id. */
    val label: String = "",
    /** Its id for others. Made from the label if left out. */
    val id: String = "",
    /** Drawn before the words, or alone. */
    val icon: Icon? = null,
    /** How strongly it is drawn. */
    val variant: Variant = Variant.Solid,
    /** What it is about, as a colour. */
    val tone: Tone = Tone.Primary,
    /** How large it is. */
    val size: Size = Size.Medium,
    /** How wide it is. */
    val width: Width = Width.Natural,
    /** It is what a plain press should do, for whoever shows this screen elsewhere. */
    val primary: Boolean = false,
    /** Called when it is pressed. */
    val onPress: (() -> Unit)? = null,
    /** It shows that it is busy. Meanwhile others see it as disabled, and a press on it does nothing. */
    val loading: Boolean = false,
)

/** What an [ArxIconButton] is made from. */
@Immutable
public data class ArxIconButtonOptions(
    /** What is drawn. */
    val icon: Icon,
    /** What it is called to others. It isn't drawn. */
    val label: String,
    /** Called when it is pressed. */
    val onPress: (() -> Unit)?,
    /** How strongly it is drawn. Solid has the primary tone, the others the neutral one. */
    val variant: Variant = Variant.Soft,
    /** How large it is. */
    val size: Size = Size.Medium,
)

/** What an app can do with a button after it was made. */
@Stable
public abstract class PressingState<O : Any> internal constructor(initial: O) : ComponentState<O>(initial) {
    private var busy by mutableStateOf(false)
    internal var spin by mutableFloatStateOf(0f)

    /**
     * Whether it shows that it is busy. Meanwhile it is offered as disabled, and a press on it does nothing. The dial
     * stays on it.
     */
    public var loading: Boolean
        get() = busy
        set(value) {
            if (value == busy) return
            busy = value
            changed()
        }

    /** What is drawn before its words, or alone. */
    public var icon: Icon? by mutableStateOf(null)

    // What it is made from, whichever of the two it is
    internal abstract val made: ArxButtonOptions

    // An icon alone, whatever it is called to others
    internal open val bare: Boolean get() = label.isEmpty()

    override val width: Width get() = made.width
    override val stops: Int get() = 1

    override fun tapped(x: Float, y: Float) {
        if (!loading) super.tapped(x, y)
    }

    override fun activate(stop: Int) {
        if (!loading) made.onPress?.invoke()
    }

    override fun describe(): List<Affordance> =
        listOf(about(Kind.Action).copy(enabled = enabled && !loading, primary = made.primary))

    override fun voice(): Voice = voiceOf(describe().single()).let { if (loading) it.copy(state = word(Word.Busy)) else it }

    override fun perform(id: String, operation: Operation): Outcome = pressed(operation) { activate(0) }

    @Composable
    override fun Present(
        options: O,
        modifier: Modifier,
        reach: Reach,
        values: Values,
        content: (@Composable () -> Unit)?,
    ) {
        super.Present(options, modifier, reach, values, content)
        if (loading) Spin(LocalStage.current.theme.normal > 0, LOADING) { spin = it }
    }

    private val face: Face get() = if (made.size == Size.Small) theme.small else theme.text

    override fun measure(width: Float?): Extent {
        val t = theme
        val flat = t.control(made.size)
        val tall = flat + t.edge
        if (width != null) return Extent(width, tall)
        if (bare) return Extent(flat, tall)
        val before = if (icon != null) t.icon(made.size) + t.iconGap else 0f
        val wanted = face.width(label) + before + if (t.tiny) 8f else tall * 0.8f
        return Extent(min(max(tall * 1.5f, wanted), t.metrics.column.value), tall)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val look = controlLook(t, made.variant, made.tone, standing, behind)
        val on = pen.box(bounds, stopRadius(0), look)
        val size = t.icon(made.size)
        if (loading) return pen.spinner(on.cx, on.cy, size / 2, look.ink, spin)
        val icon = icon
        if (bare) {
            if (icon != null) pen.icon(icon, on.cx, on.cy, size, look.ink)
            return
        }
        val before = if (icon != null) size + t.iconGap else 0f
        val room = on.w - (if (t.tiny) 4f else on.h * 0.5f) - before
        val words = min(room, face.width(label))
        val left = on.x + (on.w - words - before) / 2
        if (icon != null) pen.icon(icon, left + size / 2, on.cy, size, look.ink)
        pen.text(face, label, Box(left + before, on.y, words, on.h), Align.Left, look.ink)
    }
}

/** What an app can do with an [ArxButton] after it was made. */
@Stable
public class ArxButtonState : PressingState<ArxButtonOptions>(ArxButtonOptions()) {
    override val name: String get() = "button"
    override val made: ArxButtonOptions get() = options
    override val wantedId: String get() = options.id

    override fun labelOf(options: ArxButtonOptions): String = options.label

    override fun accept(last: ArxButtonOptions?, now: ArxButtonOptions) {
        if (last?.icon != now.icon) icon = now.icon
        // A state may have been made busy before it got its options
        if (now.loading != (last?.loading ?: false)) loading = now.loading
    }
}

/** What an app can do with an [ArxIconButton] after it was made. */
@Stable
public class ArxIconButtonState : PressingState<ArxIconButtonOptions>(ArxIconButtonOptions(Icons.more, "", null)) {
    override val name: String get() = "icon_button"
    override val bare: Boolean get() = true
    override val made: ArxButtonOptions
        get() = ArxButtonOptions(
            variant = options.variant,
            tone = if (options.variant == Variant.Solid) Tone.Primary else Tone.Neutral,
            size = options.size,
            onPress = options.onPress,
        )

    override fun labelOf(options: ArxIconButtonOptions): String = options.label

    override fun accept(last: ArxIconButtonOptions?, now: ArxIconButtonOptions) {
        if (last?.icon != now.icon) icon = now.icon
    }
}

// Goes around as long as it is on the screen
@Composable
internal fun Spin(animate: Boolean, around: Int, told: (Float) -> Unit) {
    if (animate) {
        LaunchedEffect(around) {
            while (true) withInfiniteAnimationFrameMillis { told(it % around / around.toFloat()) }
        }
    }
}

/** A button to press, with words, an icon or both. [ArxButtonOptions] says what each option does. */
@Composable
public fun ArxButton(
    label: String,
    modifier: Modifier = Modifier,
    id: String = "",
    icon: Icon? = null,
    variant: Variant = Variant.Solid,
    tone: Tone = Tone.Primary,
    size: Size = Size.Medium,
    width: Width = Width.Natural,
    primary: Boolean = false,
    loading: Boolean = false,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    state: ArxButtonState = remember { ArxButtonState() },
    onPress: (() -> Unit)? = null,
) {
    val options = ArxButtonOptions(label, id, icon, variant, tone, size, width, primary, onPress, loading)
    state.Present(options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Said, null)
}

private const val LOADING = 900

/** A round button that shows only an icon; its label is for those who can't see it. */
@Composable
public fun ArxIconButton(
    icon: Icon,
    label: String,
    onPress: (() -> Unit)?,
    modifier: Modifier = Modifier,
    variant: Variant = Variant.Soft,
    size: Size = Size.Medium,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    state: ArxIconButtonState = remember { ArxIconButtonState() },
) {
    state.Present(ArxIconButtonOptions(icon, label, onPress, variant, size), modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Said, null)
}

// --- Choosing one -----------------------------------------------------------------------------------------------------

/** What an [ArxSegmented] is made from. */
@Immutable
public data class ArxSegmentedOptions(
    /** What is chosen here, for others. It isn't drawn. */
    val label: String = "",
    /** Its id for others. Made from the label if left out. */
    val id: String = "",
    /** What can be chosen, in order. */
    val choices: List<Choice> = emptyList(),
    /** The index of the one that is chosen. -1 is none. */
    val chosen: Int = 0,
    /** How large it is. */
    val size: Size = Size.Medium,
    /** How wide it is. */
    val width: Width = Width.Natural,
    /** Called when a person chose one, also if it was the chosen one already. */
    val onChange: ((Int) -> Unit)? = null,
    override val changed: Boolean = false,
    override val now: String = "",
    /** The id of the choice that it is put back to: `reset()` of its state. Others get it. */
    val resetTo: String = "",
) : ArxValueOptions

// One of the parts of a bar, and how much of that is no room for its words
private val Theme.segmentPad: Float get() = if (tiny || skin.surface == Surface.Hairline || skin.oneBit) 0f else px(5)
internal val Theme.besideWords: Float get() = if (tiny) 2f else px(12)

internal fun Theme.segment(all: Box, count: Int, stop: Int): Box {
    val inside = all.inset(segmentPad)
    val (left, right) = partOf(inside.w, max(1, count), stop)
    return Box(inside.x + left, inside.y, right - left, inside.h)
}

// From where to where one of so many equal parts is: each is whole, so some have one more than others, and together they are all of it
internal fun partOf(all: Float, count: Int, part: Int): Pair<Float, Float> {
    fun end(at: Int) = if (at == count) all else floor(all * at / count)
    return end(part) to end(part + 1)
}

// What the words of one have in so much, beside its icon
internal fun Theme.roomForWords(one: Choice, room: Float, size: Float, gap: Float): Float =
    max(0f, room - if (one.icon == null) 0f else size + if (one.label.isEmpty()) 0f else gap)

/** What an app can do with an [ArxSegmented] after it was made. */
@Stable
public class ArxSegmentedState(chosen: Int = 0) : ChoosingState<ArxSegmentedOptions>(ArxSegmentedOptions(), chosen), ArxValueState {
    private val place = Tween(this, 0f)

    override val name: String get() = "segmented"
    override val wantedId: String get() = options.id
    override val width: Width get() = options.width

    override val resetTo: String get() = options.resetTo

    /** Back to [ArxSegmentedOptions.resetTo], as if a person did it: calls back if that is another one. */
    public fun reset(): Unit = goBack()

    override fun labelOf(options: ArxSegmentedOptions): String = options.label

    override fun told(index: Int) {
        options.onChange?.takeUnless { isGone }?.invoke(index)
    }

    override fun choicesOf(options: ArxSegmentedOptions): List<Choice> = options.choices

    override fun chosenOf(options: ArxSegmentedOptions): Int = options.chosen

    override fun begin(): Unit = place.jump(max(0, chosen).toFloat())

    override fun moved() {
        if (chosen >= 0) place.go(chosen.toFloat(), theme.quick * 3 / 2)
    }

    private val pad: Float get() = theme.segmentPad

    override fun measure(width: Float?): Extent {
        val t = theme
        val tall = t.control(options.size)
        if (width != null) return Extent(width, tall)
        val widest = choices.maxOfOrNull { one ->
            val words = t.small.width(one.label)
            val icon = if (one.icon != null) t.icon(Size.Small) + (if (words > 0) t.iconGap else 0f) else 0f
            words + icon + if (t.tiny) 6f else tall * 0.6f
        } ?: 0f
        return Extent(min(max(tall, widest) * choices.size + 2 * pad, t.metrics.column.value), tall)
    }

    override fun stopBox(stop: Int): Box = theme.segment(bounds, choices.size, stop)

    override fun stopRadius(stop: Int): Float = theme.controlRadius(tall - 2 * pad)

    override fun paint(pen: Pen) {
        val t = theme
        val colors = t.colors
        val radius = t.controlRadius(tall)
        val open = t.skin.oneBit || t.skin.surface == Surface.Hairline
        if (!open) pen.rect(bounds, radius, colors.raised.color)
        if (t.outlined) pen.frame(bounds, radius, colors.outline, t.line)
        if (chosen >= 0) {
            val at = place.now.coerceIn(0f, choices.lastIndex.toFloat())
            val from = stopBox(at.toInt())
            val to = stopBox(min(choices.lastIndex, at.toInt() + 1))
            val part = at - floor(at)
            val look = controlLook(t, Variant.Solid, Tone.Primary, Now(), colors.raised.color)
            pen.box(from.copy(x = from.x + (to.x - from.x) * part, w = from.w + (to.w - from.w) * part), stopRadius(0), look.copy(deep = false))
        }
        val under = if (open) behind else colors.raised.color
        choices.forEachIndexed { i, one ->
            val box = stopBox(i)
            val near = chosen >= 0 && abs(place.now - i) < 0.5f
            val quiet = t.on(under).run { if (pressed && pressedStop == i) text else muted }
            val ink = if (near) colors.primary.on else quiet
            pen.iconAndWords(t.small, one, box, t.icon(Size.Small), t.iconGap, box.w - t.besideWords, ink)
        }
    }
}

// An icon with its words after it, both together in the middle
internal fun Pen.iconAndWords(face: Face, one: Choice, box: Box, size: Float, gap: Float, room: Float, ink: Color) {
    val words = min(face.width(one.label), theme.roomForWords(one, room, size, gap))
    val before = if (one.icon != null) size + (if (words > 0) gap else 0f) else 0f
    val left = box.x + (box.w - words - before) / 2
    if (one.icon != null) icon(one.icon, left + size / 2, box.cy, size, ink)
    text(face, one.label, Box(left + before, box.y, words, box.h), Align.Left, ink)
}

/**
 * A few choices beside each other in one bar, one of them chosen. [ArxSegmentedOptions] says what each option does.
 * What is given as [chosen] is so: if the app doesn't take over a change that it is told, that is undone.
 */
@Composable
public fun ArxSegmented(
    choices: List<Choice>,
    chosen: Int,
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    size: Size = Size.Medium,
    width: Width = Width.Natural,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    resetTo: String = "",
    state: ArxSegmentedState = remember { ArxSegmentedState() },
    onChange: ((Int) -> Unit)? = null,
) {
    val options = ArxSegmentedOptions(label, id, choices, chosen, size, width, onChange, changed, now, resetTo)
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning))
}

/**
 * The same with a value of its own. The [state] has it, knows where it starts, and keeps it when the activity is made
 * again.
 */
@Composable
public fun ArxSegmented(
    choices: List<Choice>,
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    size: Size = Size.Medium,
    width: Width = Width.Natural,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    resetTo: String = "",
    state: ArxSegmentedState = rememberArxSegmentedState(),
    onChange: ((Int) -> Unit)? = null,
) {
    val options = ArxSegmentedOptions(
        label = label,
        id = id,
        choices = choices,
        size = size,
        width = width,
        onChange = onChange,
        changed = changed,
        now = now,
        resetTo = resetTo,
    )
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Own)
}

/** The state of an [ArxSegmented] that has a value of its own. It is kept when the activity is made again. */
@Composable
public fun rememberArxSegmentedState(chosen: Int = 0): ArxSegmentedState =
    rememberState({ ArxSegmentedState() }) { ArxSegmentedState(chosen) }

/** What an [ArxRadio] is made from. */
@Immutable
public data class ArxRadioOptions(
    /** What is chosen here, for others. It isn't drawn. */
    val label: String = "",
    /** Its id for others. Made from the label if left out. */
    val id: String = "",
    /** What can be chosen, in order. Their icons aren't drawn. */
    val choices: List<Choice> = emptyList(),
    /** The index of the one that is chosen. -1 is none. */
    val chosen: Int = 0,
    /** How wide it is. */
    val width: Width = Width.Fill,
    /** Called when a person chose one, also if it was the chosen one already. */
    val onChange: ((Int) -> Unit)? = null,
    override val changed: Boolean = false,
    override val now: String = "",
    /** The id of the choice that it is put back to: `reset()` of its state. Others get it. */
    val resetTo: String = "",
) : ArxValueOptions

internal val Theme.markSize: Float get() = px(Sizes.markSide)

// At both sides of a row, how far its words are from its beginning, and how high so many are
internal val Theme.radioPad: Float get() = if (tiny) 2f else px(14)
internal val Theme.beforeRadioWords: Float get() = radioPad + markSize + wordsGap

internal fun Theme.radioHeight(rows: Int): Float = control(Size.Medium) * rows

/** What an app can do with an [ArxRadio] after it was made. */
@Stable
public class ArxRadioState(chosen: Int = 0) : ChoosingState<ArxRadioOptions>(ArxRadioOptions(), chosen), ArxValueState {
    override val name: String get() = "radio"
    override val wantedId: String get() = options.id
    override val width: Width get() = options.width

    override val resetTo: String get() = options.resetTo

    /** Back to [ArxRadioOptions.resetTo], as if a person did it: calls back if that is another one. */
    public fun reset(): Unit = goBack()

    override fun labelOf(options: ArxRadioOptions): String = options.label

    override fun told(index: Int) {
        options.onChange?.takeUnless { isGone }?.invoke(index)
    }

    override fun choicesOf(options: ArxRadioOptions): List<Choice> = options.choices

    override fun chosenOf(options: ArxRadioOptions): Int = options.chosen

    override fun measure(width: Float?): Extent {
        val t = theme
        val wide = width ?: ((choices.maxOfOrNull { t.text.width(it.label) } ?: 0f) + t.beforeRadioWords + t.radioPad)
        return Extent(wide, t.radioHeight(choices.size))
    }

    override fun stopBox(stop: Int): Box {
        val each = tall / max(1, stops)
        val gap = if (theme.tiny) 0f else theme.px(4)
        return Box(0f, stop * each + gap / 2, wide, each - gap)
    }

    override fun stopRadius(stop: Int): Float = min(theme.controlRadius(stopBox(0).h), theme.px(20))

    override fun paint(pen: Pen) {
        val t = theme
        val colors = t.colors
        val size = t.markSize
        val pad = t.radioPad
        val under = behind
        choices.forEachIndexed { i, one ->
            val box = stopBox(i)
            val on = i == chosen
            if (pressed && pressedStop == i) pen.rect(box, stopRadius(i), t.on(under).lightlyPressed)
            val line = t.on(under).run { if (on) marks.primary else outline }
            val cx = box.x + pad + size / 2
            pen.circle(cx, box.cy, size / 2, t.line, line)
            if (on) pen.disc(cx, box.cy, max(2f, size / 4), line)
            val left = t.beforeRadioWords
            pen.text(t.text, one.label, Box(left, box.y, box.w - left - pad, box.h), Align.Left, colors.background.on)
        }
    }
}

/**
 * A few choices below each other, one of them chosen. [ArxRadioOptions] says what each option does. What is given as
 * [chosen] is so: if the app doesn't take over a change that it is told, that is undone.
 */
@Composable
public fun ArxRadio(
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
    changed: Boolean = false,
    now: String = "",
    resetTo: String = "",
    state: ArxRadioState = remember { ArxRadioState() },
    onChange: ((Int) -> Unit)? = null,
) {
    val options = ArxRadioOptions(label, id, choices, chosen, width, onChange, changed, now, resetTo)
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning))
}

/**
 * The same with a value of its own. The [state] has it, knows where it starts, and keeps it when the activity is made
 * again.
 */
@Composable
public fun ArxRadio(
    choices: List<Choice>,
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    width: Width = Width.Fill,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    resetTo: String = "",
    state: ArxRadioState = rememberArxRadioState(),
    onChange: ((Int) -> Unit)? = null,
) {
    val options = ArxRadioOptions(label = label, id = id, choices = choices, width = width, onChange = onChange, changed = changed, now = now, resetTo = resetTo)
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Own)
}

/** The state of an [ArxRadio] that has a value of its own. It is kept when the activity is made again. */
@Composable
public fun rememberArxRadioState(chosen: Int = 0): ArxRadioState =
    rememberState({ ArxRadioState() }) { ArxRadioState(chosen) }

// --- On and off -------------------------------------------------------------------------------------------------------

/** What an [ArxToggle] is made from. */
@Immutable
public data class ArxToggleOptions(
    /** What it is called, on the screen and to others. */
    val label: String = "",
    /** Its id for others. Made from the label if left out. */
    val id: String = "",
    /** Whether it is on. Null: nobody knows it. It shows as --, and is neither on nor off. Who says what it is to be can set it; a press does nothing. */
    val on: Boolean? = false,
    /** Whether the label is drawn. */
    val showsLabel: Boolean = true,
    /** How wide it is. */
    val width: Width = Width.Natural,
    /** Called when a person switched it. */
    val onChange: ((Boolean) -> Unit)? = null,
    override val changed: Boolean = false,
    override val now: String = "",
    /** How it begins, or is put back to: `reset()` of its state. Others get it. Null: nobody knows, which isn't off. */
    val resetTo: Boolean? = null,
    /** It is of the moment. Others see that: who keeps how a page is leaves it out. */
    val passing: Boolean = false,
) : ArxValueOptions

internal val Theme.switchSize: Extent get() = Extent(px(Sizes.switchWidth), px(Sizes.switchHeight))

// For rows too. `on` goes from 0 to 1.
internal fun Pen.switch(box: Box, on: Float, pressed: Boolean) {
    val lit = on > 0.5f
    val radius = theme.controlRadius(box.h)
    val place = on.coerceIn(0f, 1f)
    if (theme.skin.oneBit) {
        val half = box.w / 2
        if (lit) rect(box, 0f, Color.White) else frame(box, 0f, Color.White, theme.line)
        val block = Box(box.x + place * (box.w - half), box.y, half, box.h)
        rect(block.inset(2 * theme.line), 0f, if (lit) Color.Black else Color.White)
        return
    }
    val off = theme.skin.anywhere.switchOff
    val full = theme.skin.anywhere.switchOn
    if (off.fill.isSpecified) {
        rect(box, radius, off.fill.toward(full.fill, place))
    } else if (lit) {
        rect(box, radius, full.fill)
    } else {
        frame(box, radius, off.line, theme.line)
    }
    val pad = max(1.5f, box.h / 9) + if (pressed) 1f else 0f
    val tall = box.h - 2 * pad
    val round = theme.skin.controlRound >= 30
    val wide = if (round) tall else tall * 0.75f
    val knob = if (lit) full.ink else off.ink
    val left = box.x + pad + on * (box.w - 2 * pad - wide)
    rect(Box(left, box.y + pad, wide, tall), if (round) CIRCLE else theme.controlRadius(tall), knob)
}

/** What an app can do with an [ArxToggle] after it was made. */
@Stable
public class ArxToggleState(on: Boolean? = false) : TogglingState<ArxToggleOptions>(ArxToggleOptions(), on == true), ArxValueState, ArxReads {
    init {
        if (on == null) forget()
    }

    /** Whether somebody knows whether it is on. */
    public val known: Boolean get() = isKnown

    /** Nobody knows any more whether it is on. Doesn't call back. */
    public fun setUnknown(): Unit = forget()

    /** That nobody knows whether it is on. Otherwise nothing, as the system says that itself. */
    override val reads: String get() = if (known) "" else notKnown

    override val name: String get() = "toggle"
    override val wantedId: String get() = options.id
    override val width: Width get() = if (words) options.width else Width.Natural
    private val words: Boolean get() = options.showsLabel && label.isNotEmpty()
    private val pad: Float get() = if (theme.tiny) 0f else theme.px(18)

    override val resetsTo: Boolean? get() = options.resetTo
    override val passes: Boolean get() = options.passing

    /** Back to [ArxToggleOptions.resetTo], as if a person did it: calls back if it isn't so already. */
    public fun reset(): Unit = goBack()

    override fun labelOf(options: ArxToggleOptions): String = options.label

    override fun told(on: Boolean) {
        options.onChange?.takeUnless { isGone }?.invoke(on)
    }

    override fun onOf(options: ArxToggleOptions): Boolean? = options.on

    override fun measure(width: Float?): Extent {
        val t = theme
        val size = t.switchSize
        if (!words) return size
        val natural = min(t.metrics.column.value, t.text.width(label) + t.wordsGap + size.w + 2 * pad)
        return Extent(width ?: natural, if (t.tiny) t.control(Size.Medium) else max(size.h, t.control(Size.Small)))
    }

    override fun paint(pen: Pen) {
        val t = theme
        val size = t.switchSize
        val sides = if (words) pad else 0f
        val box = Box(wide - size.w - sides, (tall - size.h) / 2, size.w, size.h)
        if (known) {
            pen.switch(box, sway, pressed)
        } else { // What moves on it would say how it is
            val on = t.on(behind)
            pen.frame(box, t.controlRadius(box.h), on.outline, if (t.tiny) 1f else max(1f, t.line))
            pen.text(t.small, UNKNOWN, box, Align.Center, on.muted)
        }
        if (words) {
            pen.text(t.text, label, Box(sides, 0f, box.x - t.wordsGap - sides, tall), Align.Left, t.colors.background.on)
        }
    }
}

/**
 * A switch that is on or off, with its label to the left. [ArxToggleOptions] says what each option does. What is
 * given as [on] is so: if the app doesn't take over a change that it is told, that is undone.
 */
@Composable
public fun ArxToggle(
    label: String,
    on: Boolean?,
    modifier: Modifier = Modifier,
    id: String = "",
    showsLabel: Boolean = true,
    width: Width = Width.Natural,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    resetTo: Boolean? = null,
    passing: Boolean = false,
    state: ArxToggleState = remember { ArxToggleState() },
    onChange: ((Boolean) -> Unit)? = null,
) {
    val options = ArxToggleOptions(label, id, on, showsLabel, width, onChange, changed, now, resetTo, passing)
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning))
}

/**
 * The same with a value of its own. The [state] has it, knows where it starts, and keeps it when the activity is made
 * again.
 */
@Composable
public fun ArxToggle(
    label: String,
    modifier: Modifier = Modifier,
    id: String = "",
    showsLabel: Boolean = true,
    width: Width = Width.Natural,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    resetTo: Boolean? = null,
    passing: Boolean = false,
    state: ArxToggleState = rememberArxToggleState(),
    onChange: ((Boolean) -> Unit)? = null,
) {
    val options = ArxToggleOptions(label = label, id = id, showsLabel = showsLabel, width = width, onChange = onChange, changed = changed, now = now, resetTo = resetTo, passing = passing)
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Own)
}

/** The state of an [ArxToggle] that has a value of its own. It is kept when the activity is made again. */
@Composable
public fun rememberArxToggleState(on: Boolean? = false): ArxToggleState =
    rememberState({ ArxToggleState() }) { ArxToggleState(on) }

/** What an [ArxCheckbox] is made from. */
@Immutable
public data class ArxCheckboxOptions(
    /** What it is called, on the screen and to others. */
    val label: String = "",
    /** Its id for others. Made from the label if left out. */
    val id: String = "",
    /** Whether it is ticked. */
    val on: Boolean = false,
    /** How wide it is. */
    val width: Width = Width.Natural,
    /** Called when a person switched it. */
    val onChange: ((Boolean) -> Unit)? = null,
    override val changed: Boolean = false,
    override val now: String = "",
    /** How it begins, or is put back to: `reset()` of its state. Others get it. Null: nobody knows, which isn't off. */
    val resetTo: Boolean? = null,
    /** It is of the moment. Others see that: who keeps how a page is leaves it out. */
    val passing: Boolean = false,
) : ArxValueOptions

/** What an app can do with an [ArxCheckbox] after it was made. */
@Stable
public class ArxCheckboxState(on: Boolean = false) : TogglingState<ArxCheckboxOptions>(ArxCheckboxOptions(), on), ArxValueState {
    override val name: String get() = "checkbox"
    override val wantedId: String get() = options.id
    override val width: Width get() = options.width
    private val pad: Float get() = if (theme.tiny) 0f else theme.px(8)

    override val resetsTo: Boolean? get() = options.resetTo
    override val passes: Boolean get() = options.passing

    /** Back to [ArxCheckboxOptions.resetTo], as if a person did it: calls back if it isn't so already. */
    public fun reset(): Unit = goBack()

    override fun labelOf(options: ArxCheckboxOptions): String = options.label

    override fun told(on: Boolean) {
        options.onChange?.takeUnless { isGone }?.invoke(on)
    }

    override fun onOf(options: ArxCheckboxOptions): Boolean = options.on

    override fun voice(): Voice = voiceOf(describe().single()).copy(part = Part.Checkbox)

    override fun measure(width: Float?): Extent {
        val t = theme
        val words = if (label.isEmpty()) 0f else t.wordsGap + t.text.width(label)
        return Extent(
            width ?: min(t.markSize + 2 * pad + words, t.metrics.column.value),
            t.control(if (t.tiny) Size.Medium else Size.Small),
        )
    }

    override fun paint(pen: Pen) {
        val t = theme
        val colors = t.colors
        val size = t.markSize
        val box = Box(pad, (tall - size) / 2, size, size)
        val radius = if (t.skin.controlRound > 0) max(2f, size * min(60, t.skin.controlRound) / 200) else 0f
        if (on) {
            pen.rect(box, radius, colors.primary.color)
            pen.icon(Icons.check, box.cx, box.cy, size * 0.8f, colors.primary.on, 1.4f)
        } else {
            pen.frame(box, radius, t.on(behind).outline, t.line)
            if (pressed) pen.rect(box.inset(box.w / 4), 0f, colors.outline)
        }
        val left = box.right + t.wordsGap
        pen.text(t.text, label, Box(left, 0f, wide - left - pad, tall), Align.Left, colors.background.on)
    }
}

/**
 * A box to tick, with its label to the right. [ArxCheckboxOptions] says what each option does. What is given as [on]
 * is so: if the app doesn't take over a change that it is told, that is undone.
 */
@Composable
public fun ArxCheckbox(
    label: String,
    on: Boolean,
    modifier: Modifier = Modifier,
    id: String = "",
    width: Width = Width.Natural,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    resetTo: Boolean? = null,
    passing: Boolean = false,
    state: ArxCheckboxState = remember { ArxCheckboxState() },
    onChange: ((Boolean) -> Unit)? = null,
) {
    val options = ArxCheckboxOptions(label, id, on, width, onChange, changed, now, resetTo, passing)
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning))
}

/**
 * The same with a value of its own. The [state] has it, knows where it starts, and keeps it when the activity is made
 * again.
 */
@Composable
public fun ArxCheckbox(
    label: String,
    modifier: Modifier = Modifier,
    id: String = "",
    width: Width = Width.Natural,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    resetTo: Boolean? = null,
    passing: Boolean = false,
    state: ArxCheckboxState = rememberArxCheckboxState(),
    onChange: ((Boolean) -> Unit)? = null,
) {
    val options = ArxCheckboxOptions(label = label, id = id, width = width, onChange = onChange, changed = changed, now = now, resetTo = resetTo, passing = passing)
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Own)
}

/** The state of an [ArxCheckbox] that has a value of its own. It is kept when the activity is made again. */
@Composable
public fun rememberArxCheckboxState(on: Boolean = false): ArxCheckboxState =
    rememberState({ ArxCheckboxState() }) { ArxCheckboxState(on) }

/** What an [ArxChip] is made from. */
@Immutable
public data class ArxChipOptions(
    /** What it is called, on the screen and to others. */
    val label: String = "",
    /** Its id for others. Made from the label if left out. */
    val id: String = "",
    /** Drawn before the words. */
    val icon: Icon? = null,
    /** Whether it is on. */
    val on: Boolean = false,
    /** Called when a person switched it. */
    val onChange: ((Boolean) -> Unit)? = null,
    override val changed: Boolean = false,
    override val now: String = "",
    /** How it begins, or is put back to: `reset()` of its state. Others get it. Null: nobody knows, which isn't off. */
    val resetTo: Boolean? = null,
    /** It is of the moment. Others see that: who keeps how a page is leaves it out. */
    val passing: Boolean = false,
    /** How wide it is. */
    val width: Width = Width.Natural,
) : ArxValueOptions

/** What an app can do with an [ArxChip] after it was made. */
@Stable
public class ArxChipState(on: Boolean = false) : TogglingState<ArxChipOptions>(ArxChipOptions(), on), ArxValueState {
    override val name: String get() = "chip"
    override val wantedId: String get() = options.id
    override val width: Width get() = options.width

    override val resetsTo: Boolean? get() = options.resetTo
    override val passes: Boolean get() = options.passing

    /** Back to [ArxChipOptions.resetTo], as if a person did it: calls back if it isn't so already. */
    public fun reset(): Unit = goBack()

    override fun labelOf(options: ArxChipOptions): String = options.label

    override fun told(on: Boolean) {
        options.onChange?.takeUnless { isGone }?.invoke(on)
    }

    override fun onOf(options: ArxChipOptions): Boolean = options.on

    override fun measure(width: Float?): Extent {
        val t = theme
        val icon = if (options.icon != null) t.icon(Size.Small) + t.iconGap else 0f
        val natural = t.small.width(label) + icon + if (t.tiny) 6f else t.control(Size.Small) * 0.8f
        return Extent(width ?: natural, t.control(Size.Small) + t.edge)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val variant = if (on) Variant.Solid else if (t.skin.oneBit) Variant.Outline else Variant.Soft
        val look = controlLook(t, variant, if (on) Tone.Primary else Tone.Neutral, standing, behind)
        val box = pen.box(bounds, stopRadius(0), look)
        pen.iconAndWords(t.small, Choice(label, icon = options.icon), box, t.icon(Size.Small), t.iconGap, box.w - 2, look.ink)
    }
}

/**
 * A small thing to switch on, such as a filter. [ArxChipOptions] says what each option does. What is given as [on] is
 * so: if the app doesn't take over a change that it is told, that is undone.
 */
@Composable
public fun ArxChip(
    label: String,
    on: Boolean,
    modifier: Modifier = Modifier,
    id: String = "",
    icon: Icon? = null,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    resetTo: Boolean? = null,
    passing: Boolean = false,
    width: Width = Width.Natural,
    state: ArxChipState = remember { ArxChipState() },
    onChange: ((Boolean) -> Unit)? = null,
) {
    val options = ArxChipOptions(label, id, icon, on, onChange, changed, now, resetTo, passing, width)
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning))
}

/**
 * The same with a value of its own. The [state] has it, knows where it starts, and keeps it when the activity is made
 * again.
 */
@Composable
public fun ArxChip(
    label: String,
    modifier: Modifier = Modifier,
    id: String = "",
    icon: Icon? = null,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    resetTo: Boolean? = null,
    passing: Boolean = false,
    width: Width = Width.Natural,
    state: ArxChipState = rememberArxChipState(),
    onChange: ((Boolean) -> Unit)? = null,
) {
    val options = ArxChipOptions(label = label, id = id, icon = icon, onChange = onChange, changed = changed, now = now, resetTo = resetTo, passing = passing, width = width)
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Own)
}

/** The state of an [ArxChip] that has a value of its own. It is kept when the activity is made again. */
@Composable
public fun rememberArxChipState(on: Boolean = false): ArxChipState =
    rememberState({ ArxChipState() }) { ArxChipState(on) }
