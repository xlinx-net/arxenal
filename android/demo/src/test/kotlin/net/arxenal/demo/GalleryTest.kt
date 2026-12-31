package net.arxenal.demo

import android.graphics.Bitmap
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTextReplacement
import net.arxenal.Blueprint
import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w412dp-h915dp-mdpi")
class GalleryTest {
    @get:Rule
    val rule = createAndroidComposeRule<GalleryActivity>()

    private fun press(label: String) =
        rule.onNodeWithContentDescription(label).performScrollTo().performSemanticsAction(SemanticsActions.OnClick)

    private fun picture(name: String) {
        val file = File("build/pictures/$name.png").apply { parentFile?.mkdirs() }
        val picture = rule.onRoot().captureToImage().asAndroidBitmap()
        file.outputStream().use { picture.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    @Test
    fun everyComponentHasAnExample() {
        val names = Blueprint.names.map { name -> name.split('_').joinToString("") { it.replaceFirstChar(Char::uppercaseChar) } }
        assertEquals((names + "Agent" + "Form" + "Synth" + "Remote" + "PartOfPage").sorted(), examples.map { it.name }.sorted())
    }

    // A dot at what wasn't sent, and what it is elsewhere, until it is sent
    @Test
    fun theFormSaysWhatWasChangedAndWhatItIsElsewhere() {
        fun says(label: String, state: String) =
            rule.onNode(hasContentDescription(label) and SemanticsMatcher.expectValue(SemanticsProperties.StateDescription, state)).assertExists()
        rule.waitForIdle()
        press("Form")
        rule.waitForIdle()
        press("Pump")
        rule.waitForIdle()
        says("Pump", "Changed")
        press("Somebody turns it off")
        rule.waitForIdle()
        says("Pump", "Changed, Is off now")
        says("Warm", "21\u00B0, Is 17\u00B0 now")
        picture("Form changed")
        press("Send")
        rule.waitForIdle()
        rule.onNodeWithContentDescription("Send").assertDoesNotExist()
        says("Warm", "21\u00B0")
    }

    // An app has no words yet, and nobody reads a number that means nothing
    @Test
    fun whatOnlyTheAppKnowsIsSaidInItsWords() {
        fun state(label: String) = rule.onNodeWithContentDescription(label).fetchSemanticsNode().config.getOrNull(SemanticsProperties.StateDescription)
        rule.waitForIdle()
        press("Remote")
        rule.waitForIdle()
        press("Whole")
        rule.waitForIdle()
        assertEquals("63 ms", state("Amp, Decay"))
        assertEquals("80 Hz, Set by the patch", state("Band from"))
        picture("Remote whole")
        press("It has sent its words")
        press("Some of it is locked")
        press("There is a dial")
        rule.waitForIdle()
        assertEquals("not known", state("Amp, Decay"))
        assertEquals("not known", state("Band from"))
        picture("Remote without words")
    }

    // Messages are handed in, the surface is there, and what somebody does on it goes back
    @Test
    fun whatAnAgentSaysIsDrawn() {
        rule.waitForIdle()
        press("Agent")
        rule.waitForIdle()
        press("Whole")
        rule.waitForIdle()
        for (name in listOf("lamp", "form")) {
            press("Hand in")
            rule.waitForIdle()
            rule.onNodeWithTag("surface-$name").performScrollTo().assertIsDisplayed()
            picture("Agent $name")
            press("Next example")
            rule.waitForIdle()
        }
        press("Save")
        rule.waitForIdle()
        rule.onNode(hasContentDescription("\"name\":\"save\"", substring = true)).assertExists()
        rule.onNodeWithTag("messages").performTextReplacement("nonsense")
        press("Hand in")
        rule.waitForIdle()
        rule.onNode(hasContentDescription("A message has to be an object.", substring = true)).assertExists()
    }

    @Test
    fun everyExampleOpensAndGoesBack() {
        rule.waitForIdle()
        picture("Gallery")
        for (one in examples) {
            press(one.name)
            rule.waitForIdle()
            picture(one.name)
            rule.onNodeWithTag("screen").assertExists(one.name)
            rule.runOnUiThread { rule.activity.onBackPressedDispatcher.onBackPressed() }
            rule.waitForIdle()
        }
    }
}
