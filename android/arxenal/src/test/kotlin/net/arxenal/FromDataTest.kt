package net.arxenal

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

/** What whoever builds a page from data can say besides the options, such as `:arxenal-a2ui`. */
@RunWith(RobolectricTestRunner::class)
class FromDataTest {
    @get:Rule
    val rule = createComposeRule()

    private fun of(text: String, validate: (String, String) -> Verdict = { _, _ -> Verdict() }) = Blueprint.of(Json.parseToJsonElement(text).jsonObject, validate = validate)

    // The decision 172
    @Test
    fun thePressAfterWhatNobodyAskedForOnlyShowsWhereTheDialIs() {
        for (askedFor in listOf(true, false)) {
            val stage = Stage()
            val told = mutableListOf<String>()
            stage.add(ArxButtonState().apply { take(ArxButtonOptions("Go", onPress = { told += "go" })) })
            stage.press()
            stage.press()
            stage.show(ArxDialogState(ArxDialogOptions("Pay?", buttons = listOf(ArxDialogButton("Yes", onPress = { told += "yes" })))), askedFor)
            stage.press()
            assertEquals(if (askedFor) listOf("go", "yes") else listOf("go"), told)
            assertTrue(stage.showsFocus)
            if (!askedFor) stage.press()
            assertEquals(listOf("go", "yes"), told)
        }
    }

    // What needs a hold would otherwise begin with a press that was meant for something else
    @Test
    fun aKeyThatGoesDownThenHoldsNothing() {
        val stage = Stage()
        stage.clock = { 0 }
        var yes = false
        val sheet = ArxSheetState().apply { take(ArxSheetOptions("Erase?")) }
        stage.show(sheet, false)
        stage.add(ArxHoldToConfirmState().apply { take(ArxHoldToConfirmOptions("Erase", onConfirm = { yes = true })) }, sheet.parts.first())
        stage.focus(stage.find("erase")!!)
        stage.pressDown(0)
        stage.pressUp(60_000)
        assertFalse(yes)
        stage.pressDown(0)
        stage.pressUp(60_000)
        assertTrue(yes)
    }

    @Test
    fun itsOtherNameIsForThoseWhoDontSeeIt() {
        val stage = Stage()
        var name by mutableStateOf("Light")
        rule.setContent { ArxStage(stage = stage) { ArxFromData(of("""{"component": "slider", "id": "a", "called": "$name"}""")) } }
        rule.onNodeWithContentDescription("Light").assertExists()
        rule.runOnIdle {
            assertEquals("Light", stage.registry.list().single().label)
            assertEquals("", stage.find("a")!!.label)
            name = "Lamp"
        }
        rule.onNodeWithContentDescription("Lamp").assertExists()
    }

    @Test
    fun whoeverHasTheDataJudgesATextAndNamesTheRest() {
        val stage = Stage()
        val asked = mutableListOf<String>()
        rule.setContent {
            ArxStage(stage = stage) {
                ArxPage {
                    ArxFromData(of("""{"component": "text_field", "id": "a", "ref": "x/1", "value": "no", "validate": true}""") { id, text ->
                        asked += id
                        Verdict(text != "no")
                    })
                    ArxFromData(of("""{"component": "carousel", "label": "Rooms"}"""), pages = {
                        page("Hall") { ArxText("Hall") }
                        page("Attic") { ArxText("Attic") }
                    })
                }
                ArxFromData(of("""{"component": "popover", "about": "x/1"}""")) { ArxText("About it") }
            }
        }
        rule.runOnIdle {
            assertEquals(setOf("x/1"), asked.toSet())
            assertEquals("a-more", stage.registry.contexts.last().id)
            assertEquals("not_valid", (stage.find("a") as ArxTextFieldState).whyNot()?.id)
            assertEquals(listOf("hall", "attic"), (stage.find("rooms") as ArxCarouselState).describe().single().items.map { it.id })
        }
    }

    @Test
    fun wholeNumbersInAnyForm() {
        val stage = Stage()
        val one = of("""{"component": "range_slider", "label": "R"}""").on(stage, null) {}
        assertEquals("r", one.id)
        assertEquals(20, (of("""{"component": "rating", "max": 20.0, "value": 2e1}""").on(stage, null) {} as ArxRatingState).options.max)
        assertEquals(Int.MAX_VALUE, (of("""{"component": "rating", "max": 1e30}""").on(stage, null) {} as ArxRatingState).options.max)
        assertThrows(IllegalArgumentException::class.java) { of("""{"component": "rating", "max": 2.5}""") }
    }
}
