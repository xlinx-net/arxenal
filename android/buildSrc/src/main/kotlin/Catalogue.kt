import groovy.json.JsonOutput
import groovy.json.JsonSlurper
import java.io.File

// What the catalogue has, for what writes Kotlin from it
internal typealias Fields = Map<String, Any?>

internal fun read(file: File): Fields = JsonSlurper().parse(file, "UTF-8").fields()

@Suppress("UNCHECKED_CAST")
internal fun Any?.fields(): Fields = this as Fields

internal fun Any?.all(): List<Fields> = (this as? List<*>).orEmpty().map { it.fields() }

internal fun Fields.text(name: String): String = getValue(name).toString()

internal fun pascal(name: String): String = name.split('_').joinToString("") { it.replaceFirstChar(Char::uppercase) }

internal fun camel(name: String): String = pascal(name).replaceFirstChar(Char::lowercase)

internal fun quoted(text: String): String =
    "\"" + text.replace("\\", "\\\\").replace("\"", "\\\"").replace("$", "\\$") + "\""

internal fun color(text: Any?): String = if (text == null) "Color.Unspecified" else "Color(0xFF${text.toString().removePrefix("#")})"

// Written at the top of every file, so that nobody changes it by hand
internal fun header(from: String, vararg imports: String): String = buildString {
    appendLine("// Written by the task generateFromCatalogue from catalogue/$from. Change that.")
    appendLine("package net.arxenal")
    appendLine()
    imports.sorted().forEach { appendLine("import $it") }
    if (imports.isNotEmpty()) appendLine()
}

// Which component a control of another program can be drawn as: looked up as it is
internal fun shownAs(file: File): String =
    header("shown_as.json") + "internal const val SHOWN_AS = ${quoted(JsonOutput.toJson(read(file) - "generated_by"))}\n"

// What an app tells others that ask what it can draw. Copied by hand it would be wrong after the next round
internal fun round(file: File): String = buildString {
    val all = read(file)
    val components = all["components"].fields().mapValues { it.value.fields() }
    val most = components.mapNotNull { (name, one) -> one["most"]?.let { name to it } }
    val none = components.mapNotNull { (name, one) -> one["none"]?.let { name to it.fields().getValue("since") } }
    append(header("shown_as.json"))
    appendLine("/** What an app tells others that want to know what it can draw: which round of the catalogue its kit is of, and how many items a list, and how many options a choice, may have. It never writes these down itself. */")
    appendLine("public object ArxCatalogue {")
    appendLine("    /** Which round of the catalogue this kit is made from. */")
    appendLine("    public const val VERSION: Int = ${all["v"]}")
    for ((name, number) in most) {
        appendLine()
        val things = if (components.getValue(name)["kind"] == "choice") "options" else "items"
        appendLine("    /** So many $things an [Arx${pascal(name)}] is for. One with more isn't. */")
        appendLine("    public const val ${name.uppercase()}_MOST: Int = $number")
    }
    appendLine()
    appendLine("    /** The same by the names of the components in the catalogue: `card_hand`. Those that aren't in it have no end. Those for a choice are in it as well as the lists: `kind` in [ShownAs.table] says which of the two one is. */")
    appendLine("    public val most: Map<String, Int> = mapOf(${most.joinToString { (name, _) -> "${quoted(name)} to ${name.uppercase()}_MOST" }})")
    appendLine()
    appendLine("    /** The components for a choice that can show that none is chosen, or that nobody knows which, and the round since when. One that isn't in it, as a `wheel`, always shows one as if it were chosen. */")
    appendLine("    public val none: Map<String, Int> = mapOf(${none.joinToString { (name, since) -> "${quoted(name)} to $since" }})")
    appendLine("}")
}
