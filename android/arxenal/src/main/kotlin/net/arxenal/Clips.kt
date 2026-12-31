package net.arxenal

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import net.arxenal.math.Colour
import kotlin.math.max
import kotlin.math.min

/** What a [Clip] does now, as the app says. */
public enum class ClipState {
    /** There is none. */
    Empty,

    /** It is there, and silent. */
    Stopped,

    /** It waits for its turn. */
    Queued,

    /** It plays. */
    Playing,

    /** It is being recorded. */
    Recording,
}

/** One clip of an [ArxClipGrid]. */
@Immutable
public data class Clip(
    /** The id of its track. */
    val track: String,
    /** The id of its scene. */
    val scene: String,
    /** What it is called. */
    val name: String = "",
    /** What it does now. */
    val state: ClipState = ClipState.Stopped,
    /** A colour of its own in place of the tone. */
    val color: Color? = null,
)

/**
 * What an app can do with an [ArxClipGrid] after it was made. A press asks for a clip to play, or for one that plays or waits to stop. What shows is only what the
 * app says, as that takes until the next bar.
 */
@Stable
public class ArxClipGridState : ComponentState<ArxClipGridOptions>(ArxClipGridOptions()), ArxReads {
    // One of its places. Without a track or a scene it is the button of all of them
    private class Place(val track: Choice?, val scene: Choice?, val row: Int, val column: Int, val end: String)

    private var tracks by mutableStateOf(emptyList<Choice>())
    private var scenes by mutableStateOf(emptyList<Choice>())
    private var all by mutableStateOf(emptyList<Clip>())
    private var spots by mutableStateOf(emptyList<Place>())

    /** What it has. */
    public val clips: List<Clip> get() = all

    /** All of them. What isn't named is empty. */
    public fun setClips(clips: List<Clip>) {
        if (clips == all) return
        all = clips.toList()
        changed()
    }

    /** What one does now. False if there is no such place. */
    public fun setState(track: String, scene: String, state: ClipState): Boolean {
        if (tracks.none { it.id == track } || scenes.none { it.id == scene }) return false
        val at = all.indexOfFirst { it.track == track && it.scene == scene }
        setClips(if (at < 0) all + Clip(track, scene, state = state) else all.mapIndexed { i, one -> if (i == at) one.copy(state = state) else one })
        return true
    }

    /** Others, or the same in another order. Each clip stays what it is, and the dial stays on its own, by the ids. */
    public fun setNames(tracks: List<Choice>, scenes: List<Choice>) {
        this.tracks = tracks.named()
        this.scenes = scenes.named()
        place()
        if (begun) changed()
    }

    private fun place() {
        val made = mutableListOf<Place>()
        scenes.forEachIndexed { row, scene ->
            tracks.forEachIndexed { column, track -> made += Place(track, scene, row, column, "-${track.id}-${scene.id}") }
            if (options.onScene != null) made += Place(null, scene, row, tracks.size, "-scene-${scene.id}")
        }
        if (options.onStop != null) tracks.forEachIndexed { column, track -> made += Place(track, null, scenes.size, column, "-stop-${track.id}") }
        val ends = unique(made.map { it.end })
        spots = made.mapIndexed { i, one -> one.run { Place(track, scene, row, column, ends[i]) } }
    }

    override val name: String get() = "clip_grid"
    override val wantedId: String get() = idOr(options.id, options.label, "clips")
    override val width: Width get() = options.width
    override val ownName: String get() = label.ifEmpty { word(Word.Clips) }
    override val isTogether: Boolean get() = true
    override val idEnds: List<String> get() = spots.map { it.end }
    override val stops: Int get() = spots.size

    override fun nameOf(stop: Int): Any? = spots.getOrNull(stop)?.end

    override fun labelOf(options: ArxClipGridOptions): String = options.label

    override fun accept(last: ArxClipGridOptions?, now: ArxClipGridOptions) {
        if (last?.tracks != now.tracks || last.scenes != now.scenes) {
            setNames(now.tracks, now.scenes)
        } else if ((last.onScene == null) != (now.onScene == null) || (last.onStop == null) != (now.onStop == null)) {
            place()
        }
        if (last?.clips != now.clips) all = now.clips.toList()
    }

    private fun clipAt(place: Place): Clip? = if (place.track == null || place.scene == null) null else all.find { it.track == place.track.id && it.scene == place.scene.id }

    private fun stateAt(place: Place) = clipAt(place)?.state ?: ClipState.Empty

    private fun runs(state: ClipState) = state == ClipState.Playing || state == ClipState.Queued || state == ClipState.Recording

    private fun isForAll(place: Place) = place.track == null || place.scene == null

    // What is empty has nothing to play or to stop
    private fun canBeUsed(place: Place) = isForAll(place) || options.canRecord || stateAt(place) != ClipState.Empty

    override fun activate(stop: Int) {
        val place = spots.getOrNull(stop) ?: return
        val track = place.track
        val scene = place.scene
        when {
            isGone -> Unit
            track == null -> options.onScene?.invoke(scene?.id ?: return)
            scene == null -> options.onStop?.invoke(track.id)
            canBeUsed(place) -> options.onClip?.invoke(track.id, scene.id, !runs(stateAt(place)))
        }
    }

    // --- To others

    private val Choice.words: String get() = label.ifEmpty { id }

    private fun nameAt(place: Place): String {
        val track = place.track
        val scene = place.scene
        return if (track == null) word(Word.SceneNamed, scene?.words.orEmpty()) else if (scene == null) word(Word.StopNamed, track.words) else word(Word.LabelAndPart, track.words, scene.words)
    }

    private fun words(state: ClipState) = word(STATES.getValue(state))

    private fun withState(place: Place): String = word(Word.LabelAndValue, nameAt(place), joined(clipAt(place)?.name.orEmpty(), words(stateAt(place))))

    private fun describe(place: Place): Affordance = if (isForAll(place)) {
        about(Kind.Action).copy(id = id + place.end, label = nameAt(place))
    } else {
        about(Kind.Toggle).copy(id = id + place.end, label = withState(place), on = runs(stateAt(place)))
    }

    override fun describe(): List<Affordance> = spots.filter(::canBeUsed).map(::describe)

    override fun voice(): Voice = Voice(called)

    override fun voices(): List<Voice> = spots.withIndex().filter { canBeUsed(it.value) }.map { (i, one) ->
        voiceOf(describe(one)) { stopBox(i) }.copy(press = { reach(i) }, key = one.end)
    }

    override fun perform(id: String, operation: Operation): Outcome {
        val at = spots.indexOfFirst { this.id + it.end == id }
        val place = spots.getOrNull(at) ?: return Outcome.Unknown
        return if (isForAll(place)) pressed(operation) { activate(at) } else switched(operation, runs(stateAt(place))) { activate(at) }
    }

    /** What plays, records or waits for that, in words. */
    override val reads: String
        get() {
            val all = spots.filter { runs(stateAt(it)) }.map(::withState)
            return word(Word.LabelAndValue, called, if (all.isEmpty()) word(Word.NothingPlays) else joined(all))
        }

    // --- How it looks

    private val head: Float get() = if (label.isEmpty()) 0f else theme.titleHigh
    private val names: Float get() = if (theme.tiny) 0f else theme.small.cap + theme.px(12)
    private val high: Float get() = theme.px(Sizes.clipGridHeight)
    private val gap: Float get() = if (theme.tiny) 1f else theme.px(6)

    override fun measure(width: Float?): Extent =
        Extent(width ?: theme.metrics.column.value, max(1f, head + names + scenes.size * (high + gap) + if (options.onStop != null) high * 0.7f else 0f))

    override fun stopBox(stop: Int): Box {
        val place = spots.getOrNull(stop) ?: return Box.None
        val count = max(1, tracks.size)
        val beside = if (options.onScene == null) 0f else gap + if (theme.tiny) high else min(theme.px(112), wide * 3 / (3 * count + 2))
        val each = (wide - beside + gap) / count
        val y = head + names + place.row * (high + gap)
        return if (place.track == null) Box(wide - beside + gap, y, beside - gap, high) else Box(place.column * each, y, each - gap, if (place.scene == null) high * 0.7f else high)
    }

    override fun stopRadius(stop: Int): Float = min(theme.controlRadius(stopBox(stop).h), theme.px(12))

    override fun paint(pen: Pen) {
        val t = theme
        val on = t.on(behind)
        val here = spots.getOrNull(focusedStop)
        if (head > 0) pen.title(label, if (here == null || isForAll(here)) "" else words(stateAt(here)), wide, behind)
        if (spots.isEmpty()) return pen.text(t.small, word(Word.None), Box(0f, head, wide, t.small.cap + 2), Align.Left, on.muted)
        spots.forEachIndexed { i, place ->
            val box = stopBox(i)
            if (!t.tiny && place.row == 0 && place.track != null) pen.text(t.small, place.track.words, Box(box.x, head, box.w, t.small.cap + 2), Align.Center, on.muted)
            val down = pressed && pressedStop == i
            if (isForAll(place)) pen.all(place, box, stopRadius(i), down) else pen.clip(place, box, stopRadius(i), down)
        }
    }

    private val sign: Float get() = if (theme.tiny) 7f else min(theme.icon(Size.Small) * 0.8f, high * 0.6f)

    // Its sign, and beside that its words where they have room
    private fun Pen.signed(icon: Icon, words: String, box: Box, ink: Color) {
        val t = theme
        val size = min(sign, box.h * 0.8f)
        val shows = !t.tiny && words.isNotEmpty() && box.w > size + t.px(36)
        sign(icon, if (shows) box.x + t.px(8) + size / 2 else box.cx, box.cy, size, ink)
        if (shows) text(t.small, words, Box(box.x + t.px(12) + size, box.y, box.w - size - t.px(16), box.h), Align.Left, ink)
    }

    private fun Pen.all(place: Place, box: Box, radius: Float, down: Boolean) {
        val look = controlLook(theme, if (theme.skin.oneBit) Variant.Outline else Variant.Soft, Tone.Neutral, Now(pressed = down), behind).copy(deep = false)
        box(box, radius, look)
        signed(if (place.track == null) Icons.play else Icons.stop, if (place.track == null) place.scene?.words.orEmpty() else "", box, look.ink)
    }

    private fun Pen.clip(place: Place, box: Box, radius: Float, down: Boolean) {
        val t = theme
        val bit = t.skin.oneBit
        val on = t.on(behind)
        val line = if (t.tiny) 1f else max(1f, t.px(2))
        val state = stateAt(place)
        if (state == ClipState.Empty) {
            frame(box, radius, t.faint(behind), line)
            if (options.canRecord) sign(Icons.record, box.cx, box.cy, sign, if (bit) Color.White else on.muted)
            return
        }
        val clip = clipAt(place)
        val lit = state == ClipState.Playing || state == ClipState.Recording
        val tone = if (state == ClipState.Recording) Tone.Danger else options.tone
        val own = clip?.color.takeIf { state != ClipState.Recording }
        val look = on.cell(Lit(lit, 1f, color = own), tone, t, behind)
        // Its colour is around it also while it is silent
        val edge = if (lit) look.line else if (own == null || bit) t.markOf(tone, behind) else Colour.readable(own.rgb, behind.rgb, 3f).color
        rect(box, radius, edge)
        rect(box.inset(if (state == ClipState.Queued && !t.tiny) 2 * line else line), max(0f, radius - line), look.fill)
        val ink = if (lit) look.ink else if (bit) Color.White else Colour.readable(on.text.rgb, look.fill.rgb, 4.5f).color
        signed(SIGNS.getValue(state), clip?.name.orEmpty(), box, ink)
        if (down) frame(box.inset(line), max(0f, radius - line), ink, if (t.tiny) 1f else t.px(3))
    }

    private companion object {
        val STATES = mapOf(
            ClipState.Empty to Word.ClipEmpty,
            ClipState.Stopped to Word.ClipStopped,
            ClipState.Queued to Word.ClipQueued,
            ClipState.Playing to Word.ClipPlaying,
            ClipState.Recording to Word.ClipRecording,
        )
        val SIGNS = mapOf(
            ClipState.Stopped to Icons.stop,
            ClipState.Queued to Icons.clock,
            ClipState.Playing to Icons.play,
            ClipState.Recording to Icons.record,
        )
    }
}
