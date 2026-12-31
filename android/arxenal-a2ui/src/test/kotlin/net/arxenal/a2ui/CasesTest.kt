package net.arxenal.a2ui

import androidx.compose.ui.test.junit4.v2.createComposeRule
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** `a2ui/cases` of the catalogue: messages in, and after each step what is shown, what is offered on a real composition, and what goes back. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class CasesTest {
    @get:Rule
    val rule = createComposeRule()

    private fun problems(step: JsonObject, came: JsonObject, before: JsonObject): List<String> = buildList {
        fun compare(what: String, wanted: JsonElement?) {
            val given = came[what]
            if (wanted == null && given == null || wanted != null && given != null && same(wanted, given)) return
            add("$what:\n        wanted $wanted\n        given  $given")
        }
        val none = JsonArray(emptyList())
        compare("gives", step["gives"])
        compare("sends", step["sends"] ?: none)
        compare("opened", step["opened"] ?: none)
        compare("another_key", step["another_key"] ?: none)
        // Left out, it is as it was
        compare("shows", before["shows"])
        compare("offers", before["offers"])
    }

    @Test
    fun everyCase() {
        val screen = Screen(rule)
        var steps = 0
        for ((file, cases) in Catalogue.cases) {
            val wrong = mutableListOf<String>()
            val some = cases.filter { "a2ui/$file/${it.text("name")}" !in Catalogue.missing }
            for (case in some) {
                val agent = screen.agent(case["app"] as? JsonObject)
                var before = json("""{"shows": {}, "offers": {}}""")
                val all = case.records("steps").flatMapIndexed { i, step ->
                    steps++
                    before = JsonObject(before + step.filterKeys { it == "shows" || it == "offers" })
                    val came = try {
                        agent.step(step)
                    } catch (e: IllegalStateException) {
                        return@flatMapIndexed listOf("step $i: $e")
                    }
                    problems(step, came, before).map { "step $i, $it" }
                }
                if (all.isNotEmpty()) wrong += "${case.text("name")}:\n    " + all.joinToString("\n    ")
            }
            tallied += Triple("a2ui cases, $file", some.size, wrong)
        }
        tally("a2ui steps", steps, emptyList()) // Those of a case that fails are told with that
        val failed = tallied.mapNotNull { (what, all, wrong) -> runCatching { tally(what, all, wrong) }.exceptionOrNull()?.message }
        assertTrue(failed.joinToString("\n"), failed.isEmpty())
        tally("a2ui cases, all", tallied.sumOf { it.second }, emptyList())
        assertEquals(Catalogue.cases.values.sumOf { it.size }, tallied.sumOf { it.second } + Catalogue.missing.keys.count { it.startsWith("a2ui/") })
    }

    private val tallied = mutableListOf<Triple<String, Int, List<String>>>()

    @Test
    fun everyFunction() {
        val file = Catalogue.read("a2ui/cases/functions.json")
        val screen = Screen(rule)
        val wrong = mutableListOf<String>()
        val calls = file.records("calls")
        for (one in calls) {
            val agent = screen.agent()
            agent.step(json("""{"send": {"version": "1.0", "createSurface": {"surfaceId": "main", "catalogId": "$BASIC", "dataModel": ${file["data"]}, "components": [
                {"id": "root", "@catalogId": "$ARXENAL", "component": "Page", "children": ["go"]},
                {"id": "words", "component": "Text", "text": "Go"},
                {"id": "go", "component": "Button", "child": "words", "action": {"event": {"name": "is", "context": {"is": ${one["call"]}}}}}
            ]}}}"""))
            val sent = agent.step(json("""{"do": {"on": "main", "operate": {"id": "go", "op": "invoke"}}}"""))["sends"].all.single() as JsonObject
            val message = sent["message"] as JsonObject
            val gives = (message["action"] as? JsonObject)?.let { (it["context"] as JsonObject)["is"] }
            val error = (message["error"] as? JsonObject)?.get("message")
            val fits = if ("error" in one) error == one["error"] && (message["error"] as JsonObject)["code"].asText == "EXECUTION_ERROR" else gives != null && same(one.getValue("gives"), gives)
            if (!fits) wrong += "${one["call"].toString().take(200)}: wanted ${one["gives"] ?: one["error"]}, given ${gives ?: error}"
        }
        tally("a2ui functions", calls.size, wrong)
    }
}
