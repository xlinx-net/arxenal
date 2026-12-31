package net.arxenal

import android.graphics.Bitmap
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
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.click
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.isFocused
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performImeAction
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** The decisions 260 to 278, where it takes a screen, a finger or a key. What the catalogue has as a case isn't here again. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w500dp-h500dp-mdpi")
class FifteenthRoundScreenTest {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    private val stage = Stage()
    private val screen get() = rule.onNodeWithTag("screen")

    private fun show(systemKeyboard: Boolean = false, content: @Composable () -> Unit) {
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) { ArxStage(stage = stage, round = false, animate = false, systemKeyboard = systemKeyboard, content = content) }
        }
        rule.waitForIdle()
    }

    private fun picture(): List<Int> {
        rule.waitForIdle()
        val all: Bitmap = screen.captureToImage().asAndroidBitmap()
        return IntArray(all.width * all.height).also { all.getPixels(it, 0, all.width, 0, 0, all.width, all.height) }.asList()
    }

    private fun at(one: Component, x: Float, y: Float): Offset = rule.runOnIdle { stage.locate!!(one, Offset(x, y))!! }

    // --- 271, 272: what is written goes by the app's name, a letter by that or by its own, and what is left out isn't there

    @Test
    fun partsAsTheyAreNamed() {
        class Way(val part: String, val writes: Boolean, val letter: Boolean, val state: ArxPartsState, val show: @Composable () -> Unit)

        val amp = ArxEnvelopeState()
        val drums = ArxMixerStripState()
        val alarm = ArxWeekdaysState()
        val lamp = ArxChannelsState()
        val wall = ArxColorPickerState()
        val player = ArxTransportState(tempo = 100f)
        val head = ArxPadState()
        val band = ArxRangeSliderState()
        val wake = ArxTimePickerState()
        val echo = ArxCellState()
        val all = listOf(
            Way("sustain", true, false, amp) { ArxEnvelope("Amp", state = amp, markedPart = "sustain") },
            Way("mute", false, true, drums) { ArxMixerStrip("Drums", state = drums, onMute = { }) },
            Way("monday", false, true, alarm) { ArxWeekdays("Alarm", state = alarm) },
            Way("red", false, true, lamp) { ArxChannels("Lamp", state = lamp) },
            Way("hue", false, true, wall) { ArxColorPicker(20, 50, label = "Wall", saturation = 80, layout = ColorLayout.Sliders, state = wall) },
            Way("tempo", false, false, player) { ArxTransport(state = player, onTempo = { }) },
            Way("x", false, false, head) { ArxPad("Head", size = 150.dp, state = head) },
            Way("low", false, false, band) { ArxRangeSlider("Band", state = band) },
            Way("hour", false, false, wake) { ArxTimePicker(label = "Wake", state = wake) },
            Way("amount", false, false, echo) { ArxCell("Echo", state = echo) },
        )
        var now by mutableStateOf(all[0])
        show { ArxPage { now.show() } }
        for (way in all) {
            rule.runOnIdle { now = way }
            fun looks(vararg names: PartName): List<Int> {
                rule.runOnIdle { way.state.partNames = names.asList() }
                return picture()
            }
            val kits = looks()
            val anna = looks(PartName(way.part, "Anna"))
            val otto = looks(PartName(way.part, "Otto"))
            assertEquals(way.part, way.writes || way.letter, anna != otto)
            assertEquals(way.part, !way.writes, looks(PartName(way.part, "Otto", "A")) == anna) // Only the letter counts where there is no name
            assertEquals(way.part, way.writes, looks(PartName(way.part)) != kits) // A letter stays, as it says which one that is
            assertEquals(way.part, kits, looks())
        }
    }

    // While the dial holds a part these write what it is called
    @Test
    fun aRingAndASquareWriteTheNameOfWhatIsHeld() {
        val wall = ArxColorPickerState(saturation = 80)
        var layout by mutableStateOf(ColorLayout.Ring)
        show { ArxPage { ArxColorPicker(20, 50, label = "Wall", size = 300.dp, saturation = 80, layout = layout, state = wall) } }
        for (one in listOf(ColorLayout.Ring, ColorLayout.Square)) {
            rule.runOnIdle { layout = one }
            rule.waitForIdle()
            rule.runOnIdle { stage.focus(wall, 0, true) }
            fun looks(vararg names: PartName): List<Int> {
                rule.runOnIdle { wall.partNames = names.asList() }
                return picture()
            }
            val some = listOf(looks(), looks(PartName("hue", "Anna")), looks(PartName("hue", "Otto")), looks(PartName("hue")))
            assertEquals("$one", 4, some.distinct().size)
        }
    }

    // --- 274: Enter is a key of its own, and the middle of a pad is a dial

    @Test
    fun enterIsDoneAndTheMiddleIsAPress() {
        val told = mutableListOf<String>()
        val gateway = ArxIpv4FieldState("192.168.1.5")
        show { ArxPage { ArxIpv4Field("Gateway", state = gateway, onDone = { told += "done $it" }) { text, _ -> told += text } } }
        screen.performKeyInput {
            pressKey(Key.DirectionCenter) // Shows where the dial is
            pressKey(Key.DirectionCenter)
        }
        rule.runOnIdle { assertTrue(stage.held) }
        screen.performKeyInput { pressKey(Key.DirectionCenter) }
        rule.runOnIdle { assertEquals(false to 0, stage.held to told.size) } // It only lets go, as a dial does
        screen.performKeyInput {
            pressKey(Key.DirectionCenter)
            pressKey(Key.DirectionUp)
            pressKey(Key.Enter)
        }
        rule.runOnIdle {
            assertEquals(listOf("193.168.1.5", "done 193.168.1.5"), told)
            assertFalse(stage.held)
        }
        screen.performKeyInput { pressKey(Key.Enter) } // Nothing is held, so it is a press
        rule.runOnIdle {
            assertTrue(stage.held)
            assertEquals(2, told.size)
        }
    }

    // The app has the value, and takes over what it is told. That changes nothing about what the person did
    @Test
    fun anAppThatHasTheValueIsToldOnce() {
        val told = mutableListOf<String>()
        var gateway by mutableStateOf("192.168.1.5")
        var pressed = 0
        val field = ArxIpv4FieldState()
        val next = ArxButtonState()
        show {
            ArxPage {
                ArxIpv4Field("Gateway", gateway, state = field, onDone = { told += "$it $pressed" }) { text, _ -> gateway = text }
                ArxButton("Next", state = next) { pressed++ }
            }
        }
        rule.runOnIdle { stage.focus(field, 3, true) }
        repeat(3) {
            rule.runOnIdle { stage.turn(1) }
            rule.waitForIdle()
        }
        assertEquals("192.168.1.8", gateway)
        assertEquals(emptyList<String>(), told)
        // It is told before what was gone to hears anything
        val there = at(next, next.wide / 2, next.tall / 2)
        screen.performTouchInput { click(there) }
        rule.runOnIdle {
            assertEquals(listOf("192.168.1.8 0"), told)
            assertEquals(1, pressed)
        }
        // One that says another value has put that in place of what the person did
        rule.runOnIdle { stage.focus(field, 3, true) }
        rule.runOnIdle { stage.turn(1) }
        rule.waitForIdle()
        rule.runOnIdle { gateway = "10.0.0.1" }
        rule.waitForIdle()
        rule.runOnIdle { stage.focus(next) }
        assertEquals(1, told.size)
    }

    // The keyboard of the system has a key for it, and whoever only goes elsewhere is done with a host, and not with a search
    @Test
    fun theKeyboardOfTheSystem() {
        val told = mutableListOf<String>()
        val host = ArxHostFieldState("nas")
        val find = ArxSearchFieldState()
        val next = ArxButtonState()
        show(systemKeyboard = true) {
            ArxPage {
                ArxHostField("Host", state = host, onDone = { told += "host $it" })
                ArxSearchField("Find", state = find, onDone = { told += "find $it" })
                ArxButton("Next", state = next)
            }
        }
        fun typeInto(one: LetterFieldState<*>, text: String) {
            rule.runOnIdle { one.type() }
            rule.waitForIdle()
            rule.onNode(hasSetTextAction() and isFocused()).performTextInput(text)
            rule.waitForIdle()
        }
        typeInto(host, "2")
        rule.onNode(hasSetTextAction() and isFocused()).performImeAction()
        rule.runOnIdle { assertEquals(listOf("host nas2"), told) }
        typeInto(host, "3")
        typeInto(find, "a")
        rule.runOnIdle { assertEquals(listOf("host nas2", "host nas23"), told) }
        rule.runOnIdle { stage.focus(next) }
        rule.runOnIdle { assertEquals(2, told.size) }
        typeInto(find, "b")
        rule.onNode(hasSetTextAction() and isFocused()).performImeAction()
        rule.runOnIdle { assertEquals("find ab", told.last()) }
    }

    // --- 278: what the app says of a wheel under a finger waits

    @Test
    fun secondsUnderAFinger() {
        val told = mutableListOf<String>()
        val wake = ArxTimePickerState(7, 59, 59)
        show { ArxPage { ArxTimePicker(label = "Wake", state = wake, onTime = { hour, minute, second -> told += "$hour:$minute:$second" }) { _, _ -> told += "hours" } } }
        val from = rule.runOnIdle { wake.partMark("second")!!.box }.let { at(wake, it.cx, it.cy) }
        screen.performTouchInput { down(from) }
        for (i in 1..5) screen.performTouchInput { moveTo(from - Offset(0f, 15f * i)) }
        rule.runOnIdle {
            wake.setSecond(5)
            assertEquals(59, wake.second)
        }
        screen.performTouchInput { up() }
        rule.runOnIdle {
            assertEquals(1, told.size)
            assertNotEquals(59, wake.second)
            assertEquals("7:59:${wake.second}", told.single())
        }
        // One that the app takes away under a finger is gone, and tells nobody
        val again = rule.runOnIdle { wake.partMark("second")!!.box }.let { at(wake, it.cx, it.cy) }
        screen.performTouchInput { down(again) }
        for (i in 1..5) screen.performTouchInput { moveTo(again - Offset(0f, 15f * i)) }
        rule.runOnIdle { wake.setSecond(null) }
        screen.performTouchInput { up() }
        rule.runOnIdle {
            assertNull(wake.second)
            assertEquals(1, told.size)
            assertEquals(7 to 59, wake.hour to wake.minute)
        }
    }
}
