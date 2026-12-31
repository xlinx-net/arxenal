package net.arxenal

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.dp
import net.arxenal.math.Colour
import net.arxenal.math.Mark
import net.arxenal.math.Travel
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

// What a lit pad has
internal data class Lit(
    val on: Boolean = false,
    val amount: Float = 0f,
    // Somebody keeps it, as the app says
    val kept: Boolean = false,
    val color: Color? = null,
)

// How far a bar goes, in shares of its way. Less than nothing goes the other way from the middle
internal fun barOf(amount: Float, twoSided: Boolean): Pair<Float, Float> {
    val zero = if (twoSided) 0.5f else 0f
    val to = zero + amount * if (twoSided) 0.5f else 1f
    return min(zero, to).coerceIn(0f, 1f) to max(zero, to).coerceIn(0f, 1f)
}

internal fun Ground.cell(one: Lit, tone: Tone, theme: Theme, behind: Color): CellLook {
    if (!one.on) return pads.off
    // More light with more
    val share = min(1f, abs(one.amount))
    val own = one.color
    val on = pads.on[tone.ordinal]
    if (own == null) return on[(share * on.lastIndex).roundToInt()]
    if (theme.skin.oneBit) return on.last()
    // In a colour of its own, which the skins can't have worked out before: as they do for a tone
    val fill = Colour.mix(pads.off.fill.rgb, own.rgb, 40 + (share * 60).roundToInt())
    val ink = Colour.readable(text.rgb, fill, 4.5f)
    return CellLook(fill.color, Colour.readable(own.rgb, behind.rgb, 3f).color, ink.color, Colour.mix(fill, ink, 30).color, ink.color, Colour.readable(focus.rgb, fill, 3f).color)
}

/**
 * Lit pads: off or on, each with an amount that it keeps either way. A press switches one when it comes up. While it is down, by the dial, a key or a
 * finger, turning changes the amount, and then coming up doesn't switch it. That follows from what was done meanwhile, never from how long it was down.
 */
@Stable
public abstract class LitState<O : Any> internal constructor(initial: O) : ComponentState<O>(initial) {
    internal val state = mutableStateListOf<Lit>()

    internal abstract val twoSided: Boolean
    internal abstract val each: Float
    internal abstract val tone: Tone
    internal open val step: Float get() = if (each > 0 && each <= 1) each else 0.05f

    // Amounts that matter, what one is put back to, and what its id has after that of its pad
    internal open val marked: List<Mark> get() = emptyList()
    internal open val amountResetTo: Float? get() = null
    internal open val amountEnding: String get() = AMOUNT

    // It is only held, and has neither a switch nor an amount
    internal open val momentary: Boolean get() = false

    private val travel: Travel get() = Travel(if (twoSided) -1f else 0f, 1f, step, marks = marked)

    // The dial came to a mark in this direction, and one more step goes on from it
    private var leaving = 0

    // Of the pads. There may be other places after them
    internal val pads: Int get() = state.size

    internal abstract fun tellOn(index: Int)

    internal abstract fun tellAmount(index: Int)

    // What it takes to say it is taken from here at once, as the app may only hear of it when this is gone
    internal open fun tellHeld(index: Int, held: Boolean) = Unit

    // The same for a pad that isn't there any more, by what it was
    internal open fun tellLost(key: Any) = Unit

    // What a pad is, for when others come before it
    internal abstract fun keyOf(index: Int): Any

    // One that hands have, by which finger, or by the dial. How many there are is for the platform: here each finger has its own
    private class Hand(val finger: Long?, var index: Int, var used: Boolean = false)

    private var hands by mutableStateOf(emptyList<Hand>())

    // The one that turning is for: the last that was taken
    internal val underHand: Int get() = hands.lastOrNull()?.index ?: -1

    // The app's own words for how much
    internal open val amountWords: ((Float) -> String)? get() = null

    private fun ownWords(index: Int): String? = amountWords.own(state[index].amount, if (twoSided) -1f else 0f, 1f)

    // By the app. While a hand turns this one its amount goes by the hand
    internal fun sayAmount(index: Int, amount: Float) {
        val one = state.getOrNull(index) ?: return
        val key = keyOf(index)
        if (waits(key) { state.indices.firstOrNull { keyOf(it) == key }?.let { sayAmount(it, amount) } }) return
        val to = fit(amount)
        if (to == one.amount) return
        state[index] = one.copy(amount = to)
        changed()
    }

    // The same with all of them: the one that a hand has stays where that is
    internal fun kept(index: Int, said: Lit): Lit {
        if (!hasHand(keyOf(index))) return said
        sayAmount(index, said.amount)
        return said.copy(amount = state[index].amount)
    }

    internal fun byHand(index: Int): Boolean = hands.any { it.index == index }

    internal fun isKept(index: Int): Boolean = byHand(index) || state.getOrNull(index)?.kept == true

    internal fun fit(amount: Float): Float = if (amount.isFinite()) amount.coerceIn(if (twoSided) -1f else 0f, 1f) else 0f

    // One that was switched, with what else comes of that
    internal open fun switched(one: Lit): Lit = one

    internal fun putOn(index: Int, on: Boolean): Boolean {
        val one = state.getOrNull(index) ?: return false
        if (one.on == on) return false
        state[index] = switched(one.copy(on = on))
        changed()
        if (!isGone) tellOn(index)
        return true
    }

    internal fun putAmount(index: Int, amount: Float): Boolean {
        val one = state.getOrNull(index) ?: return false
        val to = fit(amount)
        if (!amount.isFinite() || one.amount == to) return false
        state[index] = one.copy(amount = to)
        changed()
        outdated(keyOf(index))
        if (!isGone) tellAmount(index)
        return true
    }

    internal fun nudged(index: Int, steps: Int): Boolean {
        val one = state.getOrNull(index) ?: return false
        leaving = 0
        return steps != 0 && putAmount(index, travel.moved(one.amount, steps.coerceIn(-1_000_000, 1_000_000)))
    }

    // By a dial, wherever that is: it stops on marks, and is what a hand holds the pad for
    internal fun dialed(index: Int, steps: Int) {
        val one = state.getOrNull(index) ?: return
        if (steps != 0) hands.filter { it.index == index }.forEach { it.used = true }
        if (momentary) return
        if (byHand(index)) handHas(keyOf(index))
        val to = travel.turned(one.amount, steps, leaving)
        leaving = to.leaving
        putAmount(index, to.value)
    }

    /**
     * What a hand holds it for was something else, such as a fader that was moved meanwhile: letting go neither switches nor presses it then.
     */
    public fun useHold() {
        hands.forEach { it.used = true }
    }

    // --- The dial

    override val holds: Boolean get() = false
    override val heldDown: Boolean get() = true
    override val turnsWhileDown: Boolean get() = true
    override val takesFingers: Boolean get() = true

    override fun activate(stop: Int) {
        state.getOrNull(stop)?.let { putOn(stop, !it.on) }
    }

    private fun takes(finger: Long?, index: Int) {
        if (index !in state.indices) return
        leaving = 0
        hands = hands + Hand(finger, index)
        changed()
        if (!isGone) tellHeld(index, true)
    }

    // True if it was only pressed
    private fun leaves(finger: Long?): Int? {
        val hand = hands.find { it.finger == finger } ?: return null
        hands = hands - hand
        if (hand.index !in state.indices) return null
        changed()
        if (!byHand(hand.index)) handGone(keyOf(hand.index))
        if (!byHand(hand.index)) tellHeld(hand.index, false) // Each that was told of ends, also if this is gone
        return hand.index.takeUnless { hand.used }
    }

    override fun pushed(down: Boolean) {
        if (down) return takes(null, stage?.focusedStop ?: 0)
        val pressed = leaves(null) ?: return
        // Not if it lets go because it can't be used any more, or if what that told the app made it so
        if (usable) activate(pressed)
    }

    override fun turned(steps: Int) {
        val hand = hands.lastOrNull() ?: return
        hand.used = true
        dialed(hand.index, steps)
    }

    override fun removed() {
        while (true) leaves((hands.firstOrNull() ?: return).finger)
    }

    // --- Fingers

    override fun touch(touch: Touch): Boolean {
        when (touch.phase) {
            Touch.Phase.Down -> {
                val on = (0 until pads).firstOrNull { stopBox(it).contains(touch.x, touch.y) && canUse(it) } ?: return false
                stage?.keepDown(this)
                // What was down before had something to say, and this may be gone or covered by now
                if (!usable) return false
                takes(touch.finger, on)
            }
            Touch.Phase.Drag -> Unit // The page may be dragged from here, and that ends it
            else -> {
                val hand = hands.find { it.finger == touch.finger } ?: return false
                stage?.letUp(this)
                // A tap comes after this, unless the finger went elsewhere
                spent = hand.used
                leaves(touch.finger)
            }
        }
        return false
    }

    // The finger that has just let go had turned something
    private var spent = false

    override fun tapped(x: Float, y: Float) {
        if (!spent) super.tapped(x, y)
        spent = false
    }

    // Others, or the same in another order: each stays what it is, and what a hand holds stays held, or is gone
    internal fun rearrange(before: List<Any>, after: List<Any>, now: (Int, Lit?) -> Lit) {
        val old = before.zip(state.toList()).toMap()
        val held = hands.map { it to before.getOrNull(it.index) }
        val all = after.mapIndexed { i, key -> now(i, old[key]) }
        state.clear()
        state += all
        hands = held.mapNotNull { (hand, key) -> hand.takeIf { key in after }?.also { it.index = after.indexOf(key) } }
        held.mapNotNull { (_, key) -> key }.distinct().filter { it !in after }.forEach {
            handGone(it)
            tellLost(it)
        }
    }

    override fun stopRadius(stop: Int): Float = min(theme.controlRadius(stopBox(stop).h), theme.px(14))

    // --- To others

    // Or the app's words for it
    internal fun percent(index: Int): String = ownWords(index)?.let(::heard) ?: numberText(state[index].amount * 100, step * 100, PERCENT)

    internal fun words(index: Int): String {
        val one = state[index]
        val says = if (one.on) word(Word.CellOn, percent(index)) else if (one.amount != 0f) word(Word.CellKept, percent(index)) else word(Word.CellOff)
        return joined(says, if (isKept(index)) word(Word.Held) else "")
    }

    override val isTogether: Boolean get() = true

    // The kit has no word for it: it is what the whole is called
    internal fun namedOn(label: String): String = heardName("on", "").let { if (it.isEmpty()) label else word(Word.LabelAndPart, label, it) }

    internal fun describeOne(index: Int, id: String, amountId: String, label: String): List<Affordance> {
        val one = state[index]
        return listOf(
            about(Kind.Toggle).copy(id = id, label = namedOn(label), on = one.on, held = isKept(index)),
            about(Kind.Range).copy(
                id = amountId,
                label = word(Word.LabelAndPart, label, heardName("amount", word(Word.PartAmount))),
                value = one.amount,
                min = if (twoSided) -1f else 0f,
                max = 1f,
                step = step,
                marks = travel.marks,
                default = amountResetTo?.let(::fit),
                says = ownWords(index),
            ),
        )
    }

    // A screen reader has each as one thing: a switch whose amount can be set
    internal fun voiceOf(index: Int, label: String, withAmount: Boolean, box: () -> Box): Voice {
        val one = state[index]
        return Voice(
            label,
            Part.Switch,
            one.on,
            state = if (withAmount) words(index) else null,
            range = if (withAmount) Affordance("", kind = Kind.Range, value = one.amount, min = if (twoSided) -1f else 0f, max = 1f, step = step) else null,
            enabled = enabled,
            press = { reach(index) },
            put = if (withAmount) ({ to -> putAmount(index, travel.fit(to)) }) else null,
            key = keyOf(index),
            box = box,
        )
    }

    internal fun operateOn(index: Int, operation: Operation): Outcome = when (operation) {
        is Operation.Flip -> Outcome.Done.also { putOn(index, operation.on) }
        is Operation.Set -> if (operation.option.isNotEmpty() || operation.value != 0f && operation.value != 1f) {
            Outcome.BadArguments
        } else {
            Outcome.Done.also { putOn(index, operation.value == 1f) }
        }
        else -> Outcome.Unsupported
    }

    internal fun operateAmount(index: Int, operation: Operation): Outcome = when (operation) {
        is Operation.Nudge -> if (nudged(index, operation.steps)) Outcome.Done else Outcome.NoEffect
        is Operation.Set -> if (operation.option.isNotEmpty() || !operation.value.isFinite()) {
            Outcome.BadArguments
        } else {
            leaving = 0
            Outcome.Done.also { putAmount(index, travel.fit(operation.value)) }
        }
        else -> Outcome.Unsupported
    }

    // --- How it looks

    internal fun lookOf(one: Lit): CellLook = theme.on(behind).cell(one, tone, theme, behind)

    // Where its bar goes, along the lower edge
    internal fun amountBox(box: Box): Box {
        val tiny = theme.tiny
        val pad = if (tiny) 2f else max(3f, box.w / 8)
        val high = if (tiny) 1f else max(3f, min(theme.px(7), box.h / 7))
        return Box(box.x + pad, box.bottom - pad - high, box.w - 2 * pad, high)
    }

    internal fun Pen.pad(box: Box, index: Int, label: String) {
        val t = theme
        val held = isKept(index)
        val one = if (momentary) state[index].copy(on = held, amount = 0f) else state[index]
        val tiny = t.tiny
        val bit = t.skin.oneBit
        val radius = stopRadius(index)
        val line = if (tiny) 1f else max(1f, t.px(2))
        val look = lookOf(if (momentary) one.copy(amount = 1f) else one)
        rect(box, radius, look.line)
        rect(box.inset(line), max(0f, radius - line), look.fill)
        if (held && !(tiny && box.h < 8)) { // A second edge, inside of the first
            val by = line + if (bit) line else 0f
            frame(box.inset(by), max(0f, radius - line), look.ring, if (tiny) 1f else max(2f, t.px(4)))
        }
        // How much, along the lower edge
        val way = amountBox(box)
        val pad = way.x - box.x
        val high = way.h
        val shows = !momentary && (one.on || one.amount != 0f)
        if (!bit && shows) rect(way, high / 2, look.rest)
        if (one.amount != 0f) {
            val (from, to) = barOf(one.amount, twoSided)
            val wide = max(1f, (to - from) * way.w)
            rect(Box(if (one.amount < 0) way.x + to * way.w - wide else way.x + from * way.w, way.y, wide, high), if (tiny) 0f else high / 2, look.bar)
        }
        if (twoSided && shows && !(tiny && box.w < 9)) {
            val thin = if (tiny) 1f else line
            rect(Box(way.cx - thin / 2, way.y - if (tiny) 1f else t.px(3), thin, high + if (tiny) 1f else t.px(6)), 0f, look.bar)
        }
        if (label.isEmpty() || tiny) return
        val face = if (t.text.width(label) + 2 * pad > box.w) t.small else t.text
        text(face, label, Box(box.x + pad / 2, box.y + pad / 2, box.w - pad, way.y - box.y - pad / 2), Align.Center, look.ink)
    }

    internal companion object {
        const val AMOUNT = "-amount"
    }
}

/**
 * What an app can do with an [ArxCell] after it was made. To others it is a switch that says whether it is held, and a range for its amount. One that is
 * [momentary][ArxCellOptions.momentary] is an action that says whether it is held.
 */
@Stable
public class ArxCellState(on: Boolean = false, amount: Float = 0f) : LitState<ArxCellOptions>(ArxCellOptions()), ArxValueState, ArxReads, ArxPartsState {
    init {
        state += Lit(on, amount)
    }

    /** Whether it is on. */
    public val on: Boolean get() = state[0].on

    /** How much, from 0 to 1, or from -1 on. */
    public val amount: Float get() = state[0].amount

    /** Whether a hand has it, or the app says that somebody keeps it. */
    public val isHeld: Boolean get() = isKept(0)

    /** Both from code. Doesn't call back. */
    public fun set(on: Boolean, amount: Float) {
        if (amount.isFinite()) sayAmount(0, amount)
        if (on == state[0].on) return
        state[0] = state[0].copy(on = on)
        changed()
    }

    private var ofAmount by mutableStateOf<((Float) -> String)?>(null)

    /** What is said in place of its amount: see [ArxCellOptions.amountSays]. Setting it is so until the options say something else. Before the amount or after it: words are for the one that they name. */
    public var amountSays: ((Float) -> String)?
        get() = ofAmount
        set(value) {
            ofAmount = value
            changed()
        }

    override val amountWords: ((Float) -> String)? get() = ofAmount

    // What can't be changed of it: whether it is on, or how much
    override fun canUse(stop: Int): Boolean = can(ON) || !momentary && can(MUCH)

    override val turnsWhileDown: Boolean get() = can(MUCH)

    override fun isOff(part: Any): Boolean = !can(MUCH)

    // With nothing left that a hand could do there it isn't held any more either, and wasn't pressed
    override fun partsChanged() {
        if (canUse(0)) return
        if (stage?.holdsDown(this) == true) stage?.pressUp()
        stage?.loseFingers(this)
    }

    override fun partMark(part: String): PartMark? = when {
        part == ON -> markOf(0)
        part == MUCH && !momentary -> amountBox(bounds).let { PartMark(it, it.h / 2, on) }
        else -> null
    }

    /** Somebody keeps it, as the app says: with a button that holds for one hand, or from another device. */
    public fun setHeld(held: Boolean) {
        if (held == state[0].kept) return
        state[0] = state[0].copy(kept = held)
        changed()
    }

    /** A person at a dial of its own for the amount went so many steps. Calls back. The focus stays where it is. */
    public fun nudge(steps: Int) {
        if (enabled && can(MUCH)) dialed(0, steps)
    }

    /** The amount goes back to [ArxCellOptions.amountResetTo], as if a person did it. */
    public fun resetAmount() {
        val to = options.amountResetTo
        if (to != null && enabled && !momentary && can(MUCH)) putAmount(0, to)
    }

    override val name: String get() = "cell"
    override val wantedId: String get() = idOr(options.id, options.label, "cell")
    override val stops: Int get() = 1
    override val width: Width get() = options.width
    override val idEnds: List<String> get() = if (momentary) emptyList() else listOf(amountEnding)
    override val isTogether: Boolean get() = !momentary
    override val marked: List<Mark> get() = options.amountMarks
    override val amountResetTo: Float? get() = options.amountResetTo
    override val amountEnding: String get() = options.amountEnding.ifEmpty { AMOUNT }
    override val momentary: Boolean get() = options.momentary
    override val twoSided: Boolean get() = options.twoSided
    override val each: Float get() = options.step
    override val tone: Tone get() = options.tone
    override val ownName: String get() = label.ifEmpty { word(Word.Cell) }

    override fun keyOf(index: Int): Any = index

    override fun labelOf(options: ArxCellOptions): String = options.label

    override fun accept(last: ArxCellOptions?, now: ArxCellOptions) {
        if (last?.amountSays != now.amountSays) ofAmount = now.amountSays
        state[0] = state[0].copy(color = now.color, kept = if (last?.held != now.held) now.held else state[0].kept, amount = fit(state[0].amount))
    }

    override fun sayingOf(options: ArxCellOptions): Any? = options.on to options.amount

    override fun assign(now: ArxCellOptions, first: Boolean): Unit = set(now.on, now.amount)

    override fun save(): Any? = arrayListOf(on, amount)

    override fun restore(saved: Any) {
        val (on, amount) = saved as? List<*> ?: return
        state[0] = state[0].copy(on = on as? Boolean ?: return, amount = amount as? Float ?: return)
    }

    override fun tellOn(index: Int) {
        options.onChange?.invoke(on)
    }

    override fun tellAmount(index: Int) {
        options.onAmount?.invoke(amount)
    }

    override fun tellHeld(index: Int, held: Boolean) {
        val told = options.onHold ?: return
        owe { told(held) }
    }

    override fun activate(stop: Int) {
        if (!can(ON)) return // Only its amount can be changed
        if (!momentary) super.activate(stop) else if (!isGone) options.onPress?.invoke()
    }

    override fun measure(width: Float?): Extent {
        val size = if (options.size > 0.dp) options.size.value else theme.px(Sizes.cellSide)
        return Extent(width ?: size, if (options.height > 0.dp) options.height.value else size)
    }

    override fun paint(pen: Pen): Unit = pen.part(canUse(0), bounds) { with(pen) { pad(bounds, 0, label) } }

    override fun describe(): List<Affordance> =
        if (momentary) {
            listOf(about(Kind.Action).copy(label = called, held = isKept(0)).unless(ON))
        } else {
            describeOne(0, id, id + amountEnding, called).let { (on, amount) -> listOf(on.unless(ON), amount.unless(MUCH)) }
        }

    private val heldWord: String get() = word(if (isHeld) Word.Held else Word.NotHeld)

    override fun voice(): Voice {
        val why = if (enabled) listOf(off(ON), off(MUCH)).firstNotNullOfOrNull { it?.why }.orEmpty() else whyDisabled
        if (momentary) return Voice(called, Part.Button, state = heldWord, enabled = enabled && can(ON), press = { reach(0) }, why = why)
        // One thing to who hears it, so what can't be changed of it does nothing
        val all = voiceOf(0, namedOn(called), true) { bounds }
        return all.copy(enabled = enabled && canUse(0), press = all.press.takeIf { can(ON) }, put = all.put.takeIf { can(MUCH) }, why = why)
    }

    /** What it is, in words. */
    override val reads: String get() = word(Word.LabelAndValue, called, if (momentary) heldWord else words(0))

    override fun perform(id: String, operation: Operation): Outcome =
        if (momentary) pressed(operation) { activate(0) } else if (id == this.id) operateOn(0, operation) else operateAmount(0, operation)

    private companion object {
        // What an app calls them where it says that one can't be changed
        const val ON = "on"
        const val MUCH = "amount"
    }
}

/** One lit pad of an [ArxCellGrid], by its row and its column. One that nobody names is off, with nothing kept. */
@Immutable
public data class GridCell(
    /** The id of its row. */
    val row: String,
    /** The id of its column. */
    val column: String,
    /** Whether it is on. */
    val on: Boolean = false,
    /** How much. */
    val amount: Float = 0f,
    /** A colour of its own in place of the tone. */
    val color: Color? = null,
    /** Somebody keeps it, as the app says. */
    val held: Boolean = false,
)

/** What an app can do with an [ArxCellGrid] after it was made. A pad is known by its row and its column, never by its number. */
@Stable
public class ArxCellGridState(cells: List<GridCell> = emptyList()) : LitState<ArxCellGridOptions>(ArxCellGridOptions()), ArxValueState, ArxReads {
    private var rows by mutableStateOf(emptyList<Choice>())
    private var columns by mutableStateOf(emptyList<Choice>())

    // Of the pads, and then of their amounts, without that of the grid
    private var ends by mutableStateOf(emptyList<String>())

    // From before the names were there
    private var waiting: List<GridCell>? = cells

    private val across: Int get() = columns.size

    private fun row(index: Int) = rows[index / across]

    private fun column(index: Int) = columns[index % across]

    private fun keys(): List<Pair<String, String>> = rows.flatMap { row -> columns.map { row.id to it.id } }

    private fun find(row: String, column: String) = keys().indexOf(row to column)

    /** Those that are on, are kept, or have an amount or a colour. */
    public val cells: List<GridCell>
        get() = state.indices.mapNotNull { i ->
            val one = state[i]
            GridCell(row(i).id, column(i).id, one.on, one.amount, one.color, one.kept).takeIf { one.on || one.amount != 0f || one.kept || one.color != null }
        }

    /** All of them: one that isn't named is off, and of two for the same pad the first counts. Doesn't call back. */
    public fun setCells(cells: List<GridCell>) {
        val named = cells.asReversed().associateBy { it.row to it.column } // Of two for one pad the first counts
        val all = keys().mapIndexed { i, key -> (named[key]?.let { Lit(it.on, fit(it.amount), it.held, it.color) } ?: Lit()).let { if (i in state.indices) kept(i, it) else it } }
        if (all == state.toList()) return
        state.clear()
        state += all
        changed()
    }

    /**
     * Others, or the same in another order. Each stays what it is, and the dial stays on its own, by the ids. If that is gone it stays at the
     * number, and its context gets another key.
     */
    public fun setNames(rows: List<Choice>, columns: List<Choice>) {
        val before = keys()
        this.rows = rows.named()
        this.columns = columns.named()
        val after = keys()
        rearrange(before, after) { _, had -> had ?: Lit() }
        nameThem()
        if (begun) changed()
    }

    private fun nameThem() {
        val names = keys().map { (row, column) -> "-$row-$column" }
        // A row "a" with a column "b-c" isn't a row "a-b" with a column "c"
        ends = unique(names + names.map { it + amountEnding })
    }

    /** A person at a dial of its own for the amounts went so many steps for this one. Calls back. */
    public fun nudge(row: String, column: String, steps: Int) {
        if (enabled) dialed(find(row, column), steps)
    }

    /** The number of the place that a hand has, from 0, or -1. */
    public val heldByHand: Int get() = underHand

    override val name: String get() = "cell_grid"
    override val wantedId: String get() = idOr(options.id, options.label, "grid")
    override val width: Width get() = options.width
    override val stops: Int get() = pads
    override val idEnds: List<String> get() = ends
    override val twoSided: Boolean get() = options.twoSided
    override val each: Float get() = options.step
    override val tone: Tone get() = options.tone

    override fun nameOf(stop: Int): Any? = keys().getOrNull(stop)

    override fun keyOf(index: Int): Any = nameOf(index) ?: index

    override fun labelOf(options: ArxCellGridOptions): String = options.label

    override fun accept(last: ArxCellGridOptions?, now: ArxCellGridOptions) {
        if (last?.rows != now.rows || last.columns != now.columns) setNames(now.rows, now.columns) else if (last.amountEnding != now.amountEnding) nameThem()
        waiting?.let(::setCells)
        waiting = null
    }

    override fun sayingOf(options: ArxCellGridOptions): Any? = options.cells

    override fun assign(now: ArxCellGridOptions, first: Boolean): Unit = setCells(now.cells)

    override fun save(): Any? = ArrayList(cells.map { arrayListOf(it.row, it.column, it.on, it.amount) })

    override fun restore(saved: Any) {
        waiting = (saved as? List<*>)?.mapNotNull { one ->
            val (row, column, on, amount) = one as? List<*> ?: return@mapNotNull null
            GridCell(row as? String ?: return, column as? String ?: return, on as? Boolean ?: return, amount as? Float ?: return)
        }
    }

    override fun tellOn(index: Int) {
        options.onChange?.invoke(row(index).id, column(index).id, state[index].on)
    }

    override fun tellAmount(index: Int) {
        options.onAmount?.invoke(row(index).id, column(index).id, state[index].amount)
    }

    override val marked: List<Mark> get() = options.amountMarks
    override val amountResetTo: Float? get() = options.amountResetTo
    override val amountEnding: String get() = options.amountEnding.ifEmpty { AMOUNT }

    override fun tellHeld(index: Int, held: Boolean) {
        val told = options.onHold ?: return
        val row = row(index).id
        val column = column(index).id
        owe { told(row, column, held) }
    }

    override fun tellLost(key: Any) {
        val (row, column) = key as? Pair<*, *> ?: return
        options.onHold?.invoke("$row", "$column", false)
    }

    private fun nameAt(index: Int) = word(Word.LabelAndPart, row(index).run { label.ifEmpty { id } }, column(index).run { label.ifEmpty { id } })

    override fun describe(): List<Affordance> = state.indices.flatMap { describeOne(it, id + ends[it], id + ends[it + pads], nameAt(it)) }

    override fun voice(): Voice? = if (label.isEmpty()) null else Voice(label)

    override fun voices(): List<Voice> = state.indices.map { i -> voiceOf(i, nameAt(i), true) { stopBox(i) } }

    /** Those that have something to say, in words. */
    override val reads: String
        get() {
            val all = state.indices.filter { state[it].on || state[it].amount != 0f || isKept(it) }.map { word(Word.LabelAndValue, nameAt(it), words(it)) }
            val says = if (all.isEmpty()) word(Word.AllOff) else joined(all)
            return if (label.isEmpty()) says else word(Word.LabelAndValue, label, says)
        }

    override fun perform(id: String, operation: Operation): Outcome {
        val at = ends.indexOf(id.removePrefix(this.id))
        return if (at < 0) Outcome.Unknown else if (at < pads) operateOn(at, operation) else operateAmount(at - pads, operation)
    }

    // --- How it looks

    private val gap: Float get() = theme.px(Sizes.cellGap)
    private val head: Float get() = if (label.isEmpty()) 0f else theme.high(Sizes.sliderHead, theme.body.cap * 1.8f)

    // The names of the columns, and of the rows
    private val over: Float
        get() {
            val t = theme
            if (t.tiny || columns.all { it.label.isEmpty() && it.icon == null }) return 0f
            return max(t.small.cap, if (columns.any { it.icon != null }) t.icon(Size.Small) else 0f) + t.px(12)
        }

    private fun beside(width: Float): Float {
        val t = theme
        val words = rows.maxOfOrNull { if (it.icon != null) t.icon(Size.Small) else t.small.width(it.label) } ?: 0f
        return if (t.tiny || words <= 0) 0f else min(words + 1, width * 0.3f) + t.px(12)
    }

    // Of one pad
    private fun side(width: Float): Extent {
        val most = if (options.size > 0.dp) options.size.value else theme.px(Sizes.cellInAGrid)
        val count = max(1, across)
        val wide = max(1f, (width - beside(width) - (count - 1) * gap) / count)
        return Extent(min(wide, most * 1.5f), min(max(wide, if (theme.tiny) 6f else theme.px(36)), most))
    }

    override fun measure(width: Float?): Extent {
        val t = theme
        val room = width ?: t.metrics.column.value
        val all = width ?: min(room, beside(room) + across * side(room).w + max(0, across - 1) * gap)
        val body = if (pads == 0) t.small.cap + 2 else over + rows.size * side(all).h + (rows.size - 1) * gap
        return Extent(all, head + body)
    }

    override fun stopBox(stop: Int): Box {
        if (stop !in 0 until pads) return Box.None
        val one = side(wide)
        val beside = beside(wide)
        val all = beside + across * one.w + (across - 1) * gap
        val left = max(0f, (wide - all) / 2) + beside
        return Box(left + stop % across * (one.w + gap), head + over + stop / across * (one.h + gap), one.w, one.h)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val small = t.small
        val on = t.on(behind)
        val here = (if (underHand >= 0) underHand else focusedStop).takeIf { it in state.indices }
        // Across from its label: what the one that somebody is on has. By its name, as the names of the others are cut where there is little room
        val says = here?.let { if (state[it].on || state[it].amount != 0f) percent(it) else word(Word.CellOff) }.orEmpty()
        if (head > 0) {
            val room = if (says.isEmpty()) 0f else min(t.body.width(says) + 1, wide / 2)
            pen.text(t.body, says, Box(wide - room, 0f, room, head), Align.Right, on.text)
            val left = if (t.tiny) 0f else t.px(4)
            pen.text(t.body, here?.let(::nameAt) ?: label, Box(left, 0f, wide - room - t.metrics.gap - left, head), Align.Left, on.text)
        }
        if (pads == 0) return pen.text(small, word(Word.None), Box(0f, head, wide, small.cap + 2), Align.Left, on.muted)
        fun name(one: Choice, box: Box, align: Align, lit: Boolean) {
            val ink = if (lit) on.text else on.muted
            if (one.icon == null) return pen.text(small, one.label, box, align, ink)
            val size = t.icon(Size.Small)
            pen.icon(one.icon, if (align == Align.Right) box.right - size / 2 else box.cx, box.cy, size, ink)
        }
        if (over > 0) columns.forEachIndexed { i, one ->
            name(one, stopBox(i).let { Box(it.x - 2, head, it.w + 4, over - t.px(12)) }, Align.Center, here != null && here % across == i)
        }
        val beside = beside(wide)
        if (beside > 0) rows.forEachIndexed { i, one ->
            name(one, stopBox(i * across).let { Box(it.x - beside, it.y, beside - t.px(12), it.h) }, Align.Right, here != null && here / across == i)
        }
        for (i in state.indices) with(pen) { pad(stopBox(i), i, "") }
    }
}
