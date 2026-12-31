package net.arxenal

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role as Part
import java.time.LocalDate
import java.time.temporal.ChronoUnit
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.round
import kotlin.math.roundToInt
import kotlin.math.sin
import net.arxenal.math.Dates

// These may well have no label. Then what they are is their id, which is the same in every language.
internal fun idOr(id: String, label: String, what: String) = id.ifEmpty { if (idOf(label).isEmpty()) what else "" }

// --- Keypad -----------------------------------------------------------------------------------------------------------

/** What an [ArxKeypad] is made from. */
@Immutable
public data class ArxKeypadOptions(
    /** Drawn above the keys until something was entered. */
    val label: String = "",
    /** Its id for others. Made from the label if left out, or `keypad` without one. */
    val id: String = "",
    /** It is done after so many. 0 is any number of them up to 32, and adds a key to finish. */
    val digits: Int = 4,
    /** Dots in place of the digits. */
    val secret: Boolean = true,
    /** Called with what was entered. Then it is cleared. */
    val onDone: ((String) -> Unit)? = null,
)

/** Ten digits and what goes with them. Nobody but the app that is told gets what was entered. */
@Stable
public abstract class PadState<O : Any> internal constructor(initial: O) : ComponentState<O>(initial) {
    private var typed by mutableStateOf("")
    private var refused by mutableStateOf(false)
    private val shake = Tween(this, 0f)

    // It is done after so many. 0 is any number of them, and adds a key to finish
    internal abstract val digits: Int

    // Dots in place of the digits
    override val takesRepeats: Boolean get() = false
    internal open val secret: Boolean get() = true

    internal abstract fun told(all: String)

    // In place of its label, while nothing is entered: what is wrong
    internal open val says: String get() = ""

    // Only for who draws it, or has it from the app
    internal var soFar: String
        get() = typed
        set(value) {
            typed = value
        }

    override val stops: Int get() = if (digits > 0) 11 else 12

    override fun nameOf(stop: Int): Any? = placeOf(stop)

    // Whoever has a real keyboard can use that
    override val takesKeys: Boolean get() = true

    override fun typed(letter: String): Boolean = press(letter)

    override fun erase(): Boolean = press(keyOf(DELETE))

    private fun press(key: String): Boolean {
        val stop = (0 until stops).firstOrNull { placeOf(it) != DONE && keyOf(placeOf(it)) == key } ?: return false
        activate(stop)
        return true
    }

    /** Starts over. */
    public fun clear() {
        typed = ""
    }

    /** Shakes, and starts over. */
    public open fun wrong() {
        typed = ""
        refused = true
        if (theme.slow > 0) {
            shake.jump(1f)
            shake.go(0f, theme.slow * 3 / 2)
        }
    }

    // In the grid: 1 to 9, done, 0, delete
    private fun placeOf(stop: Int) = if (digits > 0 && stop >= DONE) stop + 1 else stop

    private fun keyOf(place: Int) = when (place) {
        DONE -> "done"
        ZERO -> "0"
        DELETE -> "delete"
        else -> "${place + 1}"
    }

    override fun activate(stop: Int) {
        val place = placeOf(stop)
        refused = false
        when (place) {
            DELETE -> typed = typed.dropLast(1)
            DONE -> Unit
            else -> if (typed.length < MOST) typed += keyOf(place)
        }
        if (place == DONE || digits > 0 && place != DELETE && typed.length >= digits) {
            val all = typed
            told(all)
            if (typed == all) clear()
        }
    }

    private val key: Float get() = theme.px(Sizes.keypadKey)
    private val gap: Float get() = theme.px(Sizes.keypadGap)
    private val head: Float get() = theme.px(Sizes.keypadHead)

    override fun measure(width: Float?): Extent =
        if (theme.tiny) { // Six beside each other
            Extent(6 * key * 1.5f + 5 * gap, head + 2 * key + 2 * gap)
        } else {
            Extent(3 * key + 4 * gap, head + 4 * key + 3 * gap)
        }

    override fun stopBox(stop: Int): Box {
        if (theme.tiny) return Box(stop % 6 * (key * 1.5f + gap), head + gap + stop / 6 * (key + gap), key * 1.5f, key)
        val place = placeOf(stop)
        return Box(place % 3 * (key + 2 * gap), head + place / 3 * (key + gap), key, key)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val colors = t.colors
        val tiny = t.tiny
        val cx = wide / 2 + sin(shake.now * 6 * PI.toFloat()) * shake.now * t.px(16)
        val cy = if (tiny) 4f else t.px(20)
        val row = Box(0f, cy - t.px(20), wide, t.px(40))
        val more = t.px(40)
        val says = says
        if (typed.isEmpty() && says.isNotEmpty()) {
            pen.text(t.small, says, row.copy(x = cx - wide / 2 - more, w = wide + 2 * more), Align.Center, t.on(behind).words.danger)
        } else if (typed.isEmpty() && label.isNotEmpty() && !refused) {
            val box = row.copy(x = -more, w = wide + 2 * more)
            pen.text(if (tiny) t.small else t.text, label, box, Align.Center, t.on(behind).muted)
        } else if (secret || digits > 0) {
            val count = if (digits > 0) digits else typed.length
            val dot = if (tiny) 2f else t.px(8)
            val each = min(dot * 4, wide / max(1, count))
            for (i in 0 until count) {
                val x = cx + each * i - each * (count - 1) / 2
                if (i >= typed.length) {
                    val color = t.on(behind).run { if (refused) marks.danger else outline }
                    pen.circle(x, cy, dot, max(1f, t.px(2)), color)
                } else if (secret) {
                    pen.disc(x, cy, dot, t.on(behind).marks.primary)
                } else {
                    val box = Box(x - each / 2, row.y, each, row.h)
                    pen.text(t.title, typed.substring(i, i + 1), box, Align.Center, colors.background.on)
                }
            }
        } else {
            pen.text(t.title, typed, row, Align.Center, colors.background.on)
        }
        for (i in 0 until stops) {
            val place = placeOf(i)
            val digit = place != DONE && place != DELETE
            val variant = when {
                place == DONE -> Variant.Solid
                tiny || !digit -> Variant.Ghost
                t.skin.oneBit -> Variant.Outline
                else -> Variant.Soft
            }
            val down = Now(pressed = pressed && pressedStop == i)
            val look = controlLook(t, variant, if (place == DONE) Tone.Primary else Tone.Neutral, down, behind)
            val box = pen.box(stopBox(i), stopRadius(i), look.copy(deep = false))
            if (digit) {
                pen.text(if (tiny) t.small else t.title, keyOf(place), box, Align.Center, look.ink)
            } else {
                val icon = if (place == DONE) Icons.check else Icons.backspace
                pen.icon(icon, box.cx, box.cy, if (tiny) 9f else t.icon(Size.Medium), look.ink)
            }
        }
    }

    internal fun item(stop: Int): Item {
        val place = placeOf(stop)
        val id = keyOf(place)
        return Item(id, if (place == DONE) word(Word.Done) else if (place == DELETE) word(Word.Delete) else id)
    }

    override fun voices(): List<Voice> = (0 until stops).map { i ->
        Voice(item(i).label, Part.Button, enabled = enabled, press = { reach(i) }, box = { stopBox(i) })
    }

    private companion object {
        const val DONE = 9
        const val ZERO = 10
        const val DELETE = 11
        const val MOST = 32
    }
}

/** What an app can do with an [ArxKeypad] after it was made. Others get its keys, never what was entered. */
@Stable
public class ArxKeypadState : PadState<ArxKeypadOptions>(ArxKeypadOptions()) {
    /** What was entered so far. */
    public val entered: String get() = soFar

    override val name: String get() = "keypad"
    override val wantedId: String get() = idOr(options.id, options.label, "keypad")
    override val digits: Int get() = options.digits
    override val secret: Boolean get() = options.secret
    override val ownName: String get() = label.ifEmpty { word(Word.Keypad) }

    override fun labelOf(options: ArxKeypadOptions): String = options.label

    override fun told(all: String) {
        options.onDone?.takeUnless { isGone }?.invoke(all)
    }

    // A secret isn't written down anywhere
    override fun save(): Any? = soFar.takeUnless { options.secret || it.isEmpty() }

    override fun restore(saved: Any) {
        soFar = saved as? String ?: return
    }

    override fun describe(): List<Affordance> = listOf(
        about(Kind.List).copy(
            items = (0 until stops).map(::item),
            total = stops,
            // Where the dial is says which digit comes next
            focused = if (options.secret) -1 else focusedStop,
        ),
    )

    override val tellsStop: Boolean get() = !options.secret

    // How many digits, but not which. Of a secret not even that
    override fun voice(): Voice = Voice(called, state = if (options.secret) null else "${soFar.length}")

    override fun perform(id: String, operation: Operation): Outcome {
        val now = max(0, focusedStop)
        when (operation) {
            is Operation.Move -> goTo(now.plus(operation.by, stops - 1))
            is Operation.Focus -> if (operation.index in 0 until stops) goTo(operation.index) else return Outcome.BadArguments
            is Operation.Select -> {
                // Without an option it is the one that has the focus, but for a secret, where nobody is told which that is. A key that nobody named isn't typed.
                val to = if (operation.option.isEmpty()) (if (options.secret) -1 else focusedStop) else (0 until stops).indexOfFirst { item(it).id == operation.option }
                if (to < 0) return Outcome.UnknownOption
                activate(to)
            }
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }

    private fun goTo(stop: Int) {
        stage?.turnTo(this, stop)
        if (!options.secret) changed()
    }
}

/** Digits to enter a code, in a grid that fits a circle. [ArxKeypadOptions] says what each option does. */
@Composable
public fun ArxKeypad(
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    digits: Int = 4,
    secret: Boolean = true,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    state: ArxKeypadState = rememberArxKeypadState(),
    onDone: ((String) -> Unit)? = null,
) {
    Place(state, ArxKeypadOptions(label, id, digits, secret, onDone), modifier, Reach(enabled, hidden, whyDisabled, learning))
}

/** The state of an [ArxKeypad]: what was entered, unless it is secret. It is kept when the activity is made again. */
@Composable
public fun rememberArxKeypadState(): ArxKeypadState =
    rememberState({ ArxKeypadState() }) { ArxKeypadState() }

// --- Time picker ------------------------------------------------------------------------------------------------------

/** What an [ArxTimePicker] is made from. */
@Immutable
public data class ArxTimePickerOptions(
    /** What the time is for, for others. It isn't drawn. */
    val label: String = "",
    /** Its id for others. Made from the label if left out, or `time` without one. */
    val id: String = "",
    /** From 0 to 23. */
    val hour: Int = 0,
    /** From 0 to 59, moved down to a step. */
    val minute: Int = 0,
    /** Minutes from one to the next, from 1 to 30. */
    val step: Int = 1,
    /** Shows 1 to 12 with AM and PM. */
    val twelve: Boolean = false,
    /** From 0 to 59, on a third wheel. Null: the time has no seconds, there is no wheel for them, and nobody is told of any. So a time with seconds is never shown as one without: who has such a time gives them. */
    val second: Int? = null,
    /** Called when a person set another hour or minute. */
    val onChange: ((hour: Int, minute: Int) -> Unit)? = null,
    /** Called when a person set another time that has seconds: also where only those are others, and after [onChange] where the hour or the minute is. Without [second] it isn't called. */
    val onTime: ((hour: Int, minute: Int, second: Int) -> Unit)? = null,
    override val changed: Boolean = false,
    override val now: String = "",
    /** `hour`, `minute`, `second`: see [ArxPartsOptions.disabledParts]. */
    override val disabledParts: List<DisabledPart> = emptyList(),
    override val markedPart: String = "",
    override val markedPartHeld: Boolean = false,
    override val partNames: List<PartName> = emptyList(),
) : ArxValueOptions, ArxPartsOptions

/** What an app can do with an [ArxTimePicker] after it was made. */
@Stable
public class ArxTimePickerState(hour: Int = 0, minute: Int = 0, second: Int? = null) :
    ComponentState<ArxTimePickerOptions>(ArxTimePickerOptions()), ArxValueState, ArxPartsState {
    // Its wheels, in their order
    private enum class Wheel(val part: String, val alone: Word, val beside: Word) {
        Hour("hour", Word.Hours, Word.PartHours),
        Minute("minute", Word.Minutes, Word.PartMinutes),
        Second("second", Word.Seconds, Word.PartSeconds),
    }

    private var hours by mutableIntStateOf(around(hour, 24))
    private var minutes by mutableIntStateOf(around(minute, 60))
    private var seconds by mutableStateOf(second?.let { around(it, 60) })

    // Which of them the dial holds
    private var on by mutableStateOf(Wheel.Hour)
    private val turns = Wheel.entries.associateWith { Tween(this, 0f) }
    private val dragged = Dragged()

    /** The hour, from 0 to 23. */
    public val hour: Int get() = hours

    /** The minute, as the app gave it until a person sets another one. The wheel shows the step before it. */
    public val minute: Int get() = minutes

    /** The second, from 0 to 59, or null if the time has none. */
    public val second: Int? get() = seconds

    override val name: String get() = "time_picker"
    override val wantedId: String get() = idOr(options.id, options.label, "time")
    override val stops: Int get() = 1
    override val holds: Boolean get() = canUse(0)
    override val idEnds: List<String> get() = Wheel.entries.map { "-${it.part}" }

    // Those that are there
    private val wheels: List<Wheel> get() = if (seconds == null) Wheel.entries.dropLast(1) else Wheel.entries

    private fun at(wheel: Wheel): Tween = turns.getValue(wheel)

    private fun can(wheel: Wheel): Boolean = can(wheel.part)

    override fun canUse(stop: Int): Boolean = wheels.any(::can)

    override fun partsChanged() {
        if (on in wheels && can(on)) return
        if (holding) stage?.letGo()
        if (on !in wheels) on = wheels.last()
    }

    override fun partMark(part: String): PartMark? =
        wheels.find { it.part == part }?.let { PartMark(windowOf(it), min(theme.controlRadius(theme.wheelPitch), theme.px(24))) }

    private val step: Int get() = options.step.coerceIn(1, 30)

    private fun rows(wheel: Wheel): Int = when (wheel) {
        Wheel.Hour -> 24
        Wheel.Minute -> 60 / step
        Wheel.Second -> 60
    }

    // Which one it is on
    private fun row(wheel: Wheel): Int = when (wheel) {
        Wheel.Hour -> hours
        Wheel.Minute -> min(minutes / step, rows(wheel) - 1)
        Wheel.Second -> seconds ?: 0
    }

    private fun jump(wheel: Wheel): Unit = at(wheel).jump(row(wheel).toFloat())

    override fun labelOf(options: ArxTimePickerOptions): String = options.label

    override fun accept(last: ArxTimePickerOptions?, now: ArxTimePickerOptions) {
        if (last?.step != now.step) jump(Wheel.Minute)
        if (last != null && last.second != now.second) setSecond(now.second) // Also where only the first of its values are so: it says which wheels there are
    }

    override fun sayingOf(options: ArxTimePickerOptions): Any? = options.hour to options.minute

    override fun assign(now: ArxTimePickerOptions, first: Boolean) {
        set(now.hour, now.minute)
        setSecond(now.second)
    }

    override fun begin(): Unit = Wheel.entries.forEach(::jump)

    override fun taken() {
        on = wheels.first(::can)
    }

    override fun save(): Any? = arrayListOf(hour, minute, second)

    override fun restore(saved: Any) {
        val all = (saved as? List<*>)?.takeIf { it.size >= 2 } ?: return
        hours = all[0] as? Int ?: return
        minutes = all[1] as? Int ?: return
        seconds = all.getOrNull(2) as? Int
    }

    /** Sets hour and minute from code. Doesn't call back. */
    public fun set(hour: Int, minute: Int) {
        val before = this.hour to this.minute
        // A wheel under a finger stays there
        val hasHour = waits(Wheel.Hour.part) { set(hour, this.minute) }
        val hasMinute = waits(Wheel.Minute.part) { set(this.hour, minute) }
        if (!hasHour) hours = around(hour, 24)
        if (!hasMinute) minutes = around(minute, 60)
        if (before == this.hour to this.minute) return
        if (!hasHour) jump(Wheel.Hour)
        if (!hasMinute) jump(Wheel.Minute)
        changed()
    }

    /** Sets the second from code. Null: the time has none, and there is no wheel for it. Doesn't call back. */
    public fun setSecond(second: Int?) {
        if (seconds != null && second != null && waits(Wheel.Second.part) { setSecond(second) }) return
        val to = second?.let { around(it, 60) }
        if (to == seconds) return
        val another = (to == null) != (seconds == null)
        if (to == null && hasHand(Wheel.Second.part)) { // What is taken away under a finger loses it
            handGone(Wheel.Second.part)
            stage?.loseFingers(this, onlyDragging = true)
        }
        seconds = to
        jump(Wheel.Second)
        if (another) partsChanged() // One that is held may be gone
        changed()
    }

    // What a person did. False if it was so already
    private fun put(wheel: Wheel, to: Float): Boolean {
        val value = around(to.roundToInt(), rows(wheel)) * if (wheel == Wheel.Minute) step else 1
        at(wheel).go(to, theme.normal)
        when (wheel) {
            Wheel.Hour -> if (value == hours) return false else hours = value
            Wheel.Minute -> if (value == minutes) return false else minutes = value
            Wheel.Second -> if (value == seconds) return false else seconds = value
        }
        // What the app answers to the first of the two is nothing to tell it in the second
        val (hour, minute, second) = Triple(hours, minutes, seconds)
        changed()
        outdated(wheel.part)
        if (wheel != Wheel.Second) options.onChange?.takeUnless { isGone }?.invoke(hour, minute)
        second?.let { options.onTime?.takeUnless { isGone }?.invoke(hour, minute, it) }
        return true
    }

    override fun turned(steps: Int) {
        turned(on, steps)
    }

    // Once around is where it was. From 57 with steps of 5, the first one down is 55 and the first one up is 0.
    private fun turned(wheel: Wheel, steps: Int): Boolean {
        val between = if (wheel == Wheel.Minute && steps < 0 && minutes % step != 0) 1 else 0
        return put(wheel, round(at(wheel).target) + steps.rem(rows(wheel)) + between)
    }

    override fun nextPart(): Boolean {
        on = wheels.firstOrNull { it > on && can(it) } ?: return false
        return true
    }

    private val gap: Float get() = if (theme.tiny) (if (seconds == null) 6f else 4f) else theme.px(18)

    // Beside the last wheel, for AM and PM
    private val half: Float
        get() = theme.run { if (options.twelve) max(small.width(word(Word.Am)), small.width(word(Word.Pm))) + if (tiny) 4f else px(28) else 0f }

    // Three have less beside their digits where the screen is too narrow for them
    private val column: Float
        get() {
            val digits = theme.title.width("00")
            val wide = digits + if (theme.tiny) 8f else theme.px(52)
            if (seconds == null) return wide
            return max(digits, min(wide, (theme.metrics.column.value - 2 * gap - half) / 3))
        }

    override fun measure(width: Float?): Extent = wheels.size.let { Extent(it * column + (it - 1) * gap + half, 3 * theme.wheelPitch) }

    private fun columnOf(wheel: Wheel) = Box(wheel.ordinal * (column + gap), 0f, column, tall)

    // Its row in the middle
    private fun windowOf(wheel: Wheel) = columnOf(wheel).let { Box(it.x, (tall - theme.wheelPitch) / 2, it.w, theme.wheelPitch) }

    private fun two(value: Int) = value.toString().padStart(2, '0')

    override fun paint(pen: Pen) {
        val t = theme
        val high = t.wheelPitch
        val wheels = wheels
        for (wheel in wheels) {
            val box = columnOf(wheel)
            val window = windowOf(wheel)
            pen.part(can(wheel), box) {
                pen.wheelWindow(window, behind)
                if (held && wheel == on) {
                    val radius = min(t.controlRadius(high), t.px(24))
                    pen.frame(window, radius, t.colors.focus, if (t.tiny) 1f else t.px(3))
                }
                pen.wheel(box, at(wheel).now, rows(wheel), true, behind) { i ->
                    if (wheel == Wheel.Minute) two(i * step) else if (wheel == Wheel.Hour && options.twelve) "${around(i + 11, 12) + 1}" else two(i)
                }
            }
        }
        val dot = if (t.tiny) 1f else t.px(4)
        for (wheel in wheels.dropLast(1)) {
            val x = columnOf(wheel).right + gap / 2
            for (off in listOf(-1, 1)) pen.disc(x, tall / 2 + off * t.title.cap / 3, dot, t.colors.background.on)
        }
        if (options.twelve) {
            val left = columnOf(wheels.last()).right
            val box = Box(left, 0f, wide - left, tall)
            pen.text(t.small, word(if (hour < 12) Word.Am else Word.Pm), box, Align.Right, t.on(behind).muted)
        }
    }

    private fun wheelAt(x: Float): Wheel = wheels.last { it == Wheel.Hour || x >= columnOf(it).x - gap / 2 }

    override fun touch(touch: Touch): Boolean {
        when (touch.phase) {
            Touch.Phase.Down -> dragged.down(at(wheelAt(touch.x)).now)
            Touch.Phase.Drag -> if (takenBefore(touch) || touch.along) {
                val wheel = wheelAt(touch.x - touch.dx)
                if (!can(wheel)) return false
                if (!takeDial()) return true
                on = wheel
                fingerHas(wheel.part)
                at(wheel).jump(dragged.drag(touch.dy, theme.wheelPitch, rows(wheel), true))
                return true
            }
            Touch.Phase.Up -> {
                val to = dragged.up(0, true)
                // Let go where it was: that isn't another minute
                if (around(to.roundToInt(), rows(on)) == row(on)) at(on).go(to, theme.normal) else put(on, to)
            }
            Touch.Phase.Cancel -> if (touch.dragging) {
                at(on).run { go(nearest(now, row(on), rows(on)), theme.normal) }
            }
        }
        return false
    }

    override fun tapped(x: Float, y: Float) {
        if (!can(wheelAt(x))) return
        reach(0) {
            on = wheelAt(x)
            val steps = ((y - tall / 2) / theme.wheelPitch).roundToInt()
            if (steps != 0) turned(steps)
        }
    }

    override fun describe(): List<Affordance> {
        val one = about(Kind.Range)
        return wheels.map { wheel ->
            one.copy(
                id = "$id-${wheel.part}",
                label = if (label.isEmpty()) heardName(wheel.part, word(wheel.alone)) else word(Word.LabelAndPart, label, heardName(wheel.part, word(wheel.beside))),
                value = (if (wheel == Wheel.Minute) minute else row(wheel)).toFloat(),
                max = (if (wheel == Wheel.Minute) max((rows(wheel) - 1) * step, minute) else rows(wheel) - 1).toFloat(),
                step = if (wheel == Wheel.Minute) step.toFloat() else one.step,
            ).unless(wheel.part)
        }
    }

    override fun voice(): Voice? = if (label.isEmpty()) null else Voice(label)

    override fun voices(): List<Voice> = wheels.zip(describe()) { wheel, one -> voiceOf(one) { columnOf(wheel) } }

    override fun perform(id: String, operation: Operation): Outcome {
        val wheel = wheels.find { id == "${this.id}-${it.part}" } ?: return Outcome.Unknown
        when (operation) {
            is Operation.Nudge -> if (!turned(wheel, operation.steps)) return Outcome.NoEffect
            is Operation.Set -> {
                if (operation.option.isNotEmpty() || !(operation.value >= 0 && operation.value < (if (wheel == Wheel.Hour) 24 else 60))) return Outcome.BadArguments
                if (wheel == Wheel.Minute && operation.value.toInt() == minute) return Outcome.Done
                val to = floor(operation.value / if (wheel == Wheel.Minute) step else 1).toInt().coerceAtMost(rows(wheel) - 1)
                put(wheel, nearest(at(wheel).now, to, rows(wheel)))
            }
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }
}

/**
 * Hours and minutes on two wheels, and the seconds on a third if there are some. [ArxTimePickerOptions] says what each option does. What is given as [hour],
 * [minute] and [second] is so: if the app doesn't take over a change that it is told, that is undone.
 */
@Composable
public fun ArxTimePicker(
    hour: Int,
    minute: Int,
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    step: Int = 1,
    twelve: Boolean = false,
    second: Int? = null,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    disabledParts: List<DisabledPart> = emptyList(),
    markedPart: String = "",
    markedPartHeld: Boolean = false,
    partNames: List<PartName> = emptyList(),
    state: ArxTimePickerState = remember { ArxTimePickerState() },
    onTime: ((hour: Int, minute: Int, second: Int) -> Unit)? = null,
    onChange: ((hour: Int, minute: Int) -> Unit)? = null,
) {
    val options = ArxTimePickerOptions(label, id, hour, minute, step, twelve, second, onChange, onTime, changed, now, disabledParts, markedPart, markedPartHeld, partNames)
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning))
}

/**
 * The same with a value of its own. The [state] has it, knows where it starts, and keeps it when the activity is made
 * again.
 */
@Composable
public fun ArxTimePicker(
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    step: Int = 1,
    twelve: Boolean = false,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    disabledParts: List<DisabledPart> = emptyList(),
    markedPart: String = "",
    markedPartHeld: Boolean = false,
    partNames: List<PartName> = emptyList(),
    state: ArxTimePickerState = rememberArxTimePickerState(),
    onTime: ((hour: Int, minute: Int, second: Int) -> Unit)? = null,
    onChange: ((hour: Int, minute: Int) -> Unit)? = null,
) {
    val options = ArxTimePickerOptions(
        label = label,
        id = id,
        step = step,
        twelve = twelve,
        onChange = onChange,
        onTime = onTime,
        changed = changed,
        now = now,
        disabledParts = disabledParts,
        markedPart = markedPart,
        markedPartHeld = markedPartHeld,
        partNames = partNames,
    )
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Own)
}

/** The state of an [ArxTimePicker] that has a value of its own. It is kept when the activity is made again. */
@Composable
public fun rememberArxTimePickerState(hour: Int = 0, minute: Int = 0, second: Int? = null): ArxTimePickerState =
    rememberState({ ArxTimePickerState() }) { ArxTimePickerState(hour, minute, second) }

// --- Calendar ---------------------------------------------------------------------------------------------------------

/** What an [ArxCalendar] is made from. */
@Immutable
public data class ArxCalendarOptions(
    /** What the day is for, for others. It isn't drawn. */
    val label: String = "",
    /** Its id for others. Made from the label if left out, or `calendar` without one. */
    val id: String = "",
    /** The day that is chosen. [FieldDate.None]: there is none, if [allowEmpty] says that there may be none. [FieldDate.Unknown]: nobody knows it. */
    val date: FieldDate = FieldDate(LocalDate.of(2000, 1, 1)),
    /** There may be none. In the last row, where no day ever is, there is a place that says so at once, by a dial and by a finger, as long as there is something. */
    val allowEmpty: Boolean = false,
    /** The first day that will do, such as `2026-12-28`. Those before it are faint and can't be chosen, and others don't get them. Left out: 1 January of the year 1. */
    val first: String = "",
    /** The last day that will do. Left out: 31 December 9999. */
    val last: String = "",
    /** The day that a hand begins with while there is none, and whose month is seen then. The calendar doesn't know what day it is. Left out: 1 January 2000. */
    val today: String = "",
    /** What a week starts with: 0 is Sunday, 1 Monday. */
    val firstWeekday: Int = 1,
    /** Twelve names. Those of the kit if left out. */
    val months: List<String> = emptyList(),
    /** Seven short names, from Sunday. Those of the kit if left out. */
    val weekdays: List<String> = emptyList(),
    /** Asked whether a day gets a dot, for something that is on it. */
    val marked: ((LocalDate) -> Boolean)? = null,
    /** Called when a person chose another day, or said that there is none. */
    val onChange: ((FieldDate) -> Unit)? = null,
    /** Called once the focus leaves all of it and the day is another than when it came. Also when somebody else gives a whole day, and when somebody says that there is none. Not when a day is tapped, as another may follow. [onChange] is called as before. */
    val onDone: ((FieldDate) -> Unit)? = null,
    override val changed: Boolean = false,
    override val now: String = "",
) : ArxValueOptions

internal val MONTHS = listOf(
    Word.January, Word.February, Word.March, Word.April, Word.May, Word.June,
    Word.July, Word.August, Word.September, Word.October, Word.November, Word.December,
)
private val WEEKDAYS = listOf(
    Word.SundayLetter, Word.MondayLetter, Word.TuesdayLetter, Word.WednesdayLetter,
    Word.ThursdayLetter, Word.FridayLetter, Word.SaturdayLetter,
)

// Years of four digits
private val FIRST = LocalDate.of(1, 1, 1)
private val LAST = LocalDate.of(9999, 12, 31)

private fun dayIn(text: String): LocalDate? = Dates.parse(text)?.let { LocalDate.of(it.year, it.month, it.day) }

/** What an app can do with an [ArxCalendar] after it was made. */
@Stable
public class ArxCalendarState(date: FieldDate) : PickedState<ArxCalendarOptions>(ArxCalendarOptions()) {
    /** One that starts with this day. */
    public constructor(date: LocalDate = LocalDate.of(2000, 1, 1)) : this(FieldDate(date))

    private var start: FieldDate? = date
    private var day by mutableStateOf(LocalDate.of(2000, 1, 1))

    // Those that will do
    private val days: ClosedRange<LocalDate> by derivedStateOf { daysOf(options) }

    private fun daysOf(options: ArxCalendarOptions) = (dayIn(options.first) ?: FIRST).let { it..maxOf(it, dayIn(options.last) ?: LAST) }

    /** The chosen day. While there is none, or nobody knows it, the one that a hand begins with: [value] tells these apart. */
    public val date: LocalDate get() = day

    // As ISO 8601 writes it: 2026-12-28
    override val plain: String get() = "$day"

    override val name: String get() = "calendar"
    override val wantedId: String get() = idOr(options.id, options.label, "calendar")
    override val stops: Int get() = 1
    override val holds: Boolean get() = true
    private val none = NonePlace(this, { this }) { rowHigh }
    override val parts: List<Component> get() = if (allowEmpty) listOf(none) else emptyList()

    override fun labelOf(options: ArxCalendarOptions): String = options.label

    override fun sayingOf(options: ArxCalendarOptions): Any? = options.date

    override fun accept(last: ArxCalendarOptions?, now: ArxCalendarOptions) {
        if (last?.allowEmpty != now.allowEmpty) allowEmpty = now.allowEmpty
        start?.let(::beginWith)
        start = null
        if (!hasValue) beginAgain() else day = day.coerceIn(days)
    }

    // As one that is made with this. A day beyond an end is the nearest one, and none where there has to be one is as nothing said
    private fun beginWith(date: FieldDate) {
        there = if (!date.isKnown) There.Unknown else if (date.isNone && allowEmpty) There.None else There.Value
        if (date.day == null) beginAgain() else day = date.day.coerceIn(days)
    }

    override fun assign(now: ArxCalendarOptions, first: Boolean) {
        if (set(now.date) || !first && !forgets) forgets = false else {
            forgets = false
            beginWith(now.date)
            changed()
        }
    }

    // What is said from now on is that of another one
    private var forgets = false

    override fun unsay() {
        forgets = true
    }

    override fun canShow(options: ArxCalendarOptions): Boolean = options.date.run { day?.let { it in daysOf(options) } ?: (!isKnown || options.allowEmpty) }

    override fun beginAgain() {
        day = (dayIn(options.today) ?: LocalDate.of(2000, 1, 1)).coerceIn(days)
    }

    override fun save(): Any? = arrayListOf(there.name, day.toEpochDay())

    override fun restore(saved: Any) {
        val (was, at) = (saved as? List<*>)?.takeIf { it.size == 2 } ?: return
        val day = LocalDate.ofEpochDay(at as? Long ?: return)
        start = when (was) {
            There.None.name -> FieldDate.None
            There.Unknown.name -> FieldDate.Unknown
            else -> FieldDate(day)
        }
    }

    /** Chooses a day from code. False, and nothing changed, if it is before the first or after the last. Doesn't call back. */
    public fun set(date: LocalDate): Boolean = set(FieldDate(date))

    /** The same, also to none, if that is allowed, and to one that nobody knows. */
    public fun set(date: FieldDate): Boolean {
        val to = date.day
        when {
            !date.isKnown -> setUnknown()
            to == null -> return allowEmpty.also { clear() }
            to !in days -> return false
            !hasValue || to != day -> {
                there = There.Value
                day = to
                changed()
            }
        }
        return true
    }

    override fun putText(text: String): Boolean = set(if (text.isEmpty()) FieldDate.None else FieldDate(dayIn(text) ?: return false))

    // What is chosen, as an app has it
    private val chosen: FieldDate get() = if (hasValue) FieldDate(day) else if (known) FieldDate.None else FieldDate.Unknown

    // What a person did. No further than the first and the last
    private fun put(wanted: LocalDate) {
        val date = wanted.coerceIn(days)
        if (hasValue && date == day) return
        byPerson { set(date) }
        told()
    }

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(chosen)
    }

    // Neither a tap nor a turn says that they are done, as another may follow
    override fun tellDone(): Boolean = options.onDone?.takeUnless { isGone }?.invoke(chosen) != null

    // Nobody knows what one day more would be of what nobody knows
    override fun turned(steps: Int) {
        if (known) put(day.plus(steps.toLong(), ChronoUnit.DAYS))
    }

    private fun turnMonth(by: Long) {
        if (known) put(day.plusMonths(by))
    }

    // There is a day that will do that way
    private val hasBefore: Boolean get() = known && day.withDayOfMonth(1) > days.start
    private val hasAfter: Boolean get() = known && day.withDayOfMonth(day.lengthOfMonth()) < days.endInclusive

    private val month: String get() = (day.monthValue - 1).let { if (options.months.size == 12) options.months[it] else word(MONTHS[it]) }

    // How many places in the first week are empty
    private val before: Int get() = (day.withDayOfMonth(1).dayOfWeek.value - options.firstWeekday).mod(7)

    private val head: Float get() = theme.px(Sizes.calendarHead)
    private val names: Float get() = theme.px(Sizes.calendarWeekdays)
    private val rowHigh: Float get() = theme.px(Sizes.calendarDayHeight)
    private val column: Float get() = wide / 7

    override fun measure(width: Float?): Extent =
        Extent(7 * theme.px(Sizes.calendarDayWidth), head + names + 6 * rowHigh)

    // The last five places of the sixth week, where no day ever is
    override fun contentBox(width: Float): Box = theme.px(Sizes.calendarDayWidth).let { Box(2 * it, head + names + 5 * rowHigh, 5 * it, rowHigh) }

    @Composable
    override fun Present(options: ArxCalendarOptions, modifier: Modifier, reach: Reach, values: Values, content: (@Composable () -> Unit)?) {
        super.Present(options, modifier, reach, values, if (allowEmpty || options.allowEmpty) ({ parts.forEach { Place(it) } }) else null)
    }

    private fun cell(of: Int): Box {
        val at = before + of - 1
        return Box(at % 7 * column, head + names + at / 7 * rowHigh, column, rowHigh)
    }

    override fun stopRadius(stop: Int): Float = theme.cardRadius

    override fun paint(pen: Pen) {
        val t = theme
        val colors = t.colors
        val tiny = t.tiny
        val top = head - t.px(8)
        val title = Box(column, 0f, wide - 2 * column, top)
        pen.whole(if (tiny) t.small else t.text, if (tiny && !known) across else word(Word.MonthAndYear, month, "${day.year}"), title, Align.Center, colors.background.on)
        // On a round screen the corners are gone, so the arrows are nearer to the name
        val inside = if (tiny) column / 2 else column * 0.9f
        val arrow = if (tiny) 7f else t.icon(Size.Small)
        val quiet = t.on(behind).marks.neutral
        if (hasBefore) pen.icon(Icons.chevronLeft, inside, top / 2, arrow, quiet)
        if (hasAfter) pen.icon(Icons.chevronRight, wide - inside, top / 2, arrow, quiet)
        val line = Box(0f, head - t.px(4), column, t.px(24))
        if (!tiny && !known) { // In the room of the weekdays, so that nothing moves once somebody knows it
            pen.text(t.small, across, line.copy(w = wide), Align.Center, t.on(behind).muted)
        } else if (!tiny) {
            val all = if (options.weekdays.size == 7) options.weekdays else WEEKDAYS.map { word(it) }
            for (i in 0 until 7) pen.text(t.small, all[(i + options.firstWeekday).mod(7)], line.copy(x = i * column), Align.Center, t.on(behind).muted)
        }
        for (number in 1..day.lengthOfMonth()) {
            val can = day.withDayOfMonth(number) in days
            if (!can && t.skin.oneBit) continue // It has nothing fainter
            val cell = cell(number)
            val chosen = hasValue && number == day.dayOfMonth
            val size = min(column, rowHigh) - if (tiny) 0f else t.px(2)
            val ink = if (chosen) colors.primary.on else if (can) colors.background.on else t.on(behind).muted
            if (chosen) {
                val across = if (tiny) column else size
                pen.rect(Box(cell.cx - across / 2, cell.cy - size / 2, across, size), t.controlRadius(size), colors.primary.color)
            }
            pen.text(t.small, "$number", cell, Align.Center, ink)
            if (!tiny && options.marked?.invoke(day.withDayOfMonth(number)) == true) {
                pen.disc(cell.cx, cell.bottom - t.px(6), t.px(2), if (chosen || !can) ink else t.on(behind).marks.primary)
            }
        }
        if (allowEmpty && isEmpty) pen.noneWord(contentBox(wide), behind, word(Word.None), false)
    }

    override fun touch(touch: Touch): Boolean {
        if (touch.phase == Touch.Phase.Drag) return touch.dragging || abs(touch.dx) > abs(touch.dy)
        if (touch.phase == Touch.Phase.Up && abs(touch.dx) > theme.px(40)) turnMonth(if (touch.dx < 0) 1 else -1)
        return false
    }

    // A day that is tapped is the one, also if nobody knew it
    override fun tapped(x: Float, y: Float) {
        reach(0) {
            if (y < head) {
                if (x < wide / 3) turnMonth(-1) else if (x > wide * 2 / 3) turnMonth(1)
            } else {
                (1..day.lengthOfMonth()).firstOrNull { cell(it).contains(x, y) }?.let(day::withDayOfMonth)?.takeIf { it in days }?.let(::put)
            }
        }
    }

    // The days of this month that will do
    private val seen: List<LocalDate> get() = (1..day.lengthOfMonth()).map(day::withDayOfMonth).filter { it in days }

    private val items: List<Item> get() = seen.map { Item("$it", word(Word.DayAndMonth, "${it.dayOfMonth}", month), hasValue && it == day) }

    // Without a day none of them says so, and the name has to
    override fun describe(): List<Affordance> = about(Kind.List).let { one ->
        val items = items
        listOf(one.copy(label = if (hasValue) one.label else word(Word.LabelAndValue, one.label, toldValue), items = items, total = items.size, focused = items.indexOfFirst { it.chosen }))
    }

    override val ownName: String get() = label.ifEmpty { word(Word.Day) }

    override fun voice(): Voice = Voice(called, state = if (hasValue) word(Word.DayAndMonth, "${day.dayOfMonth}", word(Word.MonthAndYear, month, "${day.year}")) else toldValue)

    override fun voices(): List<Voice> {
        val top = { x: Float -> Box(x, 0f, wide / 3, head) }
        val each = seen.zip(items) { date, one ->
            Voice(one.label, Part.RadioButton, selected = one.chosen, enabled = enabled, press = { put(date) }, box = { cell(date.dayOfMonth) })
        }
        return each + listOfNotNull(
            if (hasBefore) Voice(word(Word.PreviousMonth), Part.Button, enabled = enabled, press = { turnMonth(-1) }, box = { top(0f) }) else null,
            if (hasAfter) Voice(word(Word.NextMonth), Part.Button, enabled = enabled, press = { turnMonth(1) }, box = { top(wide * 2 / 3) }) else null,
        )
    }

    override fun perform(id: String, operation: Operation): Outcome {
        when (operation) {
            is Operation.Move -> {
                if (!known) return Outcome.NoEffect
                turned(operation.by)
            }
            is Operation.Focus -> put(seen.getOrNull(operation.index) ?: return Outcome.BadArguments)
            is Operation.Select -> {
                if (operation.option.isEmpty()) return if (hasValue) Outcome.Done else Outcome.UnknownOption
                val to = seen.find { "$it" == operation.option } ?: return Outcome.UnknownOption
                put(to)
                onceAnswered { if (hasValue && day == to) sayDone() } // Who gives a day by its id means it. Another one is what the app answered
            }
            // None is no day of the list, so it is said as to a field
            is Operation.Set -> if (!operation.none || !allowEmpty) return Outcome.Unsupported else takeWhole("")
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }
}

/**
 * One month, with one of its days chosen, or none. [ArxCalendarOptions] says what each option does. What is given as [date] is
 * so: if the app doesn't take over a change that it is told, that is undone.
 */
@Composable
public fun ArxCalendar(
    date: FieldDate,
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    allowEmpty: Boolean = false,
    first: String = "",
    last: String = "",
    today: String = "",
    firstWeekday: Int = 1,
    months: List<String> = emptyList(),
    weekdays: List<String> = emptyList(),
    marked: ((LocalDate) -> Boolean)? = null,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    state: ArxCalendarState = remember { ArxCalendarState() },
    onDone: ((FieldDate) -> Unit)? = null,
    onChange: ((FieldDate) -> Unit)? = null,
) {
    val options = ArxCalendarOptions(label, id, date, allowEmpty, first, last, today, firstWeekday, months, weekdays, marked, onChange, onDone, changed, now)
    state.Present(options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Said, null)
}

/** The same for an app that has always a day there, and with that no `allowEmpty`. */
@Composable
public fun ArxCalendar(
    date: LocalDate,
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    first: String = "",
    last: String = "",
    firstWeekday: Int = 1,
    months: List<String> = emptyList(),
    weekdays: List<String> = emptyList(),
    marked: ((LocalDate) -> Boolean)? = null,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    state: ArxCalendarState = remember { ArxCalendarState() },
    onDone: ((LocalDate) -> Unit)? = null,
    onChange: ((LocalDate) -> Unit)? = null,
) {
    ArxCalendar(
        date = FieldDate(date),
        modifier = modifier,
        label = label,
        id = id,
        first = first,
        last = last,
        firstWeekday = firstWeekday,
        months = months,
        weekdays = weekdays,
        marked = marked,
        enabled = enabled,
        hidden = hidden,
        whyDisabled = whyDisabled,
        learning = learning,
        changed = changed,
        now = now,
        state = state,
        onDone = onDone?.let { tell -> { one -> one.day?.let(tell) } },
        onChange = onChange?.let { tell -> { one -> one.day?.let(tell) } },
    )
}

/**
 * The same with a value of its own. The [state] has it, knows where it starts, and keeps it when the activity is made
 * again.
 */
@Composable
public fun ArxCalendar(
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    allowEmpty: Boolean = false,
    first: String = "",
    last: String = "",
    today: String = "",
    firstWeekday: Int = 1,
    months: List<String> = emptyList(),
    weekdays: List<String> = emptyList(),
    marked: ((LocalDate) -> Boolean)? = null,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    state: ArxCalendarState = rememberArxCalendarState(),
    onDone: ((FieldDate) -> Unit)? = null,
    onChange: ((FieldDate) -> Unit)? = null,
) {
    val options = ArxCalendarOptions(
        label = label,
        id = id,
        allowEmpty = allowEmpty,
        first = first,
        last = last,
        today = today,
        firstWeekday = firstWeekday,
        months = months,
        weekdays = weekdays,
        marked = marked,
        onChange = onChange,
        onDone = onDone,
        changed = changed,
        now = now,
    )
    state.Present(options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Own, null)
}

/** The state of an [ArxCalendar] that has a value of its own. It is kept when the activity is made again. */
@Composable
public fun rememberArxCalendarState(date: FieldDate): ArxCalendarState =
    rememberState({ ArxCalendarState() }) { ArxCalendarState(date) }

/** The same that starts with this day. */
@Composable
public fun rememberArxCalendarState(date: LocalDate = LocalDate.of(2000, 1, 1)): ArxCalendarState = rememberArxCalendarState(FieldDate(date))
