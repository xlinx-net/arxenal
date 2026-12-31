package net.arxenal

import android.content.ClipData
import android.content.ClipboardManager
import android.content.res.Resources
import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.isFocused
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.withKeyDown
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.unit.dp
import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** The third round of the catalogue, where it takes a screen, a real keyboard or resources. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
class ThirdRoundScreenTest {
    @get:Rule
    val rule = createComposeRule()

    private val stage = Stage()
    private val screen get() = rule.onNodeWithTag("screen")

    private fun show(content: @Composable () -> Unit) {
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) { ArxStage(stage = stage, animate = false, systemKeyboard = true, content = content) }
        }
        rule.waitForIdle()
    }

    private fun press(keys: List<Key>) = keys.forEach { key -> screen.performKeyInput { pressKey(key) } }

    private fun says(label: String, state: String) =
        rule.onNode(hasContentDescription(label) and SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, state)).assertExists()

    // --- Words

    // Another language than the resources have
    @Suppress("DEPRECATION")
    private class Other(own: Resources) : Resources(own.assets, own.displayMetrics, own.configuration) {
        override fun getString(id: Int): String = if (id == R.string.arxenal_word_not_set) "leer" else super.getString(id)

        override fun getString(id: Int, vararg formatArgs: Any?): String =
            if (id == R.string.arxenal_word_group_of) "%2\$s Gruppen, die %1\$s.".format(*formatArgs) else super.getString(id, *formatArgs)

        override fun getQuantityString(id: Int, quantity: Int, vararg formatArgs: Any?): String =
            if (id == R.plurals.arxenal_word_hosts) "$quantity Plätze" else super.getQuantityString(id, quantity, *formatArgs)
    }

    @Test
    fun wordsAreResourcesThatAnAppCanTranslate() {
        var other by mutableStateOf(false)
        val far = ArxIpv6FieldState("::1")
        rule.setContent {
            val own = LocalResources.current
            CompositionLocalProvider(LocalResources provides if (other) Other(own) else own) {
                ArxStage(stage = stage) {
                    ArxPage {
                        ArxIpv6Field("Far", state = far)
                        ArxCidrField("Lab", "10.0.0.0/24")
                        ArxTextField("Name", "")
                    }
                }
            }
        }
        rule.waitForIdle()
        rule.runOnIdle {
            // Each is there, and says the same as the catalogue
            for (word in Word.entries) {
                val with = word.values.map { "A %1\$s {n} $it" }
                assertEquals(word.inEnglish(with), stage.word(word, *with.toTypedArray()))
            }
            assertEquals("1 host", stage.word(Word.Hosts, "1"))
            assertEquals("0 hosts", stage.word(Word.Hosts, "0"))
            assertEquals("2^64 addresses", stage.word(Word.Addresses, "2^64"))
            assertEquals("Name: not set", stage.registry.list().last().label)
        }
        other = true
        rule.waitForIdle()
        rule.runOnIdle {
            assertEquals("Name: leer", stage.registry.list().last().label)
            stage.turnTo(far, 5)
            assertEquals("8 Gruppen, die 6.", far.note)
            assertEquals("254 Plätze", (stage.find("lab") as ArxCidrFieldState).note)
        }
    }

    // --- A form

    @Test
    fun whatAFormSaysIsReadOutAndGetsALine() {
        var now by mutableStateOf("")
        var sent by mutableStateOf(true)
        val pump = ArxToggleState()
        val next = ArxButtonState()
        show {
            ArxPage {
                ArxToggle("Pump", on = true, state = pump, changed = !sent, now = now)
                ArxButton("Next", state = next)
            }
        }
        fun top() = rule.runOnIdle { stage.locate!!(next, Offset.Zero)!!.y }
        val before = top()
        val high = pump.tall
        now = "off"
        sent = false
        rule.waitForIdle()
        says("Pump", "Changed, Is off now")
        assertEquals(before + stage.theme.nowLine, top(), 1f)
        assertEquals(high, pump.tall) // Its own size stays, and so does what a finger reaches
        now = ""
        sent = true
        rule.waitForIdle()
        assertEquals(before, top())
    }

    @Test
    fun aButtonSaysWhatItDoesAndThatItIsBusy() {
        var plays by mutableStateOf(true)
        show {
            ArxPage {
                ArxButton("Save", loading = true)
                ArxTransport(plays, onPlay = { plays = it })
                ArxCalendar(LocalDate.of(2026, 12, 28))
                ArxSpinner()
            }
        }
        says("Save", "Busy")
        for (words in listOf("Previous month", "Next month", "Loading")) rule.onNodeWithContentDescription(words).assertExists()
        rule.onNodeWithContentDescription("Pause").performSemanticsAction(SemanticsActions.OnClick)
        rule.waitForIdle()
        assertFalse(plays)
        rule.onNodeWithContentDescription("Play").assertExists()
        // To others it is always the same, as it is on or off
        assertEquals("Play", rule.runOnIdle { stage.registry.list().first { it.id == "player-play" }.label })
    }

    // --- A real keyboard

    @Test
    fun aRealKeyboardGoesThroughTheParts() {
        val told = mutableListOf<String>()
        val address = ArxIpv4FieldState("1.2.3.4")
        val clip = mutableListOf<ClipboardManager>()
        show {
            clip += LocalContext.current.getSystemService(ClipboardManager::class.java)
            ArxPage {
                ArxIpv4Field("Address", state = address, onChange = { value, _ -> told += value })
                ArxButton("Next")
            }
        }
        press(listOf(Key.One)) // The dial isn't there yet
        assertEquals("1.2.3.4", address.value)
        press(listOf(Key.DirectionRight, Key.One, Key.Zero, Key.Period, Key.Seven, Key.Spacebar, Key.Nine))
        assertEquals(Triple("10.7.9.4", 2, true), Triple(address.value, stage.focusedStop, stage.held))
        assertEquals(listOf("10.2.3.4", "10.7.3.4", "10.7.9.4"), told)
        press(listOf(Key.Backspace, Key.Backspace, Key.Backspace))
        assertEquals("10.0.0.4" to 1, address.value to stage.focusedStop)

        fun paste(text: String) {
            rule.runOnIdle { clip.first().setPrimaryClip(ClipData.newPlainText("", text)) }
            screen.performKeyInput { withKeyDown(Key.CtrlLeft) { pressKey(Key.V) } }
            rule.waitForIdle()
        }
        paste("1.2.3.4/24")
        assertEquals("10.0.0.4" to "not_ipv4", address.value to address.refused?.id)
        says("Address", "10.0.0.4, part 1 10, Not an IPv4 address")
        paste(" 192.168.1.1\n")
        assertEquals("192.168.1.1" to null, address.value to address.refused)
        press(listOf(Key.Enter))
        assertFalse(stage.held)
        press(listOf(Key.Spacebar)) // A press where nothing is held
        assertTrue(stage.held)
    }

    @Test
    fun whatAScreenReaderGivesIsTakenWholeToo() {
        val address = ArxIpv4FieldState("1.2.3.4")
        show { ArxPage { ArxIpv4Field("Address", state = address) } }
        fun give(text: String) {
            rule.onNodeWithContentDescription("Address").performSemanticsAction(SemanticsActions.SetText) { set -> val _ = set(AnnotatedString(text)) }
            rule.waitForIdle()
        }
        give("5.6.7")
        assertEquals("1.2.3.4" to "not_ipv4", address.value to address.refused?.id)
        give("5.6.7.8 ")
        assertEquals("5.6.7.8" to null, address.value to address.refused)
    }

    @Test
    fun theSystemsTextFieldTakesNoHalfOfWhatIsPasted() {
        val name = ArxTextFieldState("ab")
        show { ArxPage { ArxTextField("Name", maxLength = 4, state = name) } }
        rule.runOnIdle { name.type() }
        rule.waitForIdle()
        val system = rule.onNode(hasSetTextAction() and isFocused())
        system.performTextInput("cde")
        rule.waitForIdle()
        assertEquals("ab" to "too_long", name.value to name.refused?.id)
        system.performTextInput("cd")
        rule.waitForIdle()
        assertEquals("abcd" to null, name.value to name.refused)
        system.performTextInput("e")
        rule.waitForIdle()
        assertEquals("abcd", name.value)
    }
}
