package net.arxenal.a2ui

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject

/** What is wrong with a message, and where. [id] is one of `errors` in renderer.json. */
internal class Problem(val code: String, val path: String, val id: String, val values: Map<String, String> = emptyMap())

internal const val VALIDATION_FAILED = "VALIDATION_FAILED"
internal const val CATALOG_NOT_FOUND = "CATALOG_NOT_FOUND"

private val COLOR = Regex("#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{8})")

internal fun isColor(value: JsonElement?): Boolean = value.asText?.let(COLOR::matches) == true

internal fun isIcon(value: JsonElement?): Boolean = value.asText in Tables.icons

internal fun isId(value: JsonElement?): Boolean {
    val all = codePoints(value.asText ?: return false)
    return all.isNotEmpty() && isIdStart(all[0]) && all.all(::isIdPart)
}

/** Points of a scale as they come: the first at 0, the last at 1, and rising in both. */
internal fun isScale(value: JsonElement?): Boolean {
    if (value.asText == "even" || value.asText == "log") return true
    val points = (value as? JsonArray)?.map { one -> (one as? JsonObject)?.let { (it["at"].asNumber ?: return false) to (it["value"].asNumber ?: return false) } ?: return false } ?: return false
    return points.size >= 2 && points.first().first == 0.0 && points.last().first == 1.0 && points.zipWithNext().all { (a, b) -> a.first < b.first && a.second < b.second }
}

internal fun isPath(raw: JsonElement?): Boolean = (raw as? JsonObject)?.get("@path").asText != null

internal fun isCall(raw: JsonElement?): Boolean = (raw as? JsonObject)?.get("@call").asText != null

/** Looks through a message, and remembers what is wrong. [catalog] is that of the surface, for calls that don't say theirs. */
internal class Checker(private val catalog: String? = null) {
    val problems = mutableListOf<Problem>()

    fun add(path: String, id: String, values: Map<String, String> = emptyMap(), code: String = VALIDATION_FAILED) {
        problems += Problem(code, path.ifEmpty { "/" }, id, values)
    }

    fun wrong(path: String, id: String, values: Map<String, String> = emptyMap()): Unit = add(path, "wrong", mapOf("what" to what(id, values)))

    /** An object that has only what is named, and all that has to be there. */
    fun check(value: JsonElement?, path: String, properties: List<Property>) {
        if (value !is JsonObject) return wrong(path, "object")
        for ((key, one) in value) {
            val property = properties.find { it.key == key }
            when {
                property != null -> check(one, property, path + pathOf(listOf(key)))
                key.startsWith("@") -> add(path + pathOf(listOf(key)), "reserved", mapOf("name" to key), "INVALID_RESERVED_KEY")
                else -> add(path + pathOf(listOf(key)), "unknown_property", mapOf("name" to key))
            }
        }
        for (one in properties) if (one.required && one.key !in value) add(path + pathOf(listOf(one.key)), "missing", mapOf("name" to one.key))
    }

    // A path or a call. False if it is neither
    private fun isBound(value: JsonElement, path: String, calls: Boolean = true): Boolean {
        if (value !is JsonObject) return false
        if ("@path" in value) check(value, path, Tables.piece("path")) else if (calls && "@call" in value) call(value, path) else return false
        return true
    }

    private fun call(value: JsonObject, path: String) {
        val name = value["@call"].asText ?: return wrong("$path/@call", "string")
        if (name == "@index") return check(value, path, Tables.piece("index"))
        val own = value["catalogId"]
        val from = if (own == null) catalog else own.asText ?: textOf(own)
        val known = Tables.catalog(from) ?: return add(
            if (own == null) "$path/@call" else "$path/catalogId",
            if (from == null) "no_default_catalog" else "no_catalog",
            mapOf("name" to from.orEmpty()),
            CATALOG_NOT_FOUND,
        )
        val args = Tables.functions[name].takeIf { known == Catalog.Basic } ?: return add("$path/@call", "no_function", mapOf("name" to name))
        check(value, path, Tables.call(args))
    }

    private fun list(value: JsonElement, path: String, least: Int = 0, each: (JsonElement, String) -> Unit) {
        if (value !is JsonArray || value.size < least) return wrong(path, if (least > 0) "list_from" else "list", mapOf("n" to "$least"))
        value.forEachIndexed { i, one -> each(one, "$path/$i") }
    }

    fun check(value: JsonElement, property: Property, path: String) {
        // One that can be written there, or a path, or a call
        fun either(isRight: Boolean, id: String, calls: Boolean = true) {
            if (!isRight && !isBound(value, path, calls)) wrong(path, id)
        }
        fun plain(isRight: Boolean, id: String, values: Map<String, String> = emptyMap()) {
            if (!isRight) wrong(path, id, values)
        }
        val least = property.least
        when (property.type) {
            Type.Text, Type.Picture -> either(value.asText != null, "string")
            Type.Color -> either(isColor(value), "color")
            Type.Number, Type.Whole -> either(value.asNumber != null || property.canBeNone && value.asText == "", "number")
            Type.YesNo -> either(value.asYesNo != null, "bool")
            Type.Texts -> either(value is JsonArray && value.all { it.asText != null }, "strings")
            Type.YesNos -> list(value, path, least ?: 0) { one, at -> check(one, YES_NO, at) }
            Type.Numbers -> if (!isBound(value, path, false)) list(value, path) { one, at -> if (one.asNumber == null && !(one === JsonNull && property.holes)) wrong(at, "number") }
            Type.Wholes -> if (!isBound(value, path, false)) list(value, path) { one, at -> if (one.asWhole == null) wrong(at, "whole") }
            Type.Rows -> if (!isBound(value, path, false)) list(value, path) { one, at -> if (one !is JsonArray || one.any { it.asText == null }) wrong(at, "strings") }
            Type.Records -> if (!isBound(value, path, false)) list(value, path) { one, at -> check(one, at, property.fields) }
            Type.PlainRecords -> list(value, path, least ?: 0) { one, at -> check(one, at, property.fields) }
            Type.Options -> check(value, path, Tables.components.getValue(property.of).properties)
            Type.Args -> check(value, path, property.fields)
            Type.One -> plain(value.asText in property.values, "one_of", mapOf("all" to property.values.joinToString()))
            Type.Several -> list(value, path) { one, at -> check(one, Property("", Type.One, values = property.values), at) }
            Type.Width -> plain(value.asWhole?.let { it >= 1 } ?: (value.asText == "natural" || value.asText == "fill"), "width")
            Type.Icon -> either(isIcon(value), "icon", calls = false)
            Type.BasicIcon -> {
                val name = value.asText
                if (value is JsonObject && "svgPath" in value) check(value, path, Tables.piece("svg"))
                else either(name != null && (name in Tables.basicIcons || name in Tables.otherIcons), "icon", calls = false)
            }
            Type.Scale -> either(isScale(value), "scale", calls = false)
            Type.Component, Type.Child -> plain(isId(value), "id")
            Type.Children -> if (value is JsonObject) check(value, path, Tables.piece("children_from_a_list")) else plain(value is JsonArray && value.all(::isId), "children")
            Type.Action -> action(value, path)
            Type.Checks -> list(value, path) { one, at -> check(one, at, Tables.piece("check")) }
            Type.Condition -> either(false, "condition")
            Type.Any -> if (value is JsonObject && !isBound(value, path)) names(value, path)
            Type.Values -> if (value is JsonObject) value.forEach { (key, one) -> deep(one, path + pathOf(listOf(key))) } else wrong(path, "object")
            Type.PlainText -> plain(value.asText != null, "string")
            Type.PlainYesNo -> plain(value.asYesNo != null, "bool")
            Type.PlainNumber -> plain(value.asNumber != null, "number")
            Type.PlainWhole -> plain(value.asWhole?.let { it >= (least ?: Int.MIN_VALUE) } == true, if (least == null) "whole" else "whole_from", mapOf("n" to "$least"))
            Type.PlainObject -> plain(value is JsonObject, "object")
            Type.Metadata -> check(value, path, Tables.piece("metadata"))
            Type.Components -> list(value, path, 1) { _, _ -> } // Each is looked at by itself, as the others are taken without it
            Type.Anything -> Unit
        }
    }

    // What begins with one @ means something, and @@ stands for one
    private fun names(value: JsonObject, path: String) {
        for (key in value.keys) if (key.startsWith("@") && !key.startsWith("@@")) add(path + pathOf(listOf(key)), "reserved", mapOf("name" to key), "INVALID_RESERVED_KEY")
    }

    private fun deep(value: JsonElement, path: String) {
        if (value is JsonArray) return value.forEachIndexed { i, one -> deep(one, "$path/$i") }
        if (value !is JsonObject || isBound(value, path)) return
        names(value, path)
        value.forEach { (key, one) -> deep(one, path + pathOf(listOf(key))) }
    }

    private fun action(value: JsonElement, path: String) {
        when (val only = (value as? JsonObject)?.keys?.singleOrNull()) {
            "event" -> check(value.getValue(only), "$path/event", Tables.piece("event"))
            "functionCall" -> (value.getValue(only) as? JsonObject)?.let { call(it, "$path/functionCall") } ?: wrong("$path/functionCall", "object")
            else -> wrong(path, "action")
        }
    }

    private companion object {
        val YES_NO = Property("", Type.YesNo)
    }
}
