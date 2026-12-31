package net.arxenal

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.dp
import net.arxenal.math.Colour
import net.arxenal.math.ColourParts
import net.arxenal.math.Hues
import net.arxenal.math.Parts
import net.arxenal.math.turnedBy
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** Which parts an [ArxChannels] has. */
public enum class ColorSpace {
    /** Red, green and blue, from 0 to 255. */
    Rgb,

    /** Hue from 0 to 359, saturation and value from 0 to 100. */
    Hsv,

    /** Hue from 0 to 359, saturation and lightness from 0 to 100. */
    Hsl,
}

/** How an [ArxColorPicker] is laid out. */
public enum class ColorLayout {
    /** The hue around, the others on arcs in it. */
    Ring,

    /** Saturation and value on a square, with a bar for the hue beside it and one for alpha. */
    Square,

    /** A track for each. */
    Sliders,
}

/** One colour of an [ArxSwatches]. */
@Immutable
public data class Swatch(
    /** The colour as text, such as `#ffaa00`, or with an alpha channel. */
    val color: String,
    /** What it is called for others. The colour as text if left out. */
    val name: String = "",
)

// --- What they are drawn with -----------------------------------------------------------------------------------------

// Colours at equal distances along a track. A clear one goes from nothing to its colour, over chequers.
internal class Ramp(val colors: List<Color>, val clear: Boolean = false, val hues: Boolean = false)

internal val HUES = Ramp((0..6).map { Colour.fromHsv(Hues(60f * it, 1f, 1f)).color }, hues = true)

internal val CHEQUERS = listOf(Color(0xFFF2F2F2), Color(0xFFA6A6A6))

private val ONE_BIT = listOf(Color.Black, Color.White)

internal val Theme.chequer: Float get() = if (tiny) 2f else max(3f, px(9))

private fun Theme.bandRadius(box: Box): Float = min(box.w, box.h).let { if (skin.controlRound >= 30) it / 2 else min(px(3), it / 2) }

// A part of a track, from its start, in dp
private fun along(box: Box, from: Float, to: Float) =
    if (box.h > box.w) Box(box.x, box.bottom - to, box.w, to - from) else Box(box.x + from, box.y, to - from, box.h)

// Black and white squares that something white covers more and more, or the marks of a scale
private fun Pen.oneBit(box: Box, band: Ramp) {
    val upright = box.h > box.w
    val line = if (theme.tiny) 1f else theme.px(2)
    val all = max(box.w, box.h)
    val thick = min(box.w, box.h)
    fun piece(from: Float, to: Float, high: Float) =
        along(box, from, to).let { if (upright) it.copy(x = it.right - high, w = high) else it.copy(y = it.bottom - high, h = high) }
    rect(box, 0f, Color.Black)
    if (band.hues) {
        for (i in 0..12) (i * (all - line) / 12).let { rect(piece(it, it + line, if (i % 2 == 0) thick else thick / 2), 0f, Color.White) }
    } else {
        val each = theme.chequer
        if (band.clear) chequers(box, 0f, each, ONE_BIT)
        for (i in 0 until ceil(all / each).toInt()) {
            val to = min(all, (i + 1) * each)
            rect(piece(i * each, to, min(thick, thick * (i * each + to) / (2 * all))), 0f, Color.White)
        }
    }
    frame(box, 0f, Color.White, line)
}

internal fun Pen.band(box: Box, band: Ramp) {
    if (theme.skin.oneBit) return oneBit(box, band)
    val radius = theme.bandRadius(box)
    val upright = box.h > box.w
    if (band.clear) {
        chequers(box, radius, theme.chequer)
        blend(box, radius, listOf(band.colors.first().copy(alpha = 0f), band.colors.first()), upright)
    } else {
        blend(box, radius, band.colors, upright)
    }
}

// Where on a track something is, so that a handle stays in its round ends
internal fun Theme.onBand(box: Box, share: Float): Pair<Float, Float> {
    val radius = bandRadius(box)
    val at = radius + share.coerceIn(0f, 1f) * (max(box.w, box.h) - 2 * radius)
    return if (box.h > box.w) box.cx to box.bottom - at else box.x + at to box.cy
}

internal fun Theme.shareAt(box: Box, x: Float, y: Float): Float {
    val radius = bandRadius(box)
    val at = if (box.h > box.w) box.bottom - y else x - box.x
    return ((at - radius) / max(1f, max(box.w, box.h) - 2 * radius)).coerceIn(0f, 1f)
}

// `room` is how far its line can go before the edge of the stage cuts it off
internal fun Pen.handle(x: Float, y: Float, radius: Float, fill: Color, held: Boolean, room: Float = Float.MAX_VALUE) {
    val t = theme
    val tiny = t.tiny
    val one = t.skin.oneBit
    disc(x, y, radius + if (tiny) 1f else t.px(5), if (one) Color.Black else Color(0xFF101010))
    disc(x, y, radius + if (tiny) 0f else t.px(3), Color.White)
    if (!one) disc(x, y, radius - t.px(1), fill)
    if (held) circle(x, y, min(radius + if (tiny) 2f else t.px(9), max(radius, room)), if (tiny) 1f else t.px(3), t.colors.focus)
}

// Without its alpha channel if it is opaque
internal fun colorWords(rgba: Long): String = if (Colour.alphaOf(rgba) == 255) Colour.rgbText(Colour.rgbOf(rgba)) else Colour.rgbaText(rgba)

internal fun seen(rgba: Long) = Color(Colour.rgbOf(rgba).color.red, Colour.rgbOf(rgba).color.green, Colour.rgbOf(rgba).color.blue, Colour.alphaOf(rgba) / 255f)

// What a handle shows of a colour that isn't opaque
internal fun onLight(rgba: Long) = Colour.over(rgba, CHEQUERS[0].rgb).color

// The ink on a colour that isn't opaque, whichever chequer it is on
private fun inkOver(rgba: Long) = Colour.inkOn(Colour.over(rgba, 0xCCCCCC)).color

// One bit can't show a colour, so it writes it
internal fun Pen.swatch(box: Box, radius: Float, rgba: Long, behind: Color, words: Boolean = true) {
    val t = theme
    if (!t.skin.oneBit) {
        if (Colour.alphaOf(rgba) < 255) chequers(box, radius, t.chequer)
        rect(box, radius, seen(rgba))
        return frame(box, radius, t.on(behind).outlineFaint, max(1f, t.px(2)))
    }
    val line = if (t.tiny) 1f else t.px(2)
    val share = Colour.alphaOf(rgba) / 255f
    rect(box, 0f, Color.Black)
    if (words) {
        text(t.small, colorWords(rgba), box.inset(2 * line, 0f), Align.Center, Color.White)
    } else { // How much of it there is
        chequers(box, 0f, t.chequer, ONE_BIT)
        rect(box.copy(w = box.w * share), 0f, Color.White)
    }
    frame(box, 0f, Color.White, line)
}

// --- Colour field -----------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxColorField] after it was made. */
@Stable
public class ArxColorFieldState(value: String? = "#000000") : FieldState<ArxColorFieldOptions, Long>(ArxColorFieldOptions(), value) {
    override val name: String get() = "color_field"
    override val what: Word get() = Word.Color
    override val plainId: String get() = "color"

    /** The colour as `#rrggbb`, or `#rrggbbaa` with an alpha channel. Empty if there is none, or while nobody knows it: [known]. */
    public val value: String get() = text

    /** The colour as the number 0xRRGGBBAA. While there is none, black. */
    public val rgba: Long get() = if (options.alpha) current else current or 0xFF

    /** Sets it from code. False, and nothing changed, if it isn't a colour. Doesn't call back. */
    public fun setValue(text: String): Boolean = put(text)

    override fun partsOf(options: ArxColorFieldOptions, needed: Boolean): Parts<Long> = ColourParts(options.alpha)

    override fun valueOf(options: ArxColorFieldOptions): String? = options.value

    override fun allowOf(options: ArxColorFieldOptions): Boolean = options.allowEmpty

    override fun accept(last: ArxColorFieldOptions?, now: ArxColorFieldOptions) {
        val before = current
        super.accept(last, now)
        if (hasValue && last?.alpha == true && !now.alpha && shownFor(now) != null) state = Held(before or 0xFF)
    }

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value, rgba)
    }

    override val ends: Boolean get() = true

    override fun tellDone(): Boolean = options.onDone?.takeUnless { isGone }?.invoke(value, rgba) != null

    override fun partLabel(part: Int): String = word(if (part % 2 == 0) Word.FirstDigit else Word.SecondDigit, word(PARTS[part / 2]))

    // Not to others: as decimal numbers they would mean nothing to anybody
    override fun amountOf(part: Int): Amount = how.write(current)[part + 1].let { Amount(it.digitToInt(16), 0, 15, "$it") }

    // Eight are close, so the mark gets room from the others
    override fun pieces(open: Boolean): List<Piece> {
        val on = if (focusedStop >= 0) dialed else -1
        val digits = if (hasValue) value else "-".repeat(9)
        return listOf(Piece("#", 0, 0)) + (0 until partCount).map { i ->
            Piece(digits.substring(i + 1, i + 2), i, digits = 1, hex = true, pad = if (!options.alpha) 8 else if (on < 0) 5 else if (i == on) 13 else 3)
        }
    }

    override val note: String
        get() = when {
            focusedStop >= 0 && dialed < 6 -> word(NAMES[dialed / 2])
            options.alpha && hasValue -> word(Word.AlphaPercent, "${Colour.percentOf(Colour.alphaOf(rgba))}")
            else -> ""
        }
    override val hasNote: Boolean get() = true
    override val aside: Float get() = if (theme.skin.oneBit && !options.alpha) 0f else if (theme.tiny) 12f else theme.px(54)

    override fun paintAside(pen: Pen, box: Box, ground: Color) {
        val side = if (theme.tiny) 9f else theme.px(44)
        val swatch = Box(box.x + if (theme.tiny) 2f else 0f, box.cy - side / 2, side, side)
        val radius = min(theme.controlRadius(side), theme.px(12))
        // Without a colour it is a frame, and not one that can't be seen
        if (hasValue) pen.swatch(swatch, radius, rgba, ground, words = false) else pen.frame(swatch, radius, theme.on(ground).outline, if (theme.tiny) 1f else max(2f, theme.stroke))
    }

    private companion object {
        val NAMES = listOf(Word.Red, Word.Green, Word.Blue)
        val PARTS = listOf(Word.PartRed, Word.PartGreen, Word.PartBlue, Word.PartAlpha)
    }
}

// --- Tracks -----------------------------------------------------------------------------------------------------------

/** What a slider for alpha and the channels of a colour share: a track for each number, each a place for the dial. */
@Stable
public abstract class ColorTracks<O : Any> internal constructor(initial: O) : ComponentState<O>(initial), ArxValueState {
    private var grip = -1

    internal abstract fun valueOf(track: Int): Int

    internal abstract fun mostOf(track: Int): Int

    // How far a step of the dial goes
    internal abstract fun notchOf(track: Int): Int

    // It goes around
    internal open fun circles(track: Int): Boolean = false

    // What a person did
    internal abstract fun put(track: Int, value: Int)

    // Beside its track, with its number at the other end. Empty for none.
    internal open fun letterOf(track: Int): String = ""

    // Across from the label
    internal abstract val words: String

    internal abstract fun bandOf(track: Int): Ramp

    internal abstract fun fillOf(track: Int): Color

    // What others and an app call this one: "red"
    internal open fun partName(track: Int): String = ""

    override fun canUse(stop: Int): Boolean = can(partName(stop))

    override fun partsChanged() {
        if (holding && !canUse(stage?.focusedStop ?: 0)) stage?.letGo()
    }

    override fun partMark(part: String): PartMark? = (0 until stops).firstOrNull { partName(it) == part }?.let(::markOf)

    override val holds: Boolean get() = true
    override val upIsMore: Boolean get() = true

    private val on: Int get() = if (stage?.focused === this) stage?.focusedStop?.coerceIn(0, stops - 1) ?: 0 else 0

    private fun moved(track: Int, by: Int): Int =
        if (circles(track)) turnedBy(valueOf(track), by, mostOf(track) + 1) else valueOf(track).plus(by, mostOf(track))

    override fun turned(steps: Int): Unit = on.let { put(it, moved(it, steps.coerceIn(-10_000, 10_000) * notchOf(it))) }

    internal fun performTrack(track: Int, operation: Operation): Outcome {
        val to = when (operation) {
            is Operation.Nudge -> moved(track, operation.steps).also { if (it == valueOf(track)) return Outcome.NoEffect }
            is Operation.Set -> {
                if (!(operation.value >= 0 && operation.value <= mostOf(track))) return Outcome.BadArguments
                operation.value.roundToInt()
            }
            else -> return Outcome.Unsupported
        }
        put(track, to)
        return Outcome.Done
    }

    override fun voice(): Voice? = if (label.isEmpty() || stops == 1) null else Voice(label, state = words)

    override fun voices(): List<Voice> = describe().mapIndexed { i, one -> voiceOf(one) { rowBox(i) } }

    // --- How it looks

    private val head: Float get() = if (label.isEmpty()) 0f else theme.high(Sizes.tracksHead, theme.body.cap * 1.8f)
    private val row: Float get() = theme.px(Sizes.tracksRow)

    override fun measure(width: Float?): Extent = Extent(width ?: theme.metrics.column.value, head + stops * row)

    private fun rowBox(track: Int) = Box(0f, head + track * row, wide, row).inset(0f, if (theme.tiny) 0f else theme.px(3))

    override fun stopBox(stop: Int): Box = rowBox(stop)

    override fun stopRadius(stop: Int): Float = min(theme.controlRadius(stopBox(stop).h), theme.px(16))

    private fun trackBox(track: Int): Box {
        val t = theme
        val high = t.px(Sizes.tracksHeight)
        val side = t.px(Sizes.tracksSide)
        val letters = letterOf(0).isNotEmpty()
        val before = if (letters) t.body.width("G") + side else 0f
        val after = if (letters) t.small.width("000%") + side else 0f
        return Box(side + before, rowBox(track).cy - high / 2, wide - 2 * side - before - after, high)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val side = if (tiny) 0f else t.px(12)
        val ink = t.on(behind).text
        if (head > 0) {
            val across = t.body.width(words)
            pen.text(t.body, words, Box(side, 0f, wide - 2 * side, head), Align.Right, ink)
            pen.text(t.body, label, Box(side, 0f, wide - across - 2 * side - t.metrics.gap, head), Align.Left, ink)
        }
        for (i in 0 until stops) {
            val box = trackBox(i)
            val all = rowBox(i)
            pen.part(canUse(i), all) {
                if (letterOf(i).isNotEmpty()) {
                    val edge = if (tiny) 1f else side
                    pen.text(t.body, letterOf(i), all.copy(x = edge, w = box.x), Align.Left, ink)
                    pen.text(t.small, "${valueOf(i)}", all.copy(x = box.right, w = wide - box.right - edge), Align.Right, ink)
                }
                pen.band(box, bandOf(i))
                val (x, y) = t.onBand(box, valueOf(i) / mostOf(i).toFloat())
                pen.handle(x, y, t.px(Sizes.tracksHandleRadius), fillOf(i), false)
            }
        }
    }

    // --- A finger

    private fun follow(track: Int, x: Float) =
        put(track, (theme.shareAt(trackBox(track), x, 0f) * mostOf(track)).roundToInt())

    override fun touch(touch: Touch): Boolean {
        if (touch.phase == Touch.Phase.Down) grip = (0 until stops).firstOrNull { rowBox(it).contains(touch.x, touch.y) } ?: -1
        if (touch.phase != Touch.Phase.Drag || grip < 0 || !touch.across || !canUse(grip)) return false
        if (takeDial(grip) && grip in 0 until stops) {
            fingerHas(partName(grip))
            follow(grip, touch.x)
        }
        return true
    }

    override fun tapped(x: Float, y: Float) {
        val on = (0 until stops).firstOrNull { stopBox(it).contains(x, y) } ?: return
        reach(on) {
            val track = (0 until stops).firstOrNull { rowBox(it).contains(x, y) && canUse(it) } ?: return@reach
            val box = trackBox(track)
            if (x >= box.x - box.h / 2 && x <= box.right + box.h / 2) follow(track, x)
        }
    }
}

/** What an app can do with an [ArxAlphaSlider] after it was made. */
@Stable
public class ArxAlphaSliderState(value: Int = 100) : ColorTracks<ArxAlphaSliderOptions>(ArxAlphaSliderOptions()) {
    private var percent by mutableIntStateOf(value.coerceIn(0, 100))
    private var tint by mutableStateOf(Color.Black)

    /** The value in percent. */
    public val value: Int get() = percent

    /** Sets it from code, kept between 0 and 100. Doesn't call back. */
    public fun setValue(percent: Int) {
        if (!waits { setValue(percent) }) place(percent)
    }

    private fun place(percent: Int) {
        val to = percent.coerceIn(0, 100)
        if (to == this.percent) return
        this.percent = to
        changed()
    }

    /** Sets the colour that the track goes to. */
    public fun setColor(rgb: Color) {
        tint = rgb
    }

    /** Why a text isn't a value for it, or null if it is one. */
    public fun whyNot(text: String): Reason? = if (text.isEmpty()) because("required") else if (Colour.parsePercent(text) == null) because("not_a_percentage") else null

    override val name: String get() = "alpha_slider"
    override val wantedId: String get() = idOr(options.id, options.label, "alpha")
    override val width: Width get() = options.width
    override val stops: Int get() = 1

    override fun labelOf(options: ArxAlphaSliderOptions): String = options.label

    override fun accept(last: ArxAlphaSliderOptions?, now: ArxAlphaSliderOptions) {
        if (last?.color != now.color) tint = now.color
    }

    override fun sayingOf(options: ArxAlphaSliderOptions): Any? = options.value

    override fun assign(now: ArxAlphaSliderOptions, first: Boolean): Unit = setValue(now.value)

    override fun save(): Any? = value

    override fun restore(saved: Any) {
        percent = saved as? Int ?: return
    }

    override fun valueOf(track: Int): Int = value

    override fun mostOf(track: Int): Int = 100

    override fun notchOf(track: Int): Int = 2

    override fun put(track: Int, value: Int) {
        if (value == this.value) return
        place(value)
        outdated()
        options.onChange?.takeUnless { isGone }?.invoke(value)
    }

    override val words: String get() = "$value%"

    override fun bandOf(track: Int): Ramp = Ramp(listOf(tint), clear = true)

    override fun fillOf(track: Int): Color = onLight(Colour.withAlpha(tint.rgb, Colour.alphaAt(value)))

    override fun describe(): List<Affordance> =
        listOf(about(Kind.Range).copy(value = value.toFloat(), unit = "%"))

    override val ownName: String get() = label.ifEmpty { word(Word.Alpha) }

    override fun perform(id: String, operation: Operation): Outcome {
        if (operation !is Operation.Set || operation.option.isEmpty()) return performTrack(0, operation)
        put(0, Colour.parsePercent(operation.option) ?: return Outcome.BadArguments)
        return Outcome.Done
    }
}

// What one begins with where nobody says a colour
private const val FIRST = "#000000"

// Why a text isn't a colour, or null
internal fun Component.whyNoColour(text: String, alpha: Boolean): Reason? = ColourParts(alpha).whyNot(text)?.let { because(it) }

/** What an app can do with an [ArxChannels] after it was made. */
@Stable
public class ArxChannelsState(value: String = FIRST) : ColorTracks<ArxChannelsOptions>(ArxChannelsOptions()), ArxPartsState {
    private var all by mutableLongStateOf(Colour.parse(value)?.first ?: BLACK)

    // As fine as the colour had them, so that changing one and back gives the same colour. A colour that has no hue, such as
    // black, keeps the one that it had when a person got there.
    private var own by mutableStateOf(listOf(0f, 0f, 0f))

    /** The colour as the number 0xRRGGBBAA. */
    public val rgba: Long get() = all

    /** The colour as `#rrggbb`, or `#rrggbbaa` with an alpha channel. */
    public val value: String get() = ColourParts(options.alpha).write(all)

    /** The number of a track, from 0 on. */
    public fun channel(index: Int): Int = valueOf(index)

    /** Sets it from code. False, and nothing changed, if it isn't a colour. Doesn't call back. */
    public fun setValue(text: String): Boolean {
        val to = ColourParts(options.alpha).read(text) ?: return false
        if (to == all) { // It may be written by other parts, such as a hue that black doesn't have
            for (track in 0 until 4) outdated(partName(track)) // It is what the finger says
            return true
        }
        be(to)
        return true
    }

    // What the app says it is. A track that a finger has goes by the finger, and what this says waits until that is up
    private fun be(rgba: Long) {
        val track = (0 until stops).firstOrNull { hasHand(partName(it)) }
        if (track == null || !waits(partName(track)) { if (rgba != all) be(rgba) }) {
            all = rgba
            split()
            return changed()
        }
        // One colour is the value of all of them. If it is the same as now but for this one, it says nothing new of the others: it may be what the app was told a moment ago, and read from a colour
        // these would come out a little different
        val nothingNew = if (track == 3) {
            Colour.rgbOf(rgba) == Colour.rgbOf(all)
        } else {
            Colour.alphaOf(rgba) == Colour.alphaOf(all) && (0..mostOf(track)).any { value -> rgbOf(own.with(track, value.toFloat())) == Colour.rgbOf(rgba) }
        }
        if (nothingNew) return
        val before = all to own
        val mine = own
        val clear = Colour.alphaOf(all)
        all = rgba
        split()
        if (track < 3) {
            own = own.with(track, mine[track])
            all = Colour.withAlpha(rgbOf(own), Colour.alphaOf(rgba))
        } else {
            all = Colour.withAlpha(Colour.rgbOf(rgba), clear)
        }
        if (all to own != before) changed()
    }

    private fun List<Float>.with(track: Int, value: Float) = mapIndexed { i, one -> if (i == track) value else one }

    override fun partName(track: Int): String = tracks[track].end.drop(1)

    /** Why a text isn't a value for it, or null if it is one. */
    public fun whyNot(text: String): Reason? = whyNoColour(text, options.alpha)

    override val name: String get() = "channels"
    override val wantedId: String get() = idOr(options.id, options.label, "color")
    override val width: Width get() = options.width
    override val stops: Int get() = if (options.alpha) 4 else 3
    override val idEnds: List<String> get() = Track.entries.map { it.end }

    override fun labelOf(options: ArxChannelsOptions): String = options.label

    override fun accept(last: ArxChannelsOptions?, now: ArxChannelsOptions) {
        if (!now.alpha) all = all or 0xFF
        val lost = last != null && last.value == now.value && ColourParts(last.alpha).read(now.value) != null && ColourParts(now.alpha).read(now.value) == null
        if (lost) all = BLACK // As one that is made with a colour that it can't show
        if (lost || last?.space != now.space) split()
    }

    override fun sayingOf(options: ArxChannelsOptions): Any? = options.value

    override fun canShow(options: ArxChannelsOptions): Boolean = whyNoColour(options.value, options.alpha) == null

    override fun unsay() {
        own = listOf(0f, 0f, 0f)
        setValue(FIRST)
    }

    override fun assign(now: ArxChannelsOptions, first: Boolean) {
        setValue(now.value)
    }

    override fun save(): Any? = arrayListOf<Any>(all, options.space.name, ArrayList(own))

    override fun restore(saved: Any) {
        val (rgba, space, own) = (saved as? List<*>)?.takeIf { it.size == 3 } ?: return
        all = rgba as? Long ?: return
        kept = space as? String to (own as? List<*>).orEmpty().filterIsInstance<Float>()
    }

    private var kept: Pair<String?, List<Float>>? = null

    private fun split() {
        val rgb = Colour.rgbOf(all)
        val before = kept
        kept = null
        own = when {
            before != null && before.first == options.space.name && before.second.size == 3 -> before.second
            options.space == ColorSpace.Rgb -> listOf(16, 8, 0).map { (rgb shr it and 255).toFloat() }
            else -> (if (options.space == ColorSpace.Hsv) Colour.toHsv(rgb) else Colour.toHsl(rgb))
                .let { listOf(it.hue, 100 * it.saturation, 100 * it.third) }
        }
    }

    private fun rgbOf(own: List<Float>): Int {
        val hues = Hues(own[0], own[1] / 100, own[2] / 100)
        return when (options.space) {
            ColorSpace.Rgb -> own.fold(0) { rgb, part -> rgb shl 8 or part.roundToInt() }
            ColorSpace.Hsv -> Colour.fromHsv(hues)
            ColorSpace.Hsl -> Colour.fromHsl(hues)
        }
    }

    override fun valueOf(track: Int): Int =
        if (track == 3) Colour.percentOf(Colour.alphaOf(all)) else own[track].roundToInt().let { if (it > mostOf(track)) 0 else it }

    override fun mostOf(track: Int): Int = if (track == 3) 100 else if (options.space == ColorSpace.Rgb) 255 else if (track == 0) 359 else 100

    override fun notchOf(track: Int): Int = when {
        options.step > 0 -> options.step
        track == 3 -> 2
        options.space == ColorSpace.Rgb -> 5
        else -> if (track == 0) 4 else 2
    }

    override fun circles(track: Int): Boolean = track == 0 && options.space != ColorSpace.Rgb

    override fun put(track: Int, value: Int) {
        if (value == valueOf(track)) return
        all = if (track == 3) {
            Colour.withAlpha(Colour.rgbOf(all), Colour.alphaAt(value))
        } else {
            own = own.with(track, value.toFloat())
            Colour.withAlpha(rgbOf(own), Colour.alphaOf(all))
        }
        changed()
        outdated(partName(track))
        options.onChange?.takeUnless { isGone }?.invoke(this.value, all)
    }

    // What a track is: the end of its id, its name after the label, and the letter beside it
    private enum class Track(val end: String, val part: Word, val letter: Word) {
        Red("-red", Word.PartRed, Word.RedLetter),
        Green("-green", Word.PartGreen, Word.GreenLetter),
        Blue("-blue", Word.PartBlue, Word.BlueLetter),
        Hue("-hue", Word.PartHue, Word.HueLetter),
        Saturation("-saturation", Word.PartSaturation, Word.SaturationLetter),
        Value("-value", Word.PartColorValue, Word.ColorValueLetter),
        Light("-light", Word.PartLightness, Word.LightnessLetter),
        Alpha("-alpha", Word.PartAlpha, Word.AlphaLetter),
    }

    private val tracks: List<Track>
        get() = when (options.space) {
            ColorSpace.Rgb -> listOf(Track.Red, Track.Green, Track.Blue, Track.Alpha)
            ColorSpace.Hsv -> listOf(Track.Hue, Track.Saturation, Track.Value, Track.Alpha)
            ColorSpace.Hsl -> listOf(Track.Hue, Track.Saturation, Track.Light, Track.Alpha)
        }

    override fun letterOf(track: Int): String = letterFor(partName(track), word(tracks[track].letter))

    override val ownName: String get() = label.ifEmpty { word(Word.Color) }

    override val words: String get() = value

    // The colours that turning it would give, as the others are now
    override fun bandOf(track: Int): Ramp = when {
        track == 3 -> Ramp(listOf(Colour.rgbOf(all).color), clear = true)
        circles(track) -> HUES
        else -> Ramp(listOf(0f, 0.5f, 1f).map { at -> rgbOf(own.mapIndexed { i, one -> if (i == track) at * mostOf(track) else one }).color })
    }

    override fun fillOf(track: Int): Color =
        if (track == 3) onLight(all) else if (circles(track)) Colour.fromHsv(Hues(own[0], 1f, 1f)).color else Colour.rgbOf(all).color

    override fun describe(): List<Affordance> = (0 until stops).map { i ->
        about(Kind.Range).copy(
            id = id + tracks[i].end,
            label = word(Word.LabelAndPart, called, heardName(partName(i), word(tracks[i].part))),
            value = valueOf(i).toFloat(),
            max = mostOf(i).toFloat(),
            unit = if (circles(i)) "\u00B0" else if (i == 3 || options.space != ColorSpace.Rgb) "%" else "",
        ).unless(partName(i))
    }

    // With a colour as text, any of them sets all
    override fun perform(id: String, operation: Operation): Outcome {
        if (operation is Operation.Set && operation.option.isNotEmpty()) {
            val before = all
            val to = if (operation.option.startsWith("#")) ColourParts(options.alpha).read(operation.option) else null
            if (to == null) return Outcome.BadArguments
            // Half of a colour is another colour: with a part that can't be changed it is all of it or nothing
            val had = own
            val values = (0 until stops).map(::valueOf)
            all = to
            split()
            val others = (0 until stops).any { !canUse(it) && valueOf(it) != values[it] }
            all = before
            own = had
            if (others) return Outcome.NoEffect
            setValue(operation.option)
            if (all != before) options.onChange?.takeUnless { isGone }?.invoke(value, all)
            return Outcome.Done
        }
        val track = describe().indexOfFirst { it.id == id }
        return if (track < 0) Outcome.Unknown else performTrack(track, operation)
    }

    private companion object {
        const val BLACK = 0xFFL
    }
}

// --- Swatches ---------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxSwatches] after it was made. */
@Stable
public class ArxSwatchesState(value: String = "") : ComponentState<ArxSwatchesOptions>(ArxSwatchesOptions()), ArxValueState {
    private data class One(val rgba: Long, val name: String)

    private var fixed by mutableStateOf(emptyList<One>())
    private var last by mutableStateOf(emptyList<One>())
    private val all: List<One> get() = fixed + last

    // The colour that is chosen, wherever it is among them
    private var picked by mutableStateOf(Colour.parse(value)?.first)

    /** Which one is chosen, from 0. -1 is none. */
    public val chosen: Int get() = all.indexOfFirst { it.rgba == picked }

    /** The chosen colour as `#rrggbb`, or `#rrggbbaa` if it isn't opaque. Empty if none is. */
    public val value: String get() = all.getOrNull(chosen)?.let { colorWords(it.rgba) }.orEmpty()

    /** The last colours that were given to [use], the newest first. */
    public val remembered: List<String> get() = last.map { colorWords(it.rgba) }

    /** Chooses one from code, or none for an empty text. False, and nothing changed, if it isn't there. */
    public fun choose(text: String): Boolean {
        val rgba = Colour.parse(text)?.first
        if (text.isNotEmpty() && all.none { it.rgba == rgba }) return false
        if (rgba == picked) return true
        picked = rgba
        changed()
        return true
    }

    /**
     * A colour from somewhere else, such as a picker. It is chosen, and if it isn't there it comes first among the last
     * ones, of which the oldest goes. False if it isn't a colour. Doesn't call back.
     */
    public fun use(text: String): Boolean {
        val rgba = Colour.parse(text)?.first ?: return false
        if (all.none { it.rgba == rgba }) last = (listOf(One(rgba, "")) + last).take(max(0, options.remember))
        picked = rgba.takeIf { it in all.map(One::rgba) }
        changed()
        return true
    }

    /** Why a text isn't a value for it, or null if it is one. */
    public fun whyNot(text: String): Reason? {
        if (text.isEmpty()) return null
        val rgba = Colour.parse(text)?.first ?: return because("not_a_color")
        return if (all.none { it.rgba == rgba }) because("not_there") else null
    }

    override val name: String get() = "swatches"
    override val wantedId: String get() = idOr(options.id, options.label, "swatches")
    override val width: Width get() = options.width
    override val stops: Int get() = all.size

    // The dial stays on its colour when others come before it
    override fun nameOf(stop: Int): Any? = all.getOrNull(stop)?.rgba

    override fun labelOf(options: ArxSwatchesOptions): String = options.label

    override fun accept(last: ArxSwatchesOptions?, now: ArxSwatchesOptions) {
        if (last?.colors != now.colors) {
            // What isn't one, or is there already, is left out
            fixed = now.colors.mapNotNull { one -> Colour.parse(one.color)?.let { One(it.first, one.name) } }.distinctBy { it.rgba }
            this.last = this.last.filter { one -> fixed.none { it.rgba == one.rgba } }
        }
        this.last = this.last.take(max(0, now.remember))
        // One that is gone isn't chosen any more. What was said before there were any counts once there are.
        if (had && all.none { it.rgba == picked }) picked = null
        had = all.isNotEmpty()
    }

    // There was something to choose from
    private var had = false

    override fun sayingOf(options: ArxSwatchesOptions): Any? = options.value

    override fun assign(now: ArxSwatchesOptions, first: Boolean) {
        if (all.isEmpty()) picked = Colour.parse(now.value)?.first else if (!choose(now.value)) picked = null
    }

    override fun save(): Any? = value

    override fun restore(saved: Any) {
        picked = Colour.parse(saved as? String ?: return)?.first
    }

    override fun activate(stop: Int) {
        val one = all.getOrNull(stop) ?: return
        if (one.rgba == picked) return
        picked = one.rgba
        changed()
        options.onChange?.takeUnless { isGone }?.invoke(value, one.rgba)
    }

    private val at: Int get() = if (focusedStop >= 0) focusedStop else chosen

    override val ownName: String get() = label.ifEmpty { word(Word.Colors) }

    override fun describe(): List<Affordance> = listOf(
        about(Kind.List).copy(
            items = all.mapIndexed { i, one -> colorWords(one.rgba).let { Item(it.drop(1), one.name.ifEmpty { it }, i == chosen) } },
            total = stops,
            focused = at,
        ),
    )

    override fun perform(id: String, operation: Operation): Outcome {
        when (operation) {
            is Operation.Move, is Operation.Focus -> {
                if (operation is Operation.Move && stops == 0) return Outcome.NoEffect
                val to = if (operation is Operation.Move) at.plus(operation.by, stops - 1) else (operation as Operation.Focus).index
                if (to !in 0 until stops) return Outcome.BadArguments
                stage?.turnTo(this, to)
                changed()
            }
            is Operation.Select -> {
                if (stops == 0) return Outcome.NoEffect
                val rgba = Colour.parse(operation.option)?.first
                val to = if (operation.option.isEmpty()) at else all.indexOfFirst { it.rgba == rgba }
                if (to < 0) return Outcome.UnknownOption
                activate(to)
            }
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }

    override fun voice(): Voice? = if (label.isEmpty()) null else Voice(label)

    override fun voices(): List<Voice> = all.mapIndexed { i, one ->
        val words = one.name.ifEmpty { colorWords(one.rgba) }
        Voice(words, Part.RadioButton, selected = i == chosen, enabled = enabled, press = { reach(i) }, box = { stopBox(i) })
    }

    // --- How it looks

    private val head: Float get() = if (label.isEmpty()) 0f else theme.high(Sizes.swatchesHead, theme.body.cap * 1.8f)
    private val gap: Float get() = theme.px(Sizes.swatchesGap)

    // One bit writes the colour into it, so it needs room for that
    private val cell: Extent
        get() {
            val t = theme
            if (!t.skin.oneBit) return t.px(Sizes.swatchesSide).let { Extent(it, it) }
            val clear = all.any { Colour.alphaOf(it.rgba) != 255 }
            return Extent(t.small.width(if (clear) "#dddddddd" else "#dddddd") + if (t.tiny) 4f else t.px(16), t.px(Sizes.swatchesSide))
        }

    private fun columns(width: Float) = max(1, ((width + gap) / (cell.w + gap)).toInt())

    private fun rows(count: Int, width: Float) = (count + columns(width) - 1) / columns(width)

    override fun measure(width: Float?): Extent {
        val one = cell
        val wide = width ?: min(theme.metrics.column.value, max(1, max(fixed.size, last.size)) * (one.w + gap) - gap)
        val lines = rows(fixed.size, wide) + rows(last.size, wide)
        val between = if (last.isNotEmpty() && fixed.isNotEmpty()) gap else 0f
        return Extent(wide, head + max(0f, lines * (one.h + gap) - gap) + between)
    }

    // The last ones begin a row, with a line before it
    override fun stopBox(stop: Int): Box {
        val one = cell
        val across = columns(wide)
        val later = stop >= fixed.size
        val at = if (later) stop - fixed.size else stop
        val row = at / across + if (later) rows(fixed.size, wide) else 0
        val left = (wide - min(across, max(fixed.size, last.size)) * (one.w + gap) + gap) / 2
        val top = head + row * (one.h + gap) + if (later && fixed.isNotEmpty()) gap else 0f
        return Box(left + at % across * (one.w + gap), top, one.w, one.h)
    }

    override fun stopRadius(stop: Int): Float = stopBox(stop).h.let { min(theme.controlRadius(it), it / 2) }

    override fun paint(pen: Pen) {
        val t = theme
        val one = t.skin.oneBit
        if (head > 0) pen.text(t.body, label, Box(0f, 0f, wide, head).inset(if (t.tiny) 0f else t.px(4), 0f), Align.Left, t.on(behind).text)
        if (fixed.isNotEmpty() && last.isNotEmpty()) {
            val line = Box(0f, stopBox(fixed.size).y - gap, wide, if (t.tiny) 1f else max(1f, t.px(2)))
            pen.rect(line, 0f, if (one) Color.White else t.colors.outline)
        }
        all.forEachIndexed { i, swatch ->
            val box = stopBox(i)
            if (one && i == chosen) { // The other way around
                pen.rect(box, 0f, Color.White)
                return@forEachIndexed pen.text(t.small, colorWords(swatch.rgba), box, Align.Center, Color.Black)
            }
            pen.swatch(box.inset(if (!t.tiny && pressed && pressedStop == i) t.px(3) else 0f), stopRadius(i), swatch.rgba, behind)
            if (i == chosen) pen.icon(Icons.check, box.cx, box.cy, if (t.tiny) 9f else t.icon(Size.Small), inkOver(swatch.rgba), 1.4f)
        }
    }
}

// --- Colour well ------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxColorWell] after it was made. */
@Stable
public class ArxColorWellState(value: String? = "#000000") : PickedState<ArxColorWellOptions>(ArxColorWellOptions()) {
    private var all by mutableLongStateOf(value?.let(Colour::parse)?.first ?: BLACK)
    private var picker: ArxColorPickerState? = null
    private var sheet: ArxSheetState? = null

    init {
        if (value == null) there = There.Unknown
    }

    // Until its options say whether there may be none
    private var beginsEmpty = value == ""

    /** The colour as the number 0xRRGGBBAA. 0 while there is none, or nobody knows it. */
    public val rgba: Long get() = if (hasValue) all else 0

    // As `#rrggbb`, or `#rrggbbaa` with an alpha channel
    override val plain: String get() = ColourParts(options.alpha).write(all)

    /** Sets it from code. False, and nothing changed, if it isn't a colour. The empty text is none, where there may be none. Doesn't call back. */
    public fun setValue(text: String): Boolean = putText(text)

    override fun putText(text: String): Boolean {
        if (text.isEmpty() && allowEmpty) return true.also { clear() }
        val to = ColourParts(options.alpha).read(text) ?: return false
        if (hasValue && to == all) return true
        there = There.Value
        all = to
        picker?.setRgba(to)
        changed()
        return true
    }

    // Black, which is what its picker shows then as well
    override fun beginAgain() {
        all = BLACK
        picker?.setRgba(all)
    }

    /** Why a text isn't a value for it, or null if it is one. */
    public fun whyNot(text: String): Reason? = if (text.isEmpty() && allowEmpty) null else whyNoColour(text, options.alpha)

    override fun canShow(options: ArxColorWellOptions): Boolean = options.value.let { it == null || it.isEmpty() && options.allowEmpty || whyNoColour(it, options.alpha) == null }

    override fun unsay() {
        putText(FIRST)
    }

    /** Opens the picker. What is set there counts at once, and closing it takes nothing back. Without a colour it shows black, and that is only one once somebody sets something. */
    public fun open() {
        val stage = stage ?: return
        if (!enabled || sheet?.let { it in stage.floating } == true) return
        val sliders = options.layout == ColorLayout.Sliders
        val title = if (sliders || theme.tiny) "" else label
        val picker = ArxColorPickerState()
        picker.take(
            ArxColorPickerOptions(
                label = if (sliders) label else "",
                id = "$id-picker",
                size = if (sliders || theme.tiny) 0.dp else theme.px(300).dp,
                saturation = 100,
                alpha = if (options.alpha) 100 else -1,
                layout = options.layout,
                onRgba = ::picked,
            ),
            Values.Start,
        )
        picker.setRgba(all)
        val done = ArxButtonState()
        val over = ArxSheetState(ArxSheetOptions(title, "$id-sheet"), listOf(picker, done))
        done.take(ArxButtonOptions(word(Word.Done), "$id-done", size = Size.Small, onPress = over::close))
        this.picker = picker
        sheet = over
        super.cameTo()
        over.onClosed {
            this.picker = null
            sheet = null
            // Whoever closed it: what a person set there is what they want by then
            onceAnswered { if (usable && isAnother) sayDone() }
        }
        stage.show(over, this)
        stage.focus(picker, 0, true) // What it was opened for
    }

    private fun picked(rgba: Long) {
        if (hasValue && rgba == all) return
        there = There.Value
        all = rgba
        byPerson(::changed)
        told()
    }

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value, rgba)
    }

    override fun tellDone(): Boolean = options.onDone?.takeUnless { isGone }?.invoke(value, rgba) != null

    // They are at it while its picker is open, and not while the dial is on the row
    override fun cameTo(): Unit = Unit

    override fun goneFrom(): Boolean = false

    override val name: String get() = "color_well"
    override val wantedId: String get() = idOr(options.id, options.label, "color")
    override val width: Width get() = options.width
    override val stops: Int get() = if (hasNonePlace) 2 else 1

    override fun labelOf(options: ArxColorWellOptions): String = options.label

    override fun accept(last: ArxColorWellOptions?, now: ArxColorWellOptions) {
        if (last?.allowEmpty != now.allowEmpty) allowEmpty = now.allowEmpty
        if (beginsEmpty) {
            clear()
            beginsEmpty = false
        }
        if (!now.alpha) all = all or 0xFF
        // The app says the same colour as before, and that can't be shown any more. One that is made with it begins with black
        val said = now.value ?: return
        if (last != null && last.value == said && ColourParts(last.alpha).read(said) != null && ColourParts(now.alpha).read(said) == null) all = BLACK
    }

    override fun sayingOf(options: ArxColorWellOptions): Any? = options.value

    override fun assign(now: ArxColorWellOptions, first: Boolean) {
        now.value?.let(::putText) ?: setUnknown()
    }

    override fun save(): Any? = arrayListOf(there.name, all)

    override fun restore(saved: Any) {
        val (was, rgba) = (saved as? List<*>)?.takeIf { it.size == 2 } ?: return
        there = There.entries.find { it.name == was } ?: return
        all = rgba as? Long ?: return
        beginsEmpty = false
    }

    // Nobody picks for what can't be used any more
    override fun reachChanged() {
        if (!inReach) sheet?.close()
    }

    override fun removed() {
        sheet?.close()
    }

    override fun activate(stop: Int): Unit = if (stop == 0) open() else takeNone(this)

    override fun describe(): List<Affordance> = listOf(about(Kind.Action).copy(label = word(Word.LabelAndValue, called, toldValue)))

    override val ownName: String get() = label.ifEmpty { word(Word.Color) }

    override fun voice(): Voice = Voice(called, Part.Button, state = toldValue, enabled = enabled, press = { reach(0) }, write = ::takeWhole)

    override fun voices(): List<Voice> = if (hasNonePlace) listOf(noneVoice({ reach(1) }) { stopBox(1) }) else emptyList()

    override fun perform(id: String, operation: Operation): Outcome = performWhole(operation, ::open)

    override fun measure(width: Float?): Extent =
        Extent(width ?: theme.metrics.column.value, theme.control(Size.Medium) + if (theme.tiny) 0f else theme.px(4))

    // The place for none at its end keeps its room while there is none
    override fun stopBox(stop: Int): Box {
        if (!allowEmpty) return bounds
        val row = wide - theme.noneWide - if (theme.tiny) 0f else theme.px(8)
        return if (stop == 0) Box(0f, 0f, row, tall) else Box(row, 0f, theme.noneWide, tall).inset(0f, if (theme.tiny) 1f else theme.px(3))
    }

    override fun stopRadius(stop: Int): Float = min(theme.cardRadius, theme.controlRadius(tall))

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val on = t.on(behind)
        val pad = if (tiny) 2f else t.px(18)
        if (pressed) max(0, pressedStop).let { pen.rect(stopBox(it), stopRadius(it), on.rowPressed) }
        val across = if (t.skin.oneBit) t.small.width(colorWords(all)) + (if (tiny) 4f else t.px(20)) else if (tiny) 16f else t.px(64)
        val high = tall - if (tiny) 2f else 2 * t.px(12)
        val box = Box(stopBox(0).w - pad - across, (tall - high) / 2, across, high)
        val radius = min(t.controlRadius(high), t.px(14))
        if (hasValue) {
            pen.swatch(box, radius, all, behind)
        } else { // No colour, and not one that can't be seen
            pen.frame(box, radius, on.outline, if (tiny) 1f else max(2f, t.stroke))
            if (!known) pen.text(t.small, "--", box, Align.Center, on.text)
        }
        if (hasNonePlace) pen.none(stopBox(1), behind)
        pen.text(t.body, label, Box(pad, 0f, box.x - pad - if (tiny) 3f else t.px(12), tall), Align.Left, on.text)
    }
}

// What a colour is where nobody says one
private const val BLACK = 0xFFL
