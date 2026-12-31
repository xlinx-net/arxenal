package net.arxenal.a2ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.unit.dp
import java.io.File
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject
import net.arxenal.Affordance
import net.arxenal.Kind
import net.arxenal.Operation
import net.arxenal.Outcome
import net.arxenal.Stage
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/**
 * What is set is what would be made (262). Every component of the pages by itself, as an agent says it, with each of its options taken away and put back, each list in it empty, and each number, switch and choice another (285). After each of these, and after everything that others can do to it, it
 * offers what one offers that is made anew from what the renderer has.
 */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SetIsMadeTest {
    @get:Rule
    val rule = createComposeRule()

    // Both of them, on a stage each
    private class Beside(val agent: Agent, val number: Int) {
        val made = Stage()
    }

    private var agent by mutableStateOf<Agent?>(null)
    private var beside by mutableStateOf<Beside?>(null)

    private fun show() = rule.setContent {
        val agent = agent ?: return@setContent
        for (one in agent.renderer.surfaces) key(one) {
            val stage = rememberA2uiStage(one).also { agent.stages[one] = it }
            Box(Modifier.requiredSize(466.dp)) { ArxA2uiSurface(one, stage = stage, round = true) }
            val new = beside
            if (new != null) key(new.number) { Box(Modifier.requiredSize(466.dp)) { ArxA2uiSurface(one, stage = new.made, round = true) } }
        }
    }

    // All that differ. A page is only what is in it
    private fun every(): Set<JsonObject> {
        val all = LinkedHashSet<JsonObject>()
        fun find(some: List<JsonElement>): Unit = some.map { it.jsonObject }.forEach { one ->
            all += one
            find(one["children"].all)
            one["pages"].all.forEach { find(it.jsonObject["children"].all) }
        }
        File(Catalogue.directory, "pages").listFiles().orEmpty().filter { it.extension == "json" }.sorted().forEach { find(Catalogue.read("pages/${it.name}").records("options")) }
        return all
    }

    // It has something of its own that the agent didn't ask to hear of, so the renderer doesn't know it either
    private fun hasItsOwn(all: List<Entry>): Boolean = all.any { one ->
        val untold = Tables.writes[one.component].orEmpty().any { it.onlyIfSaid && it.on !in one.options && one.component != "time_picker" } // Which has no wheel for seconds then
        val fine = one.component == "channels" && one.options["space"].asText in setOf("hsv", "hsl") // The hue of a grey, which no text of a colour has
        val half = one.component == "date_field" && one.options["value"].asText.orEmpty().length != 10 // A date that somebody is in the middle of
        untold || fine || half || one.component in setOf("now_playing", "color_picker") || hasItsOwn(one.children.orEmpty()) || hasItsOwn(one.pages.orEmpty().flatMap { it.children })
    }

    private var number = 0

    // But for where the dial and the lists are. Nor by the numbers of what nobody gave an id, as one that is gone is never given again: only in which order these are
    private fun offered(stage: Stage): JsonArray {
        val numbers = HashMap<String, String>()
        fun plain(one: JsonElement): JsonElement = when (one) {
            is JsonArray -> JsonArray(one.map(::plain))
            is JsonObject -> JsonObject(one.mapValues { plain(it.value) })
            else -> one.asText?.let { text -> words(GIVEN.replace(text) { numbers.getOrPut(it.value) { "${it.groupValues[1]}-n${numbers.size}" } }) } ?: one
        }
        return JsonArray(stage.registry.list().map { plain(JsonObject(offer(it) - "focused")) })
    }

    // What is another, or null
    private fun another(agent: Agent, used: Boolean): String? {
        val surface = agent.renderer.surfaces.single()
        if (used && rule.runOnIdle { hasItsOwn(surface.entries) }) return null
        val new = Beside(agent, ++number)
        rule.runOnIdle { beside = new }
        rule.waitForIdle()
        return rule.runOnIdle {
            val now = agent.stages.getValue(surface)
            // Somebody has the list of a menu open, or a keyboard
            val result = if (now.registry.contexts.size != new.made.registry.contexts.size) null else {
                val (is0, wanted) = offered(now) to offered(new.made)
                if (same(wanted, is0)) null else is0.zip(wanted).filterNot { (a, b) -> same(b, a) }.take(3).joinToString { (a, b) -> "\n        it is   $a\n        made it $b" } + if (is0.size == wanted.size) "" else "\n        ${is0.size} and not ${wanted.size}"
            }
            beside = null
            result
        }
    }

    private fun operationsOn(one: Affordance, mayBeNone: Boolean): List<Operation> = plainOn(one) + if (mayBeNone) listOf(Operation.Set("")) else emptyList()

    private fun plainOn(one: Affordance): List<Operation> = when {
        one.kind == Kind.Range -> listOf(0f, 0.5f, 1f).map { Operation.Set(one.min + (one.max - one.min) * it) } + Operation.Nudge(-1)
        one.kind == Kind.Toggle -> listOf(Operation.Flip(true), Operation.Flip(false))
        one.items.isEmpty() -> emptyList()
        one.kind == Kind.Choice -> listOf(Operation.Choose(one.items.last().id))
        else -> listOf(Operation.Select(one.items.last().id))
    }

    // Each number and each switch at others, also far beyond its ends, and each word that is one of a few another of these, also those that the agent had said nothing of. The pictures of these are in :arxenal
    private fun others(entry: JsonObject): List<Pair<String, JsonObject>> {
        val file = Catalogue.read("components.json")
        val component = file.records("components").first { it.text("name") == entry.text("component") }
        val shared = component["also"].all.mapNotNull { (file["common_options"] as JsonObject)[it.asText] }.flatMap { it.all }
        return (component.records("options") + shared.map { it.jsonObject }).filter { it["agents"].asYesNo != false }.flatMap { option ->
            val key = option.text("name")
            val now = entry[key]
            val at = now.asNumber ?: 0.0
            val values: List<JsonElement> = when (option.text("type")) {
                "bool" -> listOf(true, false).filter { it != now.asYesNo }.map(::JsonPrimitive)
                "int", "float" -> listOf(at + 1, at - 1, at + 30, 0.0, 1e5, -1e5).distinct().filter { it != now.asNumber }.map { if (it % 1 == 0.0) JsonPrimitive(it.toInt()) else JsonPrimitive(it) }
                "enum" -> option["values"].all.filter { it != now }
                else -> emptyList()
            } + if (key in setOf("value", "date") && now.asText != "" && (option.text("type") == "string" || option["can_be_none"].asYesNo == true)) listOf(words("")) else emptyList()
            values.map { " with $key $it" to JsonObject(entry + (key to it)) }
        }
    }

    // A toast that is there for no time is gone by the time that a new one comes
    private fun isKnown(name: String, what: String): Boolean = name == "toast" && what.startsWith(" with ms ")

    @Test
    fun whatIsSetIsWhatWouldBeMade() {
        show()
        val all = every().groupBy { it.text("component") }
        val wrong = mutableListOf<String>()
        val onlyItKnows = sortedSetOf<String>()
        var ways = 0
        var done = 0
        for ((name, entries) in all) for (entry in if (name == "page") entries.take(1).map { JsonObject(it - "children") } else entries) {
            val said = surfaceOf(listOf(entry)).map { it.jsonObject }.let { some -> some.filter { it.text("id") == "root" } + some.filter { it.text("id") != "root" } }
            fun message(root: JsonObject, makes: Boolean) = JsonObject(mapOf("version" to words("1.0"), (if (makes) "createSurface" else "updateComponents") to JsonObject(
                mapOf("surfaceId" to words("main"), "components" to JsonArray(listOf(root) + said.drop(1))) + if (makes) mapOf("catalogId" to words(ARXENAL)) else emptyMap(),
            )))
            val root = said.first()
            val roots = listOf("" to root) + root.filterKeys { it !in setOf("id", "component", "children", "pages") }.flatMap { (key, value) ->
                listOf(" without $key" to JsonObject(root - key)) + if (value.all.isEmpty()) emptyList() else listOf(" with an empty $key" to JsonObject(root + (key to JsonArray(emptyList()))))
            }
            val longest = entry === entries.maxBy { "$it".length }
            val more = if (longest) others(entry).map { (what, other) -> what to surfaceOf(listOf(other)).map { it.jsonObject }.first { it.text("id") == "root" } } else emptyList()
            for ((at, way) in (roots + more).withIndex()) {
                val (what, one) = way
                fun begin(with: JsonObject) = Agent(rule, json("""{"pictures": [""]}""").jsonObject).also {
                    rule.runOnIdle {
                        beside = null
                        agent = it
                        it.renderer.receive(message(with, true))
                    }
                    rule.waitForIdle()
                }
                var fine = true
                fun look(on: Agent, used: Boolean, where: String) {
                    if (fine) another(on, used)?.let {
                        wrong += "$name$what, $where: $it"
                        fine = false
                    }
                }
                // First only what the agent says, and nobody uses it
                val quiet = begin(root)
                for (each in if (at < roots.size) listOf(one, root, one) else listOf(one, root)) {
                    rule.runOnIdle { quiet.renderer.receive(message(each, false)) }
                    look(quiet, false, if (each === root) "and all said again" else "and nothing else")
                }
                if (at >= roots.size) { // What others do to these is the same as to the first ones
                    val refused = quiet.sent.isNotEmpty()
                    if (!refused && !isKnown(name, what)) ways++ else if (wrong.lastOrNull()?.startsWith("$name$what,") == true) wrong.removeLast()
                    continue
                }
                val now = begin(one)
                if (now.sent.isNotEmpty()) continue // It has to be there, and the agent was told so
                val surface = rule.runOnIdle { now.renderer.surfaces.single() }
                if (rule.runOnIdle { hasItsOwn(surface.entries) }) onlyItKnows += name
                val stage = now.stages.getValue(surface)
                for (each in rule.runOnIdle { stage.registry.list() }) for (operation in operationsOn(each, "allowEmpty" in root)) {
                    val gives = rule.runOnIdle { if (stage.registry.contexts.size > 1) null else stage.registry.operate(each.id, operation) }
                    if (gives == Outcome.Done) done++
                    look(now, true, "$operation of ${each.id}")
                }
                rule.runOnIdle { now.renderer.receive(message(root, false)) }
                look(now, true, "and then with it")
                rule.runOnIdle { now.renderer.receive(message(one, false)) }
                look(now, true, "and then so again")
                ways++
            }
        }
        println("${all.size} components in $ways ways, set and made anew, with $done operations. Those that have something of their own: $onlyItKnows")
        assertTrue("${all.size}, $done", all.size == Tables.components.size && done > 1000)
        tally("a2ui, set as it would be made", ways, wrong)
    }

    private companion object {
        val GIVEN = Regex("(line|card|note|color)-[0-9]+")
    }
}
