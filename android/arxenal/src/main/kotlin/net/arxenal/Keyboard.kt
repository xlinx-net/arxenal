package net.arxenal

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role as Part
import net.arxenal.math.KeyCap
import net.arxenal.math.KeyLayout
import net.arxenal.math.KeyPage
import net.arxenal.math.KeyShape
import net.arxenal.math.Keys
import net.arxenal.math.Letters
import kotlin.math.max
import kotlin.math.min
import kotlinx.coroutines.delay

/** What an app can do with an [ArxKeyboard] after it was made. */
@Stable
public class ArxKeyboardState : ComponentState<ArxKeyboardOptions>(ArxKeyboardOptions()) {
    private enum class Shift { Off, Once, Caps }

    private class Placed(val key: KeyCap, val box: Box)

    private var shown by mutableStateOf(KeyPage.Letters)
    private var shift by mutableStateOf(Shift.Off)
    private var placed = emptyList<Placed>()

    /** Its layout. */
    public val layout: KeyLayout get() = options.layout

    /** The page that is shown. */
    public val page: KeyPage get() = if (layout.hasPages) shown else KeyPage.Letters

    /** Whether the next letter is a capital. */
    public val shifted: Boolean get() = shift != Shift.Off

    /** Whether all letters are capitals. */
    public val caps: Boolean get() = shift == Shift.Caps

    override val name: String get() = "keyboard"
    override val wantedId: String get() = idOr(options.id, options.label, "keyboard")
    override val width: Width get() = options.width
    override val goesBeyond: Boolean get() = width == Width.Natural

    // Others know nothing of the keys then, not even that there was one
    override val hushes: Boolean get() = options.secret
    override val tellsStop: Boolean get() = !options.secret

    override fun labelOf(options: ArxKeyboardOptions): String = options.label

    override fun accept(last: ArxKeyboardOptions?, now: ArxKeyboardOptions) {
        if (last?.page != now.page) show(now.page)
    }

    /** Shows a page. The dial stays on the key that turns them. */
    public fun show(page: KeyPage) {
        if (page == shown) return
        shown = page
        changed()
    }

    /** Makes the next letter a capital, or none. */
    public fun setShift(on: Boolean) {
        shift = if (on) Shift.Once else Shift.Off
        changed()
    }

    private val shape: KeyShape
        get() = theme.metrics.run { if (tiny) KeyShape.Tiny else if (round) KeyShape.Round else KeyShape.Wide }

    private val rows: List<List<KeyCap>> get() = Keys.of(layout, page, shape)
    private val keys: List<KeyCap> get() = rows.flatten()

    override val stops: Int get() = keys.size

    // The same letter may be there twice, and is the one that the dial is on as long as nothing changes
    override fun nameOf(stop: Int): Any? = keys.getOrNull(stop)?.id()

    override fun activate(stop: Int) {
        val key = keys.getOrNull(stop) ?: return
        when (key.does) {
            KeyCap.Does.Type -> {
                val letter = typed(key)
                if (shift == Shift.Once) setShift(false)
                options.onKey?.takeUnless { isGone }?.invoke(letter)
            }
            KeyCap.Does.Shift -> { // For one letter, for all, and for none again
                shift = Shift.entries[(shift.ordinal + 1) % Shift.entries.size]
                changed()
            }
            KeyCap.Does.Delete -> options.onKey?.takeUnless { isGone }?.invoke(DELETE)
            KeyCap.Does.Page -> show(page.next)
            KeyCap.Does.Done -> options.onDone?.takeUnless { isGone }?.invoke()
        }
    }

    private fun typed(key: KeyCap) = if (shifted) Letters.upper(key.text) else key.text

    // --- To others

    // Whoever has a real keyboard can use that
    override val takesKeys: Boolean get() = true

    override fun typed(letter: String): Boolean = layout.has(letter).also { if (it) options.onKey?.takeUnless { isGone }?.invoke(letter) }

    override fun erase(): Boolean = true.also { options.onKey?.takeUnless { isGone }?.invoke(DELETE) }

    private fun idsNow() = unique(keys.map { it.id(shifted) })

    private fun called(key: KeyCap) = when (key.does) {
        KeyCap.Does.Type -> if (key.text == " ") word(Word.Space) else typed(key)
        KeyCap.Does.Shift -> word(if (caps) Word.CapitalsOn else if (shifted) Word.ShiftOn else Word.Shift)
        KeyCap.Does.Page -> word(
            when (page.next) {
                KeyPage.Letters -> Word.PageLetters
                KeyPage.Numbers -> Word.PageNumbers
                KeyPage.Signs -> Word.PageSigns
            },
        )
        KeyCap.Does.Delete -> word(Word.Delete)
        KeyCap.Does.Done -> word(Word.Done)
    }

    // What it is called to others
    override val ownName: String get() = label.ifEmpty { word(Word.Keyboard) }

    override fun describe(): List<Affordance> {
        if (options.secret) return emptyList()
        val ids = idsNow()
        return listOf(
            about(Kind.List).copy(
                items = keys.mapIndexed { i, key -> Item(ids[i], called(key)) },
                total = stops,
                focused = focusedStop,
            ),
        )
    }

    // Its keys by their ids, and any letter that it has, on whichever page
    override fun perform(id: String, operation: Operation): Outcome {
        val now = max(0, focusedStop)
        when (operation) {
            is Operation.Move -> goTo(now.plus(operation.by, stops - 1))
            is Operation.Focus -> if (operation.index in 0 until stops) goTo(operation.index) else return Outcome.BadArguments
            is Operation.Select -> {
                // Without an option it is the one that has the focus. A key that nobody named isn't typed.
                val at = if (operation.option.isEmpty()) focusedStop else idsNow().indexOf(operation.option)
                when {
                    at >= 0 -> activate(at)
                    layout.has(operation.option) -> options.onKey?.takeUnless { isGone }?.invoke(operation.option)
                    else -> return Outcome.UnknownOption
                }
            }
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }

    private fun goTo(stop: Int) {
        stage?.turnTo(this, stop)
        changed()
    }

    override fun voice(): Voice? = null

    override fun voices(): List<Voice> = keys.mapIndexed { i, key ->
        Voice(called(key), Part.Button, enabled = enabled, press = { reach(i) }, box = { stopBox(i) })
    }

    // --- How it looks

    private val high: Float get() = theme.px(if (theme.round) Sizes.keyboardKeyHeightRound else Sizes.keyboardKeyHeight)
    private val gap: Float get() = theme.px(Sizes.keyboardGap)

    override fun measure(width: Float?): Extent {
        val m = theme.metrics
        val wide = width ?: if (m.tiny) m.wide - 2 else if (m.round) theme.px(Sizes.keyboardWidthRound) else min(m.column.value, theme.px(Sizes.keyboardWidthAtMost))
        val all = rows
        val each = min((wide + gap) / Keys.across(layout, shape), theme.px(100) + gap)
        placed = all.flatMapIndexed { i, row ->
            val keys = row.fold(0f) { sum, key -> sum + key.width }
            // The last row is where a round screen gets narrower
            val unit = if (i == all.lastIndex && m.round) min(each, wide * 0.78f / keys) else each
            var x = (wide + gap - keys * unit) / 2
            row.map { key -> Placed(key, Box(x, i * (high + gap), key.width * unit - gap, high)).also { x += key.width * unit } }
        }
        return Extent(wide, all.size * (high + gap) - gap)
    }

    override fun stopBox(stop: Int): Box = placed.getOrNull(stop)?.box ?: Box.None

    override fun stopRadius(stop: Int): Float = min(theme.controlRadius(high), theme.px(16))

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val lines = t.skin.oneBit
        placed.forEachIndexed { i, one ->
            val key = one.key
            val letter = key.does == KeyCap.Does.Type
            val done = key.does == KeyCap.Does.Done
            val variant = when {
                done || key.does == KeyCap.Does.Shift && shifted -> Variant.Solid
                tiny -> Variant.Ghost
                lines -> Variant.Outline
                else -> if (letter) Variant.Soft else Variant.Ghost
            }
            val now = Now(pressed = pressed && pressedStop == i)
            val look = controlLook(t, variant, if (done) Tone.Primary else Tone.Neutral, now, behind).copy(deep = false)
            val box = pen.box(one.box, stopRadius(i), look)
            val words = when (key.does) {
                KeyCap.Does.Type -> typed(key)
                KeyCap.Does.Page -> word(
                    when (page.next) {
                        KeyPage.Letters -> Word.KeyLetters
                        KeyPage.Numbers -> Word.KeyNumbers
                        KeyPage.Signs -> Word.KeySigns
                    },
                )
                KeyCap.Does.Shift -> if (tiny) "^" else ""
                KeyCap.Does.Delete -> if (tiny) "<" else ""
                KeyCap.Does.Done -> if (tiny) word(Word.KeyDone) else ""
            }
            when {
                key.text == " " -> pen.rect(Box(box.x + box.w / 4, box.cy + box.h / 6, box.w / 2, if (tiny) 1f else t.px(3)), 0f, look.ink)
                words.isNotEmpty() -> pen.text(if (letter) t.body else t.small, words, box, Align.Center, look.ink)
                else -> {
                    val icon = if (done) Icons.check else if (key.does == KeyCap.Does.Delete) Icons.backspace else Icons.chevronUp
                    pen.icon(icon, box.cx, box.cy, t.icon(Size.Small), look.ink)
                }
            }
            if (key.does == KeyCap.Does.Shift && caps) {
                val wide = if (tiny) 7f else t.px(20)
                pen.rect(Box(box.cx - wide / 2, box.bottom - if (tiny) 2f else t.px(8), wide, if (tiny) 1f else t.px(3)), 0f, look.ink)
            }
        }
    }

    public companion object {
        /** What `onKey` is called with for the key that takes a letter away. All others give one letter. */
        public const val DELETE: String = "delete"
    }
}

// What a keyboard in a sheet writes into: a field that is under the sheet
internal interface Typing {
    // As it is shown above the keys
    val typed: String

    // Across from what it is called
    val typedNote: String

    // It can be done with now
    val typedFine: Boolean

    // Others get neither the text nor the keys
    val secret: Boolean get() = false

    // It is dots, and can be shown
    val hides: Boolean get() = secret
    var reveals: Boolean
        get() = true
        set(_) = Unit

    // A letter, or "delete". Returns where the caret is after it.
    fun takeKey(key: String, caret: Int): Int

    // With the caret here it is done without being told
    fun endsAt(caret: Int): Boolean = false

    // All at once, from others
    fun takeTyped(text: String): Boolean

    // The sheet is closed by then
    fun takeDone()
}

internal fun Pen.eye(box: Box, open: Boolean, ink: Color) {
    val size = if (theme.tiny) 9f else theme.icon(Size.Small)
    val half = size * 0.4f
    icon(Icons.eye, box.cx, box.cy, size, ink)
    if (!open) line(box.cx - half, box.cy + half, box.cx + half, box.cy - half, max(1f, theme.stroke), ink)
}

// `called`: what its field is called without a label
internal data class TypedLineOptions(val id: String, val label: String, val called: String = "")

// The text above the keys, with a caret. A press holds the caret, and turning moves it; a tap puts it there.
internal class TypedLineState(private val into: Typing, caret: Int, private val end: () -> Unit) :
    ComponentState<TypedLineOptions>(TypedLineOptions("", "")) {
    private var caret by mutableIntStateOf(caret)
    private var refused by mutableStateOf(false)
    private var dark by mutableStateOf(false)

    override val name = "typed line"
    override val wantedId: String get() = options.id
    override val width: Width get() = if (theme.round) Width.Natural else Width.Fill
    override val stops: Int get() = if (into.hides) 2 else 1
    override val holds: Boolean get() = stage?.let { it.focused !== this || it.focusedStop == 0 } ?: true

    override val hushes: Boolean get() = into.secret
    override val tellsStop: Boolean get() = !into.secret

    override fun labelOf(options: TypedLineOptions): String = options.label

    // As its field, by its label or by what that is
    override val ownName: String get() = label.ifEmpty { options.called }

    // Whoever has a real keyboard can use that
    override val takesKeys: Boolean get() = focusedStop <= 0

    override fun typed(letter: String): Boolean = true.also { key(letter) }

    override fun erase(): Boolean = true.also { key(ArxKeyboardState.DELETE) }

    private val count: Int get() = Letters.count(into.typed)

    fun key(key: String) {
        refused = false
        caret = into.takeKey(key, caret.coerceIn(0, count))
        changed()
        if (into.endsAt(caret)) done()
    }

    fun done() {
        if (!into.typedFine) {
            refused = true // It says why
            return
        }
        end()
        into.takeDone()
    }

    override fun turned(steps: Int) {
        caret = caret.coerceIn(0, count).plus(steps, count)
        changed()
    }

    override fun activate(stop: Int) {
        into.reveals = !into.reveals
    }

    override fun describe(): List<Affordance> =
        if (into.secret) emptyList() else listOf(about(Kind.Action).copy(label = word(Word.LabelAndValue, called, into.typed.ifEmpty { word(Word.NotSet) })))

    override fun perform(id: String, operation: Operation): Outcome {
        val text = when (operation) {
            is Operation.Set -> if (operation.option.isEmpty() && !operation.none) return Outcome.BadArguments else operation.option
            is Operation.Invoke -> {
                if (operation.option.isEmpty() && !operation.none) {
                    stage?.turnTo(this, 0)
                    return Outcome.Done
                }
                operation.option
            }
            else -> return Outcome.Unsupported
        }
        if (!into.takeTyped(text)) return Outcome.BadArguments
        refused = false
        caret = count
        changed()
        return Outcome.Done
    }

    override fun voice(): Voice = 
        Voice(called, state = if (into.typed.isEmpty()) word(Word.NotSet) else if (into.hides) word(Word.Set) else into.typed, live = refused)

    override fun voices(): List<Voice> = if (!into.hides) {
        emptyList()
    } else {
        listOf(Voice(word(if (into.reveals) Word.Hide else Word.Show), Part.Button, press = { reach(1) }, box = { eye }))
    }

    private val head: Float get() = if (theme.tiny) 0f else theme.high(Sizes.keyboardTypedHead, theme.small.cap * 1.6f)
    private val line: Box get() = Box(0f, head, wide, tall - head)
    private val eye: Box get() = line.let { box -> (if (theme.tiny) 12f else theme.px(46)).let { Box(box.right - it, box.y, it, box.h) } }
    private val inside: Box
        get() = line.inset(if (theme.tiny) 3f else theme.px(16), 0f).let { if (into.hides) it.copy(w = eye.x - it.x) else it }

    override fun measure(width: Float?): Extent =
        Extent(width ?: if (theme.tiny) theme.metrics.wide - 4 else theme.px(330), head + theme.px(Sizes.keyboardTypedLine))

    override fun stopBox(stop: Int): Box = if (stop == 1) eye else line

    override fun stopRadius(stop: Int): Float = min(theme.controlRadius(line.h), theme.px(14))

    // Where each letter begins, and the end
    private fun places(text: String) = (0..Letters.count(text)).map { theme.body.width(Letters.first(text, it)) }

    private fun scrolled(at: List<Float>) = (at[caret.coerceIn(0, at.lastIndex)] - inside.w / 2).coerceIn(0f, max(0f, at.last() - inside.w))

    override fun tapped(x: Float, y: Float) {
        if (into.hides && eye.contains(x, y)) {
            stage?.focus(this, 1)
            activate(1)
            return
        }
        if (!line.contains(x, y)) return // Beside it is still the sheet
        val at = places(into.typed)
        val here = x - inside.x + scrolled(at)
        caret = at.zipWithNext().count { (a, b) -> here > (a + b) / 2 }
        changed()
    }

    @Composable
    override fun Present(
        options: TypedLineOptions,
        modifier: Modifier,
        reach: Reach,
        values: Values,
        content: (@Composable () -> Unit)?,
    ) {
        super.Present(options, modifier, reach, values, content)
        // Nothing else goes by this
        val blinks = LocalStage.current.theme.normal > 0
        LaunchedEffect(blinks, caret) {
            dark = false
            while (blinks) {
                delay(BLINK_MS)
                dark = !dark
            }
        }
    }

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val on = t.on(behind)
        if (head > 0) {
            val note = into.typedNote.ifEmpty { if (refused) because("not_valid").words else "" }
            val inset = t.px(if (t.round) 30 else 4)
            val icon = if (refused) t.icon(Size.Small) else 0f
            val room = wide - 2 * inset
            val across = min(t.small.width(note), room - icon)
            val alone = note.isEmpty() && !refused
            val words = if (alone) room else min(t.small.width(label) + 1, room - across - icon)
            pen.text(t.small, label, Box(inset, 0f, words, head), if (alone && t.round) Align.Center else Align.Left, on.muted)
            pen.text(t.small, note, Box(wide - inset - icon - across, 0f, across, head), Align.Right, if (refused) on.words.danger else on.muted)
            if (refused) pen.icon(Icons.warning, wide - inset - icon / 2, head / 2, icon - t.px(4), on.words.danger)
        }
        val look = controlLook(t, if (t.skin.oneBit) Variant.Outline else Variant.Soft, Tone.Neutral, Now(), behind).copy(deep = false)
        val box = line
        pen.box(box, stopRadius(0), look)
        val ground = t.on(if (look.filled) look.fill else behind)
        if (refused) pen.frame(box, stopRadius(0), ground.marks.danger, if (tiny) 1f else 2 * t.stroke)
        if (into.hides) pen.eye(eye, into.reveals, look.ink)
        val text = into.typed
        val at = places(text)
        val room = inside
        val by = scrolled(at)
        pen.within(room.inset(-2f, 0f)) {
            // Letter by letter, as one line of it all might be cut with dots
            for (i in 0 until at.lastIndex) {
                if (at[i + 1] < by || at[i] > by + room.w) continue
                pen.text(t.body, Letters.at(text, i), Box(room.x + at[i] - by, room.y, at[i + 1] - at[i] + 2, room.h), Align.Left, look.ink)
            }
            if (!dark || held) {
                val thick = if (tiny) 1f else t.px(3)
                val high = t.body.cap * 1.5f + if (tiny) 2f else 0f
                val x = room.x + at[caret.coerceIn(0, at.lastIndex)] - by - thick / 2
                pen.rect(Box(x, room.cy - high / 2, thick, high), 0f, ground.focus)
            }
        }
    }

    private companion object {
        const val BLINK_MS = 800L
    }
}

// Opens the keyboard of the kit in a sheet, for a field that has the same id
internal fun ComponentState<*>.openKeyboard(into: Typing, layout: KeyLayout, caret: Int, page: KeyPage = KeyPage.Letters, ended: () -> Unit = {}): ArxSheetState? {
    val stage = stage ?: return null
    var over: ArxSheetState? = null
    val line = TypedLineState(into, caret) { over?.close() }
    line.take(TypedLineOptions("$id-text", label, ownName))
    line.call(otherName)
    val keys = ArxKeyboardState()
    keys.take(
        ArxKeyboardOptions(id = "$id-keyboard", layout = layout, page = page, secret = into.secret, onKey = line::key, onDone = line::done),
    )
    val sheet = ArxSheetState(ArxSheetOptions(id = "$id-keys", height = stage.metrics.height, centered = true, onClosed = ended), listOf(line, keys))
    over = sheet
    stage.show(sheet, this)
    stage.focus(keys)
    return sheet
}
