package net.arxenal

import android.view.accessibility.AccessibilityNodeInfo
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.isRoot
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performImeAction
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.printToString
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** The seventeenth round on a screen: with the system's text field, by a finger, and with an app that has the values itself. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SeventeenthRoundScreenTest {
    @get:Rule
    val rule = createComposeRule()
    private val stage = Stage()

    private fun show(systemKeyboard: Boolean = false, content: @Composable () -> Unit) {
        rule.setContent {
            Box(Modifier.requiredSize(466.dp).testTag("screen")) { ArxStage(stage = stage, round = true, animate = false, systemKeyboard = systemKeyboard) { ArxPage { content() } } }
        }
        rule.waitForIdle()
    }

    private fun tap(one: Component, stop: Int) {
        val at = rule.runOnIdle { one.stopBox(stop).let { stage.locate!!(one, Offset(it.cx, it.cy))!! } }
        rule.onNodeWithTag("screen").performTouchInput {
            down(at)
            up()
        }
        rule.waitForIdle()
    }

    // The text field of the system itself, and not what stands for it
    private val editor get() = rule.onNode(SemanticsMatcher.keyIsDefined(SemanticsProperties.EditableText), useUnmergedTree = true)

    private fun everything() = rule.onAllNodes(isRoot(), useUnmergedTree = true).printToString(maxDepth = Int.MAX_VALUE)

    // The app keeps the text, and the screen has only that there is one. The system's field begins empty, and has what is typed here and nothing else
    @Test
    fun theFieldOfTheSystemHasOnlyWhatIsTypedHere() {
        var typed by mutableStateOf("")
        var entered by mutableStateOf<Boolean?>(true)
        var mark by mutableStateOf("mark-1")
        val given = mutableListOf<Triple<String, String, Boolean>>()
        val state = ArxUnseenFieldState()
        show(systemKeyboard = true) {
            ArxUnseenField("Search", typed, entered = entered, mark = mark, placeholder = "Any", state = state, onDone = { text, from, there -> given += Triple(text, from, there) }) { typed = it }
        }
        assertTrue(everything(), "Entered" in everything())
        rule.runOnIdle { state.type() }
        rule.waitForIdle()
        assertTrue(state.typing)
        assertEquals("", editor.fetchSemanticsNode().config[SemanticsProperties.EditableText].text)
        assertFalse(everything(), "mark-1" in everything() || "Any" in everything()) // It isn't empty, so there is no prompt either
        editor.performTextInput("boat")
        rule.waitForIdle()
        assertEquals("boat", typed)
        assertEquals("boat", editor.fetchSemanticsNode().config[SemanticsProperties.EditableText].text)
        assertEquals(true, editor.fetchSemanticsNode().config[SemanticsProperties.IsSensitiveData])
        // Nothing else says it
        val others = rule.onAllNodes(SemanticsMatcher.keyNotDefined(SemanticsProperties.EditableText), useUnmergedTree = true).fetchSemanticsNodes().map { "${it.config}" }
        assertTrue("$others", others.none { "boat" in it })
        rule.runOnIdle { mark = "mark-2" }
        assertTrue("There is another one by now" in everything())
        assertFalse("mark-" in everything())
        editor.performImeAction()
        rule.waitForIdle()
        assertEquals(listOf(Triple("boat", "mark-1", true)), given)
        assertEquals("boat", typed) // The app may refuse it, so it stays
        rule.runOnIdle { state.type() }
        editor.performImeAction()
        rule.waitForIdle()
        assertEquals(Triple("boat", "mark-2", true), given.last()) // The one that they were told of
        rule.runOnIdle {
            typed = ""
            mark = "mark-3"
        }
        rule.waitForIdle()
        assertFalse(everything(), "boat" in everything() || "another one" in everything())
        assertTrue("Entered" in everything())
    }

    // What an app that has it says of whether there is one is so, whatever somebody gave it
    @Test
    fun anAppThatRefusesWhatIsGiven() {
        var says by mutableIntStateOf(0)
        val state = ArxUnseenFieldState()
        show {
            says
            ArxUnseenField("Search", "", entered = false, allowEmpty = true, state = state)
        }
        rule.runOnIdle {
            stage.turnTo(state)
            stage.type("a")
        }
        rule.waitForIdle()
        assertEquals("", state.value) // It didn't take that over
        assertEquals(false, state.entered)
        rule.runOnIdle { says++ }
        rule.waitForIdle()
        assertTrue(state.isEmpty)
    }

    // The place for none is no place to type, and doesn't open a keyboard. If one is open somebody is done with it
    @Test
    fun aTapOnThePlaceForNoneOpensNothing() {
        var host by mutableStateOf<String?>("nas.home")
        val done = mutableListOf<String>()
        val state = ArxHostFieldState()
        show(systemKeyboard = true) { ArxHostField("Host", host, allowEmpty = true, state = state, onDone = { done += it }) { text, _ -> host = text } }
        tap(state, state.stops - 1)
        assertEquals("" to listOf(""), host to done)
        assertFalse(state.typing)
        assertFalse(rule.runOnIdle { stage.held })
        assertTrue("None" in rule.runOnIdle { state.across })
        rule.runOnIdle { host = "nas" }
        rule.runOnIdle { state.type() }
        rule.waitForIdle()
        assertTrue(state.typing)
        tap(state, state.stops - 1)
        assertFalse(state.typing)
        assertEquals("", host)
    }

    // Nothing moves when there is none, as its room stays
    @Test
    fun nothingMovesWithoutAValue() {
        var day by mutableStateOf<String?>("2026-12-28")
        val state = ArxDateFieldState()
        show { ArxDateField("Day", day, allowEmpty = true, state = state) { text, _ -> day = text } }
        val before = rule.runOnIdle { listOf(state.stopBox(0), state.stopBox(2), state.bounds) }
        tap(state, 3)
        assertEquals("", day)
        assertEquals(before, rule.runOnIdle { listOf(state.stopBox(0), state.stopBox(2), state.bounds) })
        rule.runOnIdle { day = null }
        rule.waitForIdle()
        assertEquals("Not known" to 2, rule.runOnIdle { state.across to state.stops }) // One place, and the one that says none
    }

    // An app with numbers of its own writes them as before, and one that may have none says so
    @Test
    fun numbersAsBeforeAndNone() {
        var port by mutableIntStateOf(80)
        var other by mutableStateOf(FieldNumber(22))
        val plain = ArxPortFieldState()
        val may = ArxPortFieldState()
        show {
            ArxPortField("Port", port, state = plain, onDone = { port = it }) { port = it }
            ArxPortField("Other", other, allowEmpty = true, state = may) { other = it }
        }
        rule.runOnIdle {
            stage.registry.operate(plain.id, Operation.Set(443f))
            stage.registry.operate(plain.id, Operation.Set(""))
            stage.registry.operate(may.id, Operation.Set(""))
        }
        rule.waitForIdle()
        assertEquals(443 to FieldNumber.None, port to other)
        rule.runOnIdle { other = FieldNumber.Unknown }
        rule.waitForIdle()
        assertEquals("Not known", rule.runOnIdle { may.across })
    }

    // Down to what the system hands to a screen reader: the prompt is the hint of the element, and its name and value have nothing of it
    @Test
    fun theHintOfTheSystem() {
        lateinit var view: android.view.View
        show {
            view = LocalView.current
            ArxTextField("Name", "", placeholder = "As on the door")
        }
        val id = rule.onNode(SemanticsMatcher.expectValue(SemanticsProperties.ContentDescription, listOf("Name")) and SemanticsMatcher.keyIsDefined(SemanticsActions.SetText), useUnmergedTree = true).fetchSemanticsNode().id
        val info: AccessibilityNodeInfo = rule.runOnIdle { view.accessibilityNodeProvider.createAccessibilityNodeInfo(id)!! }
        assertEquals("As on the door", "${info.hintText}")
        assertEquals("Name", "${info.contentDescription}")
        assertFalse("As on the door" in "${info.stateDescription} ${info.text}")
    }
}
