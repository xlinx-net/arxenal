package net.arxenal

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import net.arxenal.math.Mark
import net.arxenal.math.RangeScale
import net.arxenal.math.ScalePoint
import net.arxenal.math.TakesHold
import net.arxenal.math.Travel
import net.arxenal.math.Units
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** How the kit has levels of sound. Every maker of mixers has another scale. */
public object ArxLevels {
    // 0 dB at four fifths, -10 at a bit more than half and -30 at a fifth of a way from -60 to 6
    private val POINTS = listOf(0.0 to -60.0, 0.2 to -30.0, 0.55 to -10.0, 0.8 to 0.0, 1.0 to 6.0)

    private fun share(value: Double): Double {
        val (from, to) = POINTS.zip(POINTS.drop(1)).let { all -> all.firstOrNull { value <= it.second.second } ?: all.last() }
        return from.first + (value - from.second) * (to.first - from.first) / (to.second - from.second)
    }

    /** As a mixer has it: more room near 0 dB than far below. With other ends it goes straight between those of its points that are within them. */
    public fun scale(min: Float = -60f, max: Float = 6f): RangeScale {
        val low = min.toDouble()
        val high = max.toDouble()
        val from = share(low)
        val all = share(high) - from
        val between = POINTS.filter { it.second > low && it.second < high }.map { (at, value) -> ScalePoint((at - from) / all, value) }
        return RangeScale.of(listOf(ScalePoint(0.0, low)) + between + ScalePoint(1.0, high))
    }

    /** Up to -12 dB it is fine, up to -3 it is loud, and above that too loud. */
    public val bands: List<Band> = listOf(Band(-12f, Tone.Success), Band(-3f, Tone.Warning), Band(1000f, Tone.Danger))
}

// How loud both sides are. Null: nobody knows, or there is no such side
internal data class Levels(
    val left: Float? = null,
    val right: Float? = null,
    val peakLeft: Float? = null,
    val peakRight: Float? = null,
    val clipLeft: Boolean = false,
    val clipRight: Boolean = false,
    val correlation: Float? = null,
) {
    // One that isn't a number is one that nobody knows. Silence is minus infinity, and as low as it goes
    constructor(left: Float?, right: Float?, peakLeft: Float?, peakRight: Float?, last: Levels) :
        this(left.known(), right.known(), peakLeft.known(), peakRight.known(), last.clipLeft, last.clipRight, last.correlation)

    val sides: Int get() = if (right != null || left == null) 2 else 1

    fun now(side: Int): Float? = if (side == 0) left else right

    fun peak(side: Int): Float? = if (side == 0) peakLeft else peakRight

    fun clips(side: Int): Boolean = if (side == 0) clipLeft else clipRight

    private companion object {
        fun Float?.known(): Float? = this?.takeIf { !it.isNaN() }
    }
}

// Where the bars of a meter are, and what is drawn of them. A mixer strip has one, too
internal class LevelBars(private val t: Theme, private val options: ArxStereoMeterOptions, private val levels: Levels, private val label: String, private val behind: Color) {
    private val up = options.upright
    private val tiny = t.tiny
    private val low = if (options.min.isFinite()) options.min else -60f
    private val high = if (options.max.isFinite() && options.max > low) options.max else low + 66
    private val way = Travel(low, high, options.step, options.scale ?: ArxLevels.scale(low, high))
    private val sides = levels.sides
    private val thick = t.px(Sizes.stereoMeterBar)
    private val gap = if (tiny) 1f else t.px(5)
    private val length = if (options.length > 0.dp) options.length.value else t.px(Sizes.faderLength)
    private val all = sides * thick + (sides - 1) * gap
    private val beside = if (options.ruler && !tiny && up) t.px(8) + t.small.width("-60") else 0f

    // How much is above, or left of, its bars
    private val top = if (up) (if (tiny) 5f else t.px(18)) else if (label.isEmpty()) 0f else t.titleHigh

    fun measure(width: Float?): Extent {
        val more = if (levels.correlation == null) 0f else if (tiny) 6f else t.px(28)
        if (up) {
            val name = if (tiny) 0f else t.small.width(label)
            val wide = maxOf(all + beside, name, if (levels.correlation == null) 0f else t.px(60))
            return Extent(wide, top + length + more + if (label.isEmpty() || tiny) 0f else t.px(14) + t.small.cap)
        }
        val below = if (options.ruler && !tiny) t.px(10) + t.small.cap else 0f
        return Extent(width ?: t.metrics.column.value, top + (if (tiny) 0f else t.px(4)) + all + below + more + 1)
    }

    internal fun bar(side: Int, wide: Float): Box =
        if (up) {
            Box(max(0f, wide - all - beside) / 2 + side * (thick + gap), top, thick, length)
        } else {
            Box(0f, top + (if (tiny) 0f else t.px(4)) + side * (thick + gap), wide - if (tiny) 5f else t.px(26), thick)
        }

    private fun lamp(side: Int, wide: Float): Box {
        val box = bar(side, wide)
        val size = if (tiny) 3f else t.px(11)
        return if (up) Box(box.x, box.y - size - if (tiny) 1f else t.px(5), box.w, size) else Box(box.right + if (tiny) 2f else t.px(8), box.y, if (tiny) 3f else t.px(18), box.h)
    }

    // What puts them out
    fun lamps(wide: Float): Box {
        val first = lamp(0, wide)
        val last = lamp(sides - 1, wide)
        return Box(first.x, first.y, last.right - first.x, last.bottom - first.y).inset(if (tiny) 0f else -t.px(5))
    }

    private fun share(value: Float) = if (value == Float.NEGATIVE_INFINITY) 0f else if (value == Float.POSITIVE_INFINITY) 1f else way.share(value)

    private fun toneAt(value: Float): Tone {
        if (options.hangs) return options.tone
        val bands = options.bands.ifEmpty { ArxLevels.bands }
        return (bands.firstOrNull { value <= it.to } ?: bands.last()).tone
    }

    fun paint(pen: Pen, wide: Float, tall: Float) {
        val bit = t.skin.oneBit
        val on = t.on(behind)
        val small = t.small
        if (label.isNotEmpty()) {
            if (up && !tiny) {
                pen.text(small, label, Box(0f, tall - small.cap - 1, wide, small.cap), Align.Center, on.muted)
            } else if (!up) {
                val loud = listOfNotNull(levels.left, levels.right).let { if (options.hangs) it.minOrNull() else it.maxOrNull() }
                pen.title(label, if (loud == null) UNKNOWN else numberText(loud, options.step, options.unit), wide, behind)
            }
        }
        for (side in 0 until sides) {
            val box = bar(side, wide)
            val now = levels.now(side)
            val peak = levels.peak(side)
            val at = if (now != null) share(now) else if (options.hangs) 1f else 0f
            pen.track(box, if (options.hangs) at else 0f, if (options.hangs) 1f else at, if (bit) Color.White else t.markOf(toneAt(now ?: low), behind))
            if (peak != null && now != null && (if (options.hangs) peak < now else peak > now)) {
                val line = if (tiny) 1f else max(2f, t.px(4))
                val out = if (tiny) 0f else t.px(2)
                val to = share(peak) * ((if (up) box.h else box.w) - line)
                val place = if (up) Box(box.x - out, box.bottom - to - line, box.w + 2 * out, line) else Box(box.x + to, box.y - out, line, box.h + 2 * out)
                pen.rect(place, 0f, t.markOf(toneAt(peak), behind))
            }
            val lamp = lamp(side, wide)
            val round = if (tiny) 0f else t.px(3)
            if (levels.clips(side)) {
                pen.rect(lamp, round, t.markOf(Tone.Danger, behind))
            } else if (!options.hangs) {
                pen.frame(lamp, round, t.faint(behind), if (tiny) 1f else max(1f, t.px(2)))
            }
        }
        if (options.ruler && !tiny) ruler(pen, wide, tall, on.muted)
        levels.correlation?.let { correlation(pen, it, wide, on.muted) }
    }

    private fun ruler(pen: Pen, wide: Float, tall: Float, ink: Color) {
        val small = t.small
        val first = bar(0, wide)
        val last = bar(sides - 1, wide)
        val room = if (up) first.h / (2 * small.cap + t.px(8)) else first.w / t.px(52)
        var end = if (up) tall else -t.px(10)
        for (value in way.ruled(max(2, room.toInt()))) {
            val says = numberText(value, options.step)
            val each = small.width(says) + 1
            if (up) {
                val y = first.bottom - share(value) * first.h
                if (y + small.cap / 2 >= end) continue
                pen.text(small, says, Box(last.right + t.px(8), y - small.cap / 2, each, small.cap), Align.Left, ink)
                end = y - small.cap / 2 - t.px(6)
            } else {
                val left = (first.x + share(value) * first.w - each / 2).coerceIn(0f, max(0f, wide - each))
                if (left <= end + t.px(6)) continue
                pen.text(small, says, Box(left, last.bottom + t.px(10), each, small.cap), Align.Left, ink)
                end = left + each
            }
        }
    }

    // Its middle is 0: to the right both sides are alike
    private fun correlation(pen: Pen, correlation: Float, wide: Float, ink: Color) {
        val last = bar(sides - 1, wide)
        val y = last.bottom + (if (!up && options.ruler && !tiny) t.px(10) + t.small.cap else 0f) + if (tiny) 4f else if (up) t.px(18) else t.px(16)
        val line = if (tiny) 1f else t.px(4)
        val half = if (tiny) 1f else t.px(7)
        val way = Box(half, y, (if (up) wide else last.w) - 2 * half, line)
        val at = correlation.coerceIn(-1f, 1f)
        pen.rect(way, 0f, t.faint(behind))
        pen.rect(Box(way.cx, way.y - half, if (tiny) 1f else max(1f, t.px(2)), line + 2 * half), 0f, ink)
        pen.disc(way.x + (at + 1) / 2 * way.w, way.cy, half, t.markOf(if (at < 0) Tone.Danger else Tone.Success, behind))
    }
}

/** What an app can do with an [ArxStereoMeter] after it was made. It keeps nothing: peaks and marks for too loud are there for as long as the app says. */
@Stable
public class ArxStereoMeterState : ComponentState<ArxStereoMeterOptions>(ArxStereoMeterOptions()), ArxReads {
    private var levels by mutableStateOf(Levels())

    /** How loud it is now, and the highest of late. Null: nobody knows, or there is no such side. */
    public fun set(left: Float?, right: Float?, peakLeft: Float? = null, peakRight: Float? = null) {
        levels = Levels(left, right, peakLeft, peakRight, levels)
    }

    /** It was too loud, until the app says otherwise. */
    public fun setClip(left: Boolean, right: Boolean) {
        levels = levels.copy(clipLeft = left, clipRight = right)
    }

    /** From -1, where both sides cancel each other, to 1, where they are the same. */
    public fun setCorrelation(correlation: Float?) {
        levels = levels.copy(correlation = correlation.orUnknown())
    }

    override val name: String get() = "stereo_meter"
    override val wantedId: String get() = idOr(options.id, options.label, "meter")
    override val width: Width get() = if (options.upright) Width.Natural else options.width
    override val ownName: String get() = label.ifEmpty { word(Word.Meter) }
    override val idEnds: List<String> get() = listOf(CLEAR)
    override val stops: Int get() = if (options.onClear != null) 1 else 0

    override fun labelOf(options: ArxStereoMeterOptions): String = options.label

    override fun accept(last: ArxStereoMeterOptions?, now: ArxStereoMeterOptions) {
        if (last == null || last.left != now.left || last.right != now.right || last.peakLeft != now.peakLeft || last.peakRight != now.peakRight) {
            set(now.left, now.right, now.peakLeft, now.peakRight)
        }
        if (last?.clipLeft != now.clipLeft || last.clipRight != now.clipRight) setClip(now.clipLeft, now.clipRight)
        if (last?.correlation != now.correlation) setCorrelation(now.correlation)
    }

    override fun activate(stop: Int) {
        options.onClear?.takeUnless { isGone }?.invoke()
    }

    override fun describe(): List<Affordance> =
        if (stops == 0) emptyList() else listOf(about(Kind.Action).copy(id = id + CLEAR, label = word(Word.LabelAndPart, called, word(Word.PartClear))))

    override fun perform(id: String, operation: Operation): Outcome = pressed(operation) { activate(0) }

    /** How loud each side is, in words. */
    override val reads: String
        get() {
            fun text(value: Float?) = if (value == null) word(Word.NotKnown) else numberText(value, options.step, options.unit)
            val sides = (0 until levels.sides).map { side ->
                val now = levels.now(side)
                val peak = levels.peak(side)
                joined(
                    if (levels.sides == 1) text(now) else word(Word.NameAndValue, word(if (side == 0) Word.SideLeft else Word.SideRight), text(now)),
                    if (peak != null && now != null && peak > now) word(Word.Peak, text(peak)) else "",
                    if (levels.clips(side)) word(Word.Clipped) else "",
                )
            }
            val together = levels.correlation?.let { word(Word.NameAndValue, word(Word.Correlation), numberText(it.coerceIn(-1f, 1f), 0.1f)) }
            return word(Word.LabelAndValue, called, joined(sides + listOfNotNull(together)))
        }

    override fun voice(): Voice = Voice(reads)

    override fun voices(): List<Voice> = describe().map { one -> voiceOf(one) { stopBox(0) } }

    internal val bars: LevelBars get() = LevelBars(theme, options, levels, label, behind)

    override fun measure(width: Float?): Extent = bars.measure(width)

    override fun stopBox(stop: Int): Box = bars.lamps(wide)

    override fun stopRadius(stop: Int): Float = if (theme.tiny) 0f else theme.px(5)

    override fun paint(pen: Pen): Unit = bars.paint(pen, wide, tall)

    private companion object {
        const val CLEAR = "-clear"
    }
}

// A small switch with a letter on it, as a mixer has them
internal data class LetterOptions(val label: String, val id: String, val on: Boolean, val letter: String, val tone: Tone, val told: (Boolean) -> Unit)

internal class LetterSwitchState(on: Boolean) : TogglingState<LetterOptions>(LetterOptions("", "", on, "", Tone.Neutral) {}, on) {
    override val name: String get() = "letter_switch"
    override val wantedId: String get() = options.id

    override fun labelOf(options: LetterOptions): String = options.label

    override fun onOf(options: LetterOptions): Boolean = options.on

    override fun told(on: Boolean) {
        if (!isGone) options.told(on)
    }

    override fun measure(width: Float?): Extent = theme.px(Sizes.mixerStripSwitch).let { Extent(it, it) }

    override fun stopRadius(stop: Int): Float = if (theme.tiny) 1f else min(theme.controlRadius(tall), theme.px(8))

    override fun paint(pen: Pen) {
        val t = theme
        val variant = if (on) Variant.Solid else if (t.skin.oneBit) Variant.Outline else Variant.Soft
        val look = controlLook(t, variant, if (on) options.tone else Tone.Neutral, Now(pressed = pressed), behind)
        pen.box(bounds, stopRadius(0), look.copy(deep = false, shines = false))
        pen.text(t.small, options.letter, bounds, Align.Center, look.ink)
    }
}

/** What an app can do with an [ArxMixerStrip] after it was made: one channel of a mixer. Several in a row are the mixer. */
@Stable
public class ArxMixerStripState(level: Float? = 0f, pan: Float = 0f, mute: Boolean = false, solo: Boolean = false, arm: Boolean = false) :
    ComponentState<ArxMixerStripOptions>(ArxMixerStripOptions()), ArxReads, ArxPartsState {
    private val fader = ArxFaderState(level)
    private val knob = ArxDialState(pan)
    private val quiet = LetterSwitchState(mute)
    private val alone = LetterSwitchState(solo)
    private val armed = LetterSwitchState(arm)
    private var levels by mutableStateOf(Levels())
    private var ofLevel by mutableStateOf<((Float) -> String)?>(null)
    private var ofPan by mutableStateOf<((Float) -> String)?>(null)

    /** In dB, or a place between its ends: see [ArxMixerStripOptions.levelSteps]. The lowest one while nobody knows it. */
    public val level: Float get() = fader.value

    /** From [ArxMixerStripOptions.panMin], all to the left, to [ArxMixerStripOptions.panMax]. */
    public val pan: Float get() = knob.value

    /** Whether it is silent. */
    public val mute: Boolean get() = quiet.on

    /** Whether only this and others like it can be heard. */
    public val solo: Boolean get() = alone.on

    /** Whether it would be recorded. */
    public val arm: Boolean get() = armed.on

    /** Another level from code, as far as it goes. Doesn't call back, as none of these. */
    public fun setLevel(level: Float): Unit = fader.setValue(level)

    /** Whether somebody knows the level. */
    public val known: Boolean get() = fader.known

    /** Nobody knows the level any more. Doesn't call back. */
    public fun setUnknown(): Unit = fader.setUnknown()

    /**
     * From when on the control in the hand has the level: see [ArxMixerStripOptions.takesHold]. Setting it is so until the options say something else, and counts
     * from now on.
     */
    public var takesHold: TakesHold
        get() = fader.takesHold
        set(value) {
            fader.takesHold = value
        }

    /** Whether the level has to be reached first, also by the controls of others: see [ArxMixerStripOptions.mustReach]. Setting it is so until the options say something else. */
    public var mustReach: Boolean
        get() = fader.mustReach
        set(value) {
            fader.mustReach = value
        }

    /** What is written in place of the level: see [ArxMixerStripOptions.levelSays]. Setting it is so until the options say something else. Before the value or after it: words are for the one that they name. */
    public var levelSays: ((Float) -> String)?
        get() = ofLevel
        set(value) {
            ofLevel = value
            dress()
        }

    /** The same for the pan. */
    public var panSays: ((Float) -> String)?
        get() = ofPan
        set(value) {
            ofPan = value
            dress()
        }

    /** To which side. */
    public fun setPan(pan: Float): Unit = knob.setValue(pan)

    /** Whether it is silent. */
    public fun setMute(on: Boolean): Unit = quiet.setOn(on)

    /** Whether only this and others like it can be heard. */
    public fun setSolo(on: Boolean): Unit = alone.setOn(on)

    /** Whether it would be recorded. */
    public fun setArm(on: Boolean): Unit = armed.setOn(on)

    /** How loud both sides are now, and the highest of late. */
    public fun setMeter(left: Float?, right: Float?, peakLeft: Float? = null, peakRight: Float? = null) {
        levels = Levels(left, right, peakLeft, peakRight, levels)
    }

    /** It was too loud, until the app says otherwise. */
    public fun setClip(left: Boolean, right: Boolean) {
        levels = levels.copy(clipLeft = left, clipRight = right)
    }

    /**
     * Where the control in the hand stands, each time the app hears that it was moved: see [ArxFaderOptions.pickup]. From when on the level follows it
     * [takesHold] says. Null: there is none any more.
     */
    public fun controlAt(level: Float?): Unit = fader.controlAt(level)

    override val name: String get() = "mixer_strip"
    override val wantedId: String get() = idOr(options.id, options.label, "strip")
    override val ownName: String get() = label.ifEmpty { word(Word.Strip) }
    override val isTogether: Boolean get() = true
    override val idEnds: List<String> get() = ENDS
    private val switches: List<LetterSwitchState>
        get() = listOfNotNull(quiet.takeIf { options.onMute != null }, alone.takeIf { options.onSolo != null }, armed.takeIf { options.onArm != null })
    override val parts: List<Component> get() = listOfNotNull(knob.takeIf { options.onPan != null }) + switches + fader

    override fun labelOf(options: ArxMixerStripOptions): String = options.label

    override fun accept(last: ArxMixerStripOptions?, now: ArxMixerStripOptions) {
        if (last?.takesHold != now.takesHold) takesHold = now.takesHold
        if (last?.mustReach != now.mustReach) mustReach = now.mustReach
        if (last?.levelSays != now.levelSays) ofLevel = now.levelSays
        if (last?.panSays != now.panSays) ofPan = now.panSays
        dress()
        if (last == null || last.left != now.left || last.right != now.right || last.peakLeft != now.peakLeft || last.peakRight != now.peakRight) {
            setMeter(now.left, now.right, now.peakLeft, now.peakRight)
        }
        if (last?.clipLeft != now.clipLeft || last.clipRight != now.clipRight) setClip(now.clipLeft, now.clipRight)
    }

    override fun named(): Unit = dress()

    override fun sayingOf(options: ArxMixerStripOptions): Any? = options.run { listOf(level, pan, mute, solo, arm) }

    override fun assign(now: ArxMixerStripOptions, first: Boolean) {
        now.level.let { if (it == null || first && !it.isFinite()) setUnknown() else setLevel(it) }
        setPan(if (first && !now.pan.isFinite()) middle else now.pan)
        setMute(now.mute)
        setSolo(now.solo)
        setArm(now.arm)
    }

    override fun save(): Any? = arrayListOf(fader.save(), pan, mute, solo, arm)

    override fun restore(saved: Any) {
        val (level, pan, mute, solo, arm) = (saved as? List<*>)?.takeIf { it.size == 5 } ?: return
        fader.restore(level ?: return)
        knob.restore(pan ?: return)
        quiet.restore(mute ?: return)
        alone.restore(solo ?: return)
        armed.restore(arm ?: return)
    }

    // --- Its parts

    // What changed is a part, and what the app says of it comes to all of it. So that has to look again
    private inline fun tells(call: () -> Unit) {
        lookAgain()
        call()
    }

    private val levelTold = { to: Float -> tells { options.onLevel?.invoke(to) } }
    private val panTold = { to: Float -> tells { options.onPan?.invoke(to) } }
    private val muteTold = { on: Boolean -> tells { options.onMute?.invoke(on) } }
    private val soloTold = { on: Boolean -> tells { options.onSolo?.invoke(on) } }
    private val armTold = { on: Boolean -> tells { options.onArm?.invoke(on) } }
    private val panWords = { value: Float -> panText(value) }
    private val levelWords = { value: Float -> numberText((value - low) / max(1e-6f, high - low) * 100, if (options.levelSteps > 100) 0.1f else 1f, PERCENT) }

    private val low: Float get() = if (options.min.isFinite()) options.min else -60f
    private val sides: Travel get() = options.run { Travel(panMin.or(-50f), panMax.or(50f), panStep.or(1f)) }

    // Kept between its ends
    private val middle: Float get() = sides.run { (if (options.panMiddle.isFinite()) options.panMiddle else 0f).coerceIn(min, max) }

    // The level is no dB, but a place that only the app knows
    private val isPlace: Boolean get() = options.levelSteps > 0
    private val high: Float get() = if (options.max.isFinite() && options.max > low) options.max else low + 66

    // What is written after the level: the app's, or dB
    private val levelUnit: String get() = if (isPlace) "" else options.levelUnit ?: "dB"

    // What each is made from, with the value that it has
    private fun dress() {
        if (id.isEmpty()) return
        fun named(part: String, otherwise: Word) = word(Word.LabelAndPart, called, heardName(part, word(otherwise)))
        fun switch(part: String, name: Word, letter: Word, on: Boolean, tone: Tone, told: (Boolean) -> Unit) = LetterOptions(named(part, name), "$id-$part", on, letterFor(part, word(letter)), tone, told)
        knob.take(
            ArxDialOptions(
                label = named("pan", Word.PartPan),
                id = "$id-pan",
                value = pan,
                min = sides.min,
                max = sides.max,
                step = sides.step,
                size = theme.px(Sizes.mixerStripPan).dp,
                showsLabel = false,
                endless = true,
                marks = listOf(Mark(middle)),
                fillFrom = middle,
                defaultValue = middle,
                says = ofPan ?: panWords,
                onlySays = ofPan != null,
                onChange = panTold,
            ),
            Values.Own, // It has it already, and a finger may be ahead of what the app says of it
        )
        quiet.take(switch("mute", Word.PartMute, Word.MuteLetter, mute, Tone.Warning, muteTold))
        alone.take(switch("solo", Word.PartSolo, Word.SoloLetter, solo, Tone.Primary, soloTold))
        armed.take(switch("arm", Word.PartArm, Word.ArmLetter, arm, Tone.Danger, armTold))
        fader.take(
            ArxFaderOptions(
                label = named("level", Word.PartLevel),
                id = "$id-level",
                value = if (known) level else null,
                takesHold = takesHold,
                mustReach = mustReach,
                min = low,
                max = high,
                step = 0.1f,
                unit = levelUnit,
                tone = options.tone,
                length = length.dp,
                showsLabel = false,
                showsValue = false,
                scale = if (isPlace) RangeScale.Even else ArxLevels.scale(low, high),
                steps = if (isPlace) options.levelSteps else 0,
                marks = if (isPlace) emptyList() else listOf(Mark(0f)),
                defaultValue = if (isPlace) null else 0f,
                says = ofLevel ?: if (isPlace) levelWords else null,
                onlySays = ofLevel != null,
                onChange = levelTold,
            ),
            Values.Own,
        )
    }

    override fun partsRenamed(): Unit = dress()

    override fun reachChanged(): Unit = partsChanged()

    // Around where that part is in it
    override fun partMark(part: String): PartMark? {
        val one = named(part)?.takeIf { it in parts } ?: return null
        val (left, top) = placeOf(one)
        return one.markOf(0).run { PartMark(box.copy(x = left + box.x, y = head + top + box.y), radius) }
    }

    private fun named(part: String): Component? = when (part) {
        "pan" -> knob
        "mute" -> quiet
        "solo" -> alone
        "arm" -> armed
        "level" -> fader
        else -> null
    }

    override fun partsChanged() {
        for ((one, name) in listOf(knob to "pan", quiet to "mute", alone to "solo", armed to "arm", fader to "level")) {
            one.whyDisabled = off(name)?.why.orEmpty().ifEmpty { if (enabled) "" else whyDisabled }
            one.enabled = enabled && can(name)
        }
    }

    // How far it is from the middle, as exactly as its step is: 20L, C, 0.30R
    private fun panText(value: Float): String {
        val by = value - middle
        val step = sides.step
        return if (Units.rounded(abs(by), step) < step / 2) word(Word.PanMiddle) else word(if (by < 0) Word.PanLeft else Word.PanRight, numberText(abs(by), step))
    }

    /** Its level, to which side it is, and which of its switches are on, in words. */
    override val reads: String
        get() {
            val pan = if (options.onPan == null) "" else word(Word.NameAndValue, heardName("pan", word(Word.PartPan)), heard(knob.words(pan)))
            val on = listOf(quiet to heardName("mute", word(Word.PartMute)), alone to heardName("solo", word(Word.PartSolo)), armed to heardName("arm", word(Word.PartArm))).filter { (one, _) -> one in switches && one.on }
            return word(Word.LabelAndValue, called, joined(listOf(if (known) heard(fader.words(level)) else word(Word.NotKnown), pan) + on.map { it.second }))
        }

    override fun voice(): Voice = Voice(called)

    // --- How it looks

    private val strip: Float get() = theme.px(Sizes.mixerStripWidth)
    private val gap: Float get() = if (theme.tiny) 1f else theme.px(8)
    private val length: Float get() = if (options.length > 0.dp) options.length.value else if (theme.tiny) 26f else theme.px(180)
    private val hasMeter: Boolean get() = levels.left != null || levels.right != null

    // Of its label
    private val head: Float get() = if (label.isEmpty()) 0f else theme.small.cap + if (theme.tiny) 1f else theme.px(12)
    private val foot: Float get() = if (theme.tiny) 0f else theme.px(10) + theme.small.cap + 1

    // Below its label: where its switches are, and then its fader
    private val rowTop: Float get() = if (options.onPan == null) 0f else theme.px(Sizes.mixerStripPan) + gap
    private val wayTop: Float get() = rowTop + if (switches.isEmpty()) 0f else theme.px(Sizes.mixerStripSwitch) + gap

    override fun measure(width: Float?): Extent = Extent(strip, head + wayTop + fader.measure(null).h + foot)

    override fun contentBox(width: Float): Box = Box(0f, head, strip, wayTop + fader.measure(null).h)

    private val meter: LevelBars
        get() {
            val plain = ArxStereoMeterOptions(min = low, max = high, upright = true, ruler = false, length = length.dp, unit = levelUnit)
            // Nobody knows from where on it is too loud
            val shown = if (!isPlace) plain else plain.copy(step = (high - low) / options.levelSteps, scale = RangeScale.Even, bands = listOf(Band(high, options.tone)))
            return LevelBars(theme, shown, levels, "", behind)
        }

    private val beside: Float get() = if (hasMeter) (if (theme.tiny) 1f else theme.px(4)) + meter.measure(null).w else 0f
    private val left: Float get() = max(0f, (strip - fader.measure(null).w - beside) / 2)

    override fun paint(pen: Pen) {
        val t = theme
        val on = t.on(behind)
        pen.text(t.small, label, Box(0f, 0f, wide, t.small.cap + 1), Align.Center, on.text)
        if (!t.tiny) pen.text(t.small, fader.shownWords, Box(0f, tall - t.small.cap - 1, wide, t.small.cap), Align.Center, on.muted)
        if (!hasMeter) return
        val bars = meter
        val size = bars.measure(null)
        // Its bars are as high as the way of the fader
        val top = head + wayTop + t.px(Sizes.faderCapHeight) / 2 - if (t.tiny) 5f else t.px(18)
        pen.from(left + fader.measure(null).w + beside - size.w, top) { bars.paint(this, size.w, size.h) }
    }

    @Composable
    override fun Present(options: ArxMixerStripOptions, modifier: Modifier, reach: Reach, values: Values, content: (@Composable () -> Unit)?) {
        super.Present(options, modifier, reach, values) { Parts() }
    }

    // Where each of its parts is, below its label
    private fun placeOf(part: Component): Pair<Float, Float> {
        if (part === knob) return (strip - knob.wide) / 2 to 0f
        if (part === fader) return left to wayTop
        val row = switches
        val each = theme.px(Sizes.mixerStripSwitch)
        val apart = if (theme.tiny) 0f else min(theme.px(3), (strip - 3 * each) / 2).coerceAtLeast(0f)
        return (strip - row.size * each - (row.size - 1) * apart) / 2 + row.indexOf(part) * (each + apart) to rowTop
    }

    @Composable
    private fun Parts() {
        Layout(content = { parts.forEach { key(it) { Place(it) } } }) { measurables, constraints ->
            val placed = measurables.map { it.measure(Constraints(maxWidth = constraints.maxWidth)) }
            val shown = parts
            layout(constraints.maxWidth, ((wayTop + fader.measure(null).h) * density).roundToInt()) {
                for ((one, part) in placed.zip(shown)) placeOf(part).let { (x, y) -> one.place((x * density).roundToInt(), (y * density).roundToInt()) }
            }
        }
    }

    private companion object {
        val ENDS = listOf("-pan", "-mute", "-solo", "-arm", "-level", "-meter")
    }
}
