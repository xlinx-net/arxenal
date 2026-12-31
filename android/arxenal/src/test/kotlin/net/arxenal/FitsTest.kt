package net.arxenal

import android.content.Context
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.test.core.app.ApplicationProvider
import kotlin.concurrent.thread
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.float
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** `cases/fits.json`: whether the names of a choice are seen whole, by how wide the catalogue says that each is, so that it doesn't matter which letters there are here. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h900dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class FitsTest {
    @get:Rule
    val rule = createComposeRule()

    // Letters that are as high as these, and as wide as somebody says
    private class SaidFace(cap: Float, private val wides: Map<String, Float>) : Face(cap) {
        override fun width(text: String): Float = if (text.isEmpty()) 0f else wides.getValue(text)

        override fun androidx.compose.ui.graphics.drawscope.DrawScope.write(text: String, left: Float, baseline: Float, color: androidx.compose.ui.graphics.Color, alpha: Float) = Unit
    }

    @Test
    fun everyCase() {
        val tally = Tally("fits")
        for (one in Catalogue.read("cases/fits.json").records("cases")) {
            fun number(name: String) = (one[name]?.jsonPrimitive?.float ?: 0f).dp
            val screen = one.getValue("screen").jsonObject
            val stage = Stage(
                Skins.all.first { it.id == one.text("skin") },
                Metrics(screen.getValue("width").jsonPrimitive.float.dp, screen.getValue("height").jsonPrimitive.float.dp, screen.getValue("round").jsonPrimitive.boolean),
            )
            val options: List<JsonObject> = one.records("options")
            val wides = options.associate { it.text("label") to it.getValue("wide").jsonPrimitive.float }
            // How much larger the person wants them. How wide each is has that already
            val larger = one["letters"]?.jsonPrimitive?.float ?: 1f
            fun face(size: Int) = SaidFace(stage.metrics.px(size) * 0.7f * larger, wides)
            val small = face(20)
            stage.letters = Letters(small, face(26), face(34), small)
            val choices = options.map { each -> Choice(each.text("label"), icon = each["icon"]?.jsonPrimitive?.content?.let(Icons::named)) }
            val width = number("width")
            val says = when (val name = one.text("component")) {
                "segmented" -> ArxSegmentedOptions(choices = choices).fits(stage, width)
                "radio" -> ArxRadioOptions(choices = choices).fits(stage, width, number("height"))
                "tabs" -> ArxTabsOptions(choices = choices).fits(stage, width)
                "bottom_bar" -> ArxBottomBarOptions(choices = choices).fits(stage, width)
                "wheel" -> ArxWheelOptions(items = choices.map { it.label }).fits(stage, width)
                else -> error(name)
            }
            tally.check("${one.text("component")} on ${screen.text("width")}, ${one.text("skin")}: ${one.text("says")}", one.getValue("fits").jsonPrimitive.boolean, says)
        }
        tally.done()
        assertTrue(true)
    }

    private class Asked(val name: String, val before: (Measurer, Dp) -> Boolean, val there: (Stage, Dp) -> Boolean)

    private fun askedOf(names: List<String>, icon: Icon?): List<Asked> {
        val choices = names.map { Choice(it, icon = icon) }
        val segmented = ArxSegmentedOptions(choices = choices)
        val radio = ArxRadioOptions(choices = choices)
        val tabs = ArxTabsOptions(choices = choices)
        val bar = ArxBottomBarOptions(choices = choices)
        val wheel = ArxWheelOptions(items = names)
        return listOf(
            Asked("segmented", { on, width -> segmented.fits(on, width) }, { on, width -> segmented.fits(on, width) }),
            Asked("radio", { on, width -> radio.fits(on, width, 200.dp) }, { on, width -> radio.fits(on, width, 200.dp) }),
            Asked("tabs", { on, width -> tabs.fits(on, width) }, { on, width -> tabs.fits(on, width) }),
            Asked("bottom_bar", { on, width -> bar.fits(on, width) }, { on, width -> bar.fits(on, width) }),
            Asked("wheel", { on, width -> wheel.fits(on, width) }, { on, width -> wheel.fits(on, width) }),
        )
    }

    /** Before anything is composed the answers are those of a stage that is on the screen, in each skin, on each kind of screen, and in the person's own size of letters. */
    @Test
    fun withoutAStageItSaysTheSame() {
        class Screen(val wide: Int, val high: Int, val round: Boolean)
        val context = ApplicationProvider.getApplicationContext<Context>()
        val names = listOf(listOf("Day", "Week", "Year"), listOf("Heating", "Cooling only", "Off"), listOf("iiiiiiiiiiii", "WWWWWW"), listOf("Kühlen", "Ein sehr langer Name", "Aus", "Mehr"))
        val widths = listOf(0, 60, 120, 180, 240, 300, 400)
        var skin by mutableStateOf(Skins.graphite)
        var screen by mutableStateOf(Screen(466, 466, true))
        var letters by mutableFloatStateOf(1f)
        val stage = Stage()
        // First without anything on the screen
        val all = listOf(Skins.graphite, Skins.all.first { it.density != 100 }, Skins.all.first { it.oneBit })
        val screens = listOf(Screen(466, 466, true), Screen(390, 844, false), Screen(128, 64, false))
        class Way(val skin: Skin, val screen: Screen, val letters: Float)
        val ways = all.flatMap { a -> screens.flatMap { b -> listOf(1f, 1.5f, 2f).map { Way(a, b, it) } } }
        fun answers(ask: (Asked, Dp) -> Boolean) = names.flatMap { some -> listOf(null, Icons.heart).flatMap { icon -> askedOf(some, icon).flatMap { one -> widths.map { width -> Triple("${one.name} $some ${icon?.name}", width, ask(one, width.dp)) } } } }
        val before = ways.map { way ->
            val on = Measurer(context, way.skin, Metrics(way.screen.wide.dp, way.screen.high.dp, way.screen.round), density = Density(1f, way.letters))
            answers { one, width -> one.before(on, width) }
        }
        assertTrue(before.flatten().map { it.third }.toSet().size == 2)
        // On another thread as well, as nothing is on the screen yet
        var elsewhere: List<Triple<String, Int, Boolean>>? = null
        thread {
            val on = Measurer(context, ways[1].skin, Metrics(466.dp, 466.dp, true), density = Density(1f, ways[1].letters))
            elsewhere = answers { one, width -> one.before(on, width) }
        }.join()
        assertEquals(before[1], elsewhere)
        // The letters matter
        assertTrue(before[0] != before[1] && before[1] != before[2])
        rule.setContent {
            CompositionLocalProvider(LocalDensity provides Density(1f, letters)) {
                Box(Modifier.requiredSize(screen.wide.dp, screen.high.dp)) { ArxStage(stage = stage, skin = skin, round = screen.round, animate = false) { ArxButton("One") } }
            }
        }
        val tally = Tally("fits, without a stage and with one")
        for ((i, way) in ways.withIndex()) {
            rule.runOnIdle {
                skin = way.skin
                screen = way.screen
                letters = way.letters
            }
            rule.waitForIdle()
            val there = rule.runOnIdle { answers { one, width -> one.there(stage, width) } }
            tally.check("${way.skin.id} on ${way.screen.wide} with ${way.letters}", before[i], there)
        }
        tally.done()
    }

    // What the person has set for the device is in it if nobody says another one
    @Test
    @Config(fontScale = 1.5f)
    fun theLettersOfTheDevice() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        assertEquals(1.5f, Measurer(context, Skins.graphite, Metrics(390.dp, 844.dp)).density.fontScale)
        val names = ArxSegmentedOptions(choices = listOf(Choice("Morning"), Choice("Afternoon"), Choice("Evening")))
        val phone = Metrics(390.dp, 844.dp)
        fun fits(on: Measurer) = (100..400 step 2).first { names.fits(on, it.dp) }
        assertTrue(fits(Measurer(context, Skins.graphite, phone)) > fits(Measurer(context, Skins.graphite, phone, density = Density(1f))) + 50)
    }
}
