package net.arxenal

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.unit.Density
import net.arxenal.math.Units
import kotlin.math.max

// One size of letters, and what is needed to put its capitals exactly in the middle. All in dp.
internal abstract class Face(
    // Height of capitals
    val cap: Float,
) {
    // From baseline to baseline in a paragraph. Fonts disagree about it, so it follows the letters instead.
    val line: Float = if (cap < 9) cap + 4 else cap * 1.9f

    abstract fun width(text: String): Float

    // For the text fields of the system, which draw their letters themselves
    open val style: TextStyle get() = TextStyle.Default

    abstract fun DrawScope.write(text: String, left: Float, baseline: Float, color: Color, alpha: Float)
}

// What there is before a screen is measured, and in tests of what components do
internal class PlainFace(private val size: Float) : Face(size * 0.7f) {
    override fun width(text: String): Float = text.length * size * 0.55f

    override fun DrawScope.write(text: String, left: Float, baseline: Float, color: Color, alpha: Float) = Unit
}

internal class MeasuredFace(
    private val measurer: TextMeasurer,
    override val style: TextStyle,
    private val screen: Density,
    // How high capitals are, as a part of the size
    capitals: Float,
) : Face(with(screen) { style.fontSize.toPx() } * capitals / screen.density) {
    private fun layout(text: String): TextLayoutResult =
        measurer.measure(text, style, softWrap = false, maxLines = 1, density = screen)

    override fun width(text: String): Float = if (text.isEmpty()) 0f else layout(text).size.width / screen.density

    override fun DrawScope.write(text: String, left: Float, baseline: Float, color: Color, alpha: Float) {
        val laid = layout(text)
        drawText(laid, color, Offset(left * screen.density, baseline * screen.density - laid.firstBaseline), alpha)
    }
}

private fun String.lettersUntil(end: Int): Int = if (end in 1 until length && this[end].isLowSurrogate()) end - 1 else end

// How many characters of the text fit, in whole letters
private fun Face.fitting(text: String, width: Float): Int {
    if (width(text) <= width) return text.length
    var low = 0
    var high = text.length
    while (high - low > 1) {
        val middle = (low + high) / 2
        if (width(text.substring(0, middle)) <= width) low = middle else high = middle
    }
    return text.lettersUntil(low)
}

// How many were cut so far, for a test that looks for what nobody can read
internal var textsCut = 0

// Whether it is seen whole in so much room, asked before anything is laid out
internal fun Face.fits(text: String, room: Float): Boolean = text.isEmpty() || width(text) <= max(0f, room)

// The text, or as much of it as fits
internal fun Face.fit(text: String, width: Float): String {
    // A little more than there is, as widths come from rounding twice
    if (width(text) <= width + 1) return text
    textsCut++
    val rest = width - width(DOTS)
    if (rest < 0) return ""
    return text.substring(0, fitting(text, rest)).trimEnd() + DOTS
}

private const val DOTS = "\u2026"

// Broken at spaces, and inside words that are too long. The last line is cut if there would be more.
// [ofValue]: an address has no spaces, so it is broken after one of its signs, and not in the middle of a number
internal fun Face.wrap(text: String, width: Float, most: Int, ofValue: Boolean = false): List<String> {
    val lines = mutableListOf<String>()
    var at = 0
    while (at < text.length && lines.size < most) {
        val broken = text.indexOf('\n', at)
        val end = if (broken < 0) text.length else broken
        if (lines.size == most - 1) {
            val rest = text.substring(at, end)
            val more = broken >= 0 && end + 1 < text.length
            if (more) textsCut++
            lines += fit(if (more) rest + DOTS else rest, width)
            break
        }
        var fits = at + fitting(text.substring(at, end), width)
        if (fits >= end) {
            lines += text.substring(at, end)
            at = end + if (broken >= 0) 1 else 0
            continue
        }
        var space = fits
        while (space > at && text[space] != ' ') space--
        var sign = if (ofValue && space == at) fits else at
        while (sign > at && text[sign - 1] !in Sizes.SIGNS) sign--
        if (space > at) {
            fits = space
        } else if (sign > at) {
            fits = sign
        } else if (fits == at) {
            fits = text.offsetByCodePoints(at, 1) // Not even one letter fits: go on anyway
        }
        lines += text.substring(at, fits)
        at = fits
        while (at < end && text[at] == ' ') at++
    }
    return lines
}

internal fun Face.height(lines: Int): Float = if (lines == 0) 0f else (lines - 1) * line + cap

// As many digits after the point as the step has: 0.5 gives 21.5. What isn't a number isn't known
internal fun numberText(value: Float, step: Float, unit: String = ""): String = Units.text(value, step, unit)

// 50%, 21 degrees, but 5 min
internal fun unitAfter(unit: String): String = Units.after(unit)

internal fun initials(name: String): String =
    name.split(' ').filter(String::isNotEmpty).take(2)
        .joinToString("") { it.substring(0, it.offsetByCodePoints(0, 1)) }.uppercase()

internal fun clockText(seconds: Float): String {
    val all = seconds.toInt().coerceAtLeast(0)
    return "${all / 60}:${(all % 60).toString().padStart(2, '0')}"
}

/** The id that a label becomes: "Living room" is `living-room`. */
public fun idOf(label: String): String {
    val id = StringBuilder()
    for (letter in label) {
        val lower = if (letter in 'A'..'Z') letter.lowercaseChar() else letter
        if (lower in 'a'..'z' || lower in '0'..'9' || lower == '_' || lower == '-') {
            id.append(lower)
        } else if (id.isNotEmpty() && id.last() != '-') {
            id.append('-')
        }
        if (id.length == 48) break // Leaves room for a number and what components add
    }
    return id.trimEnd('-').toString()
}

/**
 * An id with at most 64 letters. A longer one, made of several, keeps its first 55 and ends with a hyphen and eight digits for all of it, as what
 * makes two different is often at their end: the FNV-1a of its bytes in 32 bits. The registry does this by itself.
 */
public fun fittedId(id: String): String {
    val bytes = id.encodeToByteArray()
    if (bytes.size <= LONGEST_ID) return id
    val all = bytes.fold(0x811C9DC5u) { sum, one -> (sum xor (one.toUInt() and 0xFFu)) * 0x01000193u }
    return bytes.decodeToString(0, LONGEST_ID - 9) + "-" + all.toString(16).padStart(8, '0')
}

// An end of a scale, or another one if it isn't a number that anything can be drawn with
internal fun Float.or(other: Float): Float = if (isFinite()) this else other

private const val LONGEST_ID = 64

// Ids that differ from each other: the second "intro" is `intro-2`. Without one it is its place, such as `item-3`.
internal fun unique(wanted: List<String>, what: String = "item"): List<String> {
    val taken = HashSet<String>(wanted.size * 2)
    val times = HashMap<String, Int>()
    return wanted.mapIndexed { i, one ->
        val base = one.ifEmpty { "$what-${i + 1}" }
        var id = base
        while (!taken.add(id)) {
            val number = (times[base] ?: 1) + 1
            times[base] = number
            id = "$base-$number"
        }
        id
    }
}
