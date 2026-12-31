package net.arxenal

import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.click
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.isFocused
import androidx.compose.ui.test.isRoot
import androidx.compose.ui.test.junit4.StateRestorationTester
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performImeAction
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** `docs/review/web-second.test.tsx` for this library, and typing with the text field of the system. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
class SecondRoundScreenTest {
    @get:Rule
    val rule = createComposeRule()

    private val stage = Stage()

    private fun show(systemKeyboard: Boolean = true, content: @Composable () -> Unit) {
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) {
                ArxStage(stage = stage, animate = false, systemKeyboard = systemKeyboard, content = content)
            }
        }
        rule.waitForIdle()
    }

    private fun find(id: String) = rule.runOnIdle { stage.registry.list().find { it.id == id } }

    private fun operate(id: String, operation: Operation, key: String? = null): Outcome =
        rule.runOnIdle { stage.registry.operate(id, operation, key) }.also { rule.waitForIdle() }

    private fun tap(one: Component, stop: Int = 0) {
        val at = rule.runOnIdle {
            val box = one.stopBox(stop)
            stage.locate!!(one, Offset(box.cx, box.cy))!!
        }
        rule.onNodeWithTag("screen").performTouchInput { click(at) }
        rule.waitForIdle()
    }

    private val system get() = rule.onNode(hasSetTextAction() and isFocused())

    // Everything that a screen reader is given
    private fun spoken(): String = rule.onAllNodes(isRoot()).fetchSemanticsNodes().joinToString { said(it) }

    private fun said(node: SemanticsNode): String = node.config.toString() + node.children.joinToString { said(it) }

    @Test
    fun s1_aLatePauseDoesntPlay() {
        var plays by mutableStateOf(true)
        val told = mutableListOf<Boolean>()
        show { ArxTransport(plays, onPlay = { told += it }) }
        val play = rule.runOnIdle { stage.registry.list().first { it.kind == Kind.Toggle } }
        val key = rule.runOnIdle { stage.registry.key }
        plays = false // It ended by itself
        rule.waitForIdle()
        operate(play.id, Operation.Flip(false), key)
        assertFalse(true in told)
        assertEquals(Outcome.Unsupported, operate(play.id, Operation.Invoke(), key))
        assertFalse(true in told)
    }

    @Test
    fun s2_turningTheHourLeavesTheMinute() {
        var at by mutableStateOf(7 to 57)
        show { ArxTimePicker(at.first, at.second, label = "Wake", step = 5) { h, m -> at = h to m } }
        operate("wake-hour", Operation.Nudge(1))
        assertEquals(8 to 57, at)
    }

    @Test
    fun s3_anotherAlertAndAnotherToastAreShown() {
        var alert by mutableStateOf("No network")
        var toast by mutableStateOf("Saved")
        show {
            ArxAlert(alert, canClose = true)
            ArxToast(toast, action = "Undo", ms = 60_000)
        }
        assertEquals(Outcome.Done, operate("close-no-network", Operation.Invoke()))
        assertEquals(Outcome.Done, operate("undo", Operation.Invoke()))
        assertTrue(rule.runOnIdle { stage.floating.isEmpty() })
        alert = "Disk full"
        toast = "Deleted"
        rule.waitForIdle()
        assertNotNull(find("close-no-network")) // The same component, so its id is the same
        assertEquals(1, rule.runOnIdle { stage.floating.size })
    }

    @Test
    fun s3_aClosedAlertStaysClosedWhenTheActivityIsMadeAgain() {
        var title by mutableStateOf("No network")
        val made = mutableListOf<ArxAlertState>()
        val tester = StateRestorationTester(rule)
        tester.setContent {
            Frame(Modifier.requiredSize(466.dp)) {
                ArxStage(stage = stage, animate = false) { ArxAlert(title, canClose = true, state = rememberArxAlertState().also { made += it }) }
            }
        }
        rule.waitForIdle()
        operate("close-no-network", Operation.Invoke())
        tester.emulateSavedInstanceStateRestore()
        rule.waitForIdle()
        assertTrue(made.last() !== made.first() && made.last().closed)
        title = "Disk full"
        rule.waitForIdle()
        assertFalse(made.last().closed)
    }

    @Test
    fun s4_aPositionBeyondTheEndIsInItsRange() {
        show { ArxNowPlaying("A", "B", seconds = 215f, at = 215.4f, onSeek = {}) }
        val range = rule.runOnIdle { stage.registry.list().first { it.kind == Kind.Range } }
        assertTrue(range.value <= range.max)
    }

    @Test
    fun s5_aListStaysOnItsRow() {
        val all = mutableStateListOf("a", "b", "c")
        val picked = mutableListOf<String>()
        show { ArxList(all.size, title = "Mail", onPick = { picked += all[it] }) { ArxListItem(all[it], id = all[it]) } }
        rule.runOnIdle {
            stage.press()
            stage.turn(1)
        }
        all.add(0, "new")
        rule.waitForIdle()
        rule.runOnIdle { stage.press() }
        assertEquals(listOf("b"), picked)
    }

    @Test
    fun s6_thePageScrollsAlsoAfterSomethingInItOpened() {
        val page = ArxPageState()
        val last = ArxButtonState()
        show {
            ArxPage(state = page) {
                ArxAccordion("More") { 
                    for (i in 1..11) ArxButton("Button $i")
                    ArxButton("Last", state = last)
                 }
            }
        }
        val before = rule.runOnIdle { page.scroll.maxValue }
        operate("more", Operation.Flip(true))
        val after = rule.runOnIdle { page.scroll.maxValue }
        assertTrue("$before to $after", before == 0 && after > 0)
        rule.runOnIdle { stage.turnTo(last) }
        rule.waitForIdle()
        val at = rule.runOnIdle { stage.locate!!(last, Offset(0f, last.tall / 2))!! }
        assertTrue("$at", at.y in 0f..466f)
    }

    // --- Typing

    @Test
    fun theSystemsTextFieldTypesIntoAField() {
        var name by mutableStateOf("Ada")
        val done = mutableListOf<String>()
        val field = ArxTextFieldState()
        show { ArxTextField("Name", name, maxLength = 6, onDone = { done += it }, state = field) { name = it } }
        rule.runOnIdle { field.type() }
        rule.waitForIdle()
        assertTrue(field.typing)
        system.performTextInput(" L")
        rule.waitForIdle()
        assertEquals("Ada L", name)
        system.performTextInput("ovelace") // More than there is room for
        rule.waitForIdle()
        assertTrue(name, name.length <= 6)
        system.performTextReplacement("Bea")
        system.performImeAction()
        rule.waitForIdle()
        assertEquals("Bea" to listOf("Bea"), name to done)
        assertFalse(field.typing)
        // The dial has the keys again
        assertTrue(rule.runOnIdle { stage.typing == null })
    }

    @Test
    fun anAppThatRefusesWhatIsTypedIsRight() {
        val field = ArxTextFieldState()
        var name by mutableStateOf("ab")
        show { ArxTextField("Name", name, state = field) { name = it.lowercase() } }
        rule.runOnIdle { field.type() }
        rule.waitForIdle()
        system.performTextInput("CD")
        rule.waitForIdle()
        assertEquals("abcd", name)
        assertEquals("abcd", system.fetchSemanticsNode().config[SemanticsProperties.EditableText].text)
    }

    @Test
    fun doneSaysWhyWhenItWontDo() {
        val field = ArxTextFieldState()
        val done = mutableListOf<String>()
        show { ArxTextField("Name", "", required = true, onDone = { done += it }, state = field) }
        rule.runOnIdle { field.type() }
        rule.waitForIdle()
        system.performImeAction()
        rule.waitForIdle()
        assertTrue(field.typing && done.isEmpty())
        assertEquals("required", find("name")?.whyNot?.id)
    }

    @Test
    fun theDialAndATapBesideEndTheTyping() {
        val field = ArxTextFieldState("Ada")
        val other = ArxButtonState()
        show {
            ArxPage {
                ArxTextField("Name", state = field)
                ArxButton("Other", state = other)
            }
        }
        val ends = listOf<() -> Unit>(
            { rule.runOnIdle { stage.turn(1) } },
            { rule.runOnIdle { stage.back() } },
            { tap(other) },
            { rule.onNodeWithTag("screen").performTouchInput { click(Offset(233f, 440f)) } },
        )
        for ((i, end) in ends.withIndex()) {
            rule.runOnIdle { field.type() }
            rule.waitForIdle()
            assertTrue("$i", field.typing)
            end()
            rule.waitForIdle()
            assertFalse("$i", field.typing)
        }
        assertEquals("Ada", field.value)
    }

    @Test
    fun aCodeIsTypedAndDoneWithItsLastLetterAndBytesOnlyWhenDone() {
        val codes = mutableListOf<String>()
        val bytes = mutableListOf<String>()
        val code = ArxCodeFieldState()
        val key = ArxHexFieldState("c0ff")
        show {
            ArxPage {
                ArxCodeField("Code", digits = 4, state = code, onDone = { codes += it })
                ArxHexField("Key", bytes = 2, state = key) { bytes += it }
            }
        }
        tap(code)
        assertTrue(code.typing)
        system.performTextInput("12 34") // All at once, so it is taken whole or not at all
        rule.waitForIdle()
        assertTrue(codes.isEmpty() && code.typing && code.entered.isEmpty() && code.refused?.id == "not_a_code")
        for (letter in "123x4") system.performTextInput("$letter")
        rule.waitForIdle()
        assertEquals(listOf("1234"), codes)
        assertFalse(code.typing)
        tap(key)
        system.performTextReplacement("be")
        rule.waitForIdle()
        assertEquals("wrong_length", key.refused?.id)
        system.performTextReplacement("beef")
        system.performTextInput("0") // There is no room for it
        repeat(2) { system.performTextInput("") }
        rule.runOnIdle { assertEquals("beef", key.draft) }
        system.performTextReplacement("")
        system.performTextInput("b")
        rule.waitForIdle()
        system.performImeAction()
        rule.waitForIdle()
        assertTrue(bytes.isEmpty() && key.value == "c0ff")
        system.performTextReplacement("beef")
        system.performImeAction()
        rule.waitForIdle()
        assertEquals(listOf("beef"), bytes)
    }

    @Test
    fun withoutAKeyboardOfTheSystemThatOfTheKitOpens() {
        var name by mutableStateOf("")
        val field = ArxTextFieldState()
        show(systemKeyboard = false) { ArxTextField("Name", name, state = field) { name = it } }
        tap(field)
        assertTrue(field.typing)
        val keys = rule.runOnIdle { stage.focused as ArxKeyboardState }
        tap(keys, 0)
        tap(keys, 1)
        assertEquals("qw", name) // Its letters are as on other keyboards where there is room
        rule.runOnIdle { stage.back() }
        rule.waitForIdle()
        assertFalse(field.typing)
    }

    // --- Secrets

    @Test
    fun aSecretIsNotSavedNotSpokenAndNotTold() {
        var made: ArxSecretFieldState? = null
        var kept: ArxTextFieldState? = null
        val tester = StateRestorationTester(rule)
        tester.setContent {
            Frame(Modifier.requiredSize(466.dp)) {
                ArxStage(stage = stage, animate = false, systemKeyboard = true) {
                    made = rememberArxSecretFieldState("")
                    kept = rememberArxTextFieldState("")
                    ArxSecretField("Password", state = checkNotNull(made))
                    ArxTextField("Name", state = checkNotNull(kept))
                }
            }
        }
        rule.waitForIdle()
        rule.runOnIdle {
            made?.setValue("hunter2")
            kept?.setValue("Ada")
        }
        assertFalse("hunter2" in spoken())
        assertFalse("hunter2" in rule.runOnIdle { stage.registry.document(About("test")).toString() })
        rule.runOnIdle { made?.type() }
        rule.waitForIdle()
        assertTrue(made?.typing == true)
        // The field of the system marks it as a password, which screen readers and screen recorders go by
        assertNotNull(system.fetchSemanticsNode().config.getOrNull(SemanticsProperties.Password))
        assertFalse("hunter2" in rule.runOnIdle { stage.registry.document(About("test")).toString() })
        tester.emulateSavedInstanceStateRestore()
        rule.waitForIdle()
        assertEquals("" to "Ada", made?.value to kept?.value)
    }

    // --- TalkBack

    @Test
    fun aFieldWithPartsIsOneThingWhosePartsCanBeAdjusted() {
        var address by mutableStateOf("192.168.1.10")
        show { ArxIpv4Field("Address", address) { text, _ -> address = text } }
        val nodes = rule.onAllNodes(hasContentDescription("Address", substring = true)).fetchSemanticsNodes()
        assertEquals(1, nodes.size)
        val config = nodes.single().config
        assertTrue("192.168.1.10" in config[SemanticsProperties.StateDescription])
        val actions = config[SemanticsActions.CustomActions]
        assertTrue(actions.map { it.label }.toString(), actions.size >= 2)
        val field = rule.onNodeWithContentDescription("Address")
        field.performSemanticsAction(SemanticsActions.SetText) { set -> assertTrue(set(AnnotatedString("10.0.0.1"))) }
        assertEquals("10.0.0.1", address)
        field.performSemanticsAction(SemanticsActions.SetText) { set -> assertFalse(set(AnnotatedString("10.0.0"))) }
        assertEquals("10.0.0.1", address)
        val before = address
        // An action goes to another part, and turning up or down is for that one
        val next = field.fetchSemanticsNode().config[SemanticsActions.CustomActions].first()
        rule.runOnIdle { next.action() }
        rule.waitForIdle()
        field.performSemanticsAction(SemanticsActions.SetProgress) { set -> assertTrue(set(7f)) }
        assertEquals("10.7.0.1", address)
        assertEquals("10.0.0.1", before)
    }

    @Test
    fun aColourWellOpensUnderAFinger() {
        val told = mutableListOf<String>()
        val well = ArxColorWellState()
        show { ArxColorWell("Glow", "#ff0000", state = well, onChange = { text, _ -> told += text }) }
        tap(well)
        assertNull(find("glow"))
        assertNotNull(find("glow-picker-hue"))
        rule.runOnIdle { stage.turn(1) }
        assertTrue(told.isNotEmpty())
        operate("glow-done", Operation.Invoke())
        assertNotNull(find("glow"))
    }

    // --- Which dial there is

    @Test
    fun aDialOnlyTurnsWhereAWatchHasACrown() {
        var times by mutableIntStateOf(0)
        show { ArxButton("Press") { times++ } }
        assertFalse(rule.runOnIdle { stage.dialTurnsOnly }) // This isn't a watch
        assertTrue(turnsOnly(crownOrBezel = true)) // Whatever shape it has
        rule.onNodeWithTag("screen").performTouchInput { click(Offset(233f, 440f)) }
        rule.waitForIdle()
        assertEquals(0, times)
        rule.runOnIdle {
            stage.dialTurnsOnly = true
            stage.turn(1)
        }
        rule.onNodeWithTag("screen").performTouchInput { click(Offset(233f, 440f)) }
        rule.waitForIdle()
        assertEquals(1, times)
    }
}
