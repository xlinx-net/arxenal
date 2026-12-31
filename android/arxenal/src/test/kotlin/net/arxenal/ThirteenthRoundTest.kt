package net.arxenal

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import net.arxenal.math.Envelopes
import net.arxenal.math.EnvelopeStage
import net.arxenal.math.WordsFor
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** The decisions 189 to 216 where the cases of the catalogue say nothing. */
class ThirteenthRoundTest {
    private val stage = Stage()
    private val told = mutableListOf<Any?>()

    private fun <O : Any, S : ComponentState<O>> put(state: S, options: O, values: Values = Values.Own, parent: Component? = null): S {
        state.stage = stage
        state.take(options, values)
        stage.add(state, parent)
        val size = state.measure(null)
        state.wide = size.w
        state.tall = size.h
        return state
    }

    private fun one(id: String) = stage.registry.list().first { it.id == id }

    private fun stateOf(id: String): JsonObject =
        stage.registry.document(About("x")).getValue("affordances").jsonArray.map { it.jsonObject }.first { it["id"] == JsonPrimitive(id) }.getValue("state").jsonObject

    // --- 189 to 191, 196: words, words but none, and an empty list

    @Test
    fun noWordsAndNoneForAValueAreTwoThings() {
        val slider = put(ArxSliderState(89f), ArxSliderOptions("Cutoff", max = 200f, unit = "Hz"))
        assertNull(one("cutoff").says)
        assertFalse("says" in stateOf("cutoff"))
        assertEquals("89 Hz", slider.shownWords)
        slider.onlySays = true
        slider.says = WordsFor() // It has words, and none yet
        assertEquals("", one("cutoff").says)
        assertEquals(JsonPrimitive(""), stateOf("cutoff")["says"])
        assertEquals("", slider.shownWords)
        assertEquals("Cutoff: not known", slider.reads)
        slider.says = WordsFor(89f to "5 ms", 200f to "all of it")
        assertEquals("5 ms", one("cutoff").says)
        assertEquals("", slider.reads)
        slider.says = { "" } // A function that gives an empty text says the same
        assertEquals("", one("cutoff").says)
        slider.says = null
        slider.onlySays = false
        assertNull(one("cutoff").says)
        // Without onlySays a value without words is a number
        slider.says = WordsFor(1f to "Saw")
        assertNull(one("cutoff").says)
        assertEquals("89 Hz", slider.shownWords)
        // Nobody knows the value, which has nothing to do with words
        slider.onlySays = true
        slider.setUnknown()
        assertNull(one("cutoff").says)
    }

    @Test
    fun wordsAreForTheValueThatIsHeld() {
        val slider = put(ArxSliderState(0.445f), ArxSliderOptions("Fine", max = 1f, step = 0.001f, onlySays = true, says = WordsFor("0.445".toDouble().toFloat() to "so much", 7f to "all")))
        assertEquals("so much", slider.shownWords)
        slider.setValue(0.4451f)
        assertEquals("", slider.shownWords)
        slider.setValue(1f) // Words for one beyond the end are those of the end
        assertEquals("all", slider.shownWords)
        // Steps that fall together once they are rounded
        val large = put(ArxNumberState(1_000_000f), ArxNumberOptions("Large", max = 2_000_000f, onlySays = true, says = WordsFor(1_000_002f to "two more")))
        assertEquals("", large.shownWords)
        large.setValue(1_000_002f)
        assertEquals("two more", large.shownWords)
    }

    @Test
    fun anEmptyListOutOfDataIsntNone() {
        fun says(text: String): String? {
            val stage = Stage()
            Blueprint.of(Json.parseToJsonElement("""{"component":"range_slider","label":"Band"$text}""").jsonObject).on(stage, null) {}
            return stage.registry.list().first().says
        }
        assertNull(says(""))
        assertNull(says(""","low_says":null"""))
        assertEquals("", says(""","low_says":[]"""))
        assertEquals("80 Hz", says(""","low_says":[{"value":25,"text":"80 Hz"}]"""))
    }

    @Test
    fun oneEndWithoutWordsDoesntTakeThoseOfTheOther() {
        val band = put(ArxRangeSliderState(40f, 150f), ArxRangeSliderOptions("Band", max = 200f, unit = "Hz", highSays = WordsFor(150f to "3.6 kHz")))
        assertEquals("40 Hz - 3.6 kHz", band.words) // The unit is said beside words of the app's
        band.lowSays = WordsFor()
        assertEquals("to 3.6 kHz", band.words)
        band.lowSays = WordsFor(40f to "80 Hz")
        band.set(40f, 151f)
        assertEquals("from 80 Hz", band.words)
        band.set(41f, 151f)
        assertEquals("", band.words)
        band.lowSays = null
        band.highSays = null
        assertEquals("41 - 151 Hz", band.words)
    }

    // --- 192 to 195: places

    @Test
    fun aPlaceIsNeverATime() {
        val stages = listOf(
            EnvelopeStage("attack", time = 10_000f, level = 1f, place = 0.5f, steps = 100, fixed = true, timeSays = WordsFor()),
            EnvelopeStage("decay", place = 0.25f),
            EnvelopeStage("sustain", level = 0.5f, levelSays = WordsFor(0.5f to "-6 dB")),
        )
        val amp = put(ArxEnvelopeState(), ArxEnvelopeOptions("Amp", stages = stages, onChange = { stage, part, value -> told += Triple(stage, part, value) }), Values.Said)
        assertNull(amp.stages[0].time) // With both the place counts
        assertEquals("Amp: Attack not known, Decay 25.0%, Sustain -6 dB", amp.reads)
        assertFalse(amp.reads.contains("ms"))
        assertTrue(amp.setTimeSays("attack", WordsFor(0.5f to "80 ms")))
        assertEquals("80 ms", one("amp-attack").says)
        assertFalse(amp.setLevelSays("nothing", null))
        assertTrue(amp.setLevelSays("sustain", null))
        assertEquals("50%", one("amp-sustain").says)
        assertEquals(Outcome.Done, stage.registry.operate("amp-decay", Operation.Set(0.4f)))
        assertEquals(Triple("decay", "place", 0.4f), told.single())
        // It is kept as what it is
        val again = ArxEnvelopeState().apply { restore(amp.save()!!) }
        assertEquals(amp.stages.map { listOf(it.id, it.time, it.place, it.steps, it.level) }, again.stages.map { listOf(it.id, it.time, it.place, it.steps, it.level) })
        assertEquals(Envelopes.adsr().map { it.id }, ArxEnvelopeState().stages.map { it.id })
    }

    @Test
    fun aStripWithoutDbSaysNothingAboutIt() {
        val strip = put(ArxMixerStripState(), ArxMixerStripOptions("Drums", level = 0.5f, min = 0f, max = 1f, levelSteps = 10, pan = 0.25f, panMin = -1f, panMax = 1f, panStep = 0.25f, onPan = {}), Values.Said)
        assertEquals("Drums: 50%, pan 0.25R", strip.reads)
        one("drums-level").run { assertEquals(listOf<Any?>("", null, emptyList<Any>(), 10), listOf(unit, default, marks, steps)) }
        strip.levelSays = WordsFor()
        strip.panSays = WordsFor()
        assertEquals("Drums: not known, pan not known", strip.reads)
        strip.panSays = null
        strip.setPan(-0.25f)
        assertEquals("0.25L", one("drums-pan").says)
    }

    @Test
    fun aTempoInTheAppsWordsWorksOutNoTime() {
        val player = put(ArxTransportState(), ArxTransportOptions(tempo = 0f, slowest = 0f, position = 1920, onTempo = {}, tempoSays = WordsFor(0f to "120.0")), Values.Said)
        assertEquals("Position 2.1.1, 120.0", player.reads.replace(Regex("Position [0-9.]+"), "Position 2.1.1"))
        assertEquals("", one("player-tempo").unit)
        player.tempoSays = null
        player.setTempo(120f)
        assertEquals("bpm", one("player-tempo").unit)
        assertTrue(player.reads, player.reads.contains("0:0"))
    }

    // --- 198 to 200: one part, and the nearest reason

    @Test
    fun theNearestReasonThatSaysSomethingCounts() {
        val card = put(ArxCardState(), ArxCardOptions("Lamp"))
        val tempo = put(ArxTransportState(tempo = 100f), ArxTransportOptions(onTempo = {}, disabledParts = listOf(DisabledPart("tempo"), DisabledPart("play", "Nothing to play"))), parent = card)
        fun why() = listOf("player-play", "player-tempo").map { one(it).whyDisabled }
        assertEquals(listOf("Nothing to play", ""), why())
        tempo.enabled = false
        assertEquals(listOf("Nothing to play", ""), why())
        card.enabled = false
        card.whyDisabled = "The lid is open"
        assertEquals(listOf("Nothing to play", "The lid is open"), why())
        tempo.whyDisabled = "Broken"
        assertEquals(listOf("Nothing to play", "Broken"), why())
        tempo.enabled = true // It is only in something that is disabled now
        assertEquals("The lid is open", tempo.whyDisabled)
        card.enabled = true
        assertEquals(listOf("Nothing to play", ""), why())
        tempo.disabledParts = emptyList()
        assertTrue(one("player-tempo").enabled)
    }

    @Test
    fun nothingGetsAroundAPartThatCantBeChanged() {
        val head = put(ArxPadState(), ArxPadOptions("Head", onChange = { x, y -> told += x to y }, disabledParts = listOf(DisabledPart("x"))))
        head.nudge(3, 2)
        assertEquals(listOf<Any?>(0f to 2f), told)
        val field = put(ArxXyFieldState(), ArxXyFieldOptions(targets = listOf(XyTarget("a"), XyTarget("b")), disabledParts = listOf(DisabledPart("a"))), Values.Said)
        field.nudge(3, 2)
        assertEquals(0f to 2f, field.value("a") to field.value("b"))
        // By the id of the target, wherever that is now
        field.choose("b", "a")
        assertEquals(listOf(true, false), listOf("xy-x", "xy-y").map { one(it).enabled })
        // A tap for the tempo sets that
        val player = put(ArxTransportState(tempo = 100f), ArxTransportOptions(onTempo = { told += it }, clock = { 0 }, disabledParts = listOf(DisabledPart("tempo"))))
        told.clear()
        player.tap(0)
        player.tap(1000)
        assertEquals(100f, player.tempo)
        assertTrue(told.isEmpty())
        // Its pad stays on, and its amount can be turned
        val echo = put(ArxCellState(), ArxCellOptions("Echo", disabledParts = listOf(DisabledPart("on"))))
        stage.click(echo)
        assertFalse(echo.on)
        echo.nudge(2)
        assertEquals(0.1f, echo.amount, 1e-6f)
        echo.disabledParts = listOf(DisabledPart("amount"))
        echo.nudge(2)
        assertEquals(0.1f, echo.amount, 1e-6f)
        stage.click(echo)
        assertTrue(echo.on)
        // The app can say what it is all the same
        head.set(50f, 50f)
        assertEquals(50f, head.x, 0f)
    }

    // --- 215, 205

    @Test
    fun aReadingIsWrittenAsItIsTold() {
        for ((value, step, wanted) in listOf(Triple(21.3f, 0.5f, "21.5"), Triple(21.2f, 0.5f, "21.0"), Triple(1013f, 5f, "1015"), Triple(-0.2f, 0.5f, "0.0"), Triple(7f, 1f, "7"), Triple(0.26f, 0.25f, "0.25"))) {
            val room = ArxReadingState()
            val stage = Stage()
            room.stage = stage
            room.take(ArxReadingOptions("Room", value = value, step = step, past = listOf(value, value)))
            stage.add(room)
            assertEquals(wanted, room.text)
            assertEquals(wanted.toFloat(), stage.registry.list().single().value, 1e-4f)
            assertTrue(room.reads, room.reads.contains(room.word(Word.Lately, wanted, wanted)))
        }
    }

    @Test
    fun anEmptyPileIsNoCard() {
        val pile = put(ArxCardPileState(), ArxCardPileOptions(count = 0, label = "Stock"))
        val some = put(ArxCardPileState(), ArxCardPileOptions(count = 3, label = "Rest", faceUp = true))
        assertNotEquals(pile.reads, some.reads)
        assertEquals("Trump: a card, face down", put(ArxPlayingCardState(), ArxPlayingCardOptions("", label = "Trump", faceUp = false)).reads)
        assertEquals("No: no card", put(ArxPlayingCardState(), ArxPlayingCardOptions("ZZ", label = "No", faceUp = false)).reads)
    }
}
