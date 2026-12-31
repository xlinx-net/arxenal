package net.arxenal

import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.unit.dp
import androidx.compose.runtime.key
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.click
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.junit4.StateRestorationTester
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.withKeyDown
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** Those of the cases in which the app composes again, in a real composition. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
@OptIn(ExperimentalTestApi::class)
class ReviewScreenTest {
    @get:Rule
    val rule = createComposeRule()

    private val stage = Stage()

    private fun show(content: @Composable () -> Unit) {
        rule.setContent { Frame(Modifier.requiredSize(466.dp).testTag("screen")) { ArxStage(stage = stage, animate = false, content = content) } }
        rule.waitForIdle()
    }

    private fun operate(id: String, operation: Operation) {
        rule.runOnIdle { stage.registry.operate(id, operation) }
        rule.waitForIdle()
    }

    @Test
    fun g_resetToTheValueItBeganWith() {
        var times by mutableIntStateOf(0)
        val slider = ArxSliderState()
        show {
            ArxSlider("V $times", 5f, id = "v", max = 10f, state = slider)
            ArxButton("Reset") { times++ }
        }
        operate("v", Operation.Set(8f))
        operate("reset", Operation.Invoke())
        assertEquals(5f, slider.value)
    }

    @Test
    fun g2_anAppThatRefusesAValue() {
        var v by mutableFloatStateOf(5f)
        val slider = ArxSliderState()
        show { ArxSlider("V", v, max = 10f, state = slider) { v = minOf(it, 5f) } }
        operate("v", Operation.Set(8f))
        assertEquals(5f, slider.value)
    }

    @Test
    fun gg2_dataThatChangesBehindTheSameFunctionIsTold() {
        val words = mutableStateListOf("One", "Two")
        show { ArxList(2, title = "Songs") { ArxListItem(words[it]) } }
        var told = 0
        rule.runOnIdle { stage.registry.onChange { told++ } }
        val seq = rule.runOnIdle { stage.registry.seq }
        rule.runOnIdle { words[1] = "Four" }
        rule.waitForIdle()
        assertTrue(rule.runOnIdle { stage.registry.seq } > seq)
        assertTrue(told > 0)
        assertEquals(listOf("One", "Four"), rule.runOnIdle { stage.registry.list().first().items.map { it.label } })
    }

    @Test
    fun f2_anotherPageHasAnotherKey() {
        var second by mutableStateOf(false)
        show { if (second) ArxPage(title = "Two") { ArxButton("Delete") } else ArxPage(title = "One") { ArxButton("Delete") } }
        fun key() = rule.runOnIdle { stage.registry.document(About("test"))["contexts"].toString() }
        val before = key()
        second = true
        rule.waitForIdle()
        assertFalse(before == key())
    }

    private val screen get() = rule.onNodeWithTag("screen")

    private fun tested(content: @Composable () -> Unit): StateRestorationTester {
        val tester = StateRestorationTester(rule)
        tester.setContent { Frame(Modifier.requiredSize(466.dp)) { ArxStage(animate = false, content = content) } }
        rule.waitForIdle()
        return tester
    }

    /** What a person did is there again when the activity was made again, for each component with a value of its own. */
    @Test
    fun whatAPersonDidIsKept() {
        val made = mutableMapOf<String, ComponentState<*>>()

        @Composable
        fun <S : ComponentState<*>> S.noted(): S = also { made[name] = it }
        val three = listOf(Choice("A"), Choice("B"), Choice("C"))
        val tester = tested {
            ArxPage(state = rememberArxPageState().noted()) {
                ArxSegmented(three, state = rememberArxSegmentedState().noted())
                ArxRadio(three, state = rememberArxRadioState().noted())
                ArxTabs(three, state = rememberArxTabsState().noted())
                ArxSelect(three, state = rememberArxSelectState().noted())
                ArxToggle("A", state = rememberArxToggleState().noted())
                ArxCheckbox("A", state = rememberArxCheckboxState().noted())
                ArxChip("A", state = rememberArxChipState().noted())
                ArxRow("A", trailing = Trailing.Switch, state = rememberArxRowState().noted())
                ArxAccordion("A", state = rememberArxAccordionState().noted())
                ArxSlider("A", max = 900f, state = rememberArxSliderState(500f).noted())
                ArxDial("A", state = rememberArxDialState().noted())
                ArxNumber("A", state = rememberArxNumberState().noted())
                ArxRating(state = rememberArxRatingState().noted())
                ArxRangeSlider("A", max = 900f, state = rememberArxRangeSliderState(200f, 800f).noted())
                ArxWheel(listOf("A", "B", "C"), state = rememberArxWheelState().noted())
                ArxTimePicker(state = rememberArxTimePickerState(5, 5).noted())
                ArxColorPicker(state = rememberArxColorPickerState().noted())
                ArxCalendar(state = rememberArxCalendarState().noted())
                ArxCarousel(state = rememberArxCarouselState().noted()) {
                    page("A") { ArxText("A") }
                    page("B") { ArxText("B") }
                }
                ArxKeypad(secret = false, state = rememberArxKeypadState().noted())
                ArxAlert("A", canClose = true, state = rememberArxAlertState().noted())
                ArxTransport(state = rememberArxTransportState().noted())
                ArxList(5, state = rememberArxListState().noted()) { ArxListItem("$it") }
                ArxIpv4Field("A", state = rememberArxIpv4FieldState("10.0.0.1").noted())
                ArxIpv6Field("A", state = rememberArxIpv6FieldState().noted())
                ArxPrefixField("A", state = rememberArxPrefixFieldState().noted())
                ArxMaskField("A", state = rememberArxMaskFieldState().noted())
                ArxCidrField("A", state = rememberArxCidrFieldState().noted())
                ArxPortField("A", state = rememberArxPortFieldState().noted())
                ArxMacField("A", state = rememberArxMacFieldState().noted())
                ArxHostField("A", state = rememberArxHostFieldState("nas").noted())
                ArxColorField("A", state = rememberArxColorFieldState().noted())
                ArxAlphaSlider("A", state = rememberArxAlphaSliderState(40).noted())
                ArxChannels("A", space = ColorSpace.Hsv, state = rememberArxChannelsState("#3d9bff").noted())
                ArxSwatches(listOf(Swatch("#f00"), Swatch("#0f0")), state = rememberArxSwatchesState("#0f0").noted())
                ArxColorWell("A", state = rememberArxColorWellState().noted())
                ArxTextField("A", state = rememberArxTextFieldState("ab").noted())
                ArxSearchField("A", state = rememberArxSearchFieldState("ab").noted())
                ArxCodeField("A", state = rememberArxCodeFieldState().noted())
                ArxHexField("A", state = rememberArxHexFieldState().noted())
                ArxReadFirst("Mind the step. ".repeat(60), "Yes", state = rememberArxReadFirstState().noted())
                ArxDateField("A", state = rememberArxDateFieldState("2026-12-28").noted())
                ArxDateRange("A", state = rememberArxDateRangeState("2026-12-24/2026-12-28").noted())
                ArxDurationField("A", state = rememberArxDurationFieldState(90).noted())
                ArxTimeField("A", state = rememberArxTimeFieldState("06:45:30").noted())
                ArxLineChart(listOf(1f, 2f, 3f).map { ChartPoint("$it", it) }, label = "A", state = rememberArxLineChartState().noted())
                ArxBarChart(listOf(1f, 2f, 3f).map { ChartPoint("$it", it) }, label = "A", state = rememberArxBarChartState().noted())
                ArxLogView(lines = listOf("1", "2", "3"), rows = 1, state = rememberArxLogViewState().noted())
                ArxCodeBlock("1\n2\n3", rows = 1, state = rememberArxCodeBlockState().noted())
                ArxTree(listOf(TreeNode(label = "1"), TreeNode(label = "2", parent = "1")), label = "A", state = rememberArxTreeState().noted())
                ArxTransferList(listOf(TransferItem(label = "1"), TransferItem(label = "2")), label = "A", state = rememberArxTransferListState().noted())
                ArxTagField("A", state = rememberArxTagFieldState(listOf("1", "2")).noted())
    ArxComboBox(three, label = "A", state = rememberArxComboBoxState().noted())
                ArxStepper("A", state = rememberArxStepperState().noted())
                ArxPinPad(tries = 3, state = rememberArxPinPadState().noted())
                ArxGradientField("A", state = rememberArxGradientFieldState().noted())
                ArxCountdown(60000, { 0 }, state = rememberArxCountdownState().noted())
                ArxStopwatch({ 0 }, state = rememberArxStopwatchState().noted())
                ArxNowPlaying("A", "B", seconds = 100f, state = rememberArxNowPlayingState(20f).noted(), onSeek = {})
                ArxWeekdays("A", state = rememberArxWeekdaysState(listOf("friday")).noted())
                ArxDatePicker("A", state = rememberArxDatePickerState("2026-01-31").noted())
                ArxPad("A", state = rememberArxPadState(3f, 4f).noted())
                ArxReorderList(three, rememberArxReorderListState().noted(), label = "A")
                ArxPager(9, state = rememberArxPagerState(3).noted())
                ArxBottomBar(three, state = rememberArxBottomBarState().noted())
                ArxFader("A", state = rememberArxFaderState().noted())
                ArxCell("A", state = rememberArxCellState().noted())
                ArxCellGrid(three, three, state = rememberArxCellGridState().noted())
                ArxEnvelope("A", state = rememberArxEnvelopeState().noted())
                ArxWaveform("A", state = rememberArxWaveformState(1f, 9f).noted())
                ArxKeys(state = rememberArxKeysState().noted())
                ArxStepSequencer(state = rememberArxStepSequencerState().noted())
                ArxPianoRoll(state = rememberArxPianoRollState(listOf(RollNote())).noted())
                ArxScaleChooser("A", state = rememberArxScaleChooserState().noted())
                ArxMixerStrip("A", state = rememberArxMixerStripState().noted())
                ArxNoteField("A", state = rememberArxNoteFieldState().noted())
                ArxMidiMonitor(rows = 1, state = rememberArxMidiMonitorState().noted())
                ArxAltimeter("A", 954f, state = rememberArxAltimeterState(1020f).noted()) {}
                ArxMpeKeys(state = rememberArxMpeKeysState().noted())
                ArxXyField(listOf(XyTarget("a"), XyTarget("b"), XyTarget("c")), rememberArxXyFieldState().noted())
                ArxXyzSurface(rememberArxXyzSurfaceState().noted(), mode = SurfaceMode.Faders)
                ArxCardHand(listOf(HandCard(card = "QH"), HandCard(card = "9S")), picks = true, state = rememberArxCardHandState().noted())
            }
        }
        fun read() = made.mapValues { (_, one) -> one.save() }
        val before = rule.runOnIdle { read() }
        rule.runOnIdle {
            for (one in made.values) {
                when (one) {
                    is ArxPageState -> one.scrollBy(300.dp)
                    is ChoosingState<*> -> one.activate(2)
                    is SelectingState<*> -> one.pick(2)
                    is ArxPinPadState -> one.wrong()
                    is ArxEnvelopeState -> one.set("attack", 20f, null)
                    is ArxWaveformState -> one.setMark("start", 5f)
                    is ArxKeysState -> one.setOctave(2)
                    is ArxMpeKeysState -> one.setOctave(2)
                    is ArxXyFieldState -> {
                        one.set("c", 30f)
                        one.choose("c", "a")
                    }
                    is ArxXyzSurfaceState -> one.setFader("fader-2", 0.4f)
                    is ArxPianoRollState -> one.setNotes(listOf(RollNote(note = 50)))
                    is ArxScaleChooserState -> one.set(3, "dorian")
                    is ArxMixerStripState -> one.setLevel(-6f)
                    is ArxMidiMonitorState -> one.add(MidiEvent())
                    is ArxDatePickerState -> one.setValue("2026-02-28")
                    is ArxAltimeterState -> one.setReference(1000f)
                    is ArxReorderListState -> one.perform(one.id + "-up", Operation.Invoke("c"))
                    is ArxTagFieldState -> one.setTags(listOf("3"))
                    is ArxKeypadState, is ArxAlertState, is ArxSwatchesState -> one.activate(0)
                    is ArxColorWellState -> one.setValue("#123456")
                    is CountingState<*> -> one.stop()
                    is ChartState<*>, is ArxLogViewState -> one.turned(-1)
                    is ArxNowPlayingState -> {
                        one.turned(1)
                        one.transport.activate(0)
                    }
                    else -> if (one.holds) one.turned(1) else one.activate(0)
                }
            }
        }
        rule.waitForIdle()
        val changed = rule.runOnIdle { read() }
        for ((name, value) in changed) assertTrue(name, before[name] != value)
        val old = made.toMap()
        tester.emulateSavedInstanceStateRestore()
        rule.waitForIdle()
        for ((name, one) in made) assertFalse(name, one === old[name])
        assertEquals(changed, rule.runOnIdle { read() })
        // Each class that holds something was among them
        val holds = Catalogue.built.filter { (Blueprint.of(Catalogue.least(it)).on(Stage(), null) {} as ComponentState<*>).save() != null }
        assertEquals(holds.map { it.text("name") }.toSet() + setOf("keypad", "alert"), made.keys - setOf("list").filter { it !in holds.map { one -> one.text("name") } }.toSet())
    }

    @Test
    fun aSecretIsNotWrittenDown() {
        lateinit var keys: ArxKeypadState
        val tester = tested { ArxKeypad(state = rememberArxKeypadState().also { keys = it }) }
        rule.runOnIdle { keys.activate(3) }
        tester.emulateSavedInstanceStateRestore()
        assertEquals("", rule.runOnIdle { keys.entered })
    }

    @Test
    fun dataKeepsChangesOnlyIfItIsToldTo() {
        val data = Blueprint.of(Json.parseToJsonElement("""{"component":"slider","label":"Level","value":40,"on_change":true}""").jsonObject)
        val told = mutableListOf<Event>()
        var keeps by mutableStateOf(false)
        val tester = StateRestorationTester(rule)
        lateinit var now: Stage
        tester.setContent {
            ArxStage(animate = false) {
                now = LocalStage.current
                key(keeps) { ArxFromData(data, keepsChanges = keeps, onEvent = { told += it }) }
            }
        }
        fun level() = rule.runOnIdle { now.registry.list().single().value }
        fun turn() {
            rule.runOnIdle { now.registry.operate("level", Operation.Nudge(1)) }
            rule.waitForIdle()
        }
        turn()
        assertEquals(40f, level())
        assertEquals("level", told.single().component)
        keeps = true
        turn()
        assertEquals(41f, level())
        tester.emulateSavedInstanceStateRestore()
        assertEquals(41f, level())
    }

    @Test
    fun aStageThatIsMadeAgainHasOtherKeys() {
        lateinit var now: Stage
        val tester = StateRestorationTester(rule)
        tester.setContent {
            ArxStage(animate = false) {
                now = LocalStage.current
                ArxButton("Delete")
            }
        }
        val seen = rule.runOnIdle { now.registry.key }
        tester.emulateSavedInstanceStateRestore()
        assertEquals(Outcome.Stale, rule.runOnIdle { now.registry.operate("delete", Operation.Invoke(), seen) })
    }

    @Test
    fun anAppThatDoesntListenDoesntLoseWhatItSaid() {
        val on = ArxToggleState()
        show { ArxToggle("Wi-Fi", true, state = on) }
        rule.onNodeWithContentDescription("Wi-Fi").performSemanticsAction(SemanticsActions.OnClick)
        rule.waitForIdle()
        assertTrue(on.on)
    }

    @Test
    fun manyTurnsBetweenTwoCompositionsAllCount() {
        var v by mutableFloatStateOf(50f)
        show {
            ArxSlider("Volume", v) { v = it }
            ArxButton("Ok")
        }
        rule.runOnIdle {
            stage.press()
            stage.press()
            repeat(5) { stage.turn(1) }
        }
        assertEquals(55f, rule.runOnIdle { v })
    }

    // --- A screen reader

    /** Every number and every place in a list can be set by the action that a screen reader has for it. */
    @Test
    fun aScreenReaderSetsEveryRange() {
        val span = ArxRangeSliderState()
        val wake = ArxTimePickerState()
        val lamp = ArxColorPickerState()
        val songs = ArxListState()
        val brew = ArxWheelState()
        val now = ArxNowPlayingState()
        val stars = ArxRatingState()
        val rooms = ArxCarouselState()
        show {
            ArxPage {
                ArxRangeSlider("Span", state = span)
                ArxTimePicker(label = "Wake", state = wake)
                ArxColorPicker(label = "Lamp", state = lamp)
                ArxList(5, title = "Songs", state = songs) { ArxListItem("Song $it") }
                ArxWheel(listOf("A", "B", "C"), label = "Brew", state = brew)
                ArxRating(label = "Stars", state = stars)
                ArxCarousel(label = "Rooms", state = rooms) {
                    page("A") { ArxText("a") }
                    page("B") { ArxText("b") }
                }
                ArxNowPlaying("Night", "Them", seconds = 100f, state = now, onSeek = {})
            }
        }
        fun set(label: String, to: Float) = rule.onNode(hasContentDescription(label) and SemanticsMatcher.keyIsDefined(SemanticsActions.SetProgress))
            .performSemanticsAction(SemanticsActions.SetProgress) { act -> assertEquals(to.isFinite(), act(to)) }
        set("Span to", 90f)
        set("Span from", 10f)
        assertTrue("${span.low} ${span.high}", span.low == 10f && span.high == 90f)
        set("Wake, minutes", 30f)
        set("Wake, hours", 7f)
        assertTrue(wake.hour == 7 && wake.minute == 30)
        set("Lamp, lightness", 80f)
        set("Lamp, hue", 200f)
        assertTrue(lamp.hue == 200 && lamp.light == 80)
        set("Songs", 3f)
        assertEquals(3, songs.now)
        set("Brew", 2f)
        assertEquals(2, brew.chosen)
        set("Stars", 4f)
        assertEquals(4f, stars.value)
        set("Rooms", 1f)
        assertEquals(1, rooms.now)
        set("Position", 60f)
        assertEquals(60f, rule.runOnIdle { now.describe().single().value })
        assertFalse(stage.held) // The dial has nothing to do with it
        set("Stars", Float.NaN)
        assertEquals(4f, stars.value)
    }

    @Test
    fun aDialogIsReadWithItsText() {
        show { ArxDialog("Delete it?", "It is gone from everywhere.", buttons = listOf(ArxDialogButton("Keep"))) }
        rule.onNode(SemanticsMatcher.expectValue(SemanticsProperties.PaneTitle, "Delete it? It is gone from everywhere.")).assertExists()
    }

    // --- Keys

    @Test
    fun aRangeReachedByTabIsHeldAtOnceAndTabLeavesIt() {
        val a = ArxSliderState(10f)
        val b = ArxSliderState(20f)
        show {
            ArxPage {
                ArxSlider("A", state = a)
                ArxButton("Go")
                ArxSlider("B", state = b)
            }
        }
        fun press(key: Key) = screen.performKeyInput { pressKey(key) }
        press(Key.Tab)
        assertTrue(stage.held && stage.focused === a)
        press(Key.DirectionRight)
        press(Key.DirectionUp) // Up is more, as for sliders everywhere
        assertEquals(12f, a.value)
        press(Key.DirectionDown)
        assertEquals(11f, a.value)
        press(Key.Tab)
        assertTrue(!stage.held && stage.focused?.id == "go")
        press(Key.Tab)
        press(Key.DirectionLeft)
        assertEquals(19f, b.value)
        screen.performKeyInput { withKeyDown(Key.ShiftLeft) { pressKey(Key.Tab) } }
        assertEquals("go", stage.focused?.id)
        press(Key.Tab)
        press(Key.Tab) // Out of it
        assertTrue(!stage.held && !stage.showsFocus && stage.focused == null)
        assertTrue(a.value == 11f && b.value == 19f)
    }

    @Test
    fun backGoesOnlyFromWhatItsKeyWentDownFor() {
        var asks by mutableStateOf(false)
        show {
            ArxPage { ArxButton("Go") }
            if (asks) ArxDialog("Sure?", buttons = listOf(ArxDialogButton("Yes")), onClosed = { asks = false })
        }
        screen.performKeyInput { keyDown(Key.Back) }
        asks = true // Comes just then
        rule.waitForIdle()
        screen.performKeyInput { keyUp(Key.Back) }
        assertEquals(2, rule.runOnIdle { stage.registry.contexts.size })
        screen.performKeyInput { pressKey(Key.Back) }
        assertEquals(1, rule.runOnIdle { stage.registry.contexts.size })
    }

    // --- Fingers

    private fun middle(one: Component): Offset = rule.runOnIdle { stage.locate!!(one, Offset(one.wide / 2, one.tall / 2 + 15))!! }

    private fun dragThen(use: () -> Unit) {
        val level = ArxSliderState(50f)
        var told = 0
        var enabled by mutableStateOf(true)
        var asks by mutableStateOf(false)
        show {
            ArxPage { ArxSlider("Level", enabled = enabled, state = level) { told++ } }
            if (asks) ArxDialog("Sure?", buttons = listOf(ArxDialogButton("Yes")))
        }
        for (change in listOf({ enabled = false }, { asks = true })) {
            val at = middle(level)
            screen.performTouchInput {
                down(at)
                moveBy(Offset(30f, 0f))
                moveBy(Offset(10f, 0f))
            }
            assertTrue(told > 0)
            change()
            rule.waitForIdle()
            use()
            val before = level.value
            told = 0
            screen.performTouchInput {
                moveBy(Offset(30f, 0f))
                up()
            }
            rule.waitForIdle()
            assertTrue(told == 0 && level.value == before && !rule.runOnIdle { stage.held })
            enabled = true
            rule.waitForIdle()
        }
    }

    @Test
    fun aFingerDoesntReachWhatIsDisabledOrCoveredUnderIt() = dragThen {}

    @Test
    fun aWheelThatIsDisabledUnderAFingerComesToRest() {
        val brew = ArxWheelState(1)
        show { ArxWheel(listOf("A", "B", "C", "D"), state = brew) }
        val at = middle(brew)
        screen.performTouchInput {
            down(at)
            moveBy(Offset(0f, -40f))
            moveBy(Offset(0f, -40f))
        }
        rule.runOnIdle { brew.enabled = false }
        screen.performTouchInput {
            moveBy(Offset(0f, -10f))
            up()
        }
        rule.waitForIdle()
        assertEquals(1, brew.chosen)
        assertTrue(!rule.runOnIdle { stage.held })
    }

    @Test
    fun aTapOnAPopoverLetsGoOfWhatIsHeldInIt() {
        val go = ArxButtonState()
        val level = ArxSliderState(5f)
        show {
            ArxPage { ArxButton("Go", state = go) }
            ArxPopover(go) {
                ArxSlider("Level", state = level)
                ArxButton("Ok")
            }
        }
        rule.runOnIdle { stage.focus(level, hold = true) }
        val panel = rule.runOnIdle { (stage.floating.single() as Overlay<*>).panel }
        screen.performTouchInput { click(Offset(panel.x + 6, panel.y + 40)) }
        assertFalse(rule.runOnIdle { stage.held })
        assertEquals(1, stage.floating.size)
    }

    // --- Time

    @Test
    fun aToastWithSomethingToPressStaysWhileItHasTheFocus() {
        var undone = 0
        var closed = 0
        rule.mainClock.autoAdvance = false
        rule.setContent {
            ArxStage(stage = stage, animate = false) {
                ArxPage {
                    ArxButton("One")
                    ArxButton("Two")
                }
                ArxToast("Archived", action = "Undo", ms = 1000, onAction = { undone++ }, onClosed = { closed++ })
            }
        }
        rule.mainClock.advanceTimeByFrame()
        rule.runOnUiThread { stage.turnTo(stage.find("undo") ?: error("no toast")) }
        rule.mainClock.advanceTimeBy(20_000)
        assertEquals(0, closed)
        rule.runOnUiThread { stage.press() }
        rule.mainClock.advanceTimeBy(100)
        assertTrue(undone == 1 && closed == 1)
        // What was pressed has gone: the next press only shows where the dial is
        rule.runOnUiThread { stage.press() }
        assertEquals("one", stage.focused?.id)
    }

    @Test
    fun aToastGoesOnceTheDialIsElsewhere() {
        var closed = 0
        rule.mainClock.autoAdvance = false
        rule.setContent {
            ArxStage(stage = stage, animate = false) {
                ArxPage { ArxButton("One") }
                ArxToast("Archived", action = "Undo", ms = 1000, onClosed = { closed++ })
            }
        }
        rule.mainClock.advanceTimeByFrame()
        rule.runOnUiThread { stage.turnTo(stage.find("undo") ?: error("no toast")) }
        rule.mainClock.advanceTimeBy(20_000)
        rule.runOnUiThread { stage.turnTo(stage.find("one") ?: error("no button")) }
        rule.mainClock.advanceTimeBy(100)
        assertEquals(1, closed)
    }

    @Test
    fun aPageThatIsSaidHasItsKey() {
        var page by mutableStateOf("a")
        rule.setContent { ArxStage(stage = stage, page = page, animate = false) { ArxButton("Delete") } }
        val a = rule.runOnIdle { stage.registry.key }
        assertEquals("main#0", a)
        page = "b"
        rule.waitForIdle()
        assertFalse(a == rule.runOnIdle { stage.registry.key })
    }
}
