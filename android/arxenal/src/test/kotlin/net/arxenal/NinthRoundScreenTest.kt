package net.arxenal

import android.os.SystemClock
import android.view.InputDevice
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.unit.dp
import net.arxenal.math.Decks
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** The decisions 117 to 129, where it takes a screen, fingers or a screen reader. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
class NinthRoundScreenTest {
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

    // A place of a component, on the screen
    private fun at(id: String, x: Float, y: Float): Offset = rule.runOnIdle { stage.locate!!(stage.find(id)!!, Offset(x, y))!! }

    private fun middle(id: String, stop: Int): Offset = rule.runOnIdle { stage.find(id)!!.stopBox(stop) }.let { at(id, it.cx, it.cy) }

    // --- 117

    @Test
    fun aClickOfAScreenReaderAsksAndTheNextOneIsTheYes() {
        var open by mutableStateOf(false)
        show {
            ArxPage {
                ArxHoldToConfirm("Erase", onConfirm = { told += "erased" })
                ArxSlideToConfirm("Power off", onConfirm = { told += "off" })
            }
            if (open) ArxDialog("Low battery", onClosed = { open = false })
        }
        fun click(name: String) {
            rule.onNodeWithContentDescription(name).performSemanticsAction(SemanticsActions.OnClick)
            rule.waitForIdle()
        }
        click("Erase")
        click("Erase")
        assertEquals(emptyList<Any?>(), told)
        assertEquals("erase" to 1, rule.runOnIdle { stage.focused?.id to stage.focusedStop })
        // Asking the other takes back the first
        click("Power off")
        rule.onNodeWithContentDescription("Confirm: Erase").assertDoesNotExist()
        click("Confirm: Power off")
        assertEquals(listOf<Any?>("off"), told)
        rule.onNodeWithContentDescription("Confirm: Power off").assertDoesNotExist()
        click("Erase")
        rule.runOnIdle { open = true }
        rule.waitForIdle()
        rule.runOnIdle { stage.back() }
        rule.waitForIdle()
        rule.onNodeWithContentDescription("Confirm: Erase").assertDoesNotExist()
        click("Erase")
        click("Confirm: Erase")
        assertEquals(listOf<Any?>("off", "erased"), told)
        // By a finger, too
        click("Erase")
        val yes = middle("erase", 1)
        screen.performTouchInput {
            down(yes)
            up()
        }
        rule.waitForIdle()
        assertEquals(3, told.size)
    }

    // --- 118

    @Test
    fun aNoteEndsWhenTheWholeStageGoes() {
        var there by mutableStateOf(true)
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) {
                if (there) ArxStage(stage = stage, round = false, animate = false) {
                    ArxPage {
                        ArxKeys(id = "keys", leastOctave = 0, mostOctave = 0) { note, _, on -> told += "$note $on" }
                        ArxMpeKeys(id = "bed", leastOctave = 0, mostOctave = 0, onEnd = { told += "end ${it.note}" }) { told += "start ${it.note}" }
                    }
                }
            }
        }
        rule.waitForIdle()
        val key = middle("keys", 0)
        val other = middle("bed", 0)
        screen.performTouchInput {
            down(1, key)
            down(2, other)
        }
        rule.waitForIdle()
        assertEquals(listOf<Any?>("48 true", "start 48"), told)
        rule.runOnIdle { there = false }
        rule.waitForIdle()
        assertEquals(setOf<Any?>("48 false", "end 48"), told.drop(2).toSet())
        assertEquals(4, told.size)
    }

    // --- 119

    @Test
    fun aFingerThatOnlyWobblesPressesWhatItCameDownOn() {
        show { ArxPage { ArxSegmented(listOf(Choice("One"), Choice("Two")), width = Width.of(200.dp), id = "s", state = rememberArxSegmentedState(-1)) { told += it } } }
        val box = rule.runOnIdle { stage.find("s")!!.stopBox(0) }
        val edge = at("s", box.right - 2, box.cy)
        screen.performTouchInput {
            down(edge)
            moveTo(edge + Offset(5f, 0f)) // Over the other one by now
            up()
        }
        rule.waitForIdle()
        assertEquals(listOf<Any?>(0), told)
        screen.performTouchInput {
            down(edge)
            moveTo(edge + Offset(60f, 0f))
            up()
        }
        rule.waitForIdle()
        assertEquals(1, told.size)
    }

    // --- 125

    @Test
    fun twoFingersAreTwoNotesThatBendByThemselves() {
        show { ArxPage { ArxMpeKeys(id = "bed", leastOctave = 0, mostOctave = 0, onMove = { told += it }, onEnd = { told += it }) { told += it } } }
        val c = middle("bed", 0)
        val g = middle("bed", 7)
        val each = rule.runOnIdle { stage.find("bed")!!.stopBox(0).w }
        screen.performTouchInput {
            down(1, c + Offset(0f, 50f))
            down(2, g + Offset(0f, 50f))
        }
        rule.waitForIdle()
        val begun = told.map { it as MpeNote }
        assertEquals(listOf(48, 55), begun.map { it.note })
        assertEquals(2, begun.map { it.channel }.toSet().size)
        assertEquals(2, begun.map { it.finger }.toSet().size)
        assertEquals(listOf(null, null), begun.map { it.pressure }) // A test says 1 for all of them, as many screens do
        told.clear()
        // Each pixel counts, and not only from where it is far enough for a drag
        screen.performTouchInput { moveTo(1, c + Offset(2f, 50f)) }
        rule.waitForIdle()
        val first = told.filterIsInstance<MpeNote>().last { it.note == 48 }
        assertTrue("${first.bend}", first.bend > 0.05f && first.bend < 1f)
        screen.performTouchInput {
            moveTo(1, c + Offset(each * 2, 50f))
            moveTo(2, g + Offset(0f, 0f))
        }
        rule.waitForIdle()
        val now = rule.runOnIdle { (stage.find("bed") as ArxMpeKeysState).sounding }
        assertEquals(listOf(48, 55), now.map { it.note })
        assertEquals(4f, now[0].bend, 0.1f) // Two white keys on is an E
        assertEquals(0f, now[1].bend, 0.01f)
        assertTrue(now[1].slide > begun[1].slide)
        told.clear()
        screen.performTouchInput { up(1) }
        screen.performTouchInput { cancel() } // The system takes the other
        rule.waitForIdle()
        assertEquals(listOf(48, 55), told.map { (it as MpeNote).note })
        assertEquals(listOf(64, 64), told.map { (it as MpeNote).lift })
    }

    // What a screen hands in, with a pressure
    private fun event(action: Int, at: Offset, pressure: Float, tool: Int = MotionEvent.TOOL_TYPE_FINGER) {
        val now = SystemClock.uptimeMillis()
        val finger = MotionEvent.PointerProperties().apply {
            id = 0
            toolType = tool
        }
        val place = MotionEvent.PointerCoords().apply {
            x = at.x
            y = at.y
            this.pressure = pressure
        }
        rule.runOnIdle {
            fun find(view: View): View? = if (view.javaClass.simpleName == "AndroidComposeView") view else (view as? ViewGroup)?.let { all -> (0 until all.childCount).firstNotNullOfOrNull { find(all.getChildAt(it)) } }
            val view = find(rule.activity.window.decorView)!!
            val event = MotionEvent.obtain(now, now, action, 1, arrayOf(finger), arrayOf(place), 0, 0, 1f, 1f, 3, 0, InputDevice.SOURCE_TOUCHSCREEN, 0)
            view.dispatchTouchEvent(event)
            event.recycle()
        }
        rule.waitForIdle()
    }

    private fun inWindow(of: Offset): Offset = rule.runOnIdle { of + screen.fetchSemanticsNode().positionInWindow }

    @Test
    fun aPressureIsKnownOnceAScreenHasSaidTwo() {
        show { ArxPage { ArxXyzSurface(SurfaceMode.Free, id = "all", onMove = { told += it.pressure }, onEnd = { told += "end" }) { told += it.pressure } } }
        val at = inWindow(rule.runOnIdle { stage.find("all")!!.bounds }.let { at("all", it.cx, it.cy) })
        // One that always says the same doesn't measure anything
        event(MotionEvent.ACTION_DOWN, at, 1f)
        event(MotionEvent.ACTION_MOVE, at + Offset(1f, 0f), 1f)
        event(MotionEvent.ACTION_UP, at + Offset(1f, 0f), 0f) // That a finger is gone isn't a pressure
        assertEquals(listOf<Any?>(null, null, "end"), told)
        told.clear()
        event(MotionEvent.ACTION_DOWN, at, 1f)
        event(MotionEvent.ACTION_MOVE, at + Offset(1f, 0f), 0.5f)
        event(MotionEvent.ACTION_MOVE, at + Offset(1f, 0f), 0.7f) // Harder, and nowhere else
        event(MotionEvent.ACTION_UP, at + Offset(1f, 0f), 0f)
        event(MotionEvent.ACTION_DOWN, at, 0.3f)
        event(MotionEvent.ACTION_UP, at, 0f)
        assertEquals(listOf<Any?>(null, 0.5f, 0.7f, "end", 0.3f, "end"), told)
    }

    // --- 128

    private val some = listOf(RollNote("a", 60, 0f, 1f), RollNote("b", 62, 2f, 1f), RollNote("c", 64, 4f, 1f))

    @Test
    fun aDragIsOneEdit() {
        var notes by mutableStateOf(some)
        var chosen by mutableStateOf(emptyList<String>())
        val edits = mutableListOf<RollEdit>()
        val select = { ids: List<String> ->
            told.add(ids)
            chosen = ids
        }
        show { ArxPage { ArxPianoRoll(notes, id = "roll", snap = 0.5f, velocities = true, tools = true, selected = chosen, onEdit = { edits += it }, onSelect = select) { notes = it } } }
        val from = middle("roll", 1)
        val quarter = rule.runOnIdle { stage.find("roll")!!.stopBox(1).w }
        screen.performTouchInput {
            down(from)
            for (i in 1..10) moveTo(from + Offset(quarter * i / 10, 0f))
        }
        rule.waitForIdle()
        assertEquals(3f, notes.first { it.id == "b" }.at, 0f) // While it goes on
        assertEquals(emptyList<RollEdit>(), edits)
        screen.performTouchInput { up() }
        rule.waitForIdle()
        assertEquals(RollEdit(listOf("b"), listOf(some[1]), listOf(some[1].copy(at = 3f))), edits.single())
        // Its beginning, and then how hard it is
        val box = rule.runOnIdle { stage.find("roll")!!.stopBox(1) }
        val start = at("roll", box.x + 4, box.cy)
        screen.performTouchInput {
            down(start)
            moveTo(start + Offset(quarter / 4, 0f))
            moveTo(start + Offset(quarter / 2, 0f))
            up()
        }
        rule.waitForIdle()
        assertEquals(3.5f to 0.5f, notes.first { it.id == "b" }.run { this.at to length })
        // Several, by going around them
        val several = middle("roll", some.size + 1)
        screen.performTouchInput {
            down(several)
            up()
        }
        val corner = rule.runOnIdle { stage.find("roll")!!.stopBox(0) }.let { at("roll", it.x + 2, it.y - 60) }
        screen.performTouchInput {
            down(corner)
            moveTo(corner + Offset(40f, 40f))
            moveTo(corner + Offset(quarter * 4.8f, 100f))
            up()
        }
        rule.waitForIdle()
        assertEquals(listOf("a", "b", "c").toSet(), rule.runOnIdle { (stage.find("roll") as ArxPianoRollState).selected.toSet() })
        edits.clear()
        val c = middle("roll", 2)
        screen.performTouchInput {
            down(c)
            moveTo(c + Offset(quarter / 2, 0f))
            moveTo(c + Offset(quarter, 0f))
            up()
        }
        rule.waitForIdle()
        assertEquals(listOf("a", "b", "c"), edits.single().ids)
        assertEquals(listOf(1f, 4.5f, 5f), notes.map { it.at })
    }

    @Test
    fun aCloserRollIsPulledAndOneThatIsAllThereLeavesTheDragToThePage() {
        var from by mutableStateOf(0f)
        val look = { zoom: Float, view: Float, _: Float, _: Int ->
            told += zoom to view
            from = view
        }
        show { ArxPage { ArxPianoRoll(some, id = "roll", zoom = 4f, view = from, tools = true, onView = look) } }
        val box = rule.runOnIdle { stage.find("roll")!!.bounds }
        val at = at("roll", box.w * 0.7f, 60f)
        screen.performTouchInput {
            down(at)
            moveTo(at - Offset(50f, 0f))
            moveTo(at - Offset(100f, 0f))
            up()
        }
        rule.waitForIdle()
        val (zoom, view) = told.last() as Pair<*, *>
        assertEquals(4f, zoom)
        assertTrue("$view", view as Float > 0.3f)
        assertEquals(some, rule.runOnIdle { (stage.find("roll") as ArxPianoRollState).notes })
    }

    // --- 126

    @Test
    fun aFingerMovesBothAndTheChooserSwapsThem() {
        val state = ArxXyFieldState()
        show { ArxPage { ArxXyField(listOf(XyTarget("a", "A"), XyTarget("b", "B"), XyTarget("c", "C")), state, id = "two", onChoose = { x, y -> told += "$x $y" }) { id, value -> told += id to value } } }
        val box = rule.runOnIdle { stage.find("two")!!.stopBox(0) }
        val at = at("two", box.cx, box.cy)
        screen.performTouchInput {
            down(at)
            moveTo(at + Offset(20f, -20f))
            up()
        }
        rule.waitForIdle()
        val (a, b) = rule.runOnIdle { state.value("a")!! to state.value("b")!! }
        assertTrue("$a $b", a > 51 && b > 51)
        // The list that the chooser opens is called by what it is for, and says what is chosen
        rule.onNodeWithContentDescription("x").performSemanticsAction(SemanticsActions.OnClick)
        rule.waitForIdle()
        rule.onNodeWithContentDescription("B").performSemanticsAction(SemanticsActions.OnClick)
        rule.waitForIdle()
        assertEquals("b a", told.last())
        assertEquals(a to b, rule.runOnIdle { state.value("a")!! to state.value("b")!! })
    }

    // --- 129

    private fun everything(node: SemanticsNode): List<String> =
        node.config.map { (key, value) -> "${key.name}=${if (value is List<*>) value.joinToString() else value}" } + node.children.flatMap(::everything)

    @Test
    fun whatLiesFaceDownIsInNoTreeAndNoDocument() {
        var up by mutableStateOf(false)
        show {
            ArxPage {
                ArxPlayingCard("QH", faceUp = up, label = "Trump") {}
                ArxCardPile(3, top = "9S", faceUp = up, label = "Stock") {}
                ArxCardHand(listOf(HandCard(card = "2C"), HandCard(card = "KD", faceUp = up), HandCard(card = "JOKER-RED", faceUp = up)), label = "Hand") {}
            }
        }
        // All that anybody could look for: what the card is called, its code, and the words that make up its name
        val hidden = listOf("QH", "9S", "KD", "JOKER-RED").map { it to Decks.parse(it)!! }
        val names = hidden.flatMap { (code, face) -> listOf(code, face.rankId) } + listOf("hearts", "spades", "diamonds", "joker", "nine")
        fun said(): String = rule.runOnIdle {
            stage.turnTo(stage.find("hand")!!, 1)
            val tree = rule.onNode(SemanticsMatcher.keyIsDefined(SemanticsProperties.TestTag)).fetchSemanticsNode().let(::everything)
            val list = stage.registry.list()
            val states = stage.inOrder(true)
            (tree + list.map { "$it" } + "${stage.registry.document(About("game", chosen = true))}" + states.map { "$it ${it.id} ${it.idEnds} ${(it as? ArxReads)?.reads} ${(it as? ComponentState<*>)?.options}" }).joinToString("\n")
        }
        val down = said()
        assertTrue("2C can be seen", "Two of clubs" in down)
        for (name in names) assertFalse("$name in\n$down", Regex("(?i)(?<![a-z0-9])${Regex.escape(name)}(?![a-z0-9])").containsMatchIn(down))
        rule.runOnIdle { up = true }
        rule.waitForIdle()
        val seen = said()
        for (name in listOf("Queen of hearts", "Nine of spades on top", "King of diamonds", "Red joker")) assertTrue("$name in\n$seen", name in seen)
        val label = rule.onNodeWithContentDescription("King of diamonds, face up").fetchSemanticsNode().config.getOrNull(SemanticsProperties.ContentDescription)
        assertEquals(listOf("King of diamonds, face up"), label)
    }

    @Test
    fun aFingerPlaysTheCardThatIsOnTop() {
        show { ArxPage { ArxCardHand(listOf("3S", "7H", "JD", "AC", "10H").mapIndexed { i, card -> HandCard("k$i", card) }, id = "hand", onPlay = { told += it }) } }
        for (i in listOf(4, 0, 2)) {
            val at = middle("hand", i)
            screen.performTouchInput {
                down(at)
                up()
            }
            rule.waitForIdle()
        }
        assertEquals(listOf<Any?>("k4", "k0", "k2"), told)
    }
}
