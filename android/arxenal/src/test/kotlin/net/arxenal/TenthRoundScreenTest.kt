package net.arxenal

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.dp
import net.arxenal.math.TakesHold
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** The decisions 130 to 139, where it takes a screen, a finger or a screen reader. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w500dp-h500dp-mdpi")
class TenthRoundScreenTest {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    private val stage = Stage()
    private val screen get() = rule.onNodeWithTag("screen")
    private val told = mutableListOf<Any?>()

    private fun show(content: @Composable () -> Unit) {
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) { ArxStage(stage = stage, round = false, animate = false, systemKeyboard = false, content = content) }
        }
        rule.waitForIdle()
    }

    private fun pixels(): List<Int> = screen.captureToImage().asAndroidBitmap().let { all -> IntArray(all.width * all.height).also { all.getPixels(it, 0, all.width, 0, 0, all.width, all.height) }.asList() }

    // --- 130, 133

    @Test
    fun aHollowCapIsOnlyThereForOneThatHasToReachTheValue() {
        var how by mutableStateOf(TakesHold.Pickup)
        var at by mutableStateOf<Float?>(20f)
        var value by mutableStateOf<Float?>(70f)
        show {
            ArxPage {
                ArxInARow {
                    ArxFader("Volume", value, pickup = at, takesHold = how, length = 200.dp)
                    ArxDial("Mix", value, pickup = at, takesHold = how, size = 150.dp)
                }
            }
        }
        val hollow = pixels()
        for (one in listOf(TakesHold.Jump, TakesHold.Scaled)) {
            how = one
            at = 20f
            rule.waitForIdle()
            val bare = pixels()
            assertNotEquals(hollow, bare)
            at = null
            rule.waitForIdle()
            assertEquals(bare, pixels()) // As if there were none
        }
        value = 0f
        rule.waitForIdle()
        val zero = pixels()
        value = null
        rule.waitForIdle()
        assertNotEquals(zero, pixels()) // Which isn't 0
    }

    @Test
    fun aScreenReaderHearsThatNobodyKnowsItAndCanSetIt() {
        show { ArxPage { ArxFader("Heater", state = rememberArxFaderState(null)) { told += it } } }
        val node = rule.onNodeWithContentDescription("Heater")
        assertEquals("not known", node.fetchSemanticsNode().config[SemanticsProperties.StateDescription])
        assertEquals(ProgressBarRangeInfo.Indeterminate, node.fetchSemanticsNode().config[SemanticsProperties.ProgressBarRangeInfo])
        node.performSemanticsAction(SemanticsActions.SetProgress) { assertTrue(it(0f)) } // The lowest one is told, too
        rule.waitForIdle()
        assertEquals(listOf<Any?>(0f), told)
        assertEquals("0", node.fetchSemanticsNode().config[SemanticsProperties.StateDescription])
    }

    @Test
    fun aFingerTurnsAnEndlessDialButNotAValueThatNobodyKnows() {
        val dial = ArxDialState(null)
        show { ArxPage { ArxDial("Tune", state = dial, endless = true, size = 200.dp) { told += it } } }
        val from = rule.runOnIdle { stage.locate!!(dial, Offset(dial.wide / 2, dial.tall * 0.2f))!! }
        screen.performTouchInput {
            down(from)
            for (i in 1..5) moveBy(Offset(12f, 3f))
            up()
        }
        rule.waitForIdle()
        assertEquals(emptyList<Any?>() to false, told to dial.known)
        assertTrue(dial.place > 0f)
    }

    // --- 131

    // The app says in one go that it can't be used and where the control is by now
    @Test
    fun aFaderThatIsDisabledWithTheNextPlaceIsNotSet() {
        class Now(val at: Float, val enabled: Boolean = true, val hidden: Boolean = false)
        var now by mutableStateOf(Now(40f))
        show { ArxPage { ArxFader("Volume", state = rememberArxFaderState(40f), pickup = now.at, takesHold = TakesHold.Jump, enabled = now.enabled, hidden = now.hidden) { told += it } } }
        fun say(to: Now) {
            now = to
            rule.waitForIdle()
        }
        say(Now(45f))
        say(Now(80f, enabled = false))
        say(Now(81f))
        assertEquals(listOf<Any?>(45f), told)
        say(Now(84f))
        assertEquals(listOf<Any?>(45f, 84f), told)
        say(Now(10f, hidden = true))
        say(Now(11f))
        assertEquals(2, told.size)
        say(Now(14f))
        assertEquals(listOf<Any?>(45f, 84f, 14f), told)
    }

    // --- 136

    @Test
    fun backAnswersAsAButtonDoes() {
        show { ArxDialog("Low battery", buttons = listOf(ArxDialogButton("Ok"))) }
        rule.runOnIdle { answersOf(stage.registry) }
    }

    private fun answersOf(registry: Registry) {
        val all = listOf(
            Operation.Choose(""), Operation.Choose("x"), Operation.Set(), Operation.Set(1f), Operation.Set(at = 1), Operation.Flip(true), Operation.Nudge(1), Operation.Move(1),
            Operation.Select("x"), Operation.Confirm,
        )
        for (one in all) for (key in listOf(null, registry.key)) assertEquals("$one", registry.operate("ok", one, key), registry.operate("back", one, key))
        for (text in listOf("""{"op":"nudge","delta":0.5}""", """{"op":"set"}""", """{"op":"choose"}""", """{"op":"dance"}""")) {
            val data = Json.parseToJsonElement(text).jsonObject
            assertEquals(text, registry.operate("ok", data), registry.operate("back", data))
        }
        assertEquals(Outcome.BadArguments, registry.operate("back", Operation.Choose("")))
        assertEquals(Outcome.Unsupported, registry.operate("back", Operation.Choose("x")))
    }

    // --- The tools of a roll

    @Test
    fun aToolSaysWhatItIs() {
        val roll = ArxPianoRollState()
        show { ArxPage { ArxPianoRoll(label = "Lead", tools = true, state = roll) } }
        rule.onNodeWithContentDescription("Lead, select several").assertExists()
        // What stands across from the label is another thing for each of them
        val said = (1..5).map { tool ->
            rule.runOnIdle { stage.turnTo(roll, tool) }
            rule.waitForIdle()
            val (at, high) = rule.runOnIdle { stage.locate!!(roll, Offset(0f, 0f))!! to roll.stopBox(0).h }
            val picture = screen.captureToImage().asAndroidBitmap()
            val room = rule.runOnIdle { roll.stopBox(0).x }.toInt() - 2
            (0 until high.toInt()).flatMap { y -> (100 until room).map { x -> picture.getPixel((at.x + x).toInt(), (at.y + y).toInt()) } }
        }
        assertEquals(5, said.distinct().size)
        assertTrue(said.all { it.distinct().size > 1 })
    }
}
