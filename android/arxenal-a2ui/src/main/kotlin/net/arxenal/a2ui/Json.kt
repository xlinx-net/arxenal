package net.arxenal.a2ui

import java.math.BigDecimal
import java.math.MathContext
import java.math.RoundingMode
import kotlin.math.abs
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive

// Null in Kotlin is what isn't there, and JsonNull is null

internal fun words(text: String): JsonPrimitive = JsonPrimitive(text)

// One form for each number, so that two that are the same are equal: 21 and 21.0
internal fun number(value: Double): JsonPrimitive = when {
    !value.isFinite() -> JsonNull
    abs(value) <= MOST_EXACT && value == value.toLong().toDouble() -> JsonPrimitive(value.toLong())
    else -> JsonPrimitive(value)
}

internal val JsonElement?.isNothing: Boolean get() = this == null || this === JsonNull

internal val JsonElement?.asText: String? get() = (this as? JsonPrimitive)?.takeIf { it.isString }?.content

internal val JsonElement?.asYesNo: Boolean? get() = (this as? JsonPrimitive)?.takeIf { !it.isString }?.content?.let { if (it == "true") true else if (it == "false") false else null }

internal val JsonElement?.asNumber: Double?
    get() = (this as? JsonPrimitive)?.takeIf { !it.isString && it !== JsonNull && asYesNo == null }?.content?.toDoubleOrNull()

internal val JsonElement?.asWhole: Double? get() = asNumber?.takeIf { it == Math.floor(it) }

internal class NoJson : Exception()

// Everything in one form. What is no JSON at all, which a parser that isn't strict lets through, isn't taken
internal fun tidy(value: JsonElement): JsonElement = when (value) {
    is JsonObject -> JsonObject(value.mapValues { tidy(it.value) })
    is JsonArray -> JsonArray(value.map(::tidy))
    JsonNull -> JsonNull
    is JsonPrimitive -> when {
        value.isString -> words(value.content)
        value.content == "true" || value.content == "false" -> JsonPrimitive(value.content == "true")
        else -> number(value.content.toDoubleOrNull() ?: throw NoJson())
    }
}

/** A number as JavaScript writes it: as short as it can be and still be read as the same one. */
internal fun numberText(value: Double): String {
    if (value.isNaN()) return "NaN"
    if (value.isInfinite()) return if (value > 0) "Infinity" else "-Infinity"
    if (abs(value) <= MOST_EXACT && value == value.toLong().toDouble()) return value.toLong().toString()
    if (value < 0) return "-" + numberText(-value)
    val short = shortest(value)
    val digits = short.unscaledValue().toString().trimEnd('0')
    // Where the point is, counted from the first digit
    val point = short.precision() - short.scale()
    return when {
        point in digits.length..21 -> digits + "0".repeat(point - digits.length)
        point in 1..21 -> digits.substring(0, point) + "." + digits.substring(point)
        point in -5..0 -> "0." + "0".repeat(-point) + digits
        else -> (if (digits.length == 1) digits else digits[0] + "." + digits.substring(1)) + "e" + (if (point > 0) "+" else "") + (point - 1)
    }
}

// Not what the platform writes: older versions of Android give more digits than it takes
internal fun shortest(value: Double): BigDecimal {
    val exact = BigDecimal(value)
    for (digits in 1..17) {
        listOf(RoundingMode.DOWN, RoundingMode.UP).map { exact.round(MathContext(digits, it)) }
            .filter { it.toDouble() == value }.minByOrNull { (it - exact).abs() }?.let { return it }
    }
    return exact
}

internal fun codePoints(text: String): IntArray = text.codePoints().toArray()

/** How many letters there are. One may take two places in a text of Kotlin's. */
internal fun lettersIn(text: String): Int = text.codePointCount(0, text.length)

/** A value as a text. */
internal fun textOf(value: JsonElement?): String = when (value) {
    null, JsonNull -> ""
    is JsonPrimitive -> value.asNumber?.let(::numberText) ?: value.content
    else -> buildString { write(value) }
}

// JSON without spaces, as JSON.stringify writes it
private fun StringBuilder.write(value: JsonElement) {
    when (value) {
        is JsonObject -> {
            append('{')
            value.entries.forEachIndexed { i, (name, one) ->
                if (i > 0) append(',')
                quoted(name)
                append(':')
                write(one)
            }
            append('}')
        }
        is JsonArray -> {
            append('[')
            value.forEachIndexed { i, one ->
                if (i > 0) append(',')
                write(one)
            }
            append(']')
        }
        JsonNull -> append("null")
        is JsonPrimitive -> if (value.isString) quoted(value.content) else append(value.asNumber?.let(::numberText) ?: value.content)
    }
}

private fun StringBuilder.quoted(text: String) {
    append('"')
    text.forEachIndexed { i, letter ->
        val alone = letter.isHighSurrogate() && text.getOrNull(i + 1)?.isLowSurrogate() != true || letter.isLowSurrogate() && text.getOrNull(i - 1)?.isHighSurrogate() != true
        when {
            letter == '"' || letter == '\\' -> append('\\').append(letter)
            letter == '\n' -> append("\\n")
            letter == '\r' -> append("\\r")
            letter == '\t' -> append("\\t")
            letter == '\b' -> append("\\b")
            letter == '\u000C' -> append("\\f")
            letter < ' ' || alone -> append("\\u").append(letter.code.toString(16).padStart(4, '0'))
            else -> append(letter)
        }
    }
    append('"')
}

/** A value as yes or no, by the table of the specification. */
internal fun isYes(value: JsonElement?): Boolean = when (value) {
    is JsonObject -> value["valid"].asYesNo == true
    is JsonPrimitive -> if (value.isString) value.content.equals("true", ignoreCase = true) else value.asNumber?.let { it != 0.0 } ?: (value.asYesNo == true)
    else -> false
}

private val NUMBER = Regex("[+-]?(?:[0-9]+\\.?[0-9]*|\\.[0-9]+)(?:[eE][+-]?[0-9]+)?")

internal fun isNumber(text: String): Boolean = NUMBER.matches(text)

/** A value as a number, or null. A text that is written as one is one. */
internal fun numberOf(value: JsonElement?): Double? =
    value.asNumber ?: value.asText?.trim { isSpace(it.code) }?.takeIf(::isNumber)?.toDoubleOrNull()?.takeIf { it.isFinite() }

internal fun camel(name: String): String =
    name.split('_').mapIndexed { i, part -> if (i == 0) part else part.replaceFirstChar(Char::uppercaseChar) }.joinToString("")

internal fun pascal(name: String): String = camel(name).replaceFirstChar(Char::uppercaseChar)

private const val MOST_EXACT = 9007199254740992.0
