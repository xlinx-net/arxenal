package net.arxenal

import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputConnection
import androidx.activity.ComponentActivity
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.MouseButton
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performMouseInput
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** What the reviews found, looked for here: where it takes a screen, a finger, a key or an input method. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class EighthRoundScreenTest {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    private val stage = Stage()
    private val screen get() = rule.onNodeWithTag("screen")
    private val told = mutableListOf<Any?>()

    private fun show(systemKeyboard: Boolean = false, content: @Composable () -> Unit) {
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) {
                ArxStage(stage = stage, round = false, animate = false, systemKeyboard = systemKeyboard, content = content)
            }
        }
        rule.waitForIdle()
    }

    private fun middle(id: String, stop: Int = 0): Offset = rule.runOnIdle {
        val one = stage.find(id)!!
        stage.locate!!(one, one.stopBox(stop).let { Offset(it.cx, it.cy) })!!
    }

    // --- Holds: a finger's own times, what covers it, and who has only a click

    @Test
    fun aTapIsShortHoweverLateItIsHeard() {
        show { ArxPage { ArxHoldToConfirm("Erase", ms = 1000) { told += "erased" } } }
        val at = middle("erase")
        // The events say 60 ms, and nothing ran for two seconds between them
        screen.performTouchInput { down(at) }
        rule.runOnUiThread { stage.clock = { 1_000_000 } }
        screen.performTouchInput {
            advanceEventTime(60)
            up()
        }
        rule.waitForIdle()
        assertEquals(emptyList<Any?>(), told)
    }

    @Test
    fun whoHasOnlyAClickConfirmsInTwoSteps() {
        show {
            ArxPage {
                ArxHoldToConfirm("Erase") { told += "erased" }
                ArxSlideToConfirm("Unlock") { told += "unlocked" }
            }
        }
        for ((label, wanted) in listOf("Erase" to "erased", "Unlock" to "unlocked")) {
            told.clear()
            fun click(name: String) {
                rule.onNodeWithContentDescription(name).performSemanticsAction(SemanticsActions.OnClick)
                rule.waitForIdle()
            }
            click(label)
            click(label) // A plain click never does it, however often
            assertEquals(emptyList<Any?>(), told)
            click(label)
            click("Confirm: $label")
            assertEquals(listOf<Any?>(wanted), told)
            assertEquals(0, rule.onAllNodesWithContentDescription("Confirm: $label").fetchSemanticsNodes().size)
        }
    }

    @Test
    fun aSlideThatWasInterruptedStartsAgain() {
        var covers by mutableStateOf(false)
        show {
            ArxPage { ArxSlideToConfirm("Unlock") { told += "unlocked" } }
            if (covers) ArxDialog("Oh", onClosed = { covers = false })
        }
        val one = stage.find("unlock") as ArxSlideToConfirmState
        val from = middle("unlock").copy(x = 0f).let { Offset(rule.runOnIdle { stage.locate!!(one, Offset(one.tall / 2, 0f))!!.x }, it.y) }
        screen.performTouchInput { down(from); moveBy(Offset(one.wide * 0.6f, 0f)) }
        rule.runOnIdle { covers = true }
        rule.waitForIdle()
        rule.runOnIdle { stage.closeTop() }
        rule.waitForIdle()
        screen.performTouchInput { moveBy(Offset(one.wide * 0.4f, 0f)); up() }
        rule.waitForIdle()
        screen.performTouchInput { down(from); moveBy(Offset(one.wide * 0.4f, 0f)); up() }
        rule.waitForIdle()
        assertEquals(emptyList<Any?>(), told)
        screen.performTouchInput { down(from); moveBy(Offset(one.wide, 0f)); up() }
        rule.waitForIdle()
        assertEquals(listOf<Any?>("unlocked"), told)
    }

    // --- Drags, under a dialog and not by how fast

    @Test
    fun aDragEndsWhereSomethingCoversIt() {
        val all = listOf<Pair<String, @Composable () -> Unit>>(
            "fader" to { ArxFader("F", value = 50f, id = "one") { told += it } },
            "dial" to { ArxDial("F", value = 50f, id = "one") { told += it } },
            "wheel" to { ArxWheel(List(50) { "$it" }, 25, id = "one") { told += it } },
            "envelope" to { ArxEnvelope("E", id = "one") { _, _, _ -> told += 1 } },
            "roll" to { ArxPianoRoll(notes = listOf(RollNote("a", 60, 1f)), id = "one") { told += 1 } },
        )
        var now by mutableStateOf(0)
        var covers by mutableStateOf(false)
        show {
            androidx.compose.runtime.key(now) { ArxPage(centered = true) { all[now].second() } }
            if (covers) ArxDialog("Oh", onClosed = { covers = false })
        }
        for (i in all.indices) {
            rule.runOnIdle { now = i }
            rule.waitForIdle()
            val name = all[i].first
            val at = if (name == "dial") rule.runOnIdle { stage.find("one")!!.let { stage.locate!!(it, Offset(it.wide - 14, it.tall / 2))!! } } else middle("one")
            screen.performTouchInput { down(at); moveBy(Offset(20f, 40f)); moveBy(Offset(5f, 20f)) }
            rule.waitForIdle()
            if (name != "wheel") assertTrue(name, told.isNotEmpty()) // Which only says where it ends
            rule.runOnIdle { covers = true }
            rule.waitForIdle()
            told.clear()
            val focus = rule.runOnIdle { stage.focused }
            screen.performTouchInput { moveBy(Offset(-20f, -60f)); moveBy(Offset(20f, 90f)); up() }
            rule.waitForIdle()
            assertEquals(name, emptyList<Any?>(), told)
            assertEquals(name, focus, rule.runOnIdle { stage.focused })
            rule.runOnIdle { stage.closeTop() }
            rule.waitForIdle()
            assertFalse(name, rule.runOnIdle { stage.held })
        }
    }

    // --- Keys of a real keyboard

    @Test
    fun aDigitThatIsHeldDownEntersItselfOnce() {
        val pin = ArxPinPadState()
        show { ArxPage { ArxPinPad(digits = 4, state = pin) { told += it } } }
        rule.runOnIdle { stage.turnTo(pin) }
        screen.performKeyInput {
            keyDown(Key.One)
            advanceEventTime(3000)
            keyUp(Key.One)
        }
        rule.waitForIdle()
        assertEquals(emptyList<Any?>(), told)
        screen.performKeyInput { repeat(3) { pressKey(Key.One) } }
        rule.waitForIdle()
        assertEquals(listOf<Any?>("1111"), told)
    }

    @Test
    fun keysOfTheAppsOwnElementAreItsOwn() {
        val own = FocusRequester()
        show {
            ArxPage { ArxButton("Save") { told += "save" } }
            Frame(Modifier.size(20.dp).focusRequester(own).focusable().testTag("own"))
        }
        rule.runOnIdle { stage.turnTo(stage.find("save")!!) }
        screen.performKeyInput { pressKey(Key.Enter) }
        rule.waitForIdle()
        assertEquals(listOf<Any?>("save"), told)
        rule.runOnIdle { own.requestFocus() }
        rule.onNodeWithTag("own").performKeyInput {
            pressKey(Key.Enter)
            pressKey(Key.Spacebar)
        }
        rule.waitForIdle()
        assertEquals(listOf<Any?>("save"), told)
    }

    @Test
    fun theKeysStayWithTheStageWhenWhatHadThemGoes() {
        var there by mutableStateOf(true)
        show(systemKeyboard = true) {
            ArxPage {
                if (there) ArxTextField("Name")
                ArxButton("One")
                ArxButton("Two") { told += "two" }
            }
        }
        rule.runOnUiThread { (stage.find("name") as ArxTextFieldState).type() }
        rule.waitForIdle()
        rule.runOnIdle { there = false }
        rule.waitForIdle()
        screen.performKeyInput {
            pressKey(Key.DirectionRight)
            pressKey(Key.DirectionRight)
            pressKey(Key.Enter)
        }
        rule.waitForIdle()
        assertEquals(listOf<Any?>("two"), told)
    }

    @Test
    fun tabStaysInWhatIsOpen() {
        show {
            ArxPage { ArxButton("Under") }
            ArxDialog("Sure?", buttons = listOf(ArxDialogButton("No"), ArxDialogButton("Yes")))
        }
        val seen = List(5) {
            screen.performKeyInput { pressKey(Key.Tab) }
            rule.runOnIdle { stage.focused?.id }
        }
        assertEquals(setOf("no", "yes"), seen.toSet())
    }

    @Test
    fun anotherButtonOfAMouseDoesNothing() {
        val player = ArxTransportState(tempo = 100f)
        show { ArxPage { ArxTransport(state = player, clock = { 0 }, onTempo = { told += it }) } }
        val stop = rule.runOnIdle { (0 until player.stops).first { player.nameOf(it) == "-tap" } }
        val at = middle(player.id, stop)
        repeat(3) { screen.performMouseInput { moveTo(at); press(MouseButton.Secondary); release(MouseButton.Secondary) } }
        rule.waitForIdle()
        assertEquals(emptyList<Any?>(), told)
        screen.performTouchInput {
            repeat(2) {
                down(at)
                advanceEventTime(40)
                up()
                advanceEventTime(460)
            }
        }
        rule.waitForIdle()
        assertEquals(1, told.size)
    }

    // --- An input method that composes, as nearly all of Android do

    private fun input(): Pair<InputConnection, EditorInfo> {
        val root = rule.activity.window.decorView
        fun find(view: android.view.View): InputConnection? {
            if (view.onCheckIsTextEditor()) return view.onCreateInputConnection(EditorInfo())
            return (view as? android.view.ViewGroup)?.let { all -> (0 until all.childCount).firstNotNullOfOrNull { find(all.getChildAt(it)) } }
        }
        return checkNotNull(find(root)) { "${stage.typing?.name} ${stage.focused?.name}" } to EditorInfo()
    }

    // An input method hears what the field made of its text only later, and sends the whole word each time
    private fun compose(vararg texts: String, finish: Boolean) {
        val connection = rule.runOnUiThread<InputConnection> { input().first }
        for (text in texts) rule.runOnUiThread { connection.setComposingText(text, 1) }
        if (finish) rule.runOnUiThread { connection.finishComposingText() }
        rule.waitForIdle()
    }

    @Test
    fun whatIsComposedIsThereOnce() {
        val hex = ArxHexFieldState()
        val code = ArxCodeFieldState()
        val name = ArxTextFieldState()
        val tags = ArxTagFieldState()
        show(systemKeyboard = true) {
            ArxPage {
                ArxTextField("Name", state = name)
                ArxHexField("Key", bytes = 2, state = hex)
                ArxCodeField("Code", digits = 4, letters = true, state = code)
                ArxTagField("Tags", state = tags)
            }
        }
        val wrong = mutableListOf<String>()
        fun check(one: TypingState<*, *>, wanted: String, vararg texts: String) {
            rule.runOnUiThread { one.open(0) }
            rule.waitForIdle()
            assertTrue("${one.name} ${one.typing}", one.typing)
            val steps = texts.map { compose(it, finish = false); one.draft }
            if (one.typing) compose(finish = true) // A code that is full is done by itself
            val has = if (one is ArxCodeFieldState) one.value else one.draft
            if (has != wanted) wrong += "${one.name}: $has by $steps"
        }
        check(name, "Hello", "h", "he", "hel", "help", "hello", "Hello")
        check(hex, "19ab", "1", "19", "19a", "19ab")
        check(code, "ABCD", "a", "ab", "abc", "abcd")
        check(tags, "red", "r", "re", "red")
        assertEquals("", wrong.joinToString("\n"))
    }

    // --- The mark of the dial shows on everything, in every skin

    private fun ImageBitmap.pixels() = toPixelMap().buffer

    @Test
    fun whereTheDialIsShowsEverywhere() {
        var now by mutableStateOf<Pair<JsonObject, Skin>?>(null)
        lateinit var on: Stage
        rule.setContent {
            val (data, skin) = now ?: return@setContent
            androidx.compose.runtime.key(data, skin) {
                on = rememberStage()
                Frame(Modifier.requiredSize(466.dp).testTag("screen")) {
                    ArxStage(stage = on, skin = skin, round = false, animate = false) { ArxFromData(Blueprint.of(data)) {} }
                }
            }
        }
        val wrong = mutableListOf<String>()
        for (one in Catalogue.built) {
            val name = one.text("name")
            if (name in setOf("popover", "hint", "toast") || one["over"] == JsonPrimitive(true)) continue
            for (skin in Skins.all) {
                rule.runOnIdle { now = Catalogue.least(one) to skin }
                rule.waitForIdle()
                if (!rule.runOnIdle { on.places.any { (at, _) -> at.enabled } }) continue
                val before = screen.captureToImage().pixels()
                rule.runOnIdle { on.turn(1) }
                rule.waitForIdle()
                if (!rule.runOnIdle { on.showsFocus && on.focused != null }) continue
                if (before.contentEquals(screen.captureToImage().pixels())) wrong += "$name in ${skin.id}"
            }
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    // --- Where the device writes from right to left, a scale still goes to the right

    @Test
    fun partsAreInTheirPlacesWhereverPeopleRead() {
        rule.setContent {
            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                Frame(Modifier.requiredSize(466.dp).testTag("screen")) {
                    ArxStage(stage = stage, round = false, animate = false) {
                        ArxPage {
                            ArxMixerStrip("A", 0f, onPan = {})
                            ArxScaleChooser("S")
                        }
                    }
                }
            }
        }
        rule.waitForIdle()
        assertTrue(middle("s-root").x < middle("s-mode").x)
        assertEquals(middle("a-pan").x, middle("a-level").x, 1.5f)
    }

    // --- What isn't a number, for every option of every component

    @Test
    fun nothingSaysNaN() {
        var now by mutableStateOf<JsonObject?>(null)
        lateinit var on: Stage
        rule.setContent {
            val data = now ?: return@setContent
            androidx.compose.runtime.key(data) {
                on = rememberStage()
                Frame(Modifier.requiredSize(466.dp).testTag("screen")) { ArxStage(stage = on, round = false, animate = false) { ArxFromData(Blueprint.of(data)) {} } }
            }
        }
        val wrong = mutableListOf<String>()
        for (one in Catalogue.built) {
            val name = one.text("name")
            for (option in one.records("options").filter { it.text("type") == "float" }) for (value in listOf(Double.NaN, Double.POSITIVE_INFINITY, Double.NEGATIVE_INFINITY)) {
                val data = JsonObject(Catalogue.most(one) + (option.text("name") to JsonPrimitive(value)))
                val what = "$name.${option.text("name")} $value"
                rule.runOnIdle { now = data }
                try {
                    rule.waitForIdle()
                } catch (e: Exception) { throw AssertionError(what, e) }
                screen.captureToImage()
                val said = rule.runOnIdle {
                    on.registry.document(About("t")).toString() + on.inOrder(true).joinToString { each ->
                        (listOfNotNull(each.voice()) + each.voices()).joinToString { "${it.label} ${it.state}" } + ((each as? ArxReads)?.reads ?: "")
                    }
                }
                if (Regex("NaN|Infinity|\u221E").containsMatchIn(said)) wrong += "$what: ${Regex(".{30}(NaN|Infinity|\u221E).{10}").find(said)?.value}"
            }
        }
        assertEquals("", wrong.joinToString("\n"))
    }
}
