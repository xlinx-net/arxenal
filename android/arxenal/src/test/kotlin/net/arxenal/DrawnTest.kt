package net.arxenal

import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PixelMap
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.dp
import net.arxenal.math.EnvelopeStage
import net.arxenal.math.RangeScale
import kotlin.math.abs
import kotlin.math.roundToInt
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.float
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** `cases/drawn.json`, by the pixels that are there and not by what works them out. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class DrawnTest {
    @get:Rule
    val rule = createComposeRule()

    private val cases = Catalogue.read("cases/drawn.json")
    private val tally = Tally("drawing cases")
    private var stage by mutableStateOf(Stage())
    private var shown by mutableStateOf<(@Composable () -> Unit)?>(null)

    private fun JsonObject.number(name: String) = getValue(name).jsonPrimitive.float

    // What is on the screen, and where the component is on it
    private fun <S : Component> drawn(state: S, content: @Composable () -> Unit): Pair<PixelMap, Offset> {
        rule.runOnIdle {
            stage = Stage()
            shown = content
        }
        rule.waitForIdle()
        val at = rule.runOnIdle { stage.locate!!(state, Offset.Zero)!! }
        return rule.onNodeWithTag("screen").captureToImage().toPixelMap() to at
    }

    private fun PixelMap.near(x: Float, y: Float): Color = this[x.roundToInt().coerceIn(0, width - 1), y.roundToInt().coerceIn(0, height - 1)]

    private fun Color.away(other: Color) = abs(red - other.red) + abs(green - other.green) + abs(blue - other.blue)

    // Which of its colours a pixel is nearest to
    private fun Color.isNearer(to: Color, than: Color) = away(to) < away(than)

    @Test
    fun picturesShowWhatTheySay() {
        rule.setContent {
            key(stage, shown) {
                Frame(Modifier.requiredSize(466.dp).testTag("screen")) { ArxStage(stage = stage, round = false, animate = false) { ArxPage(centered = true) { shown?.invoke() } } }
            }
        }
        horizons()
        cells()
        envelopes()
        meters()
        keys()
        lanes()
        signs()
        tally.done()
    }

    private fun horizons() {
        for (one in cases.records("horizon")) {
            val state = ArxAttitudeState()
            val (pixels, at) = drawn(state) { ArxAttitude("", one.number("pitch"), one.number("roll"), state = state) }
            val look = rule.runOnIdle { state.theme.on(state.behind).horizon }
            val c = rule.runOnIdle { state.face(null).h } / 2
            val left0 = at.x + state.wide / 2 - c // Below it are its words
            for (place in one.records("places")) {
                // Where nothing else is drawn: the wings, the ladder and the marks of the edge are over it, so that most of what is around says it
                val x = left0 + c + place.number("x") * c
                val y = at.y + c + place.number("y") * c
                val around = (-8..8).flatMap { dx -> (-8..8).map { dy -> pixels.near(x + dx, y + dy) } }
                val sky = around.count { it.away(look.sky) < 0.1f }
                val ground = around.count { it.away(look.ground) < 0.1f }
                val given = if (sky > ground) "sky" else if (ground > sky) "ground" else "neither"
                tally.check("horizon ${one["pitch"]} ${one["roll"]} at ${place["x"]} ${place["y"]}", place.text("is"), given)
            }
            // Which end of it is higher, by where the sky ends at the left and at the right
            if (one["crosses"] == JsonNull || abs(one.number("crosses")) > 0.55f || abs(one.number("roll")) > 60f) continue
            fun line(x: Float) = (0 until (2 * c).toInt()).map { it.toFloat() }.firstOrNull { y -> pixels.near(left0 + x, at.y + y).let { it.isNearer(look.ground, look.sky) && it.away(look.ground) < 0.1f } } ?: (2 * c)
            val left = line(c - c * 0.5f)
            val right = line(c + c * 0.5f)
            val higher = if (abs(left - right) < 3) "neither" else if (left < right) "left" else "right"
            tally.check("horizon ${one["pitch"]} ${one["roll"]}, the higher end", one.text("higher_end"), higher)
        }
    }

    private fun cells() {
        for (one in cases.records("cell_bar")) {
            val state = ArxCellState()
            val (pixels, at) = drawn(state) { ArxCell("", true, one.number("amount"), size = 300.dp, twoSided = one.getValue("two_sided").jsonPrimitive.boolean, state = state) }
            val look = rule.runOnIdle { state.lookOf(Lit(true, one.number("amount"))) }
            // Along the bar, which begins and ends an eighth from the edges, near the lower edge. Its middle line isn't a part of it
            val pad = state.wide / 8
            val way = state.wide - 2 * pad
            val row = at.y + state.tall - pad - 3
            val lit = (0..100).filter { pixels.near(at.x + pad + way * it / 100, row).isNearer(look.bar, look.rest) }
            val from = one.number("from")
            val to = one.number("to")
            val wanted = (0..100).filter { it / 100f > from + 0.03f && it / 100f < to - 0.03f }
            val dark = (0..100).filter { it / 100f < from - 0.03f || it / 100f > to + 0.03f }
            tally.check("cell $one", true to true, lit.containsAll(wanted) to dark.none { it in lit })
        }
    }

    private fun envelopes() {
        for (one in cases.records("envelope")) {
            val stages = one.records("stages").map { it.run {
                fun some(name: String) = (get(name) as? JsonPrimitive)?.float
                EnvelopeStage(text("id"), time = some("time"), level = some("level"), fixed = get("fixed") != null, curve = some("curve") ?: 0f)
            } }
            val state = ArxEnvelopeState()
            val (pixels, at) = drawn(state) { ArxEnvelope("", stages, longest = 10000f, height = 300.dp, state = state) }
            val box = state.picture
            val behind = rule.runOnIdle { state.behind }
            for (place in one.records("places")) {
                val x = at.x + box.x + place.number("x") * box.w
                val y = at.y + box.bottom - place.number("y") * box.h
                // The lines between two stages are thin, so that most around it says it
                val around = (-3..3).flatMap { dx -> (-1..1).map { dy -> pixels.near(x + dx, y + dy) } }
                val filled = around.count { it.away(behind) > 0.02f }
                tally.check("envelope ${stages[0].curve} at ${place["x"]} ${place["y"]}", place.text("is"), if (filled > around.size / 2) "below" else "above")
            }
        }
    }

    private fun meters() {
        for (one in cases.records("meter")) {
            val state = ArxStereoMeterState()
            val hangs = one.getValue("hangs").jsonPrimitive.boolean
            val (pixels, at) = drawn(state) {
                ArxStereoMeter("", one.number("value"), null, min = one.number("min"), max = one.number("max"), scale = RangeScale.Even, hangs = hangs, bands = listOf(Band(1000f, Tone.Danger)), tone = Tone.Danger, state = state)
            }
            val (box, color, rest) = rule.runOnIdle { state.theme.on(state.behind).let { Triple(state.bars.bar(0, state.wide), state.theme.markOf(Tone.Danger, state.behind), state.theme.skin.trackEmpty) } }
            val lit = (1..99).filter { pixels.near(at.x + box.x + box.w * it / 100, at.y + box.cy).isNearer(color, rest) }
            val from = one.number("from")
            val to = one.number("to")
            // Its ends are round
            val wanted = (1..99).filter { it / 100f > from + 0.04f && it / 100f < to - 0.04f }
            val dark = (1..99).filter { it / 100f < from - 0.04f || it / 100f > to + 0.04f }
            tally.check("meter $one", true to true, lit.containsAll(wanted) to dark.none { it in lit })
        }
    }

    // Notes that fall are over their keys, and as high as their time says
    private fun lanes() {
        for (one in cases.records("lanes")) {
            val state = ArxNoteLanesState()
            val from = one.getValue("from").jsonPrimitive.int
            val to = one.getValue("to").jsonPrimitive.int
            val notes = one.records("notes").map { LaneNote(note = it.getValue("note").jsonPrimitive.int, at = it.number("at"), length = it.number("length")) }
            for ((i, note) in one.records("notes").withIndex()) {
                val (pixels, at) = drawn(state) { ArxNoteLanes(notes = listOf(notes[i]), from = from, to = to, time = one.number("time"), shows = one.number("shows"), bar = 0, height = 300.dp, state = state) }
                val (color, ground) = rule.runOnIdle { state.theme.colors.primary.color to state.behind }
                fun lit(x: Float, share: Float) = pixels.near(at.x + x * state.wide, at.y + (1 - share) * state.tall).isNearer(color, ground)
                val name = "lanes at ${one["time"]}: $note"
                if ("middle" !in note) {
                    tally.check(name, false, (2..98).any { y -> (1..99).any { x -> lit(x / 100f, y / 100f) } })
                    continue
                }
                val rows = (2..98).filter { lit(note.number("middle"), it / 100f) }
                tally.check(name, true to true, rows.containsAll((2..98).filter { it / 100f > note.number("from") + 0.02f && it / 100f < note.number("to") - 0.02f }) to rows.none { it / 100f < note.number("from") - 0.02f || it / 100f > note.number("to") + 0.02f })
            }
        }
    }

    // Where the signs of a card lie, that there are no others, and that those of the lower half are on their heads. By that alone a 6 isn't a 9
    private fun signs() {
        val file = Catalogue.read("cases/cards.json").getValue("signs").jsonObject
        val each = file.records("each")
        val all = each.flatMap { one -> one.records("signs").map { it.number("x") to it.number("y") } }.distinct()
        for (one in each) {
            val state = ArxPlayingCardState()
            val rank = one.text("rank")
            val (pixels, at) = drawn(state) { ArxPlayingCard(if (rank == "ace") "AH" else "${rank}H", size = 260.dp, state = state) }
            val look = rule.runOnIdle { state.theme.on(state.behind).cards }
            val w = state.wide
            val h = state.tall
            fun ink(x: Float, y: Float) = pixels.near(at.x + x, at.y + y).isNearer(look.red, look.face)
            fun place(x: Float, y: Float) = (file.number("left") + x * (file.number("right") - file.number("left"))) * w to (file.number("top") + y * (file.number("low") - file.number("top"))) * h
            val signs = one.records("signs")
            val size = if (rank == "ace") 0.42f * w else 0.185f * w
            for (sign in signs) {
                val (x, y) = place(sign.number("x"), sign.number("y"))
                // A heart has much at both sides above its middle, and nothing there below it
                val over = ink(x - size * 0.3f, y - size * 0.3f) && ink(x + size * 0.3f, y - size * 0.3f)
                val under = ink(x - size * 0.3f, y + size * 0.3f) && ink(x + size * 0.3f, y + size * 0.3f)
                tally.check("$rank: $sign", listOf(true, !sign.getValue("turned").jsonPrimitive.boolean, sign.getValue("turned").jsonPrimitive.boolean), listOf(ink(x, y), over, under))
            }
            val there = signs.map { it.number("x") to it.number("y") }
            if (rank != "ace") for ((x, y) in all.filter { (x, y) -> there.none { it.first == x && abs(it.second - y) < 0.2f } }) {
                tally.check("$rank has none at $x $y", false, place(x, y).let { ink(it.first, it.second) })
            }
            // In both corners, each the right way up for who sits there
            val x = file.number("index_x") * w
            val y = file.number("index_suit") * h
            val by = 0.145f * w * 0.3f
            tally.check("$rank, its corners", listOf(true, false, true, false), listOf(ink(x + by, y - by), ink(x + by, y + by), ink(w - x + by, h - y + by), ink(w - x + by, h - y - by)))
        }
    }

    private fun keys() {
        val one = cases.getValue("keys").jsonObject
        val state = ArxKeysState()
        val (pixels, at) = drawn(state) {
            ArxKeys(0, from = one.getValue("from").jsonPrimitive.int, to = one.getValue("to").jsonPrimitive.int, leastOctave = 0, mostOctave = 0, names = KeyNames.None, state = state)
        }
        val look = rule.runOnIdle { state.theme.on(state.behind).keys }
        for (key in one.records("each")) {
            val black = key.getValue("black").jsonPrimitive.boolean
            val x = at.x + key.number("middle") * state.wide
            val high = pixels.near(x, at.y + state.tall * 0.3f)
            val low = pixels.near(x, at.y + state.tall * 0.8f)
            tally.check("key ${key["note"]}", black, high.isNearer(look.black, look.white))
            if (!black) tally.check("key ${key["note"]}, its lower part", true, low.isNearer(look.white, look.black))
        }
        assertTrue(one.records("each").isNotEmpty())
    }
}
