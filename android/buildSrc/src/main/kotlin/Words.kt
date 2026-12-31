import java.io.File

private val PLACE = Regex("""\{(\w+)}""")

private val Fields.places: List<String> get() = (this["values"] as? List<*>).orEmpty().map { "$it" }

// A text as a string resource has it
internal fun resource(text: String): String {
    val safe = text.replace("\\", "\\\\").replace("&", "&amp;").replace("<", "&lt;").replace("'", "\\'").replace("\"", "\\\"")
    return if (safe.startsWith("@") || safe.startsWith("?")) "\\$safe" else safe
}

// {n} is the first or the second of what is put in, whichever place a translation gives it
private fun format(words: String, values: List<String>): String {
    if (values.isEmpty()) return resource(words)
    return PLACE.replace(resource(words).replace("%", "%%")) { "%${values.indexOf(it.groupValues[1]) + 1}\$s" }
}

private fun all(file: File): List<Fields> = read(file)["words"].all()

// Everything that the kit says itself, by its id
internal fun words(file: File): String = buildString {
    append(header("cases/words.json"))
    appendLine("// What a plural goes by if what is counted isn't a number, such as 2^64")
    appendLine("internal const val FOR_MANY = ${read(file)["for_many"]}")
    appendLine()
    appendLine("// The words are resources, so that an app can translate them or say something else: arxenal_word_back and so on")
    appendLine("internal enum class Word(")
    appendLine("    val id: String,")
    appendLine("    // A string, or a plural if there is a form for one")
    appendLine("    val resource: Int,")
    appendLine("    val english: String,")
    appendLine("    val one: String? = null,")
    appendLine("    // The names of what is put in, in this order")
    appendLine("    val values: List<String> = emptyList(),")
    appendLine("    // Which of them is counted, if there is a form for one")
    appendLine("    val counts: Int = 0,")
    appendLine(") {")
    for (one in all(file)) {
        val id = one.text("id")
        val counted = one["one"] != null
        val counts = one.places.indexOf("n")
        if (counted) check(counts >= 0) { "$id has a form for one and counts nothing" }
        val more = buildString {
            if (counted) append(", one = ${quoted(one.text("one"))}")
            if (one.places.isNotEmpty()) append(", values = listOf(${one.places.joinToString { quoted(it) }})")
            if (counted && counts > 0) append(", counts = $counts")
        }
        appendLine("    // ${one["used"]}")
        appendLine("    ${pascal(id)}(${quoted(id)}, R.${if (counted) "plurals" else "string"}.arxenal_word_$id, ${quoted(one.text("words"))}$more),")
    }
    appendLine("}")
}

internal fun wordStrings(file: File): String = buildString {
    appendLine("""<?xml version="1.0" encoding="utf-8"?>""")
    appendLine("<!-- Written by the task generateFromCatalogue from catalogue/cases/words.json. Change that. -->")
    // The words are those of all platforms, so it isn't for lint to have others
    appendLine("<resources xmlns:tools=\"http://schemas.android.com/tools\" tools:ignore=\"ButtonCase,Typos\">")
    for (one in all(file)) {
        val name = "arxenal_word_${one.text("id")}"
        appendLine("    <!-- ${one["used"].toString().replace("--", "-")} -->")
        if (one["one"] == null) {
            appendLine("    <string name=\"$name\">${format(one.text("words"), one.places)}</string>")
        } else {
            appendLine("    <plurals name=\"$name\">")
            appendLine("        <item quantity=\"one\">${format(one.text("one"), one.places)}</item>")
            appendLine("        <item quantity=\"other\">${format(one.text("words"), one.places)}</item>")
            appendLine("    </plurals>")
        }
    }
    appendLine("</resources>")
}
