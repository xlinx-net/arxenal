package net.arxenal.math

import kotlin.math.floor
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.pow

/** What the note with the number 60 is called. Makers differ: it is a C everywhere, and the number behind it isn't in MIDI's specification. */
public enum class MiddleC(internal val below: Int) {
    /** Ableton Live, Logic Pro, Cubase. */
    C3(2),

    /** Scientific pitch notation: A above it is A4. */
    C4(1),
}

/** The notes of a scale, from its root in semitones. The `id` is that of its word, too. */
public enum class Mode(
    /** What it is in data, such as `harmonic_minor`. */
    public val id: String,
    /** From its root, from 0 to 11. */
    public val notes: List<Int>,
) {
    /** 0, 2, 4, 5, 7, 9, 11. */
    Major("major", listOf(0, 2, 4, 5, 7, 9, 11)),

    /** 0, 2, 3, 5, 7, 8, 10. */
    Minor("minor", listOf(0, 2, 3, 5, 7, 8, 10)),

    /** 0, 2, 3, 5, 7, 9, 10. */
    Dorian("dorian", listOf(0, 2, 3, 5, 7, 9, 10)),

    /** 0, 1, 3, 5, 7, 8, 10. */
    Phrygian("phrygian", listOf(0, 1, 3, 5, 7, 8, 10)),

    /** 0, 2, 4, 6, 7, 9, 11. */
    Lydian("lydian", listOf(0, 2, 4, 6, 7, 9, 11)),

    /** 0, 2, 4, 5, 7, 9, 10. */
    Mixolydian("mixolydian", listOf(0, 2, 4, 5, 7, 9, 10)),

    /** 0, 1, 3, 5, 6, 8, 10. */
    Locrian("locrian", listOf(0, 1, 3, 5, 6, 8, 10)),

    /** 0, 2, 3, 5, 7, 8, 11. */
    HarmonicMinor("harmonic_minor", listOf(0, 2, 3, 5, 7, 8, 11)),

    /** 0, 2, 3, 5, 7, 9, 11. */
    MelodicMinor("melodic_minor", listOf(0, 2, 3, 5, 7, 9, 11)),

    /** 0, 2, 4, 7, 9. */
    MajorPentatonic("major_pentatonic", listOf(0, 2, 4, 7, 9)),

    /** 0, 3, 5, 7, 10. */
    MinorPentatonic("minor_pentatonic", listOf(0, 3, 5, 7, 10)),

    /** 0, 3, 5, 6, 7, 10. */
    Blues("blues", listOf(0, 3, 5, 6, 7, 10)),

    /** 0, 2, 4, 6, 8, 10. */
    WholeTone("whole_tone", listOf(0, 2, 4, 6, 8, 10)),

    /** All twelve. */
    Chromatic("chromatic", (0..11).toList()),
    ;

    /** The notes that it has with this root, from 0, which is C, to 11, in their order. */
    public fun on(root: Int): List<Int> = (0..11).filter { (it - root).mod(12) in notes }

    public companion object {
        /** The one with this id, or null. */
        public fun named(id: String): Mode? = entries.find { it.id == id }
    }
}

/**
 * Notes, levels, tempo, bars, and the values of MIDI. The formulas are those in "MIDI tuning standard", "Cent (music)", "Decibel", "Dotted note" and
 * "Tuplet" at Wikipedia, and for the values of MIDI those of M2-115-U.
 */
public object Music {
    /** How many notes there are in MIDI. */
    public const val NOTES: Int = 128

    /** Hz, of note 69. */
    public const val A4: Float = 440f

    // --- Notes

    /** In Hz. Half a note is 50 cents. */
    public fun frequency(note: Float, reference: Float = A4): Float = (reference * 2.0.pow((note.toDouble() - 69) / 12)).toFloat()

    /** The note of a frequency, with its cents behind the point. NaN if that isn't above 0. */
    public fun noteAt(hz: Float, reference: Float = A4): Float =
        if (hz > 0 && reference > 0) (69 + 12 * ln(hz.toDouble() / reference) / ln(2.0)).toFloat() else Float.NaN

    /** How far it is from one frequency to another. */
    public fun cents(fromHz: Float, toHz: Float): Float =
        if (fromHz > 0 && toHz > 0) (1200 * ln(toHz.toDouble() / fromHz) / ln(2.0)).toFloat() else Float.NaN

    /** The note nearest to a frequency. */
    public data class Near(
        /** Its number. */
        val note: Int,
        /** How far from that note it is, from -50 to 50. */
        val cents: Float,
    )

    /** The nearest note. Null beyond the notes that there are. */
    public fun nearestNote(hz: Float, reference: Float = A4): Near? {
        val at = noteAt(hz, reference)
        if (!at.isFinite() || at < -0.5f || at >= NOTES - 0.5f) return null
        val note = floor(at + 0.5f).toInt().coerceIn(0, NOTES - 1)
        return Near(note, cents(frequency(note.toFloat(), reference), hz))
    }

    /** The octave of a note: -2 for note 0 where note 60 is C3. */
    public fun octaveOf(note: Int, middle: MiddleC = MiddleC.C3): Int = note.floorDiv(12) - middle.below

    /** The number of a note, from 0 to 11 in its octave. It may be one that there isn't. */
    public fun noteOf(inOctave: Int, octave: Int, middle: MiddleC = MiddleC.C3): Int = (octave + middle.below) * 12 + inOctave

    /** Whether its key is a black one. */
    public fun isBlack(note: Int): Boolean = note.mod(12) in BLACK

    private val BLACK = setOf(1, 3, 6, 8, 10)
    private val SHARPS = listOf("C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B")
    private val FLATS = listOf("C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B")

    /** A note without its octave: C#, or Db with [flats]. Always with these letters: what people read has words of its own. */
    public fun pitchOf(note: Int, flats: Boolean = false): String = (if (flats) FLATS else SHARPS)[note.mod(12)]

    /** C#3, or Db3 with [flats]. */
    public fun nameOf(note: Int, middle: MiddleC = MiddleC.C3, flats: Boolean = false): String = pitchOf(note, flats) + octaveOf(note, middle)

    private fun number(text: String): Int? {
        val digits = text.removePrefix("-")
        return if (digits.length in 1..3 && digits.all { it in '0'..'9' }) text.toInt() else null
    }

    /** `C#3`, `db3`, `F♯-1`, `Cb4` and `61`. Null for what isn't a note from 0 to 127. */
    public fun parseNote(text: String, middle: MiddleC = MiddleC.C3): Int? {
        fun Int.ifThere() = takeIf { it in 0 until NOTES }
        number(text)?.let { return if (text[0] == '-') null else it.ifThere() }
        val pitch = parsePitch(text) ?: return null
        // Cb4 is the B below C4, so the octave is that of the letter
        val octave = number(text.substring(pitch.second)) ?: return null
        return noteOf(pitch.first, octave, middle).ifThere()
    }

    // How many semitones above C, which may be -1 or 12, and how many letters that took
    private fun parsePitch(text: String): Pair<Int, Int>? {
        val from = "CDEFGAB".indexOf((text.firstOrNull() ?: return null).let { if (it in 'a'..'g') it.uppercaseChar() else it })
        if (from < 0) return null
        val by = when (text.getOrNull(1)) {
            '#', '\u266F' -> 1
            'b', '\u266D' -> -1
            else -> 0
        }
        return NATURALS[from] + by to if (by == 0) 1 else 2
    }

    private val NATURALS = listOf(0, 2, 4, 5, 7, 9, 11)

    /** `C#`, `db` or `F♯`: from 0, which is C, to 11. Null if it isn't one, or if there is more. */
    public fun parseRoot(text: String): Int? = parsePitch(text)?.takeIf { it.second == text.length }?.first?.mod(12)

    // --- Levels

    /** Of an amplitude. 0 is minus infinity. */
    public fun decibels(gain: Float): Float = if (gain > 0) (20 * ln(gain.toDouble()) / ln(10.0)).toFloat() else Float.NEGATIVE_INFINITY

    /** The other way. */
    public fun gain(decibels: Float): Float = 10.0.pow(decibels.toDouble() / 20).toFloat()

    // --- Time

    /** How many quarters a note lasts: a [part] of a whole one, 4 for a quarter, with so many dots, or as one of three in the time of two. */
    public fun quarters(part: Int = 4, dots: Int = 0, triplet: Boolean = false): Double =
        4.0 / max(1, part) * (2 - 1.0 / (1 shl dots.coerceIn(0, 10))) * if (triplet) 2.0 / 3 else 1.0

    /** Milliseconds of so many quarters, with a tempo in quarters for each minute. */
    public fun msOf(quarters: Double, tempo: Double): Double = if (tempo > 0) quarters * 60000 / tempo else 0.0

    /** The other way. */
    public fun quartersOf(ms: Double, tempo: Double): Double = ms * max(0.0, tempo) / 60000

    /** Milliseconds of so many ticks. */
    public fun msOfTicks(ticks: Long, tempo: Double, resolution: Int = RESOLUTION): Double = msOf(ticks.toDouble() / max(1, resolution), tempo)

    /** Ticks in a quarter, if nobody says it. */
    public const val RESOLUTION: Int = 480

    /** How bars are counted: 6 and 8 for 6/8. */
    public data class Signature(
        /** Beats in a bar. */
        val beats: Int = 4,
        /** Which part of a whole note a beat is. */
        val unit: Int = 4,
    ) {
        /** At least 1. */
        public fun ticksInBeat(resolution: Int = RESOLUTION): Long = max(1L, max(1, resolution).toLong() * 4 / max(1, unit))
    }

    /** Where something is in a song. */
    public data class Place(
        /** From 1. The one before the first is 0. */
        val bar: Long = 1,
        /** From 1. */
        val beat: Int = 1,
        /** From 0. */
        val tick: Int = 0,
    ) {
        /** `3.2.120`, or `3.2`. */
        public fun text(ticks: Boolean = true): String = "$bar.$beat" + if (ticks) ".$tick" else ""
    }

    /** Where so many ticks are. Before 0 it counts in. */
    public fun placeOf(ticks: Long, signature: Signature = Signature(), resolution: Int = RESOLUTION): Place {
        val beat = signature.ticksInBeat(resolution)
        val bar = beat * max(1, signature.beats)
        val rest = ticks.mod(bar)
        return Place(ticks.floorDiv(bar) + 1, (rest / beat).toInt() + 1, (rest % beat).toInt())
    }

    /** The other way. */
    public fun ticksOf(place: Place, signature: Signature = Signature(), resolution: Int = RESOLUTION): Long =
        ((place.bar - 1) * max(1, signature.beats) + place.beat - 1) * signature.ticksInBeat(resolution) + place.tick

    // --- Values of MIDI, by how many bits they have: 7, 14, 16 or 32

    /**
     * A value of so many bits as one of another number of them. The lowest, the middle and the highest stay what they are: Min-Center-Max Scaling of
     * the MIDI Association, M2-115-U, 3.3.1 and 3.4.1. For controllers, velocity, pressure and pitch bend, and not for registered controllers from 0
     * to 31, whose values are numbers of something and only shifted.
     */
    public fun scaled(value: Long, fromBits: Int, toBits: Int): Long {
        val more = toBits - fromBits
        if (more <= 0) return if (more < -31) value else value shr -more
        if (fromBits < 1 || toBits > 32) return value
        if (fromBits == 1) return if (value == 0L) 0 else (1L shl toBits) - 1 // On is all of it
        val to = value shl more
        if (value <= 1L shl (fromBits - 1)) return to
        val repeated = fromBits - 1 // All but the highest bit fill what is below, again and again
        val low = value and ((1L shl repeated) - 1)
        val first = if (more > repeated) low shl (more - repeated) else low shr (repeated - more)
        return generateSequence(first) { it shr repeated }.takeWhile { it != 0L }.fold(to, Long::or)
    }
}

/** A tempo from taps. Time is the subject here, and who calls says when each was: it asks no clock. */
public class Taps {
    private val at = ArrayDeque<Long>()

    /** Somebody tapped at this moment, in milliseconds. The mean tempo of the last taps, from the second one on. After a pause it begins anew. */
    public fun tap(ms: Long): Float? {
        val last = at.lastOrNull()
        if (last != null && (ms <= last || ms - last > PAUSE)) at.clear()
        at += ms
        if (at.size > MOST) at.removeFirst()
        return if (at.size < 2) null else (60000.0 * (at.size - 1) / (at.last() - at.first())).toFloat()
    }

    public companion object {
        /** So many taps count: the last ones. */
        public const val MOST: Int = 8

        /** After a longer pause than this, in milliseconds, it begins anew: so 30 is the slowest. */
        public const val PAUSE: Long = 2000
    }
}

/** A note by its name and its octave. Its value is its number, so C#3 and 61 are the same. */
public class NoteParts(private val least: Int = 0, private val most: Int = Music.NOTES - 1, private val middle: MiddleC = MiddleC.C3, private val flats: Boolean = false) :
    Parts<Int>() {
    override val start: Int get() = 60.coerceIn(least, max(least, most))

    override fun read(text: String): Int? = Music.parseNote(text, middle)

    override fun write(value: Int): String = Music.nameOf(value, middle, flats)

    override fun kept(value: Int): String = "$value"

    override fun whyNot(text: String): String? = if (text.isEmpty()) "required" else read(text).let { if (it == null) "not_a_note" else problem(it) }

    override fun problem(value: Int): String? = if (value < least) "too_low" else if (value > most) "too_high" else null

    override fun count(value: Int): Int = 2

    // The notes of the same octave, or those of the same name in all octaves, as far as they will do
    private fun around(value: Int, part: Int) = (least..most).filter { if (part == 0) it / 12 == value / 12 else it % 12 == value % 12 }

    /** From which number to which a part goes with the other one as it is: from 0, which is C, to 11, or the octaves. */
    public fun reach(value: Int, part: Int): IntRange {
        val all = (around(value, part) + value).map { if (part == 0) it % 12 else Music.octaveOf(it, middle) }
        return all.min()..all.max()
    }

    /** The value with a part as this number, or null if there is no such note. */
    public fun with(value: Int, part: Int, number: Int): Int? =
        (if (part == 0) value - value % 12 + number else Music.noteOf(value % 12, number, middle)).takeIf { it in 0 until Music.NOTES }

    // Around at the end. What isn't from the lowest to the highest is passed over
    override fun turned(value: Int, part: Int, steps: Int, place: Int): Int {
        val all = around(value, part)
        if (all.isEmpty()) return value.coerceIn(least, max(least, most)) // The app holds one that is far from all of these
        val at = all.indexOf(value)
        return if (at < 0) all.first() else all[turnedBy(at, steps, all.size)]
    }

    // A letter, and then a sharp or a flat, or a digit, which is for the octave
    override fun entered(value: Int, part: Int, typed: String): Int? = when {
        part == 0 -> Music.parseRoot(typed)?.let { with(value, 0, it) }
        typed == "-" -> value
        else -> Music.parseNote("C$typed", middle)?.let { it + value % 12 }?.takeIf { it < Music.NOTES }
    }

    override fun counts(value: Int, part: Int, typed: String): Boolean = typed != "-"

    override fun isFull(value: Int, part: Int, typed: String): Boolean = if (part == 0) typed.length > 1 else typed != "-"

    override fun emptied(value: Int, part: Int): Int =
        (if (part == 0) value - value % 12 else Music.noteOf(value % 12, 0, middle)).coerceIn(0, Music.NOTES - 1)
}
