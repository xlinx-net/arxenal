package net.arxenal

import android.window.OnBackInvokedCallback
import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.click
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.swipe
import androidx.compose.ui.unit.dp
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** The fifth round of the catalogue, where it takes a screen, a finger, a key or a screen reader. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
class FifthRoundScreenTest {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    private val stage = Stage()
    private val screen get() = rule.onNodeWithTag("screen")
    private val told = mutableListOf<Any?>()

    private fun show(animate: Boolean = false, content: @Composable () -> Unit) {
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) { ArxStage(stage = stage, round = false, animate = animate, content = content) }
        }
        rule.waitForIdle()
    }

    private fun state(label: String): String? =
        rule.onNodeWithContentDescription(label).fetchSemanticsNode().config.getOrNull(SemanticsProperties.StateDescription)

    // --- Values that come and go

    @Test
    fun aScreenReaderHearsWhatASensorSays() {
        var warm by mutableStateOf<Float?>(null)
        show { ArxPage { ArxThermometer("Outside", warm, age = 60) } }
        rule.onNodeWithContentDescription("Outside: not known, 1 minute ago").assertExists()
        warm = 21.44f
        rule.waitForIdle()
        rule.onNodeWithContentDescription("Outside: 21.4\u00B0C, 1 minute ago").assertExists()
        warm = Float.NaN
        rule.waitForIdle()
        rule.onNodeWithContentDescription("Outside: not known, 1 minute ago").assertExists()
    }

    // Where its needle was at each frame on the way from 350 to 10 degrees
    private fun turning(animate: Boolean): List<Float> {
        var heading by mutableStateOf<Float?>(null)
        val compass = ArxCompassState()
        show(animate) { ArxPage(centered = true) { ArxCompass("Course", heading, state = compass) } }
        fun now() = rule.runOnUiThread { compass.at.now }
        heading = 350f
        rule.waitForIdle()
        assertEquals(350f, now()) // One that wasn't known is there at once
        rule.mainClock.autoAdvance = false
        rule.runOnIdle { heading = 10f }
        val way = List(60) {
            rule.waitForIdle()
            rule.mainClock.advanceTimeByFrame()
            now()
        }
        rule.mainClock.advanceTimeBy(60_000)
        assertEquals(way.last(), now()) // Nothing moves by itself after that
        return way.dropWhile { it == 350f }
    }

    @Test
    fun aNeedleGoesTheShorterWay() {
        val way = turning(true)
        // Through north, and where it stands then is written as it was said
        val turns = way.dropLastWhile { it == 10f }
        assertEquals(turns.sorted(), turns)
        assertTrue("$way", turns.first() < 365f && turns.last() > 369f && way.last() == 10f)
    }

    @Test
    fun withoutAnimationsItIsThereAtOnce(): Unit = assertEquals(listOf(10f), turning(false).distinct())

    // --- What a sensor can be told

    @Test
    fun theButtonOfASensorCanBePressedHeldAndHeard() {
        show {
            ArxPage {
                ArxScale("Flour", 200f) { told.add("tare") }
                ArxCompass("Course", 90f) { told.add("calibrate") }
                ArxScale("Bag", null, enabled = false, whyDisabled = "Asleep") {}
            }
        }
        rule.onAllNodesWithContentDescription("Tare")[0].performSemanticsAction(SemanticsActions.OnClick)
        val calibrate = rule.onNodeWithContentDescription("Calibrate")
        calibrate.performSemanticsAction(SemanticsActions.OnClick)
        assertEquals(listOf<Any?>("tare"), told)
        calibrate.performSemanticsAction(SemanticsActions.OnLongClick)
        rule.waitForIdle()
        assertEquals(listOf<Any?>("tare", "calibrate"), told)
        rule.onAllNodesWithContentDescription("Tare")[1].assert(SemanticsMatcher.keyIsDefined(SemanticsProperties.Disabled))
    }

    @Test
    fun aRefusedPressureGoesBack() {
        show { ArxPage { ArxAltimeter("Height", 954.6f, 1021f) { told.add(it) } } }
        rule.onNodeWithContentDescription("At sea level").performSemanticsAction(SemanticsActions.SetProgress) { set -> val _ = set(1000f) }
        rule.waitForIdle()
        assertEquals(listOf<Any?>(1000f), told)
        assertEquals("1021 hPa", state("At sea level"))
    }

    // --- An order

    private val sources = listOf(Choice("Radio"), Choice("Phone"), Choice("Tape"))

    @Composable
    private fun Sources() {
        var items by remember { mutableStateOf(sources) }
        ArxPage {
            ArxReorderList(items, label = "Sources") { ids ->
                told.add(ids)
                items = ids.map { id -> sources.first { idOf(it.label) == id } }
            }
            ArxButton("Next")
        }
    }

    private fun order() = rule.runOnIdle { stage.registry.list().first().items.map { it.id } }

    @Test
    fun keysMoveWhatTheyTook() {
        show { Sources() }
        screen.performKeyInput {
            pressKey(Key.Tab)
            pressKey(Key.DirectionDown) // Only goes on, as nothing is taken yet
        }
        assertEquals(listOf("radio", "phone", "tape"), order())
        screen.performKeyInput {
            pressKey(Key.Enter)
            pressKey(Key.DirectionUp)
            pressKey(Key.Enter)
            pressKey(Key.DirectionDown)
        }
        assertEquals(listOf("phone", "radio", "tape"), order())
        assertEquals("sources" to 1, rule.runOnIdle { stage.focused?.id to stage.focusedStop })
        assertEquals(1, told.size)
    }

    @Test
    fun aFingerDragsOneByItsHandle() {
        show { Sources() }
        val list = rule.runOnIdle { stage.find("sources") as ArxReorderListState }
        val (from, to) = rule.runOnIdle {
            listOf(0, 2).map { stage.locate!!(list, Offset(list.stopBox(it).right - 20, list.stopBox(it).cy))!! }
        }
        screen.performTouchInput {
            down(from)
            moveTo(Offset(from.x, (from.y + to.y) / 2))
            moveTo(to)
            up()
        }
        rule.waitForIdle()
        assertEquals(listOf("phone", "tape", "radio"), order())
        // From elsewhere it is for the page
        screen.performTouchInput { swipe(Offset(150f, from.y), Offset(150f, to.y)) }
        rule.waitForIdle()
        assertEquals(listOf("phone", "tape", "radio"), order())
    }

    @Test
    fun aScreenReaderHasAnActionForEachWay() {
        show { Sources() }
        fun act(label: String, name: String) {
            val actions = rule.onNodeWithContentDescription(label).fetchSemanticsNode().config[SemanticsActions.CustomActions]
            rule.runOnIdle { assertTrue(actions.first { it.label == name }.action()) }
            rule.waitForIdle()
        }
        fun names(label: String) = rule.onNodeWithContentDescription(label).fetchSemanticsNode().config[SemanticsActions.CustomActions].map { it.label }
        assertEquals(listOf("Move down") to "1 of 3", names("Radio") to state("Radio"))
        val node = rule.onNodeWithContentDescription("Radio").fetchSemanticsNode().id
        act("Radio", "Move down")
        assertEquals("2 of 3", state("Radio"))
        assertEquals(node, rule.onNodeWithContentDescription("Radio").fetchSemanticsNode().id) // So that it stays on it
        act("Radio", "Move down")
        act("Phone", "Move down")
        assertEquals(listOf("tape", "phone", "radio"), order())
        assertEquals(listOf("Move up"), names("Radio"))
    }

    // --- A pad

    @Test
    fun aPadIsOneSurfaceForAFingerAndTwoRangesForAScreenReader() {
        val camera = ArxPadState()
        show { ArxPage(centered = true) { ArxPad("Camera", state = camera) { x, y -> told.add(x to y) } } }
        val box = rule.runOnIdle { camera.stopBox(0).let { stage.locate!!(camera, Offset(it.x, it.y))!! to it.w } }
        screen.performTouchInput {
            down(box.first + Offset(box.second / 2, box.second / 2))
            moveBy(Offset(60f, -30f))
            up()
        }
        rule.waitForIdle()
        assertTrue("${camera.x} ${camera.y}", camera.x in 50f..70f && camera.y in 20f..40f)
        rule.onNodeWithContentDescription("Camera, x").performSemanticsAction(SemanticsActions.SetProgress) { set -> val _ = set(-5f) }
        rule.waitForIdle()
        assertEquals(-5f, camera.x)
        assertEquals(camera.x to camera.y, told.last())
    }

    // --- A drawer

    @Composable
    private fun House() {
        var open by remember { mutableStateOf(false) }
        ArxPage { ArxButton("Open") { open = true } }
        if (open) {
            ArxDrawer(
                listOf(Choice("Kitchen"), Choice("Hall")),
                title = "House",
                chosen = 1,
                onClosed = {
                    open = false
                    told.add("closed")
                },
                onChange = { told.add(it) },
            )
        }
    }

    @Test
    fun aDrawerHoldsTheFocusAndTheBackGestureClosesIt() {
        show { House() }
        fun opens() {
            rule.onNodeWithContentDescription("Open").performSemanticsAction(SemanticsActions.OnClick)
            rule.waitForIdle()
        }
        opens()
        rule.onNodeWithContentDescription("Open").assertDoesNotExist() // Nor does a screen reader get to what is behind it
        rule.onNode(SemanticsMatcher.expectValue(SemanticsProperties.PaneTitle, "House")).assertExists()
        rule.onNode(hasContentDescription("Hall") and SemanticsMatcher.expectValue(SemanticsProperties.Selected, true)).assertExists()
        screen.performKeyInput { repeat(5) { pressKey(Key.DirectionDown) } }
        assertEquals("drawer-list" to 1, rule.runOnIdle { stage.focused?.id to stage.focusedStop })
        screen.performKeyInput { pressKey(Key.Escape) }
        rule.waitForIdle()
        assertEquals(listOf<Any?>("closed"), told)
        opens()
        // What the system calls when somebody swipes from the edge
        rule.runOnUiThread {
            val dispatcher = rule.activity.window.onBackInvokedDispatcher
            // It passes them on to the one of the window
            val actual = dispatcher.javaClass.getDeclaredField("mActualDispatcher").apply { isAccessible = true }.get(dispatcher)!!
            (actual.javaClass.getMethod("getTopCallback").invoke(actual) as OnBackInvokedCallback).onBackInvoked()
        }
        rule.waitForIdle()
        assertEquals(listOf<Any?>("closed", "closed"), told)
        opens()
        rule.onNodeWithContentDescription("Kitchen").performSemanticsAction(SemanticsActions.OnClick)
        rule.waitForIdle()
        assertEquals(listOf<Any?>("closed", "closed", "closed", 0), told)
    }

    @Test
    fun aTapBesideADrawerClosesIt() {
        show { House() }
        rule.onNodeWithContentDescription("Open").performSemanticsAction(SemanticsActions.OnClick)
        rule.waitForIdle()
        screen.performTouchInput { click(Offset(450f, 300f)) }
        rule.waitForIdle()
        assertEquals(listOf<Any?>("closed"), told)
    }

    // --- Data

    // It is the same one while its place among those of its kind is, whatever it says, and also when one before it goes
    @Test
    fun d61_whatDataSaysAgainIsTheSame() {
        fun page(vararg children: String) = 
            Blueprint.of(Json.parseToJsonElement("""{"component":"page","children":[${children.joinToString()}]}""").jsonObject)
        fun toggle(label: String, more: String = "") = """{"component":"toggle","label":"$label"$more}"""
        var data by mutableStateOf(page(toggle("One"), toggle("Two"), """{"component":"button","label":"Save"}"""))
        show { ArxFromData(data, keepsChanges = true) }
        fun ids() = rule.runOnIdle { stage.registry.list().map { it.id } }
        rule.runOnIdle { stage.registry.operate("two", Operation.Flip(true)) }
        data = page(toggle("One"), """{"component":"text","text":"Hello"}""", toggle("Zwei"), """{"component":"button","label":"Sichern"}""")
        rule.waitForIdle()
        assertEquals(listOf("one", "two", "save"), ids())
        assertEquals("Zwei" to true, rule.runOnIdle { stage.registry.list()[1].run { label to on } })
        data = page(toggle("Zwei"), """{"component":"button","label":"Sichern"}""")
        rule.waitForIdle()
        assertEquals(listOf("two", "save"), ids())
        data = page(toggle("Drei", ""","id":"three""""), toggle("Zwei"))
        rule.waitForIdle()
        assertEquals(listOf("three", "two"), ids())
        assertTrue(rule.runOnIdle { stage.registry.list()[1].on })
    }
}
