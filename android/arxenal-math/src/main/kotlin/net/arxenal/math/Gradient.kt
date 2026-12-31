package net.arxenal.math

/** One colour of a gradient. */
public data class GradientStop(
    /** Where it is, from 0 to 1. */
    val at: Float,
    /** The colour with its alpha channel: 0xRRGGBBAA. */
    val rgba: Long,
)

/** Colours along a line. */
public object Gradient {
    /** As few colours as it can have. */
    public const val LEAST: Int = 2

    /** As many as it can have. */
    public const val MOST: Int = 8

    // "40%" or "12.5%"
    private val PLACE = Regex("""\d[\d.]{0,6}%""")

    private fun placeOf(text: String): Float? {
        if (!PLACE.matches(text) || text.count { it == '.' } > 1) return null
        return text.dropLast(1).toFloat().takeIf { it <= 100 }?.let { it / 100 }
    }

    /**
     * Reads a gradient such as `#ff0000 0%, #0000ff 100%`: from 2 to 8 colours as [Colour.parse] reads them, each with its place, in
     * order. Without any places they are at equal distances. Null for anything else.
     */
    public fun parse(text: String): List<GradientStop>? {
        val all = text.split(',').map { it.trim(' ') }
        if (all.size !in LEAST..MOST) return null
        val colors = all.map { Colour.parse(it.substringBefore(' '))?.first ?: return null }
        val places = all.map { it.substringAfter(' ', "").trim(' ') }
        if (places.all(String::isEmpty)) return colors.mapIndexed { i, one -> GradientStop(i.toFloat() / colors.lastIndex, one) }
        val at = places.map { placeOf(it) ?: return null }
        return if (at.zipWithNext().any { (a, b) -> b < a }) null else colors.zip(at) { one, place -> GradientStop(place, one) }
    }

    /** Writes it. Places have at most one digit after the point. */
    public fun text(stops: List<GradientStop>, alpha: Boolean): String = stops.joinToString { one ->
        val tenths = Math.round(one.at * 1000)
        val color = if (alpha) Colour.rgbaText(one.rgba) else Colour.rgbText(Colour.rgbOf(one.rgba))
        "$color ${tenths / 10}${if (tenths % 10 != 0) ".${tenths % 10}" else ""}%"
    }

    /** The colour at a place. Each channel goes straight from one to the next, alpha too. */
    public fun at(stops: List<GradientStop>, share: Float): Long {
        val next = stops.indexOfFirst { it.at > share }
        if (next < 0) return stops.lastOrNull()?.rgba ?: 0
        if (next == 0) return stops[0].rgba
        val a = stops[next - 1]
        val b = stops[next]
        val part = (share - a.at) / (b.at - a.at)
        return listOf(24, 16, 8, 0).fold(0L) { all, shift ->
            val from = (a.rgba shr shift and 255).toFloat()
            val to = (b.rgba shr shift and 255).toFloat()
            all or (Math.round(from + (to - from) * part).toLong() shl shift)
        }
    }

    /** One in the middle of the widest gap, in the colour that is there. The first of equal ones. */
    public fun between(stops: List<GradientStop>): GradientStop {
        val ends = listOf(0f) + stops.map { it.at } + 1f // Also before the first and after the last
        var widest = -1f
        var middle = 0.5f
        for ((from, to) in ends.zipWithNext()) {
            if (to - from <= widest + 1e-6f) continue
            widest = to - from
            middle = (from + to) / 2
        }
        val place = Math.round(middle * 100) / 100f
        return GradientStop(place, at(stops, place))
    }
}

/** The colours of a gradient. A dial moves each by a percent, as far as its neighbours. */
public class GradientParts(private val alpha: Boolean = false) : Parts<List<GradientStop>>() {
    override val start: List<GradientStop> = listOf(GradientStop(0f, 0x000000FF), GradientStop(1f, 0xFFFFFFFF))

    override fun read(text: String): List<GradientStop>? = if (whyNot(text) == null) Gradient.parse(text) else null

    override fun write(value: List<GradientStop>): String = Gradient.text(value, alpha)

    override fun same(a: List<GradientStop>, b: List<GradientStop>): Boolean = write(a) == write(b)

    override fun whyNot(text: String): String? {
        val all = Gradient.parse(text) ?: return if (text.isEmpty()) "required" else "not_a_gradient"
        return if (!alpha && all.any { Colour.alphaOf(it.rgba) < 255 }) "no_alpha_here" else null
    }

    // And a place to add one
    override fun count(value: List<GradientStop>): Int = minOf(value.size + 1, Gradient.MOST)

    /** The value with one of its colours elsewhere, as far as its neighbours. */
    public fun moved(value: List<GradientStop>, part: Int, to: Float): List<GradientStop> {
        val from = if (part > 0) value[part - 1].at else 0f
        val end = if (part < value.lastIndex) value[part + 1].at else 1f
        return value.mapIndexed { i, one -> if (i == part) one.copy(at = to.coerceIn(from, end)) else one }
    }

    override fun turned(value: List<GradientStop>, part: Int, steps: Int, place: Int): List<GradientStop> =
        if (part > value.lastIndex) value else moved(value, part, Units.stepped(value[part].at * 100, 1f, steps.coerceIn(-100, 100)) / 100)

    // It can only be pasted
    override fun entered(value: List<GradientStop>, part: Int, typed: String): List<GradientStop>? = null

    override fun emptied(value: List<GradientStop>, part: Int): List<GradientStop> = value
}
