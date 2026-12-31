package net.arxenal

import android.graphics.Bitmap
import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.click
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performMouseInput
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.dp
import kotlin.math.abs
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonObject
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

/** The decisions 189 to 216, where it takes a screen, a finger or a screen reader. What the catalogue has as a case isn't here again. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w500dp-h500dp-mdpi")
class ThirteenthRoundScreenTest {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    private var stage = Stage()
    private val screen get() = rule.onNodeWithTag("screen")
    private val told = mutableListOf<Any?>()

    private fun show(dial: DialKind? = null, round: Boolean = false, content: @Composable () -> Unit) {
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) {
                ArxStage(stage = stage, round = round, animate = false, systemKeyboard = false, dial = dial, content = content)
            }
        }
        rule.waitForIdle()
    }

    private fun picture(): Bitmap = screen.captureToImage().asAndroidBitmap()

    private fun Bitmap.all(): List<Int> = IntArray(width * height).also { getPixels(it, 0, width, 0, 0, width, height) }.asList()

    // A place of a component on the screen
    private fun at(one: Component, x: Float, y: Float): Offset = rule.runOnIdle { stage.locate!!(one, Offset(x, y))!! }

    private fun middle(one: Component, stop: Int = 0): Offset = rule.runOnIdle { one.stopBox(stop) }.let { at(one, it.cx, it.cy) }

    private fun down(at: Offset) = screen.performTouchInput { down(at) }

    private fun moveTo(at: Offset) = screen.performTouchInput { moveTo(at) }.also { rule.waitForIdle() }

    private fun up() = screen.performTouchInput { up() }.also { rule.waitForIdle() }

    // From there so far, in five steps, with the finger still down
    private fun drag(from: Offset, dx: Float, dy: Float) {
        down(from)
        for (i in 1..5) moveTo(from + Offset(dx, dy) * (i / 5f))
    }

    private fun json(text: String): JsonObject = Json.parseToJsonElement(text).jsonObject

    // --- 203, 204: a hand that is ahead of the app

    // What others see of it, as a text
    private fun Component.seen(): String = describe().joinToString("|") { one ->
        when (one.kind) {
            Kind.Range -> if (one.unknown) "?" else "%.3f".format(one.value)
            Kind.Toggle -> "${one.on}"
            else -> one.label + one.items.joinToString { it.id + if (it.chosen) "*" else "" } + one.focused.takeIf { this is ChartState<*> }
        }
    }

    private class Dragged(val data: String, val dx: Float, val dy: Float, val atTheEnd: Boolean = false, val from: (Component) -> Pair<Float, Float>)

    private fun stop(stop: Int): (Component) -> Pair<Float, Float> = { one -> one.stopBox(stop).let { it.cx to it.cy } }

    private fun spot(x: Float, y: Float): (Component) -> Pair<Float, Float> = { x to y }

    private fun low(x: Float): (Component) -> Pair<Float, Float> = { x to it.tall - 24 }

    // Everything that can be dragged
    private val all = listOf(
        Dragged(""""component": "slider", "label": "A", "value": 20""", 120f, 0f, from = low(90f)),
        Dragged(""""component": "fader", "label": "A", "value": 20""", 0f, -60f, from = stop(0)),
        Dragged(""""component": "dial", "label": "A", "value": 50, "size": 200""", 60f, 40f, from = spot(100f, 14f)),
        Dragged(""""component": "dial", "label": "A", "value": 50, "size": 200, "endless": true""", 60f, 60f, from = spot(100f, 40f)),
        Dragged(""""component": "range_slider", "label": "A"""", 60f, 0f, from = low(100f)),
        Dragged(""""component": "pad", "label": "A", "size": 200""", 40f, 40f, from = stop(0)),
        Dragged(""""component": "xy_field", "targets": [{"id": "a", "value": 50}, {"id": "b", "value": 50}], "can_choose": false, "size": 200""", 40f, 40f, from = stop(0)),
        Dragged(""""component": "envelope", "label": "A"""", 30f, 30f, from = stop(1)),
        Dragged(""""component": "envelope", "label": "A", "stages": [{"id": "attack", "level": 0.8, "place": 0.5}, {"id": "release", "time": 100, "level": 0}]""", 30f, 30f, from = stop(0)),
        Dragged(""""component": "waveform", "label": "A", "shape": "sine", "start": 20""", 90f, 0f, from = stop(0)),
        Dragged(""""component": "xyz_surface", "mode": "faders", "faders": [{"id": "a", "value": 0.5}, {"id": "b"}], "height": 200""", 0f, 50f, from = stop(0)),
        Dragged(""""component": "alpha_slider", "label": "A", "value": 40""", 100f, 0f, from = low(140f)),
        Dragged(""""component": "channels", "label": "A", "value": "#406080"""", 60f, 0f, from = stop(1)),
        Dragged(""""component": "channels", "label": "A", "value": "#406080", "space": "hsl"""", 60f, 0f, from = stop(2)),
        Dragged(""""component": "color_picker", "hue": 0, "size": 300""", 70f, 30f, from = spot(150f, 32f)),
        Dragged(""""component": "color_picker", "hue": 200, "size": 300, "saturation": 60, "layout": "square"""", 40f, 30f, from = spot(130f, 100f)),
        Dragged(""""component": "time_picker", "hour": 7, "minute": 30""", 0f, -80f, atTheEnd = true, from = spot(30f, 90f)),
        Dragged(""""component": "wheel", "label": "A", "items": ["a", "b", "c", "d", "e"], "chosen": 1""", 0f, -80f, atTheEnd = true, from = stop(0)),
        Dragged(""""component": "gradient_field", "label": "A", "value": "#000000 20%, #ffffff 90%"""", 80f, 0f, from = stop(0)),
        Dragged(""""component": "reorder_list", "items": [{"id": "a", "label": "A"}, {"id": "b", "label": "B"}, {"id": "c", "label": "C"}]""", 0f, 100f, from = { it.stopBox(0).run { right - 20 to cy } }),
        Dragged(""""component": "piano_roll", "label": "A", "notes": [{"id": "a", "note": 50, "at": 1, "length": 1}, {"id": "b", "note": 55, "at": 3, "length": 1}]""", 90f, 0f, from = stop(0)),
        Dragged(""""component": "line_chart", "label": "A", "points": [{"id": "a", "value": 1}, {"id": "b", "value": 3}, {"id": "c", "value": 2}, {"id": "d", "value": 5}], "point": 3""", -200f, 0f, from = spot(320f, 80f)),
    )

    private var now by mutableStateOf<Pair<Int, Boolean>?>(null)

    // One after the other, each on a stage of its own
    private fun showAll() = rule.setContent {
        val (index, keeps) = now ?: return@setContent
        key(index, keeps) {
            stage = remember { Stage() }
            val data = remember {
                val call = if ("xyz_surface" in all[index].data) "on_fader" else "on_change"
                Blueprint.of(json("""{${all[index].data}, "$call": true}"""))
            }
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) {
                ArxStage(stage = stage, round = false, animate = false, systemKeyboard = false) {
                    ArxPage { ArxFromData(data, keepsChanges = keeps, onEvent = { told += it }) }
                }
            }
        }
    }

    private fun the(index: Int, keeps: Boolean): Component {
        rule.runOnIdle {
            told.clear()
            now = index to keeps
        }
        rule.waitForIdle()
        return rule.runOnIdle { stage.inOrder(false).first { it !is ArxPageState } }
    }

    @Suppress("UNCHECKED_CAST")
    private fun Component.saysAgain() = rule.runOnIdle { (this as ComponentState<Any>).assign(options, false) }.also { rule.waitForIdle() }

    @Test
    fun whatIsDraggedGoesByTheFinger() {
        val wrong = mutableListOf<String>()
        showAll()
        all.forEachIndexed { i, each ->
            for (goesOn in listOf(false, true)) {
                now = null
                val one = the(i, keeps = true)
                val before = rule.runOnIdle { one.seen() }
                val start = rule.runOnIdle { each.from(one) }.let { (x, y) -> at(one, x, y) }
                drag(start, each.dx, each.dy)
                val dragged = rule.runOnIdle { one.seen() }
                fun check(so: Boolean, what: String) {
                    if (!so) wrong += "${each.data.take(60)}, $goesOn, $what: $before, then $dragged, and now ${rule.runOnIdle { one.seen() }}"
                }
                fun seen() = rule.runOnIdle { one.seen() }
                check(if (each.atTheEnd) told.isEmpty() && dragged == before else told.isNotEmpty() && dragged != before, "a finger moves it")
                one.saysAgain()
                check(seen() == dragged, "the app is late")
                val heard = told.size
                if (goesOn) moveTo(start + Offset(each.dx, each.dy) * 1.3f) // It says more after that, so what the app said is old
                up()
                if (each.atTheEnd || goesOn && told.size != heard) check(seen() != before, "what the finger said last is so") else check(seen() == before, "what the app said counts once the finger is up")
                one.saysAgain()
                check(seen() == before, "and it is the app's again")
            }
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    // An app that has the value itself and never agrees
    @Test
    fun oneThatSaysNothingDidntAgree() {
        val wrong = mutableListOf<String>()
        showAll()
        all.forEachIndexed { i, each ->
            val one = the(i, keeps = false)
            val before = rule.runOnIdle { one.seen() }
            val start = rule.runOnIdle { each.from(one) }.let { (x, y) -> at(one, x, y) }
            drag(start, each.dx, each.dy)
            val dragged = rule.runOnIdle { one.seen() }
            up()
            val after = rule.runOnIdle { one.seen() }
            if (!each.atTheEnd && dragged == before || after != before) wrong += "${each.data.take(60)}: $before, then $dragged, and after it $after"
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    // One colour is the value of all parts, and what an app was told a moment ago says nothing new of the others
    @Test
    fun aColourThatComesBackLateMovesNothingElse() {
        val lamp = ArxChannelsState("#406080")
        val wall = ArxColorPickerState(200, 40, 60)
        val said = mutableListOf<String>()
        show {
            ArxPage {
                ArxChannels("Lamp", space = ColorSpace.Hsl, state = lamp, onChange = { text, _ -> said += text })
                ArxColorPicker(size = 260.dp, asksSaturation = true, layout = ColorLayout.Square, state = wall) { _, hue, saturation, light, _ -> told.add(listOf(hue, saturation, light)) }
            }
        }
        val others = rule.runOnIdle { listOf(lamp.channel(1), lamp.channel(2)) }
        drag(middle(lamp, 0), 60f, 0f)
        val hue = rule.runOnIdle { lamp.channel(0) }
        for (text in said) rule.runOnIdle { lamp.setValue(text) }
        assertEquals(listOf(hue) + others, rule.runOnIdle { (0..2).map(lamp::channel) })
        up()
        rule.runOnIdle { lamp.setValue(said.last()) }
        assertEquals(listOf(hue) + others, rule.runOnIdle { (0..2).map(lamp::channel) })
        assertTrue(said.size > 2)
        rule.waitForIdle()
        assertEquals(200, rule.runOnIdle { wall.hue })
    }

    // The amount of a pad that is held down and turned goes by the hand, whatever that is, and only from the first step on
    @Test
    fun anAmountInTheHand() {
        val cell = ArxCellState(amount = 0.2f)
        show { ArxPage { ArxCell("Echo", state = cell, onAmount = { told += it }) } }
        rule.runOnIdle {
            stage.turnTo(cell)
            stage.pressDown()
            cell.set(false, 0.3f)
            assertEquals(0.3f, cell.amount, 1e-4f) // It has moved nothing yet
            repeat(5) {
                stage.turn(1)
                cell.set(false, 0.2f)
            }
            assertEquals(5, told.size)
            assertEquals(0.55f, cell.amount, 1e-4f)
            stage.pressUp()
            assertEquals(0.2f, cell.amount, 1e-4f) // The last that the app said, after it had heard of all
        }
    }

    // --- A control that goes while a finger is on it

    @Test
    fun oneThatIsTakenAwayUnderAFingerIsLost() {
        var what by mutableStateOf(0)
        var springs by mutableStateOf(false)
        val fader = ArxFaderState(20f)
        val dial = ArxDialState(50f)
        val pads = ArxXyzSurfaceState()
        val ends = mutableListOf<Int>()
        show {
            ArxPage {
                when (what) {
                    0 -> ArxFader("Heat", sprung = springs, defaultValue = 0f, state = fader, onChange = { told += it })
                    1 -> ArxDial("Heat", size = 200.dp, state = dial, onChange = { told += it })
                    2 -> ArxXyzSurface(label = "Pads", mode = SurfaceMode.Free, height = 200.dp, state = pads, onEnd = { ends += it.finger })
                    else -> ArxText("Gone")
                }
            }
        }
        // An app puts a dial in place of a fader, while a finger has that
        drag(middle(fader), 0f, -60f)
        assertTrue(rule.runOnIdle { fader.value > 20 && stage.held && fader.touched })
        val before = told.toList()
        rule.runOnIdle { fader.setValue(3f) } // Which waits
        rule.runOnIdle { what = 1 }
        rule.waitForIdle()
        rule.runOnIdle {
            assertFalse(stage.held)
            assertFalse(stage.isTouched(fader))
            assertFalse(fader.touched || fader.hasHand() || fader.pressed)
            assertEquals(3f, fader.value, 0f) // The state is the app's, and has what that said last
        }
        assertEquals(before, told) // What is gone tells nobody
        // The finger goes on, and is nobody's
        moveTo(middle(dial))
        up()
        assertEquals(before, told)
        assertEquals(50f, rule.runOnIdle { dial.value }, 0f)
        // The next one is for what is there
        drag(at(dial, 100f, 14f), 60f, 40f)
        assertTrue(told.size > before.size)
        up()
        // One that is sprung has gone back, and that is told to nobody either
        springs = true
        rule.runOnIdle { what = 0 }
        rule.waitForIdle()
        drag(middle(fader), 0f, -60f)
        val last = told.toList()
        rule.runOnIdle { what = 2 }
        rule.waitForIdle()
        up()
        assertEquals(last, told)
        assertEquals(0f, rule.runOnIdle { fader.value }, 0f)
        // The end of a touch is owed to an app, and comes once
        down(middle2(pads))
        moveTo(middle2(pads) + Offset(5f, 5f))
        assertEquals(1, rule.runOnIdle { pads.touches.size })
        rule.runOnIdle { what = 3 }
        rule.waitForIdle()
        assertEquals(1, ends.size)
        up()
        assertEquals(1, ends.size)
        assertEquals(null, rule.runOnIdle { stage.focused })
    }

    private fun middle2(one: Component) = at(one, one.wide / 2, one.tall / 2)

    // Each of all that can be dragged, taken away as a finger has it
    @Test
    fun nothingBreaksWhereItIsTakenAway() {
        showAll()
        all.forEachIndexed { i, each ->
            val one = the(i, keeps = i % 2 == 0)
            val before = stage
            val start = rule.runOnIdle { each.from(one) }.let { (x, y) -> at(one, x, y) }
            drag(start, each.dx, each.dy)
            one.saysAgain()
            the((i + 1) % all.size, keeps = true)
            up()
            rule.runOnIdle {
                assertTrue(each.data, one.isGone && !before.held && !before.isTouched(one) && !one.touched && !stage.held)
                assertEquals(each.data, emptyList<Any?>(), told)
            }
        }
    }

    // --- 198, 199: one part can't be changed

    @Test
    fun aFingerLeavesWhatIsDim() {
        val band = ArxRangeSliderState()
        val lamp = ArxChannelsState("#808080")
        val head = ArxPadState()
        val field = ArxXyFieldState()
        val clock = ArxTimePickerState(7, 30)
        val amp = ArxEnvelopeState()
        var part by mutableStateOf("x")
        var first by mutableStateOf(true)
        show {
            ArxPage {
                if (first) {
                    ArxRangeSlider("Band", state = band, disabledParts = listOf(DisabledPart("low")))
                    ArxChannels("Lamp", state = lamp, disabledParts = listOf(DisabledPart("green", "Broken")))
                    ArxTimePicker(state = clock, disabledParts = listOf(DisabledPart("hour")))
                } else {
                    ArxPad("Head", size = 100.dp, state = head, disabledParts = listOf(DisabledPart(part)))
                    ArxXyField(listOf(XyTarget("x", value = 50f), XyTarget("y", value = 50f)), field, canChoose = false, size = 90.dp, disabledParts = listOf(DisabledPart(part)))
                    ArxEnvelope("Amp", state = amp, disabledParts = listOf(DisabledPart("attack"), DisabledPart("sustain")))
                }
            }
        }
        fun pull(one: Component, x: Float, y: Float, dx: Float, dy: Float) {
            drag(at(one, x, y), dx, dy)
            up()
        }
        pull(band, 95f, band.tall - 24, 60f, 0f) // There is only one that it can be for
        assertTrue(rule.runOnIdle { band.low == 25f && band.high < 75 })
        lamp.stopBox(1).let { pull(lamp, it.cx, it.cy, 50f, 0f) }
        screen.performTouchInput { click(middle(lamp, 1)) }
        assertEquals("#808080", rule.runOnIdle { lamp.value })
        lamp.stopBox(0).let { pull(lamp, it.cx, it.cy, 50f, 0f) }
        assertTrue(rule.runOnIdle { lamp.value != "#808080" && lamp.value.endsWith("8080") })
        pull(clock, 30f, 60f, 0f, -80f)
        assertEquals(7 to 30, rule.runOnIdle { clock.hour to clock.minute })
        pull(clock, clock.wide - 30, 60f, 0f, -80f)
        assertTrue(rule.runOnIdle { clock.hour == 7 && clock.minute != 30 })
        first = false
        rule.waitForIdle()
        for (dim in listOf("x", "y")) {
            part = dim
            rule.runOnIdle {
                head.set(0f, 0f)
                field.set("x", 50f)
                field.set("y", 50f)
            }
            for ((one, high) in listOf(head to 100f, field to 90f)) pull(one, one.wide / 2, one.tall - high / 2, 25f, -20f)
            rule.runOnIdle {
                assertEquals(dim, if (dim == "x") 0f else 50f, if (dim == "x") head.x else field.value("y"))
                assertTrue(dim, if (dim == "x") head.y > 10 else head.x > 10)
                assertTrue(dim, field.value(dim) == 50f && field.value(if (dim == "x") "y" else "x")!! > 55)
            }
        }
        amp.stopBox(0).let { pull(amp, it.cx, it.cy, 30f, 0f) }
        rule.runOnIdle { assertEquals(10f, amp.stages[0].time) }
        amp.stopBox(1).let { pull(amp, it.cx, it.cy, 30f, 30f) } // It ends at the sustain, and only its time can go
        rule.runOnIdle {
            assertTrue(amp.stages[1].time!! > 200)
            assertEquals(0.7f, amp.stages[2].level)
        }
    }

    @Test
    fun onlyThatPartLooksDim() {
        val band = ArxRangeSliderState()
        var skin by mutableStateOf(Skins.graphite)
        var dim by mutableStateOf(false)
        var enabled by mutableStateOf(true)
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) {
                ArxStage(stage = stage, skin = skin, round = false, animate = false) {
                    ArxPage { ArxRangeSlider("Band", enabled = enabled, state = band, disabledParts = if (dim) listOf(DisabledPart("low")) else emptyList()) }
                }
            }
        }
        for (each in Skins.all) {
            skin = each
            dim = false
            enabled = true
            rule.waitForIdle()
            val before = picture().all()
            dim = true
            rule.waitForIdle()
            val now = picture().all()
            val other = before.indices.filter { before[it] != now[it] }
            assertTrue("${each.id}: ${other.size}", other.size > 30 && other.all { it % 466 < 233 }) // Only that one
            enabled = false
            rule.waitForIdle()
            val all = picture().all()
            dim = false
            rule.waitForIdle()
            assertEquals(each.id, picture().all(), all) // Not dim twice
        }
    }

    // A thin line as well, whichever way it goes
    @Test
    fun aWayThatIsDimLooksSoInEverySkin() {
        var skin by mutableStateOf(Skins.graphite)
        var dim by mutableStateOf("")
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) {
                ArxStage(stage = stage, skin = skin, round = false, animate = false) { ArxPage { ArxPad("Head", disabledParts = listOf(DisabledPart(dim)), state = remember { ArxPadState() }) } }
            }
        }
        for (each in Skins.all) {
            skin = each
            val looks = listOf("", "x", "y").map {
                dim = it
                rule.waitForIdle()
                picture().all()
            }
            assertEquals(each.id, 3, looks.toSet().size)
        }
    }

    // --- 190, 198: who hears it

    private fun heard(label: String) = rule.onNodeWithContentDescription(label).fetchSemanticsNode().config

    @Test
    fun whoHearsItIsToldThatThereAreNoWords() {
        val slider = ArxSliderState(50f)
        show {
            ArxPage {
                ArxSlider("Cutoff", says = WordsFor(50f to "5 ms"), onlySays = true, state = slider)
                ArxRangeSlider("Band", lowSays = WordsFor(), disabledParts = listOf(DisabledPart("high", "Fixed")))
                ArxTransport(playing = false, tempo = 60f, tempoSays = WordsFor(), onTempo = { })
            }
        }
        fun state(label: String) = heard(label).getOrNull(SemanticsProperties.StateDescription)
        assertEquals("5 ms", state("Cutoff"))
        rule.runOnIdle { slider.setValue(51f) }
        rule.waitForIdle()
        // It has the words of the state, so that the system says no percentage. It can be moved all the same
        assertEquals("not known", state("Cutoff"))
        assertEquals(51f, heard("Cutoff").getOrNull(SemanticsProperties.ProgressBarRangeInfo)!!.current, 0f)
        assertEquals("Cutoff: not known", rule.runOnIdle { slider.reads })
        assertEquals("not known", state("Band from"))
        // The reason of one that can't be changed is said
        assertEquals("75, Fixed", state("Band to"))
        assertTrue(SemanticsProperties.Disabled in heard("Band to"))
        assertFalse(SemanticsProperties.Disabled in heard("Band from"))
        assertEquals("not known", state("Tempo"))
    }

    // --- 201, 202, 211: no mark

    // What a component draws itself while it is held isn't there either: after a drag it looks as it would if nobody had touched it
    @Test
    fun nothingShowsWithoutADial() {
        var data by mutableStateOf<JsonObject?>(null)
        var kind by mutableStateOf<DialKind?>(null)
        rule.setContent {
            val one = data ?: return@setContent
            key(one, kind) {
                stage = remember { Stage() }
                Frame(Modifier.requiredSize(466.dp).testTag("screen")) {
                    ArxStage(stage = stage, round = false, animate = false, systemKeyboard = false, dial = kind) { ArxPage { ArxFromData(remember { Blueprint.of(one) }, keepsChanges = true) } }
                }
            }
        }
        val wrong = mutableListOf<String>()
        val more = listOf(""""component": "number", "label": "A", "value": 40""", """"component": "rating", "label": "A", "value": 2""", """"component": "cell", "label": "A"""", """"component": "card_hand", "cards": [{"id": "a", "card": "7H"}], "on_play": true""")
        for (each in all.map { it.data } + more) {
            for (kinds in listOf(DialKind.None, null)) {
                kind = kinds
                data = json("{$each}")
                rule.waitForIdle()
                val before = picture().all()
                rule.runOnIdle {
                    val one = stage.inOrder(false).first { it !is ArxPageState }
                    val stop = (0 until one.stops).firstOrNull() ?: 0
                    stage.focus(one, stop, true)
                    assertTrue(each, stage.showsFocus)
                    assertEquals(each, kinds == null, stage.marksFocus || one.marksFocus && stage.dial == null)
                }
                rule.waitForIdle()
                val after = picture().all()
                if (kinds == DialKind.None && before != after && "gradient_field" !in each) wrong += "$each shows something"
                if (kinds == null && before == after) wrong += "$each shows nothing with a dial"
            }
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    // What letters go into shows that it has the focus in any case, and its keys keep it
    @Test
    fun aFieldShowsThatItHasTheFocus() {
        val name = ArxIpv4FieldState("192.168.1.10")
        show(dial = DialKind.None) { ArxPage { ArxIpv4Field("Name", state = name) } }
        val before = picture().all()
        rule.runOnIdle { stage.focus(name, 0, true) }
        rule.waitForIdle()
        assertTrue(rule.runOnIdle { stage.marksFocus })
        assertNotEquals(before, picture().all())
        rule.runOnIdle { // The first back only lets go of what somebody sees
            assertTrue(stage.canGoBack)
            assertTrue(stage.back())
        }
    }

    // Nobody sees that something was touched before, so whoever goes to the side over it may want to scroll
    @Test
    fun aMoveToTheSideOverWhatWasTouchedIsNoDragWithoutADial() {
        var dial by mutableStateOf<DialKind?>(null)
        val wheel = ArxWheelState(1)
        val fader = ArxFaderState(50f)
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) {
                ArxStage(stage = stage, round = false, animate = false, dial = dial) {
                    ArxPage {
                        ArxWheel(listOf("a", "b", "c", "d", "e"), label = "A", state = wheel)
                        ArxFader("B", state = fader, width = Width.Fill, length = 120.dp)
                    }
                }
            }
        }
        for (kind in listOf(null, DialKind.None)) {
            dial = kind
            rule.waitForIdle()
            rule.runOnIdle {
                stage.focus(fader, 0, true)
                fader.setValue(50f)
            }
            val way = rule.runOnIdle { fader.stopBox(0) }
            drag(at(fader, 20f, way.bottom - 20), 0f, -60f) // Beside its cap, straight up
            val moved = rule.runOnIdle { fader.value } != 50f
            up()
            assertEquals("$kind", kind == null, moved)
            rule.runOnIdle { stage.focus(wheel, 0, true) }
            drag(middle(wheel), 60f, -20f)
            assertEquals("$kind", kind == null, rule.runOnIdle { wheel.hasHand() })
            up()
        }
    }

    @Test
    fun aDragWithAMouseLeavesNoMarkAndAClickDoes() {
        val heat = ArxSliderState(20f)
        show { ArxPage { ArxSlider("Heat", state = heat) } }
        val from = at(heat, 90f, heat.tall - 24)
        screen.performMouseInput {
            moveTo(from)
            press()
            for (i in 1..5) moveTo(from + Offset(20f * i, 0f))
            release()
        }
        rule.waitForIdle()
        rule.runOnIdle {
            assertTrue(stage.held && stage.showsFocus && !stage.marksFocus)
            stage.turn(1)
            assertTrue(stage.marksFocus) // Whoever turns sees where that goes on
        }
        screen.performMouseInput {
            moveTo(from)
            press()
            for (i in 1..5) moveTo(from + Offset(10f * i, 0f))
            release()
        }
        rule.waitForIdle()
        assertFalse(rule.runOnIdle { stage.marksFocus })
        screen.performMouseInput { click(from) }
        rule.waitForIdle()
        assertTrue(rule.runOnIdle { stage.marksFocus })
        // And a finger leaves one, as ever
        drag(from, 60f, 0f)
        up()
        assertTrue(rule.runOnIdle { stage.marksFocus })
    }

    // --- 210: a part of a page

    @Test
    fun aLowPartOfAPageIsNoTinyScreen() {
        val heat = ArxSliderState(20f)
        rule.setContent {
            Frame(Modifier.width(390.dp).height(80.dp).testTag("screen")) { ArxStage(stage = stage, partOfPage = true, round = true, animate = false) { ArxSlider("Heat", state = heat) } }
        }
        rule.waitForIdle()
        rule.runOnIdle {
            val sizes = stage.metrics
            assertFalse(sizes.tiny || sizes.round)
            assertEquals(390f to 80f, sizes.wide to sizes.high)
            assertEquals(Metrics(500.dp, 500.dp).thumb, sizes.thumb, 0.01f) // As on the screen that it is on
        }
    }

    // --- 212: the mark is never cut off

    @Test
    fun theMarkOfTheDialIsWholeAtAnEdge() {
        val wide = ArxButtonState()
        var skin by mutableStateOf(Skins.graphite)
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) { ArxStage(stage = stage, skin = skin, round = false, animate = false) { ArxButton("Go", variant = Variant.Soft, width = Width.of(466.dp), state = wide) } }
        }
        for (each in Skins.all.filter { it.states.focus == FocusMark.Ring }) {
            skin = each
            rule.waitForIdle()
            val high = wide.tall.toInt()
            rule.runOnIdle { stage.turnTo(wide) }
            rule.waitForIdle()
            val now = picture()
            val color = each.colors.focus.toArgb()
            fun row(y: Int) = (0 until 466).count { now.getPixel(it, y) == color }
            fun column(x: Int) = (0 until high).count { now.getPixel(x, it) == color }
            val top = (0 until 12).maxOf(::row)
            val bottom = (high - 12 until high).maxOf(::row)
            assertTrue("${each.id}: $top, $bottom", top > 300 && abs(top - bottom) < 8)
            val left = (0 until 12).maxOf(::column)
            val right = (454 until 466).maxOf(::column)
            assertTrue("${each.id}: $left, $right", left > 5 && abs(left - right) < 4)
        }
    }

    // --- 213, 214

    @Test
    fun theHandleOfAHueLiesInsideWithItsMark() {
        val lamp = ArxColorPickerState(0)
        show { ArxPage(centered = true) { ArxColorPicker(size = 300.dp, state = lamp) } }
        // The pixels right above it, with the handle there and elsewhere
        fun top(hue: Int): List<Int> {
            rule.runOnIdle {
                lamp.set(hue, 50)
                stage.focus(lamp, 0, true)
            }
            rule.waitForIdle()
            val from = at(lamp, 0f, 0f)
            val now = picture()
            return (100 until 200).flatMap { x -> (-2..-1).map { y -> now.getPixel((from.x + x).toInt(), (from.y + y).toInt()) } }
        }
        assertEquals(top(180), top(0))
    }

    @Test
    fun aTimePickerIsAsWideAsItsWheels() {
        val clock = ArxTimePickerState(7, 30)
        show { ArxPage { ArxTimePicker(state = clock) } }
        val left = at(clock, 0f, 0f).x
        assertTrue("${clock.wide}", clock.wide < 260)
        assertEquals(466f, 2 * left + clock.wide, 2f) // And the page puts it in the middle
    }

    // --- 205

    @Test
    fun aCardWithoutACodeHasABack() {
        val hand = ArxCardHandState()
        var cards by mutableStateOf(listOf(HandCard("a", "", faceUp = false)))
        var skin by mutableStateOf(Skins.graphite)
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) { ArxStage(stage = stage, skin = skin, round = false, animate = false) { ArxPage { ArxCardHand(cards, state = hand) } } }
        }
        for (each in Skins.all) {
            skin = each
            fun look(card: String, up: Boolean): List<Int> {
                cards = listOf(HandCard("a", card, up))
                rule.waitForIdle()
                return picture().all()
            }
            val back = look("QH", false)
            assertEquals(each.id, back, look("", false))
            assertNotEquals(each.id, back, look("ZZ", false)) // Nothing has this code, so it is a place
            assertEquals(each.id, look("", true), look("ZZ", true))
        }
    }

    // --- 202

    private var heat by mutableFloatStateOf(0f)

    @Test
    fun aSheetClosesInOneGoWithoutADial() {
        var open by mutableStateOf(false)
        val level = ArxSliderState(20f)
        show(dial = DialKind.None) {
            ArxPage { ArxSlider("Heat", heat) { heat = it } }
            if (open) ArxSheet("More", onClosed = { open = false }) { ArxSlider("Level", state = level) }
        }
        open = true
        rule.waitForIdle()
        drag(at(level, 60f, level.tall - 24), 80f, 0f)
        up()
        rule.runOnIdle {
            assertTrue(stage.held)
            assertTrue(stage.back())
            assertTrue(stage.floating.isEmpty())
            assertFalse(stage.canGoBack)
        }
    }
}
