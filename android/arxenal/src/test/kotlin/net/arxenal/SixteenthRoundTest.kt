package net.arxenal

import java.time.LocalDate
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** The decisions 279 to 289 where the cases of the catalogue say nothing, and that need no screen. SaysNoTest, SetIsMadeScreenTest and SixteenthRoundScreenTest have the rest. */
class SixteenthRoundTest {
    private val stage = Stage()

    private fun <O : Any, S : ComponentState<O>> put(state: S, options: O, values: Values = Values.Own): S {
        state.stage = stage
        state.take(options, values)
        stage.add(state)
        val size = state.measure(null)
        state.wide = size.w
        state.tall = size.h
        return state
    }

    // --- 282: what the app puts there is its own, and nobody is done with it

    @Test
    fun aWholeValueThatTheAppAnswersIsntDoneWith() {
        val told = mutableListOf<String>()
        lateinit var no: () -> Unit
        fun changed(what: Any) {
            told += "$what"
            no()
        }
        val fields = listOf<Triple<Component, String, () -> Unit>>(
            ArxColorWellState("#ff0000").let { one -> Triple(put(one, ArxColorWellOptions("Lamp", onChange = { text, _ -> changed(text) }, onDone = { text, _ -> told += "done $text" })), "#00ff00") { one.setValue("#ff0000") } },
            ArxDatePickerState("2026-12-01").let { one -> Triple(put(one, ArxDatePickerOptions("Day", onChange = { changed(it) }, onDone = { told += "done $it" })), "2026-12-24") { one.setValue("2026-12-01") } },
            ArxCalendarState(LocalDate.of(2026, 12, 1)).let { one -> Triple(put(one, ArxCalendarOptions("Month", onChange = { changed(it) }, onDone = { told += "done $it" })), "2026-12-24") { one.set(LocalDate.of(2026, 12, 1)) } },
            ArxCodeFieldState().let { one -> Triple(put(one, ArxCodeFieldOptions("Code", digits = 4, onChange = { text, _ -> changed(text) }, onDone = { told += "done $it" })), "4711") { one.clear() } },
            ArxTextFieldState("Zoe").let { one -> Triple(put(one, ArxTextFieldOptions("Name", onChange = { changed(it) }, onDone = { told += "done $it" })), "Anna") { one.setValue("Zoe") } },
            ArxPortFieldState(80).let { one -> Triple(put(one, ArxPortFieldOptions("Port", onChange = { changed(it) }, onDone = { told += "done $it" })), "8080") { one.setValue(80) } },
        )
        for ((one, value, says) in fields) for (refuses in listOf(true, false)) {
            told.clear()
            no = if (refuses) says else ({})
            val operation = if (one is ArxCalendarState) Operation.Select(value) else Operation.Set(option = value)
            assertEquals("$one", Outcome.Done, stage.registry.operate(one.id, operation))
            assertEquals(one.name, if (refuses) listOf(value) else listOf(value, "done $value"), told)
            says()
        }
    }

    // --- 283: what comes back is the one that it was

    @Test
    fun aNoteThatComesBackIsSelectedIfItWas() {
        val notes = listOf(RollNote("a", 60, 0f, 1f), RollNote("b", 62, 2f, 1f), RollNote("c", 64, 4f, 1f))
        val roll = put(ArxPianoRollState(notes), ArxPianoRollOptions("Lead", tools = true))
        roll.select(listOf("a", "b"))
        assertTrue(roll.removeNotes(listOf("b")))
        assertEquals(listOf("a"), roll.selected)
        roll.setNotes(notes) // A no
        assertEquals(listOf("a", "b"), roll.selected)
        roll.setNotes(notes.drop(1))
        roll.select(listOf("c")) // Others by then
        roll.setNotes(notes)
        assertEquals(listOf("c"), roll.selected)
    }

    @Test
    fun aColorThatWasAddedIsGoneAgainWithoutTakingAnothersName() {
        val sky = put(ArxGradientFieldState("#FF0000 0%, #00FF00 50%, #0000FF 100%"), ArxGradientFieldOptions("Sky"))
        fun names() = stage.registry.list().first { it.id == "sky-colors" }.items.map { it.id }
        val was = sky.value
        assertEquals(Outcome.Done, stage.registry.operate("sky-remove", Operation.Invoke("color-1")))
        assertEquals(listOf("color-2", "color-3"), names())
        assertTrue(sky.setValue(was))
        assertEquals(listOf("color-1", "color-2", "color-3"), names())
        // One that the app agrees to is what it said last
        stage.registry.operate("sky-remove", Operation.Invoke("color-2"))
        assertTrue(sky.setValue(sky.value))
        assertTrue(sky.setValue(was))
        assertEquals("color-1", names().first())
        assertFalse("color-2" in names())
    }

    // --- 285, 288

    @Test
    fun aNumberThatNoOptionHasChoosesNone() {
        val three = listOf("A", "B", "C").map { Choice(it) }
        val bar = put(ArxSegmentedState(1), ArxSegmentedOptions(choices = three))
        val mode = put(ArxSelectState(1), ArxSelectOptions("Mode", choices = three))
        val size = put(ArxWheelState(1), ArxWheelOptions("Size", items = three.map { it.label }))
        for (index in listOf(3, -1, 7, Int.MIN_VALUE)) {
            listOf(0, index).forEach { bar.choose(it); mode.choose(it) }
            assertEquals(-1 to -1, bar.chosen to mode.chosen)
        }
        size.choose(7)
        assertEquals(2, size.chosen)
        size.choose(-3)
        assertEquals(0, size.chosen)
        // Before there are any it waits for them
        val later = put(ArxTabsState(), ArxTabsOptions("Later"))
        later.choose(2)
        later.take(ArxTabsOptions("Later", choices = three), Values.Own)
        assertEquals(2, later.chosen)
    }

    @Test
    fun theTableSaysWhichCanShowThatNoneIsChosen() {
        val all = Catalogue.read("shown_as.json").getValue("components").jsonObject.mapValues { it.value.jsonObject }
        assertEquals(all.filterValues { "none" in it }.mapValues { it.value.getValue("none").jsonObject.getValue("since").jsonPrimitive.int }, ArxCatalogue.none)
        assertFalse("wheel" in ArxCatalogue.none)
        assertEquals(7 to 7, ArxCatalogue.SEGMENTED_MOST to ArxCatalogue.BOTTOM_BAR_MOST)
        assertEquals(setOf("segmented", "radio", "tabs", "wheel", "bottom_bar"), all.filterValues { it["kind"]?.jsonPrimitive?.content == "choice" }.keys.filter { it in ArxCatalogue.most }.toSet())
    }
}
