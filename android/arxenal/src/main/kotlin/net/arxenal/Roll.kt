package net.arxenal

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.dp
import net.arxenal.math.Colour
import net.arxenal.math.Music
import net.arxenal.math.RangeScale
import net.arxenal.math.Travel
import net.arxenal.math.Units
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.round
import kotlin.math.roundToInt

/** One note of an [ArxPianoRoll]. */
@Immutable
public data class RollNote(
    /** Its id. Left out: `note-1` and so on. */
    val id: String = "",
    /** Its number, from 0 to 127. */
    val note: Int = 60,
    /** Quarters from the beginning. */
    val at: Float = 0f,
    /** Quarters. */
    val length: Float = 1f,
    /** From 1 to 127. How strong its colour is. */
    val velocity: Int = 100,
)

/** All that was done to the notes of an [ArxPianoRoll] until a hand let go, to however many of them. To undo it an app puts back [before], by the ids. */
@Immutable
public data class RollEdit(
    /** Of all notes that are other ones, new or gone. */
    val ids: List<String> = emptyList(),
    /** As they were. Those that are new aren't here. */
    val before: List<RollNote> = emptyList(),
    /** As they are. Those that are gone aren't here. */
    val after: List<RollNote> = emptyList(),
)

/**
 * What an app can do with an [ArxPianoRoll] after it was made. A press takes a note: turning moves it, after the next press it changes its pitch, after the one after that its
 * length, and with [velocities][ArxPianoRollOptions.velocities] then how hard it is played. Those that are selected go with it. One that is shortened to nothing is gone when it is
 * let go of, and not before.
 */
@Stable
public class ArxPianoRollState(notes: List<RollNote> = emptyList()) : ComponentState<ArxPianoRollOptions>(ArxPianoRollOptions()), ArxValueState, ArxReads {
    private enum class What(val end: String, val word: Word) {
        At("-at", Word.PartAt),
        Pitch("-pitch", Word.PartPitch),
        Length("-length", Word.PartLength),
        Velocity("-velocity", Word.PartVelocity),
    }

    // The buttons below it, which are places of the dial after the one that adds
    private enum class Tool(val sign: Icon?, val word: Word) {
        Several(Icons.several, Word.RollSeveral),
        Split(Icons.split, Word.PartSplit),
        Remove(Icons.trash, Word.PartRemove),
        Closer(null, Word.PartZoom),
        CloserNotes(null, Word.PartZoomNotes),
    }

    // By what a finger has it
    private enum class Grip { None, Body, Start, End, Velocity, View, Around }

    // So much for several at once. `start` moves where they begin, and leaves their ends
    private class Shift(val at: Float = 0f, val start: Float = 0f, val length: Float = 0f, val note: Int = 0, val velocity: Int = 0)

    private var all by mutableStateOf(notes)
    private var what by mutableStateOf(What.At)
    private var played by mutableStateOf<Float?>(null)
    private var loop by mutableStateOf<Pair<Float, Float>?>(null)
    private var division by mutableFloatStateOf(0.25f)
    private var picked by mutableStateOf(emptyList<String>())

    // These are selected as well, as the app or a person said, and there are no such notes yet, or no more
    private var waiting = emptyList<String>()

    // A press selects one more, or leaves it
    private var several by mutableStateOf(false)
    private var named = 0

    // What shows: how many times closer, and from where on
    private var close by mutableFloatStateOf(1f)
    private var first by mutableFloatStateOf(0f)
    private var closeNotes by mutableFloatStateOf(1f)
    private var lowest by mutableIntStateOf(0)

    // How the notes were when the hand began that has them now. Null while none does
    private var start: List<RollNote>? = null

    /** What it has, from the first on. */
    public val notes: List<RollNote> get() = all.filter { it.length > 0 }.sorted()

    /** The ids of those that are selected. */
    public val selected: List<String> get() = picked

    /**
     * Others, or the same with other values. The dial stays on its note, by the id. Doesn't call back. In the middle of a drag it is how the edit begins, unless it only says
     * again what `onChange` told.
     */
    public fun setNotes(notes: List<RollNote>) {
        if (waits { setNotes(notes) }) return // The notes are one thing, and a finger is changing them
        val to = if (begun) fitted(notes) else notes
        if (to == this.notes) return // One that is nothing by now is there for the hand that holds it
        all = to
        sortPicked()
        if (start != null) start = to
        changed()
    }

    /** Quarters from the beginning, as the app says. Null: it isn't shown. */
    public fun setPlayhead(at: Float?) {
        played = at.orUnknown()
    }

    /** From where to where it is played again and again, in quarters, as the app says. Null: it isn't shown. */
    public fun setLoop(from: Float?, to: Float?) {
        loop = if (from != null && to != null && from.isFinite() && to.isFinite() && to > from) from to to else null
    }

    /** The division that a hand goes by, in quarters. What is none is a sixteenth, as in the options. Notes that are there stay where they are, and as long as they are, also those that are shorter. */
    public fun setSnap(snap: Float) {
        val to = if (snap > 0 && snap.isFinite()) snap else 0.25f
        if (to == division) return
        division = to
        lookAt(wanted)
        changed()
    }

    /** Selects these and no others. Doesn't call back. */
    public fun select(ids: List<String>) {
        val there = if (begun) ids.distinct().filter { find(it) >= 0 } else ids
        waiting = emptyList()
        if (there == picked) return
        picked = there
        changed()
    }

    /** How many times closer it is in time and in pitch, and from which quarter and which note on it shows. Doesn't call back. */
    public fun setView(zoom: Float, view: Float, zoomNotes: Float, viewNotes: Int) {
        // A finger that moves what is seen has that, and not the notes
        if (!waits(VIEW) { setView(zoom, view, zoomNotes, viewNotes) }) lookAt(zoom, view, zoomNotes, viewNotes)
    }

    private class View(val zoom: Float, val view: Float, val zoomNotes: Float, val viewNotes: Int)

    // What was asked for last, also what there is no room for now. There may be, once it has other ends
    private var wanted = View(1f, 0f, 1f, 0)

    private fun lookAt(to: View): Unit = lookAt(to.zoom, to.view, to.zoomNotes, to.viewNotes)

    private fun lookAt(zoom: Float, view: Float, zoomNotes: Float, viewNotes: Int) {
        val before = shown()
        wanted = View(if (zoom.isFinite()) zoom else close, view, if (zoomNotes.isFinite()) zoomNotes else closeNotes, viewNotes)
        close = if (zoom.isFinite()) zoom.coerceIn(1f, CLOSEST) else close
        closeNotes = if (zoomNotes.isFinite()) zoomNotes.coerceIn(1f, CLOSEST) else closeNotes
        first = (if (view.isFinite()) view else 0f).coerceIn(0f, max(0f, length - span))
        lowest = viewNotes.coerceIn(low, max(low, high - rows + 1))
        if (before != shown()) changed()
    }

    private fun shown() = listOf(close, first, closeNotes, lowest)

    /**
     * Cuts these notes there, in quarters, or each in its middle. What is too short stays whole. The first part keeps the id. As a person does it, so it calls back.
     *
     * @return false, and nothing done, if one of them isn't there.
     */
    public fun split(ids: List<String>, at: Float? = null): Boolean {
        if (ids.isEmpty() || ids.any { find(it) < 0 }) return false
        val more = mutableListOf<RollNote>()
        val short = snap * 0.999f
        val cut = all.map { one ->
            if (one.id !in ids) return@map one
            val end = one.at + one.length
            val middle = Units.rounded(one.at + one.length / 2, snap)
            val to = if (at != null && at.isFinite()) at else if (middle <= one.at) middle + snap else middle
            if (to - one.at < short || end - to < short) return@map one
            more += one.copy(id = "", at = to, length = end - to)
            one.copy(length = to - one.at)
        }
        if (more.isNotEmpty()) edit { all = fitted(cut + more) }
        return true
    }

    /** Takes them away, as a person does it. False, and nothing done, if one of them isn't there. */
    public fun removeNotes(ids: List<String>): Boolean {
        if (ids.isEmpty() || ids.any { find(it) < 0 }) return false
        if (holdsNote && all.getOrNull(focusedNote)?.id in ids) stage?.letGo()
        edit {
            all = all.filter { it.id !in ids }
            sortPicked()
        }
        return true
    }

    override val name: String get() = "piano_roll"
    override val wantedId: String get() = idOr(options.id, options.label, "roll")
    override val width: Width get() = options.width
    override val ownName: String get() = label.ifEmpty { word(Word.Roll) }
    override val isTogether: Boolean get() = true
    private val parts0: List<What> get() = if (options.velocities) What.entries else What.entries - What.Velocity
    private val tools: List<Tool> get() = if (options.tools) Tool.entries else emptyList()
    override val idEnds: List<String>
        get() = listOf(ADD, REMOVE) + if (options.tools) listOf(SPLIT, CHANGE, ZOOM, ZOOM_NOTES) else all.flatMap { one -> parts0.map { "-${one.id}${it.end}" } }
    private val low: Int get() = options.from.coerceIn(0, Music.NOTES - 1)
    private val high: Int get() = options.to.coerceIn(low, Music.NOTES - 1)
    private val snap: Float get() = division
    private val length: Float get() = max(snap, if (options.length.isFinite()) options.length else 0f)

    // How much of it shows
    private val span: Float get() = length / close
    private val rows: Int get() = ((high - low + 1) / closeNotes).roundToInt().coerceIn(1, high - low + 1)

    override fun labelOf(options: ArxPianoRollOptions): String = options.label

    override fun accept(last: ArxPianoRollOptions?, now: ArxPianoRollOptions) {
        if (last?.playhead != now.playhead) setPlayhead(now.playhead)
        if (last?.loopFrom != now.loopFrom || last?.loopTo != now.loopTo) setLoop(now.loopFrom, now.loopTo)
        if (last?.snap != now.snap) division = if (now.snap > 0 && now.snap.isFinite()) now.snap else 0.25f
        all = fitted(all)
        // Where somebody is, and what they selected, is theirs until the app says something else
        val says = last != null || !restored
        if (says && last?.selected != now.selected) {
            selectAll(now.selected)
        }
        if (last == null || last.zoom != now.zoom || last.view != now.view || last.zoomNotes != now.zoomNotes || last.viewNotes != now.viewNotes) {
            if (says) setView(now.zoom, now.view, now.zoomNotes, now.viewNotes)
        }
        lookAt(wanted)
    }

    override fun sayingOf(options: ArxPianoRollOptions): Any? = options.notes

    override fun assign(now: ArxPianoRollOptions, first: Boolean) {
        setNotes(now.notes)
        if (!saysAll || first) return
        // Of what it is told of it says each time what is so, and saying nothing is a no
        if (now.onSelect != null) selectAll(now.selected)
        if (now.onView != null) setView(now.zoom, now.view, now.zoomNotes, now.viewNotes)
    }

    private fun selectAll(ids: List<String>) {
        select(ids)
        waiting = ids.filter { find(it) < 0 }
    }

    override fun save(): Any? =
        arrayListOf(ArrayList(notes.map { arrayListOf(it.id, it.note, it.at, it.length, it.velocity) }), ArrayList(picked), close, first, closeNotes, lowest)

    override fun restore(saved: Any) {
        val had = (saved as? List<*>)?.takeIf { it.size == 6 } ?: return
        all = (had[0] as? List<*>)?.mapNotNull { one ->
            val (id, note, at, length, velocity) = one as? List<*> ?: return@mapNotNull null
            RollNote(id as? String ?: return, note as? Int ?: return, at as? Float ?: return, length as? Float ?: return, velocity as? Int ?: return)
        } ?: return
        picked = (had[1] as? List<*>)?.filterIsInstance<String>().orEmpty()
        close = had[2] as? Float ?: 1f
        first = had[3] as? Float ?: 0f
        closeNotes = had[4] as? Float ?: 1f
        lowest = had[5] as? Int ?: 0
        wanted = View(close, first, closeNotes, lowest)
    }

    // From the first on, and from the lowest where several begin together
    private fun List<RollNote>.sorted() = sortedWith(compareBy(RollNote::at, RollNote::note))

    private fun fit(one: RollNote, canBeNothing: Boolean): RollNote {
        // One that is shorter than the grid stays so: the grid says how far a hand goes, and not what a note is
        val long = if (one.length.isFinite()) one.length else snap
        val least = if (long > 0) min(long, snap) else snap
        val at = (if (one.at.isFinite()) one.at else 0f).coerceIn(0f, max(0f, length - least))
        return one.copy(
            note = one.note.coerceIn(low, high),
            at = at,
            length = min(max(long, if (canBeNothing) 0f else least), length - at),
            velocity = one.velocity.coerceIn(1, 127),
        )
    }

    // Whoever makes one longer says nothing about where it begins, so it gets as long as there is room for it from there, and no shorter than it was
    private fun stays(one: RollNote, was: RollNote): RollNote =
        if (one.at == was.at && one.length > was.length) one.copy(length = max(was.length, min(one.length, length - one.at))) else one

    // Each with an id of its own: two with the same would be one to others. One without any that is as one here is that one, so that who says the same again
    // changes nothing
    private fun fitted(notes: List<RollNote>): List<RollNote> {
        val given = notes.mapTo(HashSet()) { it.id }
        val had = all.associateBy { it.id }
        val left = all.filterTo(mutableListOf()) { it.id.isNotEmpty() && it.id !in given }
        val seen = HashSet<String>()
        return notes.map { one ->
            val to = fit(one, false)
            if (one.id.isNotEmpty() && seen.add(one.id)) return@map to
            val was = if (one.id.isEmpty()) left.firstOrNull { it.copy(id = "") == to.copy(id = "") }?.also(left::remove) else null
            var id = was?.id.orEmpty()
            while (id.isEmpty() || was == null && (id in given || id in had)) id = "note-${++named}"
            seen += id
            to.copy(id = id)
        }.sorted()
    }

    private fun find(id: String) = all.indexOfFirst { it.id == id }

    // Those of the selected that aren't there wait until they are: one that comes back is the one that it was
    private fun sortPicked() {
        val (there, gone) = (picked + waiting).distinct().partition { find(it) >= 0 }
        picked = there
        waiting = gone
    }

    private fun tell() {
        outdated()
        if (!isGone) options.onChange?.invoke(notes)
    }

    // What a hand does until it lets go is one edit. So is what others do, unless a hand has something here: then it belongs to that
    private fun beginEdit() {
        if (start == null) start = all
    }

    private fun endEdit() {
        val before = start?.associateBy { it.id } ?: return
        start = null
        val after = all.associateBy { it.id }
        val other = before.values.filter { after[it.id] != it }
        val new = all.filter { it.id !in before }
        val edit = RollEdit(other.map { it.id } + new.map { it.id }, other, other.mapNotNull { after[it.id] } + new)
        if (edit.ids.isNotEmpty() && !isGone) options.onEdit?.invoke(edit)
    }

    private fun edit(act: () -> Unit) {
        beginEdit()
        act()
        changed()
        tell()
        if (!holdsNote) endEdit()
    }

    private val holdsNote: Boolean get() = held && stage?.focusedStop in all.indices

    // From a person: calls back if it is another one
    private fun put(index: Int, to: RollNote, canBeNothing: Boolean): Boolean {
        val one = fit(stays(to, all[index]), canBeNothing)
        if (one == all[index]) return false
        all = all.mapIndexed { i, had -> if (i == index) one else had }
        changed()
        tell()
        return true
    }

    // Those that go with this one
    private fun with(id: String): List<String> = if (id in picked) picked else listOf(id)

    // Several keep their distances: they go as far as the first of them can
    private fun shift(ids: List<String>, from: List<RollNote>, by: Shift, canBeNothing: Boolean = true): Boolean {
        val were = from.filter { it.id in ids }
        if (were.isEmpty()) return false
        val earliest = were.minOf { it.at }
        val at = by.at.coerceIn(-earliest, max(0f, were.minOf { length - it.at - min(it.length, length) }))
        val begin = max(-earliest, by.start)
        val pitch = by.note.coerceIn(min(0, low - were.minOf { it.note }), max(0, high - were.maxOf { it.note }))
        fun exact(number: Double) = (round(number * 1e6) / 1e6).toFloat() // 0.1 and 0.2 are 0.3
        val now = were.associate { one ->
            val moved = min(begin, one.length).toDouble() // Its beginning goes no further than its end
            val to = one.copy(
                note = one.note + pitch,
                at = if (at + moved == 0.0) one.at else exact(one.at.toDouble() + at + moved),
                length = exact(one.length.toDouble() - moved + by.length),
                velocity = one.velocity + by.velocity,
            )
            one.id to fit(stays(to, one), canBeNothing)
        }
        val to = all.map { now[it.id] ?: it }
        if (to == all) return false
        all = to
        changed()
        tell()
        return true
    }

    // After the last one, or after those that are selected, as high and as long as the last of them
    private fun next(): RollNote {
        val last = all.lastOrNull { it.id in picked } ?: all.lastOrNull() ?: return fit(RollNote(), false)
        val at = last.at + last.length
        return fit(last.copy(id = "", at = if (at >= length - snap / 2) 0f else at), false)
    }

    // Where it is by now. Doesn't call back
    private fun add(one: RollNote): Int {
        val before = all.mapTo(HashSet()) { it.id }
        all = fitted(all + one.copy(id = ""))
        changed()
        return all.indexOfFirst { it.id !in before }
    }

    // By a person: calls back if they are others
    private fun pick(ids: List<String>) {
        val before = picked
        select(ids)
        if (picked != before && !isGone) options.onSelect?.invoke(picked)
    }

    // --- The dial

    private fun toolAt(stop: Int): Tool? = tools.getOrNull(stop - all.size - 1)

    override val stops: Int get() = all.size + 1 + tools.size
    override val holds: Boolean get() = stage?.takeIf { it.focused === this }?.let { holdsAt(it.focusedStop) } ?: (all.isNotEmpty() && !several)

    override fun holdsAt(stop: Int): Boolean = if (stop in all.indices) !several else toolAt(stop).let { it == Tool.Closer || it == Tool.CloserNotes }

    override fun nameOf(stop: Int): Any? = if (stop == all.size) ADD else toolAt(stop) ?: all.getOrNull(stop)?.id

    override fun taken() {
        what = What.At
        val one = all.getOrNull(stage?.focusedStop ?: return) ?: return
        beginEdit()
        if (options.tools && one.id !in picked) pick(listOf(one.id))
    }

    override fun nextPart(): Boolean {
        if (stage?.focusedStop !in all.indices) return false
        val next = parts0.getOrNull(what.ordinal + 1) ?: return false
        what = next
        return true
    }

    override fun stopReached(stop: Int): Unit = show(stop)

    // By what an app said of the notes, which tells it nothing
    override fun stopShifted(stop: Int) = Unit

    // Which tool is on is a person's, and no app is told
    internal val takesSeveral: Boolean get() = several

    override fun activate(stop: Int) {
        val one = all.getOrNull(stop)
        when {
            one != null -> pick(if (one.id in picked) picked - one.id else picked + one.id) // It selects several
            stop == all.size -> addAndHold(next())
            else -> when (toolAt(stop)) {
                Tool.Several -> several = !several
                Tool.Split -> splitPicked()
                Tool.Remove -> removeNotes(picked)
                else -> Unit
            }
        }
    }

    // What is done to it before it is let go of belongs to that
    private fun addAndHold(one: RollNote) {
        beginEdit()
        val index = add(one)
        several = false
        stage?.focus(this, index, true)
        tell()
        if (!holdsNote) endEdit()
    }

    // Where it plays now, if that is in one of them, or else in the middle of each
    private fun splitPicked() {
        val at = played?.takeIf { now -> all.any { it.id in picked && now > it.at && now < it.at + it.length } }
        split(picked, at?.let { Units.rounded(it, snap) })
    }

    override fun turned(steps: Int) {
        val stop = stage?.focusedStop ?: return
        val by = steps.coerceIn(-100_000, 100_000)
        val tool = toolAt(stop)
        if (tool != null) return comeCloser(tool == Tool.CloserNotes, by)
        val one = all.getOrNull(stop) ?: return
        val ids = with(one.id)
        if (ids.size < 2) {
            put(stop, moved(one, what, by), true)
            stage?.takeIf { it.focused === this }?.let { show(it.focusedStop) }
            return
        }
        shift(
            ids,
            all,
            when (what) {
                What.At -> Shift(at = Units.stepped(one.at, snap, by) - one.at)
                What.Pitch -> Shift(note = by.coerceIn(-Music.NOTES, Music.NOTES))
                What.Length -> Shift(length = Units.stepped(one.length, snap, by) - one.length)
                What.Velocity -> Shift(velocity = by.coerceIn(-127, 127))
            },
        )
    }

    private fun moved(one: RollNote, what: What, by: Int) = when (what) {
        What.At -> one.copy(at = Units.stepped(one.at, snap, by))
        What.Pitch -> one.copy(note = (one.note + by.coerceIn(-Music.NOTES, Music.NOTES)).coerceIn(low, high))
        What.Length -> one.copy(length = Units.stepped(one.length, snap, by))
        What.Velocity -> one.copy(velocity = one.velocity + by.coerceIn(-127, 127))
    }

    // What is nothing by now is gone, and the others are in their order again. Then the app hears of all of it as one
    override fun released() {
        val next = notes
        if (next != all) {
            all = next
            sortPicked()
            changed()
        }
        endEdit()
    }

    // --- What shows

    // By a person, or another program
    private fun viewFrom(zoom: Float, view: Float, zoomNotes: Float, low: Int) {
        val before = shown()
        lookAt(zoom, view, zoomNotes, low)
        wanted = View(close, first, closeNotes, lowest)
        if (before == shown()) return
        outdated(VIEW)
        if (!isGone) options.onView?.invoke(close, first, closeNotes, lowest)
    }

    // What is in the middle stays there, or the note that was selected
    private fun comeCloser(inPitch: Boolean, steps: Int) {
        val kept = picked.firstOrNull()?.let { all.getOrNull(find(it)) }
        if (inPitch) {
            val to = CLOSER.moved(closeNotes, steps)
            viewFrom(close, first, to, (kept?.note ?: (lowest + rows / 2)) - ((high - low + 1) / to / 2).roundToInt())
        } else {
            val to = CLOSER.moved(close, steps)
            viewFrom(to, (if (kept != null) kept.at + kept.length / 2 else first + span / 2) - length / to / 2, closeNotes, lowest)
        }
    }

    // Goes there if it isn't in view
    private fun show(index: Int) {
        val one = all.getOrNull(index) ?: return
        val away = one.at < first || one.at + min(one.length, span / 2) > first + span
        val view = if (away) floor((one.at - span / 8) / snap) * snap else first
        val from = if (one.note < lowest) one.note else if (one.note >= lowest + rows) one.note - rows + 1 else lowest
        if (view != first || from != lowest) viewFrom(close, view, closeNotes, from)
    }

    // --- To others

    private fun pitch(note: Int) = noteText(note, options.middleC, options.flats)

    // "C3, beat 1, 0.5 long"
    private fun words(one: RollNote) = word(Word.RollNote, pitch(one.note), numberText(one.at + 1, snap), numberText(one.length, snap))

    /** What it has, note by note. */
    override val reads: String
        get() = word(
            Word.LabelAndValue,
            called,
            if (all.isEmpty()) word(Word.NoPoints) else sentences(all.map { joined(words(it), if (it.id in picked) word(Word.RollSelected) else "") }),
        )

    // On which note somebody is, or -1
    private val focusedNote: Int get() = stage?.takeIf { it.focused === this }?.focusedStop?.takeIf { it in all.indices } ?: -1

    private fun part(end: String, kind: Kind, label: Word) =
        about(kind).copy(id = id + end, label = word(Word.LabelAndPart, called, word(label)), changed = false, now = "") // The list says so

    private fun range(one: RollNote, what: What): Affordance {
        val which = word(Word.LabelAndPart, called, words(one))
        val to = part("-${one.id}${what.end}", Kind.Range, what.word).copy(label = word(Word.LabelAndPart, which, word(what.word)))
        return when (what) {
            What.At -> to.copy(value = one.at, min = 0f, max = length - if (one.length > 0) min(one.length, snap) else snap, step = snap)
            What.Pitch -> to.copy(value = one.note.toFloat(), min = low.toFloat(), max = high.toFloat(), says = pitch(one.note))
            What.Length -> to.copy(value = one.length, min = min(one.length, snap), max = length - one.at, step = snap)
            What.Velocity -> to.copy(value = one.velocity.toFloat(), min = 1f, max = 127f)
        }
    }

    private fun zoomOf(inPitch: Boolean): Affordance {
        val value = if (inPitch) closeNotes else close
        return part(if (inPitch) ZOOM_NOTES else ZOOM, Kind.Range, if (inPitch) Word.PartZoomNotes else Word.PartZoom).copy(
            value = value,
            min = CLOSER.min,
            max = CLOSER.max,
            step = CLOSER.step,
            steps = CLOSER.steps,
            at = CLOSER.at(value),
            scale = CLOSER.scale,
            default = 1f,
            passing = true,
        )
    }

    override fun describe(): List<Affordance> {
        val list = about(Kind.List).copy(items = all.map { Item(it.id, words(it), it.id in picked) }, total = all.size, focused = focusedNote)
        val add = part(ADD, Kind.Action, Word.PartAdd)
        // Of notes that are there
        fun of(end: String, label: Word) = part(end, Kind.Action, label).let { it.copy(enabled = it.enabled && all.isNotEmpty()) }
        // With tools there may be hundreds of notes, and what is said names those that it is for
        if (options.tools) return listOf(list, add, of(REMOVE, Word.PartRemove), of(SPLIT, Word.PartSplit), of(CHANGE, Word.PartChange), zoomOf(false), zoomOf(true))
        return listOf(list) + all.flatMap { one -> parts0.map { range(one, it) } } + listOf(add, of(REMOVE, Word.PartRemove).copy(chooseFrom = id))
    }

    override fun voice(): Voice = Voice(called)

    // Each note has a range for what can be changed of it, which share its room, and an action that takes it away. With tools only those that are selected have, and the others are
    // one thing each to press, as far as they are in view
    override fun voices(): List<Voice> = all.flatMapIndexed { i, one ->
        val more = listOf(word(Word.Remove) to { if (usable) removeNotes(listOf(one.id)) }).let { if (options.tools) it + (word(Word.PartSplit) to { if (usable) split(listOf(one.id)) }) else it }
        when {
            !options.tools || one.id in picked -> parts0.map { what ->
                voiceOf(range(one, what)) { stopBox(i).let { Box(it.x, it.y + it.h * what.ordinal / parts0.size, it.w, it.h / parts0.size) } }.copy(actions = more, key = one.id + what.end)
            }
            isInView(one) -> listOf(Voice(words(one), Part.Button, selected = false, enabled = enabled, press = { reach(i) }, actions = more, key = one.id, box = { stopBox(i) }))
            else -> emptyList()
        }
    } + Voice(word(Word.LabelAndPart, called, word(Word.PartAdd)), Part.Button, enabled = enabled, press = { reach(all.size) }, key = ADD, box = ::addBox) + tools.map { tool ->
        val stop = all.size + 1 + tool.ordinal
        fun called(what: Word) = word(Word.LabelAndPart, called, word(what))
        when (tool) {
            Tool.Several -> Voice(called(tool.word), Part.Switch, several, enabled = enabled, press = { reach(stop) })
            Tool.Split -> Voice(called(tool.word), Part.Button, enabled = enabled && picked.isNotEmpty(), press = { reach(stop) })
            Tool.Remove -> Voice(called(tool.word), Part.Button, enabled = enabled && picked.isNotEmpty(), press = { reach(stop) })
            Tool.Closer -> voiceOf(zoomOf(false))
            Tool.CloserNotes -> voiceOf(zoomOf(true))
        }.copy(key = tool, box = { toolBox(tool) })
    }

    override fun perform(id: String, operation: Operation): Outcome {
        val end = id.removePrefix(this.id)
        if (end.isEmpty()) return choose(operation)
        if (options.tools && (end == ZOOM || end == ZOOM_NOTES)) return zoomed(end == ZOOM_NOTES, operation)
        if (end == ADD || end == REMOVE || options.tools && (end == SPLIT || end == CHANGE)) {
            val text = (operation as? Operation.Invoke ?: return Outcome.Unsupported).option
            return when (end) {
                ADD -> added(text)
                REMOVE -> removed(text)
                SPLIT -> cut(text)
                else -> change(text)
            }
        }
        if (options.tools) return Outcome.Unknown
        for ((i, one) in all.withIndex()) for (what in parts0) if (end == "-${one.id}${what.end}") return operate(i, one, what, operation)
        return Outcome.Unknown
    }

    private fun zoomed(inPitch: Boolean, operation: Operation): Outcome {
        val now = if (inPitch) closeNotes else close
        val to = when (operation) {
            is Operation.Nudge -> CLOSER.moved(now, operation.steps).also { if (it == now) return Outcome.NoEffect }
            is Operation.Set -> {
                val at = operation.at
                if (operation.option.isNotEmpty() || at == null && !operation.value.isFinite()) return Outcome.BadArguments
                if (at != null) CLOSER.value(at.coerceIn(0, CLOSER.steps)) else CLOSER.taken(operation.value, now)
            }
            else -> return Outcome.Unsupported
        }
        if (inPitch) viewFrom(close, first, to, lowest) else viewFrom(to, first, closeNotes, lowest)
        return Outcome.Done
    }

    private fun operate(index: Int, one: RollNote, what: What, operation: Operation): Outcome {
        val set = operation is Operation.Set
        val to = when (operation) {
            is Operation.Nudge -> moved(one, what, operation.steps.coerceIn(-100_000, 100_000))
            is Operation.Set -> {
                if (operation.option.isNotEmpty() || !operation.value.isFinite()) return Outcome.BadArguments
                val whole = operation.value.coerceIn(0f, 127f).roundToInt()
                when (what) {
                    What.At -> one.copy(at = Units.rounded(operation.value, snap))
                    What.Pitch -> one.copy(note = whole)
                    What.Length -> one.copy(length = Units.rounded(operation.value, snap))
                    What.Velocity -> one.copy(velocity = whole)
                }
            }
            else -> return Outcome.Unsupported
        }
        beginEdit()
        val other = put(index, to, false)
        if (!isGone && !holdsNote) released()
        return if (other || set) Outcome.Done else Outcome.NoEffect
    }

    private fun choose(operation: Operation): Outcome {
        val now = focusedNote
        val to = when (operation) {
            is Operation.Move -> {
                if (all.isEmpty()) return Outcome.NoEffect
                val to = now.plus(operation.by, all.size - 1)
                if (to == now) return Outcome.NoEffect
                to
            }
            is Operation.Focus -> if (operation.index in all.indices) operation.index else return Outcome.BadArguments
            is Operation.Select -> {
                if (all.isEmpty()) return Outcome.NoEffect
                val to = if (operation.option.isEmpty()) now else find(operation.option)
                if (to < 0) return Outcome.UnknownOption
                to
            }
            else -> return Outcome.Unsupported
        }
        stage?.turnTo(this, to)
        return Outcome.Done
    }

    private fun number(text: String?): Float? = text?.takeIf(NUMBER::matches)?.toFloatOrNull()?.takeIf(Float::isFinite)

    private fun pieces(text: String, between: Char = ' ') = text.split(between).filter(String::isNotEmpty)

    // "C3 1 0.5 90": the note, the beat it begins at, from 1, how many it lasts, and how hard it is
    private fun added(text: String): Outcome {
        var one = next()
        if (text.isNotEmpty()) {
            val words = text.split(' ')
            val note = Music.parseNote(words[0], options.middleC)
            val at = number(words.getOrNull(1))
            val lasts = if (words.size > 2) number(words[2]) else one.length
            val hard = if (words.size > 3) number(words[3]) else one.velocity.toFloat()
            if (words.size > (if (options.velocities || options.tools) 4 else 3) || note == null || at == null || lasts == null || hard == null) return Outcome.BadArguments
            if (note !in low..high || at < 1 || at >= length + 1 || lasts <= 0 || hard < 1 || hard > 127) return Outcome.BadArguments
            one = one.copy(note = note, at = at - 1, length = lasts, velocity = hard.roundToInt())
        }
        edit { add(one) }
        return Outcome.Done
    }

    private fun removed(text: String): Outcome {
        val ids = if (options.tools) pieces(text) else listOf(text)
        return if (ids.isEmpty() || ids[0].isEmpty()) Outcome.BadArguments else if (removeNotes(ids)) Outcome.Done else Outcome.UnknownOption
    }

    // "note-1 note-4", or with "at 2.5" after them
    private fun cut(text: String): Outcome {
        var ids = pieces(text)
        var at: Float? = null
        if (ids.size > 2 && ids[ids.size - 2] == "at") {
            at = (number(ids.last()) ?: return Outcome.BadArguments) - 1
            if (at < 0) return Outcome.BadArguments
            ids = ids.dropLast(2)
        }
        if (ids.isEmpty()) return Outcome.BadArguments
        val before = all
        return if (!split(ids, at)) Outcome.UnknownOption else if (all == before) Outcome.NoEffect else Outcome.Done
    }

    // "note-1 note-4: at +0.5, note -2, length 1, velocity 90". With a sign it is so much more or less, and without one it is that. Where one begins and how high it is can be said that
    // way for one note only: several would be on top of each other. All of it is done or nothing
    private fun change(text: String): Outcome {
        val ids = pieces(text.substringBefore(':'))
        val parts = pieces(text.substringAfter(':', ""), ',').map(::pieces).filter { it.isNotEmpty() }
        if (':' !in text || ids.isEmpty()) return Outcome.BadArguments
        if (ids.any { find(it) < 0 }) return Outcome.UnknownOption
        if (parts.isEmpty()) return Outcome.BadArguments
        val first = all[find(ids[0])]
        var from = all
        var by = Shift()
        for (part in parts) {
            if (part.size != 2) return Outcome.BadArguments
            val (what, said) = part
            val more = said[0] == '+' || said[0] == '-'
            val value = number(said)
            val whole = value?.takeIf { it == floor(it) && abs(it) <= 127 }?.toInt()
            fun put(to: (RollNote) -> RollNote) {
                from = from.map { if (it.id in ids) to(it) else it }
            }
            if (!more && ids.size > 1 && (what == "at" || what == "note")) return Outcome.BadArguments
            by = when (what) {
                "at" -> { // Beats count from 1, as in what is added
                    if (value == null || !more && (value < 1 || value >= length + 1)) return Outcome.BadArguments
                    by.with(at = if (more) value else value - 1 - first.at)
                }
                "note" -> {
                    val pitch = if (more) whole else Music.parseNote(said, options.middleC)?.takeIf { it in low..high }?.minus(first.note)
                    by.with(note = pitch ?: return Outcome.BadArguments)
                }
                "length" -> {
                    if (value == null || !more && value <= 0) return Outcome.BadArguments
                    if (!more) put { it.copy(length = value) }
                    by.with(length = if (more) value else 0f)
                }
                "velocity" -> {
                    if (whole == null || !more && whole < 1) return Outcome.BadArguments
                    if (!more) put { it.copy(velocity = whole) }
                    by.with(velocity = if (more) whole else 0)
                }
                else -> return Outcome.BadArguments
            }
        }
        beginEdit()
        shift(ids, from, by, false) // It never removes one
        if (!isGone && !holdsNote) released()
        return Outcome.Done
    }

    private fun Shift.with(at: Float = this.at, length: Float = this.length, note: Int = this.note, velocity: Int = this.velocity) = Shift(at, start, length, note, velocity)

    // --- Where things are

    private val gap: Float get() = if (theme.tiny) 2f else theme.px(6)
    private val under: Float get() = theme.titleHigh + gap
    private val laneHigh: Float get() = if (options.velocities) theme.px(Sizes.pianoRollLane) else 0f
    private val below: Float get() = (if (options.velocities) laneHigh + gap else 0f) + if (options.tools) theme.px(Sizes.pianoRollTools) + 2 * gap else 0f

    override fun measure(width: Float?): Extent =
        Extent(width ?: theme.metrics.column.value, under + (if (options.height > 0.dp) options.height.value else theme.px(Sizes.pianoRollHeight)) + below)

    private val plot: Box get() = (if (theme.tiny) 4f else theme.px(22)).let { Box(it, under, wide - it, tall - under - below) }

    // How hard each is played
    private val lane: Box get() = plot.let { Box(it.x, it.bottom + gap, it.w, laneHigh) }

    private fun toolBox(tool: Tool): Box {
        val t = theme
        val high = t.px(Sizes.pianoRollTools)
        val apart = if (t.tiny) 1f else t.px(6)
        val small = if (t.tiny) 13f else t.px(52)
        val room = (wide - 3 * small - 4 * apart) / 2
        if (tool <= Tool.Remove) return Box(tool.ordinal * (small + apart), tall - high, small, high)
        return Box(3 * (small + apart) + (tool.ordinal - Tool.Closer.ordinal) * (room + apart), tall - high, room, high)
    }

    private fun xOf(at: Float): Float = plot.let { it.x + (at - first) / span * it.w }

    // All of it, also what isn't in view
    private fun boxOf(one: RollNote): Box {
        val box = plot
        val each = box.h / rows
        val x = xOf(one.at)
        return Box(x, box.y + (lowest + rows - 1 - one.note) * each, max(if (theme.tiny) 1f else 2f, xOf(one.at + one.length) - x - 1), max(1f, each))
    }

    // Nothing of it, at the edge that it is beyond, if it isn't in view
    private fun Box.inView(): Box {
        val all = plot
        val left = max(x, all.x)
        val top = max(y, all.y)
        val w = min(right, all.right) - left
        val h = min(bottom, all.bottom) - top
        return if (w <= 0.01f || h <= 0.01f) Box(x.coerceIn(all.x, max(all.x, all.right - 1)), y.coerceIn(all.y, max(all.y, all.bottom - 1)), 0f, 0f) else Box(left, top, w, h)
    }

    private fun isInView(one: RollNote): Boolean = boxOf(one).inView().w > 0

    private fun addBox(): Box = (theme.titleHigh - if (theme.tiny) 1f else theme.px(4)).let { Box(wide - it, 0f, it, it) }

    override fun stopBox(stop: Int): Box {
        val one = all.getOrNull(stop) ?: return toolAt(stop)?.let(::toolBox) ?: addBox()
        val box = boxOf(one).inView()
        return box.copy(w = max(1f, box.w), h = max(1f, box.h)).inset(if (theme.tiny) 0f else -theme.px(2))
    }

    override fun stopRadius(stop: Int): Float = if (theme.tiny) 0f else if (stop > all.size) theme.controlRadius(theme.px(Sizes.pianoRollTools)) else theme.px(4)

    // The one that it is on before one that it is near, and the one that is over the others first
    private fun noteUnder(x: Float, y: Float): Int {
        val near = if (theme.tiny) 1f else theme.px(6)
        if (!plot.inset(-near).contains(x, y)) return -1
        val there = all.indices.filter { boxOf(all[it]).inView().let { box -> box.w > 0 && box.inset(-near).contains(x, y) } }
        return there.lastOrNull { boxOf(all[it]).inView().contains(x, y) } ?: there.lastOrNull() ?: -1
    }

    // --- How it looks

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val bit = t.skin.oneBit
        val on = t.on(behind)
        val box = plot
        val more = addBox()
        val at = all.getOrNull(focusedStop)
        val says = when {
            // A picture alone doesn't say what a tool does, and on a tiny screen less than elsewhere
            at == null -> if (picked.size > 1) word(Word.RollNSelected, "${picked.size}") else toolAt(focusedStop)?.let { word(it.word) }.orEmpty()
            at.length <= 0 -> word(Word.Remove)
            !held || what == What.Pitch -> pitch(at.note)
            what == What.At -> word(Word.RollAt, numberText(at.at + 1, snap))
            what == What.Velocity -> word(Word.RollVelocity, "${at.velocity}")
            else -> word(Word.RollLength, numberText(at.length, snap))
        }
        pen.title(label, says, more.x - if (tiny) 2f else t.px(8), behind, at != null && held)
        pen.icon(Icons.plus, more.cx, more.cy, if (tiny) 7f else t.icon(Size.Small), t.markOf(Tone.Primary, behind))
        val each = box.h / rows
        for (i in 0 until rows) {
            val note = lowest + rows - 1 - i
            val top = box.y + each * i
            val black = Music.isBlack(note)
            val light = if (options.highlight.isEmpty()) !black else options.highlight.hasPitch(note)
            if (!bit && light) pen.rect(Box(box.x, top, box.w, each), 0f, on.lightlyPressed)
            val side = box.x - if (tiny) 1f else t.px(3)
            pen.rect(Box(0f, top, side, each), 0f, if (black) on.keys.black else on.keys.white)
            if (!tiny && note % 12 == 0) pen.rect(Box(0f, top + each - 1, side, 1f), 0f, on.keys.line)
        }
        pen.lines(box)
        pen.loop(box)
        val low = lane
        if (options.velocities) {
            pen.rect(low, 0f, if (bit) Color.Black else on.lightlyPressed)
            pen.rect(Box(low.x, low.bottom - 1, low.w, 1f), 0f, t.faint(behind))
        }
        // Those that are selected are over the others
        for (chosen in listOf(false, true)) all.forEachIndexed { i, one -> if (one.id in picked == chosen) pen.note(one, chosen, held && stage?.focusedStop == i, low) }
        played?.takeIf { it in first..first + span }?.let { head ->
            val thick = if (tiny) 1f else max(2f, t.px(3))
            pen.rect(Box(lineX(head) - thick / 2, box.y, thick, box.h), 0f, t.markOf(Tone.Danger, behind))
        }
        if (grip == Grip.Around) pen.dashes(aroundBox, if (bit) Color.White else on.focus, if (tiny) 1f else max(1f, t.px(2)))
        for (tool in tools) pen.tool(tool)
    }

    private fun lineX(at: Float): Float = plot.let { it.x + (at - first) / span * (it.w - 1) }

    // The division that notes begin on shows where there is room for it, then the beats, and the bars always
    private fun Pen.lines(box: Box) {
        val t = theme
        val bit = t.skin.oneBit
        val on = t.on(behind)
        val line = t.faint(behind)
        val end = first + span
        if (!t.tiny && !bit && box.w / span * snap >= t.px(14)) {
            val from = ceil(first / snap - 0.001f).toInt()
            for (i in 0..min((span / snap).toInt(), MOST_LINES)) {
                val at = (from + i) * snap
                if (abs(at - round(at)) > 0.001f && at < end) rect(Box(lineX(at), box.y, 1f, box.h), 0f, Colour.mix(behind.rgb, line.rgb, 55).color)
            }
        }
        val from = ceil(first - 0.001f).toInt()
        for (beat in from..min(floor(end + 0.001f).toInt(), from + MOST_LINES)) {
            val bar = beat % max(1, options.bar) == 0
            if (bar || !t.tiny) rect(Box(lineX(beat.toFloat()), box.y, if (bar && !t.tiny) max(1f, t.px(2)) else 1f, box.h), 0f, if (bar && !bit) on.outline else line)
        }
    }

    // Above the notes, with a line down at each end
    private fun Pen.loop(box: Box) {
        val (from, to) = loop ?: return
        val t = theme
        val color = t.markOf(Tone.Success, behind)
        val thick = if (t.tiny) 1f else max(2f, t.px(5))
        val left = xOf(from).coerceIn(box.x, box.right)
        val right = xOf(to).coerceIn(box.x, box.right)
        if (right > left) rect(Box(left, box.y - thick, right - left, thick), 0f, color)
        for (end in listOf(from, to)) if (end in first..first + span) rect(Box(lineX(end), box.y, if (t.tiny) 1f else max(1f, t.px(2)), box.h), 0f, color)
    }

    private fun Pen.note(one: RollNote, chosen: Boolean, taken: Boolean, low: Box) {
        val t = theme
        val tiny = t.tiny
        val bit = t.skin.oneBit
        val ink = t.on(behind).text
        val where = boxOf(one).inView()
        val strong = Colour.mix(behind.rgb, t.tone(options.tone).color.rgb, 45 + one.velocity * 55 / 127)
        val fill = if (bit) Color.White else Colour.readable(strong, behind.rgb, 2f).color
        if (low.h > 0 && one.at >= first - 0.001f && one.at < first + span) {
            val x = xOf(one.at)
            val high = max(1f, low.h * one.velocity / 127)
            val wide = if (tiny) 2f else max(3f, t.px(6))
            val color = if (!bit && (taken || chosen)) ink else fill
            rect(Box(x, low.bottom - high, wide, high), 0f, color)
            if (!tiny) disc(x + wide / 2, low.bottom - high, wide, color)
        }
        if (where.w <= 0) return
        if (bit) rect(where.inset(-1f), 0f, Color.Black)
        if (one.length <= 0) return frame(where.copy(w = max(if (tiny) 3f else t.px(8), where.w)), 0f, t.markOf(Tone.Danger, behind), 1f) // It will be gone
        val round = if (tiny) 0f else min(t.px(3), where.h / 3)
        rect(where, round, fill)
        if (chosen && bit) rect(where.inset(1f), 0f, Color.Black) else if ((taken || chosen) && !tiny) frame(where, round, ink, max(1f, t.px(2)))
    }

    private fun Pen.tool(tool: Tool) {
        val t = theme
        val tiny = t.tiny
        val lit = tool == Tool.Several && several
        val variant = if (lit) Variant.Solid else if (t.skin.oneBit) Variant.Outline else Variant.Soft
        val down = pressed && pressedStop == all.size + 1 + tool.ordinal
        val can = tool != Tool.Split && tool != Tool.Remove || picked.isNotEmpty()
        val look = controlLook(t, variant, if (lit) Tone.Primary else Tone.Neutral, Now(pressed = down, disabled = !enabled), behind).copy(deep = false)
        val face = box(toolBox(tool), stopRadius(all.size + 1), look)
        val ink = if (can) look.ink else t.on(if (look.filled) look.fill else behind).noFurther
        if (tool.sign != null) return icon(tool.sign, face.cx, face.cy, if (tiny) 9f else t.icon(Size.Small), ink)
        // How close it is. An arrow says in which direction
        val notes = tool == Tool.CloserNotes
        val size = if (tiny) 5f else t.px(10)
        val x = face.x + if (tiny) 5f else t.px(20)
        val y = face.cy
        val thin = if (tiny) 1f else max(2f, t.px(3))
        val back = if (tiny) 2f else t.px(5)
        fun stroke(along0: Float, across0: Float, along1: Float, across1: Float) =
            if (notes) line(x + across0, y + along0, x + across1, y + along1, thin, ink) else line(x + along0, y + across0, x + along1, y + across1, thin, ink)
        stroke(-size, 0f, size, 0f)
        for (side in listOf(-1, 1)) for (other in listOf(-1, 1)) stroke(side * size, 0f, side * (size - back), other * back)
        val value = if (notes) closeNotes else close
        val left = x + size + if (tiny) 1f else t.px(6)
        text(t.small, word(Word.Times, numberText(value, CLOSER.exact(value))), Box(left, face.y, face.right - left - if (tiny) 0f else t.px(4), face.h), Align.Center, ink)
    }

    // --- A finger

    private var grip by mutableStateOf(Grip.None)
    private var grabbed = ""

    // As they were when it came down, and what showed then
    private var before = emptyList<RollNote>()
    private var viewed = 0f to 0

    // From where to where it goes around notes
    private var around by mutableStateOf(Box.None)
    private val aroundBox: Box get() = around.run { Box(min(x, x + w), min(y, y + h), abs(w), abs(h)) }

    override fun touch(touch: Touch): Boolean {
        when (touch.phase) {
            Touch.Phase.Down -> grab(touch.x, touch.y)
            Touch.Phase.Drag -> return drag(touch)
            else -> {
                val was = grip
                grip = Grip.None
                if (was == Grip.Around && touch.phase == Touch.Phase.Up) {
                    val inside = aroundBox
                    fun meets(box: Box) = box.w > 0 && box.x < inside.right && box.right > inside.x && box.y < inside.bottom && box.bottom > inside.y
                    pick(picked + all.filter { it.id !in picked && meets(boxOf(it).inView()) }.map { it.id })
                } else if (was in ON_NOTE && touch.dragging && holdsNote) {
                    stage?.letGo()
                }
            }
        }
        return false
    }

    private fun grab(x: Float, y: Float) {
        grip = Grip.None
        grabbed = ""
        before = all
        viewed = first to lowest
        val low = lane
        if (low.h > 0 && low.contains(x, y)) { // The bar that is nearest, and of those the one that is selected
            val near = all.minByOrNull { abs(xOf(it.at) - x) * 2 + if (it.id in picked) 0 else 1 } ?: return
            if (abs(xOf(near.at) - x) > max(4f, theme.px(24))) return
            grip = Grip.Velocity
            grabbed = near.id
            return
        }
        val one = all.getOrNull(noteUnder(x, y))
        if (one != null) {
            val box = boxOf(one)
            val end = min(theme.px(12), box.w / 3)
            grabbed = one.id
            grip = if (x >= box.right - end) Grip.End else if (x < box.x + end) Grip.Start else Grip.Body
        } else if (options.tools && plot.contains(x, y)) {
            grip = if (several) Grip.Around else Grip.View
            around = Box(x, y, 0f, 0f)
        }
    }

    private fun drag(touch: Touch): Boolean {
        val box = plot
        val along = touch.dx / max(1f, box.w) * span
        val up = -(touch.dy * rows / max(1f, box.h)).roundToInt()
        when (grip) {
            Grip.None -> return false
            Grip.Around -> {
                around = around.copy(w = touch.x.coerceIn(box.x, box.right) - around.x, h = touch.y.coerceIn(box.y, box.bottom) - around.y)
                return true
            }
            Grip.View -> {
                if (close <= 1 && closeNotes <= 1) return false // All of it shows: this is for the page
                fingerHas(VIEW)
                viewFrom(close, viewed.first - along, closeNotes, viewed.second - up)
                return true
            }
            else -> Unit
        }
        val was = before.find { it.id == grabbed } ?: return false
        var index = find(grabbed)
        if (index < 0) return false
        several = false // Whoever drags one of them wants to move them
        if (!held || stage?.focusedStop != index) {
            if (!takeDial(index)) return true
            what = if (grip == Grip.Body) What.At else if (grip == Grip.Velocity) What.Velocity else What.Length
            index = find(grabbed) // Another one that was let go of may have changed the order
            if (index < 0) return true
        }
        fingerHas()
        val by = Units.rounded(along, snap)
        val ids = with(grabbed)
        if (grip == Grip.Body && ids.size < 2) {
            put(index, was.copy(at = was.at + by, note = was.note + up), true)
            return true
        }
        val hard = lane.let { ((it.bottom - touch.y) / max(1f, it.h) * 127).coerceIn(1f, 127f).roundToInt() } - was.velocity
        shift(
            ids,
            before,
            when (grip) {
                Grip.Start -> Shift(start = by)
                Grip.End -> Shift(length = by)
                Grip.Velocity -> Shift(velocity = hard)
                else -> Shift(at = by, note = up)
            },
        )
        return true
    }

    override fun tapped(x: Float, y: Float) {
        if (!usable) return
        val on = noteUnder(x, y)
        val box = plot
        val tool = tools.find { toolBox(it).contains(x, y) }
        val stage = stage ?: return
        when {
            addBox().contains(x, y) -> reach(all.size)
            tool != null -> {
                val less = x < toolBox(tool).cx
                val closer = tool > Tool.Remove
                reach(all.size + 1 + tool.ordinal) { if (closer) turned(if (less) -1 else 1) }
            }
            on >= 0 -> {
                val id = all[on].id
                if (!several && options.tools && id in picked && picked.size > 1) pick(listOf(id)) // Only this one from now on
                find(id).let { if (it >= 0) reach(it) }
            }
            !box.contains(x, y) -> stage.tappedBeside()
            several -> pick(emptyList())
            else -> stage.go(this, all.size, false) { // What was held before is done
                val at = floor((first + (x - box.x) / max(1f, box.w) * span) / snap + 0.001f) * snap
                addAndHold(next().copy(at = at, note = lowest + rows - 1 - ((y - box.y) * rows / max(1f, box.h)).toInt()))
            }
        }
    }

    private companion object {
        const val ADD = "-add"
        const val REMOVE = "-remove"
        const val SPLIT = "-split"
        const val CHANGE = "-change"
        const val ZOOM = "-zoom"
        const val ZOOM_NOTES = "-zoom-notes"

        // More than anybody could tell apart
        const val MOST_LINES = 4096

        // What a finger has that moves what is seen of it
        const val VIEW = "view"

        // Times, and in how many steps of the dial from all of it to there
        const val CLOSEST = 16f
        val CLOSER = Travel(1f, CLOSEST, 0.1f, RangeScale.Log, 8)
        val ON_NOTE = setOf(Grip.Body, Grip.Start, Grip.End, Grip.Velocity)
        val NUMBER = Regex("[+-]?([0-9]+[.]?[0-9]*|[.][0-9]+)([eE][+-]?[0-9]+)?")
    }
}
