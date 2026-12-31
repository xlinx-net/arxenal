package net.arxenal

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import net.arxenal.math.FillFrom
import net.arxenal.math.Mark
import net.arxenal.math.Orientation
import net.arxenal.math.Pickup
import net.arxenal.math.RangeScale
import net.arxenal.math.Series
import net.arxenal.math.TakesHold
import net.arxenal.math.Travel
import net.arxenal.math.Units
import net.arxenal.math.WordsFor
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.round
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

// The arcs of dials and gauges leave a gap at the bottom
internal const val ARC_START = 225f
internal const val ARC_SWEEP = 270f

/** What the options of everything that a person moves between two ends have. */
public interface ArxRangeOptions {
    /** Values that matter, each on a step. They are drawn, and the dial stops on them: one more step in the same direction goes on. */
    public val marks: List<Mark>

    /** Gives it whole steps, and says which values they have. Null: as far as `step` each time. */
    public val scale: RangeScale?

    /** How many whole steps there are on a scale. 0 is 200. */
    public val steps: Int

    /** What it is put back to by [RangedState.reset], and by others. Null: it has none. */
    public val defaultValue: Float?

    /** Asked what to write in place of the number and its unit, such as "Saw". Empty: the number. */
    public val says: ((Float) -> String)?

    /**
     * The number means nothing to a person, as it is only a place, such as step 89 of 200 of something whose values only the app knows. Nothing is written for a value that [says] has no words
     * for, and others are told that there are none.
     */
    public val onlySays: Boolean

    /** It is of the moment, such as how far a song is. Others see that: who keeps how a page is leaves it out. What is sprung says so by itself. */
    public val passing: Boolean

    /**
     * A jump would do harm here, as with a heater. Others get it: a control with a place of its own always has to reach the value before it changes it. So does the
     * one in the hand here, whatever its `takesHold` says. It doesn't count while nobody knows the value, and there is no option to ask for less care.
     */
    public val mustReach: Boolean
}

/** A number between two others. */
@Stable
public abstract class RangedState<O : Any> internal constructor(initial: O, value: Float?) : ComponentState<O>(initial) {
    private var at0 by mutableFloatStateOf(value?.takeIf(Float::isFinite) ?: 0f)

    // Somebody knows the value. Otherwise the lowest one stands for it
    internal var isKnown: Boolean by mutableStateOf(value != null && value.isFinite())
        private set
    internal var travel: Travel by mutableStateOf(Travel())
        private set

    // Of `place`: with a scale the step that it is on, and otherwise the value
    private val gliding = Tween(this, at0)

    // The dial came to a mark in this direction, and one more step goes on from it
    private var leaving = 0
    private var marked by mutableStateOf(emptyList<Mark>())
    private var saying by mutableStateOf<((Float) -> String)?>(null)
    private var hand by mutableStateOf<Pickup?>(null)

    /** The value. The lowest one while nobody knows it, which all can say but a rating. */
    public val value: Float get() = at0

    /** The value as it is drawn now, on its way to [value]. */
    public val shown: Float get() = if (gliding.now == place) at0 else if (travel.scaled) travel.valueAt(drawn) else gliding.now

    /** The lowest value. */
    public val min: Float get() = travel.min

    /** The highest value. */
    public val max: Float get() = travel.max

    /** How far one step goes. With a scale it says nothing. */
    public val step: Float get() = travel.step

    /** The step that it is on, or nearest to, from 0. -1 without a scale. */
    public val at: Int get() = if (travel.scaled) travel.at(at0) else -1

    /** Values that matter: see [ArxRangeOptions.marks]. Setting them is so until the options say others. */
    public var marks: List<Mark>
        get() = marked
        set(value) {
            marked = value.toList()
            leaving = 0
            move(travel.run { Travel(min, max, step, scale, steps, marked) })
            changed()
        }

    /** What is written in place of a number: see [ArxRangeOptions.says]. Setting it is so until the options say something else. Before the value or after it: words are for the one that they name. */
    public var says: ((Float) -> String)?
        get() = saying
        set(value) {
            saying = value
            changed()
        }

    private var only by mutableStateOf(false)

    /** Whether nothing is written where there are no words: see [ArxRangeOptions.onlySays]. Setting it is so until the options say something else. */
    public var onlySays: Boolean
        get() = only
        set(value) {
            if (value == only) return
            only = value
            changed()
        }

    internal open val unit: String get() = ""
    private val ways: ArxRangeOptions? get() = options as? ArxRangeOptions

    // It goes back once a hand lets go of it
    internal open val sprung: Boolean get() = false

    internal abstract fun told(value: Float)

    // Null: nobody knows it
    internal abstract fun valueOf(options: O): Float?

    // What is on its way when it changes
    private val place: Float get() = if (travel.scaled) travel.at(at0).toFloat() else at0

    // How far on the way it is drawn now, from 0 to 1
    internal val drawn: Float get() = if (travel.scaled) gliding.now / travel.steps else fraction(gliding.now)

    /**
     * Sets the value from code, kept between min and max. It is taken as it is, also between two steps: a turn goes on from there. What isn't a
     * number changes nothing. Doesn't call back.
     */
    public fun setValue(value: Float) {
        if (!value.isFinite() || waits { setValue(value) }) return
        val to = if (begun) value.coerceIn(min, max) else value // Without a place on the screen there are no ends
        if (to == at0 && isKnown) return
        at0 = to
        isKnown = true
        leaving = 0
        hand = hand?.valueIs(travel, to)
        gliding.go(place, theme.normal)
        changed()
    }

    // Nobody knows the value any more. A control in the hand that has it keeps it
    internal fun forget() {
        if (waits { forget() } || !isKnown) return
        isKnown = false
        at0 = min
        leaving = 0
        gliding.jump(place)
        changed()
    }

    private val known0: Float? get() = if (isKnown) at0 else null

    /**
     * Another value and, at once, where the control in the hand stands, such as after others were recalled. The value is this one, and the control begins there: it
     * didn't go past the value on its way, so it has it only if it stands on it. Options that say both at once mean this. Doesn't call back.
     */
    public fun setValueAndControl(value: Float, control: Float?) {
        if (waits { setValueAndControl(value, control) }) return
        setValue(value)
        begin(control)
    }

    // It is there, and that nobody knows from where
    private fun begin(control: Float?) {
        val before = hand
        hand = if (control == null) null else if (canFollow) Pickup.moved(null, travel, control, known0, holdWay) else Pickup.lies(null, travel, control, known0)
        if (hand != before) changed()
    }

    // The options say another place of the control. With another value it is what somebody recalled. What the app only says again after it was told isn't another value
    internal fun handSaid(at: Float?, value: Float?, before: Float?) {
        if (value != before) {
            if (value == null) {
                forget()
                if (hand?.has != true) return begin(at) // As with a value that was recalled
            } else if (value.isFinite() && value.coerceIn(min, max) != known0) {
                return setValueAndControl(value, at)
            }
        }
        val was = known0
        handAt(at)
        led = known0 != was
    }

    // The control has just moved the value, and the app had no chance to answer that: what it says now is from before
    private var led = false

    /** Goes to this step, as far as there are any. Doesn't call back. Without a scale it does nothing. */
    public fun setAt(at: Int) {
        if (travel.scaled) setValue(travel.value(at.coerceIn(0, travel.steps)))
    }

    /** Back to [ArxRangeOptions.defaultValue], as if a person did it: calls back if that is another value. */
    public fun reset() {
        ways?.defaultValue?.let { land(travel.taken(it, at0), true) }
    }

    /** Changes the ends and the step. The value is kept inside them. Doesn't call back. */
    public fun setRange(min: Float, max: Float, step: Float) {
        move(Travel(min, max, step, travel.scale, travel.steps, marked))
        changed()
    }

    private fun move(to: Travel) {
        travel = to
        at0 = if (isKnown && at0.isFinite()) at0.coerceIn(to.min, to.max) else to.min
        leaving = 0
        hand = hand?.letGo()?.valueIs(to, known0) // It is another way
        gliding.jump(place)
    }

    // What the options gave last
    private var given: List<Any?>? = null

    internal fun span(min: Float, max: Float, step: Float) {
        val ways = ways
        val now = listOf(min, max, step, ways?.scale, ways?.steps, ways?.marks)
        if (given != now) {
            marked = ways?.marks.orEmpty()
            move(Travel(min, max, step, ways?.scale, ways?.steps ?: 0, marked))
        }
        given = now
        saying = ways?.says
        only = ways?.onlySays == true
        if (asked != ways?.mustReach) {
            asked = ways?.mustReach
            mustReach = asked == true
        }
    }

    // The same of whether it has to be reached
    private var asked: Boolean? = null
    private var must by mutableStateOf(false)

    /** See [ArxRangeOptions.mustReach]. Setting it is so until the options say something else. It counts from now on, and what a control in the hand has it keeps. */
    public var mustReach: Boolean
        get() = must
        set(value) {
            if (value == must) return
            must = value
            changed()
        }

    override fun sayingOf(options: O): Any? = valueOf(options)

    override fun assign(now: O, first: Boolean) {
        val to = valueOf(now)
        // What isn't a number at first is as much as null. Later it changes nothing
        if (!led) if (to == null || first && !to.isFinite()) forget() else setValue(to)
    }

    override fun settled() {
        led = false
    }

    override fun begin(): Unit = gliding.jump(place)

    override fun save(): Any? = if (isKnown) at0 else NOBODY

    override fun restore(saved: Any) {
        isKnown = saved != NOBODY
        at0 = saved as? Float ?: return
    }

    // Where a value is drawn on the way
    internal fun fraction(value: Float): Float = travel.place(value)

    // What is written for this value. Empty with onlySays, while there are no words for it
    internal fun words(value: Float): String {
        val own = saying.own(value, min, max).orEmpty()
        return if (only) own else own.ifEmpty { numberText(value, travel.exact(value), unit) }
    }

    // What is written on it
    internal val shownWords: String get() = if (isKnown) words(at0) else UNKNOWN

    // Of all that it may say, as far as somebody can ask. On a scale it has more digits in one place than in another
    internal val widest: String
        get() {
            val some = if (saying == null && !travel.scaled) emptyList() else (0..PLACES).map { travel.under(it.toFloat() / PLACES) } + at0
            val ends = listOf(min, max)
            // And its numbers, so that nothing moves while there are no words
            val more = (saying as? WordsFor)?.words.orEmpty().map { it.second } + if (only) ends.map { numberText(it, travel.exact(it), unit) } else emptyList()
            return ((ends + some).map(::words) + more).maxBy(String::length)
        }

    // --- What a person does

    // Where that is, exactly. Calls back if it is another one
    internal fun land(value: Float, glide: Boolean, leaving: Int = 0) {
        this.leaving = leaving
        if (value == at0 && isKnown || !value.isFinite()) return // The lowest one is told, too, if nobody knew it
        at0 = value
        isKnown = true
        hand = hand?.valueIs(travel, value)
        gliding.go(place, if (glide) theme.quick else 0)
        changed()
        outdated()
        if (!isGone) told(value)
    }

    internal fun put(value: Float, glide: Boolean) {
        if (value.isFinite()) land(travel.fit(value), glide)
    }

    // A finger is there on the way
    internal fun point(share: Float, glide: Boolean): Unit = land(travel.under(share), glide)

    /**
     * Goes so many steps on as if someone turned, and calls back if that is another value. It doesn't stop on marks on its way, as the dial does.
     * Disabled, it does nothing, nor while nobody knows the value: nothing says what one step more would be.
     */
    public fun nudge(steps: Int) {
        if (enabled && isKnown && steps != 0) land(travel.moved(at0, steps), true)
    }

    override fun turned(steps: Int) {
        if (!enabled || !isKnown) return
        val to = travel.turned(at0, steps, leaving)
        land(to.value, true, to.leaving)
    }

    override fun taken() {
        leaving = 0
    }

    // Where it goes back to: exactly its default, or else 0, or the lowest value, also where no step is
    private val rest: Float get() = travel.rest(ways?.defaultValue)

    override fun released() {
        leaving = 0
        if (sprung && isKnown) land(rest, true)
    }

    // Where what is lit on it begins and ends
    internal fun lit(fill: FillFrom, from: Float?): Pair<Float, Float> = if (isKnown) travel.lit(drawn, fill, from) else 0f to 0f

    // The mark that it is on
    internal val onMark: Mark? get() = if (isKnown) travel.markAt(at0) else null

    // --- A control in the hand that can't be moved for the value

    internal val control: Pickup? get() = hand
    private var way by mutableStateOf(TakesHold.Pickup)

    // From when on it has the value. Another one counts from now on, and not for what a hand did before. What it has it keeps
    internal var how: TakesHold
        get() = way
        set(value) {
            if (value == way) return
            way = value
            changed()
        }

    // The app can only ask to be more careful
    private val holdWay: TakesHold get() = if (must) TakesHold.Pickup else way

    // Which way it has to go: 1 for up, -1 for down, and 0 if it has to go nowhere or if there is none
    internal val pickupWay: Int get() = hand?.way(travel, known0, holdWay) ?: 0

    // Where no finger gets to it a control in the hand doesn't either: by itself or with what it is in it is disabled or hidden, or something is over it
    private val canFollow: Boolean get() = inReach && !ending && stage?.covers(this) != true

    // It has to be moved again after that, but for one that is where the value is
    private fun loseHand() {
        hand = hand?.letGo()?.valueIs(travel, known0)
    }

    override fun reachChanged() {
        if (!inReach) loseHand()
    }

    override fun wentUnder(): Unit = loseHand()

    internal fun handAt(at: Float?) {
        val before = hand
        val follows = canFollow
        val now = if (at == null) null else if (follows) Pickup.moved(before, travel, at, known0, holdWay) else Pickup.lies(before, travel, at, known0)
        hand = now
        if (now == before) return
        if (follows && now != null && now.sets(before, travel, known0)) land(now.means, false)
        if (!isGone) changed()
    }

    // What a finger has taken: the control in the hand, or else the value. That is settled when it comes down, and stays so until it lifts
    private var byCap = false

    // A finger comes down on this share of the way. While the control in the hand has to reach the value there is a hollow cap, and it takes that
    internal fun pullFrom(share: Float) {
        byCap = hand != null && holdWay == TakesHold.Pickup && isKnown
        if (!byCap) return
        hand = null
        handAt(travel.under(share))
    }

    // It drags what it took to this one. The value follows the hollow cap from where that reaches it
    internal fun pull(share: Float) {
        byCap = byCap && hand != null && isKnown
        if (!byCap || hand?.has == true) fingerHas() // Only the hollow cap is no value yet
        if (byCap) handAt(travel.under(share)) else point(share, false)
    }

    // Where a finger left the control before that had reached the value
    internal val leftAt: Float? get() = hand?.takeIf { byCap && pickupWay != 0 }?.let { travel.fit(it.at) }

    internal val pickupWords: String
        get() {
            if (!isKnown) return notKnown
            val at = hand
            val way = pickupWay
            if ((at == null || way == 0) && words(at0).isNotEmpty()) return ""
            val says = joined(heard(words(at0)), if (at == null || way == 0) "" else word(if (way > 0) Word.ControlUp else Word.ControlDown, heard(words(travel.fit(at.at)))))
            return if (label.isEmpty()) says else word(Word.LabelAndValue, label, says)
        }

    override val stops: Int get() = 1
    override val holds: Boolean get() = true
    override val upIsMore: Boolean get() = true

    override fun voice(): Voice? = super.voice()?.let { if (pickupWay == 0) it else it.copy(state = pickupWords) }

    override fun describe(): List<Affordance> {
        val way = travel
        return listOf(
            about(Kind.Range).copy(
                value = at0,
                unknown = !isKnown,
                min = way.min,
                max = way.max,
                step = way.step,
                unit = unit,
                says = if (!isKnown) null else if (only) words(at0) else saying.own(at0, min, max)?.ifEmpty { null },
                steps = way.steps,
                at = if (way.scaled) way.at(at0) else 0,
                scale = way.scale,
                default = if (sprung) rest else ways?.defaultValue?.let { way.taken(it, way.min) },
                marks = way.marks,
                sprung = sprung,
                passing = sprung || ways?.passing == true,
                control = hand?.takeIf { pickupWay != 0 }?.let { way.fit(it.at) },
                mustReach = must,
            ),
        )
    }

    override fun perform(id: String, operation: Operation): Outcome = when (operation) {
        is Operation.Set -> {
            val at = operation.at
            if (operation.option.isNotEmpty() || at == null && !operation.value.isFinite()) {
                Outcome.BadArguments
            } else {
                land(if (at != null) travel.value(at.coerceIn(0, travel.steps)) else travel.taken(operation.value, at0), true)
                Outcome.Done
            }
        }
        is Operation.Nudge -> if (operation.steps == 0 || !isKnown || travel.moved(at0, operation.steps) == at0) {
            Outcome.NoEffect
        } else {
            nudge(operation.steps)
            Outcome.Done
        }
        else -> Outcome.Unsupported
    }

    private companion object {
        // Where somebody asks how wide its words may be
        const val PLACES = 10
    }
}

// --- Marks ------------------------------------------------------------------------------------------------------------

internal fun Theme.markColor(on: Boolean, behind: Color): Color =
    if (skin.oneBit) Color.White else on(behind).marks.run { if (on) primary else neutral }

// Below a track, each in the middle under its mark, but for those that would run into the one before
private fun Pen.wordsBelow(way: Travel, on: Mark?, track: Box, top: Float, width: Float, behind: Color) {
    val small = theme.small
    val ink = theme.on(behind)
    var end = -theme.px(10)
    for (one in way.marks) {
        val wide = min(small.width(one.word) + 1, width)
        val left = (track.x + way.place(one.value ?: continue) * track.w - wide / 2).coerceIn(0f, width - wide)
        if (one.word.isEmpty() || left < end + theme.px(10)) continue
        text(small, one.word, Box(left, top, wide, small.cap), Align.Center, if (one == on) ink.text else ink.muted)
        end = left + wide
    }
}

// --- Slider -----------------------------------------------------------------------------------------------------------

private val Theme.side: Float get() = if (tiny) metrics.thumb / 2 else max(metrics.thumb, trackWidth) / 2
private val Theme.headHeight: Float get() = high(Sizes.sliderHead, text.cap * 1.8f)

private fun Theme.sliderTrack(bounds: Box, bare: Boolean, left: Float): Box {
    val top = if (bare) 0f else headHeight
    return Box(left + side, top + (bounds.h - top - trackWidth) / 2, bounds.w - left - 2 * side, trackWidth)
}

private fun Theme.sliderExtent(width: Float?, bare: Boolean) = Extent(
    width ?: metrics.column.value,
    (if (bare) 0f else headHeight) + if (tiny) metrics.thumb + 2 else max(metrics.thumb, trackWidth) + px(12),
)

private fun Pen.sliderHead(label: String, value: String, width: Float, strong: Boolean, pad: Float) {
    val head = Box(0f, 0f, width, theme.headHeight)
    val on = theme.colors.background
    val words = theme.body.width(value)
    text(theme.body, value, head.inset(pad, 0f), Align.Right, if (strong) theme.on(on.color).words.primary else on.on)
    text(theme.body, label, Box(pad, 0f, width - words - 2 * pad - theme.metrics.gap, head.h), Align.Left, on.on)
}

/** What an app can do with an [ArxSlider] after it was made. */
@Stable
public class ArxSliderState(value: Float? = 0f) : RangedState<ArxSliderOptions>(ArxSliderOptions(), value), ArxValueState, ArxReads {
    /** Whether somebody knows the value. */
    public val known: Boolean get() = isKnown

    /** Nobody knows the value any more. Doesn't call back. */
    public fun setUnknown(): Unit = forget()

    /** That nobody knows the value. Otherwise nothing, as the system says the value itself. */
    override val reads: String get() = pickupWords

    override val name: String get() = "slider"
    override val wantedId: String get() = options.id
    override val width: Width get() = options.width
    override val unit: String get() = options.unit
    private val bare: Boolean get() = label.isEmpty()

    override fun labelOf(options: ArxSliderOptions): String = options.label

    override fun told(value: Float) {
        options.onChange?.invoke(value)
    }

    override fun valueOf(options: ArxSliderOptions): Float? = options.value

    override fun accept(last: ArxSliderOptions?, now: ArxSliderOptions): Unit = span(now.min, now.max, now.step)

    // Room for the words of its marks
    private val below: Float get() = if (theme.tiny || travel.marks.all { it.word.isEmpty() }) 0f else theme.small.cap + theme.px(8)

    override fun measure(width: Float?): Extent = theme.sliderExtent(width, bare).let { it.copy(h = it.h + below) }

    override fun stopRadius(stop: Int): Float = min(theme.controlRadius(tall), theme.px(24))

    internal val way: Box get() = track

    private val track: Box
        get() = theme.sliderTrack(
            bounds.copy(h = tall - below),
            bare,
            if (options.icon != null) theme.icon(Size.Medium) + theme.metrics.gap / 2 else 0f,
        )

    override fun paint(pen: Pen) {
        val t = theme
        if (!bare) pen.sliderHead(label, shownWords, wide, held, if (t.tiny) 0f else t.side)
        val box = track
        val size = t.icon(Size.Medium)
        options.icon?.let { pen.icon(it, size / 2, box.cy, size, t.on(behind).marks.neutral) }
        val color = t.colors.primary.color
        val (from, to) = lit(options.fill, options.fillFrom)
        pen.track(box, from, to, color)
        val on = onMark
        val more = if (t.tiny) 2f else t.px(9)
        val apart = if (t.tiny) 1f else t.px(2)
        val thin = if (t.tiny) 1f else max(1f, t.px(3))
        for (one in travel.marks) { // Beyond the track on both sides
            val x = box.x + fraction(one.value ?: continue) * box.w - thin / 2
            for (y in listOf(box.y - more, box.bottom + apart)) pen.rect(Box(x, y, thin, more - apart), 0f, t.markColor(one == on, behind))
        }
        if (below > 0) pen.wordsBelow(travel, on, box, tall - t.small.cap - 1, wide, behind)
        if (known) return pen.thumb(box.x + drawn.coerceIn(0f, 1f) * box.w, box.cy, t.metrics.thumb, color)
        if (!bare) return // Its head says it, and a thumb would say where it is
        val room = t.body.width(UNKNOWN) + if (t.tiny) 4f else t.px(20)
        val place = Box(box.cx - room / 2, box.cy - t.body.cap / 2 - 1, room, t.body.cap + 2)
        pen.rect(place, 0f, behind)
        pen.text(t.body, UNKNOWN, place, Align.Center, t.on(behind).muted)
    }

    private fun there(x: Float): Float = (x - track.x) / max(1f, track.w)

    override fun touch(touch: Touch): Boolean {
        if (touch.phase != Touch.Phase.Drag || !touch.across) return false
        if (takeDial()) {
            fingerHas()
            point(there(touch.x), false)
        }
        return true
    }

    override fun tapped(x: Float, y: Float): Unit = reach(0) {
        val box = track
        if (y >= box.y - theme.metrics.thumb && x >= box.x - theme.side) point(there(x), true)
    }
}

// --- Range slider -----------------------------------------------------------------------------------------------------

/** What an [ArxRangeSlider] is made from. */
@Immutable
public data class ArxRangeSliderOptions(
    /** Drawn above the track, with both values. Without it there is only the track. */
    val label: String = "",
    /** Its id for others. Made from the label if left out. */
    val id: String = "",
    /** The lower value. */
    val low: Float = 25f,
    /** The upper value. */
    val high: Float = 75f,
    /** The lowest value. */
    val min: Float = 0f,
    /** The highest value. */
    val max: Float = 100f,
    /** How far one step of the dial goes. */
    val step: Float = 1f,
    /** Written after the values. */
    val unit: String = "",
    /** How wide it is. */
    val width: Width = Width.Fill,
    /** Called when a person set another value for either end. */
    val onChange: ((Float, Float) -> Unit)? = null,
    override val changed: Boolean = false,
    override val now: String = "",
    /** Asked what to write in place of the lower value, with its unit: `WordsFor(40f to "80 Hz")`, or a function. Empty for a value: nothing is written for it. Null: the number. */
    val lowSays: ((Float) -> String)? = null,
    /** The same for the upper one. */
    val highSays: ((Float) -> String)? = null,
    /** `low`, `high`: see [ArxPartsOptions.disabledParts]. */
    override val disabledParts: List<DisabledPart> = emptyList(),
    override val markedPart: String = "",
    override val markedPartHeld: Boolean = false,
    override val partNames: List<PartName> = emptyList(),
) : ArxValueOptions, ArxPartsOptions

/** What an app can do with an [ArxRangeSlider] after it was made. */
@Stable
public class ArxRangeSliderState(low: Float = 25f, high: Float = 75f) :
    ComponentState<ArxRangeSliderOptions>(ArxRangeSliderOptions()), ArxValueState, ArxPartsState {
    private var from by mutableFloatStateOf(low)
    private var to by mutableFloatStateOf(high)
    private var second by mutableStateOf(false)
    private var ofLow by mutableStateOf<((Float) -> String)?>(null)
    private var ofHigh by mutableStateOf<((Float) -> String)?>(null)

    /** The lower value. */
    public val low: Float get() = from

    /** The upper value. */
    public val high: Float get() = to

    /** What is written in place of the lower value: see [ArxRangeSliderOptions.lowSays]. Setting it is so until the options say something else. Before the value or after it: words are for the one that they name. */
    public var lowSays: ((Float) -> String)?
        get() = ofLow
        set(value) {
            ofLow = value
            changed()
        }

    /** The same for the upper one. */
    public var highSays: ((Float) -> String)?
        get() = ofHigh
        set(value) {
            ofHigh = value
            changed()
        }

    override val name: String get() = "range_slider"
    override val wantedId: String get() = options.id
    override val width: Width get() = options.width
    override val stops: Int get() = 1
    override val holds: Boolean get() = canUse(0)

    private fun nameOf(upper: Boolean) = if (upper) HIGH else LOW

    override fun canUse(stop: Int): Boolean = can(LOW) || can(HIGH)

    override fun partsChanged() {
        if (holding && !can(nameOf(second))) stage?.letGo()
    }

    override val upIsMore: Boolean get() = true
    override val idEnds: List<String> get() = listOf("-low", "-high")
    private val travel by derivedStateOf { Travel(options.min, options.max, options.step) }
    private val step: Float get() = travel.step

    override fun meant(options: ArxRangeSliderOptions): ArxRangeSliderOptions = options.run { copy(min = min.or(0f), max = max.or(100f), step = step.or(1f)) }

    override fun labelOf(options: ArxRangeSliderOptions): String = options.label

    override fun accept(last: ArxRangeSliderOptions?, now: ArxRangeSliderOptions) {
        if (last?.lowSays != now.lowSays) ofLow = now.lowSays
        if (last?.highSays != now.highSays) ofHigh = now.highSays
        if (last?.min != now.min || last.max != now.max) fit()
    }

    override fun sayingOf(options: ArxRangeSliderOptions): Any? = options.low to options.high

    override fun assign(now: ArxRangeSliderOptions, first: Boolean): Unit = set(now.low, now.high)

    override fun taken() {
        second = !can(LOW)
    }

    override fun save(): Any? = arrayListOf(low, high)

    override fun restore(saved: Any) {
        val (low, high) = (saved as? List<*>)?.filterIsInstance<Float>()?.takeIf { it.size == 2 } ?: return
        from = low
        to = high
    }

    /** Sets both from code, kept in order and between min and max. What isn't a number changes nothing. Doesn't call back. */
    public fun set(low: Float, high: Float) {
        // What a finger has goes by the finger, and the other one is held on its side of that
        if (waits(LOW) { set(low, to) }) return place(from, if (high.isFinite()) high.coerceIn(from, max(from, travel.max)) else to)
        if (waits(HIGH) { set(from, high) }) return place(if (low.isFinite()) low.coerceIn(min(travel.min, to), to) else from, to)
        val end = travel.max
        val first = if (!low.isFinite()) from else if (begun) low.coerceIn(travel.min, end) else low
        place(first, if (!high.isFinite()) max(first, to) else if (begun) high.coerceIn(first, end) else max(first, high))
    }

    // Between other ends
    private fun fit() {
        val first = from.coerceIn(travel.min, travel.max)
        place(first, to.coerceIn(first, travel.max))
    }

    private fun place(first: Float, last: Float) {
        if (first == from && last == to) return
        from = first
        to = last
        changed()
    }

    // What a person did. False if that is what it was.
    private fun put(upper: Boolean, value: Float): Boolean {
        if (!value.isFinite()) return false
        val now = if (upper) value.coerceIn(low, max(low, travel.max)) else value.coerceIn(min(travel.min, high), high)
        if (now == (if (upper) high else low)) return false
        if (upper) to = now else from = now
        changed()
        outdated(nameOf(upper))
        options.onChange?.takeUnless { isGone }?.invoke(low, high)
        return true
    }

    private fun moved(upper: Boolean, steps: Int) = put(upper, travel.moved(if (upper) high else low, steps))

    override fun turned(steps: Int) {
        moved(second, steps)
    }

    // The second press is for the second number, the third lets go
    override fun nextPart(): Boolean {
        if (second || !can(HIGH)) return false
        second = true
        return true
    }

    override fun measure(width: Float?): Extent = theme.sliderExtent(width, label.isEmpty())

    override fun stopRadius(stop: Int): Float = min(theme.controlRadius(tall), theme.px(24))

    internal val track: Box get() = theme.sliderTrack(bounds, label.isEmpty(), 0f)

    // Where the handle of one end is
    private fun handleAt(upper: Boolean): Float = track.let { it.x + ((if (upper) high else low) - options.min) / max(options.max - options.min, 0.0001f) * it.w }

    override fun partMark(part: String): PartMark? {
        if (part != LOW && part != HIGH) return null
        val half = theme.metrics.thumb / 2
        return PartMark(Box(handleAt(part == HIGH) - half, track.cy - half, 2 * half, 2 * half), half)
    }

    override fun touch(touch: Touch): Boolean {
        val box = track
        val each = (options.max - options.min) / max(1f, box.w)
        val there = options.min + each * (touch.x - box.x)
        // That one, unless only the other can be changed
        fun one(upper: Boolean) = !can(LOW) || can(HIGH) && upper
        if (touch.phase == Touch.Phase.Down && holding) second = one(abs(there - high) < abs(there - low))
        if (touch.phase != Touch.Phase.Drag || !touch.across) return false
        if (!canUse(0)) return false
        if (!holding) {
            if (!takeDial()) return true
            val start = there - each * touch.dx
            second = one(abs(start - high) < abs(start - low) || start > high)
        }
        if (!can(nameOf(second))) return true
        fingerHas(nameOf(second))
        put(second, travel.fit(there))
        return true
    }

    private fun own(upper: Boolean): String? = (if (upper) ofHigh else ofLow).own(if (upper) high else low, travel.min, travel.max)

    /** What stands across from its label: "80 Hz - 3.6 kHz", or "to 3.6 kHz" while there are no words for the lower end. */
    public val words: String
        get() {
            val some = ofLow != null || ofHigh != null
            // Beside words of the app's the kit's number says its unit as well
            val first = own(false) ?: numberText(low, step, if (some) options.unit else "")
            val last = own(true) ?: numberText(high, step, options.unit)
            return when {
                first.isNotEmpty() && last.isNotEmpty() -> word(Word.LowToHigh, first, last)
                first.isNotEmpty() -> word(Word.OnlyFrom, first)
                last.isNotEmpty() -> word(Word.OnlyTo, last)
                else -> ""
            }
        }

    override fun paint(pen: Pen) {
        val t = theme
        if (label.isNotEmpty()) {
            pen.sliderHead(label, words, wide, held, if (t.tiny) 0f else t.side)
        }
        val box = track
        val span = max(options.max - options.min, 0.0001f)
        val color = t.colors.primary.color
        val ends = listOf(low, high).map { (it - options.min) / span }
        pen.track(box, ends[0], ends[1], color)
        for (i in 0..1) {
            val x = handleAt(i == 1)
            val size = t.metrics.thumb
            // Which of the two the dial moves
            if (held && (i == 1) == second) pen.circle(x, box.cy, min(size / 2 + t.px(5), max(size / 2, roomBeside(x))), t.px(3), t.colors.focus)
            pen.part(can(nameOf(i == 1)), Box(x - size / 2, box.cy - size / 2, size, size)) { pen.thumb(x, box.cy, size, color) }
        }
    }

    override fun describe(): List<Affordance> {
        val one = about(Kind.Range).copy(step = step, unit = options.unit)
        // The kit has no word for either end alone
        fun named(part: String, otherwise: Word) = heardName(part, "").let { if (it.isEmpty()) word(otherwise, called) else word(Word.LabelAndPart, called, it) }
        return listOf(
            one.copy(id = "$id-low", label = named(LOW, Word.From), value = low, min = travel.min, max = high, says = own(false)).unless(LOW),
            one.copy(id = "$id-high", label = named(HIGH, Word.To), value = high, min = low, max = travel.max, says = own(true)).unless(HIGH),
        )
    }

    override val ownName: String get() = label.ifEmpty { word(Word.Value) }

    override fun voice(): Voice? = if (label.isEmpty()) null else Voice(label)

    override fun voices(): List<Voice> = describe().mapIndexed { i, one ->
        voiceOf(one) { Box(wide / 2 * i, 0f, wide / 2, tall) }
    }

    override fun perform(id: String, operation: Operation): Outcome {
        val upper = id == "${this.id}-high"
        when (operation) {
            is Operation.Set -> {
                if (!operation.value.isFinite() || operation.option.isNotEmpty()) return Outcome.BadArguments
                put(upper, travel.fit(operation.value))
            }
            is Operation.Nudge -> if (operation.steps == 0 || !moved(upper, operation.steps)) return Outcome.NoEffect
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }

    private companion object {
        const val LOW = "low"
        const val HIGH = "high"
    }
}

/**
 * Two numbers on one track, from one to the other. [ArxRangeSliderOptions] says what each option does. What is given
 * as [low] and [high] is so: if the app doesn't take over a change that it is told, that is undone.
 */
@Composable
public fun ArxRangeSlider(
    label: String,
    low: Float,
    high: Float,
    modifier: Modifier = Modifier,
    id: String = "",
    min: Float = 0f,
    max: Float = 100f,
    step: Float = 1f,
    unit: String = "",
    width: Width = Width.Fill,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    lowSays: ((Float) -> String)? = null,
    highSays: ((Float) -> String)? = null,
    disabledParts: List<DisabledPart> = emptyList(),
    markedPart: String = "",
    markedPartHeld: Boolean = false,
    partNames: List<PartName> = emptyList(),
    state: ArxRangeSliderState = remember { ArxRangeSliderState() },
    onChange: ((low: Float, high: Float) -> Unit)? = null,
) {
    val options = ArxRangeSliderOptions(label, id, low, high, min, max, step, unit, width, onChange, changed, now, lowSays, highSays, disabledParts, markedPart, markedPartHeld, partNames)
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning))
}

/**
 * The same with a value of its own. The [state] has it, knows where it starts, and keeps it when the activity is made
 * again.
 */
@Composable
public fun ArxRangeSlider(
    label: String,
    modifier: Modifier = Modifier,
    id: String = "",
    min: Float = 0f,
    max: Float = 100f,
    step: Float = 1f,
    unit: String = "",
    width: Width = Width.Fill,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    lowSays: ((Float) -> String)? = null,
    highSays: ((Float) -> String)? = null,
    disabledParts: List<DisabledPart> = emptyList(),
    markedPart: String = "",
    markedPartHeld: Boolean = false,
    partNames: List<PartName> = emptyList(),
    state: ArxRangeSliderState = rememberArxRangeSliderState(),
    onChange: ((low: Float, high: Float) -> Unit)? = null,
) {
    val options = ArxRangeSliderOptions(
        label = label,
        id = id,
        min = min,
        max = max,
        step = step,
        unit = unit,
        width = width,
        onChange = onChange,
        changed = changed,
        now = now,
        lowSays = lowSays,
        highSays = highSays,
        disabledParts = disabledParts,
        markedPart = markedPart,
        markedPartHeld = markedPartHeld,
        partNames = partNames,
    )
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Own)
}

/** The state of an [ArxRangeSlider] that has a value of its own. It is kept when the activity is made again. */
@Composable
public fun rememberArxRangeSliderState(low: Float = 25f, high: Float = 75f): ArxRangeSliderState =
    rememberState({ ArxRangeSliderState() }) { ArxRangeSliderState(low, high) }

// --- Dial -------------------------------------------------------------------------------------------------------------

internal fun Theme.arcWidth(size: Float): Float =
    if (tiny) 5f else min(size / 8, if (skin.track == Track.Thin) px(6) else trackWidth * 1.5f)

// Degrees clockwise from the top
internal fun degrees(dx: Float, dy: Float): Float = atan2(dx, -dy) * 180 / PI.toFloat()

// How far along an arc that starts at the lower left an angle is
internal fun alongArc(dx: Float, dy: Float): Float {
    var angle = degrees(dx, dy) - ARC_START
    while (angle < -45) angle += 360
    return (angle / ARC_SWEEP).coerceIn(0f, 1f)
}

/** What an app can do with an [ArxDial] after it was made. */
@Stable
public class ArxDialState(value: Float? = 0f) : RangedState<ArxDialOptions>(ArxDialOptions(), value), ArxValueState, ArxReads {
    // Of the knob of an endless one, in degrees from the top. Only a person turns it
    private var turnedTo by mutableFloatStateOf(0f)

    // While a finger turns it: which angle that was at last, how far on the way that led, and the value then
    private var from: Float? = null
    private var along = 0f
    private var then = 0f

    /** How far the knob of an endless one was turned, in degrees clockwise from the top. No value that the app sets changes it. */
    public val place: Float get() = turnedTo

    /**
     * Where the control in the hand stands, each time the app hears that it was moved: see [ArxDialOptions.pickup]. Null: there is none any more.
     */
    public fun controlAt(at: Float?): Unit = handAt(at)

    /** From when on that has the value: see [ArxDialOptions.takesHold]. Setting it is so until the options say something else, and counts from now on. */
    public var takesHold: TakesHold
        get() = how
        set(value) {
            how = value
        }

    /** Whether somebody knows the value. */
    public val known: Boolean get() = isKnown

    /** Nobody knows the value any more. A control in the hand that has it keeps it. Doesn't call back. */
    public fun setUnknown(): Unit = forget()

    /** That nobody knows the value, or while the control in the hand has to reach it, where that is and which way it has to go. Otherwise nothing. */
    override val reads: String get() = pickupWords

    override val name: String get() = "dial"
    override val wantedId: String get() = options.id
    override val unit: String get() = options.unit
    override val sprung: Boolean get() = options.sprung

    override fun labelOf(options: ArxDialOptions): String = options.label

    override fun told(value: Float) {
        options.onChange?.invoke(value)
    }

    override fun valueOf(options: ArxDialOptions): Float? = options.value

    override fun accept(last: ArxDialOptions?, now: ArxDialOptions) {
        span(now.min, now.max, now.step)
        if (last?.takesHold != now.takesHold) how = now.takesHold
        if (last != null && last.pickup != now.pickup) handSaid(now.pickup, now.value, last.value)
    }

    override fun begin() {
        super.begin()
        options.pickup?.let(::handAt)
    }

    override fun measure(width: Float?): Extent {
        val m = theme.metrics
        val size = if (options.size > 0.dp) {
            options.size.value
        } else {
            min(width ?: m.wide, min(m.wide, m.high) - if (m.tiny) 4f else 2 * theme.px(38))
        }
        return Extent(size, size)
    }

    private val name0: String get() = if (options.showsLabel) label else ""

    // Half of how wide the knob in the ring is. The marks and their words are around it, and its label is below it, where the ring is open
    private fun knob(inner: Float): Float {
        val t = theme
        val marks = travel.marks
        if (t.tiny) return inner - 2 - if (marks.isEmpty()) 0f else 3f
        var room = if (marks.isEmpty()) 0f else t.px(12)
        if (min(wide, tall) >= t.px(230)) {
            for (one in marks) {
                if (one.word.isEmpty()) continue
                val angle = (ARC_START + ARC_SWEEP * fraction(one.value ?: continue)) * PI.toFloat() / 180
                val across = abs(sin(angle)) * t.small.width(one.word) + abs(cos(angle)) * t.small.cap
                room = max(room, t.px(22) + min(across, inner / 3))
            }
        }
        val knob = inner - t.px(8) - room
        return if (name0.isEmpty()) knob else min(knob, min(wide, tall) / 2 - t.small.cap - t.px(7))
    }

    override fun paint(pen: Pen) {
        val t = theme
        val colors = t.colors
        val endless = options.endless
        val on = t.on(behind)
        val size = min(wide, tall)
        val thumb = t.metrics.thumb
        val width = if (endless) min(t.arcWidth(size), max(3f, t.px(12))) else t.arcWidth(size)
        val c = size / 2
        val radius = c - (if (t.tiny || endless) 0f else max(0f, (thumb - width) / 2)) - 1
        val color = t.tone(options.tone).color
        val at = drawn
        val (begins, ends) = lit(options.fill, options.fillFrom)
        pen.arcTrack(c, c, radius, width, ARC_START, ARC_SWEEP, begins, ends, color)
        val large = size >= t.px(230)
        if (travel.marks.isNotEmpty()) pen.marks(c, radius - width, large && !t.tiny)
        if (pickupWay != 0) pen.hand(c, radius - width / 2, width)
        val inside = if (endless) knob(radius - width) else 0f
        if (endless) {
            pen.knob(c, inside, place, behind)
        } else if (!t.tiny && isKnown) { // It would say where it is
            val angle = ARC_START + ARC_SWEEP * at.coerceIn(0f, 1f)
            val middle = radius - width / 2
            if (t.skin.thumb == Thumb.Bar || t.skin.thumb == Thumb.Square) { // A bar across the arc, whatever the angle
                val half = width / 2 + t.px(7)
                pen.line(
                    circleX(c, middle - half, angle),
                    circleY(c, middle - half, angle),
                    circleX(c, middle + half, angle),
                    circleY(c, middle + half, angle),
                    t.px(if (t.skin.oneBit) 18 else 10),
                    if (t.skin.surface == Surface.Glow) colors.focus else colors.background.on,
                    false,
                )
            } else {
                pen.thumb(circleX(c, middle, angle), circleY(c, middle, angle), thumb, color)
            }
        }
        // The number, with its label below and its icon above
        val inner = if (endless) 2 * (inside - if (t.tiny) 4f else t.px(14)) else 2 * (radius - width) * 0.8f
        val says = shownWords
        val first = if (!t.tiny && large) t.display else t.title
        // Words, and a knob, leave less room than a number has
        val tight = !t.tiny && (endless || this.says != null || travel.scaled)
        val face = if (tight) listOf(first, t.title, t.text).firstOrNull { it.width(says) <= inner } ?: t.small else first
        if (endless && name0.isEmpty() && !t.tiny && face.width(says) > inner) { // No room on such a small knob, but maybe between the ends of its ring
            val gap = radius * 1.3f
            if (t.small.width(says) <= gap) pen.text(t.small, says, Box(c - gap / 2, c + radius - t.small.cap - 1, gap, t.small.cap + 2), Align.Center, on.muted)
        } else if (!endless || t.tiny || t.small.width(says) <= inner) {
            pen.text(face, says, Box(c - inner / 2, c - face.cap, inner, 2 * face.cap), Align.Center, if (endless) on.knob.ink else colors.background.on)
        }
        if (name0.isNotEmpty()) {
            val small = if (large && !endless) t.text else t.small
            val gap = radius * if (t.tiny) 1.5f else 1.3f
            // Between the ends of the ring, where that of a knob has its place
            val place = if (endless) {
                Box(c - gap / 2, c + radius - small.cap - 1, gap, small.cap + 2)
            } else {
                Box(c - inner / 2, c + face.cap / 2 + if (t.tiny) 3f else t.px(18), inner, small.cap + 2)
            }
            pen.text(small, t.caps(name0), place, Align.Center, on.muted)
        }
        val icon = options.icon
        if (icon != null && large && (!endless || inside > face.cap / 2 + t.px(50) + t.icon(Size.Large) / 2)) {
            pen.icon(icon, c, c - face.cap / 2 - t.px(44), t.icon(Size.Large), on.marks[options.tone])
        }
    }

    private fun Pen.marks(c: Float, outer: Float, withWords: Boolean) {
        val t = theme
        val on = onMark
        val ink = t.on(behind)
        val out = outer - if (t.tiny) 1f else t.px(5)
        val end = out - if (t.tiny) 2f else t.px(10)
        for (one in travel.marks) {
            val angle = ARC_START + ARC_SWEEP * fraction(one.value ?: continue)
            val line = if (t.tiny) 1f else t.px(4)
            line(circleX(c, out, angle), circleY(c, out, angle), circleX(c, end, angle), circleY(c, end, angle), line, t.markColor(one == on, behind), false)
            if (!withWords || one.word.isEmpty()) continue
            val wide = min(t.small.width(one.word) + 1, outer * 0.6f)
            val turned = angle * PI.toFloat() / 180
            val away = end - t.px(6) - (abs(sin(turned)) * wide + abs(cos(turned)) * t.small.cap) / 2
            val place = Box(circleX(c, away, angle) - wide / 2, circleY(c, away, angle) - t.small.cap / 2, wide, t.small.cap)
            text(t.small, one.word, place, Align.Center, if (one == on) ink.text else ink.muted)
        }
    }

    // The control in the hand: a hollow dot on the way, and an arrow after it to where it has to go
    private fun Pen.hand(c: Float, middle: Float, width: Float) {
        val t = theme
        val up = pickupWay
        val there = ARC_START + ARC_SWEEP * fraction(control?.at ?: return)
        val dot = if (t.tiny) 2f else max(t.px(9), width / 2 + t.px(4))
        val thin = if (t.tiny) 1f else max(1f, t.px(3))
        val ink = t.markColor(false, behind)
        disc(circleX(c, middle, there), circleY(c, middle, there), dot, behind)
        circle(circleX(c, middle, there), circleY(c, middle, there), dot, thin, ink)
        val turn = 180 / PI.toFloat() / max(1f, middle) * up
        val tip = there + turn * dot * 2.8f
        val back = there + turn * dot * 1.9f
        for (side in listOf(-1, 1)) {
            val beside = middle + side * dot * 0.8f
            line(circleX(c, middle, tip), circleY(c, middle, tip), circleX(c, beside, back), circleY(c, beside, back), thin, ink)
        }
    }

    // For each step as far as the ring goes for one, also where there is no further, or a mark holds it: that is what the hand did
    override fun turned(steps: Int) {
        if (options.endless) turnedTo = Orientation.around(turnedTo + steps * ARC_SWEEP / max(1, travel.count))
        super.turned(steps)
    }

    override val letsThrough: Boolean get() = options.letsThrough

    // Its ring, all the way around: the gap below belongs to it, as a finger that goes along it does. An endless one is a knob, and so all of its circle
    override fun drawn(density: Float): Path {
        val middle = min(wide, tall) / 2
        fun around(radius: Float) = Box(middle - radius, middle - radius, 2 * radius, 2 * radius).pixels(density)
        return Path().apply {
            fillType = PathFillType.EvenOdd
            addOval(around(middle))
            if (!options.endless) addOval(around(middle * RING))
        }
    }

    // How far on the way a place is. Null in the middle, and far outside
    private fun at(x: Float, y: Float): Float? {
        val middle = min(wide, tall) / 2
        val dx = x - middle
        val dy = y - middle
        val away = sqrt(dx * dx + dy * dy)
        return if (away < middle * RING || away > middle * 1.12f) null else alongArc(dx, dy)
    }

    override fun touch(touch: Touch): Boolean {
        if (touch.phase != Touch.Phase.Drag) {
            from = null
            if (sprung && held && touch.phase != Touch.Phase.Down) stage?.letGo()
            return false
        }
        if (options.endless) return turn(touch)
        // It started in the middle: that may be a scroll
        if (at(touch.x - touch.dx, touch.y - touch.dy) == null) return false
        if (!takeDial()) return true
        // Not across the gap from one end to the other
        at(touch.x, touch.y)?.let {
            if (isKnown && abs(it - fraction(value)) >= 0.5f) return@let
            fingerHas()
            point(it, false)
        }
        return true
    }

    // It turns with the finger, from wherever the value is
    private fun turn(touch: Touch): Boolean {
        val middle = min(wide, tall) / 2
        fun angle(x: Float, y: Float) = degrees(x - middle, y - middle)
        val before = from ?: run {
            val x = touch.x - touch.dx - middle
            val y = touch.y - touch.dy - middle
            val away = x * x + y * y
            if (away < middle * middle / 16 || away > middle * middle * 1.25f) return false // Too near to its middle to turn it, or beside it
            if (!takeDial()) return true
            along = fraction(value)
            then = value
            angle(touch.x - touch.dx, touch.y - touch.dy)
        }
        val by = Orientation.turn(before, angle(touch.x, touch.y))
        if (then != value) along = fraction(value) // The app said another one meanwhile
        from = before + by
        turnedTo = Orientation.around(turnedTo + by)
        if (!isKnown) return true // As with turns: there is nothing to go on from
        along = (along + by / ARC_SWEEP).coerceIn(0f, 1f)
        fingerHas()
        point(along, false)
        then = value
        return true
    }

    // A tap holds nothing for long enough to move a spring, and an endless one has no place to tap
    override fun tapped(x: Float, y: Float): Unit = reach(0) {
        if (!options.endless && !sprung) at(x, y)?.let { point(it, true) }
    }

    private companion object {
        // From where on it is a ring to a finger, of half of how wide it is
        const val RING = 0.68f
    }
}

// It has a notch, as only that shows that it was turned
internal fun Pen.knob(c: Float, radius: Float, place: Float, behind: Color) {
    val t = theme
    val look = t.on(behind).knob
    disc(c, c, radius, look.line)
    disc(c, c, radius - if (t.tiny) 1f else max(1f, t.px(2)), look.fill)
    val out = radius - if (t.tiny) 2f else t.px(4)
    val end = out - if (t.tiny) 2f else t.px(8)
    val line = if (t.tiny) 1f else t.px(5)
    line(circleX(c, out, place), circleY(c, out, place), circleX(c, end, place), circleY(c, end, place), line, look.ink)
}

// --- Number -----------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxNumber] after it was made. */
@Stable
public class ArxNumberState(value: Float? = 0f) : RangedState<ArxNumberOptions>(ArxNumberOptions(), value), ArxValueState, ArxReads {
    /** Whether somebody knows the value. */
    public val known: Boolean get() = isKnown

    /** Nobody knows the value any more. Doesn't call back. */
    public fun setUnknown(): Unit = forget()

    /** That nobody knows the value. Otherwise nothing, as the system says the value itself. */
    override val reads: String get() = pickupWords

    override val name: String get() = "number"
    override val wantedId: String get() = options.id
    override val width: Width get() = options.width
    override val unit: String get() = options.unit

    override fun labelOf(options: ArxNumberOptions): String = options.label

    override fun told(value: Float) {
        options.onChange?.invoke(value)
    }

    override fun valueOf(options: ArxNumberOptions): Float? = options.value

    override fun accept(last: ArxNumberOptions?, now: ArxNumberOptions): Unit = span(now.min, now.max, now.step)

    private val middle: Float
        get() {
            val marks = if (theme.tiny) 0f else travel.marks.maxOfOrNull { theme.small.width(it.word) } ?: 0f
            return max(theme.title.width(widest), marks) + if (theme.tiny) 6f else theme.px(32)
        }

    override fun measure(width: Float?): Extent {
        val t = theme
        val tall = t.control(Size.Medium)
        val words = if (label.isEmpty()) 0f else t.text.width(label) + 2 * t.metrics.gap
        return Extent(width ?: min(2 * tall + middle + words, t.metrics.column.value), tall)
    }

    override fun stopRadius(stop: Int): Float = theme.controlRadius(tall)

    // The minus, the number and the plus
    private val box: Box get() = if (label.isEmpty()) bounds else Box(wide - 2 * tall - middle, 0f, 2 * tall + middle, tall)

    override fun paint(pen: Pen) {
        val t = theme
        val colors = t.colors
        val one = t.skin.oneBit
        val box = box
        if (label.isNotEmpty()) {
            val left = if (t.tiny) 0f else t.px(4)
            pen.text(t.text, label, Box(left, 0f, box.x - t.metrics.gap - left, tall), Align.Left, colors.background.on)
        }
        val look = controlLook(t, if (one) Variant.Outline else Variant.Soft, Tone.Neutral, Now(), behind).copy(deep = false)
        pen.box(box, t.controlRadius(tall), look)
        val ground = if (look.filled) look.fill else behind
        fun sign(icon: Icon, x: Float, possible: Boolean) {
            val ink = if (possible) t.on(ground).words.primary else t.on(behind).noFurther
            pen.icon(icon, x, box.cy, t.icon(Size.Small), ink, 1.4f)
        }
        sign(Icons.minus, box.x + tall / 2, known && value > min)
        sign(Icons.plus, box.right - tall / 2, known && value < max)
        val room = Box(box.x + tall, box.y, box.w - 2 * tall, tall)
        val up = if (travel.marks.isEmpty() || t.tiny) 0f else t.px(8)
        pen.text(t.title, shownWords, room.copy(y = room.y - up), Align.Center, look.ink)
        // On a mark it has the word of that below the number, or a line
        val on = onMark ?: return
        if (t.tiny || on.word.isEmpty()) {
            val wide = if (t.tiny) 7f else t.px(20)
            val high = if (t.tiny) 1f else max(1f, t.px(4))
            pen.rect(Box(box.cx - wide / 2, if (t.tiny) box.bottom - 2 else box.cy + t.px(16), wide, high), 0f, t.markColor(true, ground))
        } else {
            pen.text(t.small, on.word, Box(room.x, box.cy + t.px(11), room.w, t.small.cap), Align.Center, if (one) look.ink else t.on(ground).words.primary)
        }
    }

    override fun tapped(x: Float, y: Float): Unit = reach(0) {
        val box = box
        when {
            x >= box.right - tall -> nudge(1)
            x >= box.x && x < box.x + tall -> nudge(-1)
        }
    }
}

// --- Rating -----------------------------------------------------------------------------------------------------------

/** What an [ArxRating] is made from. */
@Immutable
public data class ArxRatingOptions(
    /** What is rated, for others. It isn't drawn. */
    val label: String = "",
    /** Its id for others. Made from the label if left out, or `rating` without one. */
    val id: String = "",
    /** How many are lit. */
    val value: Int = 0,
    /** How many there are. */
    val max: Int = 5,
    /** Drawn for each. A star if left out. */
    val icon: Icon? = null,
    /** Called when a person set another value. */
    val onChange: ((Int) -> Unit)? = null,
    override val changed: Boolean = false,
    override val now: String = "",
) : ArxValueOptions

/** What an app can do with an [ArxRating] after it was made. */
@Stable
public class ArxRatingState(value: Int = 0) : RangedState<ArxRatingOptions>(ArxRatingOptions(), value.toFloat()), ArxValueState {
    override val name: String get() = "rating"
    override val wantedId: String get() = options.id.ifEmpty { if (label.isEmpty()) "rating" else "" }

    override val ownName: String get() = label.ifEmpty { word(Word.Rating) }

    override fun labelOf(options: ArxRatingOptions): String = options.label

    override fun told(value: Float) {
        options.onChange?.takeUnless { isGone }?.invoke(value.toInt())
    }

    override fun valueOf(options: ArxRatingOptions): Float = options.value.toFloat()

    override fun accept(last: ArxRatingOptions?, now: ArxRatingOptions): Unit = span(0f, now.max.toFloat(), 1f)

    override fun measure(width: Float?): Extent {
        val each = theme.px(Sizes.ratingStar)
        return Extent(each * max, each)
    }

    override fun voice(): Voice = voiceOf(describe().single()).copy(state = "${value.toInt()} / ${max.toInt()}")

    override fun paint(pen: Pen) {
        val t = theme
        val each = tall
        val icon = options.icon ?: Icons.star
        for (i in 0 until max.toInt()) {
            val lit = i < value
            val cx = i * each + each / 2
            val size = each * 0.8f
            val color = if (lit) {
                t.on(behind).marks.primary
            } else {
                t.on(behind).outlineFaint
            }
            // Filled by smaller ones inside
            if (lit) for (inner in listOf(0.75f, 0.5f, 0.25f)) pen.icon(icon, cx, each / 2, size * inner, color, 2.4f)
            pen.icon(icon, cx, each / 2, size, color, if (t.tiny) 1f else 1.2f)
        }
    }

    override fun tapped(x: Float, y: Float) {
        val there = (x / max(1f, tall)).toInt() + 1f
        reach(0) { put(if (there == value) there - 1 else there, false) } // The same star again takes it away
    }
}

/**
 * A few stars to give, from none to all. [ArxRatingOptions] says what each option does. What is given as [value] is
 * so: if the app doesn't take over a change that it is told, that is undone.
 */
@Composable
public fun ArxRating(
    value: Int,
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    max: Int = 5,
    icon: Icon? = null,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    state: ArxRatingState = remember { ArxRatingState() },
    onChange: ((Int) -> Unit)? = null,
) {
    val options = ArxRatingOptions(label, id, value, max, icon, onChange, changed, now)
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning))
}

/**
 * The same with a value of its own. The [state] has it, knows where it starts, and keeps it when the activity is made
 * again.
 */
@Composable
public fun ArxRating(
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    max: Int = 5,
    icon: Icon? = null,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    state: ArxRatingState = rememberArxRatingState(),
    onChange: ((Int) -> Unit)? = null,
) {
    val options = ArxRatingOptions(label = label, id = id, max = max, icon = icon, onChange = onChange, changed = changed, now = now)
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Own)
}

/** The state of an [ArxRating] that has a value of its own. It is kept when the activity is made again. */
@Composable
public fun rememberArxRatingState(value: Int = 0): ArxRatingState =
    rememberState({ ArxRatingState() }) { ArxRatingState(value) }

// --- Progress ---------------------------------------------------------------------------------------------------------

private fun percent(value: Float) = "${(value * 100).roundToInt()}%"

private fun Component.shownAs(label: String, value: Float, state: String) =
    Voice(label.ifEmpty { word(Word.Progress) }, state = state, range = Affordance("", kind = Kind.Range, value = value, max = 1f, step = 0f))

/** What an [ArxProgress] is made from. */
@Immutable
public data class ArxProgressOptions(
    /** Drawn above the bar, with the percentage. */
    val label: String = "",
    /** From 0 to 1. */
    val value: Float = 0f,
    /** The colour of the bar. */
    val tone: Tone = Tone.Primary,
    /** How wide it is. */
    val width: Width = Width.Fill,
)

/** What an app can do with an [ArxProgress] after it was made. */
@Stable
public class ArxProgressState : ComponentState<ArxProgressOptions>(ArxProgressOptions()), ArxReads {
    private var at by mutableFloatStateOf(0f)
    private val way = Tween(this, 0f)

    /** The value. */
    public val value: Float get() = at

    override val name: String get() = "progress"
    override val width: Width get() = options.width

    override fun labelOf(options: ArxProgressOptions): String = options.label

    override fun accept(last: ArxProgressOptions?, now: ArxProgressOptions) {
        if (last?.value != now.value) set(now.value)
        if (last == null) way.jump(at)
    }

    /** Goes to another value, kept between 0 and 1. */
    public fun set(value: Float) {
        if (value.isNaN()) return
        at = value.coerceIn(0f, 1f)
        way.go(at, theme.normal)
    }

    override fun voice(): Voice = shownAs(label, at, percent(at))

    /** What it is of and how far that is, in words. */
    override val reads: String get() = word(Word.LabelAndValue, label.ifEmpty { word(Word.Progress) }, percent(at))

    private val head: Float get() = if (label.isEmpty()) 0f else theme.headHeight

    override fun measure(width: Float?): Extent =
        Extent(width ?: theme.metrics.column.value, head + theme.trackWidth + if (theme.tiny) 1f else theme.px(6))

    override fun paint(pen: Pen) {
        val t = theme
        if (head > 0) pen.sliderHead(label, percent(at), wide, false, if (t.tiny) 0f else t.px(2))
        val box = Box(0f, head + (tall - head - t.trackWidth) / 2, wide, t.trackWidth)
        pen.track(box, 0f, way.now, t.tone(options.tone).color)
    }
}

/** A bar that shows how far along something is. [ArxProgressOptions] says what each option does. */
@Composable
public fun ArxProgress(
    value: Float,
    modifier: Modifier = Modifier,
    label: String = "",
    tone: Tone = Tone.Primary,
    width: Width = Width.Fill,
    state: ArxProgressState = remember { ArxProgressState() },
) {
    Place(state, ArxProgressOptions(label, value, tone, width), modifier)
}

/** What an [ArxProgressRing] is made from. */
@Immutable
public data class ArxProgressRingOptions(
    /** From 0 to 1. */
    val value: Float = 0f,
    /** In the middle. The percentage if left out. */
    val text: String = "",
    /** The colour of the ring. */
    val tone: Tone = Tone.Primary,
    /** How wide and high it is. 0 is 140 on a screen of 466, and as much smaller as the screen is. */
    val size: Dp = 0.dp,
)

/** What an app can do with an [ArxProgressRing] after it was made. */
@Stable
public class ArxProgressRingState : ComponentState<ArxProgressRingOptions>(ArxProgressRingOptions()), ArxReads {
    private var at by mutableFloatStateOf(0f)
    private var words by mutableStateOf("")
    private val way = Tween(this, 0f)

    /** The value. */
    public val value: Float get() = at

    override val name: String get() = "progress_ring"

    override fun accept(last: ArxProgressRingOptions?, now: ArxProgressRingOptions) {
        if (last?.value != now.value) set(now.value)
        if (last == null) way.jump(at)
        if (last?.text != now.text) words = now.text
    }

    /** Goes to another value, kept between 0 and 1. */
    public fun set(value: Float) {
        if (value.isNaN()) return
        at = value.coerceIn(0f, 1f)
        way.go(at, theme.normal)
    }

    /** Changes the words in the middle. Empty shows the percentage. */
    public fun setText(text: String) {
        words = text
    }

    override fun voice(): Voice = shownAs("", at, words.ifEmpty { percent(at) })

    /** What is in its middle, or how far it is, in words. */
    override val reads: String get() = word(Word.LabelAndValue, word(Word.Progress), words.ifEmpty { percent(at) })

    override fun measure(width: Float?): Extent {
        val size = if (options.size > 0.dp) options.size.value else if (theme.tiny) 40f else theme.px(140)
        return Extent(size, size)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val width = t.arcWidth(wide)
        val middle = wide / 2
        pen.arcTrack(middle, middle, middle - 1, width, 0f, 360f, 0f, way.now, t.tone(options.tone).color)
        val text = words.ifEmpty { percent(at) }
        val inner = (wide - 2 * width) * 0.9f
        val face = if (t.tiny || t.title.width(text) > inner) t.small else t.title
        pen.text(face, text, Box(middle - inner / 2, 0f, inner, wide), Align.Center, t.colors.background.on)
    }
}

/** A ring that shows how far along something is, with words in it. [ArxProgressRingOptions] says what each option does. */
@Composable
public fun ArxProgressRing(
    value: Float,
    modifier: Modifier = Modifier,
    text: String = "",
    tone: Tone = Tone.Primary,
    size: Dp = 0.dp,
    state: ArxProgressRingState = remember { ArxProgressRingState() },
) {
    Place(state, ArxProgressRingOptions(value, text, tone, size), modifier)
}

// --- Gauge ------------------------------------------------------------------------------------------------------------

/** A colour along the scale of an [ArxGauge]. It goes from the end of the one before it up to [to]. */
@Immutable
public data class Band(val to: Float, val tone: Tone)

/** What an [ArxGauge] is made from. */
@Immutable
public data class ArxGaugeOptions(
    /** Drawn at the bottom. */
    val label: String = "",
    /** What was measured. */
    val value: Float = 0f,
    /** Where the scale starts. */
    val min: Float = 0f,
    /** Where the scale ends. */
    val max: Float = 100f,
    /** Only says how many digits after the point are shown. */
    val step: Float = 1f,
    /** Written after the value. */
    val unit: String = "",
    /** Colours along the scale, in order. */
    val bands: List<Band> = emptyList(),
    /** How wide and high it is. 0 is 300 on a screen of 466, and as much smaller as the screen is. */
    val size: Dp = 0.dp,
)

/** What an app can do with an [ArxGauge] after it was made. */
@Stable
public class ArxGaugeState : ComponentState<ArxGaugeOptions>(ArxGaugeOptions()), ArxReads {
    private var at by mutableFloatStateOf(0f)
    private val way = Tween(this, 0f)

    override val name: String get() = "gauge"

    override fun meant(options: ArxGaugeOptions): ArxGaugeOptions = options.run { copy(min = min.or(0f), max = max.or(100f), step = step.or(1f), bands = bands.filterNot { it.to.isNaN() }) }

    override fun labelOf(options: ArxGaugeOptions): String = options.label

    override fun accept(last: ArxGaugeOptions?, now: ArxGaugeOptions) {
        if (last?.value != now.value) set(now.value)
        if (last == null) way.jump(at)
    }

    /** Goes to another value. */
    public fun set(value: Float) {
        if (!value.isFinite()) return
        at = value
        way.go(value.coerceIn(options.min, max(options.min, options.max)), theme.slow)
    }

    /** What was measured, in words. */
    override val reads: String
        get() = numberText(at, options.step, options.unit).let { if (label.isEmpty()) it else word(Word.LabelAndValue, label, it) }

    override fun voice(): Voice = Voice(
        label,
        state = numberText(at, options.step, options.unit),
        range = Affordance(
            "",
            kind = Kind.Range,
            value = at.coerceIn(options.min, max(options.min, options.max)),
            min = options.min,
            max = options.max,
            step = 0f,
        ),
    )

    override fun measure(width: Float?): Extent {
        val size = if (options.size > 0.dp) options.size.value else if (theme.tiny) 60f else theme.px(300)
        return Extent(size, size)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val colors = t.colors
        val size = wide
        val c = size / 2
        val radius = c - 1
        val width = max(2f, t.arcWidth(size) * 2 / 3)
        val span = max(options.max - options.min, 0.0001f)
        val one = t.skin.oneBit
        fun angle(value: Float) = ARC_START + ARC_SWEEP * ((value - options.min) / span).coerceIn(0f, 1f)
        if (options.bands.isEmpty() || one) {
            val thin = if (one) max(1f, width / 3) else width
            pen.arc(c, c, radius, thin, ARC_START, ARC_START + ARC_SWEEP, t.on(behind).outlineFaint, false)
        }
        var from = options.min
        for (band in options.bands) {
            val start = angle(from) + if (from > options.min) 2 else 0
            if (!one) pen.arc(c, c, radius, width, start, angle(band.to), t.tone(band.tone).color, false)
            from = band.to
        }
        val marks = if (t.tiny) 6 else 10
        for (i in 0..marks) {
            val a = ARC_START + ARC_SWEEP * i / marks
            val outer = radius - width - if (t.tiny) 1f else t.px(6)
            val inner = outer - t.px(if (i % 5 != 0) 8 else 16)
            val thick = if (t.tiny) 1f else t.px(if (i % 5 != 0) 2 else 4)
            val ink = t.on(behind).marks.neutral
            pen.line(circleX(c, outer, a), circleY(c, outer, a), circleX(c, inner, a), circleY(c, inner, a), thick, ink, false)
        }
        val a = angle(way.now)
        val tip = radius - width - t.px(14)
        val hub = if (t.tiny) 3f else t.px(12)
        val needle = if (one) Color.White else t.on(behind).marks.primary
        val back = -hub * 1.8f
        pen.line(circleX(c, back, a), circleY(c, back, a), circleX(c, tip, a), circleY(c, tip, a), if (t.tiny) 1f else t.px(6), needle)
        pen.disc(c, c, hub, needle)
        pen.disc(c, c, hub / 2, colors.background.color)
        val face = if (t.tiny) t.small else t.title
        val room = size * 0.6f
        val low = if (t.tiny) size - 2 * face.cap else size * 0.74f
        val words = numberText(at, options.step, options.unit)
        pen.text(face, words, Box(c - room / 2, low, room, face.cap), Align.Center, colors.background.on)
        if (label.isNotEmpty() && !t.tiny) {
            val box = Box(c - room / 2, low + face.cap + t.px(12), room, t.small.cap)
            pen.text(t.small, t.caps(label), box, Align.Center, t.on(behind).muted)
        }
    }
}

/** A measurement on a scale, with a needle. [ArxGaugeOptions] says what each option does. */
@Composable
public fun ArxGauge(
    value: Float,
    modifier: Modifier = Modifier,
    label: String = "",
    min: Float = 0f,
    max: Float = 100f,
    step: Float = 1f,
    unit: String = "",
    bands: List<Band> = emptyList(),
    size: Dp = 0.dp,
    state: ArxGaugeState = remember { ArxGaugeState() },
) {
    Place(state, ArxGaugeOptions(label, value, min, max, step, unit, bands, size), modifier)
}

// --- Moving -----------------------------------------------------------------------------------------------------------

/** What an [ArxSpinner] is made from. */
@Immutable
public data class ArxSpinnerOptions(
    /** How large it is. */
    val size: Size = Size.Medium,
)

/** Holds an [ArxSpinner]. There is nothing to do with it but to hide it. */
@Stable
public class ArxSpinnerState : ComponentState<ArxSpinnerOptions>(ArxSpinnerOptions()) {
    internal var turn by mutableFloatStateOf(0f)

    override val name: String get() = "spinner"

    @Composable
    override fun Present(
        options: ArxSpinnerOptions,
        modifier: Modifier,
        reach: Reach,
        values: Values,
        content: (@Composable () -> Unit)?,
    ) {
        super.Present(options, modifier, reach, values, content)
        Spin(LocalStage.current.theme.normal > 0, 1000) { turn = it }
    }

    // A bar without a value is how a screen reader says that something is being done
    override fun voice(): Voice = Voice(word(Word.Loading), range = BUSY)

    override fun measure(width: Float?): Extent {
        val size = theme.icon(options.size) * 1.25f
        return Extent(size, size)
    }

    override fun paint(pen: Pen) {
        pen.spinner(wide / 2, tall / 2, wide / 2 - 1, theme.on(behind).marks.primary, turn)
    }
}

internal val BUSY = Affordance("", kind = Kind.Range, value = Float.NaN)

/** Turns while something is being done. */
@Composable
public fun ArxSpinner(
    modifier: Modifier = Modifier,
    size: Size = Size.Medium,
    state: ArxSpinnerState = remember { ArxSpinnerState() },
) {
    state.Present(ArxSpinnerOptions(size), modifier, Reach(), Values.Said, null)
}

/** What is still loading, for an [ArxSkeleton]. */
public enum class ArxSkeletonShape { Line, Circle, Box }

/** What an [ArxSkeleton] is made from. */
@Immutable
public data class ArxSkeletonOptions(
    /** What will be there. */
    val shape: ArxSkeletonShape,
    /** How wide it is. A circle is as wide as it is high, whatever this says. */
    val width: Width = Width.Fill,
    /** How high it is. 0 is what fits the shape. */
    val height: Dp = 0.dp,
)

/** Holds an [ArxSkeleton]. There is nothing to do with it but to hide it. */
@Stable
public class ArxSkeletonState : ComponentState<ArxSkeletonOptions>(ArxSkeletonOptions(ArxSkeletonShape.Line)) {
    internal var phase by mutableFloatStateOf(0f)

    override val name: String get() = "skeleton"

    @Composable
    override fun Present(
        options: ArxSkeletonOptions,
        modifier: Modifier,
        reach: Reach,
        values: Values,
        content: (@Composable () -> Unit)?,
    ) {
        super.Present(options, modifier, reach, values, content)
        val theme = LocalStage.current.theme
        Spin(theme.normal > 0 && !theme.skin.oneBit, 1920) { phase = it }
    }
    override val width: Width get() = options.width

    override fun measure(width: Float?): Extent {
        val t = theme
        val tall = when {
            options.height > 0.dp -> options.height.value
            options.shape == ArxSkeletonShape.Line -> t.text.cap + if (t.tiny) 0f else t.px(4)
            else -> t.control(Size.Large)
        }
        return Extent(if (options.shape == ArxSkeletonShape.Circle || width == null) tall else width, tall)
    }

    override fun voice(): Voice = Voice(word(Word.Loading), range = BUSY)

    override fun paint(pen: Pen) {
        val t = theme
        val circle = options.shape == ArxSkeletonShape.Circle
        if (t.skin.oneBit) {
            pen.frame(bounds, if (circle) CIRCLE else 0f, Color.White, t.line)
            pen.veil(bounds)
            return
        }
        val radius = when (options.shape) {
            ArxSkeletonShape.Circle -> CIRCLE
            ArxSkeletonShape.Line -> t.controlRadius(tall)
            ArxSkeletonShape.Box -> t.cardRadius
        }
        // Breathes, all at the same time
        val swell = 1 - abs(1 - 2 * phase)
        pen.rect(bounds, radius, t.skin.anywhere.run { skeletonFrom.toward(skeletonTo, swell) })
    }
}

/** Holds the place of what is still loading. [ArxSkeletonOptions] says what each option does. */
@Composable
public fun ArxSkeleton(
    shape: ArxSkeletonShape,
    modifier: Modifier = Modifier,
    width: Width = Width.Fill,
    height: Dp = 0.dp,
    state: ArxSkeletonState = remember { ArxSkeletonState() },
) {
    state.Present(ArxSkeletonOptions(shape, width, height), modifier, Reach(), Values.Said, null)
}

// --- Stat -------------------------------------------------------------------------------------------------------------

/** Which way a value went, as an arrow. */
public enum class Trend { None, Up, Down }

/** What an [ArxStat] is made from. */
@Immutable
public data class ArxStatOptions(
    /** Its name, above the value. */
    val label: String = "",
    /** The value, as text. */
    val value: String = "",
    /** Written smaller after the value. */
    val unit: String = "",
    /** Drawn below, such as "+4%". */
    val change: String = "",
    /** The colour of the change. */
    val changeTone: Tone = Tone.Success,
    /** Drawn before the name. */
    val icon: Icon? = null,
    /** How wide it is. */
    val width: Width = Width.Natural,
    /** An arrow before the change, so that its colour isn't all that says which way it went. */
    val trend: Trend = Trend.None,
)

/** What an app can do with an [ArxStat] after it was made. */
@Stable
public class ArxStatState : ComponentState<ArxStatOptions>(ArxStatOptions()), ArxReads {
    private var shown by mutableStateOf(ArxStatOptions())

    override val name: String get() = "stat"
    override val width: Width get() = options.width

    override fun labelOf(options: ArxStatOptions): String = options.label

    override fun accept(last: ArxStatOptions?, now: ArxStatOptions) {
        shown = now
    }

    /** Changes the value, and what it says about the change. */
    public fun set(value: String, change: String = "", changeTone: Tone = Tone.Success) {
        shown = shown.copy(value = value, change = change, changeTone = changeTone)
    }

    /** Changes the arrow, or takes it away. */
    public fun setTrend(trend: Trend) {
        shown = shown.copy(trend = trend)
    }

    override val reads: String
        get() {
            val change = when {
                shown.change.isEmpty() || shown.trend == Trend.None -> shown.change
                else -> word(if (shown.trend == Trend.Up) Word.UpBy else Word.DownBy, shown.change)
            }
            return joined(label, if (shown.value.isEmpty()) "" else shown.value + unitAfter(shown.unit), change)
        }

    override fun voice(): Voice = Voice(reads)

    private val arrow: Float get() = if (shown.trend == Trend.None || shown.change.isEmpty()) 0f else theme.icon(Size.Small) * 0.9f

    private val face: Face get() = if (theme.tiny) theme.title else theme.display
    private val gap: Float get() = if (theme.tiny) 3f else theme.px(14)

    override fun measure(width: Float?): Extent {
        val t = theme
        val top = t.small.width(t.caps(label)) + if (shown.icon != null) t.icon(Size.Small) + gap else 0f
        val middle = face.width(shown.value) + if (shown.unit.isEmpty()) 0f else t.text.width(shown.unit) + gap / 2
        val natural = min(max(max(top, middle), t.small.width(shown.change) + arrow) + 2, t.metrics.column.value)
        val below = if (shown.change.isEmpty()) 0f else t.small.cap + gap
        return Extent(width ?: natural, t.small.cap + gap + face.cap + t.px(6) + below)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val quiet = t.on(behind).muted
        val name = t.caps(label)
        val size = t.icon(Size.Small)
        val icon = if (shown.icon != null) size + gap / 2 else 0f
        val left = max(0f, (wide - icon - t.small.width(name)) / 2)
        shown.icon?.let { pen.icon(it, left + size / 2, t.small.cap / 2 + 1, size, quiet) }
        pen.text(t.small, name, Box(left + icon, 1f, wide - left - icon, t.small.cap), Align.Left, quiet)
        val top = t.small.cap + gap + 1
        val number = face.width(shown.value)
        val unit = if (shown.unit.isEmpty()) 0f else t.text.width(shown.unit) + gap / 2
        val start = max(0f, (wide - number - unit) / 2)
        pen.text(face, shown.value, Box(start, top, wide - unit, face.cap), Align.Left, t.colors.background.on)
        // On the same baseline
        val low = Box(start + number + gap / 2, top + face.cap - t.text.cap, unit, t.text.cap)
        pen.text(t.text, shown.unit, low, Align.Left, quiet)
        if (shown.change.isEmpty()) return
        val ink = t.on(behind).words[shown.changeTone]
        val low0 = top + face.cap + gap
        val words = min(t.small.width(shown.change) + 1, wide - arrow)
        val from = (wide - words - arrow) / 2
        if (arrow > 0) {
            val way = if (shown.trend == Trend.Up) Icons.chevronUp else Icons.chevronDown
            pen.icon(way, from + arrow / 2 - t.px(2), low0 + t.small.cap / 2, arrow, ink, 1.3f)
        }
        pen.text(t.small, shown.change, Box(from + arrow, low0, words, t.small.cap), Align.Left, ink)
    }
}

/** One large value with its name, and how it changed. [ArxStatOptions] says what each option does. */
@Composable
public fun ArxStat(
    label: String,
    value: String,
    modifier: Modifier = Modifier,
    unit: String = "",
    change: String = "",
    changeTone: Tone = Tone.Success,
    icon: Icon? = null,
    width: Width = Width.Natural,
    trend: Trend = Trend.None,
    state: ArxStatState = remember { ArxStatState() },
) {
    Place(state, ArxStatOptions(label, value, unit, change, changeTone, icon, width, trend), modifier)
}

// --- Sparkline --------------------------------------------------------------------------------------------------------

/** What an [ArxSparkline] is made from. */
@Immutable
public data class ArxSparklineOptions(
    /**
     * The values, the oldest first. Null, or what isn't a number, is a hole: nobody knew it then. No line goes through one, and a value alone between two is a
     * dot. With only holes nothing is drawn.
     */
    val values: List<Float?> = emptyList(),
    /** Draws bars in place of a line. */
    val bars: Boolean = false,
    /** Its colour. */
    val tone: Tone = Tone.Primary,
    /** How wide it is. */
    val width: Width = Width.Fill,
    /** How high it is. 0 is 84 on a screen of 466, and as much smaller as the screen is. */
    val height: Dp = 0.dp,
    /** What it is called for who doesn't see it. It isn't drawn. */
    val label: String = "",
    /** The index of the value with the mark. -1 is the last. */
    val marked: Int = -1,
    /** How exact its values are said. */
    val step: Float = 1f,
    /** Said after a value. */
    val unit: String = "",
    /**
     * The values' own smallest step, such as 0.1 for 21.5, as whoever measures says it. The line then never spans less than ten of these, around the middle of
     * what is known, so what hardly changes looks so. Null: it goes from the lowest value to the highest one, as nothing is guessed from the values. Bars stand on 0,
     * so it is their upper end that goes further.
     */
    val leastStep: Float? = null,
)

/** What an app can do with an [ArxSparkline] after it was made. */
@Stable
public class ArxSparklineState : ComponentState<ArxSparklineOptions>(ArxSparklineOptions()), ArxReads {
    private var values by mutableStateOf(emptyList<Float?>())
    private var at by mutableIntStateOf(-1)

    override val name: String get() = "sparkline"
    override val width: Width get() = options.width

    override fun accept(last: ArxSparklineOptions?, now: ArxSparklineOptions) {
        if (last?.values != now.values) values = now.values
        if (last?.marked != now.marked) mark(now.marked)
    }

    override fun meant(options: ArxSparklineOptions): ArxSparklineOptions = options.run { copy(step = step.or(1f)) }

    override fun labelOf(options: ArxSparklineOptions): String = options.label

    /** Marks another value, or the last with -1. */
    public fun mark(index: Int) {
        at = index
    }

    override val reads: String get() = summaryOf(label, values, options.step, options.unit)

    override fun voice(): Voice = Voice(reads, Part.Image)

    /** Changes all values. */
    public fun set(values: List<Float?>) {
        this.values = values.toList()
    }

    /** Adds a value at the end, or a hole, and drops the oldest one. */
    public fun push(value: Float?) {
        values = values.drop(1) + value
    }

    override fun measure(width: Float?): Extent {
        val tall = if (options.height > 0.dp) options.height.value else if (theme.tiny) 20f else theme.px(84)
        return Extent(width ?: theme.px(160), tall)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val all = values
        val color = t.on(behind).marks[options.tone]
        val marked = if (at in all.indices) at else all.lastIndex
        if (!options.bars) return pen.line(all, options.leastStep, marked, bounds, color, behind)
        val known = Series.summaryOf(all)
        val box = bounds
        val least = min(0f, known.low)
        val span = maxOf(known.high - least, (options.leastStep.orUnknown() ?: 0f) * Series.LEAST_STEPS, 0.0001f)
        val gap = max(1f, box.w / max(1, all.size) / 4)
        all.forEachIndexed { i, value ->
            val high = ((value.orUnknown() ?: return@forEachIndexed) - least) / span * box.h
            val top = min(box.bottom - high, box.bottom - 2)
            val bar = Box(box.x + box.w * i / all.size, top, box.w / all.size - gap, box.bottom - top)
            val last = i == marked
            if (t.skin.oneBit && !last) {
                pen.frame(bar, 0f, color, 1f)
            } else {
                pen.rect(bar, min(t.controlRadius(bar.w), t.px(6)), if (last) color else t.on(behind).pastBars[options.tone])
            }
        }
    }
}

// Values as a line from one side of the box to the other, without a scale. Nothing is drawn where nobody knew one. `marked` has the mark
private fun Pen.line(values: List<Float?>, leastStep: Float?, marked: Int, within: Box, color: Color, behind: Color) {
    val t = theme
    val span = Series.spanOf(values, leastStep) ?: return
    val thick = if (t.tiny) 1f else t.px(4)
    val dot = if (t.tiny) 1f else t.px(7)
    val box = within.inset(dot + 1)
    fun x(i: Int) = if (values.size < 2) box.cx else box.x + box.w * i / values.lastIndex
    fun y(value: Float) = box.bottom - (value - span.low) / max(span.high - span.low, 0.0001f) * box.h
    for (piece in Series.piecesOf(values)) {
        val way = piece.map { x(it) to y(values[it] ?: 0f) }
        if (way.size > 1) way(way, thick, color) else disc(way[0].first, way[0].second, max(1f, thick * 0.75f), color)
    }
    val here = y(values.getOrNull(marked).orUnknown() ?: return)
    disc(x(marked), here, dot, color)
    if (!t.tiny) disc(x(marked), here, dot / 2, behind)
}

/** A few values over time without a scale, one of them marked. [ArxSparklineOptions] says what each option does. */
@Composable
public fun ArxSparkline(
    values: List<Float?>,
    modifier: Modifier = Modifier,
    bars: Boolean = false,
    tone: Tone = Tone.Primary,
    width: Width = Width.Fill,
    height: Dp = 0.dp,
    label: String = "",
    marked: Int = -1,
    step: Float = 1f,
    unit: String = "",
    leastStep: Float? = null,
    state: ArxSparklineState = remember { ArxSparklineState() },
) {
    Place(state, ArxSparklineOptions(values, bars, tone, width, height, label, marked, step, unit, leastStep), modifier)
}

// --- Reading ----------------------------------------------------------------------------------------------------------

/**
 * What an app can do with an [ArxReading] after it was made. Others get its value and its unit, and can do nothing with it, and the dial passes it by. Its past is
 * only drawn and read out.
 */
@Stable
public class ArxReadingState : ComponentState<ArxReadingOptions>(ArxReadingOptions()), ArxReads {
    private var number by mutableStateOf<Float?>(null)
    private var words by mutableStateOf("")
    private var before by mutableStateOf(emptyList<Float?>())

    /** The number, or null. */
    public val value: Float? get() = number

    /** Whether somebody knows it, as a number or a text. */
    public val known: Boolean get() = number != null || words.isNotEmpty()

    /** As it is written, with its unit. */
    public val text: String
        get() = if (words.isNotEmpty()) words + unitAfter(options.unit) else number?.let { numberText(told(it), options.step, options.unit) } ?: UNKNOWN

    // As exact as it is told to others, so that nobody reads another number than they get
    private fun told(value: Float) = Units.rounded(value, options.step)

    /** Another number, also in place of a text, or null. */
    public fun set(value: Float?): Unit = put(value.orUnknown(), "")

    /** Another text, also in place of a number. An empty one is not known. */
    public fun setText(text: String): Unit = put(null, text)

    private fun put(value: Float?, text: String) {
        if (value == number && text == words) return
        number = value
        words = text
        changed()
    }

    /** Another line. Others hear nothing of that. */
    public fun setPast(past: List<Float?>) {
        before = past.toList()
    }

    override val name: String get() = "reading"
    override val wantedId: String get() = idOr(options.id, options.label, "reading")
    override val width: Width get() = options.width

    override fun meant(options: ArxReadingOptions): ArxReadingOptions = options.run { copy(step = step.or(1f)) }

    override fun labelOf(options: ArxReadingOptions): String = options.label

    override fun accept(last: ArxReadingOptions?, now: ArxReadingOptions) {
        if (last?.value != now.value || last?.text != now.text) put(now.value.orUnknown(), now.text)
        if (last?.past != now.past) setPast(now.past)
    }

    // It is as true in something that is disabled, and there is nothing about it to disable
    override fun describe(): List<Affordance> = listOf(
        about(Kind.Reading).copy(enabled = true, whyDisabled = "", unknown = !known, text = words, value = number?.let(::told) ?: 0f, unit = options.unit),
    )

    override val reads: String
        get() {
            val now = if (known) text else word(Word.NotKnown)
            val all = Series.summaryOf(before)
            val lately = if (all.count == 0) "" else word(Word.Lately, numberText(told(all.low), options.step), numberText(told(all.high), options.step, options.unit))
            return joined(if (label.isEmpty()) now else word(Word.LabelAndValue, label, now), lately)
        }

    override fun voice(): Voice = Voice(reads)

    // --- How it looks

    private val line: Float get() = if (before.isEmpty()) 0f else if (theme.tiny) 24f else theme.px(110)
    private val row: Float get() = if (theme.tiny) theme.body.cap + 4 else theme.control(Size.Small)

    // The line has no room beside the words
    private fun isBelow(width: Float) = line > 0 && theme.body.width(label) + theme.body.width(text) + line + 2 * theme.wordsGap + 2 > width

    override fun measure(width: Float?): Extent {
        val t = theme
        val wide = width ?: min(t.metrics.column.value, t.body.width(label) + t.body.width(text) + (if (line > 0) line + t.wordsGap else 0f) + t.wordsGap + 2)
        return Extent(wide, if (isBelow(wide)) 2 * row else row)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val on = t.on(behind)
        val below = isBelow(wide)
        val high = if (below) tall / 2 else tall
        val room = min(t.body.width(text) + 1, if (label.isEmpty()) wide else wide * 0.7f)
        pen.text(t.body, text, Box(wide - room, 0f, room, high), Align.Right, if (known) on.text else on.muted)
        val beside = if (below || line == 0f) 0f else line + t.wordsGap
        pen.text(t.body, label, Box(0f, 0f, wide - room - t.wordsGap - beside, high), Align.Left, on.muted)
        if (line == 0f) return
        val box = Box(if (below) 0f else wide - room - beside, if (below) high else 0f, if (below) wide else line, high).inset(0f, if (t.tiny) 0f else t.px(6))
        // The newest that fit, and never a thinner line
        val newest = before.drop(Series.newest(before.size, box.w.toInt(), if (t.tiny) 1 else max(1, t.px(3).roundToInt())))
        pen.line(newest, options.leastStep, newest.lastIndex, box, on.marks[options.tone], behind)
    }
}
