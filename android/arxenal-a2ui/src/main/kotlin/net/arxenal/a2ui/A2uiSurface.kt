package net.arxenal.a2ui

import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject

/** What an agent said of one component. */
internal class Said(val id: String, val catalog: Catalog, val name: String, val properties: List<Property>, /** Null for one of the basic catalog. */ val shape: Shape?, val raw: JsonObject) {
    val isPage: Boolean get() = shape?.name == "page"
}

/** Where in the data a component is, if it is made from a list. */
internal open class Place(val scope: Way, val ending: String, val index: Int?) {
    companion object {
        val ROOT = Place(emptyList(), "", null)
    }
}

/** One that is shown now. */
internal class Shown(place: Place, val key: String, val said: Said) : Place(place.scope, place.ending, place.index)

/** What the things of a list were, the numbers that they have, and the highest that was ever given. */
internal class Numbered(val things: List<JsonElement>, val numbers: List<Int>, val last: Int)

/** A screen that an agent described, for [ArxA2uiSurface]. It is there from when the agent makes it until it deletes it, and one that is made again is another one, also with the same id. */
@Stable
public class A2uiSurface internal constructor(
    /** What the agent calls it. */
    public val id: String,
    private val boot: String,
    internal val catalogId: String?,
    internal val sendsData: Boolean,
) {
    /** The agent hasn't deleted it. Otherwise nothing is on it any more. */
    public var isThere: Boolean by mutableStateOf(true)
        internal set

    internal var entries: List<Entry> by mutableStateOf(emptyList())

    internal var data: JsonElement = JsonObject(emptyMap())
    internal val components = LinkedHashMap<String, Said>()

    // Which components have it in them
    private val parents = HashMap<String, MutableSet<String>>()

    // What a person changed and nothing in the data has a place for: by the key of the component, and then by the option
    internal val own = HashMap<String, LinkedHashMap<String, JsonElement>>()
    internal val closed = HashSet<String>()

    // How often each was closed, so that one that opens again is a new one
    internal val rounds = HashMap<String, Int>()

    // Where in the data something secret is, and where a person put something and the agent nothing since
    internal val secrets = HashSet<Way>()
    internal val typed = HashSet<Way>()

    // The numbers of what is made from lists, by the lists. The numbers of those that aren't kept any more end at `floor`
    internal val lists = LinkedHashMap<String, Numbered>()
    internal var floor = 0

    // What the agent was told is wrong, and still is
    internal var told: Set<Fault> = emptySet()
    internal var shown: Map<String, Shown> = emptyMap()

    // What lies over the rest now, and whether a person asked for it
    internal var open: Map<String, Boolean> = emptyMap()

    private var stages = 0

    // Each stage that shows it gives keys that no other one gives
    internal fun nextBoot(): String = if (stages++ == 0) boot else "$boot-$stages"

    internal fun take(one: Said) {
        components[one.id]?.let { before -> childrenOf(before).forEach { parents[it.first]?.remove(one.id) } }
        components[one.id] = one
        childrenOf(one).forEach { parents.getOrPut(it.first, ::HashSet) += one.id }
        // What the agent says goes before what a person changed and it has no place for, and what was closed opens again
        fun isIts(key: String) = key == one.id || key.startsWith("${one.id}/")
        own.keys.removeAll(::isIts)
        closed.removeAll(::isIts)
    }

    internal fun isInSomething(id: String): Boolean = parents[id].orEmpty().any { it != id }

    /** It, and all that it is in, at any depth. */
    internal fun above(id: String): Set<String> {
        val found = hashSetOf(id)
        val open = ArrayDeque(found)
        while (true) parents[open.removeLastOrNull() ?: return found].orEmpty().forEach { if (found.add(it)) open += it }
    }

    internal fun close(key: String) {
        rounds[key] = (rounds[key] ?: 0) + 1
    }

    override fun toString(): String = "A2uiSurface($id)" // Nothing of what is in it, as somebody typed that
}

/** The components that one is made of, and where it says so. */
internal fun childrenOf(one: Said): List<Pair<String, String>> = childrenOf(one.raw, one.properties)

private fun childrenOf(raw: JsonObject, properties: List<Property>): List<Pair<String, String>> = properties.flatMap { one ->
    val value = raw[one.key]
    val path = "/${one.key}"
    when (one.type) {
        Type.Child -> listOfNotNull(value.asText?.let { it to path })
        Type.Children -> if (value is JsonObject) listOf(value["componentId"].asText.orEmpty() to "$path/componentId") else value.all.mapIndexed { i, id -> id.asText.orEmpty() to "$path/$i" }
        Type.PlainRecords -> value.all.flatMapIndexed { i, each -> childrenOf(each as JsonObject, one.fields).map { (id, at) -> id to "$path/$i$at" } }
        else -> emptyList()
    }
}
