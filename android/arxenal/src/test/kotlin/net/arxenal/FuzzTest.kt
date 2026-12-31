package net.arxenal

import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.dp
import kotlin.random.Random
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/**
 * Every example of the catalogue, with callbacks that do what an app may do at any moment, and hands that do anything. After each step it is held to what a stage says of itself.
 * The same seed does the same. When something is found it says which example and what was done last. Another seed, or more steps: `-Parxenal.fuzz.seed=7 -Parxenal.fuzz.steps=300`.
 */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class FuzzTest {
    @get:Rule
    val rule = createComposeRule()

    private val seed = System.getProperty("arxenal.fuzz.seed")?.toInt() ?: 1
    private val steps = System.getProperty("arxenal.fuzz.steps")?.toInt() ?: 30

    private class Entry(data: JsonObject) {
        var data by mutableStateOf(data)
    }

    // What a hand and an app do to one example
    private inner class Run(private val example: JsonObject, seed: Int) {
        val dice = Random(seed)
        val stage = Stage().also { stage -> stage.clock = { clock } }
        val entries = mutableStateListOf(Entry(example), Entry(data("""{"component":"button","label":"Next","on_press":true}""")))
        var keeps = dice.nextBoolean()
        var page by mutableStateOf(0)
        val done = ArrayDeque<String>()
        private var depth = 0
        private var clock = 0L

        private fun data(text: String) = Json.parseToJsonElement(text).jsonObject

        private fun note(what: String) {
            done += what
            while (done.size > 25) done.removeFirst()
        }

        // Only what that one has
        private fun JsonObject.with(name: String, value: Any?) = if (name != "label" && text("component") !in controls || name == "label" && name !in this) this else JsonObject(this + (name to if (value is Boolean) JsonPrimitive(value) else JsonPrimitive("$value")))

        // What an app does in the middle of being called. Half of the time nothing, as most do
        fun app() {
            if (depth > 3) return
            depth++
            asked++
            val what = dice.nextInt(40)
            val any = entries.randomOrNull(dice)
            note("($what")
            when (what) {
                0, 1 -> stage.show(ArxDialogState(ArxDialogOptions("Sure?", buttons = listOf(ArxDialogButton("No") { app() }, ArxDialogButton("Yes") { app() }), onClosed = { app() })))
                2 -> stage.show(ArxToastState(ArxToastOptions("Gone", action = "Undo", ms = 1000, onAction = { app() })))
                3 -> stage.back()
                4 -> stage.closeTop()
                5 -> entries.clear()
                6 -> any?.let { entries -= it }
                7 -> any?.run { data = data.with("disabled", true) }
                8 -> any?.run { data = data.with("hidden", true) }
                9 -> any?.run { data = JsonObject(data - "disabled" - "hidden") }
                10 -> any?.run { data = data.with("label", listOf("", "Other", "Next").random(dice)) }
                11 -> entries += Entry(data("""{"component":"fader","label":"Bend","min":-5,"max":5,"length":60,"sprung":true,"on_change":true}"""))
                12 -> entries.add(0, Entry(data("""{"component":"text_field","label":"Name","on_change":true}""")))
                13 -> entries.shuffle(dice)
                14 -> page++
                15 -> stage.newPage()
                16 -> stage.focused?.let { it.enabled = !it.enabled }
                17 -> stage.focused?.let { it.hidden = !it.hidden }
                18 -> stage.focused?.learning = true
                19 -> stage.focused?.assign("CC 1")
                20 -> stage.letGo()
                21 -> stage.focused?.label = "Else"
                22 -> stage.inOrder(true).randomOrNull(dice)?.let { stage.focus(it, dice.nextInt(maxOf(1, it.stops)), dice.nextBoolean()) }
                23 -> entries.firstOrNull()?.let { it.data = example }
                24 -> others()
                25 -> (stage.focused as? FieldState<*, *>)?.setUnknown()
                26 -> (stage.focused as? FieldState<*, *>)?.clear()
                27, 28 -> (stage.focused as? FieldState<*, *>)?.allowEmpty = listOf(true, true, false, null).random(dice)
                else -> Unit
            }
            note(")")
            depth--
        }

        // Another program, which means something, or not
        private fun others() {
            val all = stage.registry.list()
            val one = all.randomOrNull(dice) ?: return
            val numbers = listOf(0f, 1f, -1f, 3f, 1e9f, Float.NaN, Float.POSITIVE_INFINITY)
            val option = listOf("", "x", one.items.randomOrNull(dice)?.id ?: "1").random(dice)
            val operation = listOf(
                Operation.Set(""), Operation.Set(), Operation.Invoke(option), Operation.Set(numbers.random(dice), option), Operation.Set(numbers.random(dice)), Operation.Flip(dice.nextBoolean()),
                Operation.Nudge(dice.nextInt(-9, 9)), Operation.Move(dice.nextInt(-9, 9)), Operation.Focus(dice.nextInt(-1, 9)), Operation.Select(option), Operation.Choose(option), Operation.Blur, Operation.Confirm,
                Operation.Invoke(listOf("note-1 note-2: at +0.5, length -9", "note-1: velocity 3, note C3", "note-1 at 1.5", "C3 1 0.5 90", "note-1 note-2").random(dice)),
            ).random(dice)
            note("${one.id}:$operation")
            stage.registry.operate(one.id, operation, stage.registry.key.takeIf { dice.nextBoolean() })
        }

        // One thing that a hand does. True if it is a finger, for which the screen is needed
        fun hand(): Boolean {
            val what = dice.nextInt(25)
            note("$what")
            clock += dice.nextLong(0, 900)
            // What the app took away comes back, or there would soon be nothing to try
            if (entries.none { it.data.text("component") == example.text("component") } && dice.nextInt(3) == 0) entries += Entry(example)
            if (dice.nextInt(6) == 0) stage.inOrder(true).forEach {
                it.enabled = true
                it.hidden = false
            }
            when (what) {
                0, 1, 2 -> stage.turn(dice.nextInt(-3, 4))
                3 -> stage.turn(dice.nextInt(-100, 100))
                4, 5, 6 -> stage.press()
                7 -> stage.pressDown(clock)
                8 -> stage.pressUp(clock)
                9 -> stage.back()
                10 -> stage.tab(if (dice.nextBoolean()) 1 else -1)
                11 -> stage.type("1a:-.#,".random(dice).toString())
                12 -> if (dice.nextBoolean()) stage.erase() else stage.enter()
                13 -> stage.paste(listOf("12", "C#3", "a, b", "192.168.1.1").random(dice))
                14, 15 -> others()
                16 -> app()
                17 -> stage.inOrder(true).randomOrNull(dice)?.let { stage.click(it, dice.nextInt(maxOf(1, it.stops))) }
                18, 19 -> fingers()
                else -> return true
            }
            return false
        }

        // Those of an app's own hardware, for what is played with several
        private fun fingers() {
            for (one in stage.inOrder(true)) {
                val finger = Finger(dice.nextInt(1, 4), dice.nextFloat() * 1.2f - 0.1f, dice.nextFloat(), dice.nextFloat().takeIf { dice.nextBoolean() })
                val what = dice.nextInt(3)
                if (one is ArxMpeKeysState) if (what == 0) one.fingerDown(finger) else if (what == 1) one.fingerMove(finger) else one.fingerUp(finger.id)
                if (one is ArxXyzSurfaceState) if (what == 0) one.fingerDown(finger) else if (what == 1) one.fingerMove(finger) else one.fingerUp(finger.id)
            }
        }

        // What begins ends, whatever happens meanwhile
        private val open = mutableMapOf<String, Int>()

        fun hears(event: Event) {
            val finger = "${event.component} ${(event.args.firstOrNull() as? JsonObject)?.get("finger")}"
            if (event.option == "on_start") check(open.put(finger, 1) == null) { "$finger began twice" }
            if (event.option == "on_end") check(open.remove(finger) != null) { "$finger ended, and hadn't begun" }
            app()
        }

        fun end() {
            entries.clear()
        }

        fun check(atTheEnd: Boolean) {
            check()
            if (atTheEnd) check(open.isEmpty()) { "$open never ended" }
        }

        fun check() {
            val components = stage.inOrder(true)
            val ids = stage.registry.list().map { it.id }
            assertEquals("ids that are there twice", ids.distinct(), ids)
            stage.focused?.let { one ->
                check(one in components) { "The dial is on ${one.id}, which isn't there" }
                check(stage.focusedStop in 0 until maxOf(1, one.stops)) { "The dial is on ${stage.focusedStop} of ${one.id}, which has ${one.stops}" }
                if (stage.held) check(one.enabled && one.offered) { "${one.id} is held and can't be used" }
            }
            for (one in stage.registry.list()) {
                check(one.label.isNotBlank()) { "${one.id} has no name" }
                check(one.kind != Kind.Range || one.value.isFinite() && one.value in one.min..one.max) { "${one.id} is ${one.value} from ${one.min} to ${one.max}" }
            }
            val document = stage.registry.document(About("fuzz")).toString()
            check("NaN" !in document && "Infinity" !in document) { "A document with NaN" }
        }
    }

    // How often an app was called, and did something
    private var asked = 0

    private var run by mutableStateOf<Run?>(null)

    @Test
    fun anythingAtAnyMoment() {
        rule.setContent {
            val run = run ?: return@setContent
            key(run) {
                Frame(Modifier.requiredSize(466.dp).testTag("screen")) {
                    ArxStage(stage = run.stage, page = run.page, round = false, animate = false, systemKeyboard = false) {
                        ArxPage { for (one in run.entries.toList()) key(one) { ArxFromData(remember(one.data) { Blueprint.of(one.data) }, keepsChanges = run.keeps, onEvent = run::hears) } }
                    }
                }
            }
        }
        val screen = rule.onNodeWithTag("screen")
        val examples = Catalogue.built.filter { it["over"] != JsonPrimitive(true) && it.text("name") != "page" }.flatMap { one ->
            // With all its callbacks, and with what its operations are tried with
            val calls = one.records("options").filter { it.text("name").startsWith("on_") }.associate { it.text("name") to JsonPrimitive(true) }
            listOf(JsonObject(Catalogue.most(one) + calls)) + listOfNotNull((one["operations"] as? JsonArray)?.lastOrNull()?.jsonObject?.get("entry")?.jsonObject?.let { JsonObject(it + calls) })
        }
        var count = 0
        for ((i, example) in examples.withIndex()) {
            val now = Run(example, seed * 1000 + i)
            try {
                rule.runOnIdle { run = now }
                rule.waitForIdle()
                repeat(steps) {
                    count++
                    if (rule.runOnIdle { now.hand() }) {
                        val at = Offset(now.dice.nextFloat() * 460, now.dice.nextFloat() * 460)
                        val aim = rule.runOnIdle {
                            val (one, stop) = now.stage.places.randomOrNull(now.dice) ?: return@runOnIdle at
                            one.stopBox(stop).let { box -> now.stage.locate?.invoke(one, Offset(box.cx, box.cy)) } ?: at
                        }.let { Offset(it.x.coerceIn(1f, 465f), it.y.coerceIn(1f, 465f)) }
                        val drags = now.dice.nextInt(3)
                        screen.performTouchInput {
                            down(aim)
                            if (drags > 0) moveTo((aim + at) / 2f)
                            if (drags > 1) moveTo(at)
                            if (now.dice.nextInt(8) == 0) cancel() else up()
                        }
                    }
                    rule.waitForIdle()
                    rule.runOnIdle { now.check() }
                }
                screen.captureToImage()
                rule.runOnIdle { now.end() }
                rule.waitForIdle()
                rule.runOnIdle { now.check(true) }
            } catch (e: Throwable) {
                throw AssertionError("${e.message?.take(300)}\n${example.text("component")} with seed $seed, after ${now.done.joinToString(" ")}: $example", e)
            }
        }
        println("fuzz: $count steps on ${examples.size} examples, $asked calls")
        check(count >= 3000 || steps < 30) { "$count" }
    }
}
