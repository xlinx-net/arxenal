package net.arxenal

import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.dp
import net.arxenal.math.Colour
import net.arxenal.math.ColourParts
import net.arxenal.math.Gradient
import net.arxenal.math.GradientParts
import net.arxenal.math.GradientStop
import net.arxenal.math.Parts
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * What an app can do with an [ArxGradientField] after it was made. Each colour has a name that it keeps while others come and go: `color-1`
 * and so on. With a dial each is a place, and so is the plus after them. A press holds one, and turning moves it as far as its neighbours.
 * The next press opens a picker for its colour, where it can be taken away as well.
 */
@Stable
public class ArxGradientFieldState(value: String = "") :
    FieldState<ArxGradientFieldOptions, List<GradientStop>>(ArxGradientFieldOptions(), value) {
    // The number of each, and the one that the next will have
    private var names by mutableStateOf(listOf(1, 2))
    private var nextName = 3
    private var grip = -1
    private var sheet: ArxSheetState? = null

    /** All of it as a text, such as `#ff0000 0%, #0000ff 100%`. */
    public val value: String get() = text

    /** The colours and their places. */
    public val colors: List<GradientStop> get() = current

    /** Sets it from code. False, and nothing changed, if it isn't valid. Doesn't call back. */
    public fun setValue(text: String): Boolean {
        if (whyNot(text) != null) return false
        // Its places are one thing, and a finger may be changing them
        return waits { putAsSaid(text) } || putAsSaid(text)
    }

    private fun putAsSaid(text: String): Boolean {
        put(text)
        agree()
        return true
    }

    override fun assign(now: ArxGradientFieldOptions, first: Boolean) {
        if (shownFor(now) == null) return
        if (!waits { say(now, first) }) say(now, first)
    }

    private fun say(now: ArxGradientFieldOptions, first: Boolean) {
        super.assign(now, first)
        agree()
    }

    override val name: String get() = "gradient_field"
    override val what: Word get() = Word.Gradient
    override val plainId: String get() = "gradient"
    override val idEnds: List<String> get() = listOf(ADD, REMOVE, COLORS)
    private val rules: GradientParts get() = how as GradientParts

    // It always has two colours at least, so there is never none
    override val offersNone: Boolean get() = false

    /** Does nothing, as a gradient always has two colours at least. */
    override fun clear(): Unit = Unit

    override fun partsOf(options: ArxGradientFieldOptions, needed: Boolean): Parts<List<GradientStop>> = GradientParts(options.alpha)

    override fun valueOf(options: ArxGradientFieldOptions): String = options.value

    override fun told() {
        outdated()
        options.onChange?.takeUnless { isGone }?.invoke(value)
    }

    override fun begin() {
        fitNames(current.size)
        agree() // It begins with these
    }

    // What the app said last, with the number of each. What it says again is that, with the same ones, whatever a person took away or added meanwhile
    private var saidLast: Pair<List<GradientStop>, List<Int>>? = null

    // Those at the same number stay the same ones, as nobody can say which is which
    private fun fitNames(count: Int) {
        if (names.size > count) names = names.take(count)
        while (names.size < count) names = names + nextName++
    }

    override fun replace(to: Held<List<GradientStop>>) {
        val all = to.value
        val last = saidLast
        if (!isByPerson && last != null && (last.second.size == all.size && names.size != all.size || how.same(last.first, all))) names = last.second
        fitNames(all.size)
        if (!isByPerson) saidLast = all to names
        super.replace(to)
    }

    // The app has taken over what a person did
    private fun agree() {
        saidLast = current to names
    }

    override fun save(): Any? = arrayListOf(value, ArrayList(names), nextName)

    override fun restore(saved: Any) {
        val (value, names, next) = (saved as? List<*>)?.takeIf { it.size == 3 } ?: return
        super.restore(value ?: return)
        this.names = (names as? List<*>)?.filterIsInstance<Int>() ?: return
        nextName = next as? Int ?: return
    }

    // --- What a person does

    private fun colorName(index: Int) = "color-${names[index]}"

    override fun nameOf(stop: Int): Any? = if (stop == names.size) PLUS else names.getOrNull(stop)

    // Others than there were, with their names
    private fun put(to: List<GradientStop>, names: List<Int>) {
        this.names = names
        become(to)
    }

    private fun move(index: Int, at: Float): Boolean = become(rules.moved(current, index, at))

    private fun color(index: Int, rgba: Long) {
        become(current.mapIndexed { i, one -> if (i == index) one.copy(rgba = if (options.alpha) rgba else rgba or 0xFF) else one })
    }

    private fun add(one: GradientStop): Boolean {
        if (current.size >= Gradient.MOST) return false
        val at = current.indexOfFirst { it.at > one.at }.let { if (it < 0) current.size else it }
        put(current.take(at) + one + current.drop(at), names.take(at) + nextName++ + names.drop(at))
        return true
    }

    private fun takeAway(index: Int): Boolean {
        if (index !in current.indices || current.size <= Gradient.LEAST) return false
        put(current.filterIndexed { i, _ -> i != index }, names.filterIndexed { i, _ -> i != index })
        return true
    }

    private val onPlus: Boolean get() = stage?.let { it.focused === this && it.focusedStop == current.size } ?: false
    override val holds: Boolean get() = !onPlus

    // A press on a colour that is held opens its picker, and lets go
    override fun nextPart(): Boolean {
        forgive()
        if (dialed < current.size) edit(dialed)
        return false
    }

    // The new one is where the dial goes, as it isn't where it should be yet
    override fun activate(stop: Int) {
        if (stop != current.size) return
        val name = nextName
        if (add(Gradient.between(current))) stage?.turnTo(this, names.indexOf(name))
    }

    // Only for pasting: no letter makes a gradient
    override fun typed(letter: String): Boolean = true

    override val typedInto: Boolean get() = false

    override fun erase(): Boolean = true

    private fun edit(index: Int) {
        val stage = stage ?: return
        if (sheet?.let { it in stage.floating } == true) return
        val name = names[index]
        val sliders = options.layout == ColorLayout.Sliders
        fun now() = names.indexOf(name)
        val picker = ArxColorPickerState()
        picker.take(
            ArxColorPickerOptions(
                id = "$id-picker",
                size = if (sliders || theme.tiny) 0.dp else theme.px(280).dp,
                saturation = 100,
                alpha = if (options.alpha) 100 else -1,
                layout = options.layout,
                onRgba = { if (now() >= 0) color(now(), it) },
            ),
            Values.Start,
        )
        picker.setRgba(current[index].rgba)
        val gone = ArxButtonState()
        val done = ArxButtonState()
        val made = listOfNotNull(picker, gone.takeIf { current.size > Gradient.LEAST }, done)
        val over = ArxSheetState(ArxSheetOptions(if (theme.tiny) "" else label, "$id-sheet"), made)
        val takesAway = {
            over.close()
            takeAway(now())
            Unit
        }
        gone.take(ArxButtonOptions(word(Word.Remove), "$id-take-away", variant = Variant.Soft, tone = Tone.Danger, size = Size.Small, onPress = takesAway))
        done.take(ArxButtonOptions(word(Word.Done), "$id-done", size = Size.Small, onPress = over::close))
        over.inside = {
            Place(picker)
            Line(null) { made.drop(1).forEach { Place(it) } }
        }
        sheet = over
        over.onClosed { sheet = null }
        stage.show(over, this)
    }

    // Nobody picks for what can't be used any more
    override fun reachChanged() {
        if (!inReach) sheet?.close()
    }

    override fun removed() {
        sheet?.close()
    }

    // --- To others

    private fun part(kind: Kind, end: String, words: String) = about(kind).copy(
        id = id + end,
        label = word(Word.LabelAndPart, called, words),
        changed = false, // The first says so
        now = "",
    )

    private fun written(rgba: Long) = if (options.alpha) Colour.rgbaText(rgba) else Colour.rgbText(Colour.rgbOf(rgba))

    // In percent, with one digit: the same as in the text
    private fun percent(at: Float) = (at * 1000).roundToInt() / 10f

    override fun describe(): List<Affordance> = buildList {
        addAll(super.describe())
        val all = current
        all.forEachIndexed { i, one ->
            val color = written(one.rgba)
            add(
                part(Kind.Range, "-${colorName(i)}", word(Word.PartPlace, color)).copy(
                    value = percent(one.at),
                    min = if (i > 0) percent(all[i - 1].at) else 0f,
                    max = if (i < all.lastIndex) percent(all[i + 1].at) else 100f,
                    unit = "%",
                ),
            )
            add(part(Kind.Action, "-${colorName(i)}$IS", color))
        }
        if (all.size < Gradient.MOST) add(part(Kind.Action, ADD, word(Word.PartAdd)))
        if (all.size > Gradient.LEAST) add(part(Kind.Action, REMOVE, word(Word.PartRemove)).copy(chooseFrom = id + COLORS))
        val items = all.mapIndexed { i, one -> Item(colorName(i), Gradient.text(listOf(one), options.alpha)) }
        add(part(Kind.List, COLORS, word(Word.PartColors)).copy(items = items, total = items.size))
    }

    override fun perform(id: String, operation: Operation): Outcome {
        val rest = id.removePrefix(this.id)
        if (rest.isEmpty()) return super.perform(id, operation)
        return when (rest) {
            COLORS -> Outcome.Unsupported
            ADD -> if (operation is Operation.Invoke) addFor(operation.option) else Outcome.Unsupported
            REMOVE -> if (operation is Operation.Invoke) removeFor(operation.option) else Outcome.Unsupported
            else -> {
                val index = names.indices.firstOrNull { rest == "-${colorName(it)}" || rest == "-${colorName(it)}$IS" } ?: return Outcome.Unknown
                if (rest.endsWith(IS)) colorFor(index, operation) else moveFor(index, operation)
            }
        }
    }

    // Where there is most room, or a colour with its place. It is read together with another one, as one alone is no gradient
    private fun addFor(option: String): Outcome {
        val one = if (option.isEmpty()) Gradient.between(current) else {
            if (',' in option || '%' !in option) return Outcome.BadArguments
            rules.read(listOf(option, option).joinToString())?.first() ?: return Outcome.BadArguments
        }
        return if (add(one)) Outcome.Done else Outcome.NoEffect
    }

    private fun removeFor(option: String): Outcome {
        if (option.isEmpty()) return Outcome.BadArguments
        val index = names.indices.firstOrNull { colorName(it) == option } ?: return Outcome.UnknownOption
        return if (takeAway(index)) Outcome.Done else Outcome.NoEffect
    }

    private fun moveFor(index: Int, operation: Operation): Outcome = when (operation) {
        is Operation.Nudge -> if (change(index, operation.steps, -1)) Outcome.Done else Outcome.NoEffect
        is Operation.Set -> if (operation.option.isNotEmpty() || !operation.value.isFinite()) Outcome.BadArguments else {
            move(index, operation.value / 100)
            Outcome.Done
        }
        else -> Outcome.Unsupported
    }

    private fun colorFor(index: Int, operation: Operation): Outcome {
        val option = when (operation) {
            is Operation.Set -> operation.option
            is Operation.Invoke -> operation.option.ifEmpty {
                edit(index)
                return Outcome.Done
            }
            else -> return Outcome.Unsupported
        }
        color(index, ColourParts(options.alpha).read(option) ?: return Outcome.BadArguments)
        return Outcome.Done
    }

    // --- A screen reader has each colour as one thing: its place can be changed, and a press opens its picker

    override fun voice(): Voice = Voice(
        called,
        state = joined(value, wrong?.words.orEmpty()),
        enabled = enabled,
        live = refused != null,
        write = ::paste,
    )

    override fun voices(): List<Voice> = current.mapIndexed { i, one ->
        val min = if (i > 0) current[i - 1].at else 0f
        val max = if (i < current.lastIndex) current[i + 1].at else 1f
        Voice(
            written(one.rgba),
            Part.Button,
            state = note(i),
            range = Affordance("", kind = Kind.Range, value = one.at * 100, min = min * 100, max = max * 100),
            enabled = enabled,
            press = { edit(i) },
            put = { move(i, it.roundToInt() / 100f) },
            box = { stopBox(i) },
        )
    } + if (current.size == Gradient.MOST) emptyList() else {
        listOf(Voice(word(Word.Add), Part.Button, enabled = enabled, press = { reach(current.size) }, box = { stopBox(current.size) }))
    }

    // --- How it looks

    override fun pieces(open: Boolean): List<Piece> = emptyList()

    private fun note(index: Int) = numberText(current[index].at * 100, 1f, "%")

    // Where the one is that the dial is on
    override val note: String get() = if (focusedStop in current.indices) note(focusedStop) else ""
    override val hasNote: Boolean get() = true
    override val marksFocus: Boolean get() = false
    private val handle: Float get() = theme.px(Sizes.gradientHandleRadius)

    override fun measure(width: Float?): Extent =
        Extent(width ?: theme.metrics.column.value, head + if (theme.tiny) 10f else theme.px(52))

    // The handles stay within it, and the plus has the room at its end
    private val bar: Box
        get() {
            val high = theme.px(Sizes.gradientHeight)
            val plus = 2 * handle + if (theme.tiny) 2f else theme.px(16)
            return Box(0f, head + (tall - head - high) / 2, wide - plus, high)
        }

    override fun stopBox(stop: Int): Box {
        val bar = bar
        val radius = handle
        val x = current.getOrNull(stop)?.let { bar.x + radius + it.at * (bar.w - 2 * radius) } ?: (wide - radius)
        return Box(x - radius, bar.cy - radius, 2 * radius, 2 * radius)
    }

    override fun stopRadius(stop: Int): Float = CIRCLE

    override fun paintAfter(pen: Pen): Unit = Unit

    override fun paint(pen: Pen) {
        val t = theme
        val on = t.on(behind)
        val radius = handle
        val bar = bar
        if (head > 0) paintHead(pen)
        if (t.skin.oneBit) { // It has no colours: only where they are
            pen.frame(bar, 0f, on.text, if (t.tiny) 1f else t.stroke)
        } else {
            val round = min(t.controlRadius(bar.h), t.px(13))
            if (options.alpha) pen.chequers(bar, round, t.chequer)
            // The first and the last colour go on to the ends
            val way = bar.w - 2 * radius
            pen.blend(bar, round, current.map { (radius + it.at * way) / bar.w to seen(it.rgba) })
        }
        // The one that the dial is on last, over its neighbours
        for (i in current.indices.sortedBy { it == focusedStop }) {
            val box = stopBox(i)
            pen.handle(box.cx, box.cy, radius, onLight(current[i].rgba), i == focusedStop && held)
        }
        if (current.size == Gradient.MOST) return
        val box = stopBox(current.size)
        if (!t.tiny) pen.circle(box.cx, box.cy, radius, t.px(2), on.outlineFaint)
        pen.icon(Icons.plus, box.cx, box.cy, if (t.tiny) 11f else radius * 1.2f, on.marks.primary, 1.2f)
    }

    // --- A finger

    private fun under(x: Float, y: Float): List<Int> = (0 until stops).filter { stopBox(it).inset(-theme.px(6)).contains(x, y) }

    override fun touch(touch: Touch): Boolean {
        if (touch.phase == Touch.Phase.Down) grip = under(touch.x, touch.y).lastOrNull { it < current.size } ?: -1
        if (touch.phase != Touch.Phase.Drag || grip !in current.indices || !touch.across) return false
        if (!takeDial(grip)) return true
        fingerHas()
        val bar = bar
        move(grip, ((touch.x - bar.x - handle) / max(1f, bar.w - 2 * handle) * 100).roundToInt() / 100f)
        return true
    }

    // One that is held already shows its colour
    override fun tapped(x: Float, y: Float) {
        if (!usable) return
        val all = under(x, y)
        val on = all.find { it == focusedStop } ?: all.lastOrNull()
        when (on) {
            null -> stage?.tappedBeside()
            current.size -> stage?.go(this, on, false) { activate(on) }
            // Without a dial there is nothing that the first tap could wait for
            else -> if (stage?.withoutDial == true) stage?.go(this, on, true) { edit(on) } else if (holding && stage?.focusedStop == on) stage?.press() else stage?.focus(this, on, true)
        }
    }

    private companion object {
        const val ADD = "-add"
        const val REMOVE = "-remove"
        const val COLORS = "-colors"
        const val IS = "-is"

        // No colour has this name
        const val PLUS = 0
    }
}
