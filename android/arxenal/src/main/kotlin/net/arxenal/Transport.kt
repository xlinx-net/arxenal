package net.arxenal

import androidx.compose.runtime.Stable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.semantics.Role as Part
import net.arxenal.math.Music
import net.arxenal.math.Taps
import net.arxenal.math.Travel
import kotlin.math.max
import kotlin.math.min

/**
 * What an app can do with an [ArxTransport] after it was made: previous, play and next, and what a sequencer has, each only there if it is given. It keeps
 * no time. Where it is, and how long that took, are what the app says, and between two positions nothing moves.
 */
@Stable
public class ArxTransportState(
    playing: Boolean = false,
    record: Boolean = false,
    loop: Boolean = false,
    metronome: Boolean = false,
    tempo: Float? = null,
    loopFrom: Int? = null,
    loopTo: Int? = null,
) : PartedState<ArxTransportOptions>(ArxTransportOptions()), ArxReads, ArxPartsState {
    // The first three stand beside each other, and then each row of others
    private enum class Key(val end: String, val word: Word, val row: Int, val kind: Kind = Kind.Action) {
        Previous("-previous", Word.Previous, 1),
        Play("-play", Word.Play, 1, Kind.Toggle),
        Next("-next", Word.Next, 1),
        Stop("-stop", Word.Stop, 2),
        Record("-record", Word.Record, 2, Kind.Toggle),
        Loop("-loop", Word.Loop, 2, Kind.Toggle),
        Metronome("-metronome", Word.Metronome, 2, Kind.Toggle),
        Tempo("-tempo", Word.Tempo, 3, Kind.Range),
        Tap("-tap", Word.Tap, 3),
        LoopFrom("-loop-from", Word.LoopFrom, 4, Kind.Range),
        LoopTo("-loop-to", Word.LoopTo, 4, Kind.Range),
    }

    // Which each part is
    private var keys = emptyList<Key>()
    private var plays by mutableStateOf(playing)
    private var records by mutableStateOf(record)
    private var repeats by mutableStateOf(loop)
    private var clicks by mutableStateOf(metronome)
    private var speed by mutableStateOf(tempo)
    private var ends by mutableStateOf(if (loopFrom != null && loopTo != null) loopFrom to loopTo else null)
    private var there by mutableStateOf<Int?>(null)
    private var saying by mutableStateOf<((Float) -> String)?>(null)
    private val taps = Taps()

    /** Whether something is playing. */
    public val playing: Boolean get() = plays

    /** Whether it records. */
    public val record: Boolean get() = records

    /** Whether it repeats what is between the ends of the loop. */
    public val loop: Boolean get() = repeats

    /** Whether a metronome can be heard. */
    public val metronome: Boolean get() = clicks

    /** Quarters in a minute, or null if it says none. */
    public val tempo: Float? get() = speed

    /** Where the loop begins and where it ends, in ticks, or null if there is none. */
    public val loopEnds: Pair<Int, Int>? get() = ends

    /** Says from code whether something is playing. Doesn't call back, as the others. */
    public fun setPlaying(playing: Boolean): Unit = say(Key.Play, plays, playing) { plays = playing }

    /** Whether it records. */
    public fun setRecord(on: Boolean): Unit = say(Key.Record, records, on) { records = on }

    /** Whether it repeats. */
    public fun setLoop(on: Boolean): Unit = say(Key.Loop, repeats, on) { repeats = on }

    /** Whether a metronome can be heard. */
    public fun setMetronome(on: Boolean): Unit = say(Key.Metronome, clicks, on) { clicks = on }

    private inline fun say(key: Key, before: Boolean, on: Boolean, set: () -> Unit) {
        if (on == before) return
        set()
        partFor(key)?.on = on
        changed()
    }

    /** Another tempo, from the slowest to the fastest. What isn't a number changes nothing. */
    public fun setTempo(tempo: Float) {
        if (!tempo.isFinite()) return
        val to = if (begun) tempo.coerceIn(slowest, fastest) else tempo
        val had = speed
        if (to == had) return
        speed = to
        if (had == null) build() else partFor(Key.Tempo)?.value = to
        changed()
    }

    /** What is written in place of the tempo: see [ArxTransportOptions.tempoSays]. Setting it is so until the options say something else. Before the tempo or after it: words are for the one that they name. */
    public var tempoSays: ((Float) -> String)?
        get() = saying
        set(value) {
            saying = value
            if (begun) speed = speed?.coerceIn(slowest, fastest) // Without words there are none below 1
            build()
            changed()
        }

    // The number is quarters in a minute, and no place that only the app knows
    private val inBpm: Boolean get() = saying == null

    /** Where it is, in ticks, as the app says each time. Nobody else hears of it. Null: it isn't shown. */
    public fun setPosition(position: Int?) {
        there = position
    }

    /** Other ends of the loop, in ticks: at least a beat apart, and none after the end. */
    public fun setLoopEnds(from: Int, to: Int) {
        val next = if (begun) fitted(from, to) else from to to
        val had = ends
        if (next == had) return
        ends = next
        if (had == null) {
            build()
        } else {
            partFor(Key.LoopFrom)?.value = next.first.toFloat()
            partFor(Key.LoopTo)?.value = next.second.toFloat()
        }
        changed()
    }

    /**
     * Somebody tapped the tempo at this moment, in milliseconds from wherever the app likes. From the second tap on it is what comes of them, as if a
     * person set it.
     */
    public fun tap(ms: Long) {
        val tempo = taps.tap(ms) ?: return
        if (enabled) putPart(find(Key.Tempo.end), tempo)
    }

    // --- What it is made of

    override val name: String get() = "transport"
    override val wantedId: String get() = options.id
    override val idEnds: List<String> get() = (listOf(Key.Previous, Key.Play, Key.Next) + keys).map { it.end }.distinct()

    // What is written after it: the app's, or the kit's own word. With words of the app's it is in those
    private val tempoUnit: String get() = if (inBpm) options.tempoUnit ?: word(Word.Bpm) else ""

    // With words of the app's it is a place, and those begin wherever that says. Without them it is 1 at least, as nothing comes from one quarter to the next at 0
    private val slowest: Float get() = if (options.slowest.isFinite() && (options.slowest >= 1 || !inBpm)) options.slowest else 1f
    private val fastest: Float get() = if (options.fastest.isFinite()) max(slowest, options.fastest) else slowest
    private val signature by derivedStateOf { Music.Signature(max(1, options.beats), max(1, options.beatUnit)) }
    private val beat: Int get() = signature.ticksInBeat(options.resolution).toInt()

    // No loop ends after this
    private val length: Int
        get() = max(2L * beat, if (options.length > 0) options.length.toLong() else BARS * signature.beats * beat).coerceAtMost(Int.MAX_VALUE.toLong()).toInt()

    private fun fitted(from: Int, to: Int): Pair<Int, Int> {
        val begins = from.coerceIn(0, length - beat)
        return begins to to.coerceIn(begins + beat, length)
    }

    private fun partFor(key: Key): ControlPart? = pieces.getOrNull(keys.indexOf(key))

    private fun isThere(key: Key): Boolean = options.run {
        when (key) {
            Key.Previous -> onPrevious != null
            Key.Play -> true
            Key.Next -> onNext != null
            Key.Stop -> onStop != null
            Key.Record -> onRecord != null
            Key.Loop -> onLoop != null
            Key.Metronome -> onMetronome != null
            Key.Tempo -> speed != null && onTempo != null
            Key.Tap -> speed != null && onTempo != null && clock != null
            Key.LoopFrom, Key.LoopTo -> ends != null && onLoopEnds != null
        }
    }

    private fun nameOf(key: Key): String = heardName(key.end.drop(1), word(key.word))

    override fun partsRenamed(): Unit = build()

    // A button is only there if it does something. Play always is
    private fun build() {
        keys = Key.entries.filter(::isThere)
        val loops = Travel(0f, length.toFloat(), beat.toFloat())
        val made = keys.map { key ->
            ControlPart(
                end = key.end,
                label = nameOf(key),
                kind = key.kind,
                way = if (key == Key.Tempo) Travel(slowest, fastest, options.tempoStep) else loops,
                value = when (key) {
                    Key.Tempo -> speed ?: slowest
                    Key.LoopFrom -> ends?.first?.toFloat() ?: 0f
                    Key.LoopTo -> ends?.second?.toFloat() ?: 0f
                    else -> 0f
                },
                on = when (key) {
                    Key.Play -> plays
                    Key.Record -> records
                    Key.Loop -> repeats
                    Key.Metronome -> clicks
                    else -> false
                },
                unit = if (key == Key.Tempo) tempoUnit else "",
                says = if (key == Key.Tempo) saying else null,
                offered = key != Key.Tap, // By the time it is here from somewhere else it is another moment
                primary = key == Key.Play, // Play is on or off, so that a pause that comes late never starts anything
            )
        }
        setPieces(made, made.indices.map(::listOf))
    }

    override fun accept(last: ArxTransportOptions?, now: ArxTransportOptions) {
        if (last?.tempoSays != now.tempoSays) saying = now.tempoSays
        speed = speed?.coerceIn(slowest, fastest)
        ends = ends?.let { (from, to) -> fitted(from, to) }
        if (last?.position != now.position) there = now.position
        build()
    }

    override fun named(): Unit = build()

    override fun sayingOf(options: ArxTransportOptions): Any? =
        options.run { listOf(playing, record, loop, metronome, tempo, loopFrom, loopTo) }

    override fun assign(now: ArxTransportOptions, first: Boolean) {
        setPlaying(now.playing)
        setRecord(now.record)
        setLoop(now.loop)
        setMetronome(now.metronome)
        val tempo = now.tempo
        if (tempo != null) {
            setTempo(tempo)
        } else if (speed != null) {
            speed = null
            build()
            changed()
        }
        val from = now.loopFrom
        val to = now.loopTo
        if (from != null && to != null) {
            setLoopEnds(from, to)
        } else if (ends != null) {
            ends = null
            build()
            changed()
        }
    }

    override fun save(): Any? = arrayListOf(plays, records, repeats, clicks, speed, ends?.first, ends?.second)

    override fun restore(saved: Any) {
        val all = (saved as? List<*>)?.takeIf { it.size == 7 } ?: return
        plays = all[0] == true
        records = all[1] == true
        repeats = all[2] == true
        clicks = all[3] == true
        speed = all[4] as? Float
        ends = (all[5] as? Int ?: return) to (all[6] as? Int ?: return)
    }

    // --- What a person does

    override fun partPressed(index: Int) {
        if (isGone) return
        when (keys[index]) {
            Key.Previous -> options.onPrevious?.invoke()
            Key.Next -> options.onNext?.invoke()
            Key.Stop -> options.onStop?.invoke()
            // The time of a finger is when it came down, as who saw it says. Otherwise it is what the app's clock says
            Key.Tap -> tap(options.clock?.invoke() ?: return)
            else -> Unit
        }
    }

    override fun partChanged(index: Int) {
        val one = pieces[index]
        when (keys[index]) {
            Key.Play -> {
                plays = one.on
                options.onPlay?.invoke(one.on)
            }
            Key.Record -> {
                records = one.on
                options.onRecord?.invoke(one.on)
            }
            Key.Loop -> {
                repeats = one.on
                options.onLoop?.invoke(one.on)
            }
            Key.Metronome -> {
                clicks = one.on
                options.onMetronome?.invoke(one.on)
            }
            Key.Tempo -> {
                speed = one.value
                options.onTempo?.invoke(one.value)
            }
            Key.LoopFrom, Key.LoopTo -> {
                val next = (partFor(Key.LoopFrom)?.value ?: return).toInt() to (partFor(Key.LoopTo)?.value ?: return).toInt()
                ends = next
                options.onLoopEnds?.invoke(next.first, next.second)
            }
            else -> Unit
        }
    }

    // Tapping sets the tempo, so there is nothing to tap for while that can't be changed
    override fun canUse(stop: Int): Boolean = super.canUse(stop) && (keys.getOrNull(firstIn(stop)) != Key.Tap || can(Key.Tempo.end.drop(1)))

    override fun kept(index: Int, value: Float): Float = when (keys[index]) {
        Key.LoopFrom -> min(value, (partFor(Key.LoopTo)?.value ?: value) - beat)
        Key.LoopTo -> max(value, (partFor(Key.LoopFrom)?.value ?: value) + beat)
        else -> value
    }

    private fun placeText(ticks: Int, all: Boolean) = Music.placeOf(ticks.toLong(), signature, options.resolution).text(all)

    override fun partSays(index: Int, value: Float): String =
        if (keys[index] == Key.LoopFrom || keys[index] == Key.LoopTo) placeText(value.toInt(), false) else ""

    private fun gone(ticks: Int, tempo: Float): String = clockText(max(0f, (Music.msOfTicks(ticks.toLong(), tempo.toDouble(), options.resolution) / 1000).toFloat()))

    // Empty if the app has words, and none for this one
    private fun tempoText(tempo: Float) = saying.own(tempo, slowest, fastest) ?: numberText(tempo, options.tempoStep, tempoUnit)

    private fun loopText(ends: Pair<Int, Int>) = word(Word.LowToHigh, placeText(ends.first, false), placeText(ends.second, false))

    /** Where it is, how fast, and the loop, in words. Nothing if it has only buttons. */
    override val reads: String
        get() {
            val at = there
            val tempo = speed
            return joined(
                at?.let { word(Word.NameAndValue, word(Word.Position), placeText(it, true)) }.orEmpty(),
                if (at != null && tempo != null && inBpm) gone(at, tempo) else "",
                tempo?.let { heard(tempoText(it)) }.orEmpty(),
                ends?.let { word(Word.NameAndValue, nameOf(Key.Loop), loopText(it)) }.orEmpty(),
            )
        }

    // --- Where it all is: up to five rows below each other

    private val large: Float get() = theme.control(Size.Large)
    private val small: Float get() = theme.control(Size.Medium)
    private val gap: Float get() = if (theme.tiny) 6f else theme.px(22)
    private val mainWide: Float get() = large + listOf(options.onPrevious, options.onNext).count { it != null } * (small + gap)
    private val lineHigh: Float get() = theme.px(Sizes.transportLine)

    private fun hasRow(row: Int): Boolean = when (row) {
        0 -> there != null
        3 -> speed != null
        4 -> ends != null
        else -> keys.any { it.row == row }
    }

    private fun rowHigh(row: Int): Float {
        val t = theme
        return when (row) {
            0 -> if (speed == null || !inBpm) (if (t.tiny) t.small.cap else t.title.cap) + 2 else if (t.tiny) 2 * t.small.cap + 4 else t.title.cap + t.small.cap + t.px(20)
            1 -> large + t.edge
            2 -> small
            else -> lineHigh
        }
    }

    private fun rowTop(row: Int): Float {
        val between = if (theme.tiny) 2f else theme.px(16)
        return (0 until row).filter(::hasRow).fold(0f) { all, one -> all + rowHigh(one) + between }
    }

    override fun measure(width: Float?): Extent {
        val t = theme
        val last = (4 downTo 0).first(::hasRow)
        val more = listOf(0, 2, 3, 4).any(::hasRow)
        return Extent(if (more) max(mainWide, min(t.metrics.column.value, if (t.tiny) 120f else t.px(340))) else mainWide, rowTop(last) + rowHigh(last))
    }

    override fun stopBox(stop: Int): Box {
        val key = keys.getOrNull(firstIn(stop)) ?: return Box.None
        val top = rowTop(key.row)
        val left = max(0f, wide - mainWide) / 2
        val middle = left + if (options.onPrevious != null) small + gap else 0f
        val row = keys.filter { it.row == key.row }
        val at = row.indexOf(key)
        val apart = if (theme.tiny) 2f else theme.px(16)
        return when (key) {
            Key.Previous -> Box(left, top + (large - small) / 2, small, small)
            Key.Play -> Box(middle, top, large, large + theme.edge)
            Key.Next -> Box(middle + large + gap, top + (large - small) / 2, small, small)
            Key.Stop, Key.Record, Key.Loop, Key.Metronome -> {
                val all = row.size * small + (row.size - 1) * apart
                Box((wide - all) / 2 + at * (small + apart), top, small, small)
            }
            Key.Tempo, Key.Tap -> {
                val tap = if (row.size > 1) (if (theme.tiny) 28f else theme.px(100)) else 0f
                if (key == Key.Tap) Box(wide - tap, top, tap, lineHigh) else Box(0f, top, wide - if (tap > 0) tap + apart else 0f, lineHigh)
            }
            Key.LoopFrom, Key.LoopTo -> {
                val half = (wide - apart) / 2
                Box(at * (half + apart), top, half, lineHigh)
            }
        }
    }

    override fun stopRadius(stop: Int): Float {
        val round = theme.controlRadius(stopBox(stop).h - if (keys.getOrNull(firstIn(stop)) == Key.Play) theme.edge else 0f)
        return if (pieces.getOrNull(firstIn(stop))?.kind == Kind.Range) min(round, theme.px(16)) else round
    }

    // A step at each end, as with a number
    override fun tapped(x: Float, y: Float) {
        val stop = places.indices.firstOrNull { stopBox(it).contains(x, y) } ?: return stage?.tappedBeside() ?: Unit
        if (!canUse(stop)) return
        val index = firstIn(stop)
        val one = pieces[index]
        if (one.kind != Kind.Range) {
            // When the finger lifted, on the clock that events have. A clock of the app's goes before that
            if (keys[index] == Key.Tap) return tapTempo(stop)
            return super.tapped(x, y)
        }
        val box = stopBox(stop)
        val by = if (x < box.x + box.w / 4) -1 else if (x >= box.right - box.w / 4) 1 else 0
        reachPart(index) { if (by != 0) putPart(index, one.way.moved(one.value, by)) }
    }

    // Where a finger came down is known, so that the time it took to hear of it doesn't count
    private var came: Long? = null

    override fun touch(touch: Touch): Boolean {
        if (touch.phase == Touch.Phase.Down) came = stage?.moment
        return false
    }

    private fun tapTempo(stop: Int) {
        val at = came
        came = null
        stage?.go(this, stop, false) { if (at != null) tap(at) else activate(stop) }
    }

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val bit = t.skin.oneBit
        val on = t.on(behind)
        val at = there
        val tempo = speed
        if (at != null) {
            val face = if (tiny) t.small else t.title
            pen.text(face, placeText(at, true), Box(0f, 0f, wide, face.cap + 2), Align.Center, on.text)
            if (tempo != null && inBpm) pen.text(t.small, gone(at, tempo), Box(0f, face.cap + if (tiny) 3f else t.px(14), wide, t.small.cap + 1), Align.Center, on.muted)
        }
        fun Pen.place(stop: Int) {
            val pen = this
            val index = firstIn(stop)
            val key = keys[index]
            val one = pieces[index]
            val now = Now(pressed = pressed && pressedStop == stop && canUse(stop), disabled = !enabled)
            val box = stopBox(stop)
            if (key.row < 3) return pen.button(key, one, box, stopRadius(stop), now)
            val look = controlLook(t, if (bit) Variant.Outline else Variant.Soft, Tone.Neutral, now, behind).copy(deep = false)
            pen.box(box, stopRadius(stop), look)
            if (key == Key.Tap) return pen.text(t.body, word(Word.Tap), box, Align.Center, look.ink)
            val ground = t.on(if (look.filled) look.fill else behind)
            val size = if (tiny) 7f else t.icon(Size.Small) * 0.7f
            val side = if (tiny) 5f else t.px(20)
            for ((icon, by) in listOf(Icons.minus to -1, Icons.plus to 1)) {
                val possible = kept(index, one.way.moved(one.value, by)) != one.value
                val x = if (by < 0) box.x + side else box.right - side
                pen.icon(icon, x, box.cy, size, if (possible) t.markOf(Tone.Primary, ground.color) else on.noFurther, 1.3f)
            }
            val ink = if (inHand == index) ground.words.primary else look.ink
            pen.text(t.body, written(index), Box(box.x + 2 * side, box.y, box.w - 4 * side, box.h), Align.Center, ink)
        }
        for (stop in places.indices) pen.part(canUse(stop), stopBox(stop)) { pen.place(stop) }
        // They only show
        if (tempo != null && Key.Tempo !in keys) pen.text(t.body, tempoText(tempo), Box(0f, rowTop(3), wide, lineHigh), Align.Center, on.text)
        ends?.let { if (Key.LoopFrom !in keys) pen.text(t.body, loopText(it), Box(0f, rowTop(4), wide, lineHigh), Align.Center, on.text) }
    }

    private fun Pen.button(key: Key, one: ControlPart, box: Box, radius: Float, now: Now) {
        val t = theme
        val main = key.row == 1
        val play = key == Key.Play
        val variant = if (play || !main && one.on) Variant.Solid else if (main) Variant.Ghost else if (t.skin.oneBit) Variant.Outline else Variant.Soft
        val tone = if (play) Tone.Primary else if (key == Key.Record && one.on) Tone.Danger else if (one.on) Tone.Primary else Tone.Neutral
        val look = controlLook(t, variant, tone, now, behind).let { if (main) it else it.copy(deep = false) }
        val face = box(box, radius, look)
        val size = if (t.tiny) 11f else face.h * if (play) 0.46f else if (main) 0.52f else 0.44f
        val icon = when (key) {
            Key.Previous -> Icons.previous
            Key.Play -> if (plays) Icons.pause else Icons.play
            Key.Next -> Icons.next
            Key.Stop -> Icons.stop
            Key.Record -> Icons.record
            Key.Loop -> Icons.repeat
            else -> Icons.metronome
        }
        if (key == Key.Stop || key == Key.Record) sign(icon, face.cx, face.cy, size, look.ink) else icon(icon, face.cx, face.cy, size, look.ink)
    }

    override fun voice(): Voice? = reads.takeIf(String::isNotEmpty)?.let { Voice(it) }

    // For a person play is a button that says what it does now
    override fun voices(): List<Voice> = pieceVoices().mapIndexed { i, voice ->
        val key = keys[i]
        val now = if (key.kind == Kind.Range) voice else voice.copy(press = { if (key == Key.Tap) activate(i) else reach(i) }, enabled = voice.enabled && canUse(i))
        // One that the app has a name for is that, and on or off
        if (key == Key.Play && heardName("play", "").isEmpty()) now.copy(label = word(if (plays) Word.Pause else Word.Play), part = Part.Button, on = null) else now
    }

    private companion object {
        // So many bars, if nobody says where it ends
        const val BARS = 256L
    }
}
