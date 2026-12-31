package net.arxenal

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import net.arxenal.math.Board
import net.arxenal.math.Colour
import net.arxenal.math.Mark
import net.arxenal.math.Mpe
import net.arxenal.math.Music
import net.arxenal.math.RangeScale
import net.arxenal.math.Travel
import net.arxenal.math.Units
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

// Under a finger: larger and stronger the harder it is pressed. A ring of one size where nobody says how hard
private fun Pen.press(x: Float, y: Float, pressure: Float?, color: Color, ground: Color) {
    val t = theme
    val tiny = t.tiny
    val bit = t.skin.oneBit
    val line = if (tiny) 1f else max(2f, t.px(4))
    if (pressure == null) {
        val radius = if (tiny) 4f else t.px(28)
        disc(x, y, radius + if (bit) 1f else 0f, ground)
        return circle(x, y, radius, line, color)
    }
    val least = if (tiny) 2f else t.px(16)
    val radius = least + ((if (tiny) 6f else t.px(46)) - least) * pressure
    disc(x, y, radius + if (tiny) 1f else line, ground)
    disc(x, y, radius, if (bit) color else Colour.mix(ground.rgb, color.rgb, 45 + (pressure * 55).roundToInt()).color)
    circle(x, y, radius, line, color)
}

// --- Notes that fall on keys ------------------------------------------------------------------------------------------

/** Which hand is to play a [LaneNote]. */
public enum class LaneHand {
    /** Nobody says it. */
    None,

    /** The left one. */
    Left,

    /** The right one. */
    Right,
}

/** What became of a [LaneNote], as the app says. */
public enum class LaneState {
    /** Its time comes. */
    Waiting,

    /** It is to be played now. */
    Due,

    /** It was played. */
    Hit,

    /** It wasn't. */
    Missed,
}

/** One note that falls in an [ArxNoteLanes]. */
@Immutable
public data class LaneNote(
    /** Its id. Left out: `note-1` and so on. */
    val id: String = "",
    /** Its number, from 0 to 127. */
    val note: Int = 60,
    /** When it begins, in quarters, or in whatever `time` is. */
    val at: Float = 0f,
    /** How long it is. */
    val length: Float = 1f,
    /** Which hand is to play it: a letter on it, and a tone of its own for the left one. */
    val hand: LaneHand = LaneHand.None,
    /** What became of it. */
    val state: LaneState = LaneState.Waiting,
    /** A colour of its own in place of the tone. */
    val color: Color? = null,
)

/**
 * What an app can do with an [ArxNoteLanes] after it was made. It lines up with [ArxKeys] because both are given the same `from`, `to` and `octave`, and the same width. Nothing moves
 * unless the app hands in another time.
 */
@Stable
public class ArxNoteLanesState : ComponentState<ArxNoteLanesOptions>(ArxNoteLanesOptions()), ArxReads {
    private var all by mutableStateOf(emptyList<LaneNote>())
    private var now0 by mutableFloatStateOf(0f)
    private var by by mutableIntStateOf(0)
    private var board = Board()

    /** What it has, in the order in which they were given. */
    public val notes: List<LaneNote> get() = all

    /** Others. */
    public fun setNotes(notes: List<LaneNote>) {
        var count = 0
        val ids = unique(notes.map { one -> one.id.ifEmpty { "note-${++count}" } })
        all = notes.mapIndexed { i, one ->
            one.copy(id = ids[i], at = if (one.at.isFinite()) one.at else 0f, length = if (one.length.isFinite()) max(0f, one.length) else 0f)
        }
        changed()
    }

    /** Now, as the app says. What is played now is at the lower edge. */
    public fun setTime(time: Float) {
        if (time.isFinite()) now0 = time
    }

    /** What became of one note. False if there is none with this id. */
    public fun setState(id: String, state: LaneState): Boolean {
        val at = all.indexOfFirst { it.id == id }
        if (at >= 0) all = all.mapIndexed { i, one -> if (i == at) one.copy(state = state) else one }
        return at >= 0
    }

    /** By how many octaves they are moved, as the keys below them are. */
    public fun setOctave(octave: Int) {
        by = octave.coerceIn(-10, 10)
    }

    override val name: String get() = "note_lanes"
    override val wantedId: String get() = idOr("", options.label, "lanes")
    override val width: Width get() = options.width
    override val ownName: String get() = label.ifEmpty { word(Word.Lanes) }
    private val shows: Float get() = if (options.shows > 0 && options.shows.isFinite()) options.shows else 4f

    override fun labelOf(options: ArxNoteLanesOptions): String = options.label

    override fun accept(last: ArxNoteLanesOptions?, now: ArxNoteLanesOptions) {
        board = Board(now.from, now.to)
        if (last?.notes != now.notes) setNotes(now.notes)
        if (last?.time != now.time) setTime(now.time)
        if (last?.octave != now.octave) setOctave(now.octave)
    }

    private fun nameOf(one: LaneNote): String {
        val note = noteText(one.note, options.middleC, options.flats)
        return if (one.hand == LaneHand.None) note else word(if (one.hand == LaneHand.Left) Word.HandLeft else Word.HandRight, note)
    }

    // As few digits as say it
    private fun short(number: Float) = numberText(number, listOf(1f, 0.1f).firstOrNull { abs(Units.rounded(number, it) - number) < 0.005f } ?: 0.01f)

    /** What is due, and what comes after now, in words. Those that begin together are one. */
    override val reads: String
        get() {
            val due = all.filter { it.state == LaneState.Due }
            val waiting = all.filter { it.state == LaneState.Waiting && it.at > now0 }
            val soon = waiting.minOfOrNull { it.at }
            val next = waiting.filter { it.at == soon }
            return word(
                Word.LabelAndValue,
                called,
                joined(
                    if (due.isEmpty()) "" else word(Word.LanesNow, joined(due.map(::nameOf))),
                    if (soon == null) word(Word.LanesOver) else word(Word.LanesThen, joined(next.map(::nameOf)), short(soon - now0)),
                ),
            )
        }

    override fun voice(): Voice = Voice(reads)

    // --- How it looks

    override fun measure(width: Float?): Extent =
        Extent(width ?: theme.metrics.column.value, head + if (options.height > 0.dp) options.height.value else theme.px(Sizes.noteLanesHeight))

    private val head: Float get() = if (label.isEmpty()) 0f else theme.titleHigh
    private val plot: Box get() = Box(0f, head, wide, tall - head)

    private fun yOf(at: Float): Float = plot.let { it.bottom - (at - now0) / shows * it.h }

    // Where one is drawn, or null if it isn't in view
    internal fun boxOf(one: LaneNote): Box? {
        val note = one.note - 12 * by
        val box = plot
        val top = max(box.y, yOf(one.at + one.length))
        val low = min(box.bottom, yOf(one.at))
        if (note !in board.from..board.to || low <= top) return null
        val key = theme.keyBox(board, box, note)
        val gap = if (theme.tiny || Music.isBlack(note)) 0f else max(1f, theme.px(2))
        return Box(key.x, top, max(1f, key.w - gap), max(1f, low - top - if (theme.tiny) 0f else 1f))
    }

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val bit = t.skin.oneBit
        val on = t.on(behind)
        val box = plot
        if (box.y > 0) pen.title(label, "", wide, behind)
        val line = t.faint(behind)
        val ground = if (bit) behind else on.lightlyPressed
        pen.rect(box, 0f, ground)
        for (note in board.from..board.to) { // A lane for each. Those of the black keys are the darker ones
            val lane = t.keyBox(board, box, note).copy(h = box.h)
            if (Music.isBlack(note)) {
                if (!bit) pen.rect(lane, 0f, behind)
            } else if (note > board.from && (note % 12 == 0 || !tiny && !bit)) {
                pen.rect(lane.copy(w = 1f), 0f, line)
            }
        }
        val bar = options.bar
        if (bar > 0) {
            val from = ceil(now0 / bar)
            val outline = if (bit) Color.White else Colour.readable(t.colors.outline.rgb, ground.rgb, 2f).color
            for (i in 0 until MOST_BARS) {
                val y = yOf((from + i) * bar)
                if (y < box.y) break
                pen.rect(Box(box.x, min(y, box.bottom - 1), box.w, 1f), 0f, outline)
            }
        }
        for (black in listOf(false, true)) for (one in all) if (Music.isBlack(one.note) == black) boxOf(one)?.let { pen.note(one, it, black, ground) }
        val thick = if (tiny) 1f else max(2f, t.px(3))
        pen.rect(Box(box.x, box.bottom - thick, box.w, thick), 0f, if (bit) Color.White else on.focus) // Now
    }

    private fun Pen.note(one: LaneNote, where: Box, black: Boolean, ground: Color) {
        val t = theme
        val tiny = t.tiny
        val bit = t.skin.oneBit
        val tone = if (one.hand == LaneHand.Left) options.leftTone else options.tone
        val color = if (bit) Color.White else Colour.readable((one.color ?: t.tone(tone).color).rgb, ground.rgb, 3f).color
        val radius = if (tiny) 0f else min(t.px(6), min(where.w, where.h) / 3)
        val thick = if (tiny) 1f else max(2f, t.px(3))
        if (bit) rect(where.inset(-1f), 0f, Color.Black)
        val fill = when {
            one.state == LaneState.Missed -> ground
            bit -> color
            one.state == LaneState.Hit -> Colour.readable(t.colors.background.on.rgb, ground.rgb, 3f).color
            else -> if (black) Colour.mix(color.rgb, 0, 18).color else color
        }
        rect(where, radius, fill)
        if (one.state == LaneState.Missed) { // Only its edge is left
            frame(where, radius, color, thick)
        } else if (one.state == LaneState.Due) { // Around it a line in the colour of the focus, with room between
            frame(where.inset(-thick), radius + thick, if (bit) Color.Black else ground, thick)
            frame(where.inset(-2 * thick), radius + 2 * thick, if (bit) Color.White else Colour.readable(t.colors.focus.rgb, ground.rgb, 3f).color, thick)
        }
        val ink = if (one.state == LaneState.Missed) color else if (bit) Color.Black else Colour.readable(t.colors.background.on.rgb, fill.rgb, 4.5f).color
        if (one.state == LaneState.Hit && where.h >= (if (tiny) 5f else t.px(18)) && where.w >= (if (tiny) 5f else t.px(14))) {
            icon(Icons.check, where.cx, where.cy, min(where.w, if (tiny) 7f else t.px(20)), ink, 1.3f)
        } else if (one.hand != LaneHand.None && !tiny && where.h >= t.small.cap + t.px(6)) { // A letter, as a colour alone isn't enough
            val letter = word(if (one.hand == LaneHand.Left) Word.HandLeftShort else Word.HandRightShort)
            if (t.small.width(letter) + 2 <= where.w) text(t.small, letter, Box(where.x, where.bottom - t.small.cap - t.px(4), where.w, t.small.cap), Align.Center, ink)
        }
    }

    private companion object {
        const val MOST_BARS = 64
    }
}

// --- Keys that bend ---------------------------------------------------------------------------------------------------

/** What one finger plays on an [ArxMpeKeys]. */
@Immutable
public data class MpeNote(
    /** The number of the finger until it is gone. [Finger.DIAL] is the dial. */
    val finger: Int = 0,
    /** The one that it began as, and it stays that. */
    val note: Int = 60,
    /** Of the zone's members, from 1. 0: it has none. */
    val channel: Int = 0,
    /** From 1 to 127. */
    val velocity: Int = 100,
    /** Semitones from the note, by how far it slid to the side. */
    val bend: Float = 0f,
    /** Up and down the key, from 0 to 1. */
    val slide: Float = 0f,
    /** From 0 to 1. Null: the hardware doesn't say, and that isn't 0. */
    val pressure: Float? = null,
    /** At its end how fast the finger went up, from 0 to 127. 64 where nobody measures that. */
    val lift: Int = Mpe.MIDDLE,
)

/**
 * What an app can do with an [ArxMpeKeys] after it was made. Each finger on it is a note of its own, with a channel of its own, and stays the note that it began as: it bends to the side, slides
 * up and down its key, and is pressed. Notes go straight to the app and never through the registry. Each that began ends once, whatever happens meanwhile, also if the keys are gone. By dial a
 * key sounds as long as the dial is down on it, and turning meanwhile bends it.
 */
@Stable
public class ArxMpeKeysState(octave: Int = 0) : PartedState<ArxMpeKeysOptions>(ArxMpeKeysOptions()), ArxReads {
    // A finger, with where it came down and where it is
    private data class Down(val note: MpeNote, val key: Int, val fromX: Float, val fromY: Float, val x: Float, val y: Float)

    private var down by mutableStateOf(emptyList<Down>())
    private var by by mutableIntStateOf(octave)
    private var held0 by mutableStateOf(emptyList<Int>())
    private var dotted by mutableStateOf(emptyList<Int>())
    private var board = Board()
    private var channels = Mpe.Channels()

    /** What fingers play, the one that came first at the front. */
    public val sounding: List<MpeNote> get() = down.map { it.note }

    /** By how many octaves they are moved. */
    public val octave: Int get() = by

    /** Moves them from code. What sounds goes on as it is. Doesn't call back. */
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

    override val name: String get() = "mpe_keys"
    override val wantedId: String get() = idOr(options.id, options.label, "keys")
    override val width: Width get() = options.width
    override val ownName: String get() = label.ifEmpty { word(Word.Keys) }
    private val least: Int get() = options.leastOctave
    private val most: Int get() = max(least, options.mostOctave)
    private val range: Float get() = options.bendRange.coerceIn(0, Mpe.MOST_BEND).toFloat()

    private fun noteOf(key: Int) = key + 12 * by

    private fun isThere(key: Int) = noteOf(key) in 0 until Music.NOTES

    override fun labelOf(options: ArxMpeKeysOptions): String = options.label

    override fun accept(last: ArxMpeKeysOptions?, now: ArxMpeKeysOptions) {
        if (last == null || last.from != now.from || last.to != now.to) {
            endAll() // What is under a finger by now is another key
            board = Board(now.from, now.to)
        }
        if (last == null || last.members != now.members || last.upper != now.upper) {
            endAll()
            val members = now.members.coerceIn(0, 15)
            channels = Mpe.Channels(if (now.upper) Mpe.Zones(0, members).members(Mpe.Zone.Upper) else Mpe.Zones(members, 0).members(Mpe.Zone.Lower))
        }
        by = by.coerceIn(least, most)
        if (last?.held != now.held) setHeld(now.held)
        if (last?.highlight != now.highlight) setHighlight(now.highlight)
        build()
    }

    override fun named(): Unit = build()

    private fun build() {
        if (least == most) setPieces(emptyList(), emptyList()) else setPieces(listOf(octavePart(by, least, most)), listOf(listOf(0)))
    }

    override fun sayingOf(options: ArxMpeKeysOptions): Any? = options.octave

    override fun assign(now: ArxMpeKeysOptions, first: Boolean): Unit = setOctave(now.octave)

    override fun save(): Any? = by

    override fun restore(saved: Any) {
        by = saved as? Int ?: return
    }

    override fun partChanged(index: Int) {
        by = pieces[index].value.toInt()
        options.onOctave?.invoke(by)
    }

    override fun partSays(index: Int, value: Float): String = ends(board, value.toInt(), options.middleC, options.flats)

    /** From which note to which they go, and which sound, with how far each is bent, in words. */
    override val reads: String
        get() {
            val held = (0 until Music.NOTES).filter { it in held0 }.map { noteText(it, options.middleC, options.flats) }
            val played = down.map { one ->
                val name = noteText(one.note.note, options.middleC, options.flats)
                val bend = Units.rounded(one.note.bend, DIALED)
                if (bend == 0f) name else word(Word.NameAndValue, name, (if (bend > 0) "+" else "") + numberText(bend, DIALED))
            }
            val notes = held + played
            return word(
                Word.LabelAndValue,
                called,
                joined(partSays(0, by.toFloat()), if (notes.isEmpty()) "" else word(Word.NameAndValue, word(Word.Held), joined(notes))),
            )
        }

    // --- What fingers play

    /** A finger came down there. Those on this screen the stage hands in itself. */
    public fun fingerDown(finger: Finger) {
        fingerUp(finger.id) // It went up somewhere, and nobody said so
        if (!usable || down.any { it.note.finger == finger.id }) return
        val key = board.under(finger.x, finger.y)
        if (key < 0 || !isThere(key)) return
        val note = noteOf(key)
        val speed = shareOrNull(finger.speed)
        val one = MpeNote(
            finger.id,
            note,
            channels.take(note),
            if (speed != null) max(1, Mpe.inSeven(speed)) else options.velocity.coerceIn(1, 127),
            0f,
            Mpe.slideAt(finger.y, finger.y, options.relativeSlide),
            shareOrNull(finger.pressure),
        )
        down = down + Down(one, key, finger.x, finger.y, finger.x, finger.y)
        options.onStart?.invoke(one)
    }

    /** It is somewhere else, or presses harder or less. All of it is said anew each time. */
    public fun fingerMove(finger: Finger) {
        val was = down.find { it.note.finger == finger.id } ?: return
        if (!finger.x.isFinite() || !finger.y.isFinite()) return
        if (!usable) return endAll()
        val note = was.note.copy(
            bend = Mpe.bendAt(board, was.key, was.fromX, finger.x).coerceIn(-range, range),
            slide = Mpe.slideAt(was.fromY, finger.y, options.relativeSlide),
            pressure = shareOrNull(finger.pressure),
        )
        replace(was, was.copy(note = note, x = shareOf(finger.x), y = shareOf(finger.y)))
        if (note != was.note) options.onMove?.invoke(note)
    }

    private fun replace(was: Down, now: Down) {
        down = down.map { if (it === was) now else it }
    }

    /** It is gone, or was taken away. [speed] is how fast it went up, from 0 to 1, if somebody measured that. */
    public fun fingerUp(finger: Int, speed: Float? = null) {
        down.find { it.note.finger == finger }?.let { end(it, speed) }
    }

    private fun end(one: Down, speed: Float?) {
        val fast = shareOrNull(speed)
        val note = one.note.copy(lift = if (fast != null) Mpe.inSeven(fast) else Mpe.MIDDLE)
        down = down.filter { it !== one }
        channels.giveBack(note.channel, note.note)
        val told = options.onEnd ?: return
        owe { told(note) }
    }

    // One that begins in between, in a callback, isn't meant
    private fun endAll(): Unit = down.toList().forEach { one -> if (down.any { it === one }) end(one, null) }

    override val pending: Boolean get() = down.isNotEmpty()

    override fun covered(): Unit = endAll()

    override fun removed(): Unit = endAll()

    // --- The dial

    private val first: Int get() = places.size
    override val stops: Int get() = first + board.keys
    override val heldDown: Boolean get() = (stage?.focusedStop ?: 0) >= first
    override val turnsWhileDown: Boolean get() = down.any { it.note.finger == Finger.DIAL }
    override val takesFingers: Boolean get() = true
    override val takesMoves: Boolean get() = true

    override fun nameOf(stop: Int): Any? = if (stop < first) super.nameOf(stop) else stop - first

    override fun pushed(down: Boolean) {
        fingerUp(Finger.DIAL)
        val key = board.from + (stage?.focusedStop ?: return) - first
        if (down && usable && key >= board.from) fingerDown(Finger(Finger.DIAL, board.middle(key), if (Music.isBlack(key)) 0.7f else 0.2f))
    }

    // While the dial is down on a key it bends that. Otherwise it is on the octave
    override fun turned(steps: Int) {
        val was = down.find { it.note.finger == Finger.DIAL } ?: return super.turned(steps)
        val bend = Units.rounded(was.note.bend + steps.coerceIn(-1000, 1000) * DIALED, DIALED).coerceIn(-range, range)
        if (bend == was.note.bend) return
        val to = was.key + bend // Where that is, to draw it there
        val low = floor(to).toInt()
        val x = board.middle(low) + (to - low) * (board.middle(low + 1) - board.middle(low))
        val note = was.note.copy(bend = bend)
        replace(was, was.copy(note = note, x = shareOf(x)))
        options.onMove?.invoke(note)
    }

    // A short one, for a dial of which only one end of a press is heard
    override fun activate(stop: Int) {
        if (stop < first) return super.activate(stop)
        pushed(true)
        fingerUp(Finger.DIAL)
    }

    // --- Fingers on this screen

    private fun fingerOf(touch: Touch): Finger {
        val box = surface
        return Finger(touch.finger.toInt(), (touch.x - box.x) / max(1f, box.w), (box.bottom - touch.y) / max(1f, box.h), touch.pressure)
    }

    override val isTouched: Boolean get() = true

    override fun takesTouch(x: Float, y: Float): Boolean = true

    override fun touch(touch: Touch): Boolean {
        val id = touch.finger.toInt()
        when (touch.phase) {
            Touch.Phase.Down -> {
                val finger = fingerOf(touch)
                if (board.under(finger.x, finger.y) < 0) return false
                stage?.keepDown(this)
                fingerDown(finger)
                return down.any { it.note.finger == id }
            }
            Touch.Phase.Drag -> {
                if (down.none { it.note.finger == id }) return false
                fingerMove(fingerOf(touch))
                return true
            }
            else -> if (down.any { it.note.finger == id }) {
                stage?.letUp(this)
                fingerUp(id)
            }
        }
        return false
    }

    override fun tapped(x: Float, y: Float) {
        val key = fingerOf(Touch(Touch.Phase.Up, x, y)).let { board.under(it.x, it.y) }
        when {
            key >= 0 -> stage?.take(this, first + key - board.from, false) // It has sounded already
            first > 0 && stopBox(0).contains(x, y) -> reachPart(0) { putPart(0, pieces[0].value + if (x < stopBox(0).cx) -1 else 1) }
            else -> stage?.tappedBeside()
        }
    }

    // --- How they look

    private val head: Float get() = if (label.isEmpty() && first == 0) 0f else theme.titleHigh
    private val surface: Box get() = Box(0f, head, wide, tall - head)

    override fun measure(width: Float?): Extent =
        Extent(width ?: theme.metrics.column.value, head + if (options.height > 0.dp) options.height.value else theme.px(Sizes.mpeKeysHeight))

    override fun stopBox(stop: Int): Box = when {
        stop < first -> theme.octaveBox(partSays(0, by.toFloat()), wide)
        stop < stops -> theme.keyBox(board, surface, board.from + stop - first)
        else -> Box.None
    }

    override fun stopRadius(stop: Int): Float = if (theme.tiny) 0f else theme.px(if (stop < first) 12 else 6)

    // One piece, and the keys only as a guide on it: a line between two white ones that ends before the edge towards the player, and a hollow where a black one is
    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val bit = t.skin.oneBit
        val look = t.on(behind).keys
        val box = surface
        if (head > 0) pen.title(label, "", wide - if (first > 0) stopBox(0).w else 0f, behind)
        if (first > 0) pen.octave(stopBox(0), partSays(0, by.toFloat()), by > least, by < most, inHand == 0, behind)
        pen.rect(box, if (tiny) 0f else t.px(10), look.white)
        for (black in listOf(false, true)) for (key in board.from..board.to) if (Music.isBlack(key) == black) pen.key(key, box, black, look, bit)
        val color = if (bit) Color.Black else Colour.readable(t.colors.primary.color.rgb, look.white.rgb, 3f).color
        val line = if (tiny) 1f else max(2f, t.px(5))
        for (one in down) { // Where each finger came down, how far it has gone, and how hard it is
            val from = box.x + one.fromX * box.w
            val x = box.x + one.x * box.w
            val y = box.bottom - one.y * box.h
            if (abs(x - from) > line) {
                pen.line(from, y, x, y, line, color)
                pen.rect(Box(from - line / 2, y - 2 * line, line, 4 * line), 0f, color)
            }
            pen.press(x, y, one.note.pressure, color, look.white)
        }
    }

    private fun Pen.key(key: Int, board0: Box, black: Boolean, look: KeyLook, bit: Boolean) {
        val t = theme
        val tiny = t.tiny
        val box = t.keyBox(board, board0, key)
        val note = noteOf(key)
        val there = isThere(key)
        val sounds = note in held0 || down.any { it.note.note == note }
        if (black) {
            val hollow = Colour.mix(look.white.rgb, look.black.rgb, 82).color
            rect(box, if (tiny) 0f else min(box.w / 2, t.px(10)), if (bit) Color.Black else if (!there) look.goneBlack else if (sounds) look.down else hollow)
            if (bit && sounds) rect(box.inset(1f, 2f), 0f, Color.White)
        } else {
            if (!bit && (!there || sounds)) rect(box, if (tiny) 0f else t.px(6), if (!there) look.goneWhite else Colour.mix(look.white.rgb, look.down.rgb, 45).color)
            if (key > board.from) {
                val thick = if (tiny) 1f else max(1f, t.px(2))
                rect(Box(box.x - thick / 2, box.y, thick, box.h * 0.85f), 0f, if (bit) Color.Black else Colour.mix(look.white.rgb, look.black.rgb, 26).color)
            }
        }
        if (there && dotted.hasPitch(note)) {
            val dot = if (tiny) 1f else min(t.px(6), box.w / 3)
            val ink = if (bit) (if (black) Color.White else Color.Black) else if (black) look.markBlack else look.markWhite
            disc(box.cx, box.bottom - if (black) 3 * dot else t.small.cap + if (tiny) 2f else t.px(18), dot, ink)
        }
        if (tiny || black || !there || options.names != KeyNames.All && !(options.names == KeyNames.C && note % 12 == 0)) return
        val name = noteText(note, options.middleC, options.flats)
        val low = Box(box.x, box.bottom - t.small.cap - t.px(10), box.w, t.small.cap)
        text(t.small, if (t.small.width(name) <= low.w) name else pitchWord(note, options.flats), low, Align.Center, look.inkWhite)
    }

    override fun voice(): Voice = Voice(called)

    // To others there is only the octave. Who has no eyes for it plays, too
    override fun voices(): List<Voice> = pieceVoices() + (board.from..board.to).filter(::isThere).map { key ->
        val stop = first + key - board.from
        Voice(noteText(noteOf(key), options.middleC, options.flats), Part.Button, enabled = enabled, press = { reach(stop) }, key = key, box = { stopBox(stop) })
    }

    private companion object {
        // Semitones, for each step of the dial
        const val DIALED = 0.1f
    }
}

// --- A puck for two things --------------------------------------------------------------------------------------------

/** One of the things that an axis of an [ArxXyField] can be for, with its value. */
@Immutable
public data class XyTarget(
    /** Its id. Made from the label if left out. */
    val id: String = "",
    /** What it is called. */
    val label: String = "",
    /** What it is now. */
    val value: Float = 0f,
    /** The lowest value. */
    val min: Float = 0f,
    /** The highest. */
    val max: Float = 100f,
    /** How far one step goes. */
    val step: Float = 1f,
    /** Written after the value. */
    val unit: String = "",
    /** Values that matter. The dial stops on them. */
    val marks: List<Mark> = emptyList(),
    /** Gives it whole steps, and says which values they have. Null: as far as `step` each time. */
    val scale: RangeScale? = null,
    /** How many whole steps the scale has. 0 is 200. */
    val steps: Int = 0,
    /** What it is put back to, and where a spring goes. Others get it. */
    val defaultValue: Float? = null,
    /** Asked what to write in place of its value, with its unit, on whichever axis it is: [WordsFor][net.arxenal.math.WordsFor], or a function. Empty: nothing. Null: the number and its unit. */
    val says: ((Float) -> String)? = null,
)

/**
 * What an app can do with an [ArxXyField] after it was made. The value is the truth: with another target on an axis the puck goes to where that one is, and nothing is changed by it.
 * Choosing for one axis what the other has swaps the two. By dial a press holds x, the next one y, and one more lets go.
 */
@Stable
public class ArxXyFieldState : PartedState<ArxXyFieldOptions>(ArxXyFieldOptions()), ArxValueState, ArxReads, ArxPartsState {
    private var all by mutableStateOf(emptyList<XyTarget>())
    private var ids by mutableStateOf("" to "")
    private val choosers = listOf(ArxSelectState(), ArxSelectState())

    // Values from before the activity was made again
    private var kept = emptyMap<String, Float>()

    /** What there is to choose from, each with its value. */
    public val targets: List<XyTarget> get() = all

    /** What x is for: its id. */
    public val x: String get() = ids.first

    /** What y is for. */
    public val y: String get() = ids.second

    private fun idOf(axis: Int) = if (axis == 0) x else y

    private fun targetOf(axis: Int) = all.find { it.id == idOf(axis) }

    /** Says what both are for. False, and nothing changed, if there is none of them or if they are the same. Doesn't call back. */
    public fun choose(x: String, y: String): Boolean {
        if (x == y || all.none { it.id == x } || all.none { it.id == y }) return false
        if (x to y == ids) return true
        ids = x to y
        build() // The puck is where these values are
        dress()
        changed()
        return true
    }

    /** The value of one, whether an axis is for it or not. Null if there is none with this id. */
    public fun value(target: String): Float? = all.find { it.id == target }?.value

    /** Another value of one. False if there is no such target. Doesn't call back. */
    public fun set(target: String, value: Float): Boolean {
        val one = all.find { it.id == target } ?: return false
        val axis = (0..1).find { idOf(it) == target }
        if (axis != null && waits(pieces[axis].end) { set(target, value) }) return true
        if (axis != null) setPart(axis, value)
        keep(target, if (axis != null) pieces[axis].value else if (value.isFinite()) one.way.run { value.coerceIn(min, max) } else one.value)
        return true
    }

    /** Other words for it, on whichever axis it is: see [XyTarget.says]. Before the value or after it: words are for the one that they name. False if there is no such target. */
    public fun setSays(target: String, says: ((Float) -> String)?): Boolean {
        if (all.none { it.id == target }) return false
        all = all.map { if (it.id == target) it.copy(says = says) else it }
        for (axis in 0..1) if (idOf(axis) == target) pieces.getOrNull(axis)?.says = says
        changed()
        return true
    }

    private fun keep(target: String, value: Float) {
        all = all.map { if (it.id == target) it.copy(value = value) else it }
    }

    /** Others. An axis whose target is gone is for the first one that is free. */
    public fun setTargets(targets: List<XyTarget>): Unit = take(targets, true)

    // With their values, or only what they are
    private fun take(targets: List<XyTarget>, withValues: Boolean) {
        val names = unique(targets.map { it.id.ifEmpty { idOf(it.label) } })
        val had = (0..1).mapNotNull { axis -> if (pieces.getOrNull(axis)?.let { hasHand(it.end) } == true) idOf(axis) to pieces[axis].value else null }
        all = targets.mapIndexed { i, one -> one.copy(id = names[i], value = one.way.run { if (one.value.isFinite()) one.value.coerceIn(min, max) else min }) }
        settle(x, y)
        build()
        // What a finger has stays where that is, and what these say of it waits
        for ((id, value) in had) {
            val axis = (0..1).find { idOf(it) == id } ?: continue
            val said = all.first { it.id == id }.value
            if (withValues) waits(pieces[axis].end) { set(id, said) }
            setPart(axis, value)
            keep(id, pieces[axis].value)
        }
        dress()
        changed()
    }

    private val XyTarget.way: Travel get() = Travel(min, max, step, scale, steps, marks)

    // Those that are wanted, as far as they are there. No target is on both
    private fun settle(x: String, y: String) {
        fun there(id: String, other: String?) = id.takeIf { all.any { one -> one.id == it } && it != other }
        val right = there(x, null) ?: all.firstOrNull { it.id != y }?.id.orEmpty()
        val up = there(y, right) ?: all.firstOrNull { it.id != right }?.id.orEmpty()
        ids = right to up
    }

    /** A person at two dials went so many steps with each. Calls back. Where the focus is stays so. Disabled, it does nothing. */
    public fun nudge(x: Int, y: Int) {
        if (!enabled) return
        for ((axis, steps) in listOf(x, y).withIndex()) if (steps != 0) pieces.getOrNull(axis)?.takeIf { usable(axis) }?.let { putPart(axis, it.way.moved(it.value, steps)) }
    }

    override val name: String get() = "xy_field"
    override val wantedId: String get() = idOr(options.id, options.label, "xy")
    override val width: Width get() = options.width
    override val ownName: String get() = label.ifEmpty { word(Word.XyField) }
    override val parts: List<Component> get() = if (options.canChoose) choosers else emptyList()

    override fun labelOf(options: ArxXyFieldOptions): String = options.label

    override fun accept(last: ArxXyFieldOptions?, now: ArxXyFieldOptions) {
        if (last?.targets != now.targets) {
            // What they are is said, and their values are another matter: see assign()
            val had = kept + all.associate { it.id to it.value }
            kept = emptyMap()
            take(now.targets, false)
            all = all.map { one -> had[one.id]?.let { one.copy(value = one.way.run { it.coerceIn(min, max) }) } ?: one }
        }
        if (last == null && !restored) settle(now.x, now.y)
        // What the app doesn't say any more is as in one that it never said it to
        if (last != null && (last.x.isNotEmpty() && now.x.isEmpty() || last.y.isNotEmpty() && now.y.isEmpty())) {
            fun wanted(before: String, said: String, is0: String) = said.ifEmpty { if (before.isEmpty()) is0 else "" }
            settle(wanted(last.x, now.x, x), wanted(last.y, now.y, y))
        }
        build()
        dress()
    }

    override fun named(): Unit = dress()

    override fun sayingOf(options: ArxXyFieldOptions): Any? = Triple(options.targets, options.x, options.y)

    // What the axes are for is the person's as long as the app doesn't say it
    override fun assign(now: ArxXyFieldOptions, first: Boolean) {
        now.targets.zip(all).forEach { (said, one) -> if (said.value != one.value || pieces.any { hasHand(it.end) }) set(one.id, said.value) }
        val x = now.x.ifEmpty { this.x }
        val y = now.y.ifEmpty { this.y }
        if (x to y != ids && x != y && all.any { it.id == x } && all.any { it.id == y }) choose(x, y)
    }

    override fun save(): Any? = arrayListOf(x, y, ArrayList(all.map { arrayListOf(it.id, it.value) }))

    override fun restore(saved: Any) {
        val (x, y, values) = (saved as? List<*>)?.takeIf { it.size == 3 } ?: return
        ids = (x as? String ?: return) to (y as? String ?: return)
        kept = (values as? List<*>).orEmpty().mapNotNull { one -> (one as? List<*>)?.let { (id, value) -> (id as? String ?: return@let null) to (value as? Float ?: return@let null) } }.toMap()
    }

    // Its two ranges are always there, also without anything to be for: a place that comes and goes would move what is after it
    private fun build() {
        val parts = (0..1).map { axis ->
            val one = targetOf(axis)
            val is0 = one ?: XyTarget()
            ControlPart(
                if (axis == 0) "-x" else "-y",
                word(Word.LabelAndPart, called, one?.named ?: axisWord(axis)),
                way = is0.way,
                value = is0.value,
                unit = is0.unit,
                default = is0.defaultValue,
                enabled = one != null,
                sprung = options.sprung,
                says = is0.says,
                name = one?.id.orEmpty(),
            )
        }
        setPieces(parts, listOf(listOf(0, 1)))
    }

    private val XyTarget.named: String get() = heardName(id, label.ifEmpty { id })

    override fun partsRenamed() {
        build()
        dress()
    }

    private fun axisWord(axis: Int) = word(if (axis == 0) Word.PartX else Word.PartY)

    // --- What is chosen below it

    private val told = listOf(0, 1).map { axis -> { index: Int -> picked(axis, index) } }

    private fun dress() {
        if (id.isEmpty()) return
        choosers.forEachIndexed { axis, one ->
            one.toOthers = if (label.isEmpty()) "" else word(Word.LabelAndPart, label, axisWord(axis))
            one.take(
                ArxSelectOptions(
                    label = axisWord(axis),
                    id = id + if (axis == 0) "-x-target" else "-y-target",
                    choices = all.map { Choice(it.named, it.id) },
                    chosen = all.indexOfFirst { it.id == idOf(axis) },
                    onChange = told[axis],
                ),
            )
        }
    }

    private fun picked(axis: Int, index: Int) {
        val wanted = all.getOrNull(index)?.id ?: return
        val mine = idOf(axis)
        if (wanted == mine) return
        val other = idOf(1 - axis).let { if (it == wanted) mine else it } // They are swapped
        val done = if (axis == 0) choose(wanted, other) else choose(other, wanted)
        if (!done) dress() else if (!isGone) options.onChoose?.invoke(x, y)
    }

    override fun reachChanged() {
        for (one in choosers) {
            one.whyDisabled = whyDisabled
            one.enabled = enabled
        }
    }

    // --- What a person does

    override fun partChanged(index: Int) {
        val target = idOf(index)
        val value = pieces[index].value
        keep(target, value)
        options.onChange?.invoke(target, value)
    }

    override fun released() {
        if (options.sprung) for (axis in 0..1) pieces.getOrNull(axis)?.let { landPart(axis, it.way.rest(it.default)) }
    }

    private var dragged = false

    override fun touch(touch: Touch): Boolean {
        if (touch.phase != Touch.Phase.Drag) {
            val was = dragged
            dragged = false
            if (was && touch.phase != Touch.Phase.Down && options.sprung && held) stage?.letGo()
            return false
        }
        if (!dragged && !plane.contains(touch.x - touch.dx, touch.y - touch.dy) || !canUse(0)) return false
        if (holdPart(takenIn(0))) {
            dragged = true
            goTo(touch.x, touch.y)
        }
        return true
    }

    override fun tapped(x: Float, y: Float) {
        // A tap holds nothing for long enough to move a spring
        if (plane.contains(x, y)) reachPart(takenIn(0)) { if (!options.sprung) goTo(x, y) } else if (usable) stage?.tappedBeside()
    }

    private fun goTo(x: Float, y: Float) {
        val box = inner
        putUnder(0, (x - box.x) / max(1f, box.w))
        if (holding && usable) putUnder(1, (box.bottom - y) / max(1f, box.h))
    }

    private fun putUnder(axis: Int, share: Float) {
        if (!usable(axis)) return
        fingerOn(axis)
        landPart(axis, pieces[axis].way.under(shareOf(share)))
    }

    /** What both axes are for, with their values, in words. */
    override val reads: String
        get() {
            val each = (0..1).map { axis ->
                val one = targetOf(axis)
                word(Word.NameAndValue, one?.named ?: axisWord(axis), if (one == null) word(Word.NotSet) else heard(written(axis)))
            }
            return word(Word.LabelAndValue, called, joined(each))
        }

    override fun voice(): Voice = Voice(reads)

    // Both values. Where only one has words for where it is, it says which one that is
    private val aside: String
        get() {
            val both = listOf(written(0), written(1))
            val only = both.indices.singleOrNull { both[it].isNotEmpty() } ?: return joined(both)
            val name = targetOf(only)?.let { writtenName(it.id, it.named) }.orEmpty()
            return if (name.isEmpty()) both[only] else word(Word.NameAndValue, name, both[only])
        }

    // --- How it looks

    private val size: Float get() = if (options.size > 0.dp) options.size.value else theme.px(Sizes.xyFieldField)

    private fun wide(width: Float) = if (this.width == Width.Natural) min(size, theme.metrics.column.value) else width

    private fun high(width: Float) = min(size, max(width, if (theme.tiny) size else 0f))

    private val apart: Float get() = if (theme.tiny) 1f else theme.px(16)
    private val below: Float get() = if (options.canChoose) apart + max(theme.control(Size.Medium), contentTall) else 0f

    override fun contentBox(width: Float): Box = wide(width).let { Box(0f, theme.titleHigh + high(it) + apart, it, 0f) }

    override fun measure(width: Float?): Extent {
        val wide = wide(width ?: 0f)
        return Extent(wide, theme.titleHigh + high(wide) + below)
    }

    private val plane: Box get() = Box(0f, theme.titleHigh, wide, tall - theme.titleHigh - below)
    private val inner: Box get() = plane.inset(if (theme.tiny) 4f else theme.px(20))

    override fun stopBox(stop: Int): Box = plane

    // Around the line that it goes along
    override fun partMark(part: String): PartMark? {
        val axis = named(part)
        if (axis < 0) return null
        val (x, y) = spot(pieces[0].value, pieces[1].value)
        return theme.lineMark(plane, x, y, axis == 1)
    }

    override fun stopRadius(stop: Int): Float = min(theme.cardRadius, theme.px(20))

    // Where values of both are on it
    private fun spot(x: Float, y: Float): Pair<Float, Float> =
        inner.let { it.x + pieces[0].way.place(x) * it.w to it.bottom - pieces[1].way.place(y) * it.h }

    override fun paint(pen: Pen) {
        if (pieces.size < 2) return
        val t = theme
        val tiny = t.tiny
        val bit = t.skin.oneBit
        val box = plane
        pen.title(label, aside, wide, behind, held)
        val look = controlLook(t, if (bit) Variant.Outline else Variant.Soft, Tone.Neutral, Now(disabled = !enabled), behind).copy(deep = false)
        pen.box(box, stopRadius(0), look)
        val ground = if (look.filled) look.fill else behind
        val line = if (bit) Color.White else Colour.readable(t.colors.outline.rgb, ground.rgb, 1.5f).color
        val color = if (bit) Color.White else Colour.readable(t.tone(options.tone).color.rgb, ground.rgb, 3f).color
        val thick = if (tiny) 1f else max(1f, t.px(2))
        for (axis in 0..1) pen.marks(axis, ground, line, color)
        val (x, y) = spot(pieces[0].value, pieces[1].value)
        val part = inHand
        val now = if (bit) Color.White else t.on(ground).focus
        // Along what the dial moves. The way that nothing can go now is dim: x goes along the line that lies, and y along the one that stands
        if (part != 1) {
            val way = Box(box.x + thick, y - thick / 2, box.w - 2 * thick, if (part == 0) 2 * thick else thick)
            pen.part(can(pieces[0].name), way) { pen.rect(way, 0f, if (part == 0) now else line) }
        }
        if (part != 0) {
            val way = Box(x - thick / 2, box.y + thick, if (part == 1) 2 * thick else thick, box.h - 2 * thick)
            pen.part(can(pieces[1].name), way) { pen.rect(way, 0f, if (part == 1) now else line) }
        }
        val radius = if (tiny) 3f else t.metrics.thumb / 2
        pen.disc(x, y, radius + if (tiny) 1f else t.px(3), ground)
        pen.part(canUse(0), Box(x - radius, y - radius, 2 * radius, 2 * radius)) { pen.disc(x, y, radius, color) }
        if (!options.sprung) return
        val (restX, restY) = spot(pieces[0].run { way.rest(default) }, pieces[1].run { way.rest(default) }) // Where it goes back to
        if (abs(restX - x) > 0.5f || abs(restY - y) > 0.5f) pen.circle(restX, restY, radius, thick, line)
    }

    // The marks of each: across the field, with their words at the edge
    private fun Pen.marks(axis: Int, ground: Color, line: Color, color: Color) {
        val t = theme
        val box = plane
        val inside = inner
        val one = pieces[axis]
        val on = one.way.markAt(one.value)
        for (mark in one.way.marks) {
            val share = one.way.place(mark.value ?: continue)
            val at = if (axis == 1) inside.bottom - share * inside.h else inside.x + share * inside.w
            val ink = if (t.skin.oneBit) Color.White else if (mark == on) color else Colour.mix(ground.rgb, line.rgb, 70).color
            if (t.tiny) {
                rect(if (axis == 1) Box(box.x + 1, at, 2f, 1f) else Box(at, box.bottom - 3, 1f, 2f), 0f, ink)
                continue
            }
            rect(if (axis == 1) Box(inside.x, at, inside.w, 1f) else Box(at, inside.y, 1f, inside.h), 0f, ink)
            val room = min(t.small.width(mark.word) + 1, inside.w / 2)
            val words = if (axis == 1) {
                Box(inside.right - room, at - t.small.cap - t.px(5), room, t.small.cap)
            } else {
                Box((at + t.px(5)).coerceIn(box.x + t.px(4), max(box.x + t.px(4), inside.right - room)), inside.y, room, t.small.cap)
            }
            if (mark.word.isNotEmpty() && words.y > box.y) text(t.small, mark.word, words, Align.Left, t.on(ground).muted)
        }
    }

    @Composable
    override fun Present(options: ArxXyFieldOptions, modifier: Modifier, reach: Reach, values: Values, content: (@Composable () -> Unit)?) {
        super.Present(options, modifier, reach, values, if (options.canChoose) ({ Choosers() }) else null)
    }

    @Composable
    private fun Choosers() {
        Layout(content = { choosers.forEach { Place(it) } }) { measurables, constraints ->
            val gap = ((if (theme.tiny) 2f else theme.px(10)) * density).roundToInt()
            val each = max(0, (constraints.maxWidth - gap) / 2)
            val placed = measurables.map { it.measure(Constraints.fixedWidth(each)) }
            layout(constraints.maxWidth, placed.maxOfOrNull { it.height } ?: 0) {
                placed.forEachIndexed { i, one -> one.place(i * (each + gap), 0) }
            }
        }
    }
}

// --- A surface --------------------------------------------------------------------------------------------------------

/** What is on an [ArxXyzSurface]. */
public enum class SurfaceMode(internal val word: Word) {
    /** Rows and columns of pads, which light. */
    Pads(Word.SurfacePads),

    /** Faders beside each other. */
    Faders(Word.SurfaceFaders),

    /** Eight places of a drum kit, as large as they matter. */
    Drums(Word.SurfaceDrums),

    /** Nothing. */
    Free(Word.SurfaceFree),
}

/** One pad of an [ArxXyzSurface]. */
@Immutable
public data class SurfacePad(
    /** Its id. Made from the label, or `pad-1` and so on. */
    val id: String = "",
    /** On it. */
    val label: String = "",
    /** It is lit, as the app says. Pressing it changes nothing about that. */
    val lit: Boolean = false,
    /** A colour of its own in place of the tone. */
    val color: Color? = null,
    /** What it plays, for the app: a touch says it again. Its name is written if there is no label. -1: none. */
    val note: Int = -1,
)

/** One fader of an [ArxXyzSurface]. */
@Immutable
public data class SurfaceFader(
    /** Its id. Made from the label, or `fader-1` and so on. */
    val id: String = "",
    /** At its lower end. */
    val label: String = "",
    /** From 0 to 1. */
    val value: Float = 0f,
    /** A colour of its own in place of the tone. */
    val color: Color? = null,
)

/** One finger on an [ArxXyzSurface]. */
@Immutable
public data class SurfaceTouch(
    /** The number of the finger until it is gone. [Finger.DIAL] is the dial. */
    val finger: Int = 0,
    /** The id of the pad or the fader that it came down on, and it stays that. Empty: none. */
    val on: String = "",
    /** The note of that pad, or -1. */
    val note: Int = -1,
    /** From 0 to 1, to the right. On a pad it is where on that, and else where on the surface. */
    val x: Float = 0f,
    /** The same, up. */
    val y: Float = 0f,
    /** From 0 to 1. Null: the hardware doesn't say. */
    val pressure: Float? = null,
    /** At its beginning how hard it came down, and at its end how fast it went up. Null: nobody measured it. */
    val speed: Float? = null,
)

/**
 * What an app can do with an [ArxXyzSurface] after it was made. What is touched goes straight to the app, with how hard as far as the hardware says that, and never through the registry. Each
 * touch that began ends once, whatever happens meanwhile, also if the surface is gone. Others get which pads are lit, where the faders are, and its mode.
 */
@Stable
public class ArxXyzSurfaceState : ComponentState<ArxXyzSurfaceOptions>(ArxXyzSurfaceOptions()), ArxReads {
    // Where one of the drums lies. The notes are those of General MIDI's percussion on channel 10. What is played most is largest, and nearest to the player
    private class Drum(val id: String, val note: Int, val word: Word, val x: Float, val y: Float, val w: Float, val h: Float)

    // A finger, with where on the surface it is, and on which place
    private data class Down(val touch: SurfaceTouch, val place: Int, val x: Float, val y: Float)

    private var mode0 by mutableStateOf(SurfaceMode.Pads)
    private var given = emptyList<SurfacePad>()
    private var filled by mutableStateOf(emptyList<SurfacePad>())
    private var sliders by mutableStateOf(emptyList<SurfaceFader>())
    private var down by mutableStateOf(emptyList<Down>())

    // Values from before the activity was made again
    private var kept = emptyMap<String, Float>()

    /** What it is now. */
    public val mode: SurfaceMode get() = mode0

    /** What is on it now, the one that came first at the front. */
    public val touches: List<SurfaceTouch> get() = down.map { it.touch }

    /** The pads that there are in this mode. */
    public val pads: List<SurfacePad> get() = filled

    /** Its faders, each with where it is. */
    public val faders: List<SurfaceFader> get() = sliders

    /** Another one. Every touch ends. Doesn't call back. */
    public fun setMode(mode: SurfaceMode) {
        if (mode == mode0) return
        endAll()
        if (held) stage?.letGo()
        mode0 = mode
        fill()
        changed()
    }

    /** Others. A touch stays that of its pad, by the id. */
    public fun setPads(pads: List<SurfacePad>) {
        given = pads.toList()
        val before = filled
        fill()
        if (hasPads) down = down.map { one -> one.copy(place = before.getOrNull(one.place)?.let { was -> filled.indexOfFirst { it.id == was.id } } ?: -1) }
        changed()
    }

    /** Lights one of them, or puts it out. False if there is none with this id. */
    public fun light(pad: String, lit: Boolean): Boolean {
        val there = filled.any { it.id == pad }
        if (!there) return false
        filled = filled.map { if (it.id == pad) it.copy(lit = lit) else it }
        given = if (given.any { it.id == pad } || mode0 == SurfaceMode.Drums) given.map { if (it.id == pad) it.copy(lit = lit) else it } else filled
        changed()
        return true
    }

    /** Moves one of the faders. False if there is none with this id. Doesn't call back. */
    public fun setFader(fader: String, value: Float): Boolean {
        val one = sliders.find { it.id == fader } ?: return false
        if (waits(fader) { setFader(fader, value) }) return true
        if (value.isFinite() && one.value != shareOf(value)) {
            sliders = sliders.map { if (it.id == fader) it.copy(value = shareOf(value)) else it }
            changed()
        }
        return true
    }

    /** Where one of them is, from 0 to 1. Null if there is none with this id. */
    public fun fader(fader: String): Float? = sliders.find { it.id == fader }?.value

    override val name: String get() = "xyz_surface"
    override val wantedId: String get() = idOr(options.id, options.label, "surface")
    override val width: Width get() = options.width
    override val ownName: String get() = label.ifEmpty { word(Word.Surface) }
    override val isTogether: Boolean get() = true
    override val idEnds: List<String> get() = listOf(MODE) + sliders.map { "-${it.id}" }
    private val columns: Int get() = options.columns.coerceIn(1, 16)
    private val rows: Int get() = options.rows.coerceIn(1, 16)
    private val hasPads: Boolean get() = mode0 == SurfaceMode.Pads || mode0 == SurfaceMode.Drums
    private val hasFaders: Boolean get() = mode0 == SurfaceMode.Faders
    private val modes: List<SurfaceMode> get() = options.modes.distinct().let { if (mode0 in it) it else listOf(mode0) + it }

    override fun labelOf(options: ArxXyzSurfaceOptions): String = options.label

    override fun accept(last: ArxXyzSurfaceOptions?, now: ArxXyzSurfaceOptions) {
        if (last == null && !restored) mode0 = now.mode
        if (last?.faders != now.faders) {
            // Without any it has those that one has that is made so, wherever others were
            val had = if (last != null && now.faders.isEmpty()) emptyMap() else kept + sliders.associate { it.id to it.value }
            kept = emptyMap()
            val all = now.faders.ifEmpty { List(FADERS) { SurfaceFader() } }
            val ids = unique(all.mapIndexed { i, one -> one.id.ifEmpty { idOf(one.label) }.ifEmpty { "fader-${i + 1}" } })
            sliders = all.mapIndexed { i, one -> one.copy(id = ids[i], value = had[ids[i]] ?: shareOf(one.value)) }
        }
        if (last?.pads != now.pads || last.columns != now.columns || last.rows != now.rows) setPads(if (last?.pads != now.pads) now.pads else given)
    }

    override fun sayingOf(options: ArxXyzSurfaceOptions): Any? = options.mode to options.faders

    // Without faders of its own the app says nothing about where they are
    override fun assign(now: ArxXyzSurfaceOptions, first: Boolean) {
        setMode(now.mode)
        now.faders.zip(sliders).forEach { (said, one) -> setFader(one.id, said.value) }
    }

    override fun save(): Any? = arrayListOf(mode0.ordinal, ArrayList(sliders.map { arrayListOf(it.id, it.value) }))

    override fun restore(saved: Any) {
        val (mode, values) = (saved as? List<*>)?.takeIf { it.size == 2 } ?: return
        mode0 = SurfaceMode.entries.getOrNull(mode as? Int ?: return) ?: return
        kept = (values as? List<*>).orEmpty().mapNotNull { one -> (one as? List<*>)?.let { (id, value) -> (id as? String ?: return@let null) to (value as? Float ?: return@let null) } }.toMap()
    }

    // The pads that there are in this mode
    private fun fill() {
        filled = when (mode0) {
            SurfaceMode.Drums -> DRUMS.map { drum ->
                val said = given.find { it.id == drum.id } ?: SurfacePad(drum.id)
                said.copy(note = if (said.note < 0) drum.note else said.note, label = said.label.ifEmpty { word(drum.word) })
            }
            SurfaceMode.Pads -> {
                val all = List(columns * rows) { given.getOrElse(it) { SurfacePad() } }
                val ids = unique(all.mapIndexed { i, one -> one.id.ifEmpty { idOf(one.label) }.ifEmpty { "pad-${i + 1}" } })
                all.mapIndexed { i, one -> one.copy(id = ids[i]) }
            }
            else -> emptyList()
        }
    }

    private fun padName(pad: Int): String = filled[pad].run {
        label.ifEmpty { if (note in 0 until Music.NOTES) noteText(note, options.middleC, options.flats) else word(Word.PadN, "${pad + 1}") }
    }

    private fun nameOfFader(fader: Int): String = sliders[fader].label.ifEmpty { word(Word.FaderN, "${fader + 1}") }

    // --- What fingers do

    /** A finger came down there. Those on this screen the stage hands in itself. */
    public fun fingerDown(finger: Finger) {
        fingerUp(finger.id)
        if (!usable || down.any { it.touch.finger == finger.id } || finger.x !in 0f..1f || finger.y !in 0f..1f) return
        val place = placeUnder(finger.x, finger.y)
        if (mode0 != SurfaceMode.Free && place < 0) return // Between two pads
        val on = if (place < 0) "" else if (hasPads) filled[place].id else sliders[place].id
        val touch = SurfaceTouch(finger.id, on, if (hasPads) filled[place].note else -1, pressure = shareOrNull(finger.pressure), speed = shareOrNull(finger.speed))
        val one = Down(touch, place, finger.x, finger.y).placed()
        down = down + one
        options.onStart?.invoke(one.touch)
        if (down.any { it.touch.finger == finger.id }) follow(one)
    }

    /** It is somewhere else, or presses harder or less. All of it is said anew each time. */
    public fun fingerMove(finger: Finger) {
        val was = down.find { it.touch.finger == finger.id } ?: return
        if (!finger.x.isFinite() || !finger.y.isFinite()) return
        if (!usable) return endAll()
        val now = was.copy(touch = was.touch.copy(pressure = shareOrNull(finger.pressure)), x = shareOf(finger.x), y = shareOf(finger.y)).placed()
        if (now == was) return
        down = down.map { if (it === was) now else it }
        if (now.touch == was.touch) return
        options.onMove?.invoke(now.touch)
        if (down.any { it.touch.finger == finger.id }) follow(now)
    }

    /** It is gone, or was taken away. [speed] is how fast it went up, from 0 to 1, if somebody measured that. */
    public fun fingerUp(finger: Int, speed: Float? = null) {
        down.find { it.touch.finger == finger }?.let { end(it, speed) }
    }

    private fun end(one: Down, speed: Float?) {
        down = down.filter { it !== one }
        // No finger has its fader any more
        if (hasFaders && down.none { it.place == one.place }) sliders.getOrNull(one.place)?.let { handGone(it.id) }
        val told = options.onEnd ?: return
        val touch = one.touch.copy(speed = shareOrNull(speed))
        owe { told(touch) }
    }

    // One that begins in between, in a callback, isn't meant
    private fun endAll(): Unit = down.toList().forEach { one -> if (down.any { it === one }) end(one, null) }

    // A finger on a fader has it
    private fun follow(one: Down) {
        if (!hasFaders || one.place !in sliders.indices) return
        handHas(sliders[one.place].id)
        put(one.place, Units.rounded(one.y, EACH))
    }

    // Where on its pad, or on all of it
    private fun Down.placed(): Down {
        val all = surface
        val box = if (hasPads && place in filled.indices) stopBox(place) else all
        val right = ((all.x + x * all.w - box.x) / max(1f, box.w)).coerceIn(0f, 1f)
        val up = ((box.bottom - (all.bottom - y * all.h)) / max(1f, box.h)).coerceIn(0f, 1f)
        return copy(touch = touch.copy(x = right, y = up))
    }

    private fun placeUnder(x: Float, y: Float): Int {
        val all = surface
        val px = min(all.x + x * all.w, all.right - 0.01f)
        val py = min(all.bottom - y * all.h, all.bottom - 0.01f)
        return (0 until stops).firstOrNull { stopBox(it).contains(px, py) } ?: -1
    }

    // From a person, or another program: calls back if it is another one
    private fun put(fader: Int, value: Float): Boolean {
        val one = sliders[fader]
        val to = shareOf(value)
        if (to == one.value) return false
        sliders = sliders.mapIndexed { i, had -> if (i == fader) one.copy(value = to) else had }
        changed()
        outdated(one.id)
        if (!isGone) options.onFader?.invoke(one.id, to)
        return true
    }

    override val pending: Boolean get() = down.isNotEmpty()

    override fun covered(): Unit = endAll()

    override fun removed(): Unit = endAll()

    // --- The dial

    override val stops: Int get() = if (hasPads) filled.size else if (hasFaders) sliders.size else 0
    override val holds: Boolean get() = hasFaders
    override val upIsMore: Boolean get() = hasFaders
    override val heldDown: Boolean get() = hasPads
    override val takesFingers: Boolean get() = true
    override val takesMoves: Boolean get() = true

    override fun nameOf(stop: Int): Any? = if (hasPads) filled.getOrNull(stop)?.let { "pad" to it.id } else if (hasFaders) sliders.getOrNull(stop)?.let { "fader" to it.id } else null

    // A pad is touched in its middle as long as the dial is down on it, and nobody can say how hard
    override fun pushed(down: Boolean) {
        fingerUp(Finger.DIAL)
        val stop = stage?.focusedStop ?: return
        if (!down || !hasPads || stop !in filled.indices) return
        val all = surface
        val box = stopBox(stop)
        fingerDown(Finger(Finger.DIAL, (box.cx - all.x) / max(1f, all.w), (all.bottom - box.cy) / max(1f, all.h)))
    }

    override fun activate(stop: Int) {
        if (!hasPads) return
        pushed(true)
        fingerUp(Finger.DIAL)
    }

    override fun turned(steps: Int) {
        val stop = stage?.focusedStop ?: return
        if (hasFaders && stop in sliders.indices) put(stop, Units.stepped(sliders[stop].value, EACH, steps.coerceIn(-1000, 1000)))
    }

    // --- Fingers on this screen

    private fun fingerOf(touch: Touch): Finger {
        val box = surface
        return Finger(touch.finger.toInt(), (touch.x - box.x) / max(1f, box.w), (box.bottom - touch.y) / max(1f, box.h), touch.pressure)
    }

    override val isTouched: Boolean get() = true

    override fun takesTouch(x: Float, y: Float): Boolean = true

    override fun touch(touch: Touch): Boolean {
        val id = touch.finger.toInt()
        when (touch.phase) {
            Touch.Phase.Down -> {
                if (!surface.contains(touch.x, touch.y)) return false
                stage?.keepDown(this)
                fingerDown(fingerOf(touch))
                return down.any { it.touch.finger == id }
            }
            Touch.Phase.Drag -> {
                if (down.none { it.touch.finger == id }) return false
                fingerMove(fingerOf(touch))
                return true
            }
            else -> {
                stage?.letUp(this)
                fingerUp(id)
            }
        }
        return false
    }

    override fun tapped(x: Float, y: Float) {
        val stop = (0 until stops).firstOrNull { stopBox(it).contains(x, y) }
        if (stop != null) stage?.take(this, stop, holds) else if (!surface.contains(x, y)) stage?.tappedBeside() // The touch has said all else
    }

    // --- To others

    override fun describe(): List<Affordance> {
        val list = if (!hasPads) emptyList() else listOf(
            about(Kind.List).copy(
                items = filled.mapIndexed { i, one -> Item(one.id, padName(i), one.lit) },
                total = filled.size,
                focused = stage?.takeIf { it.focused === this }?.focusedStop?.takeIf { it in filled.indices } ?: -1,
            ),
        )
        val mode = about(Kind.List).copy(
            id = id + MODE,
            label = word(Word.LabelAndPart, called, word(Word.PartMode)),
            items = modes.map { Item(it.name.lowercase(), word(it.word), it == mode0) },
            total = modes.size,
            focused = modes.indexOf(mode0),
        ).asChoice()
        return list + (if (hasFaders) sliders.indices.map(::range) else emptyList()) + mode
    }

    private fun range(fader: Int): Affordance = about(Kind.Range).copy(
        id = "$id-${sliders[fader].id}",
        label = word(Word.LabelAndPart, called, nameOfFader(fader)),
        value = sliders[fader].value,
        min = 0f,
        max = 1f,
        step = EACH,
    )

    override fun perform(id: String, operation: Operation): Outcome {
        val end = id.removePrefix(this.id)
        if (end.isEmpty()) { // Going to a pad is all that others can do: pressing one is an event, and they would be late
            val now = stage?.takeIf { it.focused === this }?.focusedStop ?: -1
            val to = when (operation) {
                is Operation.Focus -> if (operation.index in filled.indices) operation.index else return Outcome.BadArguments
                is Operation.Move -> now.plus(operation.by, filled.lastIndex).also { if (it == now) return Outcome.NoEffect }
                else -> return Outcome.Unsupported
            }
            stage?.turnTo(this, to)
            return Outcome.Done
        }
        if (end == MODE) return choose(operation)
        val fader = if (hasFaders) sliders.indexOfFirst { end == "-${it.id}" } else -1
        if (fader < 0) return Outcome.Unknown
        return when (operation) {
            is Operation.Nudge -> if (put(fader, Units.stepped(sliders[fader].value, EACH, operation.steps.coerceIn(-1000, 1000)))) Outcome.Done else Outcome.NoEffect
            is Operation.Set -> if (operation.option.isNotEmpty() || !operation.value.isFinite()) {
                Outcome.BadArguments
            } else {
                Outcome.Done.also { put(fader, Units.rounded(operation.value, EACH)) }
            }
            else -> Outcome.Unsupported
        }
    }

    private fun choose(operation: Operation): Outcome {
        if (operation is Operation.Move || operation is Operation.Focus) return Outcome.NoEffect
        val wanted = (operation as? Operation.Select ?: return Outcome.Unsupported).option
        val to = if (wanted.isEmpty()) mode0 else modes.find { it.name.lowercase() == wanted } ?: return Outcome.UnknownOption
        if (to != mode0) {
            setMode(to)
            if (!isGone) options.onMode?.invoke(to)
        }
        return Outcome.Done
    }

    /** What it is, which pads are lit, and where its faders are, in words. */
    override val reads: String
        get() {
            val says = mutableListOf(word(mode0.word))
            if (mode0 == SurfaceMode.Pads) says += word(Word.ColumnsAndRows, "$columns", "$rows")
            val lit = filled.indices.filter { filled[it].lit }.map(::padName)
            if (lit.isNotEmpty()) says += word(Word.NameAndValue, word(Word.Lit), joined(lit))
            if (hasFaders) sliders.forEachIndexed { i, one -> says += word(Word.NameAndValue, nameOfFader(i), percentOf(one)) }
            return word(Word.LabelAndValue, called, joined(says))
        }

    private fun percentOf(fader: SurfaceFader) = numberText(fader.value * 100, 1f, PERCENT)

    override fun voice(): Voice = Voice(called)

    override fun voices(): List<Voice> = when {
        hasPads -> filled.mapIndexed { i, one ->
            Voice(padName(i), Part.Button, state = if (one.lit) word(Word.Lit) else null, enabled = enabled, press = { reach(i) }, key = one.id, box = { stopBox(i) })
        }
        hasFaders -> sliders.indices.map { i -> voiceOf(range(i)) { stopBox(i) }.copy(state = percentOf(sliders[i]), key = sliders[i].id) }
        else -> emptyList()
    }

    // --- How it looks

    private val head: Float get() = if (label.isEmpty()) 0f else theme.titleHigh
    private val surface: Box get() = Box(0f, head, wide, tall - head)

    override fun measure(width: Float?): Extent =
        Extent(width ?: theme.metrics.column.value, head + if (options.height > 0.dp) options.height.value else theme.px(Sizes.xyzSurfaceHeight))

    override fun stopBox(stop: Int): Box {
        if (stop !in 0 until stops) return Box.None
        val all = surface
        val gap = if (theme.tiny) 1f else theme.px(6)
        // Edges first, so that no gap is wider than another
        fun part(x: Float, y: Float, w: Float, h: Float) = Box(all.x + x * (all.w + gap), all.y + y * (all.h + gap), w * (all.w + gap) - gap, h * (all.h + gap) - gap)
        if (mode0 == SurfaceMode.Drums) return DRUMS[stop].run { part(x, y, w, h) }
        val across = if (hasFaders) stops else columns
        val along = if (hasFaders) 1 else rows
        return part((stop % across).toFloat() / across, (stop / across).toFloat() / along, 1f / across, 1f / along)
    }

    override fun stopRadius(stop: Int): Float = min(theme.controlRadius(stopBox(stop).h), theme.px(14))

    private fun lookOf(lit: Boolean, color: Color?): CellLook = theme.on(behind).cell(Lit(lit, 1f, color = color), options.tone, theme, behind)

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val bit = t.skin.oneBit
        val all = surface
        val at = focusedStop
        if (head > 0) pen.title(label, if (at !in 0 until stops) "" else if (hasPads) padName(at) else percentOf(sliders[at]), wide, behind, held)
        val off = lookOf(false, null)
        val line = if (tiny) 1f else max(1f, t.px(2))
        if (stops == 0) {
            val radius = if (tiny) 0f else t.px(16)
            pen.rect(all, radius, off.line)
            pen.rect(all.inset(line), max(0f, radius - line), off.fill)
        }
        for (i in 0 until stops) if (hasPads) pen.pad(i, line) else pen.fader(i, line)
        for (one in down) {
            val pad = if (hasPads) filled.getOrNull(one.place)?.takeIf { it.lit } else null
            val ground = if (pad != null) lookOf(true, pad.color).fill else off.fill
            val color = if (bit) (if (pad != null) Color.Black else Color.White) else Colour.readable(t.colors.focus.rgb, ground.rgb, 3f).color
            pen.press(all.x + one.x * all.w, all.bottom - one.y * all.h, one.touch.pressure, color, ground)
        }
    }

    private fun Pen.pad(i: Int, line: Float) {
        val t = theme
        val one = filled[i]
        val look = lookOf(one.lit, one.color)
        val box = stopBox(i)
        val inside = box.inset(line)
        rect(box, stopRadius(i), look.line)
        rect(inside, max(0f, stopRadius(i) - line), look.fill)
        if (t.tiny || one.label.isEmpty() && one.note < 0) return
        val words = padName(i)
        val face = if (t.text.width(words) + t.px(12) <= inside.w) t.text else t.small
        val all = face.wrap(words, inside.w - t.px(8), (inside.h / max(1f, face.line)).toInt().coerceIn(1, 2))
        val high = face.cap + (all.size - 1) * face.line
        lines(face, all, Box(inside.x + t.px(4), inside.cy - high / 2, inside.w - t.px(8), high), Align.Center, look.ink)
    }

    private fun Pen.fader(i: Int, line: Float) {
        val t = theme
        val tiny = t.tiny
        val bit = t.skin.oneBit
        val one = sliders[i]
        val look = lookOf(false, null)
        val box = stopBox(i)
        val inside = box.inset(line)
        val radius = max(0f, stopRadius(i) - line)
        val color = one.color ?: t.tone(options.tone).color
        rect(box, stopRadius(i), look.line)
        rect(inside, radius, look.fill)
        val high = one.value * inside.h
        val light = if (bit) Color.White else Colour.mix(look.fill.rgb, color.rgb, 70).color
        rect(Box(inside.x, inside.bottom - high, inside.w, high), min(radius, high / 2), light)
        // Its end is what counts
        rect(Box(inside.x, inside.bottom - max(high, line), inside.w, max(if (tiny) 1f else t.px(4), line)), 0f, if (bit) Color.White else Colour.readable(color.rgb, look.fill.rgb, 3f).color)
        if (tiny || one.label.isEmpty()) return
        val under = high > t.small.cap + t.px(12)
        val ink = if (bit) (if (under) Color.Black else Color.White) else Colour.readable(t.colors.background.on.rgb, (if (under) light else look.fill).rgb, 4.5f).color
        text(t.small, one.label, Box(inside.x + t.px(2), inside.bottom - t.small.cap - t.px(10), inside.w - t.px(4), t.small.cap), Align.Center, ink)
    }

    private companion object {
        const val MODE = "-mode"
        const val FADERS = 4

        // How far a step of a fader goes
        const val EACH = 0.01f
        val DRUMS = listOf(
            Drum("crash", 49, Word.DrumCrash, 0f, 0f, 0.25f, 0.3f),
            Drum("tom_high", 50, Word.DrumTomHigh, 0.25f, 0f, 0.25f, 0.3f),
            Drum("tom_low", 45, Word.DrumTomLow, 0.5f, 0f, 0.25f, 0.3f),
            Drum("ride", 51, Word.DrumRide, 0.75f, 0f, 0.25f, 0.3f),
            Drum("hat", 42, Word.DrumHat, 0f, 0.3f, 0.3f, 0.35f),
            Drum("snare", 38, Word.DrumSnare, 0.3f, 0.3f, 0.4f, 0.35f),
            Drum("hat_open", 46, Word.DrumHatOpen, 0.7f, 0.3f, 0.3f, 0.35f),
            Drum("kick", 36, Word.DrumKick, 0f, 0.65f, 1f, 0.35f),
        )
    }
}
