package net.arxenal

import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import net.arxenal.math.Travel
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

// One of the things that a component offers which belong together: a range, a switch or a button, with an id of its own
internal class ControlPart(
    // Of its id, after that of the component, such as "-attack"
    val end: String,
    // What others call it, all of it
    val label: String,
    val kind: Kind = Kind.Range,
    val way: Travel = Travel(),
    value: Float = 0f,
    on: Boolean = false,
    val unit: String = "",
    val default: Float? = null,
    // To others. A tap for the tempo isn't, as it would come late
    val offered: Boolean = true,
    val primary: Boolean = false,
    // It is for something. Otherwise it is there and can't be used
    val enabled: Boolean = true,
    // It goes back to its default, exactly, or to 0, when a hand lets go of it
    val sprung: Boolean = false,
    // The app's own words for its value. With them no number of the kit's is written
    says: ((Float) -> String)? = null,
    // What the app calls it where it says that it can't be changed. Empty: nothing
    val name: String = end.removePrefix("-"),
) {
    var value by mutableFloatStateOf(if (value.isFinite()) value.coerceIn(way.min, way.max) else way.min)
    var on by mutableStateOf(on)
    var says by mutableStateOf(says)

    // Those of the app for the value that it has. Null: it has none at all
    val own: String? get() = says.own(value, way.min, way.max)
}

/**
 * What a component is made of that offers several things that belong together: ranges, switches and buttons. The dial goes through places, each of one or
 * more of them. A press on a range takes hold of it, and the next one goes on to the next range of that place, and after the last one it lets go. A
 * press on a switch or a button uses it.
 */
@Stable
public abstract class PartedState<O : Any> internal constructor(initial: O) : ComponentState<O>(initial) {
    internal var pieces by mutableStateOf(emptyList<ControlPart>())
        private set

    // Which of them each place of the dial is for
    internal var places by mutableStateOf(emptyList<List<Int>>())
        private set

    // Which range of its place is held
    private var inPlace by mutableIntStateOf(0)
    private var leaving = 0

    // The dial stays where it was, by the first ending of its place
    internal fun setPieces(pieces: List<ControlPart>, places: List<List<Int>>) {
        this.pieces = pieces
        this.places = places
    }

    // A person, or another program, set it: tell the app
    internal abstract fun partChanged(index: Int)

    internal open fun partPressed(index: Int) = Unit

    // Between its neighbours
    internal open fun kept(index: Int, value: Float): Float = value

    // In place of a number
    internal open fun partSays(index: Int, value: Float): String = ""

    // Whether it is there to be changed, as far as that goes by the part alone
    internal fun usable(index: Int): Boolean = pieces.getOrNull(index)?.let { it.enabled && can(it.name) } == true

    // What a hand has of it is the ending of a part
    override fun isOff(part: Any): Boolean = pieces.find { it.end == part }?.let { !can(it.name) } == true

    // One without anything to be for is still a place
    override fun canUse(stop: Int): Boolean = places.getOrNull(stop)?.any { can(pieces[it].name) } != false

    override fun partsChanged() {
        val index = heldNow
        if (index < 0 || usable(index)) return
        // A finger that is for two of them goes on with the other one
        val others = pieces.indices.filter { usable(it) && hasHand(pieces[it].end) }
        val other = others.firstOrNull { placeOf(it) == stage?.focusedStop } ?: others.firstOrNull() ?: return stage?.letGo() ?: Unit
        holdPart(other)
    }

    // By what the app calls it, or -1
    internal fun named(part: String): Int = if (part.isEmpty()) -1 else pieces.indexOfFirst { it.name == part }

    override fun partMark(part: String): PartMark? = placeOf(named(part)).let { if (it < 0) null else markOf(it) }

    // From this one of a place on the first that can be changed. As many as there are if there is none
    private fun firstUsable(place: List<Int>, from: Int): Int = (from until place.size).firstOrNull { usable(place[it]) } ?: place.size

    internal fun find(end: String): Int = pieces.indexOfFirst { it.end == end }

    internal fun firstIn(stop: Int): Int = places.getOrNull(stop)?.first() ?: -1

    internal fun placeOf(part: Int): Int = places.indexOfFirst { part in it }

    override val stops: Int get() = places.size
    override val isTogether: Boolean get() = true
    override val upIsMore: Boolean get() = true
    override val idEnds: List<String> get() = pieces.map { it.end }

    override fun nameOf(stop: Int): Any? = pieces.getOrNull(firstIn(stop))?.end

    override val holds: Boolean
        get() {
            val stop = stage?.let { if (it.focused === this) it.focusedStop else -1 } ?: -1
            return if (stop < 0) places.any { pieces[it.first()].kind == Kind.Range } else holdsAt(stop)
        }

    override fun holdsAt(stop: Int): Boolean = pieces.getOrNull(firstIn(stop))?.kind == Kind.Range && places[stop].any(::usable)

    // The one that the dial holds, or -1. Also where nobody sees that
    internal val heldNow: Int
        get() {
            if (!holding || !holds) return -1
            val place = places.getOrNull(stage?.focusedStop ?: return -1) ?: return -1
            return place[inPlace.coerceIn(place.indices)]
        }

    // The same as it is to be drawn
    internal val inHand: Int get() = if (held) heldNow else -1

    override fun taken() {
        inPlace = places.getOrNull(stage?.focusedStop ?: 0)?.let { firstUsable(it, 0) } ?: 0
        leaving = 0
    }

    override fun nextPart(): Boolean {
        leaving = 0
        val place = places.getOrNull(stage?.focusedStop ?: 0) ?: return false
        val next = firstUsable(place, inPlace + 1)
        if (next >= place.size) return false
        inPlace = next
        return true
    }

    // A finger took it. False if nothing is to come of that yet
    internal fun holdPart(part: Int): Boolean {
        val place = placeOf(part)
        if (place < 0 || !usable(part) || !takeDial(place)) return false
        inPlace = places.getOrNull(place)?.indexOf(part)?.takeIf { it >= 0 } ?: return false
        leaving = 0
        return true
    }

    // The part of a place that a finger takes: the first that can be changed, or -1
    internal fun takenIn(stop: Int): Int = places.getOrNull(stop)?.firstOrNull(::usable) ?: -1

    // The same for a tap
    internal fun reachPart(part: Int, then: () -> Unit = {}) {
        val place = placeOf(part)
        if (place < 0 || !usable || !usable(part)) return
        stage?.go(this, place, true) {
            inPlace = places.getOrNull(place)?.indexOf(part)?.coerceAtLeast(0) ?: return@go
            leaving = 0
            then()
        }
    }

    override fun activate(stop: Int) {
        if (stop in places.indices) pressPart(firstIn(stop))
    }

    internal fun pressPart(index: Int) {
        val one = pieces.getOrNull(index)?.takeIf { can(it.name) } ?: return
        when (one.kind) {
            Kind.Toggle -> {
                one.on = !one.on
                changed()
                if (!isGone) partChanged(index)
            }
            Kind.Action -> partPressed(index)
            else -> Unit
        }
    }

    // From a person: calls back if it is another one
    internal fun putPart(index: Int, value: Float): Boolean {
        val one = pieces.getOrNull(index) ?: return false
        return value.isFinite() && landPart(index, kept(index, one.way.fit(value)))
    }

    // The same with one that is as it is to be
    internal fun landPart(index: Int, value: Float): Boolean {
        val one = pieces.getOrNull(index) ?: return false
        if (!usable(index) || !value.isFinite() || abs(value - one.value) <= if (one.way.scaled) 0f else one.way.step * 1e-3f) return false
        one.value = value
        changed()
        outdated(one.end)
        if (!isGone) partChanged(index)
        return true
    }

    // By the app
    internal fun setPart(index: Int, value: Float) {
        val one = pieces.getOrNull(index) ?: return
        if (!value.isFinite()) return
        val to = value.coerceIn(one.way.min, one.way.max)
        if (to == one.value) return
        one.value = to
        leaving = 0
        changed()
    }

    override fun turned(steps: Int) {
        val index = heldNow
        val one = pieces.getOrNull(index) ?: return
        val to = one.way.turned(one.value, steps, leaving)
        leaving = to.leaving
        putPart(index, to.value)
    }

    // Its value in words, with its unit. Empty if the app has words, and none for this value
    internal fun written(index: Int): String = pieces[index].let { one ->
        one.own ?: partSays(index, one.value).ifEmpty { numberText(one.value, one.way.exact(one.value), one.unit) }
    }

    // A finger has this one from here on: see fingerHas()
    internal fun fingerOn(index: Int): Unit = fingerHas(pieces[index].end)

    // --- To others

    private fun describe(index: Int): Affordance {
        val one = pieces[index]
        val about = about(one.kind).copy(id = id + one.end, label = one.label, on = one.on, primary = one.primary, enabled = enabled && one.enabled).unless(one.name)
        if (one.kind != Kind.Range) return about
        val way = one.way
        return about.copy(
            value = one.value,
            min = way.min,
            max = way.max,
            step = way.step,
            unit = one.unit,
            says = one.own ?: partSays(index, one.value).ifEmpty { null },
            steps = way.steps,
            at = if (way.scaled) way.at(one.value) else 0,
            scale = way.scale,
            marks = way.marks,
            default = if (one.sprung) way.rest(one.default) else one.default?.let { way.taken(it, way.min) },
            sprung = one.sprung,
            passing = one.sprung,
        )
    }

    override fun describe(): List<Affordance> = pieces.indices.filter { pieces[it].offered }.map(::describe)

    override fun perform(id: String, operation: Operation): Outcome {
        val index = if (id.length > this.id.length) find(id.substring(this.id.length)) else -1
        val one = pieces.getOrNull(index) ?: return Outcome.Unknown
        return when (one.kind) {
            Kind.Action -> pressed(operation) { pressPart(index) }
            Kind.Toggle -> switched(operation, one.on) { pressPart(index) }
            else -> performRange(index, one, operation)
        }
    }

    private fun performRange(index: Int, one: ControlPart, operation: Operation): Outcome = when (operation) {
        is Operation.Nudge -> if (operation.steps != 0 && putPart(index, one.way.moved(one.value, operation.steps))) Outcome.Done else Outcome.NoEffect
        is Operation.Set -> {
            val at = operation.at
            if (operation.option.isNotEmpty() || at == null && !operation.value.isFinite()) {
                Outcome.BadArguments
            } else {
                landPart(index, kept(index, if (at != null) one.way.value(at.coerceIn(0, one.way.steps)) else one.way.taken(operation.value, one.value)))
                Outcome.Done
            }
        }
        else -> Outcome.Unsupported
    }

    // --- A screen reader has each as one of its own. Those of one place share its room

    internal fun pieceVoices(boxOf: (Int) -> Box = ::stopBox): List<Voice> = places.flatMapIndexed { stop, place ->
        place.mapIndexed { i, index ->
            val one = describe(index)
            voiceOf(one) {
                val all = boxOf(stop)
                Box(all.x, all.y + all.h * i / place.size, all.w, all.h / place.size)
            }.copy(key = one.id)
        }
    }

    override fun voice(): Voice? = if (label.isEmpty()) null else Voice(label)

    override fun voices(): List<Voice> = pieceVoices()
}

// --- What several of them draw

// Over it: its label, and across from that what it says
internal fun Pen.title(label: String, value: String, width: Float, behind: Color, strong: Boolean = false) {
    val t = theme
    val pad = if (t.tiny) 0f else t.px(4)
    val high = t.titleHigh
    val on = t.on(behind)
    // There is room for one of them, and what somebody is on matters more
    if (t.tiny && value.isNotEmpty() && t.body.width(label) + t.body.width(value) + 4 > width) return text(t.body, value, Box(0f, 0f, width, high), Align.Right, on.text)
    val words = min(t.body.width(value) + 1, width * 0.7f)
    text(t.body, value, Box(width - pad - words, 0f, words, high), Align.Right, if (strong) on.words.primary else on.text)
    text(t.body, label, Box(pad, 0f, width - words - 2 * pad - if (value.isEmpty()) 0f else t.metrics.gap, high), Align.Left, on.text)
}

internal val Theme.titleHigh: Float get() = high(Sizes.sliderHead, body.cap * 1.8f)

// An icon for what plays. The few pixels of a tiny one make a dot of each, so there play, stop and record are drawn as what they are
internal fun Pen.sign(sign: Icon, cx: Float, cy: Float, size: Float, ink: Color) {
    when {
        !theme.tiny -> icon(sign, cx, cy, size, ink)
        sign == Icons.play -> for (i in 0..2) rect(Box(cx - 1 + i, cy - 2 + i, 1f, 5f - 2 * i), 0f, ink)
        sign == Icons.stop -> rect(Box(cx - 2, cy - 2, 5f, 5f), 0f, ink)
        sign == Icons.record -> { // Round, with a hole, so that it isn't taken for a square
            for (y in listOf(-2f, 2f)) rect(Box(cx - 1, cy + y, 3f, 1f), 0f, ink)
            for (x in listOf(-2f, 2f)) rect(Box(cx + x, cy - 1, 1f, 3f), 0f, ink)
        }
        else -> icon(sign, cx, cy, size, ink)
    }
}

// Around a line across a field, along which one of two ways of it goes: across, or upright
internal fun Theme.lineMark(field: Box, x: Float, y: Float, upright: Boolean): PartMark {
    val inside = field.inset(focusRoom(true) + if (tiny) 0f else px(2))
    val half = if (tiny) 2f else px(6)
    return PartMark(if (upright) Box(x - half, inside.y, 2 * half, inside.h) else Box(inside.x, y - half, inside.w, 2 * half), half)
}

// The colour of marks, or white where there is only that
internal fun Theme.markOf(tone: Tone, behind: Color): Color = if (skin.oneBit) Color.White else on(behind).marks[tone]

internal fun Theme.faint(behind: Color): Color = if (skin.oneBit) Color.White else on(behind).dividingLine

// So many lines beside each other, each as wide as a few pixels: for what is drawn column by column
internal fun columnsIn(width: Float, each: Float): Int = max(1, (width / each).toInt())
