package net.arxenal

import android.graphics.Bitmap
import android.graphics.Color as Pixel
import androidx.activity.ComponentActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.click
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.dp
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import net.arxenal.math.EnvelopeStage
import net.arxenal.math.WordsFor
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** The decisions 231 to 259, where it takes a screen or a finger. What the catalogue has as a case isn't here again. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w500dp-h500dp-mdpi")
class FourteenthRoundScreenTest {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    private val stage = Stage()
    private val screen get() = rule.onNodeWithTag("screen")
    private var skin by mutableStateOf(Skins.graphite)

    private fun show(dial: DialKind? = null, size: Int = 466, content: @Composable () -> Unit) {
        rule.setContent {
            Frame(Modifier.requiredSize(size.dp).testTag("screen")) {
                ArxStage(stage = stage, skin = skin, round = false, animate = false, systemKeyboard = false, dial = dial, content = content)
            }
        }
        rule.waitForIdle()
    }

    private fun picture(): Bitmap {
        rule.waitForIdle()
        return screen.captureToImage().asAndroidBitmap()
    }

    private fun Bitmap.all(): List<Int> = IntArray(width * height).also { getPixels(it, 0, width, 0, 0, width, height) }.asList()

    private fun at(one: Component, x: Float, y: Float): Offset = rule.runOnIdle { stage.locate!!(one, Offset(x, y))!! }

    private fun tap(one: Component, x: Float, y: Float) {
        val place = at(one, x * one.wide, y * one.tall)
        screen.performTouchInput { click(place) }
        rule.waitForIdle()
    }

    private fun drag(from: Offset, to: Offset, lifts: Boolean = true) {
        screen.performTouchInput { down(from) }
        for (i in 1..5) screen.performTouchInput { moveTo(from + (to - from) * (i / 5f)) }
        if (lifts) screen.performTouchInput { up() }
        rule.waitForIdle()
    }

    // --- 254: what is behind

    // In a layout of the app's own, over something else that takes fingers
    @Test
    fun whatIsBehindGetsWhatIsBesideIt() {
        var lets by mutableStateOf(true)
        var what by mutableStateOf(0)
        var scene = 0
        var played = 0
        var picked = 0
        val dial = ArxDialState(20f)
        val knob = ArxDialState(20f)
        val ring = ArxRadialState()
        val hand = ArxCardHandState()
        show {
            Frame(Modifier.fillMaxSize()) {
                Frame(Modifier.fillMaxSize().pointerInput(Unit) { detectTapGestures { scene++ } })
                Frame(Modifier.align(Alignment.Center)) {
                    when (what) {
                        0 -> ArxDial("Mix", size = 200.dp, state = dial, letsThrough = lets)
                        1 -> ArxDial("Mix", size = 200.dp, endless = true, state = knob, letsThrough = lets)
                        2 -> ArxRadial(listOf("One", "Two", "Three", "Four").map { ArxListItem(it) }, label = "Tools", size = 260.dp, letsThrough = lets, state = ring) { picked++ }
                        else -> ArxCardHand(listOf(HandCard("a", "7H"), HandCard("b", "QS"), HandCard("c", "2C")), label = "Hand", size = 80.dp, letsThrough = lets, state = hand, onPlay = { played++ })
                    }
                }
            }
        }
        // Those at which something of it is, and those at which nothing is
        fun check(index: Int, one: Component, beside: List<Pair<Float, Float>>, on: List<Pair<Float, Float>>) {
            what = index
            for (now in listOf(true, false)) {
                lets = now
                rule.waitForIdle()
                for ((x, y) in beside) {
                    val before = scene
                    tap(one, x, y)
                    assertEquals("$index, $now: $x, $y", if (now) 1 else 0, scene - before)
                }
                for ((x, y) in on) {
                    val before = scene
                    tap(one, x, y)
                    assertEquals("$index, $now: $x, $y", 0, scene - before)
                }
            }
        }
        check(0, dial, listOf(0.5f to 0.5f, 0.02f to 0.02f, 0.5f to 0.25f), listOf(0.5f to 0.04f, 0.97f to 0.5f, 0.5f to 0.96f)) // Also where the ring is open
        check(1, knob, listOf(0.03f to 0.03f, 0.97f to 0.97f), listOf(0.5f to 0.5f, 0.01f to 0.5f))
        check(2, ring, listOf(0.5f to 0.5f, 0.03f to 0.03f), listOf(0.5f to 0.17f))
        assertTrue(picked > 0)
        check(3, hand, listOf(0.02f to 0.6f, 0.98f to 0.6f), listOf(0.5f to 0.6f))
        assertTrue(played > 0)
        // What was begun on the ring stays with it, wherever it goes, and what was begun beside it isn't for it
        what = 0
        lets = true
        rule.waitForIdle()
        rule.runOnIdle { dial.setValue(20f) }
        val before = scene
        drag(at(dial, 100f, 180f), at(dial, 100f, 100f)) // It began in the gap, and ends in the middle
        drag(at(dial, 100f, 100f), at(dial, 194f, 100f))
        assertEquals(20f, rule.runOnIdle { dial.value }, 0f)
        drag(at(dial, 100f, 6f), at(dial, 190f, 100f), lifts = false)
        assertTrue(rule.runOnIdle { dial.value > 70 && stage.held && dial.hasHand() })
        screen.performTouchInput { up() }
        assertEquals(before + 1, scene) // Only the one that began in the middle was for that
    }

    // A small one isn't given what comes down beside it either, as other small things are. And a card that the dial raises is where it is seen
    @Test
    fun itIsExactlyWhereItIsDrawn() {
        var scene = 0
        val dial = ArxDialState(20f)
        val hand = ArxCardHandState()
        show {
            Frame(Modifier.fillMaxSize()) {
                Frame(Modifier.fillMaxSize().pointerInput(Unit) { detectTapGestures { scene++ } })
                Frame(Modifier.padding(60.dp)) { ArxDial("Mix", size = 36.dp, state = dial, letsThrough = true) }
                Frame(Modifier.align(Alignment.Center)) { ArxCardHand(listOf(HandCard("a", "7H")), size = 80.dp, letsThrough = true, state = hand) }
            }
        }
        for ((x, y) in listOf(18f to 18f, 18f to -4f, 40f to 18f)) {
            val place = at(dial, x, y)
            screen.performTouchInput { click(place) }
        }
        rule.waitForIdle()
        assertEquals(3, scene)
        tap(dial, 0.5f, 0.06f)
        assertEquals(3, scene)
        val over = rule.runOnIdle { hand.stopBox(0) }.let { at(hand, it.cx, it.y - 6) }
        screen.performTouchInput { click(over) }
        rule.waitForIdle()
        assertEquals(4, scene)
        rule.runOnIdle { stage.turnTo(hand, 0) }
        rule.waitForIdle()
        screen.performTouchInput { click(over) }
        rule.waitForIdle()
        assertEquals(4, scene)
    }

    // --- 256: a mark that somebody else gives

    private class Marked(val name: String, val first: String, val second: String, val data: String)

    private fun data(name: String, first: String, second: String, more: String) = Marked(name, first, second, """{"component":"$name"$more}""")

    private val all = listOf(
        data("pad", "x", "y", ""","label":"Head","x":20,"size":200"""),
        data("xy_field", "a", "b", ""","label":"Head","targets":[{"id":"a","value":30},{"id":"b","value":60}],"can_choose":false,"size":200"""),
        data("cell", "on", "amount", ""","label":"Echo","amount":0.4"""),
        data("cell", "on", "amount", ""","label":"Echo","amount":0.4,"on":true"""),
        data("envelope", "attack", "release", ""","label":"Amp""""),
        data("range_slider", "low", "high", ""","label":"Band","low":20,"high":70"""),
        data("mixer_strip", "pan", "mute", ""","label":"Drums","length":110,"on_level":true,"on_pan":true,"on_mute":true"""),
        data("mixer_strip", "level", "mute", ""","label":"Drums","length":110,"on_level":true,"on_pan":true,"on_mute":true"""),
        data("transport", "tempo", "loop-from", ""","tempo":100,"on_tempo":true,"loop_from":0,"loop_to":3840,"on_loop_ends":true"""),
        data("time_picker", "hour", "minute", ""","hour":7"""),
        data("weekdays", "sunday", "monday", ""","label":"Days""""),
        data("channels", "red", "blue", ""","label":"Lamp","value":"#3D9BFF""""),
        data("color_picker", "saturation", "light", ""","label":"Wall","hue":200,"size":300,"saturation":80"""),
        data("color_picker", "hue", "alpha", ""","label":"Wall","hue":200,"size":300,"saturation":80,"alpha":50"""),
        data("color_picker", "saturation", "value", ""","label":"Wall","hue":200,"size":300,"saturation":80,"layout":"square""""),
        data("color_picker", "hue", "alpha", ""","label":"Wall","hue":200,"size":300,"alpha":50,"layout":"square""""),
        data("color_picker", "hue", "light", ""","label":"Wall","hue":200,"size":300,"layout":"sliders""""),
    )

    // It is seen on a stage without a dial, in every skin, stronger while it is held, and is all gone afterwards
    private fun marksIn(size: Int) {
        var now by mutableStateOf(0)
        show(DialKind.None, size) { key(now) { ArxPage(centered = true) { ArxFromData(remember { Blueprint.of(Json.parseToJsonElement(all[now].data).jsonObject) }, keepsChanges = true) } } }
        val wrong = mutableListOf<String>()
        all.forEachIndexed { i, each ->
            now = i
            for (some in Skins.all) {
                skin = some
                rule.waitForIdle()
                val one = rule.runOnIdle { stage.inOrder(false).first { it.name == each.name } }
                val seq = rule.runOnIdle { stage.registry.seq }
                val before = rule.runOnIdle { one.describe() }
                val none = picture().all()
                fun look(part: String, held: Boolean): List<Int> {
                    rule.runOnIdle { (one as ArxPartsState).setMarkedPart(part, held) }
                    return picture().all()
                }
                val first = look(each.first, false)
                val second = look(each.second, false)
                val held = look(each.first, true)
                fun check(so: Boolean, what: String) {
                    if (!so) wrong += "$size, ${some.id}, ${each.name} $i: $what"
                }
                check(first != none && second != none, "no mark")
                // On a tiny ring the number in its middle is all that there is of both, and there every line is one pixel wide
                check(first != second || size < 128 && i == 12, "the same for both")
                check(held != first || size < 128 && some.states.focus == FocusMark.Ring, "no stronger while held")
                check(look("nothing", true) == none && look("", false) == none, "something is left")
                rule.runOnIdle { check(stage.focused == null && !stage.held && stage.registry.seq == seq && one.describe() == before, "somebody noticed") }
            }
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    @Test
    fun aMarkThatSomebodyElseGivesIsSeen() = marksIn(466)

    @Test
    fun andOnATinyScreen() = marksIn(120)

    // The kit's own goes while there is another one, also that of something in it, and comes back
    @Test
    fun oneMarkAtATime() {
        val strip = ArxMixerStripState(-6f)
        val pad = ArxPadState()
        show {
            ArxPage {
                ArxMixerStrip(label = "Drums", length = 110.dp, onPan = { }, state = strip)
                ArxPad("Head", size = 120.dp, state = pad)
            }
        }
        for ((one, part) in listOf(rule.runOnIdle { strip.parts.last() } to "pan", pad to "y")) {
            rule.runOnIdle { stage.focus(one, 0, true) }
            val own = picture().all()
            val state = (one as? ArxPartsState) ?: strip
            rule.runOnIdle { state.setMarkedPart(part) }
            val given = picture().all()
            assertNotEquals(own, given)
            rule.runOnIdle {
                assertTrue(stage.held && stage.marksFocus)
                stage.letGo()
            }
            assertEquals(given, picture().all()) // What the stage has isn't seen meanwhile
            rule.runOnIdle {
                stage.focus(one, 0, true)
                state.setMarkedPart("")
            }
            assertEquals(own, picture().all())
        }
    }

    // --- 237: a finger that is for two values

    @Test
    fun aFingerGoesOnWithWhatIsLeft() {
        val wall = ArxColorPickerState(200, 40, 60)
        val amp = ArxEnvelopeState()
        var what by mutableStateOf(0)
        show { ArxPage { if (what == 0) ArxColorPicker(size = 300.dp, layout = ColorLayout.Square, asksSaturation = true, state = wall) else ArxEnvelope("Amp", state = amp) } }
        val middle = rule.runOnIdle { wall.stopBox(0) }.let { at(wall, it.x + it.w / 3, it.cy) }
        drag(middle, middle + Offset(30f, 30f), lifts = false)
        val before = rule.runOnIdle { wall.describe().associate { it.id.substringAfterLast('-') to it.value } }
        rule.runOnIdle { wall.disabledParts = listOf(DisabledPart("saturation")) }
        assertTrue(rule.runOnIdle { stage.held && wall.hasHand("value") && !wall.hasHand("saturation") })
        screen.performTouchInput { moveTo(middle + Offset(60f, 60f)) }
        rule.waitForIdle()
        val after = rule.runOnIdle { wall.describe().associate { it.id.substringAfterLast('-') to it.value } }
        assertEquals(before["saturation"], after["saturation"])
        assertNotEquals(before["value"], after["value"])
        // With nothing left it is lost, and takes nothing else, also once that can be changed again
        rule.runOnIdle {
            wall.disabledParts = listOf(DisabledPart("saturation"), DisabledPart("value"))
            assertFalse(stage.held || stage.isTouched(wall))
            wall.disabledParts = emptyList()
        }
        screen.performTouchInput { moveTo(middle) }
        screen.performTouchInput { up() }
        rule.waitForIdle()
        assertEquals(after, rule.runOnIdle { wall.describe().associate { it.id.substringAfterLast('-') to it.value } })
        // The end of a stage: its time, and the level that it goes to
        what = 1
        rule.waitForIdle()
        val end = rule.runOnIdle { amp.stopBox(1) }.let { at(amp, it.cx, it.cy) }
        drag(end, end + Offset(20f, 20f), lifts = false)
        val time = rule.runOnIdle { amp.stages[1].time }
        val level = rule.runOnIdle { amp.stages[2].level!! }
        rule.runOnIdle { amp.disabledParts = listOf(DisabledPart("decay")) }
        screen.performTouchInput { moveTo(end + Offset(50f, 50f)) }
        screen.performTouchInput { up() }
        rule.runOnIdle {
            assertEquals(time, amp.stages[1].time)
            assertTrue(amp.stages[2].level!! < level)
            assertEquals(2, stage.focusedStop) // The sustain has the dial now
        }
    }

    // One that is held when it goes dim wasn't pressed, also if it can be pressed again by the time that the finger lifts
    @Test
    fun aPadThatLetGoIsntPressed() {
        val kick = ArxCellState()
        val told = mutableListOf<Any>()
        show { ArxPage { ArxCell("Kick", momentary = true, state = kick, onHold = { told += it }, onPress = { told += "pressed" }) } }
        val middle = at(kick, kick.wide / 2, kick.tall / 2)
        screen.performTouchInput { down(middle) }
        rule.runOnIdle {
            kick.disabledParts = listOf(DisabledPart("on"))
            kick.disabledParts = emptyList()
        }
        screen.performTouchInput { up() }
        rule.waitForIdle()
        assertEquals(listOf<Any>(true, false), told)
        rule.runOnIdle {
            stage.turnTo(kick)
            stage.pressDown()
            kick.disabledParts = listOf(DisabledPart("on"))
            kick.disabledParts = emptyList()
            stage.pressUp()
        }
        assertEquals(listOf<Any>(true, false, true, false), told)
    }

    // --- 246, 257: the middle of a ring

    @Test
    fun aNameInARingIsWholeOrNotThere() {
        var name by mutableStateOf("")
        var size by mutableStateOf(420)
        var saturation by mutableStateOf(-1)
        var empty by mutableStateOf(false)
        val wall = ArxColorPickerState()
        show(DialKind.None) { ArxColorPicker(30, 50, label = name, size = size.dp, saturation = saturation, emptyMiddle = empty, state = wall) }
        fun look(label: String, bare: Boolean = false): List<Int> {
            name = label
            empty = bare
            return picture().all()
        }
        for (some in Skins.all) for (rich in listOf(-1, 80)) for (wide in 420 downTo 120 step 60) {
            skin = some
            size = wide
            saturation = rich
            val what = "${some.id}, $rich, $wide"
            val none = look("")
            val long = look("A name that has no room in any of these rings, however large")
            assertEquals(what, long, look("Donaudampfschifffahrtsgesellschaft"))
            if (!some.oneBit) assertEquals(what, none, long) // Where the colour is in words, too, those have all of the room then
            val bare = look("Sofa", bare = true)
            assertEquals(what, bare, look("", bare = true))
            if (some.oneBit) {
                if (rich < 0 || wide > 300) assertNotEquals(what, long, bare) // Without a name there is the number, or the colour in words
            } else {
                assertEquals(what, none, bare)
                if (wide > 300) assertTrue(what, look("Sofa") != none && look("Living room") != none)
            }
        }
    }

    // While the dial holds a part nothing of that is written there either
    @Test
    fun anEmptyMiddleStaysEmpty() {
        val wall = ArxColorPickerState(30, 50, 80)
        show { Frame(Modifier.size(300.dp).background(Color.Black)) { ArxColorPicker(label = "Wall", size = 300.dp, asksSaturation = true, emptyMiddle = true, state = wall) } }
        fun middle(): List<Int> = at(wall, 150f, 150f).let { (x, y) -> picture().run { (-20..20).map { getPixel((x + it).toInt(), y.toInt()) } } }
        val before = middle()
        rule.runOnIdle { stage.focus(wall, 0, true) }
        assertEquals(before, middle())
        assertEquals(1, before.toSet().size)
        assertEquals(255, Pixel.alpha(before[0]))
    }

    // --- 258: who writes a value

    @Test
    fun whoeverWritesAValueDoesSo() {
        val words = WordsFor(0f to "one", 1f to "other")
        val table = ShownAs.table.getValue("together").jsonObject
        fun writes(name: String, part: String) = table.getValue(name).jsonObject.getValue("parts").jsonObject.getValue(part).jsonObject.getValue("writes").toString() == "true"
        val amp = ArxEnvelopeState(listOf("attack", "release").map { EnvelopeStage(it, place = 0f, level = 0.5f) })
        val band = ArxRangeSliderState(0f, 1f)
        val strip = ArxMixerStripState(0f)
        val player = ArxTransportState(tempo = 0f)
        show(DialKind.None) {
            ArxPage {
                ArxEnvelope("Amp", state = amp)
                ArxRangeSlider("Band", state = band, max = 1f)
                ArxMixerStrip(label = "Drums", length = 60.dp, min = 0f, max = 1f, levelSteps = 1, state = strip)
                ArxTransport(slowest = 0f, onTempo = { }, state = player)
            }
        }
        // With another text for the same value something else is on the screen
        fun check(name: String, part: String, one: ArxPartsState, say: (((Float) -> String)?) -> Unit) {
            assertTrue(writes(name, part))
            rule.runOnIdle {
                generateSequence(one as Component) { it.parent }.forEach { it.reveal(one, 0) }
                one.setMarkedPart(part)
                say(words)
            }
            val before = picture().all()
            rule.runOnIdle { say(WordsFor(0f to "two", 1f to "three")) }
            assertNotEquals("$name.$part", before, picture().all())
            rule.runOnIdle { one.setMarkedPart("") }
        }
        check("envelope", "attack", amp) { amp.setTimeSays("attack", it) }
        check("envelope", "release", amp) { amp.setTimeSays("release", it) }
        check("range_slider", "low", band) { band.lowSays = it }
        check("range_slider", "high", band) { band.highSays = it }
        check("mixer_strip", "level", strip) { strip.levelSays = it }
        check("transport", "tempo", player) { player.tempoSays = it }
        assertFalse(writes("mixer_strip", "pan"))
    }
}
