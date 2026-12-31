package net.arxenal.math

import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** How a colour is written. */
public enum class ColourForm(
    /** Whether it has an alpha channel. */
    public val hasAlpha: Boolean,
) {
    /** `#fa0`. */
    Rgb(false),

    /** `#fa08`. */
    Rgba(true),

    /** `#ffaa00`. */
    RrGgBb(false),

    /** `#ffaa0088`. */
    RrGgBbAa(true),
}

/** A colour by its hue in degrees, and two shares from 0 to 1: saturation and value, or saturation and lightness. */
public data class Hues(val hue: Float, val saturation: Float, val third: Float)

/**
 * Colours as numbers. One with an alpha channel is a [Long], 0xRRGGBBAA, and one without an [Int], 0xRRGGBB: so neither
 * is taken for the other.
 */
public object Colour {
    /** The colour and how it was written, or null if the text isn't one. */
    public fun parse(text: String): Pair<Long, ColourForm>? {
        val digits = text.removePrefix("#")
        val form = when (digits.length) {
            3 -> ColourForm.Rgb
            4 -> ColourForm.Rgba
            6 -> ColourForm.RrGgBb
            8 -> ColourForm.RrGgBbAa
            else -> return null
        }
        if (digits.any { hexValue(it) < 0 }) return null
        val all = if (digits.length <= 4) digits.map { "$it$it" }.joinToString("") else digits
        return (if (form.hasAlpha) all else all + "ff").toLong(16) to form
    }

    /** The colour without its alpha channel. */
    public fun rgbOf(rgba: Long): Int = (rgba shr 8).toInt() and 0xFFFFFF

    /** The alpha channel, from 0 to 255. */
    public fun alphaOf(rgba: Long): Int = (rgba and 255).toInt()

    /** A colour with an alpha channel. */
    public fun withAlpha(rgb: Int, alpha: Int): Long = (rgb.toLong() and 0xFFFFFF) shl 8 or alpha.coerceIn(0, 255).toLong()

    /** `#rrggbb`. */
    public fun rgbText(rgb: Int): String = "#" + hexText(rgb and 0xFFFFFF, 6)

    /** `#rrggbbaa`. */
    public fun rgbaText(rgba: Long): String = "#" + rgba.toString(16).padStart(8, '0')

    /**
     * Writes a colour in a form. One that isn't opaque always gets its alpha channel, and one that the short forms can't
     * say is written in full.
     */
    public fun text(rgba: Long, form: ColourForm): String {
        val alpha = form.hasAlpha || alphaOf(rgba) != 255
        val full = if (alpha) rgbaText(rgba) else rgbText(rgbOf(rgba))
        val brief = form == ColourForm.Rgb || form == ColourForm.Rgba
        val twice = rgbaText(rgba).drop(1).chunked(2).all { it[0] == it[1] }
        return if (brief && twice) "#" + full.drop(1).filterIndexed { i, _ -> i % 2 == 0 } else full
    }

    /** An alpha channel of 0 to 255 in percent. */
    public fun percentOf(alpha: Int): Int = (alpha.coerceIn(0, 255) * 100 + 127) / 255

    /** Percent as an alpha channel of 0 to 255. */
    public fun alphaAt(percent: Int): Int = (percent.coerceIn(0, 100) * 255 + 50) / 100

    /** Reads `40` or `40%`. Null for anything that isn't from 0 to 100. */
    public fun parsePercent(text: String): Int? {
        val digits = text.removeSuffix("%")
        if (digits.isEmpty() || digits.any { it !in '0'..'9' }) return null
        return digits.trimStart('0').ifEmpty { "0" }.takeIf { it.length <= 3 }?.toInt()?.takeIf { it <= 100 }
    }

    private fun parts(rgb: Int) = listOf(16, 8, 0).map { (rgb shr it and 255) / 255f }

    private fun hueOf(rgb: Int): Float {
        val (r, g, b) = parts(rgb)
        val most = maxOf(r, g, b)
        val span = most - minOf(r, g, b)
        if (span <= 0) return 0f
        val sixth = when (most) {
            r -> (g - b) / span
            g -> 2 + (b - r) / span
            else -> 4 + (r - g) / span
        }
        return (60 * if (sixth < 0) sixth + 6 else sixth).let { if (it >= 360) 0f else it }
    }

    // From 0 to 1, whatever it was
    private fun share(value: Float) = if (value > 0) min(value, 1f) else 0f

    // From the least part to the most, by the hue
    private fun fromHue(hue: Float, least: Float, most: Float): Int {
        val around = (if (hue.isFinite()) hue else 0f).mod(360f)
        return listOf(0f, 120f, 240f).fold(0) { rgb, own ->
            val away = abs(around - own) // 1 around its own hue, 0 on the other side
            val near = if (away > 180) 360 - away else away
            rgb shl 8 or (255 * share(least + (most - least) * share(2 - near / 60))).roundToInt()
        }
    }

    /** As hue, saturation and value. */
    public fun toHsv(rgb: Int): Hues {
        val all = parts(rgb)
        val most = all.max()
        return Hues(hueOf(rgb), if (most > 0) share((most - all.min()) / most) else 0f, most)
    }

    /** As hue, saturation and lightness. */
    public fun toHsl(rgb: Int): Hues {
        val all = parts(rgb)
        val most = all.max()
        val least = all.min()
        val sum = most + least
        return Hues(hueOf(rgb), if (most > least) share((most - least) / if (sum <= 1) sum else 2 - sum) else 0f, sum / 2)
    }

    /** From hue, saturation and value. A hue goes around, the others stay between 0 and 1. */
    public fun fromHsv(color: Hues): Int {
        val value = share(color.third)
        return fromHue(color.hue, value * (1 - share(color.saturation)), value)
    }

    /** From hue, saturation and lightness. */
    public fun fromHsl(color: Hues): Int {
        val light = share(color.third)
        val reach = share(color.saturation) * min(light, 1 - light)
        return fromHue(color.hue, light - reach, light + reach)
    }

    /** What is seen of a colour on a [ground]. */
    public fun over(rgba: Long, ground: Int): Int {
        val alpha = alphaOf(rgba)
        return listOf(16, 8, 0).fold(0) { rgb, shift ->
            val own = rgbOf(rgba) shr shift and 255
            rgb shl 8 or (own * alpha + (ground shr shift and 255) * (255 - alpha) + 127) / 255
        }
    }

    // Close to sRGB's curve
    private fun linear(x: Float) = x * (x * (x * 0.305306011f + 0.682171111f) + 0.012522878f)

    /** How much light a colour gives, from 0 to 1, by WCAG's weights. */
    public fun luminance(rgb: Int): Float {
        val (r, g, b) = parts(rgb)
        return 0.2126f * linear(r) + 0.7152f * linear(g) + 0.0722f * linear(b)
    }

    /** How far apart two colours are by WCAG's measure, from 1 to 21. Text needs 4.5. */
    public fun contrast(a: Int, b: Int): Float {
        val x = luminance(a) + 0.05f
        val y = luminance(b) + 0.05f
        return max(x, y) / min(x, y)
    }

    /** So many percent of the way from one to the other. */
    public fun mix(from: Int, to: Int, percent: Int): Int = listOf(16, 8, 0).fold(0) { all, shift ->
        val a = from shr shift and 0xFF
        all or (a + ((to shr shift and 0xFF) - a) * percent / 100 shl shift)
    }

    /** The colour, or as little further from what is [behind] it as it takes to be read there: 4.5 for text, 3 for marks. */
    public fun readable(rgb: Int, behind: Int, atLeast: Float): Int {
        val end = if (contrast(0xFFFFFF, behind) >= contrast(0, behind)) 0xFFFFFF else 0
        return (0 until 100 step 10).map { mix(rgb, end, it) }.firstOrNull { contrast(it, behind) >= atLeast } ?: end
    }

    /** What to write with on a colour: black or white. */
    public fun inkOn(rgb: Int): Int = if (contrast(0xFFFFFF, rgb) > contrast(0, rgb)) 0xFFFFFF else 0
}
