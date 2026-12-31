package net.arxenal

import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.dp
import net.arxenal.math.Board
import net.arxenal.math.MiddleC
import net.arxenal.math.Music
import net.arxenal.math.Travel
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min

/** Which keys have their name on them. */
public enum class KeyNames {
    /** None. */
    None,

    /** Each C. */
    C,

    /** All white ones. */
    All,
}

/**
 * What an app can do with an [ArxKeys] after it was made. Every finger plays, and slides from one key to the next. By dial the first place is the octave, and then
 * each key is one, which sounds as long as the dial is down. A note goes straight to the app and never through the registry. Every note that began ends:
 * also when the keys are covered, disabled or hidden, or go off the screen under a hand.
 */
@Stable
public class ArxKeysState(octave: Int = 0) : PartedState<ArxKeysOptions>(ArxKeysOptions()), ArxReads {
    // What a finger plays, or the dial, which is no finger
    private data class Sound(val finger: Long?, val key: Int, val note: Int)

    private var sounds by mutableStateOf(emptyList<Sound>())
    private var by by mutableIntStateOf(octave)
    private var held0 by mutableStateOf(emptyList<Int>())
    private var dotted by mutableStateOf(emptyList<Int>())

    /** By how many octaves they are moved. */
    public val octave: Int get() = by

    /** The note that a hand plays here, or -1. With several fingers it is the last that began. */
    public val sounding: Int get() = sounds.lastOrNull()?.note ?: -1

    /** All notes that hands play here, in the order in which they began. */
    public val allSounding: List<Int> get() = sounds.map { it.note }

    /** Moves them from code. A note that sounds goes on, and ends as the one that it was. Doesn't call back. */
    public fun setOctave(octave: Int) {
        val to = if (begun) octave.coerceIn(least, most) else octave
        if (to == by) return
        by = to
        pieces.firstOrNull()?.value = to.toFloat()
        changed()
    }

    /** Notes that sound, as the app says: played elsewhere, or by a sequencer. */
    public fun setHeld(notes: List<Int>) {
        held0 = notes.toList()
    }

    /** From 0, which is C, to 11: those of a scale have a dot. */
    public fun setHighlight(notes: List<Int>) {
        dotted = notes.toList()
    }

    override val name: String get() = "keys"
    override val wantedId: String get() = idOr(options.id, options.label, "keys")
    override val width: Width get() = options.width
    override val ownName: String get() = label.ifEmpty { word(Word.Keys) }
    private val least: Int get() = options.leastOctave
    private val most: Int get() = max(least, options.mostOctave)

    private var board = Board()
    private val from: Int get() = board.from
    private val to: Int get() = board.to
    private val count: Int get() = board.keys

    // May be one that there isn't
    private fun noteAt(key: Int) = from + key + 12 * by

    private fun isThere(key: Int) = noteAt(key) in 0 until Music.NOTES

    override fun labelOf(options: ArxKeysOptions): String = options.label

    override fun accept(last: ArxKeysOptions?, now: ArxKeysOptions) {
        board = Board(now.from, now.to)
        by = by.coerceIn(least, most)
        if (last?.held != now.held) setHeld(now.held)
        if (last?.highlight != now.highlight) setHighlight(now.highlight)
        build()
    }

    override fun named(): Unit = build()

    private fun build() {
        if (least == most) setPieces(emptyList(), emptyList()) else setPieces(listOf(octavePart(by, least, most)), listOf(listOf(0)))
    }

    override fun sayingOf(options: ArxKeysOptions): Any? = options.octave

    override fun assign(now: ArxKeysOptions, first: Boolean): Unit = setOctave(now.octave)

    override fun save(): Any? = by

    override fun restore(saved: Any) {
        by = saved as? Int ?: return
    }

    override fun partChanged(index: Int) {
        by = pieces[index].value.toInt()
        options.onOctave?.invoke(by)
    }

    // From which note to which they go
    override fun partSays(index: Int, value: Float): String = ends(board, value.toInt(), options.middleC, options.flats)

    /** From which note to which they go, and which are held, in words. */
    override val reads: String
        get() {
            val all = (0 until Music.NOTES).filter { note -> note in held0 || sounds.any { it.note == note } }
            val notes = if (all.isEmpty()) "" else word(Word.NameAndValue, word(Word.Held), joined(all.map { noteText(it, options.middleC, options.flats) }))
            return word(Word.LabelAndValue, called, joined(partSays(0, by.toFloat()), notes))
        }

    // --- What a hand plays

    private fun strike(finger: Long?, key: Int, velocity: Int) {
        if (key !in 0 until count || !isThere(key)) return
        lift(finger) // Begun by what a callback did in between. It ends first
        if (sounds.any { it.finger == finger }) return
        val note = noteAt(key)
        sounds = sounds + Sound(finger, key, note)
        options.onNote?.invoke(note, velocity, true)
    }

    // The one that began, whatever the octave is by now. The app hears of that also when this is gone: nobody else would end it
    private fun lift(finger: Long?) {
        val one = sounds.find { it.finger == finger } ?: return
        sounds = sounds - one
        val told = options.onNote ?: return
        owe { told(one.note, 0, false) }
    }

    private val velocity: Int get() = options.velocity.coerceIn(1, 127)
    private val first: Int get() = places.size

    override val stops: Int get() = first + count
    override val heldDown: Boolean get() = (stage?.focusedStop ?: 0) >= first
    override val takesFingers: Boolean get() = true

    override fun nameOf(stop: Int): Any? = if (stop < first) super.nameOf(stop) else stop - first

    override fun pushed(down: Boolean) {
        lift(null)
        if (down && usable) strike(null, (stage?.focusedStop ?: return) - first, velocity)
    }

    // A short one, for a dial of which only one end of a press is heard
    override fun activate(stop: Int) {
        if (stop < first) return super.activate(stop)
        strike(null, stop - first, velocity)
        lift(null)
    }

    override fun removed() {
        while (true) lift((sounds.firstOrNull() ?: return).finger)
    }

    override val isTouched: Boolean get() = true

    override fun takesTouch(x: Float, y: Float): Boolean = true

    private fun velocityAt(key: Int, y: Float): Int {
        if (!options.byPlace) return velocity
        val box = keyBox(key)
        return (1 + ((y - box.y) * 126 / max(1f, box.h)).toInt()).coerceIn(1, 127)
    }

    override fun touch(touch: Touch): Boolean {
        val finger = touch.finger
        val now = sounds.find { it.finger == finger }
        when (touch.phase) {
            Touch.Phase.Down -> {
                val key = keyUnder(touch.x, touch.y)
                if (key < 0) return false
                stage?.keepDown(this)
                // What was down before had something to say, and this may be gone or covered by now
                if (usable) strike(finger, key, velocityAt(key, touch.y))
                return true
            }
            Touch.Phase.Drag -> {
                val key = keyUnder(touch.x, touch.y)
                if (now == null || key < 0 || key == now.key) return now != null // Beside the keys the last one goes on
                lift(finger)
                if (usable) strike(finger, key, velocityAt(key, touch.y))
                return true
            }
            else -> if (now != null) {
                stage?.letUp(this)
                lift(finger)
            }
        }
        return false
    }

    override fun tapped(x: Float, y: Float) {
        val key = keyUnder(x, y)
        val octave = first > 0 && stopBox(0).contains(x, y)
        when {
            key >= 0 -> stage?.take(this, first + key, false) // It has sounded already
            octave -> reachPart(0) { putPart(0, pieces[0].value + if (x < stopBox(0).cx) -1 else 1) }
            else -> stage?.tappedBeside()
        }
    }

    // --- How they look

    private val head: Float get() = if (label.isEmpty() && first == 0) 0f else theme.titleHigh

    override fun measure(width: Float?): Extent =
        Extent(width ?: theme.metrics.column.value, head + if (options.height > 0.dp) options.height.value else theme.px(Sizes.keysHeight))

    private fun keyBox(key: Int): Box = theme.keyBox(board, Box(0f, head, wide, tall - head), from + key)

    // The black ones are over the others
    private fun keyUnder(x: Float, y: Float): Int {
        val under = (0 until count).filter { keyBox(it).contains(x, y) }
        return under.firstOrNull { Music.isBlack(from + it) } ?: under.firstOrNull() ?: -1
    }

    override fun stopBox(stop: Int): Box {
        if (stop >= first) return if (stop < stops) keyBox(stop - first) else Box.None
        return theme.octaveBox(partSays(0, by.toFloat()), wide)
    }

    override fun stopRadius(stop: Int): Float = if (theme.tiny) 0f else theme.px(if (stop < first) 12 else 4)

    override fun paint(pen: Pen) {
        val bit = theme.skin.oneBit
        val look = theme.on(behind).keys
        if (head > 0) pen.title(label, "", wide - if (first > 0) stopBox(0).w else 0f, behind)
        if (first > 0) pen.octave(stopBox(0), partSays(0, by.toFloat()), by > least, by < most, inHand == 0, behind)
        for (black in listOf(false, true)) for (i in 0 until count) if (Music.isBlack(from + i) == black) pen.key(i, black, look, bit)
    }

    private fun Pen.key(i: Int, black: Boolean, look: KeyLook, bit: Boolean) {
        val t = theme
        val tiny = t.tiny
        val box = keyBox(i)
        val note = noteAt(i)
        val there = isThere(i)
        val down = sounds.any { it.key == i } || note in held0
        val gap = if (tiny) 1f else max(1f, t.px(2))
        val radius = if (tiny) 0f else t.px(5)
        val fill = if (!there) (if (black) look.goneBlack else look.goneWhite) else if (down && !bit) look.down else if (black) look.black else look.white
        if (black) {
            rect(box, radius, if (bit) Color.White else look.line)
            rect(box.inset(gap, 0f), max(0f, radius - gap), if (bit && down) Color.White else fill)
            rect(Box(box.x, box.bottom - gap, box.w, gap), 0f, if (bit) Color.Black else look.line)
        } else {
            rect(Box(box.x, box.y, box.w - gap, box.h), radius, fill)
            // Its lower part is dark
            if (bit && down) rect(Box(box.x, box.y + box.h * 0.6f, box.w - gap, box.h * 0.4f).inset(1f), 0f, Color.Black)
        }
        val inkDown = if (bit) Color.White else look.inkDown
        if (there && dotted.hasPitch(note)) {
            val dot = if (tiny) 1f else min(t.px(6), box.w / 3)
            val times = if (black) 3 else if (options.names != KeyNames.None && !tiny) 2 else 1
            val y = box.bottom - times * dot - if (black || tiny) 2f else t.small.cap + t.px(4)
            val ink = if (down) inkDown else if (black) (if (bit) Color.White else look.markBlack) else look.markWhite
            disc(box.x + (box.w - if (black) 0f else gap) / 2, y, dot, ink)
        }
        if (tiny || black || !there) return
        if (options.names != KeyNames.All && !(options.names == KeyNames.C && note % 12 == 0)) return
        val name = noteText(note, options.middleC, options.flats)
        val low = Box(box.x, box.bottom - t.small.cap - t.px(8), box.w - gap, t.small.cap)
        text(t.small, if (t.small.width(name) <= low.w) name else pitchWord(note, options.flats), low, Align.Center, if (down) inkDown else look.inkWhite)
    }

    override fun voice(): Voice = Voice(called)

    // To others there is only the octave. Who has no eyes for it plays, too
    override fun voices(): List<Voice> = pieceVoices() + (0 until count).filter(::isThere).map { i ->
        Voice(noteText(noteAt(i), options.middleC, options.flats), Part.Button, enabled = enabled, press = { reach(first + i) }, key = i, box = { keyBox(i) })
    }
}

// --- What a piano and one surface with the shapes of keys have in common

// Where a key is drawn: to whole numbers, so that lanes above the keys are over them
internal fun Theme.keyBox(board: Board, around: Box, note: Int): Box {
    val before = board.before(note)
    fun edge(white: Int) = around.x + floor(around.w * white / board.whites)
    if (!Music.isBlack(note)) return Box(edge(before), around.y, edge(before + 1) - edge(before), around.h)
    val each = max(if (tiny) 3f else 2f, floor(around.w / board.whites * Board.BLACK)) // Over the edge between two white ones
    return Box(edge(before) - floor(each / 2), around.y, each, floor(around.h * Board.BLACK))
}

// From which note to which they go
internal fun Component.ends(board: Board, octave: Int, middle: MiddleC, flats: Boolean): String {
    fun end(note: Int) = noteText((note + 12 * octave).coerceIn(0, Music.NOTES - 1), middle, flats)
    return word(Word.LowToHigh, end(board.from), end(board.to))
}

internal fun Component.octavePart(octave: Int, least: Int, most: Int): ControlPart = ControlPart(
    "-octave",
    word(Word.LabelAndPart, called, word(Word.PartOctave)),
    way = Travel(least.toFloat(), most.toFloat(), 1f),
    value = octave.toFloat(),
    default = if (0 in least..most) 0f else null,
)

internal fun Theme.octaveBox(says: String, width: Float): Box {
    val room = min(width, (if (tiny) 18f else px(76)) + body.width(says))
    return Box(width - room, 0f, room, titleHigh - if (tiny) 1f else px(4))
}

internal fun Pen.octave(box: Box, says: String, canLess: Boolean, canMore: Boolean, held: Boolean, behind: Color) {
    val t = theme
    val on = t.on(behind)
    val size = if (t.tiny) 7f else t.icon(Size.Small) * 0.8f
    val side = if (t.tiny) 4f else t.px(18)
    val arrow = t.markOf(Tone.Primary, behind)
    icon(Icons.chevronLeft, box.x + side, box.cy, size, if (canLess) arrow else on.noFurther)
    icon(Icons.chevronRight, box.right - side, box.cy, size, if (canMore) arrow else on.noFurther)
    text(t.body, says, Box(box.x + 2 * side, box.y, box.w - 4 * side, box.h), Align.Center, if (held) on.words.primary else on.text)
}
