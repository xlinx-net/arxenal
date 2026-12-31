package net.arxenal

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** One step of an [ArxStepSequencer] that is on, or keeps an amount. */
@Immutable
public data class SequencerStep(
    /** The id of its row. Empty with one row that has no name. */
    val row: String = "",
    /** Its number, from 1. */
    val step: Int = 1,
    /** Whether it is on. */
    val on: Boolean = true,
    /** How much, from 0 to 1. */
    val amount: Float = 1f,
)

/** What an app can do with an [ArxStepSequencer] after it was made. It keeps no time: the app says which step plays. */
@Stable
public class ArxStepSequencerState(on: List<SequencerStep> = emptyList(), length: Int = 0) :
    LitState<ArxStepSequencerOptions>(ArxStepSequencerOptions()), ArxValueState, ArxReads {
    private var rows by mutableStateOf(emptyList<Choice>())
    private var count by mutableIntStateOf(0)
    private var ends = emptyList<String>()
    private var played by mutableIntStateOf(length)
    private var running by mutableIntStateOf(0)

    // From before the rows were there
    private var waiting: List<SequencerStep>? = on

    private fun row(index: Int) = rows[index / count]

    private fun step(index: Int) = index % count + 1

    private fun keys(): List<Pair<String, Int>> = rows.flatMap { row -> (1..count).map { row.id to it } }

    /** Those that are on, or keep an amount. */
    public val on: List<SequencerStep>
        get() = state.indices.filter { state[it].on || state[it].amount != 0f }
            .map { SequencerStep(row(it).id, step(it), state[it].on, if (options.amounts) state[it].amount else 1f) }

    /** All of them: one that isn't named is off, and of two for the same step the first counts. Doesn't call back. */
    public fun setOn(steps: List<SequencerStep>) {
        val all = MutableList(state.size) { Lit() }
        for (one in steps.asReversed()) { // Of two for one step the first counts
            val row = if (one.row.isEmpty() && rows.size == 1) 0 else rows.indexOfFirst { it.id == one.row }
            if (row < 0 || one.step !in 1..count) continue
            all[row * count + one.step - 1] = Lit(one.on, if (options.amounts) fit(one.amount) else 0f)
        }
        for (i in all.indices) all[i] = kept(i, all[i]) // The one that a hand turns goes by the hand
        if (all == state.toList()) return
        state.clear()
        state += all
        changed()
    }

    /** The step that plays now, as the app says. 0: none. */
    public fun setPlayhead(step: Int) {
        running = step
    }

    /** How many steps are played. */
    public val length: Int get() = if (played > 0) min(played, max(1, count)) else count

    /** How many are played, from 1 on. 0: all of them. Doesn't call back. */
    public fun setLength(length: Int) {
        val before = this.length
        played = length
        if (before != this.length) changed()
    }

    private fun putLength(to: Int): Boolean {
        val length = to.coerceIn(1, count)
        if (length == this.length) return false
        setLength(length)
        if (!isGone) options.onLength?.invoke(length)
        return true
    }

    override val name: String get() = "step_sequencer"
    override val wantedId: String get() = idOr(options.id, options.label, "steps")
    override val width: Width get() = options.width
    override val ownName: String get() = label.ifEmpty { word(Word.Steps) }
    override val twoSided: Boolean get() = false
    override val each: Float get() = 0.05f
    override val tone: Tone get() = options.tone
    private val hasLength: Boolean get() = options.onLength != null
    override val idEnds: List<String>
        get() = ends + (if (options.amounts) ends.map { it + AMOUNT } else emptyList()) + if (hasLength) listOf(LENGTH) else emptyList()

    override fun labelOf(options: ArxStepSequencerOptions): String = options.label

    override fun accept(last: ArxStepSequencerOptions?, now: ArxStepSequencerOptions) {
        val steps = now.steps.coerceIn(1, MOST)
        if (last?.rows != now.rows || steps != count) {
            val before = if (count > 0) keys() else emptyList()
            rows = now.rows.ifEmpty { listOf(Choice(id = "row")) }.named()
            count = steps
            rearrange(before, keys()) { _, had -> had ?: Lit() }
            val bare = rows.size == 1 && rows[0].label.isEmpty()
            ends = unique(keys().map { (row, step) -> if (bare) "-$step" else "-$row-$step" })
        }
        if (last?.playhead != now.playhead) setPlayhead(now.playhead)
        waiting?.let(::setOn)
        waiting = null
    }

    override fun sayingOf(options: ArxStepSequencerOptions): Any? = options.on to options.length

    override fun assign(now: ArxStepSequencerOptions, first: Boolean) {
        setOn(now.on)
        setLength(now.length)
    }

    override fun save(): Any? = arrayListOf(ArrayList(on.map { arrayListOf(it.row, it.step, it.on, it.amount) }), played)

    override fun restore(saved: Any) {
        val (steps, length) = saved as? List<*> ?: return
        waiting = (steps as? List<*>)?.mapNotNull { one ->
            val (row, step, on, amount) = one as? List<*> ?: return@mapNotNull null
            SequencerStep(row as? String ?: return, step as? Int ?: return, on as? Boolean ?: return, amount as? Float ?: return)
        }
        played = length as? Int ?: 0
    }

    // A step without any would be on and not be heard
    override fun switched(one: Lit): Lit = if (options.amounts && one.on && one.amount == 0f) one.copy(amount = 1f) else one

    override fun tellOn(index: Int) {
        options.onChange?.invoke(row(index).id, step(index), state[index].on)
    }

    override fun tellAmount(index: Int) {
        options.onAmount?.invoke(row(index).id, step(index), state[index].amount)
    }

    // --- The dial. Without amounts there is nothing to do while it is down, so a press switches as for any other switch

    override val stops: Int get() = pads + if (hasLength) 1 else 0
    override val holds: Boolean get() = holdsAt(stage?.takeIf { it.focused === this }?.focusedStop ?: -1)
    override val heldDown: Boolean get() = options.amounts && (stage?.focusedStop ?: 0) < pads
    override val turnsWhileDown: Boolean get() = options.amounts
    override val takesFingers: Boolean get() = options.amounts

    override fun holdsAt(stop: Int): Boolean = hasLength && stop == pads

    override fun nameOf(stop: Int): Any? = if (stop < pads) row(stop).id to step(stop) else LENGTH

    override fun keyOf(index: Int): Any = nameOf(index) ?: index

    override fun turned(steps: Int) {
        if (!held) return super.turned(steps)
        putLength(length.plus(steps, count))
    }

    override fun touch(touch: Touch): Boolean = options.amounts && super.touch(touch)

    override fun tapped(x: Float, y: Float) {
        if ((0 until stops).none { stopBox(it).contains(x, y) }) stage?.tappedBeside() else super.tapped(x, y)
    }

    // --- To others

    private fun nameAt(index: Int) = word(Word.NameAndValue, row(index).label.ifEmpty { word(Word.Step) }, "${step(index)}")

    private fun lengthOf(): Affordance = about(Kind.Range).copy(
        id = id + LENGTH,
        label = word(Word.LabelAndPart, called, word(Word.PartLength)),
        value = length.toFloat(),
        min = 1f,
        max = count.toFloat(),
    )

    override fun describe(): List<Affordance> = state.indices.flatMap { i ->
        describeOne(i, id + ends[i], id + ends[i] + AMOUNT, nameAt(i)).take(if (options.amounts) 2 else 1)
    } + if (hasLength) listOf(lengthOf()) else emptyList()

    override fun voice(): Voice = Voice(called)

    override fun voices(): List<Voice> =
        state.indices.map { i -> voiceOf(i, nameAt(i), options.amounts) { stopBox(i) } } + if (hasLength) listOf(voiceOf(lengthOf()) { stopBox(pads) }) else emptyList()

    /** Which steps are on, row by row, in words. */
    override val reads: String
        get() {
            val all = rows.mapIndexedNotNull { r, row ->
                val steps = (0 until count).filter { state[r * count + it].on }.joinToString(" ") { "${it + 1}" }
                if (steps.isEmpty()) null else if (row.label.isEmpty()) steps else word(Word.NameAndValue, row.label, steps)
            }
            return word(Word.LabelAndValue, called, if (all.isEmpty()) word(Word.AllOff) else joined(all))
        }

    override fun perform(id: String, operation: Operation): Outcome {
        val end = id.removePrefix(this.id)
        if (hasLength && end == LENGTH) return when (operation) {
            is Operation.Nudge -> if (putLength(length.plus(operation.steps, count))) Outcome.Done else Outcome.NoEffect
            is Operation.Set -> if (operation.option.isNotEmpty() || !operation.value.isFinite()) {
                Outcome.BadArguments
            } else {
                Outcome.Done.also { putLength(operation.value.coerceIn(1f, MOST.toFloat()).roundToInt()) }
            }
            else -> Outcome.Unsupported
        }
        val step = ends.indexOf(end)
        if (step >= 0) return operateOn(step, operation)
        val amount = if (options.amounts) ends.indexOfFirst { it + AMOUNT == end } else -1
        return if (amount < 0) Outcome.Unknown else operateAmount(amount, operation)
    }

    // --- How it looks

    // Of the names; of a step; from row to row; how many steps are beside each other
    private class Way(val side: Float, val wide: Float, val high: Float, val line: Int, val block: Float)

    private val gap: Float get() = if (options.gap != Dp.Unspecified && options.gap >= 0.dp) options.gap.value else if (theme.tiny) 1f else theme.px(5)
    private val rowGap: Float get() = if (options.rowGap != Dp.Unspecified && options.rowGap >= 0.dp) options.rowGap.value else gap
    private val apart: Float get() = if (theme.tiny) 1f else theme.px(8)
    private val group: Int get() = max(1, options.group)
    private val top: Float get() = (if (label.isEmpty() && !hasLength) 0f else theme.titleHigh) + if (theme.tiny) 2f else theme.px(10)

    private fun way(width: Float): Way {
        val t = theme
        val tiny = t.tiny
        val words = if (tiny) 0f else rows.maxOf { if (it.icon != null) t.icon(Size.Small) else t.small.width(it.label) }
        val side = if (words > 0) min(words + 1, width * 0.3f) + t.px(10) else 0f
        val least = if (tiny) 5f else t.px(26)
        var line = count
        var wide: Float
        while (true) { // Half as many beside each other, until each has room for a finger
            wide = (width - side - (line - 1) * gap - (line - 1) / group * apart) / line
            if (wide >= least || line <= max(4, group)) break
            line = (line + 1) / 2
        }
        wide = wide.coerceIn(2f, t.px(Sizes.cellInAGrid))
        val high = wide.coerceIn(t.px(Sizes.stepSequencerStepHigh).let { min(it, if (tiny) 9f else t.px(44)) }, if (tiny) 9f else t.px(44)) + rowGap
        return Way(side, wide, high, line, rows.size * high + if (tiny) 3f else t.px(14))
    }

    override fun measure(width: Float?): Extent {
        val room = width ?: theme.metrics.column.value
        val way = way(room)
        return Extent(room, top + (count + way.line - 1) / way.line * way.block)
    }

    private val lengthText: String get() = word(Word.DigitsOf, "$length", "$count")

    override fun stopBox(stop: Int): Box {
        val t = theme
        if (stop !in 0 until stops) return Box.None
        if (stop == pads) {
            val room = t.body.width(word(Word.DigitsOf, "$count", "$count")) + if (t.tiny) 4f else t.px(20)
            return Box(wide - room, 0f, room, t.titleHigh - if (t.tiny) 1f else t.px(4))
        }
        return stepBox(stop, way(wide))
    }

    private fun stepBox(index: Int, way: Way): Box {
        val step = index % count
        val at = step % way.line
        val all = way.side + way.line * way.wide + (way.line - 1) * gap + (way.line - 1) / group * apart
        val x = max(0f, wide - all) / 2 + way.side + at * (way.wide + gap) + at / group * apart
        return Box(x, top + step / way.line * way.block + index / count * way.high, way.wide, way.high - rowGap)
    }

    // Its bar has to have room
    override fun stopRadius(stop: Int): Float = min(super.stopRadius(stop), theme.px(8))

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val bit = t.skin.oneBit
        val on = t.on(behind)
        val at = if (underHand >= 0) underHand else focusedStop
        val onStep = at in state.indices
        if (label.isNotEmpty() || hasLength) {
            val says = when {
                !onStep -> label
                !options.amounts -> nameAt(at)
                else -> word(Word.LabelAndValue, nameAt(at), if (state[at].on || state[at].amount != 0f) percent(at) else word(Word.CellOff))
            }
            pen.title(says, if (hasLength) lengthText else "", wide, behind, held)
        }
        val way = way(wide)
        if (way.side > 0) for (i in state.indices step count) for (from in 0 until count step way.line) { // The names, again in each block
            val one = row(i)
            val box = stepBox(i + from, way)
            val ink = if (onStep && at / count == i / count) on.text else on.muted
            val icon = one.icon
            if (icon != null) {
                pen.icon(icon, box.x - t.px(10) - t.icon(Size.Small) / 2, box.cy, t.icon(Size.Small), ink)
            } else {
                pen.text(t.small, one.label, Box(box.x - way.side, box.y, way.side - t.px(10), box.h), Align.Right, ink)
            }
        }
        val before = pen.opacity
        for (i in state.indices) {
            val box = stepBox(i, way)
            if (i % count >= length) { // It isn't played
                if (bit) {
                    pen.rect(Box(box.cx, box.cy, 1f, 1f), 0f, Color.White)
                    continue
                }
                pen.opacity = before * 0.35f
            }
            if (options.amounts) {
                with(pen) { pad(box, i, "") }
            } else { // Only on or off, so there is no bar
                val look = lookOf(Lit(state[i].on, 1f))
                val radius = stopRadius(i)
                val line = if (tiny) 1f else max(1f, t.px(2))
                pen.rect(box, radius, look.line)
                pen.rect(box.inset(line), max(0f, radius - line), look.fill)
            }
            pen.opacity = before
        }
        if (running !in 1..count) return
        // A bar over and one below all rows
        val first = stepBox(running - 1, way)
        val last = stepBox(pads - count + running - 1, way)
        val thick = if (tiny) 1f else t.px(4)
        val beside = if (tiny) 1f else t.px(3)
        val color = if (bit) Color.White else on.focus
        pen.rect(Box(first.x, first.y - beside - thick, first.w, thick), 0f, color)
        pen.rect(Box(last.x, last.bottom + beside, last.w, thick), 0f, color)
    }

    private companion object {
        const val LENGTH = "-length"
        const val MOST = 64
    }
}
