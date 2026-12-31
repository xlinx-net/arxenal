package net.arxenal.a2ui

import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.painter.ColorPainter
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.dp
import kotlin.random.Random
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import net.arxenal.Operation
import net.arxenal.Outcome
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

private const val PAGE = """{"id": "root", "component": "Page", "children": ["go", "ask"]}"""
private const val DIALOG = """{"id": "ask", "component": "Dialog", "title": "Pay?", "buttons": [{"label": "No", "onPress": {"event": {"name": "no"}}}, {"label": "Yes", "onPress": {"event": {"name": "yes"}}}]}"""

private fun button(id: String, name: String = id) = """{"id": "$id", "component": "Button", "label": "$id", "onPress": {"event": {"name": "$name"}}}"""

/** What the cases of the catalogue can't say: what is drawn, an app that does something while it is told, what comes between two frames, and messages that nobody would write. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h1000dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SurfaceTest {
    @get:Rule
    val rule = createComposeRule()

    private fun create(vararg components: String, data: String = "{}", id: String = "main", catalog: String = ARXENAL) =
        """{"version": "1.0", "createSurface": {"surfaceId": "$id", "catalogId": "$catalog", "components": [${components.joinToString()}], "dataModel": $data}}"""

    private fun update(vararg components: String) = """{"version": "1.0", "updateComponents": {"surfaceId": "main", "components": [${components.joinToString()}]}}"""

    private fun data(path: String, value: String) = """{"version": "1.0", "updateDataModel": {"surfaceId": "main", "path": "$path", "value": $value}}"""

    private fun Agent.says(vararg messages: String) = step(json("""{"send": [${messages.joinToString()}]}"""))

    private fun JsonObject.names() = getValue("sends").all.map { ((it as JsonObject)["message"] as JsonObject).let { one -> (one["action"] as? JsonObject)?.get("name").asText ?: one.keys.last() } }

    private fun Agent.offered(id: String = "main") = stage(id).registry.list().map { it.id }

    @Test
    fun whatAnAppHandsInWhileItIsToldGoesOutAfterTheRest() {
        val sent = mutableListOf<String>()
        lateinit var renderer: A2uiRenderer
        renderer = A2uiRenderer(send = { message, _ ->
            sent += message.keys.last()
            if ("action" in message) {
                renderer.receive("""[${update("""{"id": "x", "component": "Nothing"}""")}, {"version": "1.0", "deleteSurface": {"surfaceId": "main"}}]""")
                assertEquals(listOf("action"), sent) // One after the other
            }
        }, clock = { 0 })
        renderer.receive(create(PAGE, button("go")))
        val surface = renderer.surfaces.single()
        surface.entries[0].children!![0].calls.getValue("on_press")(emptyList())
        assertEquals(listOf("action", "error"), sent)
        assertFalse(surface.isThere)
        assertTrue(renderer.surfaces.isEmpty())
    }

    @Test
    fun whatIsNoJsonIsToldAndNothingElse() {
        val sent = mutableListOf<JsonObject>()
        val renderer = A2uiRenderer(send = { message, _ -> sent += message })
        for (text in listOf("{", "", "nonsense", """{"version": "1.0", "createSurface": {"surfaceId": "a", "sendDataModel": yes}}""")) renderer.receive(text)
        assertEquals(List(4) { "A message has to be an object." }, sent.map { (it["error"] as JsonObject).text("message") })
        assertTrue(renderer.surfaces.isEmpty())
    }

    // What is drawn is a frame behind what the agent said
    @Test
    fun aPressOnWhatIsSomethingElseByNowDoesNothing() {
        val agent = Screen(rule).agent()
        agent.says(create(PAGE, button("go", "keep")))
        rule.runOnIdle {
            agent.renderer.receive(update(button("go", "delete")))
            agent.stage("main").registry.operate("go", Operation.Invoke())
        }
        assertEquals(emptyList<String>(), agent.came().names())
        rule.runOnIdle { agent.stage("main").registry.operate("go", Operation.Invoke()) }
        assertEquals(listOf("delete"), agent.came().names())
    }

    @Test
    fun aComponentStaysTheSameWhereverItsThingGoes() {
        val agent = Screen(rule).agent()
        agent.says(
            create("""{"id": "root", "component": "Page", "children": {"componentId": "one", "path": "/all"}}""", """{"id": "one", "component": "Slider", "label": {"@path": "name"}}""", data = """{"all": [{"name": "A"}, {"name": "B"}]}"""),
        )
        val second = agent.stage("main").find("one-2").also { assertNotNull(it) }
        rule.runOnIdle { agent.stage("main").turnTo(second!!) }
        agent.says(data("/all", """[{"name": "B"}]"""))
        assertSame(second, agent.stage("main").find("one-2"))
        assertSame(second, agent.stage("main").focused)
        agent.says(data("/all/0/name", """"C""""))
        assertEquals("C", second!!.label)
    }

    @Test
    fun aFieldThatSomebodyTypesIntoGoesOnWhileTheAgentTalks() {
        val agent = Screen(rule, systemKeyboard = false).agent()
        agent.says(create("""{"id": "root", "component": "Page", "children": ["name", "says"]}""", """{"id": "name", "component": "TextField", "label": "Name", "value": {"@path": "/name"}}""", """{"id": "says", "component": "Text", "text": {"@path": "/name"}}"""))
        val stage = agent.stage("main")
        rule.runOnIdle { stage.turnTo(stage.find("name")!!) }
        for ((i, letter) in "Grace".withIndex()) {
            rule.runOnIdle { assertTrue(stage.type("$letter")) }
            agent.says(data("/count", "$i"))
        }
        rule.runOnIdle {
            assertEquals("name", stage.focused?.id)
            assertEquals("Grace".length, stage.focusedStop) // Where the next letter goes
        }
        assertEquals("Grace", agent.entry("main", "says").options["text"].asText)
        assertEquals("Name: Grace", stage.registry.list().first().label)
    }

    @Test
    fun aSurfaceCoversNothingButItself() {
        val agent = Screen(rule).agent()
        agent.says(create(PAGE, button("go"), DIALOG), create(PAGE, button("go"), id = "other"))
        assertEquals(listOf("no", "yes", "back"), agent.offered())
        assertEquals(listOf("go"), agent.offered("other"))
        assertNotEquals(agent.stage("main").registry.key, agent.stage("other").registry.key)
    }

    private class Connection {
        val sent = mutableListOf<Pair<JsonObject, JsonObject?>>()
        var onMessage: (String) -> Unit = {}

        fun send(message: JsonObject, along: JsonObject?) {
            sent += message to along
        }
    }

    @androidx.compose.runtime.Composable
    private fun Agent(renderer: A2uiRenderer) {
        for (surface in renderer.surfaces) key(surface) {
            ArxA2uiSurface(surface, Modifier.height(400.dp))
        }
    }

    @Test
    fun theExampleOfTheReadme() {
        val connection = Connection()
        val renderer = A2uiRenderer(send = { message, along -> connection.send(message, along) }, openUrl = { })
        connection.onMessage = { renderer.receive(it) }
        rule.setContent { Agent(renderer) }
        rule.runOnIdle { connection.onMessage(create(PAGE, button("go"))) }
        rule.onNodeWithContentDescription("go").performClick()
        rule.runOnIdle { assertEquals("go", (connection.sent.single().first["action"] as JsonObject).text("name")) }
    }

    // --- 172

    private fun asked(agent: Agent, press: (net.arxenal.Stage) -> Unit): List<String> {
        rule.runOnIdle { press(agent.stage("main")) }
        return agent.came().names()
    }

    @Test
    fun theFirstPressAfterADialogThatNobodyAskedForDoesNothing() {
        val ways = listOf<Pair<String, (net.arxenal.Stage) -> Unit>>("press" to { it.press() }, "down and up" to { it.pressDown(); it.pressUp() })
        val screen = Screen(rule)
        for ((name, press) in ways) {
            val agent = screen.agent()
            agent.says(create("""{"id": "root", "component": "Page", "children": ["go"]}""", button("go"), DIALOG))
            asked(agent, press)
            assertEquals(name, listOf("go"), asked(agent, press))
            agent.says(update(PAGE))
            assertEquals(name, emptyList<String>(), asked(agent, press))
            assertEquals(name, listOf("yes"), asked(agent, press))
        }
    }

    @Test
    fun whoTurnsHasSeenWhatOpened() {
        val agent = Screen(rule).agent()
        agent.says(create("""{"id": "root", "component": "Page", "children": ["go"]}""", button("go"), DIALOG))
        asked(agent) { it.press() }
        agent.says(update(PAGE))
        assertEquals(emptyList<String>(), asked(agent) { it.turn(-1) })
        assertEquals(listOf("no"), asked(agent) { it.press() })
    }

    @Test
    fun whatAPersonOpenedTakesTheNextPress() {
        val agent = Screen(rule).agent()
        agent.says(
            create(
                """{"id": "root", "component": "Modal", "trigger": "open", "content": "inside"}""", """{"id": "open", "component": "Text", "text": "Open"}""",
                """{"id": "inside", "component": "Button", "child": "words", "action": {"event": {"name": "inside"}}}""", """{"id": "words", "component": "Text", "text": "Inside"}""", catalog = BASIC,
            ),
        )
        rule.runOnIdle { agent.stage("main").registry.operate("root-open", Operation.Invoke()) }
        agent.came()
        asked(agent) { it.press() } // Nothing has the dial there yet
        assertEquals(listOf("inside"), asked(agent) { it.press() })
    }

    @Test
    fun nobodyOutsideOfItLosesTheFocus() {
        val renderer = A2uiRenderer(send = { _, _ -> })
        val asker = FocusRequester()
        var has by mutableStateOf(false)
        rule.setContent {
            Column {
                Box(Modifier.size(20.dp).focusRequester(asker).onFocusChanged { has = it.isFocused }.focusable())
                LaunchedEffect(Unit) { asker.requestFocus() }
                for (one in renderer.surfaces) ArxA2uiSurface(one, Modifier.size(300.dp))
            }
        }
        rule.runOnIdle { assertTrue(has) }
        rule.runOnIdle { renderer.receive(create("""{"id": "root", "component": "Page", "children": ["go"]}""", button("go"), DIALOG)) }
        rule.runOnIdle { assertTrue(has) }
        rule.runOnIdle { renderer.receive(update(PAGE)) }
        rule.runOnIdle { assertTrue(has) }
    }

    // ---

    @Test
    fun oneThatIsClosedAndSaidAnewInOneFrameOpensAgain() {
        val agent = Screen(rule).agent()
        agent.says(create(PAGE, button("go"), DIALOG))
        rule.runOnIdle {
            assertEquals(Outcome.Done, agent.stage("main").registry.operate("back", Operation.Invoke()))
            agent.renderer.receive(update(DIALOG))
        }
        agent.came()
        assertEquals(listOf("no", "yes", "back"), agent.offered())
    }

    @Test
    fun aSurfaceThatIsGoneShowsNothingAndDoesNothing() {
        val agent = Screen(rule).agent()
        agent.says(create(PAGE, button("go")))
        val old = agent.entry("main", "go")
        val surface = agent.renderer.surfaces.single()
        agent.says("""{"version": "1.0", "deleteSurface": {"surfaceId": "main"}}""", create(PAGE, button("go")))
        rule.runOnIdle { old.calls.getValue("on_press")(emptyList()) }
        assertEquals(emptyList<String>(), agent.came().names())
        assertTrue(surface.entries.isEmpty())
    }

    @Test
    fun aSecretIsNoneFromTheMomentThatAFieldIsThere() {
        val agent = Screen(rule).agent()
        // The text stands before the field that makes it one
        agent.says(create("""{"id": "root", "component": "Page", "children": ["copy", "pass"]}""", """{"id": "copy", "component": "Text", "text": {"@path": "/pass"}}""", """{"id": "pass", "component": "SecretField", "label": "Pass", "value": {"@path": "/pass"}}""", data = """{"pass": "hunter2"}"""))
        assertNull(agent.entry("main", "copy").options["text"])
        assertFalse("hunter2" in agent.renderer.surfaces.single().toString())
    }

    @Test
    fun aNumberThatIsGoneIsNeverGivenAgain() {
        val agent = Screen(rule).agent(json("""{"limits": {"drawn": 4}}"""))
        agent.says(create("""{"id": "root", "component": "Page", "children": {"componentId": "in", "path": "/all"}}""", """{"id": "in", "component": "Card", "children": {"componentId": "one", "path": "all"}}""", """{"id": "one", "component": "Button", "label": {"@path": "name"}}"""))
        val seen = mutableSetOf<String>()
        for (i in 1..12) {
            agent.says(data("/all", """[{"id": "l$i", "all": [{"name": "$i"}]}]"""))
            assertTrue(seen.add(agent.offered().single()))
        }
    }

    @Test
    fun picturesOfTheAppAndThoseInAMessage() {
        val dot = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
        val asked = mutableListOf<String>()
        val renderer = A2uiRenderer(send = { _, _ -> }, allowsPicture = { it.startsWith("https://pictures.example/") })
        rule.setContent {
            for (one in renderer.surfaces) ArxA2uiSurface(one, round = false) { address ->
                asked += address
                ColorPainter(Color.Red)
            }
        }
        rule.runOnIdle {
            renderer.receive(
                create(
                    """{"id": "root", "component": "Page", "children": ["a", "b", "c"]}""", """{"id": "a", "component": "Avatar", "name": "A", "picture": "https://pictures.example/a.png"}""",
                    """{"id": "b", "component": "Avatar", "name": "B", "picture": "data:image/png;base64,$dot"}""", """{"id": "c", "component": "Avatar", "name": "C", "picture": "https://elsewhere.example/c.png"}""",
                ),
            )
        }
        rule.runOnIdle { assertEquals(setOf("https://pictures.example/a.png"), asked.toSet()) }
    }

    @Test
    fun whatAnAgentCallsItIsWhatAScreenReaderSays() {
        val agent = Screen(rule).agent()
        agent.says(create("""{"id": "root", "component": "Page", "children": ["light"]}""", """{"id": "light", "component": "Slider", "icon": "sun", "value": 3, "@accessibility": {"label": "Light"}}"""))
        rule.onNodeWithContentDescription("Light").assertExists()
    }

    // --- Messages that nobody would write

    private val odd = listOf(
        "null", "0", "-1", "1e308", "1e400", "2.5", "\"\"", "\"root\"", "\"\\u0000\"", "[]", "{}", "true", """{"@path": "/"}""", """{"@path": ""}""", """{"@call": "formatString", "args": {}}""", """{"@call": "@index"}""",
        """{"componentId": "root", "path": "/"}""", "\"\${\"", "\"/a~\"", """["a", "a"]""", """{"@@path": 1}""",
    ).map { kotlinx.serialization.json.Json.parseToJsonElement(it) }

    private fun Random.bend(value: JsonElement): JsonElement = when {
        nextInt(90) == 0 -> odd[nextInt(odd.size)]
        value is JsonArray -> JsonArray(value.map { bend(it) })
        value is JsonObject -> JsonObject(value.entries.associate { (key, one) -> (if (nextInt(400) == 0) "odd" else key) to if (key in setOf("version", "surfaceId", "catalogId")) one else bend(one) })
        else -> value
    }

    // Two of these are within what may be done for all patterns together, and three aren't. How many steps that is follows from the pattern and the text, and no clock is asked
    private fun costly(id: String, path: String) =
        """{"id": "$id", "component": "CheckBox", "label": "$id", "value": false, "@checks": [{"condition": {"@call": "regex", "args": {"value": {"@path": "$path"}, "pattern": "(?:a?){70}b"}}, "message": "No"}]}"""

    private fun column(vararg ids: String) = """{"id": "root", "component": "Column", "children": [${ids.joinToString { "\"$it\"" }}]}"""

    private fun JsonObject.errors() = getValue("sends").all.mapNotNull { (((it as JsonObject)["message"] as JsonObject)["error"] as? JsonObject)?.get("message").asText }

    @Test
    fun howMuchIsDoneForAllPatternsTogetherHasAnEnd() {
        val agent = Screen(rule).agent()
        val long = """{"a": "${"a".repeat(4096)}"}"""
        assertEquals(emptyList<String>(), agent.says(create(column("one", "two"), costly("one", "/a"), costly("two", "/a"), data = long, catalog = BASIC)).errors())
        // One more is beyond it. The two others are looked for all the same, and what each message leaves is its own
        val wrong = agent.says("""{"version": "1.0", "updateComponents": {"surfaceId": "main", "components": [${column("one", "two", "three")}, ${costly("three", "/a")}]}}""").errors()
        assertEquals(1, wrong.size)
        assertTrue(wrong.single(), wrong.single().startsWith("three.@checks"))
        assertEquals(emptyList<String>(), agent.says(data("/b", "1"), data("/b", "2")).errors())
    }

    // Or an agent could read by another one that ran out how much there was to do for what was typed
    @Test
    fun whatWasTypedHasAsMuchOfItsOwn() {
        val agent = Screen(rule).agent()
        val field = """{"id": "x", "component": "TextField", "label": "X", "value": {"@path": "/x"}}"""
        val long = """{"a": "${"a".repeat(4096)}", "x": ""}"""
        val all = arrayOf(column("x", "typed", "again", "one", "two"), field, costly("typed", "/x"), costly("again", "/x"), costly("one", "/a"), costly("two", "/a"))
        assertEquals(emptyList<String>(), agent.says(create(*all, data = long, catalog = BASIC)).errors())
        rule.runOnIdle { agent.entry("main", "x").calls.getValue("on_change")(listOf(JsonPrimitive("a".repeat(4096)))) }
        val shown = agent.came()
        assertEquals(emptyList<String>(), shown.errors())
        val under = agent.renderer.surface("main")!!.entries.single().children!!.filter { it.key.endsWith("/check") }.map { it.options["text"].asText }
        assertEquals(List(4) { "No" }, under)
    }

    @Test
    fun nothingThatAnAgentSaysBreaksIt() {
        val all = Catalogue.cases.values.flatten().flatMap { it.records("steps") }.mapNotNull { it["send"] }
        val screen = Screen(rule)
        for (seed in 1..(System.getProperty("arxenal.fuzz.seeds")?.toInt() ?: 40)) {
            val random = Random(seed)
            val agent = screen.agent()
            var drawn = 0
            for (i in 0 until 60) {
                if (i % 6 == 5) agent.says("""{"version": "1.0", "deleteSurface": {"surfaceId": "main"}}""") // Room for another one
                val came = agent.step(JsonObject(mapOf("send" to random.bend(all[random.nextInt(all.size)]))))
                drawn += came["shows"].toString().split("\"component\"").size - 1
                rule.runOnIdle {
                    for (surface in agent.renderer.surfaces) {
                        val stage = agent.stage(surface.id)
                        stage.registry.list().randomOrNull(random)?.let { stage.registry.operate(it.id, Operation.Invoke()) }
                    }
                    assertTrue(agent.sent.all { (it["message"] as JsonObject).size == 2 })
                }
            }
            assertTrue("$seed: $drawn", drawn > 20) // It didn't refuse all of it
        }
    }

    // Whatever the agent makes of what a secret is in: what a person does is told, and what they typed there isn't in it
    @Test
    fun aSecretStaysOneWhateverBecomesOfItsPlace() {
        val sent = mutableListOf<JsonObject>()
        val places = listOf("/pin", "/door/pin", "/door/0", "/door/0/pin", "/door/20000/pin", "/door/a~1b/~0/pin")
        val others = listOf("null", "1", "true", "\"closed\"", "[]", "{}", "[null]", "[null, {}]", "[{\"pin\": null}]", "[[[]]]", "{\"0\": []}", "{\"pin\": []}", "{\"pin\": {\"pin\": 1}}", "{\"a/b\": [1]}", "{\"door\": 1}")
        for (seed in 1..300) {
            val random = Random(seed)
            val renderer = A2uiRenderer(send = { message, along -> sent += listOfNotNull(message, along) }, clock = { 0 })
            val some = places.shuffled(random).take(1 + random.nextInt(3))
            renderer.receive(create("""{"id": "root", "component": "Page", "children": ["go", "copy", ${some.indices.joinToString { "\"s$it\"" }}]}""",
                """{"id": "go", "component": "Button", "label": "Go", "onPress": {"event": {"name": "go", "context": {"all": {"@path": "/"}, "door": {"@path": "/door"}}}}}""", """{"id": "copy", "component": "Text", "text": {"@path": "/door"}}""",
                *some.mapIndexed { i, place -> """{"id": "s$i", "component": "SecretField", "label": "S$i", "value": {"@path": "$place"}}""" }.toTypedArray()).replace("\"catalogId\"", "\"sendDataModel\": true, \"catalogId\""))
            fun entry(id: String) = renderer.surfaces.single().entries.single().children!!.first { it.key == id }
            for (step in 1..8) {
                if (random.nextBoolean()) entry("s${random.nextInt(some.size)}").calls.getValue("on_change")(listOf(JsonPrimitive("hunter2")))
                val at = listOf("/", "/door", "/door/0", "/door/pin", "/pin", "/door/1").random(random)
                if (random.nextInt(3) > 0) renderer.receive("""{"version": "1.0", "updateDataModel": {"surfaceId": "main", "path": "$at", "value": ${others.random(random)}}}""")
                sent.clear()
                entry("go").calls.getValue("on_press")(emptyList())
                assertEquals("$seed, $step: $sent", listOf("action", "surfaces"), sent.map { one -> one.keys.first { it != "version" } })
                assertFalse("$seed, $step: $some, $sent", "hunter2" in sent.toString())
                assertFalse("$seed, $step: $some", "hunter2" in entry("copy").options.toString())
            }
        }
    }

    // Only what is taken out is another
    @Test
    fun whatIsTakenOutLeavesTheRestAsItIs() {
        fun read(text: String) = kotlinx.serialization.json.Json.parseToJsonElement(text)
        fun check(wanted: String, data: String, vararg way: String) = assertEquals(read(wanted), without(read(data), way.asList()))
        check("{}", """{"pin": 1}""", "pin")
        check("""{"door": {}, "b": 2}""", """{"door": {"pin": 1}, "b": 2}""", "door", "pin")
        check("""{"door": ["a"]}""", """{"door": ["a"]}""", "door", "pin")
        check("""{"door": "closed"}""", """{"door": "closed"}""", "door", "pin")
        check("[1, null]", "[1, 2]", "1")
        for (name in listOf("2", "01", "-1", "x", "99999999999")) check("[1, 2]", "[1, 2]", name)
        check("[null, 2]", "[null, 2]", "0", "pin") // And no object in place of nothing
    }

    @Test
    fun whatAnAppGetsIsAlwaysJson() {
        val sent = mutableListOf<JsonObject>()
        val renderer = A2uiRenderer(send = { message, along -> sent += listOfNotNull(message, along) }, clock = { 0 })
        renderer.receive("""{"version": "1.0", "createSurface": {"surfaceId": "main", "catalogId": "$ARXENAL", "sendDataModel": true, "components": [{"id": "root", "component": "Slider", "value": {"@path": "/x"}, "onChange": {"event": {"name": "x"}}}]}}""")
        renderer.surfaces.single().entries[0].children!![0].calls.getValue("on_change")(listOf(JsonPrimitive(Float.NaN)))
        assertEquals(JsonNull, ((sent[0]["action"] as JsonObject)["context"] as JsonObject)["value"])
        assertEquals("""{"version":"1.0","surfaces":{"main":{}}}""", sent[1].toString())
    }
}
