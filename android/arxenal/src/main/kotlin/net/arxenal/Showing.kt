package net.arxenal

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.dp
import net.arxenal.math.Letters
import net.arxenal.math.Qr
import net.arxenal.math.QrCode
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

private val Theme.head: Float get() = high(Sizes.sliderHead, text.cap * 1.8f)

// Below the capitals of the last line, for letters that hang down
private val Theme.belowLetters: Float get() = if (tiny) 1f else small.cap * 0.4f

private fun Theme.lineOf(face: Face): Float = if (tiny) face.cap + 1 else face.line

// The box that lines are in, and the ground that it gives them
private fun Pen.linesCard(card: Box, radius: Float, behind: Color): Pair<Ground, Color> {
    val look = cardLook(theme, behind).copy(deep = false)
    box(card, radius, look)
    return theme.on(if (look.filled) look.fill else behind) to look.ink
}

// Which part of more lines than fit is in view
private fun Pen.scrolled(card: Box, pad: Float, from: Int, rows: Int, all: Int, color: Color) {
    if (all <= rows) return
    val tiny = theme.tiny
    val thick = if (tiny) 1f else theme.px(4)
    val room = card.h - 2 * pad
    val part = max(if (tiny) 3f else theme.px(16), room * rows / all)
    rect(Box(card.right - if (tiny) 2f else theme.px(9), card.y + pad + (room - part) * from / (all - rows), thick, part), thick / 2, color)
}

// --- QR code ----------------------------------------------------------------------------------------------------------

/**
 * What an app can do with an [ArxQrCode] after it was made. It says that it is one, and never what is in it, as that may be a
 * password.
 */
@Stable
public class ArxQrCodeState : ComponentState<ArxQrCodeOptions>(ArxQrCodeOptions()), ArxReads {
    private var text by mutableStateOf("")

    /** The code, or null if the text is too long for one. */
    public val code: QrCode? by derivedStateOf { Qr.encode(text, options.level) }

    /** Whether there is a code. */
    public val fits: Boolean get() = code != null

    /** Another one. False if it is too long: then it says that, and shows no code. */
    public fun setText(text: String): Boolean {
        this.text = text
        return fits
    }

    override val name: String get() = "qr_code"

    override fun labelOf(options: ArxQrCodeOptions): String = options.label

    override fun accept(last: ArxQrCodeOptions?, now: ArxQrCodeOptions) {
        if (last?.text != now.text) text = now.text
    }

    override val reads: String get() = joined(label, if (fits) word(Word.QrCode) else because("too_long").words)

    override fun voice(): Voice = Voice(reads, Part.Image)

    private val side: Float
        get() = if (options.size > 0.dp) options.size.value else if (theme.tiny) min(62f, theme.metrics.high - 2) else theme.px(240)

    override fun measure(width: Float?): Extent {
        val t = theme
        return Extent(side, side + if (label.isEmpty() || t.tiny) 0f else t.px(18) + t.small.cap + t.belowLetters)
    }

    // Dark on light in every skin, as many readers need it so
    override fun paint(pen: Pen) {
        val t = theme
        val side = side
        pen.rect(Box(0f, 0f, side, side), if (t.tiny) 0f else min(t.cardRadius, side / 16), Color.White)
        val code = code
        if (code == null) {
            pen.text(t.small, because("too_long").words, Box(4f, 0f, side - 8, side), Align.Center, Color.Black)
        } else {
            pen.dots(code, side)
        }
        if (tall > side) pen.text(t.small, label, Box(0f, side + t.px(18), side, t.small.cap), Align.Center, t.on(behind).muted)
    }
}

// --- Log --------------------------------------------------------------------------------------------------------------

/**
 * What an app can do with an [ArxLogView] after it was made. The newest line is in view until somebody scrolls up. Then what is in
 * view stays, and it says how many are new below. Its lines are numbered as they come, and keep that when the oldest go.
 */
@Stable
public class ArxLogViewState : LogState<ArxLogViewOptions>(ArxLogViewOptions()) {
    /** One more line. If the last one was in view this one is, and otherwise it counts as new. */
    public fun add(line: String): Unit = arrive(listOf(line), most)

    override val name: String get() = "log_view"
    override val rows: Int get() = max(1, options.rows)
    override val keeps: Int get() = options.most
    override val wantedId: String get() = idOr(options.id, options.label, "log")
    override val width: Width get() = options.width

    override fun labelOf(options: ArxLogViewOptions): String = options.label

    override fun linesOf(options: ArxLogViewOptions): List<String> = options.lines
}

/** What everything has that shows lines as they come. */
@Stable
public abstract class LogState<O : Any> internal constructor(initial: O) : ComponentState<O>(initial) {
    private var all by mutableStateOf(emptyList<String>())

    // Lines that were dropped
    private var gone by mutableIntStateOf(0)

    // The last one in view, while it doesn't follow, and how many arrived since. -1: it follows
    private var bottom by mutableIntStateOf(0)
    private var fresh by mutableIntStateOf(-1)
    private var grip = 0

    /** The lines that it has. */
    public val lines: List<String> get() = all

    /** How many lines there are. */
    public val count: Int get() = all.size

    /** Whether the last line is in view, so that new ones will be. */
    public val follows: Boolean get() = fresh < 0

    /** How many arrived below since somebody scrolled up. */
    public val unseen: Int get() = max(0, fresh)

    internal abstract val rows: Int
    internal abstract val keeps: Int
    internal val most: Int get() = max(rows, keeps)

    internal abstract fun linesOf(options: O): List<String>
    private val last: Int get() = if (follows) count - 1 else bottom

    // More of them, after which only so many are kept
    internal fun arrive(lines: List<String>, keeps: Int) {
        if (!follows) fresh += lines.size
        all = all + lines
        val over = max(0, count - keeps)
        all = all.drop(over)
        gone += over
        bottom = max(min(rows, count) - 1, bottom - over) // What is in view stays, until it is what goes
        changed()
    }

    /** Takes all lines away. */
    public fun clear() {
        gone += count
        all = emptyList()
        toEnd()
    }

    /** Goes to the last line, and follows again. */
    public fun toEnd() {
        fresh = -1
        changed()
    }

    private fun show(line: Int) {
        val to = line.coerceIn(min(rows, count) - 1, max(0, count - 1))
        if (count == 0 || to == last) return
        if (to >= count - 1) return toEnd()
        fresh = if (follows) 0 else min(fresh, count - 1 - to) // Those that came into view aren't new any more
        bottom = to
        changed()
    }

    override val stops: Int get() = 1
    override val holds: Boolean get() = true
    override val ownName: String get() = label.ifEmpty { word(Word.Log) }

    // An app may keep the lines itself, and say all of them each time. Then those that it had already are the same ones
    override fun accept(last: O?, now: O) {
        val now = linesOf(now)
        val before = if (last != null) linesOf(last) else if (restored) all else emptyList()
        if (last != null && before == now) return keep(now)
        val dropped = before.indices.firstOrNull { from ->
            before.size - from <= now.size && before.subList(from, before.size) == now.subList(0, before.size - from)
        }
        if (last == null && restored && dropped == null) return // They were added one by one
        if (dropped == null) {
            clear()
            arrive(now, most)
        } else {
            arrive(now.drop(before.size - dropped), min(most, max(now.size, count - dropped)))
        }
    }

    // It keeps another number of the same lines: the first ones go, or come back, as far as the app still says them
    private fun keep(said: List<String>) {
        if (count > most) return arrive(emptyList(), most)
        val more = said.takeLast(most)
        if (more.size <= count || more.takeLast(count) != all) return
        gone = max(0, gone - (more.size - count))
        bottom += more.size - count
        all = more
        changed()
    }

    override fun save(): Any? = arrayListOf(ArrayList(all), gone, bottom, fresh)

    override fun restore(saved: Any) {
        val (lines, gone, bottom, fresh) = (saved as? List<*>)?.takeIf { it.size == 4 } ?: return
        all = (lines as? List<*>)?.filterIsInstance<String>() ?: return
        this.gone = gone as? Int ?: 0
        this.bottom = bottom as? Int ?: 0
        this.fresh = fresh as? Int ?: -1
    }

    override fun turned(steps: Int): Unit = show(last.plus(steps, count - 1))

    private fun idOf(line: Int) = "line-${gone + line + 1}"

    private val badge: String get() = word(Word.NNew, "$unseen")

    override fun describe(): List<Affordance> {
        val from = max(0, last - Registry.WINDOW + 1)
        val until = min(count, from + Registry.WINDOW)
        val list = about(Kind.List).copy(
            items = (from until until).map { Item(idOf(it), all[it]) },
            itemsStart = from,
            total = count,
            focused = last,
        )
        return listOf(if (unseen > 0) list.copy(label = word(Word.LabelAndValue, called, badge)) else list)
    }

    override fun perform(id: String, operation: Operation): Outcome {
        when (operation) {
            is Operation.Move -> if (count == 0) return Outcome.NoEffect else turned(operation.by)
            is Operation.Focus -> if (operation.index in all.indices) show(operation.index) else return Outcome.BadArguments
            is Operation.Select -> {
                if (count == 0) return Outcome.NoEffect
                if (operation.option.isEmpty()) return Outcome.Done
                val to = all.indices.firstOrNull { idOf(it) == operation.option } ?: return Outcome.UnknownOption
                show(to)
            }
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }

    override fun voice(): Voice = Voice(
        called,
        state = if (count == 0) word(Word.NoPoints) else if (unseen > 0) badge else null,
        range = if (count > rows) Affordance("", kind = Kind.Range, value = last.toFloat(), min = rows - 1f, max = count - 1f) else null,
        enabled = enabled,
        put = { show(it.roundToInt()) },
    )

    private val first: Int get() = max(0, last - rows + 1)

    override fun voices(): List<Voice> = buildList {
        if (count > 0) for (i in first..last) add(Voice(all[i], box = { Box(0f, head + pad + (i - first) * each, wide, each) }))
        if (unseen > 0) add(Voice(badge, Part.Button, enabled = enabled, press = ::toEnd, box = ::badgeBox))
    }

    private val head: Float get() = if (label.isEmpty()) 0f else theme.head
    private val pad: Float get() = theme.px(Sizes.linesPad)
    private val each: Float get() = theme.lineOf(theme.small)

    override fun measure(width: Float?): Extent =
        Extent(width ?: theme.metrics.column.value, head + 2 * pad + (rows - 1) * each + theme.small.cap)

    override fun stopBox(stop: Int): Box = Box(0f, head, wide, tall - head)

    override fun stopRadius(stop: Int): Float = min(theme.cardRadius, (tall - head) / 2)

    // Over the lower end of the lines, where they are least likely to have words
    private fun badgeBox(): Box {
        val t = theme
        val high = t.small.cap + if (t.tiny) 2f else t.px(18)
        val room = t.small.width(badge) + if (t.tiny) 6f else t.px(52)
        return Box(wide - room - if (t.tiny) 1f else t.px(12), tall - high - if (t.tiny) 1f else t.px(10), room, high)
    }

    override fun paint(pen: Pen) {
        val t = theme
        if (head > 0) pen.text(t.body, label, Box(0f, 0f, wide, head), Align.Left, t.on(behind).text)
        val card = stopBox(0)
        val (on, ink) = pen.linesCard(card, stopRadius(0), behind)
        if (count == 0) return pen.text(t.small, word(Word.NoPoints), card, Align.Center, on.muted)
        for (i in first..last) {
            val line = Box(pad, card.y + pad + (i - first) * each, card.w - 2 * pad, t.small.cap)
            pen.text(t.small, all[i], line, Align.Left, if (i == count - 1) ink else on.muted)
        }
        if (unseen == 0) return
        val look = controlLook(t, Variant.Solid, Tone.Primary, Now(), on.color).copy(deep = false, shines = false)
        val box = badgeBox()
        pen.box(box, t.controlRadius(box.h), look)
        val size = if (t.tiny) 0f else t.icon(Size.Small) * 0.8f
        if (size > 0) pen.icon(Icons.chevronDown, box.x + t.px(18), box.cy, size, look.ink, 1.3f)
        pen.text(t.small, badge, box.copy(x = box.x + size, w = box.w - size), Align.Center, look.ink)
    }

    override fun touch(touch: Touch): Boolean {
        if (touch.phase == Touch.Phase.Down) grip = last
        if (touch.phase != Touch.Phase.Drag || !touch.along) return false
        val before = last
        show(grip - (touch.dy / max(1f, each)).toInt())
        return touch.dragging || last != before || last != grip // At its end the page under it goes on
    }

    override fun tapped(x: Float, y: Float) {
        if (!usable) return
        reach(0) { if (unseen > 0 && badgeBox().inset(-theme.px(10)).contains(x, y)) toEnd() }
    }
}

// --- Names with their values ------------------------------------------------------------------------------------------

/** One name and what stands across from it, in an [ArxKeyValues]. */
@Immutable
public data class KeyValue(
    /** The name. */
    val label: String = "",
    /** What stands across from it. Nothing is read out as not set. */
    val value: String = "",
    /** Its id, for [ArxKeyValuesState.setValue]. Made from the label if left out. */
    val id: String = "",
)

/** What an app can do with an [ArxKeyValues] after it was made. */
@Stable
public class ArxKeyValuesState : ComponentState<ArxKeyValuesOptions>(ArxKeyValuesOptions()), ArxReads {
    private var all by mutableStateOf(emptyList<KeyValue>())

    // The lines of a value that is below its name
    private var below = emptyList<List<String>>()

    /** The rows, with the ids that were made. */
    public val rows: List<KeyValue> get() = all

    /** Changes all rows. */
    public fun setRows(rows: List<KeyValue>) {
        val ids = unique(rows.map { it.id.ifEmpty { idOf(it.label) } })
        all = rows.mapIndexed { i, one -> one.copy(id = ids[i]) }
    }

    /** Changes the value of one row, by its id. False if there is none with that. */
    public fun setValue(id: String, value: String): Boolean {
        if (all.none { it.id == id }) return false
        all = all.map { if (it.id == id) it.copy(value = value) else it }
        return true
    }

    override val name: String get() = "key_values"
    override val width: Width get() = options.width

    override fun labelOf(options: ArxKeyValuesOptions): String = options.title

    override fun accept(last: ArxKeyValuesOptions?, now: ArxKeyValuesOptions) {
        if (last?.rows != now.rows) setRows(now.rows)
    }

    private fun said(one: KeyValue) =
        if (one.label.isEmpty()) one.value else word(Word.LabelAndValue, one.label, one.value.ifEmpty { word(Word.NotSet) })

    override val reads: String get() = sentences(listOf(label) + all.map(::said))

    // Row by row, so that nobody has to hear all of them for the last
    override fun voice(): Voice? = if (label.isEmpty()) null else Voice(label, heading = true)

    override fun voices(): List<Voice> = all.mapIndexed { i, one ->
        Voice(said(one), box = { Box(0f, top(i), wide, high(i) + gap) })
    }

    private val gap: Float get() = if (theme.tiny) 4f else theme.px(22)
    private val head: Float get() = if (label.isEmpty()) 0f else theme.body.cap + gap
    private val between: Float get() = if (theme.tiny) 3f else theme.px(12)

    private fun high(row: Int): Float =
        theme.small.cap + below.getOrNull(row).orEmpty().let { if (it.isEmpty()) 0f else between + theme.small.height(it.size) }

    private fun top(row: Int): Float = 1 + head + (0 until row).fold(0f) { all, i -> all + high(i) + gap }

    override fun measure(width: Float?): Extent {
        val t = theme
        val wide = width ?: t.metrics.column.value
        val face = t.small
        // One that has no room beside its name goes below it
        below = all.map { one ->
            if (face.width(one.label) + face.width(one.value) + t.wordsGap + 2 > wide) face.wrap(one.value, wide, 20, true) else emptyList()
        }
        return Extent(wide, top(all.size) - (if (all.isEmpty()) 0f else gap) + t.belowLetters)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val on = t.on(behind)
        val face = t.small
        if (head > 0) pen.text(t.body, label, Box(0f, 1f, wide, t.body.cap), Align.Left, on.text)
        all.forEachIndexed { i, one ->
            val y = top(i)
            if (i > 0 && !t.tiny) pen.rect(Box(0f, y - gap / 2, wide, 1f), 0f, on.dividingLine)
            pen.text(face, one.label, Box(0f, y, wide, face.cap), Align.Left, on.muted)
            val lines = below.getOrNull(i).orEmpty()
            if (lines.isEmpty()) {
                pen.text(face, one.value, Box(0f, y, wide, face.cap), Align.Right, on.text)
            } else {
                pen.lines(face, lines, Box(0f, y + face.cap + between, wide, face.cap), Align.Left, on.text)
            }
        }
    }
}

// --- Code -------------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxCodeBlock] after it was made. */
@Stable
public class ArxCodeBlockState : ComponentState<ArxCodeBlockOptions>(ArxCodeBlockOptions()), ArxReads {
    // 0: it goes on from the row before
    private class Row(val number: Int, val text: String)

    private var code by mutableStateOf("")
    private var from by mutableIntStateOf(0)
    private var laid = emptyList<Row>()
    private var grip = 0

    /** Changes the text, and shows it from its beginning. */
    public fun setText(text: String) {
        code = text
        from = 0
    }

    override val name: String get() = "code_block"
    override val wantedId: String get() = idOr(options.id, options.label, "code")
    override val width: Width get() = options.width
    override val stops: Int get() = if (options.rows > 0) 1 else 0
    override val holds: Boolean get() = true

    override fun labelOf(options: ArxCodeBlockOptions): String = options.label

    override fun accept(last: ArxCodeBlockOptions?, now: ArxCodeBlockOptions) {
        if (last == null) code = now.text else if (last.text != now.text) setText(now.text)
    }

    override fun save(): Any? = from

    override fun restore(saved: Any) {
        from = saved as? Int ?: return
    }

    override val reads: String get() = sentences(label, code)

    override fun voice(): Voice = Voice(
        reads,
        range = if (last > 0) Affordance("", kind = Kind.Range, value = from.toFloat(), max = last.toFloat()) else null,
        enabled = enabled,
        put = if (last > 0) ({ from = it.roundToInt().coerceIn(0, last) }) else null,
    )

    private val shown: Int get() = if (options.rows > 0) options.rows else laid.size
    private val last: Int get() = if (options.rows > 0) max(0, laid.size - options.rows) else 0

    override fun turned(steps: Int) {
        from = from.plus(steps, last)
    }

    private val head: Float get() = if (label.isEmpty()) 0f else theme.head
    private val pad: Float get() = theme.px(Sizes.linesPad)
    private val each: Float get() = theme.lineOf(theme.mono)
    private val letter: Float get() = max(1f, theme.mono.width("0"))
    private val digits: Int get() = if (options.numbers) "${laid.maxOfOrNull { it.number } ?: 0}".length + 1 else 0

    override fun measure(width: Float?): Extent {
        val wide = width ?: theme.metrics.column.value
        val given = code.replace("\t", "  ").split('\n')
        val numbers = if (options.numbers) "${given.size}".length + 1 else 0
        // A line that is too long goes on in the next row
        val fit = max(4, ((wide - 2 * pad) / letter).toInt() - numbers)
        laid = given.flatMapIndexed { i, line ->
            val count = Letters.count(line)
            if (count <= fit) return@flatMapIndexed listOf(Row(i + 1, line))
            Letters.all(line).chunked(fit).mapIndexed { row, letters -> Row(if (row == 0) i + 1 else 0, letters.joinToString("")) }
        }
        if (from > last) from = last
        return Extent(wide, head + 2 * pad + (max(1, shown) - 1) * each + theme.mono.cap)
    }

    override fun stopBox(stop: Int): Box = Box(0f, head, wide, tall - head)

    override fun stopRadius(stop: Int): Float = min(theme.cardRadius, (tall - head) / 2)

    override val isTouched: Boolean get() = true

    override fun takesTouch(x: Float, y: Float): Boolean = last > 0

    override fun touch(touch: Touch): Boolean {
        if (touch.phase == Touch.Phase.Down) grip = from
        if (touch.phase != Touch.Phase.Drag || !touch.along) return false
        val before = from
        from = (grip - (touch.dy / max(1f, each)).toInt()).coerceIn(0, last)
        return touch.dragging || from != before || from != grip
    }

    override fun paint(pen: Pen) {
        val t = theme
        if (head > 0) pen.text(t.body, label, Box(0f, 0f, wide, head), Align.Left, t.on(behind).text)
        val card = stopBox(0)
        val (on, ink) = pen.linesCard(card, stopRadius(0), behind)
        val left = pad + digits * letter
        laid.drop(from).take(shown).forEachIndexed { i, row ->
            val y = card.y + pad + i * each
            if (digits > 0 && row.number > 0) {
                pen.text(t.mono, "${row.number}", Box(pad, y, (digits - 1) * letter, t.mono.cap), Align.Right, on.muted)
            }
            pen.text(t.mono, row.text, Box(left, y, wide - left, t.mono.cap), Align.Left, ink)
        }
        pen.scrolled(card, pad, from, shown, laid.size, on.marks.primary)
    }
}

// --- Several badges ---------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxBadgeRow] after it was made. */
@Stable
public class ArxBadgeRowState : ComponentState<ArxBadgeRowOptions>(ArxBadgeRowOptions()), ArxReads {
    private var all by mutableStateOf(emptyList<ArxBadgeOptions>())
    private var places = emptyList<Box>()

    /** Changes the badges. */
    public fun setBadges(badges: List<ArxBadgeOptions>) {
        all = badges.toList()
    }

    override val name: String get() = "badge_row"
    override val width: Width get() = options.width

    override fun labelOf(options: ArxBadgeRowOptions): String = options.label

    override fun accept(last: ArxBadgeRowOptions?, now: ArxBadgeRowOptions) {
        if (last?.badges != now.badges) all = now.badges
    }

    // All of them, also those that aren't shown
    override val reads: String
        get() = joined(all.map { it.text }).let { if (label.isEmpty() || it.isEmpty()) it else word(Word.LabelAndValue, label, it) }

    override fun voice(): Voice? = reads.let { if (it.isEmpty()) null else Voice(it) }

    private val shown: List<ArxBadgeOptions>
        get() = if (options.most <= 0 || all.size <= options.most) all else {
            all.take(options.most) + ArxBadgeOptions(word(Word.NMore, "${all.size - options.most}"), Tone.Neutral, Variant.Soft)
        }

    override fun measure(width: Float?): Extent {
        val t = theme
        val gap = if (t.tiny) 2f else t.px(10)
        val high = t.badgeSize("0").h
        val most = width ?: t.metrics.column.value
        val rows = mutableListOf(mutableListOf<Extent>())
        fun wide(row: List<Extent>) = row.fold(-gap) { sum, one -> sum + one.w + gap }
        for (one in shown) {
            val size = t.badgeSize(one.text).let { it.copy(w = min(it.w, most)) }
            if (rows.last().isNotEmpty() && wide(rows.last()) + gap + size.w > most) rows += mutableListOf<Extent>()
            rows.last() += size
        }
        places = rows.flatMapIndexed { i, row ->
            val spare = if (width == null) 0f else most - wide(row)
            var x = spare * options.align.ordinal / 2
            row.map { size -> Box(x, i * (high + gap) + (high - size.h) / 2, size.w, size.h).also { x += size.w + gap } }
        }
        return Extent(width ?: max(1f, rows.maxOf(::wide)), rows.size * (high + gap) - gap)
    }

    override fun paint(pen: Pen) {
        shown.zip(places).forEach { (one, box) -> pen.badge(box, one, behind) }
    }
}

// --- Steps with a bar -------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxStepProgress] after it was made. */
@Stable
public class ArxStepProgressState : ComponentState<ArxStepProgressOptions>(ArxStepProgressOptions()), ArxReads {
    private var at by mutableIntStateOf(0)
    private var share by mutableFloatStateOf(0f)

    // In steps
    private val way = Tween(this, 0f)

    /** The index of the step that is being done. As many as there are: all of them are done. */
    public val step: Int get() = at

    /** Goes to another step, and says how far along that is, from 0 to 1. */
    public fun set(step: Int, value: Float = 0f) {
        at = step.coerceIn(0, options.steps.size)
        share = if (value.isFinite() && at < options.steps.size) value.coerceIn(0f, 1f) else 0f
        way.go(at + share, theme.normal)
    }

    override val name: String get() = "step_progress"
    override val wantedId: String get() = "step-progress"
    override val width: Width get() = options.width

    override fun accept(last: ArxStepProgressOptions?, now: ArxStepProgressOptions) {
        if (last == null || last.step != now.step || last.value != now.value) set(now.step, now.value)
        if (last == null) way.jump(at + share)
    }

    private val over: Boolean get() = at >= options.steps.size
    private val stepWords: String get() = word(Word.StepOf, "${at + 1}", "${options.steps.size}")

    override val reads: String
        get() = when {
            options.steps.isEmpty() -> ""
            over -> word(Word.AllDone)
            else -> joined(stepWords, options.steps[at], if (share > 0) numberText(share * 100, 1f, "%") else "")
        }

    override fun voice(): Voice? = reads.let { if (it.isEmpty()) null else Voice(it) }

    override fun measure(width: Float?): Extent =
        Extent(width ?: theme.metrics.column.value, theme.head + if (theme.tiny) 6f else theme.px(20))

    override fun paint(pen: Pen) {
        val t = theme
        val on = t.on(behind)
        val names = options.steps
        if (names.isEmpty()) return
        val head = t.head
        val right = if (over) "" else if (t.tiny) "${at + 1}/${names.size}" else stepWords
        val room = t.small.width(right) + 1
        pen.text(t.small, right, Box(wide - room, 0f, room, head), Align.Right, on.muted)
        val name = if (over) word(Word.AllDone) else names[at]
        pen.text(t.body, name, Box(0f, 0f, wide - room - t.metrics.gap, head), Align.Left, on.text)
        val high = t.px(Sizes.stepProgressHeight)
        val gap = t.px(Sizes.stepProgressGap)
        val each = (wide + gap) / names.size
        for (i in names.indices) {
            val box = Box(each * i, head + (tall - head - high) / 2, max(high + 1, each - gap), high)
            pen.track(box, 0f, (way.now - i).coerceIn(0f, 1f), on.marks[if (over) Tone.Success else options.tone])
        }
    }
}
