package net.arxenal.a2ui

import java.math.BigDecimal
import java.math.RoundingMode
import java.text.DateFormatSymbols
import java.text.DecimalFormat
import java.text.NumberFormat
import java.time.DateTimeException
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneOffset
import java.time.format.TextStyle
import java.util.Currency
import java.util.Locale
import kotlin.math.abs
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

// Why something can't be worked out: an id of `errors` in renderer.json, and what goes into its words
internal class Wrong(val id: String, val values: Map<String, String> = emptyMap()) : Exception(id)

internal fun filled(words: String, values: Map<String, String>): String =
    IN_BRACES.replace(words) { values[it.groupValues[1]] ?: it.value }

private val IN_BRACES = Regex("\\{([a-z_]+)\\}")

internal fun what(id: String, values: Map<String, String> = emptyMap()): String = filled(Tables.what.getValue(id), values)

private fun badArgument(of: String, name: String, kind: String) = Wrong("argument", mapOf("name" to name, "function" to of, "what" to what(kind)))

/** How much may still be done for patterns, by all that share this. */
internal class Work(var left: Int)

/** The functions of A2UI's basic catalog, but for `formatString` and `openUrl`: these two need more than what they are given. */
internal class Functions(private val language: Locale, private val words: Map<String, String>, private val limits: A2uiLimits) {
    private fun verdict(valid: Boolean, message: String, n: Double? = null): JsonObject = buildJsonObject {
        put("valid", valid)
        if (!valid) put("message", filled(words.getValue(message), mapOf("n" to n?.let(::numberText).orEmpty())))
    }

    // Looks for a pattern in a text, as far as there is anything left of what may be done for all of them
    private fun isFound(pattern: String, text: String, work: Work): Boolean {
        val most = minOf(limits.patternWork, work.left)
        val room = Room(limits.patternSteps, most)
        return try {
            isFound(pattern, text, room)
        } catch (_: BadPattern) {
            throw Wrong("bad_pattern")
        } finally {
            work.left -= most - room.work
        }
    }

    // One that is too long is looked for as an empty one, and isn't found
    private fun isWithin(text: String, pattern: String, work: Work): Boolean = (lettersIn(text) <= limits.matched).let { fits -> isFound(pattern, if (fits) text else "", work) && fits }

    // A list, which what is written in the component always is. In a template it can be anything
    private fun listOf(name: String, given: Map<String, JsonElement?>): List<JsonElement> = given["values"] as? JsonArray ?: throw badArgument(name, "values", "list")

    /** Works one of them out. What it needs was looked at before, and is worked out itself. [work]: how much may still be done for patterns. */
    fun work(name: String, given: Map<String, JsonElement?>, work: Work): JsonElement {
        val value = given["value"]
        val least = given["min"].asNumber
        val most = given["max"].asNumber
        return when (name) {
            "required" -> verdict(!(value.isNothing || value.asText?.isEmpty() == true || value is JsonArray && value.isEmpty()), "required")
            "email" -> verdict(value.asText?.let { isWithin(it, Tables.email, work) } == true, "email")
            "regex" -> {
                val pattern = textOf(given["pattern"])
                if (lettersIn(pattern) > limits.pattern) throw Wrong("bad_pattern")
                verdict(isWithin(textOf(value), pattern, work), "pattern")
            }
            "length" -> {
                val count = value.asText?.let(::lettersIn) ?: (value as? JsonArray)?.size ?: 0
                if (least != null && count < least) verdict(false, "shortest", least) else verdict(most == null || count <= most, "longest", most)
            }
            "numeric" -> {
                val number = numberOf(value)
                if (number == null) verdict(false, "number")
                else if (least != null && number < least) verdict(false, "least", least)
                else verdict(most == null || number <= most, "most", most)
            }
            "and" -> JsonPrimitive(listOf(name, given).all(::isYes))
            "or" -> JsonPrimitive(listOf(name, given).any(::isYes))
            "not" -> JsonPrimitive(!isYes(value))
            "formatNumber" -> words(format(name, given, null))
            "formatCurrency" -> words(format(name, given, textOf(given["currency"])))
            "formatDate" -> words(formatDate(value, textOf(given["format"]), language))
            "pluralize" -> {
                val count = numberOf(value) ?: throw badArgument(name, "value", "number")
                val exactly = when (count) {
                    0.0 -> given["zero"]
                    1.0 -> given["one"]
                    2.0 -> given["two"]
                    else -> null
                }
                words(textOf(exactly.orNothing() ?: given[plural(count)].orNothing() ?: given["other"]))
            }
            else -> throw Wrong("no_function", mapOf("name" to name))
        }
    }

    private fun JsonElement?.orNothing() = takeUnless { it.isNothing }

    // English has a rule that needs no one to ask
    private fun plural(count: Double): String =
        if (language.language == "en") (if (count == 1.0) "one" else "other") else android.icu.text.PluralRules.forLocale(language).select(count)

    private fun format(name: String, given: Map<String, JsonElement?>, currency: String?): String {
        val value = numberOf(given["value"]) ?: throw badArgument(name, "value", "number")
        val digits = given["decimals"].orNothing()?.let { one ->
            numberOf(one)?.takeIf { it in 0.0..20.0 && it == Math.floor(it) }?.toInt() ?: throw badArgument(name, "decimals", "digits")
        }
        if (currency != null && (currency.length != 3 || currency.any { it !in 'a'..'z' && it !in 'A'..'Z' })) throw badArgument(name, "currency", "currency")
        val format = (if (currency == null) NumberFormat.getNumberInstance(language) else NumberFormat.getCurrencyInstance(language)) as DecimalFormat
        val own = if (currency == null) null else format.take(currency.uppercase(Locale.ROOT))
        format.minimumFractionDigits = digits ?: own ?: 0
        format.maximumFractionDigits = digits ?: own ?: 3
        format.isGroupingUsed = given["grouping"].orNothing()?.let(::isYes) ?: true
        format.roundingMode = RoundingMode.HALF_UP // Away from 0, for what is below it as well
        // As it is written, and not as it is kept: 1.005 isn't a little less
        return format.format(if (value == 0.0) BigDecimal.ZERO else shortest(value))
    }

    // Gives how many digits it has. One that nobody knows is written with its three letters
    private fun DecimalFormat.take(code: String): Int {
        val known = try {
            Currency.getInstance(code)
        } catch (_: IllegalArgumentException) {
            null
        }
        decimalFormatSymbols = decimalFormatSymbols.apply {
            if (known != null) this.currency = known
            currencySymbol = known?.getSymbol(language) ?: code
        }
        // Three letters stand beside a number with a space that doesn't break
        fun before(text: String) = if (text.lastOrNull()?.isLetter() == true) text + NO_BREAK else text
        fun after(text: String) = if (text.firstOrNull()?.isLetter() == true) NO_BREAK + text else text
        positivePrefix = before(positivePrefix)
        negativePrefix = before(negativePrefix)
        positiveSuffix = after(positiveSuffix)
        negativeSuffix = after(negativeSuffix)
        return known?.defaultFractionDigits?.takeIf { it >= 0 } ?: 2
    }

    private companion object {
        const val NO_BREAK = "\u00A0"
    }
}

private val WRITTEN = Regex("([0-9]{4})-([0-9]{2})-([0-9]{2})(?:[T ]([0-9]{2}):([0-9]{2})(?::([0-9]{2})(?:\\.[0-9]+)?)?(?:Z|[+-][0-9]{2}:?[0-9]{2})?)?")

// The date as it is written, in whatever zone that is
private fun dateOf(value: JsonElement?): LocalDateTime? {
    value.asNumber?.let { ms ->
        // Years that have four digits, as those are the only ones that are written so
        return if (abs(ms) > 8.64e15) null else LocalDateTime.ofInstant(Instant.ofEpochMilli(ms.toLong()), ZoneOffset.UTC).takeIf { it.year in 0..9999 }
    }
    val all = WRITTEN.matchEntire(value.asText ?: return null)?.groupValues?.drop(1)?.map { it.toIntOrNull() ?: 0 } ?: return null
    return try {
        LocalDateTime.of(LocalDate.of(all[0], all[1], all[2]), LocalTime.of(all[3], all[4], all[5]))
    } catch (_: DateTimeException) {
        null // A day that there isn't
    }
}

// Two quotes are one, unless a third says that these begin some words
private val DATE_PARTS = Regex("''(?!')|'(?:[^']|'')*'|YYYY|YY|yyyy|yy|MMMM|MMM|MM|M|EEEE|E|dd|d|HH|H|hh|h|mm|ss|a")

private fun formatDate(value: JsonElement?, format: String, language: Locale): String {
    val date = dateOf(value) ?: throw Wrong("date") // Without what it is: that may be what a person typed
    val twelve = (date.hour + 11) % 12 + 1
    fun Int.wide(digits: Int = 2) = toString().padStart(digits, '0')
    return DATE_PARTS.replace(format) { found ->
        when (val part = found.value) {
            "''" -> "'"
            "yyyy", "YYYY" -> date.year.wide(4)
            "yy", "YY" -> (date.year % 100).wide()
            "MMMM" -> date.month.getDisplayName(TextStyle.FULL, language)
            "MMM" -> date.month.getDisplayName(TextStyle.SHORT, language)
            "MM" -> date.monthValue.wide()
            "M" -> "${date.monthValue}"
            "EEEE" -> date.dayOfWeek.getDisplayName(TextStyle.FULL, language)
            "E" -> date.dayOfWeek.getDisplayName(TextStyle.SHORT, language)
            "dd" -> date.dayOfMonth.wide()
            "d" -> "${date.dayOfMonth}"
            "HH" -> date.hour.wide()
            "H" -> "${date.hour}"
            "hh" -> twelve.wide()
            "h" -> "$twelve"
            "mm" -> date.minute.wide()
            "ss" -> date.second.wide()
            "a" -> DateFormatSymbols.getInstance(language).amPmStrings[date.hour / 12]
            else -> part.substring(1, part.length - 1).replace("''", "'")
        }
    }
}

// --- Expressions ------------------------------------------------------------------------------------------------------

/** What stands in a template of `formatString`. */
internal sealed interface Expression {
    class Value(val value: JsonElement) : Expression

    class Path(val path: String) : Expression

    class Call(val name: String, val args: Map<String, Expression>) : Expression
}

internal fun isIdStart(code: Int): Boolean = code == '_'.code || Character.isUnicodeIdentifierStart(code)

internal fun isIdPart(code: Int): Boolean = Character.isUnicodeIdentifierPart(code) && !Character.isIdentifierIgnorable(code)

/** Reads "Hello ${/name}" into its parts. */
internal fun readTemplate(text: String, deepest: Int): List<Expression> = TemplateReader(text, deepest).read()

private class TemplateReader(private val text: String, private val deepest: Int) {
    private var at = 0

    private fun bad(): Nothing = throw Wrong("expression", mapOf("name" to text))

    private fun skip() {
        while (at < text.length && isSpace(text[at].code)) at++
    }

    private fun expect(what: Char) {
        skip()
        if (text.getOrNull(at) != what) bad()
        at++
    }

    private fun name(): String {
        val from = at
        if (text.getOrNull(at) == '@') at++
        var first = true
        while (at < text.length) {
            val code = text.codePointAt(at)
            if (if (first) !isIdStart(code) else !isIdPart(code)) break
            first = false
            at += Character.charCount(code)
        }
        if (first) at = from
        return text.substring(from, at)
    }

    fun read(): List<Expression> {
        val all = mutableListOf<Expression>()
        val plain = StringBuilder()
        fun end() {
            if (plain.isNotEmpty()) all += Expression.Value(words(plain.toString()))
            plain.clear()
        }
        while (at < text.length) {
            if (text.startsWith("\\\${", at)) {
                plain.append("\${")
                at += 3
            } else if (text.startsWith("\${", at)) {
                end()
                at += 2
                all += expression(0)
                expect('}')
            } else {
                plain.append(text[at++])
            }
        }
        end()
        return all
    }

    private fun expression(depth: Int): Expression {
        if (depth > deepest) bad()
        skip()
        if (text.startsWith("\${", at)) {
            at += 2
            return expression(depth + 1).also { expect('}') }
        }
        val quote = text.getOrNull(at)
        if (quote == '\'' || quote == '"') return quoted(quote)
        val from = at
        val name = name()
        if (name.isNotEmpty() && text.getOrNull(at) == '(') return call(name, depth)
        at = from
        while (at < text.length && text[at] !in ENDS && !isSpace(text[at].code)) at++
        val word = text.substring(from, at)
        return when {
            word.isEmpty() -> bad()
            isNumber(word) -> Expression.Value(number(word.toDouble()))
            word == "true" || word == "false" -> Expression.Value(JsonPrimitive(word == "true"))
            word == "null" -> Expression.Value(JsonNull)
            else -> Expression.Path(word)
        }
    }

    private fun quoted(quote: Char): Expression {
        val words = StringBuilder()
        at++
        while (true) {
            var letter = text.getOrNull(at++) ?: bad()
            if (letter == quote) return Expression.Value(words(words.toString()))
            if (letter == '\\') letter = text.getOrNull(at++) ?: bad()
            words.append(letter)
        }
    }

    private fun call(name: String, depth: Int): Expression {
        at++
        val args = LinkedHashMap<String, Expression>()
        skip()
        while (text.getOrNull(at) != ')') {
            skip()
            val arg = name()
            if (arg.isEmpty() || arg.startsWith("@")) bad()
            expect(':')
            args[arg] = expression(depth + 1)
            skip()
            if (text.getOrNull(at) == ',') at++ else if (text.getOrNull(at) != ')') bad()
        }
        at++
        return Expression.Call(name, args)
    }

    private companion object {
        const val ENDS = ",(){}'\"$:"
    }
}
