package net.arxenal

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** The cases of docs/review/web-findings.test.tsx, with their letters, on the classes that hold the state. */
class ReviewTest {
    private val stage = Stage()
    private val all get() = stage.registry

    private fun <O : Any, S : ComponentState<O>> put(state: S, options: O, parent: Component? = null): S {
        state.stage = stage
        state.take(options)
        stage.add(state, parent)
        return state
    }

    private fun document() = all.document(About("test"))

    private fun ids() = all.list().map { it.id }

    @Test
    fun a_aPressBeforeAnythingHasTheFocusChangesNoValue() {
        var told = 0
        put(ArxSliderState(), ArxSliderOptions("Volume", value = 50f, onChange = { told++ }))
        stage.press()
        assertEquals(0, told)
        assertFalse(stage.held)
    }

    private fun heldThenDisabled(use: () -> Unit) {
        var told = 0
        val volume = put(ArxSliderState(), ArxSliderOptions("Volume", value = 50f, onChange = { told++ }))
        put(ArxButtonState(), ArxButtonOptions("Ok"))
        stage.turn(1)
        stage.press()
        assertTrue(stage.held)
        volume.enabled = false
        use()
        assertEquals(0, told)
        assertFalse(stage.held)
        volume.enabled = true
        assertFalse(stage.held) // It let go, and didn't only wait
    }

    @Test
    fun b_whatIsHeldAndBecomesDisabledIsNotTurned() = heldThenDisabled { stage.turn(1) }

    @Test
    fun b2_norByAPress() = heldThenDisabled { stage.press() }

    @Test
    fun b3_theSameForHidden() {
        var told = 0
        val volume = put(ArxSliderState(), ArxSliderOptions("Volume", value = 50f, onChange = { told++ }))
        put(ArxButtonState(), ArxButtonOptions("Ok"))
        stage.turn(1)
        stage.press()
        volume.hidden = true
        stage.turn(1)
        stage.press()
        assertEquals(0, told)
    }

    @Test
    fun ee_aSecondPressOnAButtonThatIsBusyChangesNothingElse() {
        var told = 0
        var presses = 0
        val save = ArxButtonState()
        put(ArxSliderState(), ArxSliderOptions("Volume", value = 50f, onChange = { told++ }))
        put(save, ArxButtonOptions("Save", onPress = {
            presses++
            save.loading = true
        }))
        stage.turn(1)
        stage.turn(1)
        assertEquals("Save", stage.focused?.label)
        stage.press()
        stage.press()
        assertTrue(told == 0 && presses == 1)
        assertTrue(stage.focused === save && !stage.held)
    }

    @Test
    fun aa_aDialogThatCantBeLeftOffersNoBackAndSaysSo() {
        stage.show(ArxDialogState(ArxDialogOptions("Update", buttons = listOf(ArxDialogButton("Go on")), canLeave = false)))
        assertFalse("back" in ids())
        assertNotEquals(Outcome.Done, all.operate("back", Operation.Invoke()))
    }

    @Test
    fun e_idsOnAPageAreUniqueAlsoBack() {
        var told = 0
        stage.show(ArxDialogState(ArxDialogOptions("Setup", buttons = listOf(ArxDialogButton("Back", onPress = { told++ }), ArxDialogButton("Next")))))
        assertEquals(ids().toSet().size, ids().size)
        assertTrue("back-2" in ids())
        assertEquals(Outcome.Done, all.operate("back-2", Operation.Invoke()))
        assertEquals(1, told)
    }

    @Test
    fun f2_anotherPageHasAnotherKey() {
        val page = put(ArxPageState(), ArxPageOptions("One"))
        val delete = put(ArxButtonState(), ArxButtonOptions("Delete"), page)
        val before = document()["contexts"].toString()
        stage.remove(delete)
        stage.remove(page)
        put(ArxButtonState(), ArxButtonOptions("Delete"), put(ArxPageState(), ArxPageOptions("Two")))
        assertNotEquals(before, document()["contexts"].toString())
    }

    @Test
    fun g_resetToTheValueItBeganWith() {
        val slider = put(ArxSliderState(), ArxSliderOptions("V", value = 5f, max = 10f))
        all.operate("v", Operation.Set(8f))
        slider.take(ArxSliderOptions("V", value = 5f, max = 10f))
        assertEquals(5f, slider.value)
    }

    @Test
    fun g2_anAppThatRefusesAValue() {
        var v = 5f
        fun options() = ArxSliderOptions("V", value = v, max = 10f, onChange = { v = minOf(it, 5f) })
        val slider = put(ArxSliderState(), options())
        all.operate("v", Operation.Set(8f))
        slider.take(options()) // As the next composition does
        assertEquals(5f, slider.value)
    }

    @Test
    fun h_aNudgeByNothingSensibleIsRefused() {
        // A number of steps is an Int here, so it can't be NaN. It can be too large.
        val ring = put(ArxColorPickerState(), ArxColorPickerOptions("Lamp", hue = 10))
        all.operate("lamp-hue", Operation.Nudge(Int.MAX_VALUE))
        assertEquals((10 + Int.MAX_VALUE.toLong()).mod(360), ring.hue)
        val names = put(ArxSegmentedState(), ArxSegmentedOptions("Name", choices = listOf("A", "B", "C").map { Choice(it) }, chosen = 1))
        all.operate("name", Operation.Move(Int.MAX_VALUE))
        assertEquals(2, all.list().first { it.id == names.id }.focused)
    }

    @Test
    fun h2_aToggleSetToNoAnswer() {
        var told = 0
        put(ArxToggleState(), ArxToggleOptions("Pump", onChange = { told++ }))
        assertEquals(Outcome.BadArguments, all.operate("pump", Operation.Set(Float.NaN)))
        assertEquals(0, told)
    }

    @Test
    fun h3_aRangeWithTwoEndsSetToNoNumber() {
        put(ArxRangeSliderState(), ArxRangeSliderOptions("Comfort"))
        assertEquals(Outcome.BadArguments, all.operate("comfort-low", Operation.Set(Float.NaN)))
        assertEquals(Outcome.BadArguments, all.operate("comfort-low", Operation.Set(Float.POSITIVE_INFINITY)))
    }

    @Test
    fun o_twoRowsWithOneNameAreTwo() {
        var picked = -1
        put(ArxListState(), ArxListOptions("Songs", count = 2, item = { ArxListItem("Intro") }, onPick = { picked = it }))
        val items = all.list().first().items
        assertEquals(listOf("intro", "intro-2"), items.map { it.id })
        all.operate("songs", Operation.Select("intro-2"))
        assertEquals(1, picked)
    }

    private fun songs(words: List<String>) = ArxListOptions("Songs", count = words.size, item = { ArxListItem(words[it]) })

    @Test
    fun gg_rowsFollowTheAppsData() {
        val list = put(ArxListState(), songs(listOf("One", "Two")))
        list.take(songs(listOf("Three", "Four")))
        assertEquals(listOf("Three", "Four"), all.list().first().items.map { it.label })
    }

    @Test
    fun gg2_andTheDocumentSaysSo() {
        val list = put(ArxListState(), songs(listOf("One", "Two")))
        val seq = all.seq
        list.take(songs(listOf("Three", "Four")))
        assertTrue(all.seq > seq)
    }

    @Test
    fun d_focusedNamesSomethingThatIsThere() {
        val scene = put(ArxSelectState(), ArxSelectOptions("Scene", choices = listOf(Choice("Reading"))))
        put(ArxButtonState(), ArxButtonOptions("Add to"))
        all.operate("scene", Operation.Focus())
        assertTrue(document().toString().contains("\"focused\":\"scene\""))
        stage.remove(scene)
        assertTrue(document().toString().contains("\"focused\":null"))
    }

    // --- The same kinds of fault elsewhere, and what was decided

    private fun items(vararg names: String) = names.map { Choice(it) }

    @Test
    fun aPressOnlyShowsWhereTheDialIsAlsoInAList() {
        var picked = -1
        val list = put(ArxListState(), ArxListOptions("Songs", count = 3, item = { ArxListItem("Song $it") }, onPick = { picked = it }))
        stage.press()
        assertTrue(picked == -1 && list.now == 0 && !stage.held && stage.showsFocus)
        stage.press() // Takes hold of it
        assertTrue(picked == -1 && stage.held)
        stage.press()
        assertTrue(picked == 0 && stage.held)
    }

    @Test
    fun whatHadTheFocusAndWasDisabledLeavesItToItsNeighbour() {
        val all = listOf("A", "B", "C", "D").map { put(ArxButtonState(), ArxButtonOptions(it)) }
        stage.focus(all[2])
        all[2].enabled = false
        assertFalse(stage.held)
        stage.turn(1)
        assertEquals("d", stage.focused?.id)
        stage.focus(all[1])
        all[1].hidden = true
        stage.turn(-1)
        assertEquals("a", stage.focused?.id)
        stage.focus(all[3])
        all[3].enabled = false
        stage.press() // Shows where the dial is, and presses nothing
        assertEquals("a", stage.focused?.id)
    }

    @Test
    fun whatIsHeldLetsGoWhenWhatItIsInCloses() {
        val heat = put(ArxAccordionState(true), ArxAccordionOptions("Heat"), null)
        heat.take(ArxAccordionOptions("Heat", open = true))
        val slider = put(ArxSliderState(), ArxSliderOptions("Level", value = 5f), heat)
        put(ArxButtonState(), ArxButtonOptions("Ok"))
        stage.focus(slider, hold = true)
        assertTrue(stage.held)
        all.operate("heat", Operation.Flip(false))
        assertFalse(stage.held)
        stage.turn(1)
        assertEquals(5f, slider.value)
    }

    @Test
    fun theDialDoesntReachWhatIsCovered() {
        val slider = put(ArxSliderState(), ArxSliderOptions("Level", value = 5f))
        val save = put(ArxButtonState(), ArxButtonOptions("Save"))
        stage.focus(save)
        stage.show(ArxDialogState(ArxDialogOptions("Sure?", buttons = listOf(ArxDialogButton("Yes")))))
        stage.focus(slider, hold = true) // Such as an app that thinks of something else
        stage.turn(1)
        slider.tapped(slider.wide / 2, slider.tall / 2)
        assertTrue(slider.value == 5f && stage.focused?.id == "yes")
        stage.back()
        assertTrue(stage.focused === slider && !stage.held)
    }

    @Test
    fun aButtonThatIsBusyIsntPressedByAFingerNorFromAfar() {
        var presses = 0
        val save = put(ArxButtonState(), ArxButtonOptions("Save", onPress = { presses++ }))
        save.loading = true
        save.tapped(5f, 5f)
        stage.turn(1)
        stage.press()
        assertEquals(Outcome.NoEffect, all.operate("save", Operation.Invoke()))
        assertTrue(presses == 0 && stage.focused === save)
    }

    @Test
    fun aDisabledPlayerHasNoButtonsToPress() {
        var played = 0
        val now = put(ArxNowPlayingState(), ArxNowPlayingOptions("Song", seconds = 100f, onSeek = {}, transport = ArxTransportOptions(onPlay = { played++ })))
        now.enabled = false
        stage.turn(1)
        stage.press()
        assertEquals(Outcome.NoEffect, all.operate("player-play", Operation.Flip(true)))
        assertEquals(0, played)
        now.enabled = true
        assertEquals(Outcome.Done, all.operate("player-play", Operation.Flip(true)))
    }

    @Test
    fun aListThatWasOpenedClosesWithWhatOpenedIt() {
        var chosen = -1
        fun scenes(vararg names: String) = ArxSelectOptions("Scene", choices = items(*names), onChange = { chosen = it })
        val scene = put(ArxSelectState(), scenes("One", "Two"))
        scene.open()
        scene.open() // It is open already
        assertEquals(Outcome.Done, all.operate("scene", Operation.Invoke()))
        assertEquals(2, all.contexts.size)
        scene.take(scenes("One", "Two", "Three")) // Another one while it is open
        stage.turn(2)
        stage.press()
        assertEquals(2, chosen)
        scene.open()
        scene.enabled = false
        assertEquals(1, all.contexts.size)
        scene.open()
        assertEquals(1, all.contexts.size)
    }

    @Test
    fun whatHasTwoPartsStartsWithTheFirst() {
        val comfort = put(ArxRangeSliderState(), ArxRangeSliderOptions("Comfort"))
        put(ArxButtonState(), ArxButtonOptions("Ok"))
        stage.focus(comfort, hold = true)
        stage.press() // The second
        stage.back()
        stage.press()
        stage.turn(1)
        assertTrue(comfort.low == 26f && comfort.high == 75f)
    }

    @Test
    fun aTapBesideLetsGoButPressesOnlyForADialThatCant() {
        var presses = 0
        val go = put(ArxButtonState(), ArxButtonOptions("Go", onPress = { presses++ }))
        val slider = put(ArxSliderState(), ArxSliderOptions("Level"))
        stage.turnTo(go)
        stage.tappedBeside()
        assertEquals(0, presses)
        stage.focus(slider, hold = true)
        stage.tappedBeside()
        assertFalse(stage.held)
        stage.turnTo(go)
        stage.dialTurnsOnly = true
        stage.tappedBeside()
        assertEquals(1, presses)
    }

    // --- Ids

    @Test
    fun idsOfPartsAreUniqueToo() {
        put(ArxButtonState(), ArxButtonOptions("Comfort low"))
        put(ArxRangeSliderState(), ArxRangeSliderOptions("Comfort"))
        put(ArxSelectState(), ArxSelectOptions("Scene", choices = items("One")))
        put(ArxButtonState(), ArxButtonOptions("Scene options"))
        put(ArxTransportState(), ArxTransportOptions())
        put(ArxTransportState(), ArxTransportOptions())
        put(ArxButtonState(), ArxButtonOptions("Back"))
        assertEquals(ids().toSet().size, ids().size)
        assertEquals(
            listOf("comfort-low", "comfort-2-low", "comfort-2-high", "scene", "scene-options", "scene-options-2", "player-play", "player-2-play", "back-2"),
            ids(),
        )
    }

    @Test
    fun whatCanBeChosenHasIdsOfItsOwnEverywhere() {
        val twice = items("Intro", "Intro", "\u00E9")
        val wanted = listOf("intro", "intro-2", "item-3")
        assertEquals(wanted, put(ArxSegmentedState(), ArxSegmentedOptions("A", choices = twice)).choices.map { it.id })
        put(ArxSelectState(), ArxSelectOptions("B", choices = twice))
        put(ArxRadialState(), ArxRadialOptions("C", items = twice.map { ArxListItem(it.label) }))
        put(ArxWheelState(), ArxWheelOptions("D", items = twice.map { it.label }))
        var done = -1
        put(ArxMenuState(), ArxMenuOptions("E", items = twice.mapIndexed { i, one -> ArxMenuItem(one.label, onPress = { done = i }) }))
        for (one in all.list().filter { it.kind == Kind.List }) assertEquals(one.id, wanted, one.items.map { it.id })
        assertEquals(Outcome.Done, all.operate("e", Operation.Invoke("intro-2")))
        assertEquals(1, done)
    }

    @Test
    fun aLongListWithoutIdsHasThemToo() {
        var picked = -1
        val list = put(ArxListState(), ArxListOptions("Songs", count = 1000, item = { ArxListItem(if (it % 2 == 0) "Intro" else "Song $it") }, onPick = { picked = it }))
        list.show(500)
        val items = all.list().first().items
        assertEquals(items.size, items.map { it.id }.toSet().size)
        val seen = all.list().first().run { items[500 - itemsStart].id }
        list.show(0)
        assertEquals(Outcome.Done, all.operate("songs", Operation.Select(seen))) // The same one, wherever the list is by now
        assertEquals(500, picked)
    }

    // --- Which page was meant

    @Test
    fun whatWasMeantForAnotherPageIsRefused() {
        var deleted = 0
        val delete = ArxButtonOptions("Delete", onPress = { deleted++ })
        val one = put(ArxPageState(), ArxPageOptions("One"))
        val button = put(ArxButtonState(), delete, one)
        val seen = all.key
        assertEquals("main#0", seen)
        assertEquals(Outcome.Done, all.operate("delete", Operation.Invoke(), seen))
        stage.remove(button)
        stage.remove(one)
        put(ArxButtonState(), delete, put(ArxPageState(), ArxPageOptions("Two")))
        assertEquals(Outcome.Stale, all.operate("delete", Operation.Invoke(), seen))
        assertEquals("op.stale_context", Outcome.Stale.errorKey)
        assertEquals(1, deleted)
        assertEquals(Outcome.Done, all.operate("delete", Operation.Invoke(), all.key))
        assertEquals(Outcome.Done, all.operate("delete", Operation.Invoke()))
    }

    @Test
    fun aDialogIsSomethingElseThanWhatItCovers() {
        put(ArxButtonState(), ArxButtonOptions("Save"))
        val seen = all.key
        val dialog = ArxDialogState(ArxDialogOptions("Sure?", buttons = listOf(ArxDialogButton("Save"))))
        stage.show(dialog)
        assertEquals(Outcome.Stale, all.operate("save-2", Operation.Invoke(), seen))
        val open = all.key
        dialog.close()
        assertEquals(Outcome.Stale, all.operate("back", Operation.Invoke(), open))
        assertEquals(seen, all.key) // The page under it is the same as before
    }

    @Test
    fun anAppSaysWhichPageItIs() {
        put(ArxButtonState(), ArxButtonOptions("Delete"))
        stage.page = "a"
        val a = all.key
        stage.page = "a"
        assertEquals(a, all.key)
        stage.page = "b" // With the same controls
        val b = all.key
        stage.page = "c"
        assertEquals(3, setOf(a, b, all.key).size)
        all.boot = "b7"
        assertTrue(all.key.startsWith("main#b7."))
        assertTrue(document()["contexts"].toString().contains(all.key))
    }

    // --- What operate is given

    @Test
    fun operateRefusesWhatDoesntFit() {
        put(ArxButtonState(), ArxButtonOptions("Go"))
        val pump = put(ArxToggleState(), ArxToggleOptions("Pump"))
        val row = put(ArxRowState(), ArxRowOptions("Night", trailing = Trailing.Switch))
        val level = put(ArxSliderState(), ArxSliderOptions("Level", value = 5f))
        put(ArxRangeSliderState(), ArxRangeSliderOptions("Span", low = 0f, high = 100f))
        put(ArxTimePickerState(), ArxTimePickerOptions("Wake"))
        put(ArxColorPickerState(), ArxColorPickerOptions("Lamp", light = 100))
        put(ArxNowPlayingState(), ArxNowPlayingOptions("Song", seconds = 100f, onSeek = {}))
        val before = all.list()
        for (id in listOf("pump", "night")) assertEquals(id, Outcome.BadArguments, all.operate(id, Operation.Set(0.5f)))
        for (id in listOf("level", "span-low", "span-high", "wake-hour", "wake-minute", "lamp-hue", "lamp-light", "player-position")) {
            assertEquals(id, Outcome.BadArguments, all.operate(id, Operation.Set("on")))
            assertEquals(id, Outcome.BadArguments, all.operate(id, Operation.Set(Float.NaN)))
            assertEquals(id, Outcome.NoEffect, all.operate(id, Operation.Nudge(0)))
        }
        assertEquals(Outcome.NoEffect, all.operate("span-high", Operation.Nudge(1)))
        assertEquals(Outcome.NoEffect, all.operate("player-position", Operation.Nudge(-1)))
        assertEquals(Outcome.BadArguments, all.operate("go", Operation.Invoke("option")))
        assertTrue(!pump.on && !row.on && level.value == 5f)
        assertEquals(before, all.list())
        level.setValue(Float.NaN)
        level.take(ArxSliderOptions("Level", value = Float.NaN))
        assertEquals(5f, level.value)
    }

    @Test
    fun aWheelTurnedVeryFarCanStillBeTurned() {
        val hours = put(ArxWheelState(), ArxWheelOptions("Hour", count = 24, item = { "$it" }, loops = true))
        all.operate("hour", Operation.Move(Int.MAX_VALUE))
        assertEquals(Int.MAX_VALUE % 24, hours.chosen)
        all.operate("hour", Operation.Move(1))
        assertEquals((Int.MAX_VALUE % 24 + 1) % 24, hours.chosen)
        val list = put(ArxListState(), ArxListOptions("Songs", count = 10, item = { ArxListItem("$it") }))
        list.show(3)
        all.operate("songs", Operation.Move(Int.MAX_VALUE))
        assertEquals(9, list.now)
    }

    @Test
    fun choosingIsOnlyUndoneForWhatWasBeingChosen() {
        val scene = put(ArxSelectState(), ArxSelectOptions("Scene", choices = items("One", "Two")))
        put(ArxSelectState(), ArxSelectOptions("Theme", choices = items("Slate")))
        all.operate("scene", Operation.Focus())
        all.operate("theme", Operation.Blur)
        assertEquals("scene", all.entered)
        assertEquals(Outcome.UnknownOption, all.operate("scene", Operation.Invoke("three")))
        assertEquals("scene", all.entered)
        scene.enabled = false
        assertEquals("scene", all.entered) // Still offered
        assertEquals(Outcome.Done, all.operate("scene", Operation.Blur))
        assertEquals(Outcome.NoEffect, all.operate("scene", Operation.Focus()))
        assertEquals("", all.entered)
    }

    @Test
    fun backFromAfarClosesWhatIsOpenAndDoesntOnlyLetGo() {
        val lamp = ArxSheetState(ArxSheetOptions("Lamp")) {}
        stage.show(lamp)
        val level = put(ArxSliderState(), ArxSliderOptions("Level"), lamp.parts.single())
        stage.focus(level, hold = true)
        assertEquals(Outcome.Done, all.operate("back", Operation.Invoke()))
        assertEquals(1, all.contexts.size)
    }

    // --- Values that are given

    @Test
    fun whatTheAppSaysIsSoForEveryValue() {
        fun <O : Any, S : ComponentState<O>> refused(state: S, options: O, change: (S) -> Unit, read: (S) -> Any?) {
            put(state, options)
            val before = read(state)
            change(state)
            assertNotEquals(state.name, before, read(state))
            state.take(options)
            assertEquals(state.name, before, read(state))
            // And its own stays
            change(state)
            val changed = read(state)
            state.take(options, Values.Own)
            assertEquals(state.name, changed, read(state))
        }
        val three = items("A", "B", "C")
        refused(ArxToggleState(), ArxToggleOptions("A"), { it.flip() }) { it.on }
        refused(ArxCheckboxState(), ArxCheckboxOptions("A", on = true), { it.flip() }) { it.on }
        refused(ArxChipState(), ArxChipOptions("A"), { it.flip() }) { it.on }
        refused(ArxAccordionState(), ArxAccordionOptions("A"), { it.activate(0) }) { it.on }
        refused(ArxRowState(), ArxRowOptions("A", trailing = Trailing.Check), { it.activate(0) }) { it.on }
        refused(ArxSegmentedState(), ArxSegmentedOptions("A", choices = three), { it.activate(2) }) { it.chosen }
        refused(ArxRadioState(), ArxRadioOptions("A", choices = three), { it.activate(2) }) { it.chosen }
        refused(ArxTabsState(), ArxTabsOptions("A", choices = three), { it.activate(2) }) { it.chosen }
        refused(ArxSelectState(), ArxSelectOptions("A", choices = three), { it.pick(2) }) { it.chosen }
        refused(ArxWheelState(), ArxWheelOptions("A", items = listOf("A", "B")), { it.turned(1) }) { it.chosen }
        refused(ArxSliderState(), ArxSliderOptions("A"), { it.nudge(1) }) { it.value }
        refused(ArxDialState(), ArxDialOptions("A"), { it.nudge(1) }) { it.value }
        refused(ArxNumberState(), ArxNumberOptions("A"), { it.nudge(1) }) { it.value }
        refused(ArxRatingState(), ArxRatingOptions("A"), { it.nudge(1) }) { it.value }
        refused(ArxRangeSliderState(), ArxRangeSliderOptions("A"), { it.turned(1) }) { it.low }
        refused(ArxTimePickerState(), ArxTimePickerOptions("A", hour = 5, minute = 5), { it.turned(1) }) { it.hour }
        refused(ArxColorPickerState(), ArxColorPickerOptions("A"), { it.turned(1) }) { it.hue }
        refused(ArxCalendarState(), ArxCalendarOptions("A"), { it.turned(1) }) { it.date }
        refused(ArxTransportState(), ArxTransportOptions(), { it.activate(0) }) { it.playing }
        refused(ArxNowPlayingState(), ArxNowPlayingOptions("A", seconds = 100f, at = 50f, onSeek = {}), { it.turned(1) }) { it.describe().first().value }
    }

    @Test
    fun openingOneTellsTheOneThatCloses() {
        val told = mutableListOf<String>()
        fun options(name: String) = ArxAccordionOptions(name, onChange = { told += "$name $it" })
        val a = put(ArxAccordionState(), options("A"))
        val b = put(ArxAccordionState(), options("B"))
        a.activate(0)
        b.activate(0)
        assertEquals(listOf("A true", "A false", "B true"), told)
    }
}
