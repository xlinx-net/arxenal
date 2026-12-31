package net.arxenal.math

import kotlin.math.abs
import kotlin.math.floor

/**
 * Where the keys from one note to another lie, across a width from 0 to 1. What draws keys, lets notes fall on them or bends between them goes by this, so with the same
 * two notes they lie over each other. An end that is black gets the white one beyond it.
 */
public class Board(from: Int = 48, to: Int = 72) {
    /** The lowest note. */
    public val from: Int = from.coerceIn(0, Music.NOTES - 1).let { if (Music.isBlack(it)) it - 1 else it }

    /** The highest. */
    public val to: Int = to.coerceIn(from.coerceIn(0, Music.NOTES - 1), Music.NOTES - 1).let { if (Music.isBlack(it)) it + 1 else it }

    /** How many keys there are. */
    public val keys: Int get() = to - from + 1

    /** How many of them are white. */
    public val whites: Int = whitesUntil(this.to + 1) - whitesUntil(this.from)

    /** How many white ones lie to the left of a note. A black one lies over the edge there. */
    public fun before(note: Int): Int = whitesUntil(note) - whitesUntil(from)

    /** The middle of a key, from 0 to 1. Also of notes beyond its ends, as if it went on. */
    public fun middle(note: Int): Float = (before(note) + if (Music.isBlack(note)) 0f else 0.5f) / whites

    /**
     * Which key a finger is on, or -1 beside them. [up] is 0 at the edge towards the player and 1 at the other one. The black ones are over the others, and reach
     * down to 0.4.
     */
    public fun under(x: Float, up: Float): Int {
        if (!(x >= 0 && x < 1 && up in 0f..1f)) return -1
        val at = x * whites
        val on = (from..to).lastOrNull { Music.isBlack(it) && up >= 1 - BLACK && abs(at - before(it)) <= BLACK / 2 }
        return on ?: (from..to).firstOrNull { !Music.isBlack(it) && at >= before(it) && at < before(it) + 1 } ?: -1
    }

    /**
     * The note at a place, with what is between two behind the point: 60.5 is halfway from the middle of C to that of C sharp. Of the twelve notes some lie farther from
     * each other than others. Beyond the ends it goes on.
     */
    public fun pitch(x: Float): Float {
        if (!x.isFinite()) return from.toFloat()
        val at = x.coerceIn(-1f, 2f)
        var note = from
        while (note < to - 1 && middle(note + 1) < at) note++
        if (to > from) {
            while (middle(note) > at && note > from - 1) note--
            if (note == to - 1 && at > middle(to)) note = to
        }
        val low = middle(note)
        return note + (at - low) / (middle(note + 1) - low)
    }

    public companion object {
        /** How wide a black key is, of a white one, and how far down it reaches. */
        public const val BLACK: Float = 0.6f

        private val BEFORE = listOf(0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6)

        // From note 0 on
        private fun whitesUntil(note: Int) = note.floorDiv(12) * 7 + BEFORE[note.mod(12)]
    }
}

/**
 * MIDI Polyphonic Expression: each note has a channel of its own, so that it can be bent, pressed and moved by itself. After the MIDI Association's M1-100-UM, version
 * 1.1. All of it is numbers that an app can send: the kit sends nothing.
 */
public object Mpe {
    /** Semitones that a note bends at most, if nobody says it. */
    public const val BEND: Int = 48

    /** The same for the manager of a zone, which bends all its notes. */
    public const val MANAGER_BEND: Int = 2

    /** Further than this none ever bends. */
    public const val MOST_BEND: Int = 96

    /** The controller for up and down a key. */
    public const val SLIDE: Int = 74

    /** The middle of a controller, and a velocity that nobody measured. */
    public const val MIDDLE: Int = 64

    /** One of the two halves that the channels can be parted into. */
    public enum class Zone(
        /** The channel for all of its notes together. */
        public val manager: Int,
    ) {
        /** Above channel 1. */
        Lower(1),

        /** Below channel 16. */
        Upper(16),
    }

    /** How many member channels each zone has. 0: it isn't there. */
    public data class Zones(val lower: Int = 15, val upper: Int = 0) {
        /** As a receiver has them after [configuration] was sent: the newer one takes channels from the other. */
        public fun configured(zone: Zone, members: Int): Zones {
            val mine = members.coerceIn(0, 15)
            fun left(other: Int) = if (mine == 0) other else if (mine >= 14) 0 else minOf(other, 14 - mine)
            return if (zone == Zone.Lower) Zones(mine, left(upper)) else Zones(left(lower), mine)
        }

        /** The channels of a zone from 1 to 16, from the one beside its manager on. */
        public fun members(zone: Zone): List<Int> =
            if (zone == Zone.Lower) (1..lower.coerceIn(0, 15)).map { 1 + it } else (1..upper.coerceIn(0, 15)).map { 16 - it }
    }

    // --- Bytes, as they are sent

    private fun message(kind: Int, channel: Int, vararg data: Int): List<Int> = listOf(kind or (channel.coerceIn(1, 16) - 1)) + data.map { it.coerceIn(0, 127) }

    // A registered parameter: controllers 101 and 100 choose it, and 6 sets it
    private fun registered(channel: Int, parameter: Int, value: Int) =
        message(0xB0, channel, 101, 0) + message(0xB0, channel, 100, parameter) + message(0xB0, channel, 6, value)

    /** Says how many members a zone has, to its manager. Three messages. */
    public fun configuration(zone: Zone, members: Int): List<Int> = registered(zone.manager, 6, members.coerceIn(0, 15))

    /** How far notes bend on one channel. Three messages. A zone's members have to have the same. */
    public fun bendRange(channel: Int, semitones: Int): List<Int> = registered(channel, 0, semitones.coerceIn(0, MOST_BEND))

    /** A note begins. A [velocity] is from 1 to 127, as 0 would be an end. */
    public fun noteOn(channel: Int, note: Int, velocity: Int): List<Int> = message(0x90, channel, note, velocity.coerceIn(1, 127))

    /** It ends, with how fast the finger went up: [MIDDLE] if nobody measured it. */
    public fun noteOff(channel: Int, note: Int, velocity: Int = MIDDLE): List<Int> = message(0x80, channel, note, velocity)

    /** Its bend, in semitones of so many at most. */
    public fun bend(channel: Int, semitones: Float, range: Int = BEND): List<Int> = bendOf(semitones, range).let { message(0xE0, channel, it and 127, it shr 7) }

    /** How hard it is pressed, from 0 to 1. */
    public fun pressure(channel: Int, pressure: Float): List<Int> = message(0xD0, channel, inSeven(pressure))

    /** Where on its key the finger is, from 0 to 1. */
    public fun slide(channel: Int, slide: Float): List<Int> = message(0xB0, channel, SLIDE, inSeven(slide))

    private fun whole(number: Double) = floor(number + 0.5).toInt()

    /** A bend as 14 bits: 8192 is none. Beyond the range it is its end. */
    public fun bendOf(semitones: Float, range: Int): Int {
        val most = range.coerceIn(0, MOST_BEND)
        if (most == 0 || !semitones.isFinite()) return 8192
        return whole(8192 + semitones.coerceIn(-most.toFloat(), most.toFloat()).toDouble() / most * 8192).coerceIn(0, 16383)
    }

    /** And back. */
    public fun semitonesOf(bend: Int, range: Int): Float = ((bend.coerceIn(0, 16383) - 8192) / 8192.0 * range.coerceIn(0, MOST_BEND)).toFloat()

    /** From 0 to 1 as 0 to 127. */
    public fun inSeven(share: Float): Int = if (share.isFinite()) whole(share.coerceIn(0f, 1f).toDouble() * 127) else 0

    /**
     * Which channel a new note gets, after appendix A.3: one that is free and had this note last, or else the one with the fewest notes, and of those the one that has been
     * free for longest. It counts, and asks no clock.
     */
    public class Channels(members: List<Int> = Zones().members(Zone.Lower)) {
        private class One(val channel: Int) {
            var notes = 0
            var last = -1
            var freed = 0
        }

        private val all = members.map(::One)
        private var count = 0

        /** A note begins, on this channel. 0 without any member. */
        public fun take(note: Int): Int {
            val best = all.minWithOrNull(compareBy({ !(it.notes == 0 && it.last == note) }, One::notes, One::freed)) ?: return 0
            best.notes++
            best.last = note
            return best.channel
        }

        /** It ends. */
        public fun giveBack(channel: Int, note: Int) {
            val one = all.find { it.channel == channel && it.notes > 0 } ?: return
            one.notes--
            one.last = note
            one.freed = ++count
        }

        /** How many notes a channel has now. */
        public fun sounding(channel: Int): Int = all.find { it.channel == channel }?.notes ?: 0
    }

    // --- One finger on a keybed

    /**
     * How far a note is bent, in semitones, by a finger that came down on it at [began] and is at [x] now. Where it came down the bend is 0, so that nobody has to hit the
     * middle of a key. What that was beside the middle is evened out on the way: from three semitones on the middle of a key is that very note.
     */
    public fun bendAt(board: Board, note: Int, began: Float, x: Float): Float {
        val beside = (board.pitch(began) - note).coerceIn(-1f, 1f)
        val by = board.pitch(x) - note
        val far = abs(by)
        val left = if (far <= 1) 1f else if (far >= 3) 0f else (3 - far) / 2
        return by - beside * left
    }

    /** Up and down a key, from 0 to 1. [relative]: where the finger came down is the middle, and the ends are the ends. */
    public fun slideAt(began: Float, up: Float, relative: Boolean): Float {
        val now = if (up.isFinite()) up.coerceIn(0f, 1f) else 0.5f
        if (!relative) return now
        val from = if (began.isFinite()) began.coerceIn(0f, 1f) else 0.5f
        return if (now < from) 0.5f * now / from else if (now > from) 0.5f + 0.5f * (now - from) / (1 - from) else 0.5f
    }
}
