package net.arxenal

import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.isFocused
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** The fourth round of the catalogue, where it takes a screen, a finger or a real keyboard. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
class FourthRoundScreenTest {
    @get:Rule
    val rule = createComposeRule()

    private val stage = Stage().apply { clock = { rule.mainClock.currentTime } }
    private val screen get() = rule.onNodeWithTag("screen")
    private var done = 0

    private fun show(keyboard: Boolean = false, skin: Skin = Skins.graphite, content: @Composable () -> Unit) {
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) { ArxStage(stage = stage, skin = skin, animate = false, systemKeyboard = keyboard, content = content) }
        }
        rule.waitForIdle()
    }

    private fun says(label: String, state: String) =
        rule.onNode(hasContentDescription(label) and SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, state)).assertExists()

    private fun passes(ms: Long) = rule.mainClock.advanceTimeBy(ms)

    // --- For what can't be undone

    @Test
    fun aKeyThatIsHeldDownIsOnePressAndHoldsIt() {
        show {
            ArxPage {
                ArxHoldToConfirm("Erase", onConfirm = { done++ })
                ArxButton("Next")
            }
        }
        screen.performKeyInput {
            pressKey(Key.DirectionRight)
            keyDown(Key.Enter)
        }
        passes(700)
        rule.waitForIdle()
        assertTrue(rule.runOnIdle { (stage.find("erase") as ArxHoldToConfirmState).share } in 0.3f..0.7f)
        says("Erase", "25%")
        screen.performKeyInput { keyUp(Key.Enter) }
        rule.waitForIdle()
        assertEquals(0, done)
        screen.performKeyInput { keyDown(Key.Enter) }
        passes(5000)
        screen.performKeyInput { keyUp(Key.Enter) }
        rule.waitForIdle()
        assertEquals(1, done)
    }

    @Test
    fun aFingerHoldsItAndLetsGoByGoingElsewhere() {
        show {
            ArxPage(centered = true) { ArxHoldToConfirm("Erase", onConfirm = { done++ }) }
        }
        screen.performTouchInput { down(center) }
        passes(1000)
        screen.performTouchInput { moveBy(Offset(0f, 200f)) }
        passes(5000)
        screen.performTouchInput { up() }
        rule.waitForIdle()
        assertEquals(0, done)
        screen.performTouchInput { down(center) }
        passes(2000)
        screen.performTouchInput { up() }
        rule.waitForIdle()
        assertEquals(1, done)
    }

    // A tap says what to do, and what a screen reader has for a longer press does it
    @Test
    fun aScreenReaderIsToldWhatHoldingDoes() {
        show { ArxPage { ArxHoldToConfirm("Erase", onConfirm = { done++ }) } }
        says("Erase", "Hold until it is full")
        val erase = rule.onNodeWithContentDescription("Erase")
        erase.performSemanticsAction(SemanticsActions.OnClick)
        rule.waitForIdle()
        // A click asks, and nothing was refused
        assertEquals(0 to null, done to rule.runOnIdle { stage.inOrder(true).firstNotNullOfOrNull { it.turnedAway } })
        rule.onNodeWithContentDescription("Confirm: Erase").assertExists()
        erase.performSemanticsAction(SemanticsActions.OnLongClick)
        rule.waitForIdle()
        assertEquals(1, done)
    }

    @Test
    fun aScreenReaderSlidesItToTheEnd() {
        show { ArxPage { ArxSlideToConfirm("Power off", onConfirm = { done++ }) } }
        val off = rule.onNodeWithContentDescription("Power off")
        fun put(to: Float) {
            off.performSemanticsAction(SemanticsActions.SetProgress) { set -> val _ = set(to) }
            rule.waitForIdle()
        }
        put(0.8f)
        off.performSemanticsAction(SemanticsActions.OnClick)
        rule.waitForIdle()
        says("Power off", "Slide it all the way")
        put(1f)
        assertEquals(1, done)
    }

    // --- What counts time looks at its clock by itself

    @Test
    fun aCountdownRunsDown() {
        show { ArxPage { ArxCountdown(3000, { rule.mainClock.currentTime }, label = "Tea", onDone = { done++ }) } }
        rule.onNodeWithContentDescription("Tea, 3 seconds left").assertExists()
        passes(1500)
        rule.waitForIdle()
        rule.onNodeWithContentDescription("Tea, 2 seconds left").assertExists()
        passes(5000)
        rule.waitForIdle()
        rule.onNodeWithContentDescription("Tea, time is up").assertExists()
        assertEquals(1, done)
    }

    // --- Typing

    @Test
    fun tagsAreTypedWithTheKeyboardOfTheSystem() {
        val tags = ArxTagFieldState(listOf("Jazz"))
        show(keyboard = true) { ArxPage { ArxTagField("Genres", maxLength = 12, state = tags) } }
        rule.runOnIdle { stage.turnTo(tags, 1) }
        rule.runOnIdle { stage.press() }
        rule.waitForIdle()
        val field = rule.onNode(hasSetTextAction() and isFocused())
        fun type(text: String) {
            for (letter in text) field.performTextInput("$letter")
            rule.waitForIdle()
        }
        type("Dub,")
        assertEquals(listOf("Jazz", "Dub") to "", tags.tags to tags.draft)
        field.performTextInput("Late night") // A whole word from the keyboard, not a paste
        rule.waitForIdle()
        assertEquals(2 to "Late night", tags.tags.size to tags.draft)
        type(",jazz,")
        assertEquals(listOf("Jazz", "Dub", "Late night") to "already_there", tags.tags to tags.refused?.id)
    }

    // A space is a letter while somebody writes, and Return is done with it
    @Test
    fun wordsAreWrittenWithARealKeyboard() {
        val told = mutableListOf<String>()
        val tags = ArxTagFieldState()
        val name = ArxTextFieldState()
        show {
            ArxPage {
                ArxTextField("Name", state = name, onDone = { told += it })
                ArxTagField("Genres", state = tags)
            }
        }
        fun press(keys: List<Key>) = keys.forEach { key -> screen.performKeyInput { pressKey(key) } }
        press(listOf(Key.DirectionRight, Key.A, Key.Spacebar, Key.B, Key.Enter))
        assertEquals("a b" to listOf("a b"), name.value to told)
        rule.runOnIdle { stage.turnTo(tags) }
        press(listOf(Key.D, Key.Spacebar, Key.U, Key.Enter, Key.S, Key.Comma))
        assertEquals(listOf("d u", "s"), tags.tags)
        press(listOf(Key.Backspace))
        assertEquals(listOf("d u"), tags.tags)
    }

    @Test
    fun aComboBoxIsNarrowedByTouchAndPicked() {
        val land = ArxComboBoxState()
        val choices = listOf("Austria", "Belgium", "Chile").map { Choice(it) }
        show { ArxPage { ArxComboBox(choices, label = "Country", state = land) } }
        rule.runOnIdle { land.open() }
        rule.waitForIdle()
        rule.runOnIdle { stage.registry.operate("country", Operation.Invoke()) } // It is open already
        rule.waitForIdle()
        assertEquals(2, rule.runOnIdle { stage.registry.contexts.size })
        rule.runOnIdle { (stage.find("country-find") as ArxSearchFieldState).setValue("ch") }
        rule.waitForIdle()
        rule.onNodeWithContentDescription("Belgium").assertDoesNotExist()
        rule.onNodeWithContentDescription("Chile").performSemanticsAction(SemanticsActions.OnClick)
        rule.waitForIdle()
        assertEquals(2, land.chosen)
    }

    // --- What nobody else gets

    @Test
    fun aScreenReaderDoesntSayHowMuchOfACodeIsEntered() {
        val door = ArxPinPadState()
        show { ArxPage(centered = true) { ArxPinPad(label = "Door", tries = 2, state = door) } }
        fun tree(): String = rule.onNodeWithTag("screen").fetchSemanticsNode().let { root ->
            fun of(node: androidx.compose.ui.semantics.SemanticsNode): String =
                node.config.filter { it.value is String || it.value is List<*> }.map { "${it.key.name}=${it.value}" }.toString() + node.children.joinToString { of(it) }
            of(root)
        }
        val before = tree()
        rule.onNodeWithContentDescription("7").performSemanticsAction(SemanticsActions.OnClick)
        rule.waitForIdle()
        assertEquals("7" to before, door.soFar to tree())
        rule.runOnIdle { door.wrong() }
        rule.waitForIdle()
        says("Door", "1 try left")
    }

    @Test
    fun aSkinThatWasMadeDraws() {
        val skins = Skin.allFrom(Catalogue.read("seeds/examples/harbour.skin.json").toString())
        show {
            ArxPage(title = "Harbour") {
                ArxWheel(listOf("One", "Two", "Three"), label = "Berth", state = rememberArxWheelState(1))
                ArxTabs(listOf(Choice("Day"), Choice("Night")))
                ArxSlider("Depth", state = rememberArxSliderState(40f))
                ArxLineChart(listOf(ChartPoint("a", 1f), ChartPoint("b", 3f)), label = "Tide", filled = true)
            }
        }
        val seen = skins.map { skin ->
            rule.runOnIdle { stage.skin = skin }
            val picture = screen.captureToImage()
            val pixels = IntArray(picture.width * picture.height).also { picture.readPixels(it) }
            assertTrue(skin.id, pixels.any { it and 0xFFFFFF == skin.colors.primary.color.rgb })
            pixels[picture.width * 20 + picture.width / 2]
        }
        assertFalse(seen[0] == seen[1])
    }
}
