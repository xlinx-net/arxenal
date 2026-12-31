package net.arxenal

import net.arxenal.math.Mark
import net.arxenal.math.RangeScale
import java.io.File
import kotlin.math.abs
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonArray
import org.junit.Assert.assertTrue

/** What all platforms share, as the catalogue next to this project has it. */
internal object Catalogue {
    private val directory = File(System.getProperty("arxenal.catalogue") ?: error("arxenal.catalogue isn't set"))

    fun read(name: String): JsonObject = Json.parseToJsonElement(File(directory, name).readText()).jsonObject

    val components: List<JsonObject> = read("components.json").getValue("components").jsonArray.map { it.jsonObject }
    val pages: List<JsonObject> =
        File(directory, "pages").listFiles { file -> file.extension == "json" }.orEmpty().sorted().map { read("pages/${it.name}") }

    // Those of components and the others in cases/
    val cases: List<String> = File(directory, "cases").listFiles().orEmpty().map { it.nameWithoutExtension }.sorted()

    val icons: Set<String> = read("icons.json").getValue("icons").jsonObject.keys

    // What isn't built yet, each with its reason
    private val gaps: List<JsonObject> = Json.parseToJsonElement(File(System.getProperty("arxenal.missing") ?: error("arxenal.missing isn't set")).readText())
        .jsonObject.getValue("missing").jsonArray.map { it.jsonObject }

    val missing: Map<String, String> = gaps.associate { it.text("name") to it.text("reason") }

    val built: List<JsonObject> = components.filter { it.text("name") !in missing }

    // As the catalogue tried it
    fun entry(one: JsonObject): JsonObject = one.some("operations").firstOrNull()?.getValue("entry")?.jsonObject ?: least(one)

    // What a component needs to be made at all
    fun least(one: JsonObject): JsonObject = buildJsonObject {
        put("component", one.text("name"))
        for (option in one.records("options").filter { "required" in it }) put(option.text("name"), some(option))
    }

    // As it was tried by the catalogue, and with all that a form says about it
    fun most(one: JsonObject): JsonObject {
        val entry = entry(one)
        val also = one["also"]?.jsonArray.orEmpty().map { it.jsonPrimitive.content }
        val valued = if ("value" in also || "field" in also) mapOf("changed" to JsonPrimitive(true), "now" to JsonPrimitive("Else")) else emptyMap()
        if ("sensor" !in also) return JsonObject(entry + valued)
        // All that it can be told, as numbers
        val known = one.records("options").filter { "nullable" in it }.associate { it.text("name") to if (it.text("type") == "bool") JsonPrimitive(true) else JsonPrimitive(3) }
        return JsonObject(known + ("age" to JsonPrimitive(90)) + entry)
    }

    private fun some(option: JsonObject): JsonElement = when (option.text("type")) {
        "string" -> JsonPrimitive("Some")
        "int", "float" -> JsonPrimitive(3)
        "icon" -> JsonPrimitive("heart")
        "enum" -> option.getValue("values").jsonArray.first()
        "component" -> JsonPrimitive("none")
        "bool" -> JsonPrimitive(true)
        "callback" -> JsonPrimitive(true)
        "list<string>" -> JsonArray(listOf("One", "Two", "Three").map(::JsonPrimitive))
        "list<record>" -> many(option)
        "list<float>", "list<int>" -> JsonArray(listOf(1, 3, 2).map(::JsonPrimitive))
        else -> error("nothing for ${option.text("type")}")
    }

    private fun many(option: JsonObject) = JsonArray(listOf("One", "Two", "Three").map { label ->
        buildJsonObject {
            for (field in option.records("fields")) {
                when (val name = field.text("name")) {
                    "label", "title" -> put(name, label)
                    "to" -> put(name, 3)
                    "on_press" -> put(name, true)
                }
            }
        }
    })
}

internal fun JsonObject.text(name: String): String = getValue(name).jsonPrimitive.content

internal fun JsonObject.records(name: String): List<JsonObject> = getValue(name).jsonArray.map { it.jsonObject }

internal fun camel(name: String): String =
    name.split('_').mapIndexed { i, part -> if (i == 0) part else part.replaceFirstChar(Char::uppercaseChar) }.joinToString("")

internal fun pascal(name: String): String = camel(name).replaceFirstChar(Char::uppercaseChar)

// Documents are the same if everything but `seq` is, whatever a number looks like. The catalogue writes seven digits of a float
internal fun same(a: JsonElement, b: JsonElement): Boolean = when {
    a is JsonObject && b is JsonObject -> (a.keys - "seq") == (b.keys - "seq") && a.keys.all { it == "seq" || same(a.getValue(it), b.getValue(it)) }
    a is JsonArray && b is JsonArray -> a.size == b.size && a.indices.all { same(a[it], b[it]) }
    a is JsonPrimitive && b is JsonPrimitive && !a.isString && !b.isString && a.doubleOrNull != null -> near(a.doubleOrNull, b.doubleOrNull)
    else -> a == b
}

private fun near(a: Double?, b: Double?) = a != null && b != null && abs(a - b) <= 1e-6 * maxOf(1.0, abs(a))

internal fun JsonObject.some(name: String): List<JsonObject> = if (name in this) records(name) else emptyList()

// How many came out as they should, and what didn't. Written down too, as a test that passes says nothing.
internal class Tally(private val what: String) {
    private var all = 0
    private val wrong = mutableListOf<String>()

    fun check(name: String, problems: List<String>) {
        all++
        if (problems.isNotEmpty()) wrong += "$name:\n    " + problems.joinToString("\n    ")
    }

    fun check(name: String, wanted: Any?, given: Any?) = check(name, if (wanted == given) emptyList() else listOf("wanted $wanted", "given  $given"))

    fun done() {
        val line = "$what: ${all - wrong.size} of $all"
        val file = File(System.getProperty("arxenal.pictures") ?: error("arxenal.pictures isn't set")).resolveSibling("cases.txt")
        val before = if (file.exists()) file.readLines().filterNot { it.startsWith("$what: ") } else emptyList()
        file.absoluteFile.parentFile?.mkdirs()
        file.writeText((before + line).sorted().joinToString("\n", postfix = "\n"))
        assertTrue("$line\n" + wrong.joinToString("\n"), wrong.isEmpty())
    }
}

// What an operation gave, in the words of the catalogue
internal val Outcome.word: String get() = errorKey?.removePrefix("op.") ?: "done"

// What a choice is set to, and what of a list is chosen, is only in the cases that are about that. None is chosen where that isn't said there
internal fun offeredAs(wanted: JsonArray, given: List<Affordance>): JsonArray {
    val says = wanted.any { "chosen" in it.jsonObject }
    return JsonArray(given.map(::offer).mapIndexed { i, one ->
        val like = wanted.getOrNull(i)?.jsonObject ?: return@mapIndexed one
        val left = one.keys.filter { it == "selected" && it !in like || it == "chosen" && it !in like && (!says || one[it] == JsonArray(emptyList())) }
        JsonObject(one - left.toSet())
    })
}

// The part of an affordance that a step of a case has
internal fun offer(one: Affordance): JsonObject = buildJsonObject {
    put("id", one.id)
    put("kind", one.kind.name.lowercase())
    put("label", one.label)
    if (!one.enabled) put("enabled", false)
    if (one.whyDisabled.isNotEmpty()) put("why", one.whyDisabled)
    one.whyNot?.let { put("why_not", it.id) }
    if (one.changed) put("changed", true)
    if (one.now.isNotEmpty()) put("now", one.now)
    one.confirm?.let { put("confirm", it.name.lowercase()) }
    if (one.readFirst.isNotEmpty()) put("read_first", one.readFirst)
    if (one.learning) put("learning", true)
    if (one.assigned.isNotEmpty()) put("assigned", one.assigned)
    if (one.held) put("held", true)
    if (one.passing) put("passing", true)
    when (one.kind) {
        Kind.Action -> Unit
        Kind.Toggle -> {
            put("on", if (one.unknown) JsonNull else JsonPrimitive(one.on))
            one.defaultOn?.let { put("default", it) }
        }
        Kind.Range -> {
            put("value", if (one.unknown) JsonNull else JsonPrimitive(one.value))
            put("min", one.min)
            put("max", one.max)
            if (one.steps > 0) {
                put("steps", one.steps)
                put("at", if (one.unknown) JsonNull else JsonPrimitive(one.at))
            }
            one.default?.let { put("default", it) }
            if (one.says != null) put("says", one.says)
            one.control?.let { put("control", it) }
            if (one.mustReach) put("takes_hold", "pickup")
        }
        Kind.Reading -> {
            put("value", if (one.unknown) JsonNull else if (one.text.isNotEmpty()) JsonPrimitive(one.text) else JsonPrimitive(one.value))
            if (one.unit.isNotEmpty()) put("unit", one.unit)
        }
        Kind.List, Kind.Choice -> {
            putJsonArray("items") { one.items.forEach { add(JsonPrimitive(it.id)) } }
            val chosen = one.items.filter { it.chosen }.map { JsonPrimitive(it.id) }
            if (one.kind == Kind.Choice) put("selected", chosen.singleOrNull() ?: JsonNull) else put("chosen", JsonArray(chosen))
            if (one.defaultOption.isNotEmpty()) put("default", one.defaultOption)
            put("focused", if (one.focused >= 0) JsonPrimitive(one.focused) else JsonNull)
        }
    }
}

// Why what a person just did to it came to nothing
internal val Component.turnedAway: Reason?
    get() = when (this) {
        is FieldState<*, *> -> refused
        is ConfirmState<*> -> refused
        is ArxTransferListState -> refused
        is ArxCardHandState -> refused
        else -> null
    }

// A mark by its step, or by its value where there are none
internal fun written(mark: Mark): JsonObject = buildJsonObject {
    if (mark.at != null) put("at", mark.at) else put("value", mark.value)
    if (mark.word.isNotEmpty()) put("word", mark.word)
}

internal fun written(scale: RangeScale): JsonElement = if (scale.points.isEmpty()) {
    JsonPrimitive(scale.name)
} else {
    JsonArray(scale.points.map { buildJsonObject {
        put("at", it.at)
        put("value", it.value)
    } })
}

// What the registry knows and a document has no place for
internal fun more(all: List<Affordance>): JsonObject = buildJsonObject {
    for (one in all) {
        val said = buildJsonObject {
            if (one.whyDisabled.isNotEmpty()) put("why", one.whyDisabled)
            if (one.required) put("required", true)
            if (one.changed) put("changed", true)
            one.whyNot?.let { put("why_not", it.id) }
            if (one.now.isNotEmpty()) put("now", one.now)
            one.confirm?.let { put("confirm", it.name.lowercase()) }
            if (one.readFirst.isNotEmpty()) put("read_first", one.readFirst)
            val chosen = if (one.kind == Kind.List) one.items.filter { it.chosen }.map { JsonPrimitive(it.id) } else emptyList()
            if (chosen.isNotEmpty()) put("chosen", buildJsonArray { chosen.forEach(::add) })
            if (one.held) put("held", true)
            if (one.sprung) put("sprung", true)
            if (one.learning) put("learning", true)
            if (one.assigned.isNotEmpty()) put("assigned", one.assigned)
            one.control?.let { put("control", it) }
            one.scale?.let { put("scale", written(it)) }
            if (one.together.isNotEmpty()) put("together", one.together)
        }
        if (said.isNotEmpty()) put(one.id, said)
    }
}
