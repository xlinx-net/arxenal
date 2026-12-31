package net.arxenal.a2ui

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject

/** The names on the way to a place in the data. */
internal typealias Way = List<String>

// Names that a program in JavaScript would trip over. No platform takes them, so that all are the same
private val NEVER = setOf("__proto__", "constructor", "prototype")

/** The way to a place, from the root of the data. [scope] is where what has no slash at its beginning begins. */
internal fun wayTo(path: String, scope: Way = emptyList()): Way {
    val names = path.split('/').filter(String::isNotEmpty)
    val own = if (path == ".") emptyList() else names.map { it.replace("~1", "/").replace("~0", "~") }
    val odd = path.indices.any { path[it] == '~' && path.getOrNull(it + 1) != '0' && path.getOrNull(it + 1) != '1' }
    if (odd || own.any { it in NEVER }) throw Wrong("path", mapOf("name" to path))
    return if (path.startsWith('/')) own else scope + own
}

internal fun pathOf(way: Way): String = way.joinToString("") { "/" + it.replace("~", "~0").replace("/", "~1") }

internal fun Way.isIn(other: Way): Boolean = size >= other.size && subList(0, other.size) == other

// Which one of a list. Null if that is no number of one
private fun placeOf(name: String): Int? =
    name.takeIf { one -> one.isNotEmpty() && one.all { it in '0'..'9' } && (one == "0" || one[0] != '0') }?.let { it.toIntOrNull() ?: Int.MAX_VALUE }

internal fun lookUp(data: JsonElement, way: Way): JsonElement? = way.fold(data as JsonElement?) { now, name ->
    when (now) {
        is JsonArray -> placeOf(name)?.let(now::getOrNull)
        is JsonObject -> now[name]
        else -> null
    }
}

/** The data with something else in one place. Null takes it away, and in a list leaves null. */
internal fun put(data: JsonElement?, way: Way, value: JsonElement, last: Int): JsonElement = put(data, way, 0, value, last)

private fun put(data: JsonElement?, way: Way, from: Int, value: JsonElement, last: Int): JsonElement {
    if (from == way.size) return value
    val name = way[from]
    fun noPlace(): Nothing = throw Wrong("path", mapOf("name" to pathOf(way)))
    fun within(now: JsonElement?) = put(now, way, from + 1, value, last)
    fun within(all: List<JsonElement>): JsonElement {
        val at = placeOf(name)?.takeIf { it <= last } ?: noPlace()
        if (value === JsonNull && at >= all.size) return JsonArray(all)
        val now = all + List(maxOf(0, at + 1 - all.size)) { JsonNull }
        return JsonArray(now.toMutableList().also { it[at] = within(now[at].takeUnless { one -> one.isNothing }) })
    }
    return when (data) {
        is JsonArray -> within(data as List<JsonElement>)
        is JsonObject -> when {
            value === JsonNull && name !in data -> data
            value === JsonNull && from == way.lastIndex -> JsonObject(data - name)
            else -> JsonObject(data + (name to within(data[name])))
        }
        null, JsonNull -> when {
            value === JsonNull -> data ?: JsonObject(emptyMap())
            placeOf(name) != null -> within(emptyList<JsonElement>())
            else -> JsonObject(mapOf(name to within(null)))
        }
        else -> noPlace() // Nothing can be in a text or a number
    }
}

/** The data without what is in one place. As it is where there is no such place, or none any more: an object that somebody made a list or a text of has nothing to take out. In a list null is left there. It never fails. */
internal fun without(data: JsonElement, way: Way): JsonElement {
    val name = way.firstOrNull() ?: return JsonNull
    val rest = way.drop(1)
    return when (data) {
        is JsonObject -> data[name]?.let { one -> JsonObject(if (rest.isEmpty()) data - name else data + (name to without(one, rest))) } ?: data
        is JsonArray -> {
            val at = placeOf(name)?.takeIf { it in data.indices } ?: return data
            JsonArray(data.mapIndexed { i, one -> if (i == at) without(one, rest) else one })
        }
        else -> data
    }
}

internal enum class Large { Deep, Many }

/** Whether something is deeper, or has more values in it, than it may have. It stops counting there, and goes into nothing itself. */
internal fun measure(value: JsonElement, deepest: Int, most: Int): Large? {
    val open = ArrayDeque(listOf(value to 0))
    var count = 0
    while (true) {
        val (now, depth) = open.removeLastOrNull() ?: return null
        if (depth > deepest) return Large.Deep
        if (++count > most) return Large.Many
        when (now) {
            is JsonObject -> now.values.forEach { open += it to depth + 1 }
            is JsonArray -> now.forEach { open += it to depth + 1 }
            else -> Unit
        }
    }
}
