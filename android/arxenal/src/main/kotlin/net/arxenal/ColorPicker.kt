package net.arxenal

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import net.arxenal.math.Colour
import net.arxenal.math.Hues
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.round
import kotlin.math.roundToInt
import kotlin.math.sqrt

/** What an [ArxColorPicker] is made from. */
@Immutable
public data class ArxColorPickerOptions(
    /** Drawn in the middle, if it has room there as a whole. */
    val label: String = "",
    /** Its id for others. Made from the label if left out, or `color` without one. */
    val id: String = "",
    /** From 0 to 359. */
    val hue: Int = 0,
    /** 0 is black, 50 the pure colour, 100 white. */
    val light: Int = 50,
    /** How wide and high it is. 0 is as large as the screen allows. */
    val size: Dp = 0.dp,
    /**
     * Called when a person set another colour, with what it is made of: the hue in degrees, the others in percent, always
     * of HSL.
     */
    val onChange: ((rgb: Color, hue: Int, saturation: Int, light: Int, alpha: Int) -> Unit)? = null,
    /** From 0 to 100, of HSL. -1 is 100, and then a ring doesn't ask for it. The other layouts always do. */
    val saturation: Int = -1,
    /** Percent. -1 is opaque, and then it doesn't ask for it. */
    val alpha: Int = -1,
    /** How it is laid out. */
    val layout: ColorLayout = ColorLayout.Ring,
    /**
     * Nothing is written in the middle of the ring, neither its name nor what the dial changes: only the colour is there. For who writes that beside it. The other layouts have no middle. Without it a
     * name that has no room there as a whole, in one line or two, isn't written.
     */
    val emptyMiddle: Boolean = false,
    /** Called after [onChange], with the alpha channel: 0xRRGGBBAA. */
    val onRgba: ((Long) -> Unit)? = null,
    override val changed: Boolean = false,
    override val now: String = "",
    /** `hue`, `saturation`, `light` (or `value` in a square), `alpha`: see [ArxPartsOptions.disabledParts]. */
    override val disabledParts: List<DisabledPart> = emptyList(),
    override val markedPart: String = "",
    override val markedPartHeld: Boolean = false,
    override val partNames: List<PartName> = emptyList(),
) : ArxValueOptions, ArxPartsOptions

/** What an app can do with an [ArxColorPicker] after it was made. */
@Stable
public class ArxColorPickerState(hue: Int = 0, light: Int = 50, saturation: Int = 100, alpha: Int = 100) :
    ComponentState<ArxColorPickerOptions>(ArxColorPickerOptions()), ArxValueState, ArxPartsState {
    // The third is how light it is, or the value of HSV on the square
    private enum class What { Hue, Saturation, Third, Alpha }

    // Degrees and percent, as fine as the colour that was set
    private var turn by mutableFloatStateOf(around(hue, 360).toFloat())
    private var rich by mutableFloatStateOf(saturation.coerceIn(0, 100).toFloat())
    private var third by mutableFloatStateOf(light.coerceIn(0, 100).toFloat())
    private var clear by mutableIntStateOf(Colour.alphaAt(alpha))

    // Its numbers are those of HSV
    private var square = false

    // What the dial sets, and what a finger has
    private var part by mutableIntStateOf(0)
    private var grip = -1

    // Neither saturation nor alpha was asked for, as for a lamp
    private val isLamp: Boolean get() = !rings && options.alpha < 0
    private val rings: Boolean get() = options.layout != ColorLayout.Ring || options.saturation >= 0
    private val asked: List<What> get() = What.entries.filter { it != What.Saturation || rings }.filter { it != What.Alpha || options.alpha >= 0 }

    /** The hue, from 0 to 359. */
    public val hue: Int get() = around(turn.roundToInt(), 360)

    /** Its saturation from 0 to 100, of HSL in every layout. */
    public val saturation: Int
        get() {
            if (!square) return rich.roundToInt()
            val value = third / 100
            val light = value * (1 - rich / 200)
            val room = min(light, 1 - light)
            return if (room > 0) (100 * (value - light) / room).roundToInt() else 0
        }

    /** How light it is, from 0 to 100. */
    public val light: Int get() = (if (square) third * (1 - rich / 200) else third).roundToInt()

    /** Its alpha channel in percent. */
    public val alpha: Int get() = Colour.percentOf(clear)

    /** The colour. */
    public val color: Color get() = rgb.color

    /** The colour with its alpha channel, 0xRRGGBBAA. */
    public val rgba: Long get() = Colour.withAlpha(rgb, clear)

    private val rgb: Int get() = with(null, 0f)

    // The colour if one of its parts were another
    private fun with(what: What?, value: Float): Int {
        fun of(part: What, now: Float) = if (part == what) value else now
        val hues = Hues(of(What.Hue, turn), of(What.Saturation, rich) / 100, of(What.Third, third) / 100)
        return if (square) Colour.fromHsv(hues) else Colour.fromHsl(hues)
    }

    override val name: String get() = "color_picker"
    override val wantedId: String get() = idOr(options.id, options.label, "color")
    override val stops: Int get() = 1
    override val holds: Boolean get() = canUse(0)
    override val upIsMore: Boolean get() = true
    override val idEnds: List<String> get() = listOf(HUE, SATURATION, LIGHT, VALUE, ALPHA).map { it.end }

    override fun labelOf(options: ArxColorPickerOptions): String = options.label

    override fun accept(last: ArxColorPickerOptions?, now: ArxColorPickerOptions) {
        val wanted = now.layout == ColorLayout.Square
        if (wanted != square) putHsl(turn, if (square) saturation.toFloat() else rich, if (square) light.toFloat() else third, wanted)
        // An app that says no saturation any more is as one that never said it: see assign()
        dropped = last != null && last.saturation >= 0 && now.saturation < 0
        part = part.coerceIn(0, asked.lastIndex)
    }

    private var dropped = false

    // The square is of HSV, all else of HSL
    private fun putHsl(hue: Float, saturation: Float, light: Float, square: Boolean) {
        this.square = square
        turn = hue
        rich = saturation
        third = light
        if (!square) return
        val half = light / 100
        val reach = saturation / 100 * min(half, 1 - half)
        rich = if (half + reach > 0) 200 * reach / (half + reach) else 0f
        third = 100 * (half + reach)
    }

    // What it says itself is what is so already, although its own numbers are finer
    override fun sayingOf(options: ArxColorPickerOptions): Any? = options.run { listOf(hue, saturation, light, alpha) }

    override fun assign(now: ArxColorPickerOptions, first: Boolean) {
        val hue = around(now.hue, 360)
        val light = now.light.coerceIn(0, 100)
        val saturation = if (now.saturation >= 0) min(now.saturation, 100) else if (rings && !dropped) this.saturation else 100
        dropped = false
        val alpha = if (now.alpha >= 0) min(now.alpha, 100) else 100
        if (hue == this.hue && light == this.light && saturation == this.saturation && alpha == this.alpha) return sayAgain()
        val was = fine
        // With a finger on one of them the others are as fine as they were, if these whole numbers are theirs
        val others = asked.any { hasHand(nameOf(it)) } && light == this.light && saturation == this.saturation
        if (others) turn = hue.toFloat() else if (hue != this.hue || light != this.light || saturation != this.saturation) putHsl(hue.toFloat(), saturation.toFloat(), light.toFloat(), square)
        val to = fine.copy(clear = if (alpha != this.alpha) Colour.alphaAt(alpha) else clear)
        become(was)
        be(to) { assign(now, false) }
    }

    // --- Its parts, and a finger that is ahead of the app

    private data class Fine(val turn: Float, val rich: Float, val third: Float, val clear: Int)

    private val fine: Fine get() = Fine(turn, rich, third, clear)

    private fun become(to: Fine) {
        turn = to.turn
        rich = to.rich
        third = to.third
        clear = to.clear
    }

    // What the app says it is. What a finger has goes by the finger, and what this says of it waits
    private fun be(to: Fine, again: () -> Unit) {
        val before = fine
        val (hue, saturation, third, alpha) = What.entries.map { waits(nameOf(it), again) }
        become(Fine(if (hue) turn else to.turn, if (saturation) rich else to.rich, if (third) this.third else to.third, if (alpha) clear else to.clear))
        if (fine != before) changed()
    }

    // It is what the finger says
    private fun sayAgain(): Unit = What.entries.forEach { outdated(nameOf(it)) }

    // What others and an app call it: "light"
    private fun nameOf(what: What): String = said(what).end.drop(1)

    private fun letterOf(what: What): String = letterFor(nameOf(what), word(said(what).letter))

    // Empty: whoever draws it writes that beside it
    private fun writtenOf(what: What): String = writtenName(nameOf(what), word(said(what).name))

    private fun can(what: What): Boolean = can(nameOf(what))

    override fun canUse(stop: Int): Boolean = asked.any(::can)

    // Of its parts the first from this one on that can be changed. As many as there are if there is none
    private fun firstFrom(index: Int): Int = (index until asked.size).firstOrNull { can(asked[it]) } ?: asked.size

    override fun partsChanged() {
        if (!holding || can(asked[part])) return
        val other = asked.indexOfFirst { can(it) && hasHand(nameOf(it)) } // A finger on the square goes on with the other way
        if (other >= 0) part = other else stage?.letGo()
    }

    // In a ring around the handle, on a square along the way that it goes, and else around the band
    override fun partMark(part: String): PartMark? {
        val index = asked.indexOfFirst { nameOf(it) == part }
        val what = asked.getOrNull(index) ?: return null
        val t = theme
        if (options.layout == ColorLayout.Ring) {
            val c = wide / 2
            if (t.tiny && index > 0) { // Its number is all that there is of it
                val half = t.small.cap
                return PartMark(Box(c - 2 * half, c - half, 4 * half, 2 * half), 0f)
            }
            val away = if (index == 0) hues else arcs - t.px(12) / 2
            val angle = if (index == 0) hue.toFloat() else start(index - 1) + sweep * valueOf(what) / 100
            return PartMark(Box(circleX(c, away, angle) - thumb, circleY(c, away, angle) - thumb, 2 * thumb, 2 * thumb), CIRCLE)
        }
        val box = area(what)
        if (onSquare(what)) return t.lineMark(box, box.x + rich * box.w / 100, box.bottom - third * box.h / 100, what == What.Third)
        return PartMark(box, min(box.w, box.h) / 2)
    }

    override fun taken() {
        part = min(firstFrom(0), asked.lastIndex)
    }

    override fun save(): Any? = arrayListOf(turn, rich, third, clear.toFloat(), if (square) 1f else 0f)

    override fun restore(saved: Any) {
        val all = (saved as? List<*>)?.filterIsInstance<Float>()?.takeIf { it.size == 5 } ?: return
        turn = all[0]
        rich = all[1]
        third = all[2]
        clear = all[3].toInt()
        square = all[4] > 0
    }

    /** Sets both from code. Doesn't call back. */
    public fun set(hue: Int, light: Int) {
        val turned = around(hue, 360)
        val lit = light.coerceIn(0, 100)
        if (turned == this.hue && lit == this.light) return sayAgain()
        val was = fine
        putHsl(turned.toFloat(), if (square) saturation.toFloat() else rich, lit.toFloat(), square)
        val to = fine
        become(was)
        be(to) { set(hue, light) }
    }

    /**
     * Sets it from code. It gives back exactly this colour until a person changes it. A ring that doesn't ask for the
     * saturation takes only its hue and how light it is. Doesn't call back.
     */
    public fun setRgba(rgba: Long) {
        if (rgba == this.rgba) return sayAgain() // It may be written with a hue that a grey doesn't have
        val to = read(rgba)
        be(if (saysNothingOfOthers(rgba, to)) fine else to) { setRgba(rgba) }
    }

    private fun read(rgba: Long): Fine {
        val rgb = Colour.rgbOf(rgba)
        val hues = if (square) Colour.toHsv(rgb) else Colour.toHsl(rgb)
        val alpha = if (options.alpha < 0) 255 else Colour.alphaOf(rgba)
        return if (rings) Fine(hues.hue, 100 * hues.saturation, 100 * hues.third, alpha) else Fine(around(hues.hue.roundToInt(), 360).toFloat(), 100f, round(100 * hues.third), alpha)
    }

    // One colour is the value of all parts. If it is what this has now but for what a finger has, it says nothing new of the others: it may be what the app was told a moment ago, and read from a
    // colour these would come out a little different
    private fun saysNothingOfOthers(rgba: Long, read: Fine): Boolean {
        val to = Colour.rgbOf(rgba)
        fun has(what: What) = hasHand(nameOf(what))
        if (has(What.Alpha)) return to == rgb
        if (options.alpha >= 0 && Colour.alphaOf(rgba) != clear) return false
        if (has(What.Saturation) && has(What.Third)) { // Both ways on the square: whether it is of this hue
            val same = Colour.fromHsv(Hues(turn, read.rich / 100, read.third / 100))
            return listOf(16, 8, 0).all { abs((same shr it and 255) - (to shr it and 255)) <= 2 }
        }
        val what = What.entries.firstOrNull(::has) ?: return false
        return (0..if (what == What.Hue) 359 else 100).any { with(what, it.toFloat()) == to }
    }

    private fun valueOf(what: What, of: Fine = fine): Int = when (what) {
        What.Hue -> around(of.turn.roundToInt(), 360)
        What.Saturation -> of.rich.roundToInt()
        What.Third -> of.third.roundToInt()
        What.Alpha -> Colour.percentOf(of.clear)
    }

    // Its name while it is set, the same after the label, its letter, and the end of its id
    private class Said(val name: Word, val part: Word, val letter: Word, val end: String)

    private fun said(what: What): Said = when (what) {
        What.Hue -> HUE
        What.Saturation -> SATURATION
        What.Third -> if (square) VALUE else LIGHT
        What.Alpha -> ALPHA
    }

    // False if that is what it was
    private fun one(what: What, value: Int): Boolean {
        val to = if (what == What.Hue) around(value, 360) else value.coerceIn(0, 100)
        if (to == valueOf(what) || !can(what)) return false
        outdated(nameOf(what))
        when (what) {
            What.Hue -> turn = to.toFloat()
            What.Saturation -> rich = to.toFloat()
            What.Third -> third = to.toFloat()
            What.Alpha -> clear = Colour.alphaAt(to)
        }
        return true
    }

    // What a person did: two at once on the square
    private fun put(vararg all: Pair<What, Int>): Boolean {
        if (all.count { (what, value) -> one(what, value) } == 0) return false
        tell()
        return true
    }

    private fun tell() {
        changed()
        options.onChange?.takeUnless { isGone }?.invoke(color, hue, saturation, light, alpha)
        options.onRgba?.takeUnless { isGone }?.invoke(rgba)
    }

    // Once around is where it was
    private fun by(what: What, steps: Int, each: Int): Boolean =
        put(what to valueOf(what) + (if (what == What.Hue) steps.rem(360) else steps.coerceIn(-100, 100)) * each)

    override fun turned(steps: Int) {
        val what = asked[part]
        by(what, steps, if (what == What.Hue) 4 else 2)
    }

    override fun nextPart(): Boolean {
        val next = firstFrom(part + 1)
        if (next >= asked.size) return false
        part = next
        return true
    }

    // --- How it looks

    private fun side(size: Float) = size * if (theme.tiny) 0.5f else 0.56f

    private val row: Float get() = if (theme.tiny) 10f else theme.px(52)

    override fun measure(width: Float?): Extent {
        val m = theme.metrics
        if (options.layout == ColorLayout.Sliders) {
            val wide = if (options.size > 0.dp) options.size.value else width ?: m.column.value
            return Extent(wide, row * (asked.size + 1) + if (m.tiny) 0f else theme.px(8))
        }
        val size = if (options.size > 0.dp) {
            options.size.value
        } else {
            min(width ?: m.wide, min(m.wide, m.high) - if (m.tiny) 2f else 2 * theme.px(30))
        }
        // With a label the square is as high as wide, to be in the middle of a circle. Without one it takes no more room
        // than it needs.
        return Extent(size, if (square && label.isEmpty() && !m.tiny) theme.px(22) + side(size) + theme.px(72) else size)
    }

    private val top: Float get() = if (!theme.tiny && label.isEmpty()) theme.px(22) else (wide - side(wide)) / 2 + if (theme.tiny) 1f else 0f

    private val ring: Float get() = if (theme.tiny) 5f else wide / 11

    // A small one has less between its parts: from 0 to 1
    private val less: Float get() = if (theme.tiny) 1f else min(1f, wide / theme.px(280))

    // How far from its middle that of the ring is. The handle is wider than the ring, and has all of its room in here, with the line around it while it is held
    private val hues: Float
        get() = wide / 2 - if (theme.tiny) 2 + ring / 2 else ring * HANDLE + theme.px(8) * less + theme.px(3) / 2

    // Where the arcs begin
    private val arcs: Float get() = hues - ring / 2 - theme.px(28) * less

    // Half of how wide a handle in the ring is
    private val thumb: Float get() = if (theme.tiny) 3f else ring * HANDLE

    // The square has corners, which a round screen has no room for beyond what is drawn
    override fun stopBox(stop: Int): Box {
        if (!square || theme.tiny) return bounds
        val box = area(What.Third)
        val last = area(if (options.alpha >= 0) What.Alpha else What.Hue)
        return Box(box.x, box.y, last.right - box.x, box.h).inset(-theme.px(14))
    }

    override fun stopRadius(stop: Int): Float = if (options.layout == ColorLayout.Ring) CIRCLE else min(theme.cardRadius, theme.px(16))

    override fun paint(pen: Pen): Unit = if (options.layout == ColorLayout.Ring) paintRing(pen) else paintAreas(pen)

    // The arcs are beside each other at the same distance from the middle. One alone is as it always was.
    private val sweep: Float get() = if (asked.size == 2) ARC_SWEEP else 360f / (asked.size - 1) - 32

    private fun start(arc: Int): Float = if (asked.size == 2) ARC_START else 196 + arc * 360f / (asked.size - 1)

    private fun paintRing(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val bit = t.skin.oneBit
        val c = wide / 2
        val radius = hues + ring / 2
        for (from in 0 until 360 step EACH) {
            val angle = from.toFloat()
            if (bit) {
                val long = from % 30 == 0
                val inner = radius - if (long) ring else ring / 2
                val thick = if (tiny) 1f else t.px(if (long) 4 else 2)
                pen.line(circleX(c, radius, angle), circleY(c, radius, angle), circleX(c, inner, angle), circleY(c, inner, angle), thick, Color.White, false)
            } else {
                // A little further than its own part, so that no gap shows between two
                pen.arc(c, c, radius, ring, angle, angle + EACH + 0.7f, colorOf(from + EACH / 2, 50), false)
            }
        }
        fun handle(angle: Float, away: Float, fill: Color, one: Int) {
            val x = circleX(c, away, angle)
            val y = circleY(c, away, angle)
            pen.part(can(asked[one]), Box(x - thumb, y - thumb, 2 * thumb, 2 * thumb)) { pen.handle(x, y, thumb, fill, part == one && held) }
        }
        handle(hue.toFloat(), radius - ring / 2, colorOf(hue, 50), 0)
        val now = asked[part]
        if (tiny) {
            if (options.emptyMiddle) return
            val words = (if (isLamp) "" else letterOf(now)) + valueOf(now)
            return pen.text(t.small, words, bounds, Align.Center, Color.White)
        }
        // The others, each from nothing to all of it. How light it is goes from black over the colour to white.
        val inner = arcs
        val thin = t.px(12)
        val steps = if (asked.size == 2) 18 else 12
        for (i in 1..asked.lastIndex) {
            val what = asked[i]
            for (k in 0 until steps) {
                val from = start(i - 1) + sweep * k / steps
                val to = start(i - 1) + sweep * (k + 1) / steps
                val end = to + if (k + 1 < steps) 0.8f else 0f
                val share = (k + 0.5f) / steps
                when {
                    bit -> pen.arc(c, c, inner, max(1f, thin * (k + 1) / steps), from, to, Color.White, false)
                    what == What.Alpha -> {
                        pen.arc(c, c, inner, thin / 2, from, end, CHEQUERS[k % 2], false)
                        pen.arc(c, c, inner - thin / 2, thin / 2, from, end, CHEQUERS[(k + 1) % 2], false)
                        pen.arc(c, c, inner, thin, from, to, color.copy(alpha = share), false)
                    }
                    else -> pen.arc(c, c, inner, thin, from, end, with(what, 100 * share).color, false)
                }
            }
            handle(start(i - 1) + sweep * valueOf(what) / 100, inner - thin / 2, if (what == What.Alpha) color.copy(alpha = clear / 255f) else color, i)
        }
        val core = inner - thin - t.px(40) * less // The arcs are as wide at any size
        if (bit && isLamp) {
            if (options.emptyMiddle) return
            val number = "$hue\u00B0"
            val half = inner - thin - t.px(4)
            if (t.title.width(number) <= 2 * half) return pen.text(t.title, number, bounds, Align.Center, Color.White)
            return writeWhole(pen, number, Box(c - half, c - half, 2 * half, 2 * half), Color.White)
        }
        if (!bit) {
            val disc = Box(c - core, c - core, 2 * core, 2 * core)
            if (clear < 255) pen.chequers(disc, CIRCLE, t.px(9))
            pen.rect(disc, CIRCLE, color.copy(alpha = clear / 255f))
            pen.circle(c, c, core, max(1f, t.px(2)), t.on(behind).pickerLine)
        }
        if (options.emptyMiddle) return
        if (!isLamp) return paintWords(pen, Box(c - core * 0.9f, c - t.px(30), core * 1.8f, t.px(60)))
        writeWhole(pen, label, Box(c - core * 0.8f, c - core * 0.6f, core * 1.6f, core * 1.2f), Colour.inkOn(rgb).color)
    }

    // In the middle of the ring: what the dial sets while it is held, or else what it is
    private fun paintWords(pen: Pen, box: Box) {
        val t = theme
        val bit = t.skin.oneBit
        val ink = if (bit) Color.White else Colour.inkOn(Colour.over(rgba, 0xCCCCCC)).color
        val what = asked[part]
        val telling = held
        val first = if (telling) writtenOf(what) else label
        val second = if (telling) "${valueOf(what)}${unitOf(what)}" else if (bit) colorWords(rgba) else ""
        if (second.isEmpty()) return writeWhole(pen, first, box, ink)
        // The number goes before the name of what it is of
        val face = if (telling && t.text.width(second) <= box.w) t.text else t.small
        if (face.width(second) > box.w) return
        val both = first.isNotEmpty() && t.small.width(first) <= box.w
        if (both) pen.text(t.small, first, box.copy(h = box.h / 2), Align.Center, ink)
        pen.text(face, second, if (both) box.copy(y = box.cy, h = box.h / 2) else box, Align.Center, ink)
    }

    // As large as it fits, in two lines at most, or not at all: three dots would say nothing in a place as small as this
    private fun writeWhole(pen: Pen, words: String, box: Box, ink: Color) {
        val t = theme
        for (count in 1..2) for (face in listOf(t.text, t.small)) {
            val lines = if (count == 1) listOf(words) else face.wrap(words, box.w, 2)
            val high = face.height(lines.size)
            // Whole words: what is between two lines is one space
            if (lines.size != count || lines.joinToString(" ") != words || high > box.h || lines.any { face.width(it) > box.w }) continue
            return pen.lines(face, lines, Box(box.x, box.cy - high / 2, box.w, high), Align.Center, ink)
        }
    }

    private fun unitOf(what: What) = if (what == What.Hue) "\u00B0" else "%"

    // The square and its bars are in the middle of a square, which fits a circle. Sliders are below each other.
    private fun area(what: What): Box {
        val t = theme
        val tiny = t.tiny
        if (square) {
            val side = side(wide)
            val bar = max(5f, wide * 0.085f)
            val gap = max(3f, wide * 0.04f)
            val left = (wide - side - (asked.size - 2) * (gap + bar)) / 2
            return when (what) {
                What.Hue -> Box(left + side + gap, top, bar, side)
                What.Alpha -> Box(left + side + 2 * gap + bar, top, bar, side)
                else -> Box(left, top, side, side)
            }
        }
        val high = if (tiny) 7f else t.px(26)
        val edge = if (tiny) 1f else t.px(12)
        val letter = t.body.width("G") + if (tiny) 3f else t.px(12)
        val number = t.small.width("000%") + if (tiny) 2f else t.px(12)
        val y = tall - (asked.size - asked.indexOf(what)) * row + (row - high) / 2
        return Box(edge + letter, y, wide - 2 * edge - letter - number, high)
    }

    private fun paintSquare(pen: Pen, box: Box) {
        val t = theme
        val bit = t.skin.oneBit
        val tiny = t.tiny
        if (bit) {
            pen.rect(box, 0f, Color.Black)
            pen.frame(box, 0f, Color.White, if (tiny) 1f else t.px(2))
        } else {
            pen.blend(box, 0f, listOf(Color.White, Colour.fromHsv(Hues(turn, 1f, 1f)).color), false)
            pen.blend(box, 0f, listOf(Color.Black, Color.Transparent), true)
        }
        val x = box.x + rich * box.w / 100
        val y = box.bottom - third * box.h / 100
        val active = held && (asked[part] == What.Saturation || asked[part] == What.Third)
        if (active) { // Along which way it goes
            val line = if (tiny) 1f else t.px(3)
            val way = if (asked[part] == What.Saturation) Box(box.x, y - line / 2, box.w, line) else Box(x - line / 2, box.y, line, box.h)
            pen.rect(way, 0f, if (bit) Color.White else Colour.inkOn(rgb).color)
        }
        val radius = if (tiny) 2f else t.px(14)
        pen.part(can(What.Saturation) || can(What.Third), Box(x - radius, y - radius, 2 * radius, 2 * radius)) { pen.handle(x, y, radius, color, active, roomBeside(x)) }
    }

    private fun paintAreas(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val ink = t.on(behind).text
        val now = asked[part]
        val edge = if (tiny) 1f else t.px(12)
        for (what in asked) {
            if (square && what == What.Third) continue
            val box = area(what)
            if (square && what == What.Saturation) {
                paintSquare(pen, box)
                continue
            }
            val band = when (what) {
                What.Hue -> HUES
                What.Alpha -> Ramp(listOf(color), clear = true)
                else -> Ramp(listOf(0f, 50f, 100f).map { with(what, it).color })
            }
            pen.band(box, band)
            val (x, y) = t.onBand(box, valueOf(what) / if (what == What.Hue) 359f else 100f)
            val fill = if (what == What.Hue) colorOf(hue, 50) else if (what == What.Alpha) Colour.over(rgba, CHEQUERS[0].rgb).color else color
            val radius = if (tiny) 2f else t.px(if (square) 14 else 13)
            pen.part(can(what), Box(x - radius, y - radius, 2 * radius, 2 * radius)) { pen.handle(x, y, radius, fill, held && now == what, roomBeside(x)) }
            if (square) continue
            val line = Box(edge, box.cy - row / 2, box.x, row)
            pen.part(can(what), line.copy(w = box.x - edge)) { pen.text(t.body, letterOf(what), line, Align.Left, ink) }
            val number = line.copy(x = box.right, w = wide - box.right - edge)
            pen.part(can(what), number) { pen.text(t.small, "${valueOf(what)}", number, Align.Right, ink) }
        }
        val said = if (held && square) listOf(if (tiny) letterOf(now) else writtenOf(now), "${valueOf(now)}${unitOf(now)}").filter(String::isNotEmpty).joinToString(" ") else colorWords(rgba)
        if (square) paintBelow(pen, said, ink) else paintAbove(pen, said, ink, edge)
    }

    private fun paintBelow(pen: Pen, said: String, ink: Color) {
        val t = theme
        val box = area(What.Third)
        if (t.tiny) return pen.text(t.small, said, Box(0f, box.bottom + 2, wide, tall - box.bottom - 2), Align.Center, ink)
        val high = max(t.px(34), t.text.cap + t.px(8))
        val words = t.text.width(said) + 1
        val swatch = if (t.skin.oneBit) 0f else t.px(44)
        val gap = if (swatch > 0) t.px(12) else 0f
        val left = (wide - words - swatch - gap) / 2
        val below = box.bottom + t.px(32)
        if (swatch > 0) pen.swatch(Box(left, below, swatch, high), min(t.controlRadius(high), t.px(12)), rgba, behind)
        pen.text(t.text, said, Box(left + swatch + gap, below, words, high), Align.Left, ink)
        pen.text(t.text, label, Box(wide / 5, 0f, wide * 3 / 5, box.y - t.px(20)), Align.Center, ink)
    }

    private fun paintAbove(pen: Pen, said: String, ink: Color, edge: Float) {
        val t = theme
        val high = t.px(34)
        val swatch = if (t.skin.oneBit) 0f else t.px(44)
        if (swatch > 0) {
            pen.swatch(Box(wide - edge - swatch, (row - high) / 2, swatch, high), min(t.controlRadius(high), t.px(12)), rgba, behind)
        }
        val right = wide - edge - swatch - if (swatch > 0) t.px(12) else 0f
        val words = t.body.width(said) + 1
        pen.text(t.body, said, Box(right - words, 0f, words, row), Align.Right, ink)
        pen.text(t.body, label, Box(edge, 0f, right - words - edge - t.metrics.gap, row), Align.Left, ink)
    }

    // --- A finger

    // Takes hold of what is there. False if that is nothing.
    private fun gripAt(x: Float, y: Float): Boolean {
        grip = if (options.layout != ColorLayout.Ring) {
            asked.indices.lastOrNull { area(asked[it]).inset(-if (theme.tiny) 1f else theme.px(8)).contains(x, y) } ?: -1
        } else {
            val dx = x - wide / 2
            val dy = y - wide / 2
            val away = sqrt(dx * dx + dy * dy)
            val edge = hues - ring / 2 - theme.px(12) * less
            when {
                away > edge -> 0
                away <= edge - theme.px(62) * less -> -1
                asked.size == 2 -> 1
                // The arc on this side
                else -> 1 + ((degrees(dx, dy) + 180).mod(360f) * (asked.size - 1) / 360).toInt().coerceIn(0, asked.size - 2)
            }
        }
        if (grip < 0) return false
        // Of the two ways on a square one may be dim
        if (!can(asked[grip])) grip = if (onSquare(asked[grip])) asked.indexOfFirst { onSquare(it) && can(it) } else -1
        return grip >= 0
    }

    private fun onSquare(what: What) = square && (what == What.Saturation || what == What.Third)

    private fun follow(x: Float, y: Float, first: Boolean) {
        val what = asked.getOrNull(grip) ?: return
        // It only came down there. A drag says so
        if (!first) for (one in if (onSquare(what)) listOf(What.Saturation, What.Third) else listOf(what)) if (can(one)) fingerHas(nameOf(one))
        if (options.layout != ColorLayout.Ring) {
            val box = area(what)
            if (square && (what == What.Saturation || what == What.Third)) {
                put(
                    What.Saturation to (100 * (x - box.x) / box.w).roundToInt().coerceIn(0, 100),
                    What.Third to (100 * (box.bottom - y) / box.h).roundToInt().coerceIn(0, 100),
                )
            } else {
                put(what to (theme.shareAt(box, x, y) * if (what == What.Hue) 359 else 100).roundToInt())
            }
            return
        }
        val angle = degrees(x - wide / 2, y - wide / 2)
        if (what == What.Hue) {
            put(what to angle.roundToInt())
            return
        }
        // Half of the gap before it belongs to its start
        val before = if (asked.size == 2) 45f else (360 - sweep) / 2
        val along = (angle - start(grip - 1) + before).mod(360f) - before
        val to = ((along / sweep).coerceIn(0f, 1f) * 100).roundToInt()
        // Not across the gap from one end to the other
        if (first || abs(to - valueOf(what)) < 50) put(what to to)
    }

    override fun touch(touch: Touch): Boolean {
        if (touch.phase != Touch.Phase.Drag) return false
        if (!touch.dragging) {
            if (!gripAt(touch.x - touch.dx, touch.y - touch.dy)) return false
            if (!takeDial()) return true
            part = grip
        }
        follow(touch.x, touch.y, false)
        return true
    }

    override fun tapped(x: Float, y: Float) {
        reach(0) {
            if (gripAt(x, y)) {
                part = grip
                follow(x, y, true)
            }
        }
    }

    // --- To others

    override fun describe(): List<Affordance> = asked.map { what ->
        val said = said(what)
        about(Kind.Range).copy(
            id = id + said.end,
            label = if (label.isEmpty()) heardName(nameOf(what), word(said.name)) else word(Word.LabelAndPart, label, heardName(nameOf(what), word(said.part))),
            value = valueOf(what).toFloat(),
            max = if (what == What.Hue) 359f else 100f,
            unit = unitOf(what),
        ).unless(nameOf(what))
    }

    override fun voice(): Voice? = if (label.isEmpty()) null else Voice(label, state = colorWords(rgba))

    override fun voices(): List<Voice> =
        describe().mapIndexed { i, one -> voiceOf(one) { Box(0f, tall / asked.size * i, wide, tall / asked.size) } }

    override fun perform(id: String, operation: Operation): Outcome {
        val what = asked.getOrNull(describe().indexOfFirst { it.id == id }) ?: return Outcome.Unknown
        val most = if (what == What.Hue) 359f else 100f
        when (operation) {
            is Operation.Set -> {
                // A whole colour, whichever part it is said to
                if (operation.option.isNotEmpty()) return if (isLamp) Outcome.BadArguments else takeAll(operation.option)
                val to = operation.value
                if (!to.isFinite() || !isLamp && (to < 0 || to > most)) return Outcome.BadArguments
                put(what to to.coerceIn(0f, most).roundToInt())
            }
            is Operation.Nudge -> {
                if (!by(what, operation.steps, 1)) return Outcome.NoEffect
            }
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }

    private fun takeAll(text: String): Outcome {
        val (to, form) = Colour.parse(text)?.takeIf { text.startsWith("#") } ?: return Outcome.BadArguments
        if (form.hasAlpha && options.alpha < 0) return Outcome.BadArguments
        val before = rgba
        // Half of a colour is another colour: with a part that can't be changed it is all of it or nothing
        if (to != before && read(to).let { all -> asked.any { !can(it) && valueOf(it, all) != valueOf(it) } }) return Outcome.NoEffect
        setRgba(to)
        if (rgba != before) tell()
        return Outcome.Done
    }

    public companion object {
        private const val EACH = 6

        // How wide a handle is to either side, of how wide the ring is
        private const val HANDLE = 0.62f

        private val HUE = Said(Word.Hue, Word.PartHue, Word.HueLetter, "-hue")
        private val SATURATION = Said(Word.Saturation, Word.PartSaturation, Word.SaturationLetter, "-saturation")
        private val LIGHT = Said(Word.Lightness, Word.PartLightness, Word.LightnessLetter, "-light")
        private val VALUE = Said(Word.ColorValue, Word.PartColorValue, Word.ColorValueLetter, "-value")
        private val ALPHA = Said(Word.Alpha, Word.PartAlpha, Word.AlphaLetter, "-alpha")

        /** The colour of a [hue] and how [light] it is, with all its saturation. */
        public fun colorOf(hue: Int, light: Int): Color = Colour.fromHsl(Hues(hue.toFloat(), 1f, light / 100f)).color
    }
}

/**
 * A colour by its hue and how light it is, and if wanted by its saturation and alpha, as a ring, a square or sliders.
 * [ArxColorPickerOptions] says what each option does. What is given as [hue], [light], [saturation] and [alpha] is so: if
 * the app doesn't take over a change that it is told, that is undone.
 */
@Composable
public fun ArxColorPicker(
    hue: Int,
    light: Int,
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    size: Dp = 0.dp,
    saturation: Int = -1,
    alpha: Int = -1,
    layout: ColorLayout = ColorLayout.Ring,
    emptyMiddle: Boolean = false,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    disabledParts: List<DisabledPart> = emptyList(),
    markedPart: String = "",
    markedPartHeld: Boolean = false,
    partNames: List<PartName> = emptyList(),
    state: ArxColorPickerState = remember { ArxColorPickerState() },
    onRgba: ((Long) -> Unit)? = null,
    onChange: ((rgb: Color, hue: Int, saturation: Int, light: Int, alpha: Int) -> Unit)? = null,
) {
    val options = ArxColorPickerOptions(label, id, hue, light, size, onChange, saturation, alpha, layout, emptyMiddle, onRgba, changed, now, disabledParts, markedPart, markedPartHeld, partNames)
    state.Present(options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Said, null)
}

/**
 * The same with a colour of its own. The [state] has it, knows where it starts, and keeps it when the activity is made
 * again.
 *
 * @param asksSaturation a ring asks for the saturation too. The other layouts always do.
 * @param asksAlpha it asks for the alpha channel too.
 */
@Composable
public fun ArxColorPicker(
    modifier: Modifier = Modifier,
    label: String = "",
    id: String = "",
    size: Dp = 0.dp,
    asksSaturation: Boolean = false,
    asksAlpha: Boolean = false,
    layout: ColorLayout = ColorLayout.Ring,
    emptyMiddle: Boolean = false,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    disabledParts: List<DisabledPart> = emptyList(),
    markedPart: String = "",
    markedPartHeld: Boolean = false,
    partNames: List<PartName> = emptyList(),
    state: ArxColorPickerState = rememberArxColorPickerState(),
    onRgba: ((Long) -> Unit)? = null,
    onChange: ((rgb: Color, hue: Int, saturation: Int, light: Int, alpha: Int) -> Unit)? = null,
) {
    val options = ArxColorPickerOptions(
        label = label,
        id = id,
        size = size,
        onChange = onChange,
        saturation = if (asksSaturation) 100 else -1,
        alpha = if (asksAlpha) 100 else -1,
        layout = layout,
        emptyMiddle = emptyMiddle,
        onRgba = onRgba,
        changed = changed,
        now = now,
        disabledParts = disabledParts,
        markedPart = markedPart,
        markedPartHeld = markedPartHeld,
        partNames = partNames,
    )
    state.Present(options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Own, null)
}

/** The state of an [ArxColorPicker] that has a colour of its own. It is kept when the activity is made again. */
@Composable
public fun rememberArxColorPickerState(hue: Int = 0, light: Int = 50, saturation: Int = 100, alpha: Int = 100): ArxColorPickerState =
    rememberState({ ArxColorPickerState() }) { ArxColorPickerState(hue, light, saturation, alpha) }
