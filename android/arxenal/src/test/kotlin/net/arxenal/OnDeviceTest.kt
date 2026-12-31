package net.arxenal

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Canvas
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.drawscope.CanvasDrawScope
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.click
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.isFocused
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** What the first run on an Android of its own found, as far as a JVM can show it. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w400dp-h800dp-mdpi")
class OnDeviceTest {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    private val stage = Stage()

    // Android refuses a pattern with a brace that closes and isn't escaped, where a JVM takes it. The kit didn't start for that
    @Test
    fun everyExpressionIsOneThatAndroidTakes() {
        val pattern = Regex("Regex\\((\"\"\"|\")(.*?)\\1")
        val found = listOf("src/main", "../arxenal-math/src/main").flatMap { File(it).walk() }.filter { it.extension == "kt" }
            .flatMap { file -> pattern.findAll(file.readText()).map { it.groupValues[2] } }
        assertTrue("None was found", found.size >= 4)
        for (one in found) {
            val without = one.replace(Regex("\\\\."), "").replace(Regex("\\{\\d+(,\\d*)?\\}"), "")
            assertTrue(one, '}' !in without && '{' !in without)
        }
    }

    // A finger is wider than a small button, and Compose gives it what is nearest
    @Test
    fun aTapJustBesideASmallControlIsForIt() {
        var pressed = 0
        rule.setContent {
            Frame(Modifier.requiredSize(390.dp, 780.dp).testTag("screen")) {
                ArxStage(stage = stage, round = false, animate = false) {
                    ArxPage(centered = true) { ArxButton("Go", size = net.arxenal.Size.Small) { pressed++ } }
                }
            }
        }
        rule.waitForIdle()
        val button = stage.find("go")!!
        val at = stage.locate!!(button, Offset(button.wide / 2, button.tall))!!
        assertTrue(button.tall < 44)
        fun tap(below: Float) = rule.onNodeWithTag("screen").performTouchInput { click(Offset(at.x, at.y + below)) }.also { rule.waitForIdle() }
        tap(2f)
        assertEquals(1, pressed)
        tap(10f)
        assertEquals(1, pressed)
    }

    // With large letters "271 degrees" was "27..." in the middle of a compass
    @Test
    fun aValueIsDrawnSmallerAndNotCut() {
        val written = mutableListOf<String>()
        val face = object : Face(7f) {
            override fun width(text: String): Float = text.length * 10f

            override fun DrawScope.write(text: String, left: Float, baseline: Float, color: Color, alpha: Float) {
                written += text
            }
        }
        val screen = Canvas(ImageBitmap(100, 100))
        CanvasDrawScope().draw(Density(1f), LayoutDirection.Ltr, screen, Size(100f, 100f)) {
            val pen = Pen(this, Component.PLAIN)
            pen.text(face, "1018 hPa", Box(0f, 0f, 50f, 20f), Align.Center, Color.Black)
            pen.whole(face, "1018 hPa", Box(0f, 0f, 50f, 20f), Align.Center, Color.Black)
            pen.whole(face, "271", Box(0f, 0f, 50f, 20f), Align.Center, Color.Black)
        }
        assertEquals(listOf("1018\u2026", "1018 hPa", "271"), written)
    }

    // In landscape a cutout is at the side. What is under a dialog is dark all the way to the edge
    @Test
    fun whatCoversTheStageCoversWhatIsBesideIt() {
        rule.setContent {
            Frame(Modifier.requiredSize(390.dp, 300.dp).testTag("screen")) {
                ArxStage(stage = stage, skin = Skins.paper, round = false, animate = false, insetLeft = 40.dp, insetRight = 10.dp) {
                    ArxPage { ArxText("Under it") }
                    ArxDialog("Really?", buttons = listOf(ArxDialogButton("Yes")))
                }
            }
        }
        rule.waitForIdle()
        assertEquals(340f, stage.metrics.width.value)
        val picture = rule.onNodeWithTag("screen").captureToImage().toPixelMap()
        val dark = picture[45, 5]
        assertTrue(dark != Skins.paper.colors.background.color)
        assertEquals(dark, picture[2, 5])
        assertEquals(dark, picture[387, 5])
    }

    // Where the device writes from right to left, -3 was 3-, and 1:24 / 3:50 the other way around
    @Test
    fun aNumberIsTheSameFromRightToLeft() {
        var way by mutableStateOf(LayoutDirection.Ltr)
        rule.setContent {
            CompositionLocalProvider(LocalLayoutDirection provides way) {
                Frame(Modifier.requiredSize(390.dp, 300.dp).testTag("screen")) {
                    ArxStage(stage = stage, round = false, animate = false) { ArxPage(centered = true) { ArxText("-3 / 1:24") } }
                }
            }
        }
        fun drawn(): List<Color> {
            rule.waitForIdle()
            val picture = rule.onNodeWithTag("screen").captureToImage().toPixelMap()
            return (0 until picture.width).flatMap { x -> (100 until 200).map { y -> picture[x, y] } }
        }
        val before = drawn()
        assertTrue(before.toSet().size > 2)
        way = LayoutDirection.Rtl
        assertTrue(before == drawn())
    }

    // Nobody could type into it on a phone
    @Test
    fun aTapIntoTheSearchOfAComboBoxBringsTheKeyboard() {
        val lands = rememberedLands
        rule.setContent {
            Frame(Modifier.requiredSize(390.dp, 780.dp).testTag("screen")) {
                ArxStage(stage = stage, round = false, animate = false, systemKeyboard = true) {
                    ArxPage { ArxComboBox(lands, label = "Country") }
                }
            }
        }
        rule.waitForIdle()
        fun tap(one: Component, x: Float, y: Float) {
            val at = stage.locate!!(one, Offset(x, y))!!
            rule.onNodeWithTag("screen").performTouchInput { click(at) }
            rule.waitForIdle()
        }
        val box = stage.find("country")!!
        tap(box, box.wide / 2, box.tall / 2)
        val find = stage.find("country-find")!!
        tap(find, find.wide / 2, find.tall - 10)
        assertEquals(find, stage.typing)
        rule.onNode(hasSetTextAction() and isFocused()).assertExists()
    }

    private val rememberedLands = listOf("Austria", "Belgium", "Chile").map { Choice(it) }

    // A letter that came before the one before it had gone to the app and back was thrown away
    @Test
    fun noLetterIsLostWhenSomebodyTypesFast() {
        rule.setContent {
            Frame(Modifier.requiredSize(390.dp, 780.dp)) {
                ArxStage(stage = stage, round = false, animate = false, systemKeyboard = true) { ArxPage { ArxTextField("Name") } }
            }
        }
        rule.waitForIdle()
        val name = stage.find("name") as ArxTextFieldState
        rule.runOnUiThread { name.type() }
        rule.waitForIdle()
        rule.mainClock.autoAdvance = false
        val field = rule.onNode(hasSetTextAction() and isFocused())
        for (letter in "abcdefghijklmnopqrstuvwxyz") {
            field.performSemanticsAction(SemanticsActions.InsertTextAtCursor) { insert -> assertTrue(insert(AnnotatedString("$letter"))) }
            rule.mainClock.advanceTimeByFrame()
        }
        rule.mainClock.autoAdvance = true
        rule.waitForIdle()
        assertEquals("abcdefghijklmnopqrstuvwxyz", name.value)
    }

    // What the app says is so, also in the text field of the system
    @Test
    fun whatTheAppDoesNotTakeIsNotInTheField() {
        rule.setContent {
            Frame(Modifier.requiredSize(390.dp, 780.dp)) {
                ArxStage(stage = stage, round = false, animate = false, systemKeyboard = true) {
                    ArxPage { ArxTextField("Name", "ab") { } }
                }
            }
        }
        rule.waitForIdle()
        rule.runOnUiThread { (stage.find("name") as ArxTextFieldState).type() }
        rule.waitForIdle()
        val field = rule.onNode(hasSetTextAction() and isFocused())
        field.performTextInput("c")
        rule.waitForIdle()
        assertEquals("ab", field.fetchSemanticsNode().config[SemanticsProperties.EditableText].text)
    }

    // A screen reader, and whatever else reads the screen, was given a password in plain letters while somebody wrote it
    @Test
    fun aSecretIsNotReadOutWhileItIsTyped() {
        rule.setContent {
            Frame(Modifier.requiredSize(390.dp, 780.dp)) {
                ArxStage(stage = stage, round = false, animate = false, systemKeyboard = true) { ArxPage { ArxSecretField("Password") } }
            }
        }
        rule.waitForIdle()
        val secret = stage.find("password") as ArxSecretFieldState
        rule.runOnUiThread { secret.type() }
        rule.waitForIdle()
        val field = rule.onNode(hasSetTextAction() and isFocused())
        field.performTextInput("hunter2")
        rule.waitForIdle()
        assertEquals("hunter2", secret.value)
        fun heard() = field.fetchSemanticsNode().config[SemanticsProperties.EditableText].text
        assertTrue(heard(), "hunter2" !in heard())
        // Nor how long it is
        val before = heard().length
        assertTrue(before > 0)
        field.performTextInput("12")
        rule.waitForIdle()
        assertEquals("hunter212", secret.value)
        assertEquals(before, heard().length)
    }

    @Test
    fun whatIsTypedIntoIsAboveTheKeyboard() {
        var keyboard by mutableStateOf(0.dp)
        rule.setContent {
            Frame(Modifier.requiredSize(390.dp, 780.dp)) {
                ArxStage(stage = stage, round = false, animate = false, systemKeyboard = true, insetBottom = keyboard) {
                    ArxPage { for (i in 1..8) ArxTextField("Field $i") }
                }
            }
        }
        rule.waitForIdle()
        val last = stage.find("field-8") as ArxTextFieldState
        fun bottom() = stage.locate!!(last, Offset(0f, last.tall))!!.y
        rule.runOnUiThread { last.type() }
        rule.waitForIdle()
        for (high in 1..10) {
            keyboard = (high * 33).dp
            rule.waitForIdle()
        }
        assertTrue("${bottom()}", bottom() <= 780 - 330)
    }
}
