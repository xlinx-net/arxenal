package net.arxenal

import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import net.arxenal.math.EnvelopeStage
import net.arxenal.math.Envelopes
import net.arxenal.math.Letters
import net.arxenal.math.Mark
import net.arxenal.math.RangeScale
import net.arxenal.math.Series
import net.arxenal.math.Travel
import net.arxenal.math.WaveShape
import net.arxenal.math.Waves
import kotlin.math.abs
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min

private fun Theme.pictureHigh(height: Dp): Float = if (height > 0.dp) height.value else px(Sizes.chartPicture)

// --- Envelope ---------------------------------------------------------------------------------------------------------

/**
 * What an app can do with an [ArxEnvelope] after it was made. A press holds the time of a stage, the next one its level if it has one of its own, then its
 * curve, and the one after lets go. A finger drags the end of a stage: to the side for its time, and up and down for its level.
 */
@Stable
public class ArxEnvelopeState(stages: List<EnvelopeStage> = emptyList()) : PartedState<ArxEnvelopeOptions>(ArxEnvelopeOptions()), ArxValueState, ArxReads, ArxPartsState {
    private enum class What { Time, Place, Level, Curve }

    private class Meant(val stage: Int, val what: What)

    private var all by mutableStateOf(stages.ifEmpty { Envelopes.adsr() })

    // What each part is
    private var meant = emptyList<Meant>()

    // Of the dial's places, the one that a finger took
    private var grabbed = -1

    /** What it has now. */
    public val stages: List<EnvelopeStage> get() = all

    /** Others, or the same with other values. The dial stays on its stage, by the id. Doesn't call back. */
    public fun setStages(stages: List<EnvelopeStage>) {
        val said = fitted(stages.ifEmpty { Envelopes.adsr() })
        // What a finger has stays where that is, and what these say of it waits
        val to = said.map { one -> all.find { it.id == one.id }?.let { was -> kept(one, was) } ?: one }
        if (to == all) return
        all = to
        build()
        changed()
    }

    private fun kept(one: EnvelopeStage, was: EnvelopeStage): EnvelopeStage {
        val length = one.place ?: one.time
        val has = length != null && (one.place == null) == (was.place == null) && !was.lasts && waits("-${one.id}") { set(one.id, length, null) }
        val level = one.level
        val hasLevel = level != null && was.level != null && !one.fixed && waits(if (one.lasts) "-${one.id}" else "-${one.id}-level") { set(one.id, null, level) }
        val with = if (has) one.copy(time = was.time, place = was.place) else one
        return if (hasLevel) with.copy(level = was.level) else with
    }

    /** Other words for how long one is: see [EnvelopeStage.timeSays]. Before the value or after it: words are for the one that they name. False if there is no stage with this id. */
    public fun setTimeSays(stage: String, says: ((Float) -> String)?): Boolean = say(stage) { it.copy(timeSays = says) }

    /** The same for its level. */
    public fun setLevelSays(stage: String, says: ((Float) -> String)?): Boolean = say(stage) { it.copy(levelSays = says) }

    private fun say(stage: String, with: (EnvelopeStage) -> EnvelopeStage): Boolean {
        if (all.none { it.id == stage }) return false
        all = all.map { if (it.id == stage) with(it) else it }
        pieces.forEachIndexed { i, one -> one.says = saysOf(all[meant[i].stage], meant[i].what) }
        changed()
        return true
    }

    private fun saysOf(one: EnvelopeStage, what: What) = when (what) {
        What.Time, What.Place -> one.timeSays
        What.Level -> one.levelSays
        What.Curve -> null
    }

    /** How long one is and its level, and what is null stays. [time] is the place of a stage that says that. False if there is no stage with this id. Doesn't call back. */
    public fun set(stage: String, time: Float?, level: Float?): Boolean {
        val index = all.indexOfFirst { it.id == stage }
        if (index < 0) return false
        val length = if (all[index].place != null) What.Place else What.Time
        for ((what, to) in listOf(length to time, What.Level to level)) {
            val part = partOf(index, what)
            if (to == null || part < 0 || waits(pieces[part].end) { if (what == What.Level) set(stage, null, to) else set(stage, to, null) }) continue
            setPart(part, to)
            take(part)
        }
        return true
    }

    /** Everything that has a default goes back to it, as if a person did it. A curve goes back to 0. */
    public fun reset() {
        for (i in pieces.indices) {
            val one = pieces.getOrNull(i) ?: return
            one.default?.let { landPart(i, one.way.taken(it, one.value)) }
            if (isGone) return
        }
    }

    override val name: String get() = "envelope"
    override val wantedId: String get() = idOr(options.id, options.label, "envelope")
    override val width: Width get() = options.width
    override val ownName: String get() = label.ifEmpty { word(Word.Envelope) }

    override fun labelOf(options: ArxEnvelopeOptions): String = options.label

    override fun accept(last: ArxEnvelopeOptions?, now: ArxEnvelopeOptions) {
        all = fitted(all)
        build()
    }

    override fun named(): Unit = build()

    override fun sayingOf(options: ArxEnvelopeOptions): Any? = options.stages

    override fun assign(now: ArxEnvelopeOptions, first: Boolean): Unit = setStages(now.stages)

    override fun save(): Any? =
        ArrayList(all.map { arrayListOf(it.id, it.label, it.time, it.level, it.fixed, it.curve, it.defaultTime, it.defaultLevel, it.place, it.steps, it.defaultPlace, it.levelSteps) })

    override fun restore(saved: Any) {
        all = (saved as? List<*>)?.mapNotNull { one ->
            val of = (one as? List<*>)?.takeIf { it.size == 12 } ?: return@mapNotNull null
            EnvelopeStage(
                of[0] as? String ?: return,
                of[1] as? String ?: return,
                of[2] as? Float,
                of[3] as? Float,
                of[4] == true,
                of[5] as? Float ?: 0f,
                of[6] as? Float,
                of[7] as? Float,
                of[8] as? Float,
                of[9] as? Int ?: 0,
                of[10] as? Float,
                of[11] as? Int ?: 0,
            )
        }?.takeIf { it.isNotEmpty() } ?: return
    }

    private val times: Travel get() = Travel(options.shortest, options.longest, 0.1f, RangeScale.Log, options.steps, options.marks)

    // Each with an id, and with values that there can be
    private fun fitted(stages: List<EnvelopeStage>): List<EnvelopeStage> {
        val ids = unique(stages.map { it.id.ifEmpty { idOf(it.label) } })
        val times = times
        return stages.mapIndexed { i, one ->
            one.copy(
                id = ids[i],
                time = one.time?.takeIf { one.place == null }?.let { times.taken(it, times.min) }, // With both the place counts
                place = one.place?.let { Envelopes.wayOf(one, times).taken(it, 0f) },
                level = one.level?.let { if (it.isFinite()) (if (one.levelSteps > 0 && !one.fixed) Envelopes.levelWay(one).taken(it, 0f) else it.coerceIn(0f, 1f)) else 0f },
                curve = if (one.curve.isFinite()) one.curve.coerceIn(-1f, 1f) else 0f,
            )
        }
    }

    // Without what the app calls that part
    private fun plainNameOf(one: EnvelopeStage): String = one.label.ifEmpty { wordNamed("stage_${one.id}") ?: one.id }

    private fun nameOf(one: EnvelopeStage): String = heardName(one.id, plainNameOf(one))

    private fun writtenOf(one: EnvelopeStage): String = writtenName(one.id, plainNameOf(one))

    override fun partsRenamed(): Unit = build()

    private fun build() {
        val made = mutableListOf<ControlPart>()
        val what = mutableListOf<Meant>()
        val places = mutableListOf<List<Int>>()
        all.forEachIndexed { i, one ->
            val from = made.size
            val said = word(Word.LabelAndPart, called, nameOf(one))
            fun add(kind: What, end: String, more: Word?, way: Travel, value: Float, default: Float?) {
                val name = if (more == null) said else word(Word.LabelAndPart, said, heardName("${one.id}$end", word(more)))
                made += ControlPart("-${one.id}$end", name, way = way, value = value, unit = if (kind == What.Time) "ms" else "", default = default, says = saysOf(one, kind))
                what += Meant(i, kind)
            }
            val time = one.time
            val place = one.place
            val level = one.level
            if (place != null) add(What.Place, "", null, Envelopes.wayOf(one, times), place, one.defaultPlace) else if (time != null) add(What.Time, "", null, times, time, one.defaultTime)
            if (level != null && !one.fixed) add(What.Level, if (one.lasts) "" else "-level", Word.PartLevel.takeIf { !one.lasts }, Envelopes.levelWay(one), level, one.defaultLevel)
            if (!one.lasts && options.curves) add(What.Curve, "-curve", Word.PartCurve, CURVES, one.curve, 0f)
            if (made.size > from) places += (from until made.size).toList()
        }
        meant = what
        setPieces(made, places)
    }

    private fun partOf(stage: Int, what: What) = meant.indexOfFirst { it.stage == stage && it.what == what }

    // What sets where a stage ends: its own level, or that of the stage it goes to
    private fun levelPart(stage: Int): Int = all.indices.drop(stage).firstOrNull { all[it].level != null }?.let { partOf(it, What.Level) } ?: -1

    // The stages have the value of this part from now on
    private fun take(index: Int) {
        val is0 = meant[index]
        val value = pieces[index].value
        all = all.mapIndexed { i, one ->
            if (i != is0.stage) one else when (is0.what) {
                What.Time -> one.copy(time = value)
                What.Place -> one.copy(place = value)
                What.Level -> one.copy(level = value)
                What.Curve -> one.copy(curve = value)
            }
        }
    }

    override fun partChanged(index: Int) {
        take(index)
        val is0 = meant[index]
        options.onChange?.invoke(all[is0.stage].id, is0.what.name.lowercase(), pieces[index].value)
    }

    override fun partSays(index: Int, value: Float): String = when (meant[index].what) {
        What.Time -> Envelopes.timeText(value)
        What.Place -> Envelopes.placeText(value, all[meant[index].stage].steps)
        What.Level -> Envelopes.placeText(value, max(100, all[meant[index].stage].levelSteps))
        What.Curve -> numberText(value * 100, 5f)
    }

    /** What each stage has, in words. */
    override val reads: String
        get() = word(
            Word.LabelAndValue,
            called,
            joined(
                all.mapIndexed { i, one ->
                    val length = partOf(i, if (one.place != null) What.Place else What.Time)
                    val own = partOf(i, What.Level)
                    val level = if (own >= 0) heard(written(own)) else if (one.lasts) numberText(Envelopes.levelOf(all, i) * 100, 1f, PERCENT) else ""
                    word(Word.NameAndValue, nameOf(one), joined(if (length >= 0) heard(written(length)) else "", level))
                },
            ),
        )

    override fun voice(): Voice = Voice(reads, Part.Image)

    // --- How it looks

    override fun measure(width: Float?): Extent {
        val t = theme
        return Extent(width ?: t.metrics.column.value, t.titleHigh + t.pictureHigh(options.height) + if (t.tiny) 0f else t.px(14) + t.small.cap)
    }

    internal val picture: Box
        get() {
            val t = theme
            val side = if (t.tiny) 2f else t.px(16)
            val top = t.titleHigh + if (t.tiny) 2f else t.px(12)
            return Box(side, top, wide - 2 * side, t.titleHigh + t.pictureHigh(options.height) - top - if (t.tiny) 2f else t.px(2))
        }

    private val spans: List<Envelopes.Span> get() = Envelopes.pictureOf(all, times)

    private fun stageAt(stop: Int) = meant[firstIn(stop)].stage

    // Where a stage is taken hold of: at its end, and in the middle of one that lasts
    private fun grip(stage: Int): Pair<Float, Float> {
        val span = spans[stage]
        val box = picture
        val x = if (!all[stage].lasts) span.toX else (span.fromX + span.toX) / 2
        return box.x + x * box.w to box.bottom - span.toY * box.h
    }

    override fun stopBox(stop: Int): Box {
        if (stop !in places.indices) return Box.None
        val (x, y) = grip(stageAt(stop))
        val half = if (theme.tiny) 3f else theme.px(16)
        return Box(x - half, y - half, 2 * half, 2 * half)
    }

    override fun stopRadius(stop: Int): Float = stopBox(stop).h / 2

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val bit = t.skin.oneBit
        val on = t.on(behind)
        val box = picture
        val color = t.markOf(options.tone, behind)
        // One that somebody else marks goes before the one that the dial is on
        val given = named(givenPart)
        val hand = if (given < 0) inHand else if (givenHeld) given else -1
        val shown = if (given >= 0) given else if (hand >= 0) hand else firstIn(focusedStop)
        val says = meant.getOrNull(shown)?.let { is0 ->
            val name = all[is0.stage].let { if (is0.what == What.Curve) writtenName("${it.id}-curve", word(Word.PartCurve)) else writtenOf(it) }
            written(shown).let { if (it.isEmpty() || name.isEmpty()) name + it else word(Word.NameAndValue, name, it) }
        }.orEmpty()
        pen.title(label, says, wide, behind, hand >= 0)
        val faint = t.faint(behind)
        pen.rect(Box(box.x, box.bottom, box.w, if (tiny) 1f else t.stroke), 0f, faint)
        val spans = spans
        fun x(share: Float) = box.x + share * box.w
        fun y(share: Float) = box.bottom - share * box.h
        // The way of one stage, as points: two where it is straight
        val ways = spans.mapIndexed { i, span ->
            val curve = if (all[i].lasts) 0f else all[i].curve
            val steps = if (curve == 0f) 1 else max(2, ((x(span.toX) - x(span.fromX)) / if (tiny) 2f else max(2f, t.px(4))).toInt())
            (0..steps).map { k ->
                val share = k.toFloat() / steps
                x(span.fromX + (span.toX - span.fromX) * share) to y(span.fromY + (span.toY - span.fromY) * Envelopes.bend(share, curve))
            }
        }
        if (!bit) pen.below(ways.flatten(), box.bottom, on.areas[options.tone])
        // Where one ends and the next begins
        if (!tiny) for (span in spans.dropLast(1)) {
            var at = box.y
            while (at < box.bottom) {
                pen.rect(Box(x(span.toX), at, 1f, t.px(5)), 0f, faint)
                at += t.px(12)
            }
        }
        val line = if (tiny) 1f else max(2f, t.px(5))
        for (way in ways) for (i in 1..way.lastIndex) pen.line(way[i - 1].first, way[i - 1].second, way[i].first, way[i].second, line, color)
        for (stop in places.indices) {
            val (gx, gy) = grip(stageAt(stop))
            val radius = if (tiny) 2f else t.px(11)
            pen.part(canUse(stop), Box(gx - radius, gy - radius, 2 * radius, 2 * radius)) {
                pen.disc(gx, gy, radius, color)
                if (hand < 0 || placeOf(hand) != stop) pen.disc(gx, gy, radius - if (tiny) 1f else t.px(4), if (bit) Color.Black else behind)
            }
        }
        if (tiny) return
        // One name that has no room, and all are letters: A D S R
        val names = all.map(::writtenOf)
        val whole = names.indices.all { t.small.width(names[it]) + t.px(8) <= (spans[it].toX - spans[it].fromX) * box.w }
        names.forEachIndexed { i, name ->
            val plain = plainNameOf(all[i])
            val words = if (whole || plain.isEmpty()) name else letterFor(all[i].id, Letters.first(plain, 1)) // One that isn't written is a letter all the same
            val from = x(spans[i].fromX)
            val place = Box(from, tall - t.small.cap - t.px(4), x(spans[i].toX) - from, t.small.cap)
            val here = meant.getOrNull(shown)?.stage == i
            // One that has nothing to be changed is as it always was
            val can = meant.indices.filter { meant[it].stage == i }.let { mine -> mine.isEmpty() || mine.any(::usable) }
            pen.part(can, place) { pen.text(t.small, words, place, Align.Center, if (here) on.text else on.muted) }
        }
    }

    // --- A finger

    private fun nearest(x: Float, y: Float): Int {
        val away = places.indices.map { stop -> grip(stageAt(stop)).let { (gx, gy) -> hypot(gx - x, gy - y) } }
        val found = away.indices.minByOrNull { away[it] } ?: return -1
        return if (away[found] < theme.px(44)) found else -1
    }

    override fun touch(touch: Touch): Boolean {
        if (touch.phase == Touch.Phase.Down) grabbed = nearest(touch.x, touch.y)
        if (touch.phase != Touch.Phase.Drag || grabbed !in places.indices) return false
        val stage = stageAt(grabbed)
        val id = all[stage].id
        // The time may have gone dim under the finger, which goes on with the level that it has then. One that comes down on what is dim has nothing
        val level = levelPart(stage)
        val onlyLevel = !canUse(grabbed)
        if (onlyLevel && !(touch.dragging && usable(level) && hasHand(pieces[level].end))) return false
        if ((heldNow < 0 || (if (onlyLevel) heldNow != level else placeOf(heldNow) != grabbed)) && !holdPart(if (onlyLevel) level else takenIn(grabbed))) return true
        val box = picture
        val length = partOf(stage, if (all[stage].place != null) What.Place else What.Time)
        if (usable(length)) {
            val timed = all.count { !it.lasts }
            val share = Envelopes.timeShare((touch.x - box.x) / max(1f, box.w) - spans[stage].fromX, timed, all.size - timed)
            fingerOn(length)
            putPart(length, Envelopes.wayOf(all[stage], times).under(share))
        }
        // The app may have given it other stages by now
        if (usable && all.getOrNull(stage)?.id == id) levelPart(stage).let {
            if (!usable(it)) return@let
            fingerOn(it)
            putPart(it, ((box.bottom - touch.y) / max(1f, box.h)).coerceIn(0f, 1f))
        }
        return true
    }

    override fun tapped(x: Float, y: Float) {
        val stop = nearest(x, y)
        if (stop < 0) stage?.tappedBeside() else reachPart(takenIn(stop))
    }

    private companion object {
        val CURVES = Travel(-1f, 1f, 0.05f, marks = listOf(Mark(0f)))
    }
}

// --- Waveform ---------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxWaveform] after it was made. Its marks never go past each other: one that is moved ends at the next, and pushes none. */
@Stable
public class ArxWaveformState(start: Float? = null, end: Float? = null, loopFrom: Float? = null, loopTo: Float? = null) :
    PartedState<ArxWaveformOptions>(ArxWaveformOptions()), ArxValueState, ArxReads {
    private enum class Flag(val id: String, val word: Word, val opens: Boolean) {
        Start("start", Word.MarkStart, true),
        LoopFrom("loop_from", Word.MarkLoopFrom, true),
        LoopTo("loop_to", Word.MarkLoopTo, false),
        End("end", Word.MarkEnd, false),
    }

    // Where each is, as far as somebody gave it
    private var given by mutableStateOf(listOf(start, loopFrom, loopTo, end))
    private var flags = emptyList<Flag>()
    private var wave by mutableStateOf(emptyList<Float>())
    private var form by mutableStateOf(WaveShape.None)
    private var playing by mutableStateOf<Float?>(null)
    private var closer by mutableFloatStateOf(1f)
    private var from by mutableFloatStateOf(0f)
    private var grabbed = -1

    /** Other samples, from -1 to 1. */
    public fun setSamples(samples: List<Float>) {
        wave = samples.toList()
    }

    /** One turn of a wave in place of samples. */
    public fun setShape(shape: WaveShape) {
        form = shape
    }

    /** Where it is now, as the app says. Null: it isn't shown. */
    public fun setPlayhead(at: Float?) {
        playing = at.orUnknown()
    }

    /** How many times closer it is than all of it, and where what shows begins. */
    public fun setView(zoom: Float, view: Float) {
        closer = if (zoom.isFinite()) max(1f, zoom) else 1f
        from = if (view.isFinite()) view else 0f
    }

    /** Puts a mark somewhere, as far as the ones beside it: `start`, `loop_from`, `loop_to` or `end`. False if it hasn't this one. Doesn't call back. */
    public fun setMark(mark: String, value: Float): Boolean {
        val index = flags.indexOfFirst { it.id == mark }
        if (index < 0) return false
        if (waits(pieces[index].end) { setMark(mark, value) }) return true
        if (value.isFinite()) setPart(index, kept(index, value))
        remember()
        return true
    }

    /** Where that mark is, or null. */
    public fun mark(mark: String): Float? = pieces.getOrNull(flags.indexOfFirst { it.id == mark })?.value

    /** How many times closer it is than all of it. */
    public val zoom: Float get() = closer

    /** Where what shows begins now. What a hand holds is in view, with a little of what is beside it. */
    public val view: Float
        get() {
            val wide = length / closer
            val most = max(0f, length - wide)
            val begins = from.coerceIn(0f, most)
            val at = pieces.getOrNull(heldNow)?.value
            if (at == null || closer <= 1) return begins
            return (if (at < begins + wide * 0.1f) at - wide * 0.1f else if (at > begins + wide * 0.9f) at - wide * 0.9f else begins).coerceIn(0f, most)
        }

    override val name: String get() = "waveform"
    override val wantedId: String get() = idOr(options.id, options.label, "waveform")
    override val width: Width get() = options.width
    override val ownName: String get() = label.ifEmpty { word(Word.Waveform) }
    private val length: Float get() = if (options.length > 0 && options.length.isFinite()) options.length else 100f

    override fun labelOf(options: ArxWaveformOptions): String = options.label

    override fun accept(last: ArxWaveformOptions?, now: ArxWaveformOptions) {
        if (last?.samples != now.samples) setSamples(now.samples)
        if (last?.shape != now.shape) setShape(now.shape)
        if (last?.playhead != now.playhead) setPlayhead(now.playhead)
        if (last?.zoom != now.zoom || last.view != now.view) setView(now.zoom, now.view)
        build()
    }

    override fun named(): Unit = build()

    override fun sayingOf(options: ArxWaveformOptions): Any? = options.run { listOf(start, loopFrom, loopTo, end) }

    override fun assign(now: ArxWaveformOptions, first: Boolean) {
        val said = listOf(now.start, now.loopFrom, now.loopTo, now.end).mapIndexed { i, to ->
            // One that a finger has stays where that is
            val flag = Flag.entries[i]
            val index = flags.indexOf(flag)
            if (to != null && index >= 0 && waits(pieces[index].end) { setMark(flag.id, to) }) given[i] else to
        }
        // What isn't a number stays what it was
        val to = said.zip(given) { next, had -> if (next == null || next.isFinite()) next else had?.takeIf(Float::isFinite) ?: 0f }
        if (to == given) return
        given = to
        build()
        changed()
    }

    override fun save(): Any? = ArrayList(given)

    override fun restore(saved: Any) {
        given = (saved as? List<*>)?.takeIf { it.size == 4 }?.map { it as? Float } ?: return
    }

    private fun build() {
        val way = Travel(0f, length, options.step)
        var before = 0f
        val there = Flag.entries.zip(given).mapNotNull { (flag, at) ->
            if (at == null) null else flag to (if (at.isFinite()) at else 0f).coerceIn(before, way.max).also { before = it } // None begins before the one that it comes after
        }
        flags = there.map { it.first }
        val made = there.map { (flag, at) ->
            ControlPart("-${flag.id.replace('_', '-')}", word(Word.LabelAndPart, called, word(flag.word)), way = way, value = at, unit = options.unit)
        }
        setPieces(made, made.indices.map(::listOf))
    }

    private fun remember() {
        given = Flag.entries.map { flag -> pieces.getOrNull(flags.indexOf(flag))?.value }
    }

    override fun kept(index: Int, value: Float): Float {
        val low = pieces.getOrNull(index - 1)?.value ?: 0f
        return value.coerceIn(low, max(low, pieces.getOrNull(index + 1)?.value ?: length))
    }

    override fun partChanged(index: Int) {
        remember()
        options.onChange?.invoke(flags[index].id, pieces[index].value)
    }

    /** What it shows and where its marks are, in words. */
    override val reads: String
        get() {
            val what = if (wave.isNotEmpty()) "" else if (form == WaveShape.None) word(Word.NoPoints) else word(WAVES.getValue(form))
            return word(Word.LabelAndValue, called, joined(listOf(what) + pieces.indices.map { word(Word.NameAndValue, word(flags[it].word), written(it)) }))
        }

    override fun voice(): Voice = Voice(reads, Part.Image)

    // --- How it looks

    private val head: Float get() = if (label.isEmpty() && pieces.isEmpty()) 0f else theme.titleHigh

    override fun measure(width: Float?): Extent = Extent(width ?: theme.metrics.column.value, head + theme.pictureHigh(options.height))

    private val picture: Box get() = (if (theme.tiny) 2f else theme.px(10)).let { Box(it, head, wide - 2 * it, tall - head) }

    private fun xOf(value: Float): Float = picture.let { it.x + (value - view) / length * closer * it.w }

    override fun stopBox(stop: Int): Box {
        val one = pieces.getOrNull(firstIn(stop)) ?: return Box.None
        val box = picture
        val half = if (theme.tiny) 2f else theme.px(13)
        return Box(xOf(one.value).coerceIn(box.x, max(box.x, box.right)) - half, box.y, 2 * half, box.h)
    }

    override fun stopRadius(stop: Int): Float = if (theme.tiny) 0f else theme.px(8)

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val bit = t.skin.oneBit
        val on = t.on(behind)
        val box = picture
        val hand = inHand
        val shown = if (hand >= 0) hand else firstIn(focusedStop)
        if (head > 0) pen.title(label, if (shown < 0) "" else word(Word.NameAndValue, word(flags[shown].word), written(shown)), wide, behind, hand >= 0)
        val loopFrom = mark(Flag.LoopFrom.id)
        val loopTo = mark(Flag.LoopTo.id)
        if (loopFrom != null && loopTo != null && !bit) { // What repeats has a ground of its own
            val begins = xOf(loopFrom).coerceIn(box.x, box.right)
            pen.rect(Box(begins, box.y, xOf(loopTo).coerceIn(box.x, box.right) - begins, box.h), 0f, on.areas.neutral)
        }
        pen.rect(Box(box.x, box.cy, box.w, 1f), 0f, t.faint(behind))
        val samples = if (wave.isEmpty() && form != WaveShape.None) Waves.samplesOf(form, SAMPLES, (if (options.turns.isFinite()) options.turns else 1f).coerceIn(0.1f, 64f)) else wave
        if (samples.isEmpty()) pen.text(t.small, word(Word.NoPoints), box, Align.Center, on.muted)
        val start = mark(Flag.Start.id)
        val end = mark(Flag.End.id)
        val each = if (tiny) 1f else max(1f, t.px(2))
        val line = if (tiny) 1f else max(2f, t.px(3))
        val half = (box.h - line) / 2 - if (tiny) 0f else t.px(4)
        val begins = view / length
        fun y(value: Float) = box.cy - value.coerceIn(-1f, 1f) * half
        Waves.columnsOf(samples, begins, begins + 1 / closer, columnsIn(box.w, each)).forEachIndexed { i, column ->
            val x = box.x + i * each
            val plays = (start == null || x >= xOf(start)) && (end == null || x < xOf(end))
            val top = y(column.high)
            // With one bit what isn't played is thinner
            if (plays || !bit || i % 2 == 0) pen.rect(Box(x, top - line / 2, each, y(column.low) - top + line), 0f, if (plays) t.markOf(options.tone, behind) else if (bit) Color.White else on.pastBars[options.tone])
        }
        val thick = if (tiny) 1f else max(2f, t.px(3))
        pieces.forEachIndexed { i, one -> // Each with a flag that shows to which side it opens
            val x = xOf(one.value)
            if (x < box.x - 1 || x > box.right + 1) return@forEachIndexed
            val flag = flags[i]
            val loop = flag == Flag.LoopFrom || flag == Flag.LoopTo
            val ink = if (bit) Color.White else if (i == hand) on.focus else if (loop) on.marks.neutral else on.text
            pen.rect(Box(x - thick / 2, box.y, thick, box.h), 0f, ink)
            val size = if (tiny) 2f else t.px(11)
            val to = if (flag.opens) x + size else x - size
            if (loop) pen.shape(listOf(x to box.bottom, to to box.bottom, x to box.bottom - size), ink) else pen.shape(listOf(x to box.y, to to box.y, x to box.y + size), ink)
        }
        val at = xOf((playing ?: return).coerceIn(0f, length))
        if (at >= box.x && at <= box.right) pen.rect(Box(at - thick / 2, box.y, thick, box.h), 0f, t.markOf(Tone.Danger, behind))
    }

    // --- A finger

    private fun nearest(x: Float, y: Float): Int {
        val found = pieces.indices.minByOrNull { abs(xOf(pieces[it].value) - x) } ?: return -1
        return if (y >= picture.y && abs(xOf(pieces[found].value) - x) < theme.px(30)) found else -1
    }

    override val isTouched: Boolean get() = true

    override fun takesTouch(x: Float, y: Float): Boolean = pieces.isNotEmpty()

    override fun touch(touch: Touch): Boolean {
        if (touch.phase == Touch.Phase.Down) grabbed = nearest(touch.x, touch.y)
        if (touch.phase != Touch.Phase.Drag || grabbed !in pieces.indices || !(heldNow == grabbed && takenBefore(touch)) && !touch.across) return false
        if (heldNow != grabbed && !holdPart(grabbed)) return true
        val box = picture
        fingerOn(grabbed)
        putPart(grabbed, view + (touch.x - box.x) / max(1f, box.w) * length / closer)
        return true
    }

    override fun tapped(x: Float, y: Float) {
        val index = nearest(x, y)
        if (index < 0) stage?.tappedBeside() else reachPart(index)
    }

    private companion object {
        const val SAMPLES = 512
        val WAVES = mapOf(
            WaveShape.Sine to Word.WaveSine,
            WaveShape.Triangle to Word.WaveTriangle,
            WaveShape.Saw to Word.WaveSaw,
            WaveShape.SawDown to Word.WaveSawDown,
            WaveShape.Square to Word.WaveSquare,
        )
    }
}

// --- Scope ------------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxScope] after it was made. It keeps nothing of what was there before. */
@Stable
public class ArxScopeState : ComponentState<ArxScopeOptions>(ArxScopeOptions()), ArxReads {
    private var samples by mutableStateOf(emptyList<Float>())

    /** What there is to see now, in place of what was there. */
    public fun set(samples: List<Float>) {
        this.samples = samples.toList()
    }

    override val name: String get() = "scope"
    override val wantedId: String get() = idOr("", options.label, "scope")
    override val width: Width get() = options.width

    override fun labelOf(options: ArxScopeOptions): String = options.label

    override fun accept(last: ArxScopeOptions?, now: ArxScopeOptions) {
        if (last?.samples != now.samples) set(now.samples)
    }

    /** Between what it swings, in words. */
    override val reads: String
        get() {
            val all = Series.summaryOf(samples)
            val says = if (all.count == 0) word(Word.NoPoints) else word(Word.Swing, numberText(all.low, options.step), numberText(all.high, options.step, options.unit))
            return word(Word.LabelAndValue, label.ifEmpty { word(Word.Scope) }, says)
        }

    override fun voice(): Voice = Voice(reads, Part.Image)

    private val head: Float get() = if (label.isEmpty()) 0f else theme.titleHigh

    override fun measure(width: Float?): Extent = Extent(width ?: theme.metrics.column.value, head + theme.pictureHigh(options.height))

    override fun paint(pen: Pen) {
        val t = theme
        if (head > 0) pen.title(label, "", wide, behind)
        val box = Box(0f, head, wide, tall - head)
        val faint = t.faint(behind)
        if (t.tiny || t.skin.oneBit) {
            pen.frame(box, 0f, faint, if (t.tiny) 1f else t.stroke)
        } else {
            for (i in 0..8) pen.rect(Box(box.x + (box.w - 1) * i / 8, box.y, 1f, box.h), 0f, faint)
            for (i in 0..4) pen.rect(Box(box.x, box.y + (box.h - 1) * i / 4, box.w, 1f), 0f, faint)
        }
        if (samples.isEmpty()) return pen.text(t.small, word(Word.NoPoints), box, Align.Center, t.on(behind).muted)
        val trigger = options.trigger.orUnknown()
        val seen = if (trigger == null) samples else samples.drop(Waves.firstRise(samples, trigger))
        val each = if (t.tiny) 1f else max(1f, t.px(2))
        val line = if (t.tiny) 1f else max(2f, t.px(4))
        fun y(value: Float) = box.bottom - 1 - line / 2 - Series.shareOf(value, options.min, options.max) * (box.h - line - 2)
        Waves.columnsOf(seen, 0f, 1f, columnsIn(box.w, each)).forEachIndexed { i, column ->
            val top = y(column.high)
            pen.rect(Box(box.x + i * each, top - line / 2, each, y(column.low) - top + line), 0f, t.markOf(options.tone, behind))
        }
    }
}

// --- Spectrum ---------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxSpectrum] after it was made. */
@Stable
public class ArxSpectrumState : ComponentState<ArxSpectrumOptions>(ArxSpectrumOptions()), ArxReads {
    private var levels by mutableStateOf(emptyList<Float>())
    private var peaks by mutableStateOf(emptyList<Float>())

    /** Other levels in dB, from the lowest frequency to the highest, and as many peaks, held for as long as the app likes. */
    public fun set(levels: List<Float>, peaks: List<Float> = emptyList()) {
        this.levels = levels.toList()
        this.peaks = peaks.toList()
    }

    override val name: String get() = "spectrum"
    override val wantedId: String get() = idOr("", options.label, "spectrum")
    override val width: Width get() = options.width
    private val low: Float get() = if (options.low > 0 && options.low.isFinite()) options.low else 20f
    private val high: Float get() = if (options.high > low && options.high.isFinite()) options.high else low * 1000

    override fun labelOf(options: ArxSpectrumOptions): String = options.label

    override fun accept(last: ArxSpectrumOptions?, now: ArxSpectrumOptions) {
        if (last?.levels != now.levels || last.peaks != now.peaks) set(now.levels, now.peaks)
    }

    /** The highest of them and where that is, in words. */
    override val reads: String
        get() {
            val at = levels.indices.filter { levels[it].isFinite() }.maxByOrNull { levels[it] }
            val says = if (at == null) {
                word(Word.NoPoints)
            } else {
                word(Word.HighestAt, numberText(levels[at], options.step, "dB"), Waves.hzText(Waves.hzOf(at, levels.size, options.even, low, high)))
            }
            return word(Word.LabelAndValue, label.ifEmpty { word(Word.Spectrum) }, says)
        }

    override fun voice(): Voice = Voice(reads, Part.Image)

    private val head: Float get() = if (label.isEmpty()) 0f else theme.titleHigh
    private val foot: Float get() = if (theme.tiny) 0f else theme.px(8) + theme.small.cap + 1

    override fun measure(width: Float?): Extent = Extent(width ?: theme.metrics.column.value, head + theme.pictureHigh(options.height) + foot)

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val bit = t.skin.oneBit
        val on = t.on(behind)
        if (head > 0) pen.title(label, "", wide, behind)
        val box = Box(0f, head, wide, tall - head - foot)
        val way = Travel(low, high, 1f, RangeScale.Log)
        val grid = t.faint(behind)
        var end = -t.px(10)
        for (hz in generateSequence(10f) { it * 10 }.takeWhile { it <= high * 1.001f }) {
            if (hz < low * 0.999f) continue
            val x = box.x + way.share(hz) * (box.w - 1)
            pen.rect(Box(x, box.y, 1f, box.h), 0f, grid)
            val says = if (hz < 1000) numberText(hz, 1f) else numberText(hz / 1000, 1f) + "k"
            val room = t.small.width(says) + 1
            val left = (x - room / 2).coerceIn(0f, max(0f, wide - room))
            if (tiny || left <= end + t.px(8)) continue
            pen.text(t.small, says, Box(left, tall - t.small.cap - 1, room, t.small.cap), Align.Center, on.muted)
            end = left + room
        }
        pen.rect(Box(box.x, box.bottom - 1, box.w, if (tiny) 1f else t.stroke), 0f, grid)
        if (levels.isEmpty()) return pen.text(t.small, word(Word.NoPoints), box, Align.Center, on.muted)
        val each = if (tiny) 1f else max(1f, t.px(3))
        val line = if (tiny) 1f else max(2f, t.px(3))
        fun y(value: Float) = box.bottom - 1 - Series.shareOf(value, options.min, options.max) * (box.h - line - 1)
        val count = columnsIn(box.w, each)
        val tops = Waves.spectrumOf(levels, options.even, low, high, count).map { y(it.high) }
        val held = Waves.spectrumOf(peaks, options.even, low, high, count)
        tops.forEachIndexed { i, now ->
            val x = box.x + i * each
            val before = tops.getOrElse(i - 1) { now }
            if (!bit) pen.rect(Box(x, now, each, box.bottom - 1 - now), 0f, on.areas[options.tone])
            pen.rect(Box(x, min(before, now) - line / 2, each, abs(before - now) + line), 0f, t.markOf(options.tone, behind))
            val peak = held.getOrNull(i)
            if (peak != null && (!bit || i % 3 == 0)) pen.rect(Box(x, y(peak.high) - line / 2, each, max(1f, line / 2)), 0f, if (bit) Color.White else on.muted)
        }
    }
}
