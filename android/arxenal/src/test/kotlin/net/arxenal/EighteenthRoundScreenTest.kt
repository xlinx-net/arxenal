package net.arxenal

import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.View
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.dp
import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** The eighteenth round on a screen: how pickers without a value look in every skin, and what a finger does with them. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class EighteenthRoundScreenTest {
    @get:Rule
    val rule = createComposeRule()
    private val stage = Stage()
    private lateinit var view: View

    private fun show(content: @Composable () -> Unit) {
        rule.setContent {
            Box(Modifier.requiredSize(466.dp).testTag("screen")) { ArxStage(stage = stage, round = true, animate = false) { ArxPage { content() } } }
        }
        rule.waitForIdle()
    }

    private fun at(one: Component, x: Float, y: Float): Offset = rule.runOnIdle { stage.locate!!(one, Offset(x, y))!! }

    private fun tap(one: Component, x: Float, y: Float) {
        val at = at(one, x, y)
        rule.onNodeWithTag("screen").performTouchInput {
            down(at)
            up()
        }
        rule.waitForIdle()
    }

    private fun tap(one: Component, stop: Int = 0) = rule.runOnIdle { one.stopBox(stop) }.let { tap(one, it.cx, it.cy) }

    private fun pixels(): IntArray {
        rule.waitForIdle()
        return rule.runOnIdle {
            val bitmap = Bitmap.createBitmap(view.width, view.height, Bitmap.Config.ARGB_8888)
            view.draw(Canvas(bitmap))
            IntArray(view.width * view.height).also { bitmap.getPixels(it, 0, view.width, 0, 0, view.width, view.height) }
        }
    }

    // A value, none, and what nobody knows look different from each other in every skin, also on a tiny screen, and nothing moves from one to the next
    @Test
    fun allThreeLookDifferentAndNothingMoves() {
        class Way(val name: String, val make: () -> PickedState<*>, val show: @Composable (PickedState<*>, String) -> Unit)
        val ways = listOf(
            Way("a well", { ArxColorWellState("#3d9bff") }) { state, label -> ArxColorWell(label, allowEmpty = true, state = state as ArxColorWellState) },
            Way("a date on wheels", { ArxDatePickerState("2027-03-31") }) { state, label -> ArxDatePicker(label, allowEmpty = true, state = state as ArxDatePickerState) },
            Way("a calendar", { ArxCalendarState(LocalDate.of(2027, 3, 31)) }) { state, label -> ArxCalendar(label = label, allowEmpty = true, today = "2027-03-05", state = state as ArxCalendarState) },
        )
        class Shown(val way: Way, val skin: Skin, val size: Int, val label: String) {
            val state = way.make()
        }
        var shown by mutableStateOf<Shown?>(null)
        rule.setContent {
            view = LocalView.current
            shown?.let { one ->
                key(one) { Box(Modifier.requiredSize(one.size.dp)) { ArxStage(skin = one.skin, round = one.size > 200, animate = false) { ArxPage { one.way.show(one.state, one.label) } } } }
            }
        }
        for (skin in Skins.all) for (way in ways) for (size in listOf(466, 112)) for (label in listOf("Day", "")) {
            val one = Shown(way, skin, size, label)
            rule.runOnIdle { shown = one }
            val state = one.state
            fun extent() = rule.runOnIdle { state.wide to state.tall }
            val what = "${way.name} in ${skin.id} on $size, called '$label'"
            val full = pixels()
            val large = extent()
            rule.runOnIdle { state.clear() }
            val none = pixels()
            assertEquals(what, large, extent())
            rule.runOnIdle { state.setUnknown() }
            val lost = pixels()
            assertEquals(what, large, extent())
            assertFalse("$what: none is as a value", full.contentEquals(none))
            assertFalse("$what: what nobody knows is as a value", full.contentEquals(lost))
            assertFalse("$what: what nobody knows is as none", none.contentEquals(lost))
            rule.runOnIdle { state.putText(if (state is ArxColorWellState) "#3d9bff" else "2027-03-31") }
            assertTrue("$what: it isn't as it was", full.contentEquals(pixels()))
        }
    }

    // The days beyond an end are seen, and a finger does nothing there. Where nobody knows the day a finger on one says it
    @Test
    fun aDayByAFinger() {
        val told = mutableListOf<String>()
        val done = mutableListOf<String>()
        val month = ArxCalendarState(LocalDate.of(2027, 3, 4))
        show { ArxCalendar(label = "Day", allowEmpty = true, first = "2027-03-03", last = "2027-04-20", state = month, onDone = { done += "$it" }) { told += "$it" } }
        fun day(number: Int) {
            val (x, y) = rule.runOnIdle {
                val at = (month.date.withDayOfMonth(1).dayOfWeek.value - 1) + number - 1
                val high = stage.theme.px(Sizes.calendarDayHeight)
                (at % 7 + 0.5f) * month.wide / 7 to stage.theme.px(Sizes.calendarHead) + stage.theme.px(Sizes.calendarWeekdays) + (at / 7 + 0.5f) * high
            }
            tap(month, x, y)
        }
        fun arrow(on: Boolean) = tap(month, if (on) month.wide - 20 else 20f, 15f)
        day(2)
        assertEquals(emptyList<String>() to "2027-03-04", told to month.value)
        day(9)
        arrow(true)
        arrow(true)
        arrow(false)
        assertEquals(listOf("2027-03-09", "2027-04-09", "2027-04-20", "2027-03-20"), told) // By a month as far as there is one
        told.clear()
        rule.runOnIdle { month.setUnknown() }
        rule.waitForIdle()
        arrow(true)
        assertTrue(told.isEmpty() && !month.known)
        day(12)
        assertEquals(12 to 1, month.date.dayOfMonth to told.size)
        assertTrue(month.known && done.isEmpty())
        // And on the place for none, which is in the calendar and not a day of it
        tap(month.parts.single())
        assertEquals("none" to listOf("none"), told.last() to done)
        assertTrue(month.isEmpty && stage.focused === month && !stage.held)
    }

    // A finger pulls the rows of a wheel that has none, from those of today. A tap on it only takes hold, and what nobody knows it can't pull
    @Test
    fun aFingerOnAWheelWithoutAValue() {
        val told = mutableListOf<String>()
        val day = ArxDatePickerState("")
        show { ArxDatePicker("Day", allowEmpty = true, first = "2027-01-01", last = "2028-12-31", today = "2027-01-05", state = day) { told += it } }
        val wheel = day.parts.first()
        fun pull(rows: Int) {
            val from = at(wheel, wheel.wide / 2, wheel.tall / 2)
            val by = rule.runOnIdle { stage.theme.wheelPitch }
            rule.onNodeWithTag("screen").performTouchInput {
                down(from)
                for (i in 1..6) moveTo(from - Offset(0f, rows * by * i / 6))
                up()
            }
            rule.waitForIdle()
        }
        tap(wheel)
        assertTrue(day.isEmpty && told.isEmpty() && stage.focused === wheel && stage.held)
        pull(2)
        assertEquals("2027-01-07", day.value)
        assertEquals("2027-01-07", told.last())
        told.clear()
        rule.runOnIdle { day.setUnknown() }
        pull(2)
        assertTrue(!day.known && told.isEmpty())
        rule.runOnIdle { day.setValue("2027-02-28") }
        tap(day.parts.last())
        assertEquals(listOf(""), told)
        assertTrue(day.isEmpty && stage.focused === wheel)
    }

    // An app that has the values and puts them back: they are there, nobody is done, and the place for none is there again
    @Test
    fun anAppThatWantsItToStay() {
        var asks by mutableIntStateOf(0)
        var done = 0
        val well = ArxColorWellState()
        val day = ArxDatePickerState()
        val trip = ArxCalendarState()
        show {
            asks
            ArxColorWell("Lamp", "#ff0000", allowEmpty = true, state = well, onDone = { _, _ -> done++ }) { _, _ -> asks++ }
            ArxDatePicker("Day", "2027-03-31", allowEmpty = true, state = day, onDone = { done++ }) { asks++ }
            ArxCalendar(FieldDate(LocalDate.of(2027, 3, 31)), label = "Trip", allowEmpty = true, state = trip, onDone = { done++ }) { asks++ }
        }
        for ((one, stop) in listOf(well to 1, day.parts.last() to 0, trip.parts.single() to 0)) {
            rule.runOnIdle {
                stage.turnTo(one, stop)
                stage.press()
            }
            rule.waitForIdle()
        }
        assertEquals(3 to 0, asks to done)
        assertEquals(listOf("#ff0000", "2027-03-31", "2027-03-31"), listOf(well.value, day.value, trip.value))
        assertEquals(2, well.stops)
        assertTrue(day.hasNonePlace && trip.hasNonePlace)
    }

    // An app with a day of its own writes it as before, and one that may have none says so
    @Test
    fun aDayAsBeforeAndNone() {
        var date by mutableStateOf(LocalDate.of(2027, 3, 31))
        var other by mutableStateOf(FieldDate(LocalDate.of(2027, 3, 31)))
        val plain = ArxCalendarState()
        val may = ArxCalendarState()
        show {
            ArxCalendar(date, label = "Plain", state = plain, onDone = { date = it }) { date = it }
            ArxCalendar(other, label = "Other", allowEmpty = true, state = may) { other = it }
        }
        rule.runOnIdle {
            stage.registry.operate(plain.id, Operation.Select("2027-03-02"))
            assertEquals(Outcome.Unsupported, stage.registry.operate(plain.id, Operation.Set("")))
            assertEquals(Outcome.Done, stage.registry.operate(may.id, Operation.Set("")))
        }
        rule.waitForIdle()
        assertEquals(LocalDate.of(2027, 3, 2) to FieldDate.None, date to other)
        assertTrue(may.isEmpty)
        rule.runOnIdle { other = FieldDate.Unknown }
        rule.waitForIdle()
        assertFalse(may.known)
        assertEquals("Other: not known", rule.runOnIdle { stage.registry.list().first { it.id == may.id }.label })
    }

    // The room for none beside a well isn't the well, and the well isn't that place
    @Test
    fun aWellAndThePlaceBesideIt() {
        val told = mutableListOf<String>()
        val well = ArxColorWellState("#3d9bff")
        show { ArxColorWell("Lamp", allowEmpty = true, state = well) { text, _ -> told += text } }
        tap(well, 1)
        assertEquals(listOf(""), told)
        assertEquals(listOf("main"), rule.runOnIdle { stage.registry.contexts.map { it.id } }.take(1))
        assertEquals(1, rule.runOnIdle { stage.registry.contexts.size })
        tap(well, 0)
        assertEquals("Its picker is open", 2, rule.runOnIdle { stage.registry.contexts.size })
        assertTrue(well.isEmpty)
    }
}
