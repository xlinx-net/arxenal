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
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.dp
import net.arxenal.math.TakesHold
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** The decisions 140 to 153, where it takes a screen, a finger or a screen reader. Charts are looked at by the pixels that are there. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w500dp-h500dp-mdpi")
class EleventhRoundScreenTest {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    private val stage = Stage()
    private val screen get() = rule.onNodeWithTag("screen")
    private val told = mutableListOf<Any?>()

    private fun show(animate: Boolean = false, content: @Composable () -> Unit) {
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) { ArxStage(stage = stage, round = false, animate = animate, systemKeyboard = false, content = content) }
        }
        rule.waitForIdle()
    }

    private fun picture(): Bitmap = screen.captureToImage().asAndroidBitmap()

    private fun Bitmap.all(): List<Int> = IntArray(width * height).also { getPixels(it, 0, width, 0, 0, width, height) }.asList()

    // The part of a component, in whole pixels
    private fun placeOf(one: Component, box: Box): Box = rule.runOnIdle {
        val at = stage.locate!!(one, Offset(box.x, box.y))!!
        Box(at.x, at.y, box.w, box.h)
    }

    // In which rows of a column something has this colour
    private fun Bitmap.rows(x: Float, from: Float, to: Float, color: Int): List<Int> = (from.toInt()..to.toInt()).filter { getPixel(x.toInt(), it) == color }

    // --- 140

    @Test
    fun nothingIsDrawnWhereNobodyKnewIt() {
        val line = ArxSparklineState()
        var values by mutableStateOf(listOf(5f, 5f, null, 5f, null, 5f, 9f))
        show { ArxPage { ArxSparkline(values, marked = 6, width = Width.of(300.dp), height = 100.dp, state = line) } }
        val box = placeOf(line, Box(0f, 0f, 300f, 100f))
        val color = rule.runOnIdle { line.theme.on(line.behind).marks[Tone.Primary].toArgb() }
        fun inked(share: Float) = picture().rows(box.x + 8 + (box.w - 16) * share, box.y, box.bottom - 1, color).size
        assertTrue(inked(1 / 12f) > 0) // Between the first two
        assertEquals(listOf(0, 0, 0, 0, 0), listOf(3, 4, 5, 7, 9).map { inked(it / 12f) }) // Around the holes, and over them
        assertTrue(inked(0.5f) > 0) // The one that is alone is a dot
        val bare = rule.runOnIdle { line.behind.toArgb() }
        for (none in listOf(emptyList(), listOf<Float?>(null, null))) {
            values = none
            rule.waitForIdle()
            assertTrue(picture().run { (box.y.toInt() until box.bottom.toInt()).all { y -> (box.x.toInt() until box.right.toInt()).all { x -> getPixel(x, y) == bare } } })
        }
        values = listOf(7f) // The only one that there is
        rule.waitForIdle()
        assertTrue(inked(0.5f) > 0)
    }

    @Test
    fun theAreaBelowALineEndsAtAHole() {
        val chart = ArxLineChartState()
        show {
            ArxPage {
                ArxLineChart(listOf(5f, 5f, null, 5f, 5f).map { ChartPoint(value = it) }, filled = true, min = 0f, max = 10f, height = 200.dp, state = chart)
            }
        }
        val all = placeOf(chart, Box(0f, 0f, chart.wide, chart.tall))
        val area = rule.runOnIdle { chart.theme.on(chart.behind).areas[Tone.Primary].toArgb() }
        val columns = picture().run { (all.x.toInt() until all.right.toInt()).filter { x -> (all.y.toInt() until all.bottom.toInt()).count { getPixel(x, it) == area } > 20 } }
        val gap = columns.zipWithNext { a, b -> b - a }.max()
        assertTrue("$gap of ${all.w}", gap > all.w / 3)
    }

    // --- 153

    @Test
    fun whatHardlyChangesLooksSo() {
        val line = ArxSparklineState()
        var least by mutableStateOf<Float?>(null)
        show { ArxPage { ArxSparkline(listOf(21f, 21.1f, 21f), marked = 1, leastStep = least, width = Width.of(300.dp), height = 120.dp, state = line) } }
        val box = placeOf(line, Box(0f, 0f, 300f, 120f))
        val color = rule.runOnIdle { line.theme.on(line.behind).marks[Tone.Primary].toArgb() }
        fun middle(share: Float) = picture().rows(box.x + 8 + (box.w - 16) * share, box.y, box.bottom - 1, color).average()
        assertTrue(middle(0.05f) - middle(0.42f) > 60)
        least = 0.1f
        rule.waitForIdle()
        assertEquals(box.cy.toDouble(), middle(0.05f), 9.0)
        assertTrue(middle(0.05f) - middle(0.42f) in 2.0..12.0)
    }

    // --- 142

    @Test
    fun linesCanBeToldApartWithoutTheirColours() {
        val chart = ArxLineChartState()
        val lines = listOf(8f, 6f, 4f, 2f).map { ChartSeries(values = listOf(it, it, it), tone = Tone.Primary) }
        show { ArxPage { ArxLineChart(emptyList(), series = lines, min = 0f, max = 10f, height = 260.dp, state = chart) } }
        val color = rule.runOnIdle { chart.colorOf(0).toArgb() }
        val all = placeOf(chart, Box(0f, 0f, chart.wide, chart.tall))
        val picture = picture()
        // Those rows are lines that have more of it than a piece of one in the legend. Along each, how long what is drawn is
        val rows = (all.y.toInt() until all.bottom.toInt()).filter { y -> (all.x.toInt() until all.right.toInt()).count { picture.getPixel(it, y) == color } > 60 }
        val bands = rows.fold(emptyList<List<Int>>()) { some, y -> if (some.isEmpty() || y > some.last().last() + 1) some + listOf(listOf(y)) else some.dropLast(1) + listOf(some.last() + y) }
        assertEquals("$rows", 4, bands.size)
        val runs = bands.map { band ->
            val from = all.x.toInt() + 60
            val inked = (from until from + 120).joinToString("") { if (picture.getPixel(it, band[band.size / 2]) == color) "#" else " " }
            inked.split(' ').filter(String::isNotEmpty).map(String::length)
        }
        assertEquals("$runs", 1, runs[0].size) // Without a break
        assertEquals("$runs", 4, runs.map { it.size to it.max() }.distinct().size)
        // And each has its name below
        assertEquals("line 1: 3 points, from 8 to 8, last 8. line 2: 3 points, from 6 to 6, last 6. line 3: 3 points, from 4 to 4, last 4. line 4: 3 points, from 2 to 2, last 2", chart.reads)
    }

    @Test
    fun linesWithScalesOfTheirOwnBothFillTheChart() {
        val chart = ArxLineChartState()
        var own by mutableStateOf(false)
        val lines = listOf(ChartSeries("Heat", listOf(20f, 21f), Tone.Primary), ChartSeries("Damp", listOf(400f, 800f), Tone.Success))
        show { ArxPage { ArxLineChart(emptyList(), series = lines, ownScales = own, height = 200.dp, state = chart) } }
        fun span() = rule.runOnIdle { chart.scaleOf(0) }
        val shared = picture().all()
        assertTrue(span().high >= 800)
        own = true
        rule.waitForIdle()
        assertTrue(span().high in 21f..30f)
        assertNotEquals(shared, picture().all())
    }

    // --- 143

    @Test
    fun aReadingIsATextToAScreenReader() {
        show {
            ArxPage {
                ArxCard(title = "Cellar", enabled = false) { ArxReading("Water", 3f, unit = "cm", past = listOf(2f, null, 4f)) }
                ArxReading("Water in the tank by the pier, as far as anybody knows", 482f, past = listOf(1f, 2f))
            }
        }
        val node = rule.onNodeWithContentDescription("Water: 3 cm, lately from 2 to 4 cm").fetchSemanticsNode().config
        assertEquals(listOf(null, null, null), listOf(node.getOrNull(SemanticsActions.OnClick), node.getOrNull(SemanticsActions.SetProgress), node.getOrNull(SemanticsProperties.Disabled)))
        // Its line has no room beside such a label, and is below it
        val (short, long) = rule.runOnIdle { stage.inOrder(true).filterIsInstance<ArxReadingState>().map { it.tall } }
        assertEquals(2 * short, long, 0.1f)
        assertEquals(emptyList<Any?>(), rule.runOnIdle { stage.places })
    }

    // --- 144

    @Test
    fun wordsGoByAndAreReadOutWhole() {
        val long = "Night Drive, live from the harbour on the last evening of the year"
        var now = 0L
        var animate by mutableStateOf(true)
        val words = ArxMarqueeState()
        val short = ArxMarqueeState()
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) {
                ArxStage(stage = stage, round = false, animate = animate) {
                    ArxPage {
                        ArxMarquee(long, title = true, clock = { now }, state = words)
                        ArxMarquee("The Lanterns", clock = { now }, state = short)
                    }
                }
            }
        }
        rule.waitForIdle()
        fun at(time: Long): Pair<Int, List<Int>> {
            rule.runOnIdle {
                now = time
                words.tick()
                short.tick()
            }
            rule.waitForIdle()
            rule.onNodeWithContentDescription(long).assertExists()
            return words.gone to picture().all()
        }
        assertEquals(true to false, words.isMoving to short.isMoving)
        val (none, rests) = at(1000)
        val (some, goes) = at(5000)
        assertEquals(0 to 180, none to some)
        assertNotEquals(rests, goes)
        // Nobody hears where they are
        assertEquals(emptyList<Affordance>(), rule.runOnIdle { stage.registry.list() })
        animate = false
        rule.waitForIdle()
        val still = picture().all()
        assertEquals(false to 0, words.isMoving to words.gone)
        assertNotEquals(rests, still) // Cut with dots
        assertEquals(0 to still, at(9000))
        // It has to rest first again
        animate = true
        rule.waitForIdle()
        assertEquals(0 to rests, at(9500))
    }

    @Test
    fun wordsBeginToGoByOnceTheirPlaceGetsSmaller() {
        var wide by mutableStateOf(400)
        var now = 0L
        val words = ArxMarqueeState()
        show(animate = true) { ArxPage { ArxMarquee("The Lanterns, live", clock = { now }, width = Width.of(wide.dp), state = words) } }
        assertEquals(false, words.isMoving)
        now = 60_000
        wide = 60
        rule.waitForIdle()
        assertEquals(true to 0, words.isMoving to words.gone) // They begin when they are too long, and not when they came
    }

    // --- 145, and what the app doesn't take over

    @Test
    fun aFingerThatTookTheHollowCapKeepsThat() {
        val fader = ArxFaderState(50f)
        show { ArxPage { ArxFader("Heater", state = fader, pickup = 20f, length = 200.dp, onControl = { told += "at $it" }) { told += it } } }
        fun at(share: Float) = rule.runOnIdle { fader.stopBox(0).run { stage.locate!!(fader, Offset(cx, bottom - h * share))!! } }
        val places = listOf(0.3f, 0.8f, 0.4f).map(::at)
        screen.performTouchInput {
            down(places[0])
            for (one in places.drop(1)) moveTo(one)
        }
        rule.waitForIdle()
        // It went past the value on its way, and has it from there on
        assertTrue("$told", told.isNotEmpty() && told.all { it is Float } && fader.value < 45)
        screen.performTouchInput { up() }
        rule.waitForIdle()
        assertTrue(told.all { it is Float })
    }

    // --- 148

    // The app says in one go that the card can be used again, and where the control is by now
    @Test
    fun whatTheAppSaysWhileACardCannotBeUsedChangesNothing() {
        class Now(val at: Float, val enabled: Boolean = true, val hidden: Boolean = false)
        var now by mutableStateOf(Now(40f))
        show {
            ArxPage {
                ArxCard(title = "Lamp", enabled = now.enabled, hidden = now.hidden) {
                    ArxFader("Volume", state = rememberArxFaderState(40f), pickup = now.at, takesHold = TakesHold.Jump, length = 80.dp) { told += it }
                }
            }
        }
        fun say(to: Now): Int {
            now = to
            rule.waitForIdle()
            return told.size
        }
        assertEquals(1, say(Now(45f)))
        assertEquals(1, say(Now(80f, enabled = false)))
        assertEquals(1, say(Now(60f)))
        assertEquals(2, say(Now(64f)))
        assertEquals(2, say(Now(10f, hidden = true)))
        assertEquals(2, say(Now(30f)))
        assertEquals(listOf(1 + 2, 34f), listOf(say(Now(34f)), told.last()))
    }

    @Test
    fun whatIsInADisabledCardIsDisabledForAFingerAndAScreenReader() {
        var enabled by mutableStateOf(false)
        show { ArxPage { ArxCard(title = "Cellar", enabled = enabled, whyDisabled = "Locked") { ArxToggle("Lamp") { told += it } } } }
        fun disabled() = SemanticsProperties.Disabled in rule.onNodeWithContentDescription("Lamp").fetchSemanticsNode().config
        fun tap() {
            val at = rule.runOnIdle { stage.find("lamp")!!.let { stage.locate!!(it, Offset(it.wide / 2, it.tall / 2))!! } }
            screen.performTouchInput {
                down(at)
                up()
            }
            rule.waitForIdle()
        }
        tap()
        assertEquals(true to emptyList<Any?>(), disabled() to told)
        enabled = true
        rule.waitForIdle()
        tap()
        assertEquals(false to listOf<Any?>(true), disabled() to told)
    }

    // --- 151

    @Test
    fun whatNobodyKnowsLooksLikeNothingElse() {
        class Now(val heat: Float?, val pump: Boolean?)
        var now by mutableStateOf(Now(0f, false))
        show {
            ArxPage {
                ArxSlider("Heat", now.heat) { }
                ArxSlider("", now.heat, id = "bare") { }
                ArxNumber("Cups", now.heat) { }
                ArxStepper("Way", now.heat) { _, _ -> }
                ArxToggle("Pump", now.pump) { told += it }
            }
        }
        fun of(id: String): List<Int> {
            val one = rule.runOnIdle { stage.find(id)!! }
            val box = placeOf(one, one.bounds)
            return picture().run { (box.y.toInt() until box.bottom.toInt()).flatMap { y -> (box.x.toInt() until box.right.toInt()).map { getPixel(it, y) } } }
        }
        val ids = listOf("heat", "bare", "cups", "way", "pump")
        val low = ids.map(::of)
        now = Now(100f, true)
        rule.waitForIdle()
        val high = ids.map(::of)
        now = Now(null, null)
        rule.waitForIdle()
        val none = ids.map(::of)
        for ((i, id) in ids.withIndex()) assertEquals(id, 3, listOf(low[i], high[i], none[i]).distinct().size)
        for (name in listOf("Heat", "Cups", "Way")) {
            val node = rule.onNodeWithContentDescription(name).fetchSemanticsNode().config
            assertEquals(name, "not known", node[SemanticsProperties.StateDescription])
            assertEquals(name, ProgressBarRangeInfo.Indeterminate, node[SemanticsProperties.ProgressBarRangeInfo])
        }
        // Neither off nor the word for between the two, which means something else
        val pump = rule.onNodeWithContentDescription("Pump").fetchSemanticsNode().config
        assertEquals("not known" to null, pump[SemanticsProperties.StateDescription] to pump.getOrNull(SemanticsProperties.ToggleableState))
        val at = rule.runOnIdle { stage.find("pump")!!.let { stage.locate!!(it, Offset(it.wide - 10, it.tall / 2))!! } }
        screen.performTouchInput {
            down(at)
            up()
        }
        rule.waitForIdle()
        assertEquals(emptyList<Any?>(), told)
    }
}
