package net.arxenal.math

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin

/** One stage of an envelope: it goes from the level before it to its own. */
public data class EnvelopeStage(
    /** Its id. Made from the label if left out. `attack`, `hold`, `decay`, `sustain` and `release` have names of their own. */
    val id: String = "",
    /** What it is called. Left out: the word for its id. */
    val label: String = "",
    /** How long it takes, in milliseconds. Null: it lasts as long as the note is held. */
    val time: Float? = null,
    /** Where it ends, from 0 to 1. Null: at the level of the next stage that has one, as a decay ends at the sustain. */
    val level: Float? = null,
    /** Its level can't be set: an attack always ends at 1, and a release at 0. */
    val fixed: Boolean = false,
    /** How it gets there. 0 is straight, up to 1 is quick at first and then slower, and down to -1 the other way. */
    val curve: Float = 0f,
    /** What its time is put back to. */
    val defaultTime: Float? = null,
    /** What its level is put back to. */
    val defaultLevel: Float? = null,
    /** How long it is as a share of its longest, from 0 to 1, where nobody knows the milliseconds. It goes before [time]. Null: it says a time, or lasts. */
    val place: Float? = null,
    /** How many whole steps [place] has. 0: 200. */
    val steps: Int = 0,
    /** What its place is put back to. */
    val defaultPlace: Float? = null,
    /** How many whole steps its level has. 0: it goes by hundredths, and has no scale. */
    val levelSteps: Int = 0,
    /** Asked what to write in place of its time, or its place, with the unit: [WordsFor], or a function. Null: the kit writes that itself. */
    val timeSays: ((Float) -> String)? = null,
    /** The same for its level. */
    val levelSays: ((Float) -> String)? = null,
) {
    /** It has neither a time nor a place: it takes as long as the note is held. */
    public val lasts: Boolean get() = time == null && place == null
}

/** What envelopes look like, as numbers. */
public object Envelopes {
    /** The usual four. */
    public fun adsr(attack: Float = 10f, decay: Float = 200f, sustain: Float = 0.7f, release: Float = 300f): List<EnvelopeStage> = listOf(
        EnvelopeStage("attack", time = attack, level = 1f, fixed = true),
        EnvelopeStage("decay", time = decay),
        EnvelopeStage("sustain", level = sustain),
        EnvelopeStage("release", time = release, level = 0f, fixed = true),
    )

    /** With a while at the top. */
    public fun ahdsr(attack: Float, hold: Float, decay: Float, sustain: Float, release: Float): List<EnvelopeStage> =
        adsr(attack, decay, sustain, release).toMutableList().apply { add(1, EnvelopeStage("hold", time = hold, level = 1f, fixed = true)) }

    /** Up and down again. */
    public fun ad(attack: Float, decay: Float): List<EnvelopeStage> =
        listOf(EnvelopeStage("attack", time = attack, level = 1f, fixed = true), EnvelopeStage("decay", time = decay, level = 0f, fixed = true))

    /** Where a stage ends, wherever that comes from. */
    public fun levelOf(stages: List<EnvelopeStage>, index: Int): Float =
        stages.drop(index).firstNotNullOfOrNull { one -> one.level?.takeIf(Float::isFinite) }?.coerceIn(0f, 1f) ?: 0f

    /** How far it is on its way to its level after this share of its time, both from 0 to 1: as a capacitor is charged. */
    public fun bend(share: Float, curve: Float): Float {
        val at = share.coerceIn(0f, 1f)
        val k = 6.0 * curve.coerceIn(-1f, 1f)
        return if (abs(k) < 1e-3) at else ((1 - exp(-k * at)) / (1 - exp(-k))).toFloat()
    }

    /** What one stage has of the picture, in shares of it: to the right and upwards. */
    public data class Span(val fromX: Float, val fromY: Float, val toX: Float, val toY: Float)

    /** Every stage with a time takes at least this much of its room, so that one of 1 ms can be taken hold of beside one of 10 s. */
    public const val LEAST: Float = 0.15f

    /** One that lasts as long as the note takes this many rooms. */
    public const val HELD: Float = 1f

    private fun roomOf(timed: Int, held: Int) = 1 / max(1e-6f, timed + HELD * held)

    /** The way that how long a stage is goes: that of its place if it says one, or else that of [times]. */
    public fun wayOf(stage: EnvelopeStage, times: Travel): Travel = if (stage.place == null) times else Travel(0f, 1f, 0.001f, RangeScale.Even, stage.steps)

    /** The way of its level: by hundredths, or by as many whole steps as it says. */
    public fun levelWay(stage: EnvelopeStage): Travel =
        if (stage.levelSteps > 0) Travel(0f, 1f, 0.001f, RangeScale.Even, stage.levelSteps) else Travel(0f, 1f, 0.01f)

    /** Where each stage is drawn. */
    public fun pictureOf(stages: List<EnvelopeStage>, times: Travel): List<Span> {
        val timed = stages.count { !it.lasts }
        val room = roomOf(timed, stages.size - timed)
        var x = 0f
        var y = 0f
        return stages.mapIndexed { i, one ->
            val time = one.time
            val place = one.place
            val along = if (place != null) (if (place.isFinite()) place.coerceIn(0f, 1f) else 0f) else if (time != null) times.share(time) else null
            val wide = room * if (along != null) LEAST + (1 - LEAST) * along else HELD
            val to = levelOf(stages, i)
            // What lasts is on its level all the time
            Span(x, if (along != null) y else to, x + wide, to).also {
                x = it.toX
                y = to
            }
        }
    }

    /** The other way: where on the way of its time, or its place, a stage is that is so wide. */
    public fun timeShare(width: Float, timed: Int, held: Int): Float = ((width / roomOf(timed, held) - LEAST) / (1 - LEAST)).coerceIn(0f, 1f)

    /** A place as a share of its way, as exactly as its [steps] need it: `45%`, and with more than 100 of them `44.5%`. 0 are 200. */
    public fun placeText(share: Float, steps: Int): String = Units.text(share * 100, if (steps in 1..100) 1f else 0.1f, "%")

    /** How long something takes, as people read it: `8.5 ms`, `250 ms`, `1.25 s`. */
    public fun timeText(ms: Float): String = when {
        ms < 9.95f -> Units.text(ms, 0.1f, "ms")
        ms < 999.5f -> Units.text(ms, 1f, "ms")
        else -> Units.text(ms / 1000, if (ms < 9995) 0.01f else 0.1f, "s")
    }
}

/** One turn of a wave. */
public enum class WaveShape {
    /** None. */
    None,

    /** Begins at 0 and rises. */
    Sine,

    /** The same, in straight lines. */
    Triangle,

    /** Rises from -1 to 1. */
    Saw,

    /** Falls from 1 to -1. */
    SawDown,

    /** Up first, and then down. */
    Square,
}

/** What waves look like, as numbers. */
public object Waves {
    /** From -1 to 1. The [phase] is in turns: 1.25 is as 0.25. */
    public fun at(shape: WaveShape, phase: Float): Float {
        val t = phase - floor(phase)
        return when (shape) {
            WaveShape.None -> 0f
            WaveShape.Sine -> sin(t * 2 * PI.toFloat())
            WaveShape.Triangle -> if (t < 0.25f) 4 * t else if (t < 0.75f) 2 - 4 * t else 4 * t - 4
            WaveShape.Saw -> 2 * t - 1
            WaveShape.SawDown -> 1 - 2 * t
            WaveShape.Square -> if (t < 0.5f) 1f else -1f
        }
    }

    /** So many samples of it. */
    public fun samplesOf(shape: WaveShape, count: Int, turns: Float = 1f): List<Float> = List(max(0, count)) { at(shape, turns * it / count) }

    /** The lowest and the highest in one column of a picture. */
    public data class Column(val low: Float = 0f, val high: Float = 0f)

    // Between two places, both in samples: 1.5 is in the middle between the second and the third
    private fun columnOf(samples: List<Float>, from: Double, to: Double): Column {
        fun sample(i: Int) = samples[i].takeIf(Float::isFinite) ?: 0f
        val last = samples.lastIndex.toDouble()
        val begin = from.coerceIn(0.0, last)
        val end = to.coerceIn(begin, last)
        fun between(place: Double): Float {
            val before = floor(place).toInt()
            val after = min(samples.lastIndex, before + 1)
            return sample(before) + (sample(after) - sample(before)) * (place - before).toFloat()
        }
        val all = listOf(between(begin), between(end)) + (ceil(begin).toInt()..floor(end).toInt()).map(::sample)
        return Column(all.min(), all.max())
    }

    /**
     * What each column of a picture has between two places, which are shares of all samples. No peak is lost, however many there are, and between two it
     * is straight. What isn't a number counts as 0.
     */
    public fun columnsOf(samples: List<Float>, from: Float, to: Float, count: Int): List<Column> {
        if (samples.isEmpty() || count < 1) return emptyList()
        val begin = from.toDouble().coerceIn(0.0, 1.0) * samples.lastIndex
        val end = to.toDouble().coerceIn(0.0, 1.0) * samples.lastIndex
        return List(count) { columnOf(samples, begin + (end - begin) * it / count, begin + (end - begin) * (it + 1) / count) }
    }

    /** The frequency of one of so many levels. [even]: they are as many Hz from each other, as a Fourier transform has them. Otherwise as many times. */
    public fun hzOf(level: Int, count: Int, even: Boolean, low: Float, high: Float): Float {
        val share = if (count > 1) level.toFloat() / (count - 1) else 0f
        return if (even || low <= 0) low + (high - low) * share else (low * (high.toDouble() / low).pow(share.toDouble())).toFloat()
    }

    /** Levels from one frequency to another, drawn so that ten times as much is as far everywhere. */
    public fun spectrumOf(levels: List<Float>, even: Boolean, low: Float, high: Float, count: Int): List<Column> {
        if (!even || !(low > 0) || !(high > low)) return columnsOf(levels, 0f, 1f, count)
        if (levels.isEmpty()) return emptyList()
        val times = high.toDouble() / low
        fun place(share: Double) = (times.pow(share) - 1) / (times - 1) * levels.lastIndex
        return List(max(0, count)) { columnOf(levels, place(it.toDouble() / count), place((it + 1.0) / count)) }
    }

    /** The first sample that is at or above this after one below. 0 if there is none. */
    public fun firstRise(samples: List<Float>, through: Float): Int =
        (1..samples.lastIndex).firstOrNull { samples[it - 1] < through && samples[it] >= through } ?: 0

    /** A frequency as people read it: `440 Hz`, `1.2 kHz`. */
    public fun hzText(hz: Float): String = if (hz < 999.5f) Units.text(hz, 1f, "Hz") else Units.text(hz / 1000, 0.1f, "kHz")
}
