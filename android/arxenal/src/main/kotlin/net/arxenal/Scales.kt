package net.arxenal

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.unit.Constraints
import net.arxenal.math.Mode
import net.arxenal.math.Music
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * What an app can do with an [ArxScaleChooser] after it was made: a root and a mode on two wheels. [notes] is what `highlight` of an [ArxKeys] and an [ArxPianoRoll]
 * takes.
 */
@Stable
public class ArxScaleChooserState(root: Int = 0, mode: String = "major") : ComponentState<ArxScaleChooserOptions>(ArxScaleChooserOptions()), ArxValueState, ArxReads {
    private var root0 by mutableIntStateOf(root)
    private var mode0 by mutableStateOf(mode)
    private val roots = ArxWheelState()
    private val modes = ArxWheelState()

    /** The root, from 0, which is C, to 11. */
    public val root: Int get() = root0.coerceIn(0, 11)

    /** The id of the mode. */
    public val mode: String get() = known[modeAt].id

    // Those to choose from
    private val known: List<Mode> get() = Mode.entries.filter { options.modes.isEmpty() || it.id in options.modes }.ifEmpty { listOf(Mode.Major) }
    private val modeAt: Int get() = max(0, known.indexOfFirst { it.id == mode0 })

    /** Another one. False, and nothing changed, if it isn't one to choose. Doesn't call back. */
    public fun set(root: Int, mode: String): Boolean {
        if (root !in 0..11 || known.none { it.id == mode }) return false
        if (root == this.root && mode == this.mode) return true
        root0 = root
        mode0 = mode
        roots.choose(root)
        modes.choose(modeAt)
        changed()
        return true
    }

    /** The notes that it has, from 0 to 11. */
    public val notes: List<Int> get() = known[modeAt].on(root)

    /** Such as `C# harmonic_minor`: the same in every language. */
    public val value: String get() = "${Music.pitchOf(root, options.flats)} $mode"

    override val name: String get() = "scale_chooser"
    override val wantedId: String get() = idOr(options.id, options.label, "scale")
    override val width: Width get() = options.width
    override val ownName: String get() = label.ifEmpty { word(Word.ScaleChooser) }
    override val isTogether: Boolean get() = true
    override val idEnds: List<String> get() = listOf(ROOT, MODE)
    override val parts: List<Component> get() = listOf(roots, modes)

    override fun labelOf(options: ArxScaleChooserOptions): String = options.label

    override fun accept(last: ArxScaleChooserOptions?, now: ArxScaleChooserOptions): Unit = dress()

    override fun named(): Unit = dress()

    override fun sayingOf(options: ArxScaleChooserOptions): Any? = options.root to options.mode

    override fun assign(now: ArxScaleChooserOptions, first: Boolean) {
        val mode = if (known.any { it.id == now.mode }) now.mode else known[0].id
        set(now.root.coerceIn(0, 11), mode)
    }

    override fun save(): Any? = arrayListOf(root, mode)

    override fun restore(saved: Any) {
        val (root, mode) = saved as? List<*> ?: return
        root0 = root as? Int ?: return
        mode0 = mode as? String ?: return
    }

    // What a person did
    private fun put(root: Int, mode: String) {
        if (root == this.root && mode == this.mode) return
        byPerson = true
        val isSet = set(root, mode)
        byPerson = false
        if (isSet) options.onChange?.takeUnless { isGone }?.invoke(root, mode)
    }

    // --- When they are done with it: the focus leaves both of its wheels

    private val visit = Visit()
    private var byPerson = false

    override fun changed() {
        super<ComponentState>.changed()
        visit.become(value, byPerson)
    }

    override fun cameTo(): Unit = visit.at(value)

    override fun goneFrom(): Boolean {
        if (!usable || !visit.isOther) return false
        var told = true // What the app says of the last turn may be a no, and that is waited for
        onceAnswered { told = usable && visit.isOther && sayDone() }
        return told
    }

    private fun sayDone(): Boolean {
        visit.at(value)
        return options.onDone?.takeUnless { isGone }?.invoke(root, mode) != null
    }

    // --- Its wheels

    private val rootTold = { index: Int -> put(index, this.mode) }
    private val modeTold = { index: Int -> known.getOrNull(index)?.let { put(this.root, it.id) } ?: Unit }

    private fun dress() {
        if (id.isEmpty()) return
        val known = known
        roots.take(
            ArxWheelOptions(
                label = word(Word.LabelAndPart, called, word(Word.PartRoot)),
                id = id + ROOT,
                items = List(ROOTS.size) { pitchWord(it, options.flats) },
                chosen = root,
                rows = options.rows,
                loops = true,
                width = Width.Fill,
                onChange = rootTold,
                ids = ROOTS,
            ),
        )
        modes.take(
            ArxWheelOptions(
                label = word(Word.LabelAndPart, called, word(Word.PartMode)),
                id = id + MODE,
                items = known.map(::nameOf),
                chosen = modeAt,
                rows = options.rows,
                width = Width.Fill,
                onChange = modeTold,
                // Not from its name, as that is another one in each language
                ids = known.map { it.id.replace('_', '-') },
            ),
        )
    }

    private fun nameOf(mode: Mode) = wordNamed("mode_${mode.id}") ?: mode.id

    override fun reachChanged() {
        for (wheel in listOf(roots, modes)) {
            wheel.whyDisabled = whyDisabled
            wheel.enabled = enabled
        }
    }

    // --- To others: the whole is an action that takes both at once, such as "C# harmonic_minor"

    override fun describe(): List<Affordance> = listOf(about(Kind.Action).copy(label = word(Word.LabelAndValue, called, value)))

    override fun perform(id: String, operation: Operation): Outcome {
        val text = when (operation) {
            is Operation.Set -> operation.option
            is Operation.Invoke -> operation.option.ifEmpty {
                stage?.turnTo(roots)
                return Outcome.Done
            }
            else -> return Outcome.Unsupported
        }
        val root = Music.parseRoot(text.substringBefore(' ', ""))
        val mode = text.substringAfter(' ')
        if (root == null || known.none { it.id == mode }) return Outcome.BadArguments
        put(root, mode)
        onceAnswered { if (this.root == root && this.mode == mode) sayDone() } // Somebody gave both at once, also if it is so already. Another one is what the app answered
        return Outcome.Done
    }

    override fun voice(): Voice = Voice(reads)

    /** What is chosen and which notes that has, from the root on, in words. */
    override val reads: String
        get() {
            val notes = known[modeAt].notes.map { pitchWord(root + it, options.flats) }
            return word(Word.LabelAndValue, called, joined(word(Word.NameAndValue, pitchWord(root, options.flats), nameOf(known[modeAt])), joined(notes)))
        }

    // --- How it looks

    private val head: Float get() = if (label.isEmpty()) 0f else theme.titleHigh + if (theme.tiny) 0f else theme.px(10)
    private val high: Float get() = max(1, options.rows) * theme.wheelPitch
    private val keys: Float get() = theme.px(Sizes.scaleChooserKeys)

    override fun measure(width: Float?): Extent = Extent(width ?: theme.metrics.column.value, head + high + (if (theme.tiny) 2f else theme.px(14)) + keys)

    override fun contentBox(width: Float): Box = Box(0f, head, if (this.width == Width.Natural) min(width, theme.metrics.column.value) else width, high)

    override fun paint(pen: Pen) {
        if (label.isNotEmpty()) pen.title(label, "", wide, behind)
        pen.scale(Box(0f, tall - keys, wide, keys), notes, root, behind)
    }

    @Composable
    override fun Present(options: ArxScaleChooserOptions, modifier: Modifier, reach: Reach, values: Values, content: (@Composable () -> Unit)?) {
        super.Present(options, modifier, reach, values) { Wheels() }
    }

    @Composable
    private fun Wheels() {
        Layout(content = { parts.forEach { Place(it) } }) { measurables, constraints ->
            val gap = ((if (theme.tiny) 2f else theme.px(8)) * density).roundToInt()
            val left = ((constraints.maxWidth - gap) * ROOT_SHARE).roundToInt()
            val placed = measurables.zip(listOf(left, constraints.maxWidth - gap - left)) { one, width -> one.measure(Constraints.fixedWidth(width)) }
            layout(constraints.maxWidth, placed.maxOfOrNull { it.height } ?: 0) {
                placed.forEachIndexed { i, one -> one.place(if (i == 0) 0 else left + gap, 0) }
            }
        }
    }

    private companion object {
        const val ROOT = "-root"
        const val MODE = "-mode"
        const val ROOT_SHARE = 0.28f
        val ROOTS = listOf("c", "c-sharp", "d", "d-sharp", "e", "f", "f-sharp", "g", "g-sharp", "a", "a-sharp", "b")
    }
}

// Which notes a scale has. Twelve beside each other, as black ones would be too narrow. The root is a bar
internal fun Pen.scale(box: Box, notes: List<Int>, root: Int, behind: Color) {
    val t = theme
    val tiny = t.tiny
    val bit = t.skin.oneBit
    val look = t.on(behind).keys
    for (i in 0 until 12) {
        val one = Box(box.x + box.w * i / 12, box.y, box.w / 12 - if (tiny) 1f else t.px(3), box.h)
        val black = Music.isBlack(i)
        val radius = if (tiny) 0f else t.px(4)
        rect(one, radius, if (bit) Color.White else if (black) look.black else look.white)
        if (black) if (bit) rect(one.inset(1f), 0f, Color.Black) else frame(one, radius, look.line, 1f)
        if (i !in notes) continue
        val dot = if (tiny) 1f else min(t.px(7), one.w / 3)
        val color = if (bit) (if (black) Color.White else Color.Black) else if (black) look.markBlack else look.markWhite
        if (root == i) rect(Box(one.cx - dot, one.cy - 2 * dot, 2 * dot, 4 * dot), 0f, color) else disc(one.cx, one.cy, dot, color)
    }
}
