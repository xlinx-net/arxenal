package net.arxenal

import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.click
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpRect
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

// The steps of a pattern, as many toggles in a row. It is the example of "A component of your own" in README.md, and nothing in it is private to the kit
class PatternState(private val count: Int = 8, private val onChange: (step: Int, on: Boolean) -> Unit = { _, _ -> }) : ArxOwnState() {
    // Those that are on, from 0
    private var on by mutableStateOf(emptySet<Int>())

    override fun sizeFor(width: Dp?, px: (Int) -> Dp): DpSize = DpSize(width ?: px(330), px(44))

    override fun ArxDrawing.draw() {
        for (i in 0 until count) face(placeAt(i, size), if (i in on) Variant.Solid else Variant.Outline, Tone.Primary)
    }

    override val places: Int get() = count

    override fun placeAt(place: Int, size: DpSize): DpRect {
        val each = size.width / count
        return DpRect(each * place + 1.dp, 0.dp, each * (place + 1) - 1.dp, size.height)
    }

    override fun press(place: Int): Unit = put(place, place !in on)

    override val endings: List<String> get() = (1..count).map { "-$it" }

    override fun affordances(): List<Affordance> = (0 until count).map { affordance(Kind.Toggle, "-${it + 1}", "$label ${it + 1}").copy(on = it in on) }

    override fun operate(ending: String, operation: Operation): Outcome {
        if (operation !is Operation.Flip) return Outcome.Unsupported
        put(ending.drop(1).toInt() - 1, operation.on)
        return Outcome.Done
    }

    private fun put(place: Int, now: Boolean) {
        if (now == place in on) return
        on = if (now) on + place else on - place
        tell()
        if (isThere) onChange(place + 1, now)
    }
}

@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class OwnTest {
    @get:Rule
    val rule = createComposeRule()

    @Test
    fun aComponentOfOnesOwnIsLikeTheKits() {
        val stage = Stage()
        val told = mutableListOf<Pair<Int, Boolean>>()
        var enabled by mutableStateOf(true)
        rule.setContent {
            Frame(Modifier.requiredSize(466.dp).testTag("screen")) {
                ArxStage(stage = stage, round = false, animate = false) {
                    ArxPage {
                        ArxOwn(remember { PatternState { step, on -> told += step to on } }, label = "Kick", enabled = enabled, whyDisabled = "No kit")
                        ArxButton("Next")
                    }
                }
            }
        }
        rule.waitForIdle()
        // The dial
        rule.runOnIdle {
            repeat(3) { stage.turn(1) }
            stage.press()
        }
        assertEquals(listOf(3 to true), told)
        // Others
        rule.runOnIdle {
            assertEquals(Outcome.Done, stage.registry.operate("kick-5", Operation.Flip(true)))
            assertEquals(Outcome.Unsupported, stage.registry.operate("kick-5", Operation.Set(1f)))
            assertEquals(Outcome.Unknown, stage.registry.operate("kick-9", Operation.Flip(true)))
            val all = stage.registry.list()
            assertEquals((1..8).map { "kick-$it" } + "next", all.map { it.id })
            assertEquals(listOf(3, 5), all.filter { it.on }.map { it.label.removePrefix("Kick ").toInt() })
            assertEquals("kick", all[0].together)
        }
        // A finger and a screen reader
        val at = rule.runOnIdle { stage.find("kick")!!.let { one -> stage.locate!!(one, one.stopBox(0).let { Offset(it.cx, it.cy) })!! } }
        rule.onNodeWithTag("screen").performTouchInput { click(at) }
        rule.waitForIdle()
        rule.onNodeWithContentDescription("Kick 1").assertIsOn()
        rule.onNodeWithContentDescription("Kick 2").performSemanticsAction(SemanticsActions.OnClick)
        rule.waitForIdle()
        assertEquals(listOf(3 to true, 5 to true, 1 to true, 2 to true), told)
        rule.onNodeWithTag("screen").captureToImage()
        enabled = false
        rule.waitForIdle()
        rule.runOnIdle {
            assertEquals("No kit", stage.registry.list()[0].whyDisabled)
            assertEquals(Outcome.NoEffect, stage.registry.operate("kick-5", Operation.Flip(false)))
        }
    }
}
