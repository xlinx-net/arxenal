package net.arxenal

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import net.arxenal.math.MiddleC
import net.arxenal.math.Music
import net.arxenal.math.NoteParts
import net.arxenal.math.Parts
import kotlin.math.max

/** What a [MidiEvent] is. */
public enum class MidiKind {
    /** A key went down. */
    NoteOn,

    /** A key came up. */
    NoteOff,

    /** One key is pressed harder. */
    PolyPressure,

    /** A controller has another value. */
    Control,

    /** Another program. */
    Program,

    /** All keys are pressed harder. */
    Pressure,

    /** The pitch is bent. */
    Bend,

    /** The clock. */
    Clock,

    /** It starts. */
    Start,

    /** It goes on. */
    Continue,

    /** It stops. */
    Stop,

    /** What only one maker knows. */
    Sysex,

    /** Anything else. */
    Other,
}

/** What came in by MIDI, as the app read it. */
@Immutable
public data class MidiEvent(
    /** What it is. */
    val kind: MidiKind = MidiKind.Other,
    /** From 1 to 16. 0: it is for all of them. */
    val channel: Int = 0,
    /** The note, the controller, or the program from 0. */
    val number: Int = 0,
    /** Velocity, pressure, value, or a bend from -8192 to 8191. Of a [MidiKind.Sysex] how many bytes it has. */
    val value: Int = 0,
    /** When it came, in the app's words. */
    val at: String = "",
    /** Where from, in the app's words. */
    val port: String = "",
)

private val MESSAGES = mapOf(
    MidiKind.NoteOn to Word.MidiNoteOn,
    MidiKind.NoteOff to Word.MidiNoteOff,
    MidiKind.PolyPressure to Word.MidiPolyPressure,
    MidiKind.Control to Word.MidiControl,
    MidiKind.Program to Word.MidiProgram,
    MidiKind.Pressure to Word.MidiPressure,
    MidiKind.Bend to Word.MidiBend,
    MidiKind.Clock to Word.MidiClock,
    MidiKind.Start to Word.MidiStart,
    MidiKind.Continue to Word.MidiContinue,
    MidiKind.Stop to Word.MidiStop,
    MidiKind.Sysex to Word.MidiSysex,
    MidiKind.Other to Word.MidiOther,
)

// "Note on C#3, velocity 100, channel 1". Which controller is what isn't said, as makers use them for other things, too
internal fun Component.midiText(event: MidiEvent, middle: MiddleC): String {
    val isNote = event.kind in setOf(MidiKind.NoteOn, MidiKind.NoteOff, MidiKind.PolyPressure)
    val number = if (isNote) noteText(event.number.coerceIn(0, Music.NOTES - 1), middle) else "${event.number}"
    val what = MESSAGES.getValue(event.kind)
    val given = mapOf("number" to number, "value" to "${event.value}", "n" to "${event.value}")
    val says = word(what, *what.values.map(given::getValue).toTypedArray())
    val all = joined(says, if (event.channel > 0) word(Word.MidiChannel, "${event.channel}") else "", event.port)
    return if (event.at.isEmpty()) all else word(Word.NameAndValue, event.at, all)
}

/** What an app can do with an [ArxMidiMonitor] after it was made: an [ArxLogView] that is handed messages and not words. */
@Stable
public class ArxMidiMonitorState : LogState<ArxMidiMonitorOptions>(ArxMidiMonitorOptions()) {
    /** One more message. If the last one was in view this one is, and otherwise it counts as new. */
    public fun add(event: MidiEvent): Unit = arrive(listOf(midiText(event, options.middleC)), most)

    override val name: String get() = "midi_monitor"
    override val rows: Int get() = max(1, options.rows)
    override val keeps: Int get() = options.most
    override val wantedId: String get() = idOr(options.id, options.label, "log")
    override val width: Width get() = options.width

    override fun labelOf(options: ArxMidiMonitorOptions): String = options.label

    override fun linesOf(options: ArxMidiMonitorOptions): List<String> = options.events.map { midiText(it, options.middleC) }
}

/** What an app can do with an [ArxNoteField] after it was made. C#3 and 61 are the same value, and both can be typed and pasted. */
@Stable
public class ArxNoteFieldState(value: FieldNumber = FieldNumber(60)) : FieldState<ArxNoteFieldOptions, Int>(ArxNoteFieldOptions(), value.text) {
    /** One that starts with this note. */
    public constructor(value: Int) : this(FieldNumber(value))

    override val name: String get() = "note_field"
    override val what: Word get() = Word.Note
    override val plainId: String get() = "note"
    override val idEnds: List<String> get() = listOf(PITCH, OCTAVE)

    /** The number of the note, from 0 to 127, or that there is none, or that nobody knows it. */
    public val value: FieldNumber get() = numberOf(current)

    /** Such as `C#3`, the same in every language. Empty without a note. */
    public override val text: String get() = super.text

    /** Sets it from code. False, and nothing changed, if it isn't one from min to max. Doesn't call back. */
    public fun setValue(note: Int): Boolean = put("$note")

    /** The same, also to none, if that is allowed, and to one that nobody knows. */
    public fun setValue(note: FieldNumber): Boolean = putNumber(note)

    override fun partsOf(options: ArxNoteFieldOptions, needed: Boolean): Parts<Int> {
        val least = options.min.coerceIn(0, Music.NOTES - 1)
        return NoteParts(least, options.max.coerceIn(least, Music.NOTES - 1), options.middleC, options.flats)
    }

    override fun valueOf(options: ArxNoteFieldOptions): String? = options.value.text

    override fun allowOf(options: ArxNoteFieldOptions): Boolean = options.allowEmpty

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value, isValid)
    }

    override val ends: Boolean get() = true

    override fun tellDone(): Boolean = options.onDone?.takeUnless { isGone }?.invoke(value) != null

    override fun partLabel(part: Int): String = word(if (part == 0) Word.PartPitch else Word.PartOctave)

    // Its name in the words of the app, and the octave after it, as those write a note
    private fun split(): Pair<String, String> {
        val octave = "${Music.octaveOf(current, options.middleC)}"
        val name = noteText(current, options.middleC, options.flats)
        val at = name.lastIndexOf(octave)
        return (if (at < 0) name else name.substring(0, at)) to octave
    }

    // Both go through what they can be with the other one as it is
    override fun amountOf(part: Int): Amount {
        val (name, octave) = split()
        val reach = (how as NoteParts).reach(current, part)
        val value = if (part == 0) current % 12 else Music.octaveOf(current, options.middleC)
        return Amount(value, reach.first, reach.last, if (part == 0) name else octave, if (part == 0) PITCH else OCTAVE, if (part == 0) name else "")
    }

    override fun pieces(open: Boolean): List<Piece> = (if (hasValue) split() else "-" to "-").let { (name, octave) -> listOf(Piece(name, 0, digits = 2), Piece(octave, 1, digits = 1)) }

    // The number, across from the label
    override val note: String get() = if (hasValue) word(Word.NoteNumber, "$current") else ""
    override val hasNote: Boolean get() = true

    private companion object {
        const val PITCH = "-pitch"
        const val OCTAVE = "-octave"
    }
}
