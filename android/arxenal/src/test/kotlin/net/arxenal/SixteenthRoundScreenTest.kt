package net.arxenal

import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.View
import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.SemanticsPropertyKey
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.isRoot
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.dp
import net.arxenal.math.DateOrder
import kotlin.random.Random
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** The decisions 279 to 289 that need a screen, and where the cases of the catalogue say nothing: what is whole on it, whether names fit, what a finger beside a small part gets, and what a field is called. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h900dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SixteenthRoundScreenTest {
    @get:Rule
    val rule = createComposeRule()

    private class Scene(val skin: Skin, val width: Int, val height: Int, val round: Boolean, val content: @Composable () -> Unit) {
        val stage = Stage()
    }

    private var scene by mutableStateOf<Scene?>(null)
    private lateinit var view: View

    private fun begin() = rule.setContent {
        view = LocalView.current
        scene?.let {
            key(it) {
                Frame(Modifier.requiredSize(it.width.dp, it.height.dp).testTag("screen")) {
                    ArxStage(stage = it.stage, skin = it.skin, round = it.round, animate = false, systemKeyboard = false, content = it.content)
                }
            }
        }
    }

    private fun show(skin: Skin = Skins.graphite, width: Int = 466, height: Int = width, round: Boolean = true, content: @Composable () -> Unit): Stage {
        val now = Scene(skin, width, height, round, content)
        rule.runOnIdle { scene = now }
        rule.waitForIdle()
        return now.stage
    }

    private val bitmap by lazy { Bitmap.createBitmap(500, 900, Bitmap.Config.ARGB_8888) }

    // How many texts were cut while this was made and drawn
    private fun cutBy(act: () -> Unit): Int {
        val before = textsCut
        act()
        rule.waitForIdle()
        rule.runOnIdle { view.draw(Canvas(bitmap)) }
        return textsCut - before
    }

    // --- 286: rows, and each field with the longest value that it can hold

    private val v6 = "2001:db8:85a3:1111:2222:8a2e:370:7334"

    // 253 letters, in parts of 63 at most
    private val longestHost = listOf("w" to 63, "m" to 63, "n" to 63, "a" to 61).joinToString(".") { (letter, count) -> letter.repeat(count) }

    private val fullLength: List<Pair<String, @Composable () -> Unit>> = listOf(
        "row" to { ArxRow("First number", value = "192", trailing = Trailing.Chevron, onPress = {}) },
        "row to set" to { ArxRow("Set to 255.255.255.255", onPress = {}) },
        "row with an address" to { ArxRow("Gateway", value = "255.255.255.255", trailing = Trailing.Chevron, onPress = {}) },
        "row with a long address" to { ArxRow("Name server", detail = "Asked first", value = v6, icon = Icons.wifi, trailing = Trailing.Chevron, onPress = {}) },
        "rows of a table" to { ArxKeyValues(listOf(KeyValue("Address", "255.255.255.255"), KeyValue("Name server", v6)), title = "Network") },
        "ipv4" to { ArxIpv4Field("Gateway", "255.255.255.255") },
        "ipv6" to { ArxIpv6Field("Address", v6) },
        "prefix" to { ArxPrefixField("Prefix", 32) },
        "mask" to { ArxMaskField("Mask", "255.255.255.255") },
        "cidr" to { ArxCidrField("Network", "255.255.255.255/32") },
        "cidr of six" to { ArxCidrField("Network", "$v6/128") },
        "port" to { ArxPortField("Port", 65535) },
        "host" to { ArxHostField("Host", longestHost) },
        "mac" to { ArxMacField("Device", "88:88:88:88:88:88") },
        "date" to { ArxDateField("Day", "2026-09-30", week = true) },
        "date with letters first" to { ArxDateField("Day", "2026-09-30", order = DateOrder.MonthDayYear) },
        "dates" to { ArxDateRange("Away", "2026-09-20/2026-09-30") },
        "date on wheels" to { ArxDatePicker("Day", "2026-09-30") },
    )

    @Test
    fun aValueIsWholeOnARoundScreen() {
        begin()
        val wrong = mutableListOf<String>()
        for (size in listOf(466, 240)) for (skin in Skins.all) for ((name, content) in fullLength) {
            var stage = Stage()
            fun look(how: String, act: () -> Unit) {
                val cut = cutBy(act)
                if (cut > 0 && !(name == "host" && !stage.held)) wrong += "$name at $size in ${skin.id}, $how: $cut cut" // Of the longest one the dial goes through all, and others hear it
            }
            look("as it is") { stage = show(skin, size) { ArxPage { content(); ArxButton("Beside") } } }
            for ((one, stop) in rule.runOnIdle { stage.places }.filter { it.first !is ArxButtonState }.take(12)) {
                look("on $stop") { rule.runOnIdle { stage.turnTo(one, stop) } }
                look("held at $stop") { rule.runOnIdle { stage.focus(one, stop, true) } }
                rule.runOnIdle {
                    val box = one.stopBox(stop)
                    if (stage.held && (box.x < -0.01f || box.right > one.wide + 0.01f)) wrong += "$name at $size in ${skin.id}: $stop is from ${box.x} to ${box.right} of ${one.wide}"
                    stage.letGo()
                }
            }
        }
        assertEquals(wrong.joinToString("\n"), 0, wrong.size)
    }

    @Test
    fun theNameGivesWayAndAnAddressIsBrokenAfterASign() {
        begin()
        val state = ArxRowState()
        var value by mutableStateOf("10.0.0.1")
        show(width = 240) { ArxPage { ArxRow("Name server", value = value, state = state) } }
        val low = rule.runOnIdle { state.tall }
        value = v6
        rule.waitForIdle()
        assertTrue(rule.runOnIdle { state.tall } > low)
        val face = PlainFace(10f)
        assertEquals(listOf("2001:db8:", "85a3:1111"), face.wrap("2001:db8:85a3:1111", 60f, 9, true))
        assertEquals(listOf("2001:db8:8", "5a3:1111"), face.wrap("2001:db8:85a3:1111", 60f, 9))
        assertEquals(listOf("abcdefghij", "kl"), face.wrap("abcdefghijkl", 55f, 9, true)) // Without any sign as before
    }

    // --- 289: what fits() says is what is drawn

    @Test
    fun itFitsAsItIsDrawn() {
        begin()
        val words = listOf("", "On", "Saw", "Triangle", "Slow", "Noise and rain", "\u00C4", "iiiiiiiiiiii", "WWWWW", "Auto")
        val dice = Random(16)
        var yes = 0
        var no = 0
        for ((width, height, round) in listOf(Triple(466, 466, true), Triple(240, 240, true), Triple(390, 844, false), Triple(128, 64, false))) for (turn in 0 until 180) {
            val choices = List(1 + dice.nextInt(5)) { Choice(words.random(dice), icon = Icons.flame.takeIf { dice.nextInt(3) == 0 }) }
            var says = false
            var nearly = false
            var moves = false
            val kind = turn / Skins.all.size % 5
            val share = if (dice.nextInt(3) > 0) (50 + dice.nextInt(51)) / 100f else 1f
            var stage = Stage()
            val cut = cutBy {
                stage = show(Skins.all[turn % Skins.all.size], width, height, round) {
                    val on = LocalStage.current
                    val wide = kotlin.math.floor(on.metrics.column.value * share).dp
                    fun fits(more: Float) = (wide + more.dp).let { room ->
                        when (kind) {
                            0 -> ArxSegmentedOptions(choices = choices).fits(on, room)
                            1 -> ArxRadioOptions(choices = choices).fits(on, room)
                            2 -> ArxTabsOptions(choices = choices).fits(on, room)
                            3 -> ArxWheelOptions(items = choices.map { it.label }).fits(on, room)
                            else -> ArxBottomBarOptions(choices = choices).fits(on, room)
                        }
                    }
                    says = fits(0f)
                    nearly = fits(1.01f * choices.size) // What is less than a dp too wide is drawn whole
                    when (kind) {
                        0 -> ArxSegmented(choices, 0, width = Width.of(wide))
                        1 -> ArxRadio(choices, 0, width = Width.of(wide))
                        2 -> ArxTabs(choices, 0, width = Width.of(wide))
                        3 -> ArxWheel(choices.map { it.label }, 0, rows = 13, width = Width.of(wide))
                        else -> ArxBottomBar(choices, 0, width = Width.of(wide))
                    }
                }
            }
            rule.runOnIdle {
                val one = stage.inOrder(true).single()
                if (one is ArxTabsState) moves = one.stopBox(one.stops - 1).right > one.wide + 0.01f
                val whole = cut == 0 && !moves
                assertTrue("${one.name} on $width in ${stage.skin.id} with $choices: it says $says, and $cut are cut", says == whole || whole && nearly)
                if (one is ArxRadioState) {
                    val two = ArxRadioOptions(choices = listOf(Choice("On"), Choice("Off")))
                    assertEquals(one.tall >= 2 * stage.theme.control(Size.Medium), two.fits(stage, height = one.tall.dp))
                }
            }
            if (says) yes++ else no++
        }
        assertTrue("$yes, $no", yes > 150 && no > 150)
    }

    @Test
    fun soManyAsItSaysAreStillAsWideAsAFinger() {
        begin()
        for (skin in Skins.all) {
            val stage = show(skin, 240) { ArxSegmented(List(ArxCatalogue.SEGMENTED_MOST) { Choice() }, 0, width = Width.Fill) }
            rule.runOnIdle {
                val one = stage.inOrder(true).single()
                val least = stage.metrics.control(Size.Small)
                for (stop in 0 until one.stops) assertTrue("${skin.id}: ${one.stopBox(stop).w} and $least", one.stopBox(stop).w >= least - 1)
            }
        }
    }

    // --- 284: the name of a field, as the system hands it to a screen reader

    private class Heard(val names: List<String>, val states: List<String>, val writes: Boolean, val hint: String?)

    // Every element that a screen reader comes to
    private fun heard(): List<Heard> = rule.onAllNodes(isRoot(), useUnmergedTree = true).fetchSemanticsNodes().flatMap { root ->
        val all = mutableListOf<Heard>()
        fun look(node: SemanticsNode) {
            fun <T> SemanticsPropertyKey<T>.here() = node.config.getOrNull(this)
            all += Heard(
                SemanticsProperties.ContentDescription.here().orEmpty(),
                listOfNotNull(SemanticsProperties.StateDescription.here(), SemanticsProperties.EditableText.here()?.text) + SemanticsProperties.Text.here().orEmpty().map { it.text },
                SemanticsActions.SetText.here() != null,
                SemanticsProperties.HintText.here(),
            )
            node.children.forEach(::look)
        }
        look(root)
        all
    }

    @Test
    fun aFieldIsCalledByItsLabelOrItsKind() {
        begin()
        val values = mapOf(
            "tag_field" to ("tags" to """["Rock"]"""), "date_field" to ("value" to "\"2026-12-24\""), "date_range" to ("value" to "\"2026-12-24/2026-12-26\""), "duration_field" to ("value" to "5400"), "time_field" to ("value" to "\"06:45\""), "unseen_field" to ("value" to "\"horse\""),
            "ipv4_field" to ("value" to "\"10.0.0.1\""), "ipv6_field" to ("value" to "\"fe80::1\""), "prefix_field" to ("value" to "24"), "mask_field" to ("value" to "\"255.255.255.0\""), "cidr_field" to ("value" to "\"10.0.0.0/8\""),
            "port_field" to ("value" to "8080"), "mac_field" to ("value" to "\"02:00:00:00:00:07\""), "host_field" to ("value" to "\"nas.home\""), "color_field" to ("value" to "\"#336699\""), "gradient_field" to ("value" to "\"#336699, #ffffff\""),
            "code_field" to ("value" to "\"471123\""), "hex_field" to ("value" to "\"01020304\""), "note_field" to ("value" to "61"), "text_field" to ("value" to "\"Zoe\""), "secret_field" to ("value" to "\"horse\""), "search_field" to ("value" to "\"Zoe\""),
        )
        val fields = Catalogue.components.filter { "field" in it["also"].toString() }
        assertEquals(values.keys, fields.map { it.text("name") }.toSet())
        for (one in fields) for (label in listOf("Living room", "")) for (filled in listOf(false, true)) for (prompt in listOf(false, true)) {
            val component = one.text("name")
            if (prompt && one.records("options").none { it.text("name") == "placeholder" }) continue
            val more = listOfNotNull(
                """"component":"$component","label":"$label"""", values.getValue(component).let { (option, value) -> """"$option":$value""" }.takeIf { filled }, """"placeholder":"Prompt"""".takeIf { prompt },
            )
            val data = Json.parseToJsonElement("{${more.joinToString()}}").jsonObject
            val what = "$data"
            val stage = show { ArxFromData(remember(data) { Blueprint.of(data) }, keepsChanges = true) }
            val field = rule.runOnIdle { stage.inOrder(true).first { it is FieldState<*, *> } as FieldState<*, *> }
            val name = label.ifEmpty { rule.runOnIdle { stage.word(field.what) } }
            assertTrue(what, name.isNotBlank())
            fun check(then: String) {
                val all = heard()
                assertTrue("$what$then: ${all.flatMap { it.names }}", all.any { it.names == listOf(name) })
                assertTrue("$what$then", all.none { each -> (each.names + each.states).any { "Prompt" in it } })
                // The prompt is the hint, and only while there is nothing in it (307)
                assertEquals("$what$then", prompt && !filled, all.any { it.hint == "Prompt" })
                // Whatever can be written into has the name, and nothing of what is in it is one
                for (each in all.filter { it.writes }) assertEquals("$what$then", listOf(name), each.names)
                rule.runOnIdle { for (each in stage.registry.list()) assertTrue("$what$then: ${each.label}", each.label.startsWith(name) && "Prompt" !in each.label) }
            }
            check("")
            if (field !is TypingState<*, *>) continue
            rule.runOnIdle {
                stage.systemKeyboard = true
                field.open(0)
            }
            rule.waitForIdle()
            assertTrue(what, field.edits)
            assertTrue(what, heard().count { it.writes } >= 1)
            check(", with the text field of the system in it")
            rule.runOnIdle { field.stopTyping() }
        }
    }

    // --- 287: what takes a finger

    // Every part of every component of the pages that is smaller than a finger: what is beside it, as far as a finger needs, is for that or for what is nearer
    @Test
    fun whatIsBesideASmallPartIsForIt() {
        begin()
        val dead = sortedMapOf<String, Int>()
        val small = mutableSetOf<String>()
        var tried = 0
        for ((width, height, round) in listOf(Triple(390, 844, false), Triple(466, 466, true), Triple(240, 240, true))) for ((name, entry) in Others.longest()) {
            val data = JsonObject(entry - "disabled" - "disabled_parts" - "hidden")
            val stage = show(width = width, height = height, round = round) { Frame(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { ArxFromData(remember(data) { Blueprint.of(data) }, keepsChanges = true) } }
            val places = rule.runOnIdle {
                stage.inOrder(true).filter { it.usable }.flatMap { one ->
                    (0 until minOf(one.stops, 40)).filter { one.canUse(it) }.mapNotNull { stop ->
                        val box = if (one.stops == 1) one.bounds else one.stopBox(stop)
                        val corner = stage.locate!!(one, Offset(box.x, box.y)) ?: return@mapNotNull null
                        if (box.w <= 0 || box.h <= 0 || box.w >= 48 && box.h >= 48) null else Triple(one, stop, Box(corner.x, corner.y, box.w, box.h))
                    }
                }
            }
            for ((one, stop, box) in places) for ((x, y) in listOf(-1 to 0, 1 to 0, 0 to -1, 0 to 1)) {
                val at = Offset(box.cx + x * 23f, box.cy + y * 23f)
                if (box.contains(at.x, at.y) || at.x < 1 || at.y < 1 || at.x > width - 1 || at.y > height - 1) continue
                val middle = Offset(width / 2f, height / 2f)
                if (round && (at - middle).getDistance() > width / 2 - 1) continue // Beyond the edge of the screen
                small += "$name on $width"
                tried++
                screen.performTouchInput { down(at) }
                val isFor = rule.runOnIdle { stage.inOrder(true).any { it.touched && (it.stops == 1 || stage.locate!!(it, Offset.Zero)!!.let { corner -> it.fingerStop(at.x - corner.x, at.y - corner.y) } >= 0) } }
                screen.performTouchInput { cancel() }
                rule.waitForIdle()
                if (!isFor) dead.merge("$name ${one.id}/$stop on $width at $x, $y (${box.w} x ${box.h})", 1, Int::plus)
            }
        }
        println("Beside small parts: $tried places of ${small.size} components on three screens")
        assertEquals(dead.keys.joinToString("\n"), 0, dead.size)
        assertTrue("$tried", tried > 1000)
    }

    // Of two the nearer one gets it, and what somebody else has stays with that
    @Test
    fun aFingerBesideASwitchOrADayIsOnIt() {
        begin()
        val heard = mutableListOf<String>()
        val days = ArxWeekdaysState()
        val stage = show(width = 390, height = 844, round = false) {
            ArxPage {
                ArxMixerStrip("Drums", -6f, onMute = { heard += "mute" }, onSolo = { heard += "solo" }, onArm = { heard += "arm" }) { heard += "level" }
                ArxWeekdays("Alarm", state = days) { heard += "days" }
                ArxInARow(gap = 4.dp) {
                    ArxChip("On", false) { heard += "on" }
                    ArxChip("Off", false) { heard += "off" }
                }
            }
        }
        fun boxOf(id: String, stop: Int = 0) = rule.runOnIdle {
            val one = stage.find(id)!!
            val box = one.stopBox(stop)
            stage.locate!!(one, Offset(box.x, box.y))!!.let { Box(it.x, it.y, box.w, box.h) }
        }
        fun tap(x: Float, y: Float): List<String> {
            heard.clear()
            screen.performTouchInput {
                down(Offset(x, y))
                up()
            }
            rule.waitForIdle()
            return heard.toList()
        }
        val (mute, solo) = boxOf("drums-mute") to boxOf("drums-solo")
        assertTrue("$mute", mute.h < 48)
        assertEquals(listOf("mute"), tap(mute.cx, mute.y - 5))
        assertEquals(listOf("solo"), tap(solo.cx, solo.bottom + 3))
        assertEquals(listOf("mute"), tap(mute.right - 0.5f, mute.cy))
        assertEquals(listOf("solo"), tap(solo.x + 0.5f, solo.cy))
        if (solo.x - mute.right > 1.5f) assertEquals(listOf("mute", "solo"), tap(mute.right + 0.5f, mute.cy) + tap(solo.x - 0.5f, solo.cy))
        for (stop in listOf(0, 6)) {
            val day = boxOf(days.id, stop)
            val before = rule.runOnIdle { days.days }
            assertEquals("$day", listOf("days"), tap(day.cx, day.bottom + 1.5f))
            assertEquals(1, rule.runOnIdle { (days.days - before).size })
        }
        val (on, off) = boxOf("on") to boxOf("off")
        assertTrue("$on", on.h < 48)
        assertEquals(listOf("on", "off"), tap(on.cx, on.bottom + 2) + tap(off.cx, off.y - 2))
        assertEquals(emptyList<String>(), tap(off.cx, off.bottom + 30)) // So far away it is beside all of them
    }

    // --- 281, 282: an app that has the values itself, and all of it before the next frame

    @Test
    fun whoGoesOnAtOnceIsWaitedWith() {
        begin()
        val told = mutableListOf<String>()
        var gateway by mutableStateOf("10.0.0.1")
        var takes = false
        val stage = show {
            ArxPage {
                ArxIpv4Field("Gateway", gateway, onDone = { told += "done $it" }) { text, _ ->
                    told += text
                    if (takes) gateway = text
                }
                ArxButton("Next") { told += "next" }
            }
        }
        for (agrees in listOf(false, true)) {
            told.clear()
            takes = agrees
            rule.runOnIdle {
                val field = stage.find("gateway")!!
                stage.focus(field, 3, true)
                stage.type("7")
                stage.click(stage.find("next")!!) // Before the app was composed again
            }
            rule.waitForIdle()
            assertEquals(if (agrees) listOf("10.0.0.7", "done 10.0.0.7", "next") else listOf("10.0.0.7", "next"), told)
            assertEquals(if (agrees) "10.0.0.7" else "10.0.0.1", rule.runOnIdle { (stage.find("gateway") as ArxIpv4FieldState).value })
        }
    }

    // What the app doesn't take over of a part goes back as well, also where that is a component of its own
    @Test
    fun aStripAndATreeShowWhatTheAppPasses() {
        begin()
        val told = mutableListOf<String>()
        val stage = show {
            ArxPage {
                ArxMixerStrip("Drums", -6f, onPan = { told += "pan" }, onMute = { told += "mute" }) { told += "level" }
                ArxTree(listOf(TreeNode("a", "Music"), TreeNode("b", "Jazz", parent = "a")), "", id = "tree", onOpen = { id, open -> told += "$id $open" })
            }
        }
        fun ask(id: String, operation: Operation) = rule.runOnIdle { stage.registry.operate(id, operation) }.also { rule.waitForIdle() }
        for ((id, operation) in listOf("drums-pan" to Operation.Set(20f), "drums-mute" to Operation.Flip(true), "drums-level" to Operation.Set(0f), "tree-open-a" to Operation.Flip(true))) assertEquals(id, Outcome.Done, ask(id, operation))
        assertEquals(listOf("pan", "mute", "level", "a true"), told)
        rule.runOnIdle {
            val drums = stage.find("drums") as ArxMixerStripState
            assertEquals(Triple(0f, false, -6f), Triple(drums.pan, drums.mute, drums.level))
            assertFalse((stage.find("tree") as ArxTreeState).isOpen("a"))
        }
    }

    private val screen get() = rule.onNodeWithTag("screen")
}
