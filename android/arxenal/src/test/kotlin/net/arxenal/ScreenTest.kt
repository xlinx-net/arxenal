package net.arxenal

import android.graphics.Bitmap
import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.click
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performKeyInput
import androidx.compose.ui.test.performRotaryScrollInput
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.pressKey
import androidx.compose.ui.test.swipe
import androidx.compose.ui.test.swipeUp
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import java.io.File
import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** The same on a screen: what is composed, touched, read out and drawn. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
@OptIn(ExperimentalTestApi::class)
class ScreenTest {
    @get:Rule
    val rule = createComposeRule()

    private val stage = Stage()

    private fun show(round: Boolean = true, animate: Boolean = false, skin: Skin = Skins.graphite, content: @Composable () -> Unit) {
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) {
                ArxStage(stage = stage, round = round, animate = animate, skin = skin, content = content)
            }
        }
        rule.waitForIdle()
    }

    private fun find(id: String) = rule.runOnIdle { stage.registry.list().find { it.id == id } }

    private val screen get() = rule.onNodeWithTag("screen")

    // Where a stop of a component is on the screen
    private fun middle(one: Component, stop: Int = 0): Offset = rule.runOnIdle {
        val box = one.stopBox(stop)
        stage.locate!!(one, Offset(box.cx, box.cy))!!
    }

    private fun tap(at: Offset) = screen.performTouchInput { click(at) }

    @Test
    fun everyComponentCanBeDrawnInEverySkinAndShape() {
        var data by mutableStateOf(Catalogue.most(Catalogue.built.first()))
        var round by mutableStateOf(true)
        var small by mutableStateOf(false)
        rule.setContent {
            Frame(Modifier.requiredSize(if (small) 128.dp else 466.dp, if (small) 64.dp else 466.dp).testTag("screen")) {
                ArxStage(stage = stage, round = round && !small, animate = false) {
                    key(data) {
                        ArxFromData(Blueprint.of(data), content = if (data.text("component") in HOLDS) ({ ArxText("Inside") }) else null)
                    }
                }
            }
        }
        for (one in Catalogue.built) {
            data = Catalogue.most(one)
            for (shape in 0..2) {
                round = shape == 0
                small = shape == 2
                for (skin in Skins.all) {
                    rule.runOnIdle { stage.skin = skin }
                    screen.captureToImage()
                }
            }
        }
    }

    @Test
    fun fingers() {
        var presses = 0
        var volume = 0f
        val go = ArxButtonState()
        val loud = ArxSliderState()
        show {
            ArxPage(title = "Lamp") {
                ArxButton("Go", state = go) { presses++ }
                ArxSlider("Volume", 40f, state = loud) { volume = it }
                for (i in 1..12) ArxRow("Row $i", onPress = {})
            }
        }
        tap(middle(go))
        assertEquals(1, presses)
        val at = middle(loud) + Offset(0f, 15f)
        screen.performTouchInput { swipe(at, at + Offset(60f, 0f), 300) }
        assertTrue("$volume", volume in 55f..80f)
        assertTrue(rule.runOnIdle { stage.held })
        // Up and down is for the page, also from the slider
        val before = volume
        screen.performTouchInput { swipe(at, at - Offset(0f, 100f), 300) }
        assertEquals(before, volume)
        assertTrue(middle(loud).y < at.y - 20)
        // A tap beside it lets go
        tap(Offset(20f, 233f))
        assertFalse(rule.runOnIdle { stage.held })
    }

    @Test
    fun keysAndACrownAreTheDial() {
        var presses = 0
        val loud = ArxSliderState(40f)
        show {
            ArxPage {
                ArxButton("Go") { presses++ }
                ArxSlider("Volume", state = loud)
            }
        }
        screen.performKeyInput { pressKey(Key.DirectionDown) }
        assertEquals("go", rule.runOnIdle { stage.focused?.id })
        screen.performKeyInput { pressKey(Key.Enter) }
        assertEquals(1, presses)
        screen.performKeyInput {
            pressKey(Key.DirectionDown)
            pressKey(Key.DirectionCenter)
            pressKey(Key.DirectionRight)
        }
        assertEquals(41f, loud.value)
        screen.performRotaryScrollInput { rotateToScrollVertically(1000f) }
        assertTrue(loud.value > 41f)
        assertTrue(rule.runOnIdle { stage.held })
        screen.performKeyInput { pressKey(Key.Escape) }
        assertFalse(rule.runOnIdle { stage.held })
    }

    @Test
    fun turningBringsWhatHasTheFocusIntoView() {
        val rows = (1..14).map { ArxRowState() }
        show { ArxPage(title = "Many") { rows.forEachIndexed { i, one -> ArxRow("Row $i", state = one, onPress = {}) } } }
        rule.runOnIdle { repeat(14) { stage.turn(1) } }
        assertEquals("row-13", rule.runOnIdle { stage.focused?.id })
        assertTrue(middle(rows[13]).y < 466)
        rule.runOnIdle { stage.turn(1) } // Beyond the last control there may be something to read
        // Whoever uses the dial for the first time after scrolling starts with what is seen
        screen.performTouchInput { swipeUp() }
        assertTrue(middle(rows[0]).y < 0)
    }

    @Test
    fun aScreenReaderFindsEveryControl() {
        var volume = 0f
        var period = -1
        show {
            ArxPage(title = "Lamp") {
                ArxToggle("Light", width = Width.Fill)
                ArxSlider("Volume", 40f, unit = "%") { volume = it }
                ArxSegmented(listOf(Choice("Day"), Choice("Week")), label = "Period") { period = it }
                ArxButton("Off", enabled = false)
            }
        }
        rule.onNodeWithContentDescription("Light").assertIsOff().performSemanticsAction(SemanticsActions.OnClick)
        rule.onNodeWithContentDescription("Light").assertIsOn()
        val slider = rule.onNodeWithContentDescription("Volume")
        assertEquals("40%", slider.fetchSemanticsNode().config[SemanticsProperties.StateDescription])
        slider.performSemanticsAction(SemanticsActions.SetProgress) { set -> assertTrue(set(70f)) }
        assertEquals(70f, volume)
        rule.onNodeWithContentDescription("Week").performSemanticsAction(SemanticsActions.OnClick)
        rule.onNodeWithContentDescription("Week").assertIsSelected()
        assertEquals(1, period)
        rule.onNodeWithContentDescription("Off").assertIsNotEnabled()
        // The parts of a component are where they are drawn
        rule.onNodeWithContentDescription("Day").performClick()
        assertEquals(0, period)
    }

    @Test
    fun dialogsComeAndGo() {
        var asks by mutableStateOf(false)
        var closed = 0
        var gone = 0
        show {
            ArxPage { ArxButton("Delete") { asks = true } }
            if (asks) {
                ArxDialog(
                    "Delete it?",
                    "It is gone from everywhere.",
                    icon = Icons.trash,
                    buttons = listOf(ArxDialogButton("Keep"), ArxDialogButton("Really", Tone.Danger, onPress = { gone++ })),
                    onClosed = {
                        asks = false
                        closed++
                    },
                )
            }
        }
        rule.runOnIdle { stage.registry.operate("delete", Operation.Invoke()) }
        assertNotNull(find("keep"))
        assertNull(find("delete"))
        rule.onNodeWithContentDescription("Delete").assertDoesNotExist() // Covered for a screen reader too
        tap(Offset(233f, 60f)) // On it
        assertNotNull(find("keep"))
        rule.onNodeWithContentDescription("Really").performSemanticsAction(SemanticsActions.OnClick)
        assertTrue(gone == 1 && closed == 1)
        assertNotNull(find("delete"))
        rule.runOnIdle {
            stage.registry.operate("delete", Operation.Invoke())
        }
        rule.waitForIdle()
        rule.runOnIdle { stage.back() }
        assertTrue(closed == 2 && gone == 1)
    }

    @Test
    fun aSheetHoldsControlsAndASelectOpensAList() {
        var scene = 0
        val low = ArxSheetState()
        show {
            ArxPage { ArxSelect(listOf(Choice("Reading"), Choice("Movie")), label = "Scene") { scene = it } }
            ArxSheet("Lamp", state = low) { ArxSlider("Brightness", 60f) }
        }
        assertNotNull(find("brightness"))
        assertNull(find("scene"))
        rule.runOnIdle { stage.back() }
        assertNull(find("brightness"))
        rule.onNodeWithContentDescription("Scene").performSemanticsAction(SemanticsActions.OnClick)
        rule.waitForIdle()
        assertEquals("scene", rule.runOnIdle { stage.registry.contexts.last().owner })
        rule.onNodeWithContentDescription("Movie").performSemanticsAction(SemanticsActions.OnClick)
        assertEquals(1, scene)
        assertEquals("Scene: Movie", find("scene")?.label)
    }

    @Test
    fun aToastGoesAwayByItself() {
        var closed = 0
        rule.mainClock.autoAdvance = false
        show { ArxToast("Saved", ms = 1000, onClosed = { closed++ }) }
        rule.mainClock.advanceTimeByFrame()
        assertEquals(1, stage.floating.size)
        rule.mainClock.advanceTimeBy(1100)
        assertTrue(stage.floating.isEmpty() && closed == 1)
    }

    @Test
    fun changesAreToldOnceForManyTogether() {
        var told = 0
        val light = ArxToggleState()
        val loud = ArxSliderState()
        show {
            ArxPage {
                ArxToggle("Light", state = light)
                ArxSlider("Volume", state = loud)
            }
        }
        rule.runOnIdle {
            stage.registry.onChange { told++ }
            light.setOn(true)
            loud.setValue(3f)
            loud.setValue(4f)
        }
        rule.waitForIdle()
        assertEquals(1, told)
    }

    @Test
    fun aComponentThatIsAddedLaterIsInItsPlace() {
        var more by mutableStateOf(false)
        show {
            ArxPage {
                ArxButton("First")
                if (more) ArxButton("Second")
                ArxButton("Third")
            }
        }
        more = true
        rule.waitForIdle()
        assertEquals(listOf("first", "second", "third"), rule.runOnIdle { stage.registry.list().map { it.id } })
        more = false
        rule.waitForIdle()
        assertEquals(listOf("first", "third"), rule.runOnIdle { stage.registry.list().map { it.id } })
    }

    @Test
    fun aCarouselShowsThePageThatTheDialGoesTo() {
        val rooms = ArxCarouselState()
        show {
            ArxPage {
                ArxCarousel(label = "Rooms", state = rooms) {
                    page("Kitchen") { ArxButton("Oven") }
                    page("Attic") { ArxButton("Fan") }
                }
            }
        }
        assertEquals(listOf("rooms", "oven", "fan"), rule.runOnIdle { stage.registry.list().map { it.id } })
        rule.runOnIdle { repeat(3) { stage.turn(1) } }
        assertEquals(1, rooms.now)
        val at = middle(rooms)
        screen.performTouchInput { swipe(at + Offset(-80f, -90f), at + Offset(80f, -90f), 300) }
        assertEquals(0, rule.runOnIdle { rooms.now })
    }

    // The catalogue's defaults are checked on the options. A composable has to have the same ones.
    @Test
    fun composablesHaveTheDefaultsOfTheirOptions() {
        val about = ArxSpinnerState()
        val all = listOf<Triple<ComponentState<*>, Any, @Composable (ComponentState<*>) -> Unit>>(
            Triple(ArxPageState(), ArxPageOptions()) { ArxPage(state = it as ArxPageState) {} },
            Triple(ArxButtonState(), ArxButtonOptions()) { ArxButton("", state = it as ArxButtonState) },
            Triple(ArxIconButtonState(), ArxIconButtonOptions(Icons.heart, "Like", null)) {
                ArxIconButton(Icons.heart, "Like", null, state = it as ArxIconButtonState)
            },
            Triple(ArxSegmentedState(), ArxSegmentedOptions()) { ArxSegmented(emptyList(), 0, state = it as ArxSegmentedState) },
            Triple(ArxToggleState(), ArxToggleOptions()) { ArxToggle("", false, state = it as ArxToggleState) },
            Triple(ArxCheckboxState(), ArxCheckboxOptions()) { ArxCheckbox("", false, state = it as ArxCheckboxState) },
            Triple(ArxRadioState(), ArxRadioOptions()) { ArxRadio(emptyList(), 0, state = it as ArxRadioState) },
            Triple(ArxChipState(), ArxChipOptions()) { ArxChip("", false, state = it as ArxChipState) },
            Triple(ArxSliderState(), ArxSliderOptions()) { ArxSlider("", 0f, state = it as ArxSliderState) },
            Triple(ArxRangeSliderState(), ArxRangeSliderOptions()) { ArxRangeSlider("", 25f, 75f, state = it as ArxRangeSliderState) },
            Triple(ArxDialState(), ArxDialOptions()) { ArxDial("", 0f, state = it as ArxDialState) },
            Triple(ArxNumberState(), ArxNumberOptions()) { ArxNumber("", 0f, state = it as ArxNumberState) },
            Triple(ArxRatingState(), ArxRatingOptions()) { ArxRating(0, state = it as ArxRatingState) },
            Triple(ArxProgressState(), ArxProgressOptions()) { ArxProgress(0f, state = it as ArxProgressState) },
            Triple(ArxProgressRingState(), ArxProgressRingOptions()) { ArxProgressRing(0f, state = it as ArxProgressRingState) },
            Triple(ArxGaugeState(), ArxGaugeOptions()) { ArxGauge(0f, state = it as ArxGaugeState) },
            Triple(ArxSpinnerState(), ArxSpinnerOptions()) { ArxSpinner(state = it as ArxSpinnerState) },
            Triple(ArxSkeletonState(), ArxSkeletonOptions(ArxSkeletonShape.Box)) { ArxSkeleton(ArxSkeletonShape.Box, state = it as ArxSkeletonState) },
            Triple(ArxStatState(), ArxStatOptions()) { ArxStat("", "", state = it as ArxStatState) },
            Triple(ArxSparklineState(), ArxSparklineOptions()) { ArxSparkline(emptyList(), state = it as ArxSparklineState) },
            Triple(ArxBadgeState(), ArxBadgeOptions()) { ArxBadge("", state = it as ArxBadgeState) },
            Triple(ArxAvatarState(), ArxAvatarOptions()) { ArxAvatar("", state = it as ArxAvatarState) },
            Triple(ArxCardState(), ArxCardOptions()) { ArxCard(state = it as ArxCardState) },
            Triple(ArxRowState(), ArxRowOptions()) { ArxRow("", false, state = it as ArxRowState) },
            Triple(ArxSectionState(), ArxSectionOptions("Home")) { ArxSection("Home", state = it as ArxSectionState) },
            Triple(ArxDividerState(), ArxDividerOptions()) { ArxDivider(state = it as ArxDividerState) },
            Triple(ArxTextState(), ArxTextOptions()) { ArxText("", state = it as ArxTextState) },
            Triple(ArxAlertState(), ArxAlertOptions()) { ArxAlert("", state = it as ArxAlertState) },
            Triple(ArxEmptyState(), ArxEmptyOptions()) { ArxEmpty("", state = it as ArxEmptyState) },
            Triple(ArxTimelineState(), ArxTimelineOptions(emptyList())) { ArxTimeline(emptyList(), state = it as ArxTimelineState) },
            Triple(ArxStepsState(), ArxStepsOptions(emptyList())) { ArxSteps(emptyList(), 0, state = it as ArxStepsState) },
            Triple(ArxBreadcrumbState(), ArxBreadcrumbOptions("Way", emptyList())) {
                ArxBreadcrumb("Way", emptyList(), state = it as ArxBreadcrumbState)
            },
            Triple(ArxTableState(), ArxTableOptions()) { ArxTable(emptyList(), state = it as ArxTableState) },
            Triple(ArxTabsState(), ArxTabsOptions()) { ArxTabs(emptyList(), 0, state = it as ArxTabsState) },
            Triple(ArxDotsState(), ArxDotsOptions(3)) { ArxDots(3, 0, state = it as ArxDotsState) },
            Triple(ArxCarouselState(), ArxCarouselOptions()) { ArxCarousel(0, state = it as ArxCarouselState) {} },
            Triple(ArxListState(), ArxListOptions()) { ArxList(0, state = it as ArxListState) },
            Triple(ArxWheelState(), ArxWheelOptions()) { ArxWheel(emptyList(), 0, state = it as ArxWheelState) },
            Triple(ArxSelectState(), ArxSelectOptions()) { ArxSelect(emptyList(), 0, state = it as ArxSelectState) },
            Triple(ArxMenuState(), ArxMenuOptions()) { ArxMenu(emptyList(), state = it as ArxMenuState) },
            Triple(ArxRadialState(), ArxRadialOptions()) { ArxRadial(emptyList(), state = it as ArxRadialState) },
            Triple(ArxAccordionState(), ArxAccordionOptions()) { ArxAccordion("", false, state = it as ArxAccordionState) },
            Triple(ArxDialogState(), ArxDialogOptions()) { ArxDialog(state = it as ArxDialogState) },
            Triple(ArxSheetState(), ArxSheetOptions()) { ArxSheet(state = it as ArxSheetState) {} },
            Triple(ArxPopoverState(), ArxPopoverOptions(about)) { ArxPopover(about, state = it as ArxPopoverState) {} },
            Triple(ArxChooserState(), ArxChooserOptions()) { ArxChooser(state = it as ArxChooserState) },
            Triple(ArxToastState(), ArxToastOptions()) { ArxToast(state = it as ArxToastState) },
            Triple(ArxHintState(), ArxHintOptions(about, "Why")) { ArxHint(about, "Why", state = it as ArxHintState) },
            Triple(ArxKeypadState(), ArxKeypadOptions()) { ArxKeypad(state = it as ArxKeypadState) },
            Triple(ArxTimePickerState(), ArxTimePickerOptions()) { ArxTimePicker(0, 0, state = it as ArxTimePickerState) },
            Triple(ArxColorPickerState(), ArxColorPickerOptions()) { ArxColorPicker(0, 50, state = it as ArxColorPickerState) },
            Triple(ArxCalendarState(), ArxCalendarOptions()) { ArxCalendar(LocalDate.of(2000, 1, 1), state = it as ArxCalendarState) },
            Triple(ArxTransportState(), ArxTransportOptions()) { ArxTransport(false, state = it as ArxTransportState) },
            Triple(ArxNowPlayingState(), ArxNowPlayingOptions()) { ArxNowPlaying("", "", 0f, state = it as ArxNowPlayingState) },
            Triple(ArxIpv4FieldState(), ArxIpv4FieldOptions()) { ArxIpv4Field("", "", state = it as ArxIpv4FieldState) },
            Triple(ArxIpv6FieldState(), ArxIpv6FieldOptions()) { ArxIpv6Field("", "::", state = it as ArxIpv6FieldState) },
            Triple(ArxPrefixFieldState(), ArxPrefixFieldOptions()) { ArxPrefixField("", -1, state = it as ArxPrefixFieldState) },
            Triple(ArxMaskFieldState(), ArxMaskFieldOptions()) { ArxMaskField("", "255.255.255.0", state = it as ArxMaskFieldState) },
            Triple(ArxCidrFieldState(), ArxCidrFieldOptions()) { ArxCidrField("", "192.168.1.0/24", state = it as ArxCidrFieldState) },
            Triple(ArxPortFieldState(), ArxPortFieldOptions()) { ArxPortField("", 80, state = it as ArxPortFieldState) },
            Triple(ArxMacFieldState(), ArxMacFieldOptions()) { ArxMacField("", "00:00:00:00:00:00", state = it as ArxMacFieldState) },
            Triple(ArxHostFieldState(), ArxHostFieldOptions()) { ArxHostField("", "", state = it as ArxHostFieldState) },
            Triple(ArxColorFieldState(), ArxColorFieldOptions()) { ArxColorField("", "#000000", state = it as ArxColorFieldState) },
            Triple(ArxAlphaSliderState(), ArxAlphaSliderOptions()) { ArxAlphaSlider("", 100, state = it as ArxAlphaSliderState) },
            Triple(ArxChannelsState(), ArxChannelsOptions()) { ArxChannels("", "#000000", state = it as ArxChannelsState) },
            Triple(ArxColorWellState(), ArxColorWellOptions()) { ArxColorWell("", "#000000", state = it as ArxColorWellState) },
            Triple(ArxTextFieldState(), ArxTextFieldOptions()) { ArxTextField("", "", state = it as ArxTextFieldState) },
            Triple(ArxUnseenFieldState(), ArxUnseenFieldOptions()) { ArxUnseenField("", "", state = it as ArxUnseenFieldState) },
            Triple(ArxSecretFieldState(), ArxSecretFieldOptions()) { ArxSecretField("", "", state = it as ArxSecretFieldState) },
            Triple(ArxSearchFieldState(), ArxSearchFieldOptions()) { ArxSearchField("", "", state = it as ArxSearchFieldState) },
            Triple(ArxSwatchesState(), ArxSwatchesOptions()) { ArxSwatches(emptyList(), "", state = it as ArxSwatchesState) },
            Triple(ArxCodeFieldState(), ArxCodeFieldOptions()) { ArxCodeField("", state = it as ArxCodeFieldState) },
            Triple(ArxHexFieldState(), ArxHexFieldOptions()) { ArxHexField("", "", state = it as ArxHexFieldState) },
            Triple(ArxKeyboardState(), ArxKeyboardOptions()) { ArxKeyboard(state = it as ArxKeyboardState) },
            Triple(ArxSignalState(), ArxSignalOptions()) { ArxSignal(state = it as ArxSignalState) },
            Triple(ArxNetworkRowState(), ArxNetworkRowOptions()) { ArxNetworkRow("", state = it as ArxNetworkRowState) },
            Triple(ArxHoldToConfirmState(), ArxHoldToConfirmOptions()) { ArxHoldToConfirm("", state = it as ArxHoldToConfirmState) },
            Triple(ArxSlideToConfirmState(), ArxSlideToConfirmOptions()) { ArxSlideToConfirm("", state = it as ArxSlideToConfirmState) },
            Triple(ArxReadFirstState(), ArxReadFirstOptions()) { ArxReadFirst("", "", state = it as ArxReadFirstState) },
            Triple(ArxDateFieldState(), ArxDateFieldOptions()) { ArxDateField("", "", state = it as ArxDateFieldState) },
            Triple(ArxDateRangeState(), ArxDateRangeOptions()) { ArxDateRange("", "", state = it as ArxDateRangeState) },
            Triple(ArxTimeFieldState(), ArxTimeFieldOptions()) { ArxTimeField("", "", state = it as ArxTimeFieldState) },
            Triple(ArxDurationFieldState(), ArxDurationFieldOptions()) { ArxDurationField("", FieldNumber(0), state = it as ArxDurationFieldState) },
            Triple(ArxDurationFieldState(), ArxDurationFieldOptions()) { ArxDurationField("", 0, state = it as ArxDurationFieldState) },
            Triple(ArxCountdownState(), ArxCountdownOptions()) { ArxCountdown(60000, null, state = it as ArxCountdownState) },
            Triple(ArxStopwatchState(), ArxStopwatchOptions()) { ArxStopwatch(null, state = it as ArxStopwatchState) },
            Triple(ArxLineChartState(), ArxLineChartOptions()) { ArxLineChart(emptyList(), -1, state = it as ArxLineChartState) },
            Triple(ArxBarChartState(), ArxBarChartOptions()) { ArxBarChart(emptyList(), -1, state = it as ArxBarChartState) },
            Triple(ArxLevelMeterState(), ArxLevelMeterOptions()) { ArxLevelMeter("", 0f, state = it as ArxLevelMeterState) },
            Triple(ArxRangeBarState(), ArxRangeBarOptions()) { ArxRangeBar("", 0f, state = it as ArxRangeBarState) },
            Triple(ArxQrCodeState(), ArxQrCodeOptions()) { ArxQrCode("", state = it as ArxQrCodeState) },
            Triple(ArxLogViewState(), ArxLogViewOptions()) { ArxLogView(state = it as ArxLogViewState) },
            Triple(ArxKeyValuesState(), ArxKeyValuesOptions()) { ArxKeyValues(emptyList(), state = it as ArxKeyValuesState) },
            Triple(ArxCodeBlockState(), ArxCodeBlockOptions()) { ArxCodeBlock("", state = it as ArxCodeBlockState) },
            Triple(ArxBadgeRowState(), ArxBadgeRowOptions()) { ArxBadgeRow(emptyList(), state = it as ArxBadgeRowState) },
            Triple(ArxStepProgressState(), ArxStepProgressOptions()) { ArxStepProgress(emptyList(), 0, state = it as ArxStepProgressState) },
            Triple(ArxTreeState(), ArxTreeOptions()) { ArxTree(emptyList(), "", state = it as ArxTreeState) },
            Triple(ArxTransferListState(), ArxTransferListOptions()) { ArxTransferList(emptyList(), emptyList(), state = it as ArxTransferListState) },
            Triple(ArxTagFieldState(), ArxTagFieldOptions()) { ArxTagField("", emptyList(), state = it as ArxTagFieldState) },
            Triple(ArxComboBoxState(), ArxComboBoxOptions()) { ArxComboBox(emptyList(), -1, state = it as ArxComboBoxState) },
            Triple(ArxStepperState(), ArxStepperOptions()) { ArxStepper("", 0f, state = it as ArxStepperState) },
            Triple(ArxPinPadState(), ArxPinPadOptions()) { ArxPinPad(state = it as ArxPinPadState) },
            Triple(ArxGradientFieldState(), ArxGradientFieldOptions()) { ArxGradientField("", "", state = it as ArxGradientFieldState) },
            Triple(ArxLevelState(), ArxLevelOptions()) { ArxLevel("", null, state = it as ArxLevelState) },
            Triple(ArxAttitudeState(), ArxAttitudeOptions()) { ArxAttitude("", null, null, state = it as ArxAttitudeState) },
            Triple(ArxCompassState(), ArxCompassOptions()) { ArxCompass("", null, state = it as ArxCompassState) },
            Triple(ArxAxesState(), ArxAxesOptions()) { ArxAxes("", null, null, null, state = it as ArxAxesState) },
            Triple(ArxThermometerState(), ArxThermometerOptions()) { ArxThermometer("", null, state = it as ArxThermometerState) },
            Triple(ArxHygrometerState(), ArxHygrometerOptions()) { ArxHygrometer("", null, state = it as ArxHygrometerState) },
            Triple(ArxBarometerState(), ArxBarometerOptions()) { ArxBarometer("", null, state = it as ArxBarometerState) },
            Triple(ArxAltimeterState(), ArxAltimeterOptions()) { ArxAltimeter("", null, 1013.25f, state = it as ArxAltimeterState) },
            Triple(ArxAirQualityState(), ArxAirQualityOptions()) { ArxAirQuality(null, state = it as ArxAirQualityState) },
            Triple(ArxLightLevelState(), ArxLightLevelOptions()) { ArxLightLevel(null, state = it as ArxLightLevelState) },
            Triple(ArxWindState(), ArxWindOptions()) { ArxWind("", null, null, state = it as ArxWindState) },
            Triple(ArxBatteryState(), ArxBatteryOptions()) { ArxBattery("", null, state = it as ArxBatteryState) },
            Triple(ArxPowerMeterState(), ArxPowerMeterOptions()) { ArxPowerMeter("", null, null, null, state = it as ArxPowerMeterState) },
            Triple(ArxPositionState(), ArxPositionOptions()) { ArxPosition("", Fix.Unknown, state = it as ArxPositionState) },
            Triple(ArxDistanceState(), ArxDistanceOptions()) { ArxDistance("", null, state = it as ArxDistanceState) },
            Triple(ArxPresenceState(), ArxPresenceOptions()) { ArxPresence("", null, state = it as ArxPresenceState) },
            Triple(ArxTankState(), ArxTankOptions()) { ArxTank("", null, state = it as ArxTankState) },
            Triple(ArxScaleState(), ArxScaleOptions()) { ArxScale("", null, state = it as ArxScaleState) },
            Triple(ArxPulseState(), ArxPulseOptions()) { ArxPulse("", null, state = it as ArxPulseState) },
            Triple(ArxClockState(), ArxClockOptions()) { ArxClock("", state = it as ArxClockState) },
            Triple(ArxWeekdaysState(), ArxWeekdaysOptions()) { ArxWeekdays("", emptyList(), state = it as ArxWeekdaysState) },
            Triple(ArxDatePickerState(), ArxDatePickerOptions()) { ArxDatePicker("", "", state = it as ArxDatePickerState) },
            Triple(ArxPadState(), ArxPadOptions()) { ArxPad("", 0f, 0f, state = it as ArxPadState) },
            Triple(ArxReadingState(), ArxReadingOptions()) { ArxReading("", null, state = it as ArxReadingState) },
            Triple(ArxMarqueeState(), ArxMarqueeOptions()) { ArxMarquee("", state = it as ArxMarqueeState) },
            Triple(ArxDonutState(), ArxDonutOptions()) { ArxDonut(emptyList(), state = it as ArxDonutState) },
            Triple(ArxUsageBarState(), ArxUsageBarOptions()) { ArxUsageBar(emptyList(), state = it as ArxUsageBarState) },
            Triple(ArxStatusDotState(), ArxStatusDotOptions()) { ArxStatusDot("", state = it as ArxStatusDotState) },
            Triple(ArxPagerState(), ArxPagerOptions()) { ArxPager(1, 0, state = it as ArxPagerState) },
            Triple(ArxBottomBarState(), ArxBottomBarOptions()) { ArxBottomBar(emptyList(), 0, state = it as ArxBottomBarState) },
            Triple(ArxDrawerState(), ArxDrawerOptions()) { ArxDrawer(emptyList(), state = it as ArxDrawerState) },
            Triple(ArxFaderState(), ArxFaderOptions()) { ArxFader("", 0f, state = it as ArxFaderState) },
            Triple(ArxCellState(), ArxCellOptions()) { ArxCell("", false, 0f, state = it as ArxCellState) },
            Triple(ArxCellGridState(), ArxCellGridOptions()) { ArxCellGrid(emptyList(), emptyList(), emptyList(), state = it as ArxCellGridState) },
            Triple(ArxEnvelopeState(), ArxEnvelopeOptions()) { ArxEnvelope("", emptyList(), state = it as ArxEnvelopeState) },
            Triple(ArxWaveformState(), ArxWaveformOptions()) { ArxWaveform("", null, state = it as ArxWaveformState) },
            Triple(ArxScopeState(), ArxScopeOptions()) { ArxScope(emptyList(), state = it as ArxScopeState) },
            Triple(ArxSpectrumState(), ArxSpectrumOptions()) { ArxSpectrum(emptyList(), state = it as ArxSpectrumState) },
            Triple(ArxKeysState(), ArxKeysOptions()) { ArxKeys(0, state = it as ArxKeysState) },
            Triple(ArxStepSequencerState(), ArxStepSequencerOptions()) { ArxStepSequencer(emptyList(), state = it as ArxStepSequencerState) },
            Triple(ArxPianoRollState(), ArxPianoRollOptions()) { ArxPianoRoll(emptyList(), state = it as ArxPianoRollState) },
            Triple(ArxClipGridState(), ArxClipGridOptions()) { ArxClipGrid(emptyList(), emptyList(), emptyList(), state = it as ArxClipGridState) },
            Triple(ArxScaleChooserState(), ArxScaleChooserOptions()) { ArxScaleChooser("", 0, "major", state = it as ArxScaleChooserState) },
            Triple(ArxMixerStripState(), ArxMixerStripOptions()) { ArxMixerStrip("", 0f, state = it as ArxMixerStripState) },
            Triple(ArxStereoMeterState(), ArxStereoMeterOptions()) { ArxStereoMeter("", null, null, state = it as ArxStereoMeterState) },
            Triple(ArxNoteFieldState(), ArxNoteFieldOptions()) { ArxNoteField("", 60, state = it as ArxNoteFieldState) },
            Triple(ArxMidiMonitorState(), ArxMidiMonitorOptions()) { ArxMidiMonitor(state = it as ArxMidiMonitorState) },
            Triple(ArxNoteLanesState(), ArxNoteLanesOptions()) { ArxNoteLanes(state = it as ArxNoteLanesState) },
            Triple(ArxMpeKeysState(), ArxMpeKeysOptions()) { ArxMpeKeys(0, state = it as ArxMpeKeysState) },
            Triple(ArxPlayingCardState(), ArxPlayingCardOptions()) { ArxPlayingCard("", state = it as ArxPlayingCardState) },
            Triple(ArxCardHandState(), ArxCardHandOptions()) { ArxCardHand(emptyList(), emptyList(), state = it as ArxCardHandState) },
            Triple(ArxCardPileState(), ArxCardPileOptions()) { ArxCardPile(0, state = it as ArxCardPileState) },
        )
        // Those with a value of their own
        val own = listOf<Triple<ComponentState<*>, Any, @Composable (ComponentState<*>) -> Unit>>(
            Triple(ArxCarouselState(), ArxCarouselOptions()) { ArxCarousel(state = it as ArxCarouselState) {} },
            Triple(ArxSegmentedState(), ArxSegmentedOptions()) { ArxSegmented(emptyList(), state = it as ArxSegmentedState) },
            Triple(ArxToggleState(), ArxToggleOptions()) { ArxToggle("", state = it as ArxToggleState) },
            Triple(ArxCheckboxState(), ArxCheckboxOptions()) { ArxCheckbox("", state = it as ArxCheckboxState) },
            Triple(ArxRadioState(), ArxRadioOptions()) { ArxRadio(emptyList(), state = it as ArxRadioState) },
            Triple(ArxChipState(), ArxChipOptions()) { ArxChip("", state = it as ArxChipState) },
            Triple(ArxSliderState(), ArxSliderOptions()) { ArxSlider("", state = it as ArxSliderState) },
            Triple(ArxRangeSliderState(), ArxRangeSliderOptions()) { ArxRangeSlider("", state = it as ArxRangeSliderState) },
            Triple(ArxDialState(), ArxDialOptions()) { ArxDial("", state = it as ArxDialState) },
            Triple(ArxNumberState(), ArxNumberOptions()) { ArxNumber("", state = it as ArxNumberState) },
            Triple(ArxRatingState(), ArxRatingOptions()) { ArxRating(state = it as ArxRatingState) },
            Triple(ArxRowState(), ArxRowOptions()) { ArxRow("", state = it as ArxRowState) },
            Triple(ArxTabsState(), ArxTabsOptions()) { ArxTabs(emptyList(), state = it as ArxTabsState) },
            Triple(ArxWheelState(), ArxWheelOptions()) { ArxWheel(emptyList(), state = it as ArxWheelState) },
            Triple(ArxSelectState(), ArxSelectOptions()) { ArxSelect(emptyList(), state = it as ArxSelectState) },
            Triple(ArxAccordionState(), ArxAccordionOptions()) { ArxAccordion("", state = it as ArxAccordionState) },
            Triple(ArxTimePickerState(), ArxTimePickerOptions()) { ArxTimePicker(state = it as ArxTimePickerState) },
            Triple(ArxColorPickerState(), ArxColorPickerOptions()) { ArxColorPicker(state = it as ArxColorPickerState) },
            Triple(ArxCalendarState(), ArxCalendarOptions()) { ArxCalendar(state = it as ArxCalendarState) },
            Triple(ArxTransportState(), ArxTransportOptions()) { ArxTransport(state = it as ArxTransportState) },
            Triple(ArxNowPlayingState(), ArxNowPlayingOptions()) { ArxNowPlaying("", "", state = it as ArxNowPlayingState) },
            Triple(ArxIpv4FieldState(), ArxIpv4FieldOptions()) { ArxIpv4Field("", state = it as ArxIpv4FieldState) },
            Triple(ArxIpv6FieldState(), ArxIpv6FieldOptions()) { ArxIpv6Field("", state = it as ArxIpv6FieldState) },
            Triple(ArxPrefixFieldState(), ArxPrefixFieldOptions()) { ArxPrefixField("", state = it as ArxPrefixFieldState) },
            Triple(ArxMaskFieldState(), ArxMaskFieldOptions()) { ArxMaskField("", state = it as ArxMaskFieldState) },
            Triple(ArxCidrFieldState(), ArxCidrFieldOptions()) { ArxCidrField("", state = it as ArxCidrFieldState) },
            Triple(ArxPortFieldState(), ArxPortFieldOptions()) { ArxPortField("", state = it as ArxPortFieldState) },
            Triple(ArxMacFieldState(), ArxMacFieldOptions()) { ArxMacField("", state = it as ArxMacFieldState) },
            Triple(ArxHostFieldState(), ArxHostFieldOptions()) { ArxHostField("", state = it as ArxHostFieldState) },
            Triple(ArxColorFieldState(), ArxColorFieldOptions()) { ArxColorField("", state = it as ArxColorFieldState) },
            Triple(ArxAlphaSliderState(), ArxAlphaSliderOptions()) { ArxAlphaSlider("", state = it as ArxAlphaSliderState) },
            Triple(ArxChannelsState(), ArxChannelsOptions()) { ArxChannels("", state = it as ArxChannelsState) },
            Triple(ArxColorWellState(), ArxColorWellOptions()) { ArxColorWell("", state = it as ArxColorWellState) },
            Triple(ArxTextFieldState(), ArxTextFieldOptions()) { ArxTextField("", state = it as ArxTextFieldState) },
            Triple(ArxUnseenFieldState(), ArxUnseenFieldOptions()) { ArxUnseenField("", state = it as ArxUnseenFieldState) },
            Triple(ArxSecretFieldState(), ArxSecretFieldOptions()) { ArxSecretField("", state = it as ArxSecretFieldState) },
            Triple(ArxSearchFieldState(), ArxSearchFieldOptions()) { ArxSearchField("", state = it as ArxSearchFieldState) },
            Triple(ArxSwatchesState(), ArxSwatchesOptions()) { ArxSwatches(emptyList(), state = it as ArxSwatchesState) },
            Triple(ArxHexFieldState(), ArxHexFieldOptions()) { ArxHexField("", state = it as ArxHexFieldState) },
            Triple(ArxDateFieldState(), ArxDateFieldOptions()) { ArxDateField("", state = it as ArxDateFieldState) },
            Triple(ArxDateRangeState(), ArxDateRangeOptions()) { ArxDateRange("", state = it as ArxDateRangeState) },
            Triple(ArxTimeFieldState(), ArxTimeFieldOptions()) { ArxTimeField("", state = it as ArxTimeFieldState) },
            Triple(ArxDurationFieldState(), ArxDurationFieldOptions()) { ArxDurationField("", state = it as ArxDurationFieldState) },
            Triple(ArxLineChartState(), ArxLineChartOptions()) { ArxLineChart(emptyList(), state = it as ArxLineChartState) },
            Triple(ArxBarChartState(), ArxBarChartOptions()) { ArxBarChart(emptyList(), state = it as ArxBarChartState) },
            Triple(ArxTreeState(), ArxTreeOptions()) { ArxTree(emptyList(), state = it as ArxTreeState) },
            Triple(ArxTransferListState(), ArxTransferListOptions()) { ArxTransferList(emptyList(), state = it as ArxTransferListState) },
            Triple(ArxTagFieldState(), ArxTagFieldOptions()) { ArxTagField("", state = it as ArxTagFieldState) },
            Triple(ArxComboBoxState(), ArxComboBoxOptions()) { ArxComboBox(emptyList(), state = it as ArxComboBoxState) },
            Triple(ArxStepperState(), ArxStepperOptions()) { ArxStepper("", state = it as ArxStepperState) },
            Triple(ArxGradientFieldState(), ArxGradientFieldOptions()) { ArxGradientField("", state = it as ArxGradientFieldState) },
            Triple(ArxAltimeterState(), ArxAltimeterOptions()) { ArxAltimeter("", null, state = it as ArxAltimeterState) },
            Triple(ArxWeekdaysState(), ArxWeekdaysOptions()) { ArxWeekdays("", state = it as ArxWeekdaysState) },
            Triple(ArxDatePickerState(), ArxDatePickerOptions()) { ArxDatePicker("", state = it as ArxDatePickerState) },
            Triple(ArxPadState(), ArxPadOptions()) { ArxPad("", state = it as ArxPadState) },
            Triple(ArxPagerState(), ArxPagerOptions()) { ArxPager(1, state = it as ArxPagerState) },
            Triple(ArxBottomBarState(), ArxBottomBarOptions()) { ArxBottomBar(emptyList(), state = it as ArxBottomBarState) },
            Triple(ArxFaderState(), ArxFaderOptions()) { ArxFader("", state = it as ArxFaderState) },
            Triple(ArxCellState(), ArxCellOptions()) { ArxCell("", state = it as ArxCellState) },
            Triple(ArxCellGridState(), ArxCellGridOptions()) { ArxCellGrid(emptyList(), emptyList(), state = it as ArxCellGridState) },
            Triple(ArxEnvelopeState(), ArxEnvelopeOptions()) { ArxEnvelope("", state = it as ArxEnvelopeState) },
            Triple(ArxWaveformState(), ArxWaveformOptions()) { ArxWaveform("", state = it as ArxWaveformState) },
            Triple(ArxKeysState(), ArxKeysOptions()) { ArxKeys(state = it as ArxKeysState) },
            Triple(ArxStepSequencerState(), ArxStepSequencerOptions()) { ArxStepSequencer(state = it as ArxStepSequencerState) },
            Triple(ArxPianoRollState(), ArxPianoRollOptions()) { ArxPianoRoll(state = it as ArxPianoRollState) },
            Triple(ArxScaleChooserState(), ArxScaleChooserOptions()) { ArxScaleChooser("", state = it as ArxScaleChooserState) },
            Triple(ArxMixerStripState(), ArxMixerStripOptions()) { ArxMixerStrip("", state = it as ArxMixerStripState) },
            Triple(ArxNoteFieldState(), ArxNoteFieldOptions()) { ArxNoteField("", state = it as ArxNoteFieldState) },
            Triple(ArxReorderListState(), ArxReorderListOptions()) { ArxReorderList(emptyList(), it as ArxReorderListState) },
            Triple(ArxMpeKeysState(), ArxMpeKeysOptions()) { ArxMpeKeys(state = it as ArxMpeKeysState) },
            Triple(ArxXyFieldState(), ArxXyFieldOptions()) { ArxXyField(emptyList(), it as ArxXyFieldState) },
            Triple(ArxXyzSurfaceState(), ArxXyzSurfaceOptions()) { ArxXyzSurface(it as ArxXyzSurfaceState) },
            Triple(ArxCardHandState(), ArxCardHandOptions()) { ArxCardHand(emptyList(), state = it as ArxCardHandState) },
        )
        assertEquals(Blueprint.names, (all + own).map { it.first.name }.toSet())
        show { for ((state, _, compose) in all + own) compose(state) }
        for ((state, options, _) in all + own) assertEquals(state.name, options, state.options)
    }

    // Not a test of anything but that it can be done: pictures to look at, in build/pictures
    @Test
    fun pictures() {
        val out = File(System.getProperty("arxenal.pictures") ?: error("arxenal.pictures isn't set")).apply { mkdirs() }
        var name by mutableStateOf(Specimens.all.keys.first())
        var round by mutableStateOf(true)
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) {
                ArxStage(stage = stage, round = round, animate = false, systemKeyboard = false) {
                    key(name) { Specimens.all.getValue(name)(stage) }
                }
            }
        }
        for (one in Specimens.all.keys) {
            name = one
            rule.waitForIdle()
            for (skin in Skins.all) {
                rule.runOnIdle { stage.skin = skin }
                val picture = screen.captureToImage().asAndroidBitmap()
                File(out, "$one.${skin.id}.png").outputStream().use { picture.compress(Bitmap.CompressFormat.PNG, 100, it) }
            }
        }
        assertFalse(out.listFiles().isNullOrEmpty())
    }

    // Pictures too: a screen as narrow as a phone, one with large letters, and one of 128 x 64
    @Test
    fun picturesOfOtherScreens() {
        val out = File(System.getProperty("arxenal.pictures") ?: error("arxenal.pictures isn't set")).apply { mkdirs() }
        val screens = listOf("tall" to (300 to 480), "large" to (300 to 480), "tiny" to (128 to 64))
        val names = listOf("button", "slider", "row", "alert", "wheel", "dialog", "sheet", "calendar", "now_playing", "list", "ipv4_field", "cidr_field", "network_row", "color_field", "channels", "swatches", "color_picker_square", "keyboard", "text_field_keys", "code_field", "hex_field", "form_values", "confirm", "read_first", "dates", "durations", "charts", "meters", "qr_code", "log_view", "key_values", "code_block", "badge_row", "step_progress", "empty", "tree", "transfer_list", "tag_field", "combo_box_open", "stepper", "pin_pad", "gradient_field", "stopwatch", "motion", "attitude", "compass", "axes", "thermometer", "air", "barometer", "altimeter", "wind", "battery", "power_meter", "position", "distance", "presence", "tank", "scale", "pulse", "clock", "weekdays", "pad", "donut", "usage_bar", "reorder_list", "pager", "drawer", "fader", "unknown", "marks", "cells", "envelope", "waveform", "scope", "keys", "step_sequencer", "piano_roll", "clip_grid", "scale_chooser", "mixer", "stereo_meter", "transport", "midi", "asks", "cells_held", "note_lanes", "piano_roll_tools", "mpe_keys", "xy_field", "xyz_surface", "xyz_faders", "xyz_drums", "cards", "card_hand", "card_row", "deck", "not_known", "reading", "marquee", "chart_with_holes", "several_lines", "wells_without_a_color", "date_picker_none", "date_picker_may_be_none", "calendar_first_and_last", "calendar_none", "calendar_not_known", "length_in_steps")
        var screenOf by mutableStateOf(screens.first())
        var name by mutableStateOf(names.first())
        rule.setContent {
            val (kind, size) = screenOf
            val letters = Density(1f, if (kind == "large") 1.6f else 1f)
            CompositionLocalProvider(LocalDensity provides letters) {
                Frame(Modifier.requiredSize(size.first.dp, size.second.dp).testTag("screen")) {
                    key(kind, name) {
                        ArxStage(stage = remember { Stage() }, skin = if (kind == "tiny") Skins.ink else Skins.graphite, animate = false, systemKeyboard = false) {
                            Specimens.all.getValue(name)(LocalStage.current)
                        }
                    }
                }
            }
        }
        for (one in screens) {
            for (each in names) {
                screenOf = one
                name = each
                rule.waitForIdle()
                val picture = screen.captureToImage().asAndroidBitmap()
                File(out, "$each.${one.first}.png").outputStream().use { picture.compress(Bitmap.CompressFormat.PNG, 100, it) }
            }
        }
    }

    private companion object {
        val HOLDS = setOf("page", "card", "accordion", "carousel", "sheet", "popover")
    }
}
