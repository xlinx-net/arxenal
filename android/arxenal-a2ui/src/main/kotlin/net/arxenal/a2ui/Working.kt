package net.arxenal.a2ui

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject

internal val JsonElement?.all: List<JsonElement> get() = (this as? JsonArray).orEmpty()

/** What may be seen of what is secret. */
internal enum class Sees {
    Nothing,

    /** Only what is asked for by its very place. */
    IfAsked,
    All,
}

/** Whether what was worked out goes by something that a person typed. What is wrong with it then isn't told: an agent that asks cleverly could read by that what is there. */
internal class Trace {
    var touched = false
}

/** For whom something is worked out, and what of the data that sees. */
internal data class Sight(
    val place: Place,
    /** The catalog of calls that don't say theirs: that of the surface, and never that of the component. */
    val catalog: Catalog?,
    val sees: Sees = Sees.Nothing,
    val byPerson: Boolean = false,
    /** For a text that isn't in the data yet. */
    val instead: Pair<Way, JsonElement>? = null,
    /** How much may still be done for patterns in it, if that isn't what the drawing or the person has left. */
    val work: Work? = null,
    val trace: Trace = Trace(),
)

/** What the app says about what an agent may do, and in which words. */
internal class Says(val limits: A2uiLimits, own: Map<String, String>, val allowsPicture: (String) -> Boolean, val openUrl: ((String) -> Unit)?, language: java.util.Locale) {
    val words: Map<String, String> = Tables.words + own
    val functions = Functions(language, words, limits)

    // How much may still be done for patterns, and for those that go by what a person typed: one that ran out would say otherwise how much there was to do for that
    private var left = Work(0)
    private var leftForTyped = Work(0)

    /** A person does something, or a surface is drawn. Each has all of it: else a page would show something else after a press than after a message, though nothing on it is another. */
    fun begin() {
        left = Work(limits.patternsWork)
        leftForTyped = Work(limits.patternsWork)
    }

    /** What is put together twice counts once. */
    fun <T> again(first: () -> T?, then: () -> T): T {
        val before = left.left to leftForTyped.left
        first()?.let { return it }
        left.left = before.first
        leftForTyped.left = before.second
        return then()
    }

    fun work(sight: Sight): Work = sight.work ?: if (sight.trace.touched) leftForTyped else left

    fun error(id: String, values: Map<String, String> = emptyMap()): String = filled(Tables.errors[id] ?: id, values)

    fun error(wrong: Wrong): String = error(wrong.id, wrong.values)
}

/** Works out paths, calls and expressions with the data of one surface. */
internal class Working(private val surface: A2uiSurface, private val says: Says) {
    fun sight(place: Place, sees: Sees = Sees.Nothing, trace: Trace = Trace()): Sight = Sight(place, Tables.catalog(surface.catalogId), sees, trace = trace)

    fun read(path: String, sight: Sight): JsonElement? {
        val way = wayTo(path, sight.place.scope)
        if ((surface.typed.asSequence() + surface.secrets).any { it.isIn(way) || way.isIn(it) }) sight.trace.touched = true
        sight.instead?.let { (there, value) -> if (there == way) return value }
        val found = lookUp(surface.data, way)
        if (sight.sees == Sees.All) return found
        var seen = found
        for (secret in surface.secrets) {
            if (way.isIn(secret)) {
                // Further in than the secret, it isn't that very place
                return if (sight.sees == Sees.IfAsked && secret.size == way.size) found else null
            }
            if (secret.isIn(way)) seen = seen?.let { without(it, secret.drop(way.size)) }
        }
        return seen
    }

    /** What a value, a path or a call comes to. */
    fun find(raw: JsonElement?, sight: Sight, depth: Int = 0): JsonElement? {
        if (raw !is JsonObject) return raw
        raw["@path"].asText?.let { return read(it, sight) }
        val name = raw["@call"].asText ?: return raw
        val catalog = raw["catalogId"].asText?.let(Tables::catalog) ?: sight.catalog
        return work(name, (raw["args"] as? JsonObject).orEmpty(), sight.copy(catalog = catalog), depth, { it.asText }) { one, inside -> find(one, inside, depth + 1) }
    }

    // `written`: the text of an argument that the agent wrote itself
    private fun <T : Any> work(name: String, args: Map<String, T>, sight: Sight, depth: Int, written: (T) -> String?, find: (T, Sight) -> JsonElement?): JsonElement? {
        if (depth > says.limits.depth) throw Wrong("deep_message", mapOf("n" to "${says.limits.depth}"))
        // A secret that is asked for is that value itself, and nothing that is made of it
        val inside = if (sight.sees == Sees.All) sight else sight.copy(sees = Sees.Nothing)
        if (name == "@index") {
            val index = sight.place.index ?: throw Wrong("index")
            return number(index + (args["offset"]?.let { numberOf(find(it, inside)) } ?: 0.0))
        }
        val takes = Tables.functions[name].takeIf { sight.catalog == Catalog.Basic } ?: throw Wrong("no_function", mapOf("name" to name))
        for (one in takes) if (one.required && one.key !in args) throw Wrong("missing", mapOf("name" to "$name.${one.key}"))
        if (name == "formatString") {
            // Only what the agent wrote in the component is read as a template. What comes out of the data is words, whoever wrote those
            val value = args.getValue("value")
            val template = written(value) ?: return words(textOf(find(value, inside)))
            return words(readTemplate(template, says.limits.depth).joinToString("") { textOf(express(it, inside, depth + 1)) })
        }
        val given = args.mapValues { (key, one) ->
            if (key == "values" && one is JsonArray) @Suppress("UNCHECKED_CAST") JsonArray(one.map { find(it as T, inside) ?: JsonNull }) else find(one, inside)
        }
        if (name != "openUrl") return says.functions.work(name, given, says.work(sight))
        if (!sight.byPerson) throw Wrong("by_a_person", mapOf("name" to name))
        val address = textOf(given["url"])
        val open = says.openUrl.takeIf { Tables.isLink(address) } ?: throw Wrong("url")
        open(address)
        return JsonNull
    }

    private fun express(one: Expression, sight: Sight, depth: Int): JsonElement? = when (one) {
        is Expression.Value -> one.value
        is Expression.Path -> read(one.path, sight)
        is Expression.Call -> work(one.name, one.args, sight, depth, { (it as? Expression.Value)?.value.asText }) { arg, inside -> express(arg, inside, depth + 1) }
    }

    /** For what an event tells: also what is further in. Names that begin with @@ have one of them. */
    fun deep(raw: JsonElement, sight: Sight): JsonElement = when {
        isPath(raw) || isCall(raw) -> find(raw, sight) ?: JsonNull
        raw is JsonArray -> JsonArray(raw.map { deep(it, sight) })
        raw is JsonObject -> JsonObject(raw.entries.associate { (key, one) -> (if (key.startsWith("@@")) key.drop(1) else key) to deep(one, sight) })
        else -> raw
    }
}
