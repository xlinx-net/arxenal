package net.arxenal.a2ui

import androidx.compose.ui.test.junit4.v2.createComposeRule
import java.io.File
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject
import net.arxenal.About
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

private fun id(one: JsonObject): String? = one["id"].asText ?: one["label"].asText?.lowercase()

/** A page of the catalogue as a flat list of A2UI's components. */
internal fun surfaceOf(entries: List<JsonObject>): JsonArray {
    val names = java.util.IdentityHashMap<JsonObject, String>()
    val named = HashMap<String, String>()
    fun inside(one: JsonObject) = one["children"].all.map { it.jsonObject }
    fun pages(one: JsonObject) = one["pages"].all.map { it.jsonObject }
    fun name(all: List<JsonObject>) {
        for (one in all) {
            val name = "c${names.size}"
            names[one] = name
            id(one)?.let { named[it] = name }
            name(inside(one))
            pages(one).forEach { name(inside(it)) }
        }
    }
    name(entries)
    fun said(options: List<Property>, given: JsonObject): Map<String, JsonElement> = given.entries.filter { it.key !in setOf("component", "children", "pages") }.mapNotNull { (key, value) ->
        val option = options.find { it.option == key } ?: return@mapNotNull null
        option.key to when {
            value === JsonNull && option.nullable -> json("""{"@path": "/unknown"}""")
            option.type == Type.Action && value.asYesNo == true -> json("""{"event": {"name": "$key"}}""")
            option.type == Type.Component -> JsonPrimitive(named[value.asText!!] ?: value.asText)
            option.type == Type.Records -> JsonArray(value.all.map { JsonObject(said(option.fields, it.jsonObject)) })
            option.type == Type.Options -> JsonObject(said(Tables.components.getValue(option.of).properties, value.jsonObject))
            else -> value
        }
    }.toMap()
    val made = mutableListOf<JsonObject>()
    fun add(one: JsonObject): JsonPrimitive {
        val isRoot = one === entries[0]
        val name = JsonPrimitive(if (isRoot) "root" else names.getValue(one))
        val component = one.text("component")
        val more = HashMap<String, JsonElement>()
        val over = if (isRoot) entries.drop(1).map(::add) else emptyList()
        if ("children" in one || over.isNotEmpty()) more["children"] = JsonArray(inside(one).map(::add) + over)
        if ("pages" in one) more["pages"] = JsonArray(pages(one).map { JsonObject(mapOf("label" to it.getValue("label"), "children" to JsonArray(inside(it).map(::add)))) })
        made += JsonObject(mapOf("id" to name, "component" to JsonPrimitive(pascal(component))) + said(Tables.components.getValue(component).properties, one) + more)
        return name
    }
    add(entries[0])
    return JsonArray(made)
}

/** Every page of the catalogue, said by an agent: the same components with the same options, and the same document but for its ids. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class PagesTest {
    @get:Rule
    val rule = createComposeRule()

    // Without ids, without what a renderer adds to keep what a person changes, and without the end of a countdown, which is nobody's action
    private fun plain(one: JsonObject, like: JsonObject): JsonObject {
        val component = one.text("component")
        val left = one.filter { (key, value) ->
            key !in setOf("id", "about", "transport") && !(component == "chooser" && key == "list") && !(key == "children" && value.all.isEmpty()) && !(component == "countdown" && key == "on_done") &&
                (!key.startsWith("on_") || key in like)
        }
        fun both(all: JsonElement?, other: JsonElement?) = JsonArray(all.all.mapIndexed { i, each -> plain(each.jsonObject, other.all.getOrNull(i)?.jsonObject ?: each.jsonObject) })
        return JsonObject(left.mapValues { (key, value) ->
            when (key) {
                "children" -> both(value, like[key])
                "pages" -> JsonArray(value.all.mapIndexed { i, page ->
                    JsonObject(mapOf("label" to page.jsonObject.getValue("label"), "children" to both(page.jsonObject["children"], like[key].all.getOrNull(i)?.jsonObject?.get("children"))))
                })
                else -> value
            }
        })
    }

    private fun withoutIds(document: JsonObject) = JsonArray(document["affordances"].all.map { JsonObject(it.jsonObject - setOf("id", "together", "group", "context", "choose_from")) })

    @Test
    fun everyPage() {
        val screen = Screen(rule, systemKeyboard = false)
        val wrong = mutableListOf<String>()
        val pages = File(Catalogue.directory, "pages").listFiles().orEmpty().filter { it.extension == "json" }.sorted().map { Catalogue.read("pages/${it.name}") }
        // Without what has no one root: a list with its search beside it
        // To an agent a field without data is one that nobody has filled in yet, and not one that nobody knows
        val some = pages.filter { it.text("name") !in setOf("none_or_unknown", "picked_or_unknown") }.filter { it.records("options").run { size == 1 || first().text("component") == "page" } }
        for (page in some) {
            val name = page.text("name")
            val options = page.records("options")
            val agent = screen.agent(json("""{"pictures": [""]}"""))
            val came = agent.step(json("""{"send": {"version": "1.0", "createSurface": {"surfaceId": "main", "catalogId": "$ARXENAL", "components": ${surfaceOf(options)}}}}"""))
            if (came["sends"].all.isNotEmpty()) wrong += "$name: ${came["sends"]}"
            val shown = came.getValue("shows").jsonObject.getValue("main").all.map { it.jsonObject }
            if (shown.size != options.size) wrong += "$name: ${shown.size} and not ${options.size}"
            shown.zip(options).forEach { (one, like) ->
                val (given, wanted) = plain(one, like) to plain(like, like)
                if (!same(wanted, given)) wrong += "$name:\n    wanted $wanted\n    given  $given"
            }
            if ("after" in page || "groups" in page) continue // What an app does with it, and what it says of sections, has no place in A2UI
            val document = rule.runOnIdle { agent.stage("main").registry.document(About(name)) }
            val (wanted, given) = withoutIds(page.getValue("affordances").jsonObject) to withoutIds(document)
            if (!same(wanted, given)) wrong += "$name, document:\n    wanted $wanted\n    given  $given"
        }
        tally("a2ui pages", some.size, wrong)
    }
}
