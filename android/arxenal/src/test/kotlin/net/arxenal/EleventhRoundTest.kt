package net.arxenal

import net.arxenal.math.TakesHold
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

/** The decisions 140 to 153 where the cases of the catalogue say nothing. */
class EleventhRoundTest {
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

    private fun card(title: String, parent: Component? = null) = put(ArxCardState(), ArxCardOptions(title), parent = parent)

    private fun one(id: String) = stage.registry.list().first { it.id == id }

    private fun stateOf(id: String): JsonObject =
        stage.registry.document(About("x")).getValue("affordances").jsonArray.map { it.jsonObject }.first { it["id"] == JsonPrimitive(id) }.getValue("state").jsonObject

    // --- 140 to 142

    @Test
    fun aHoleIsTheSameWhicheverWayItIsSaid() {
        val heat = put(ArxLineChartState(), ArxLineChartOptions("Heat", points = listOf(ChartPoint("a", null), ChartPoint("b", Float.NaN), ChartPoint("c", 2f))))
        assertEquals("Heat: 1 point, 2, 2 not known", heat.reads)
        assertEquals(listOf("a: not known", "b: not known", "c: 2"), one("heat").items.map { it.label })
        val wind = put(ArxSparklineState(), ArxSparklineOptions(listOf(3f, null, Float.POSITIVE_INFINITY, 5f)))
        assertEquals("2 points, from 3 to 5, last 5, 2 not known", wind.reads)
        wind.push(null)
        assertEquals("1 point, 5, 3 not known", wind.reads)
        wind.set(emptyList())
        assertEquals("Nothing yet", wind.reads)
        // In data as well, but what isn't a number there is a mistake
        fun values(text: String) = (Blueprint.of(Json.parseToJsonElement("""{"component":"sparkline","values":$text}""").jsonObject).on(Stage(), null) {} as ArxSparklineState).reads
        assertEquals("1 point, 3, 1 not known", values("[null,3]"))
        assertThrows(IllegalArgumentException::class.java) { values("""["a"]""") }
    }

    @Test
    fun severalLinesHaveAsManyPointsAsTheLongest() {
        val heat = put(ArxLineChartState(), ArxLineChartOptions("Heat", points = listOf(ChartPoint("a", 9f)), series = listOf(ChartSeries("In", listOf(1f, 2f, 3f)), ChartSeries())))
        assertEquals(listOf("a", "item-2", "item-3") to 2, heat.points.map { it.id } to heat.point)
        assertEquals("a: In 1, line 2 not known", one("heat").items[0].label)
        heat.setSeries(listOf(ChartSeries("Out", listOf(null, 4f))), listOf(ChartPoint("x")))
        assertEquals("Heat: Out: 1 point, 4, 1 not known" to 1, heat.reads to heat.point)
        assertEquals(listOf("Out"), heat.series.map { it.label })
        // With one line it is as without, but for its name
        heat.setSeries(emptyList(), listOf(ChartPoint("x", 5f)))
        assertEquals("Heat: 1 point, 5", heat.reads)
        // After the last way to draw them it begins again
        heat.setSeries(List(5) { ChartSeries(values = listOf(1f)) })
        assertEquals(heat.strokeOf(0), heat.strokeOf(4))
        assertEquals(4, (0..3).map { heat.strokeOf(it) }.distinct().size)
    }

    // --- 153

    @Test
    fun whatHardlyChangesDoesSoOnAChartAsWell() {
        fun chart(step: Float?, vararg series: ChartSeries) = put(
            ArxLineChartState(),
            ArxLineChartOptions(points = listOf(21f, 21.1f).map { ChartPoint(value = it) }, series = series.asList(), leastStep = step),
        )
        fun ArxLineChartState.span(line: Int = 0) = scaleOf(line).let { it.high - it.low }
        assertTrue(chart(null).span() < 0.5f)
        for (odd in listOf(0f, -1f, Float.NaN)) assertEquals(chart(null).span(), chart(odd).span())
        assertTrue(chart(0.1f).span() >= 1f)
        // Of several on one scale the largest counts, and each its own if they are apart
        val two = arrayOf(ChartSeries(values = listOf(21f, 21.1f), leastStep = 1f), ChartSeries(values = listOf(21f, 21.1f)))
        assertTrue(chart(0.1f, *two).span() >= 10f)
        val apart = put(ArxLineChartState(), ArxLineChartOptions(series = two.asList(), leastStep = 0.1f, ownScales = true))
        assertTrue(apart.span(0) >= 10f && apart.span(1) in 1f..5f)
    }

    // --- 143

    @Test
    fun aReadingSaysWhatOthersGet() {
        val room = put(ArxReadingState(), ArxReadingOptions("Room", value = 21.3f, step = 0.5f, unit = "\u00B0C"))
        assertEquals("21.5\u00B0C" to 21.5f, room.text to one("room").value)
        val before = stage.registry.seq
        room.setPast(listOf(19f, null, 21f))
        assertEquals(before, stage.registry.seq)
        assertEquals("Room: 21.5\u00B0C, lately from 19.0 to 21.0\u00B0C", room.reads)
        assertFalse("past" in stage.registry.document(About("x")).toString())
        room.setText("Open")
        assertEquals(Triple(true, null, "Open\u00B0C"), Triple(room.known, room.value, room.text))
        room.set(Float.NaN)
        assertEquals(Triple(false, "--", JsonNull as JsonElement?), Triple(room.known, room.text, stateOf("room")["value"]))
        room.set(0f)
        assertEquals(JsonPrimitive(0L), stateOf("room")["value"])
        // Two without a label
        put(ArxReadingState(), ArxReadingOptions())
        put(ArxReadingState(), ArxReadingOptions())
        assertEquals(listOf("reading", "reading-2"), stage.registry.list().drop(1).map { it.id })
        assertEquals("not known", (stage.find("reading") as ArxReadingState).reads)
    }

    // --- 144, by a clock that is handed in

    @Test
    fun wordsGoByOnlyWhileTheyAreTooLong() {
        var now = 500L
        val words = put(ArxMarqueeState(), ArxMarqueeOptions("Some words", speed = 80, clock = { now }))
        fun at(time: Long): Int {
            now = time
            words.tick()
            return words.gone
        }
        assertEquals(false to 0, words.isMoving to at(9000)) // They fit
        words.wide /= 2
        assertEquals(true to 0, words.isMoving to at(10_000)) // This is when they began
        assertEquals(listOf(0, 0, 80, 120), listOf(11_999L, 12_000L, 13_000L, 13_500L).map(::at))
        // By the clock, and not by how often somebody looked
        assertEquals(80, at(13_000))
        // One that begins again begins them again
        assertEquals(0, at(3))
        assertEquals(80, at(3003))
        words.moves = false
        assertEquals(false to 0, words.isMoving to words.gone)
        words.moves = true
        assertEquals(0 to 80, words.gone to at(6003))
        words.setText("Other words")
        assertEquals(0, words.gone)
        assertEquals(0 to 80, at(20_000) to at(23_000))
        // Who asks for less motion while they move has them stand still
        stage.metrics = Metrics(stage.metrics.width, stage.metrics.height, stage.metrics.round, animate = false)
        assertEquals(false to 0, words.isMoving to words.gone)
        assertEquals("Other words", words.reads)
        assertEquals(emptyList<Affordance>() to 0, stage.registry.list() to words.stops)
    }

    @Test
    fun withoutAClockItIsThatOfTheStage() {
        var now = 0L
        stage.clock = { now }
        val words = put(ArxMarqueeState(), ArxMarqueeOptions("Some words"))
        words.wide /= 2
        words.tick()
        now = 3000
        words.tick()
        assertEquals(60, words.gone) // On a screen of 466
    }

    // --- 145 to 147

    @Test
    fun whatIsNoNumberAtFirstIsNotKnown() {
        for (odd in listOf(Float.NaN, Float.POSITIVE_INFINITY)) {
            assertEquals(listOf(false, false, false, false, false, false), listOf(ArxFaderState(odd).known, ArxDialState(odd).known, ArxSliderState(odd).known, ArxNumberState(odd).known, ArxStepperState(odd).known, ArxMixerStripState(odd).known))
        }
        assertFalse(put(ArxMixerStripState(), ArxMixerStripOptions("Drums", level = Float.NaN), Values.Said).known)
        val slider = put(ArxSliderState(), ArxSliderOptions("Heat", value = Float.NaN), Values.Said)
        slider.take(ArxSliderOptions("Heat", value = Float.NaN))
        assertFalse(slider.known)
        slider.take(ArxSliderOptions("Heat", value = 3f))
        slider.take(ArxSliderOptions("Heat", value = Float.NaN))
        assertEquals(true to 3f, slider.known to slider.value)
    }

    // --- 148

    @Test
    fun whatIsInACardGoesWithIt() {
        val card = card("Cellar")
        val inner = card("Shelf", card)
        val lamp = put(ArxToggleState(), ArxToggleOptions("Lamp"), parent = inner)
        val fan = put(ArxToggleState(), ArxToggleOptions("Fan"), parent = card)
        val water = put(ArxReadingState(), ArxReadingOptions("Water", value = 3f), parent = inner)
        val strip = put(ArxMixerStripState(), ArxMixerStripOptions("Drums", onMute = { told += it }), parent = inner)
        fan.enabled = false
        card.whyDisabled = "Locked"
        assertEquals("", one("lamp").whyDisabled)
        card.enabled = false
        assertEquals(listOf(false, false, true, false, false), listOf("lamp", "fan", "water", "drums-mute", "drums-level").map { one(it).enabled })
        // One of its own without a reason has that of the card, and one with a reason keeps it
        assertEquals(listOf("Locked", "Locked", "", "Locked"), listOf("lamp", "fan", "water", "drums-level").map { one(it).whyDisabled })
        fan.whyDisabled = "Broken"
        inner.whyDisabled = "Never said"
        assertEquals(listOf("Broken", "Locked"), listOf("fan", "lamp").map { one(it).whyDisabled })
        lamp.flip()
        assertEquals(Outcome.NoEffect to false, stage.registry.operate("lamp", Operation.Flip(true)) to lamp.on)
        assertEquals(Outcome.Unsupported, stage.registry.operate("water", Operation.Invoke()))
        // Both have to be lifted
        inner.enabled = false
        card.enabled = true
        assertEquals("Never said", one("lamp").whyDisabled)
        assertFalse(lamp.enabled || strip.enabled)
        inner.enabled = true
        assertEquals(listOf(true, false, true, true), listOf("lamp", "fan", "drums-mute", "drums-level").map { one(it).enabled })
        assertFalse(water.reads.isEmpty())
    }

    @Test
    fun whatWasOpenedInACardClosesWithIt() {
        for (goes in listOf<Component.() -> Unit>({ enabled = false }, { hidden = true })) {
            val card = card("Cellar")
            val scene = put(ArxSelectState(), ArxSelectOptions("Scene", choices = listOf(Choice("One"), Choice("Two"))), parent = card)
            stage.turnTo(scene)
            stage.press()
            assertTrue(stage.canGoBack)
            goes(card)
            assertFalse(stage.canGoBack)
            stage.remove(scene)
            stage.remove(card)
        }
    }

    @Test
    fun aControlInTheHandHasToMoveAgainAfterThat() {
        val card = card("Cellar")
        val dial = put(ArxDialState(), ArxDialOptions("Mix", value = 40f, pickup = 40f, takesHold = TakesHold.Jump, onChange = { told += it }), Values.Said, card)
        val strip = put(ArxMixerStripState(), ArxMixerStripOptions("Drums", level = -20f, onLevel = { told += it }), Values.Said, card)
        strip.controlAt(-20f)
        dial.controlAt(41f)
        strip.controlAt(-19f)
        assertEquals(2, told.size)
        card.enabled = false
        dial.controlAt(80f)
        strip.controlAt(-5f)
        card.enabled = true
        dial.controlAt(81f)
        strip.controlAt(-4f)
        assertEquals(2, told.size)
        dial.controlAt(84f)
        strip.controlAt(-30f) // Past the level
        assertEquals(listOf<Any?>(84f, -30f), told.drop(2).map { Math.round(it as Float).toFloat() })
    }

    @Test
    fun aControlInTheHandDoesNotReachIntoWhatIsClosed() {
        val more = put(ArxAccordionState(true), ArxAccordionOptions("More", open = true))
        val fader = put(ArxFaderState(), ArxFaderOptions("Echo", value = 20f, pickup = 60f, takesHold = TakesHold.Scaled, onChange = { told += it }), Values.Said, more)
        fader.controlAt(70f)
        assertEquals(listOf<Any?>(40f), told)
        more.setOn(false)
        more.setOn(true)
        fader.controlAt(71f)
        assertEquals(1, told.size)
        fader.controlAt(85f)
        assertEquals(2, told.size)
    }

    // --- 149

    @Test
    fun aNoteThatGetsLongerStaysWhereItIs() {
        val some = listOf(RollNote("a", 60, 3.75f, 0.25f), RollNote("b", 62, 1 / 3f, 0.25f), RollNote("c", 64, 2.5f, 0.5f))
        val roll = put(ArxPianoRollState(), ArxPianoRollOptions("Lead", notes = some, length = 4f, snap = 1f, tools = true, onChange = { told.add(it) }), Values.Said)
        fun of(id: String) = roll.notes.first { it.id == id }.run { at to length }
        // The dial, on its third press
        stage.focus(roll, 2, true)
        repeat(2) { stage.press() }
        stage.turn(3)
        stage.letGo()
        assertEquals(3.75f to 0.25f, of("a"))
        assertEquals(0, told.size)
        // Several at once, each as far as there is room for it
        assertEquals(Outcome.Done, stage.registry.operate("lead-change", Operation.Invoke("a b c: length +9")))
        assertEquals(listOf(3.75f to 0.25f, 1 / 3f to 4 - 1 / 3f, 2.5f to 1.5f), listOf("a", "b", "c").map(::of))
        // Its beginning is moved by who says so
        assertEquals(Outcome.Done, stage.registry.operate("lead-change", Operation.Invoke("a: at -1")))
        assertEquals(2.75f to 0.25f, of("a"))
    }

    // --- 151

    @Test
    fun whatNobodyKnowsIsKeptAsThat() {
        fun <S : ComponentState<*>> S.again(make: () -> S): S = make().also { it.restore(save()!!) }
        assertFalse(ArxSliderState(null).again { ArxSliderState() }.known)
        assertFalse(ArxNumberState(null).again { ArxNumberState() }.known)
        assertFalse(ArxStepperState(null).again { ArxStepperState() }.known)
        assertFalse(ArxToggleState(null).again { ArxToggleState(true) }.known)
        assertEquals(true to true, ArxToggleState(true).again { ArxToggleState(null) }.run { known to on })
        assertEquals(true to 7f, ArxStepperState(7f).again { ArxStepperState(null) }.run { known to value })
    }

    @Test
    fun aToggleThatNobodyKnowsIsNotOff() {
        val pump = put(ArxToggleState(null), ArxToggleOptions("Pump", on = null, onChange = { told += it }))
        assertEquals("Pump: not known" to false, pump.reads to pump.on)
        assertFalse("on" in stateOf("pump"))
        pump.flip()
        stage.click(pump)
        assertEquals(Outcome.BadArguments, stage.registry.operate("pump", Operation.Set(0.5f)))
        assertEquals(emptyList<Any?>() to false, told to pump.known)
        assertEquals(Outcome.Done, stage.registry.operate("pump", Operation.Set(0f)))
        assertEquals(listOf<Any?>(false) to true, told to pump.known)
        assertEquals(JsonPrimitive(false) to "", stateOf("pump")["on"] to pump.reads)
        pump.setUnknown()
        pump.setOn(false)
        assertEquals(1 to true, told.size to pump.known) // From code nobody is told
        // Left out in data it is off
        fun toggle(text: String) = Blueprint.of(Json.parseToJsonElement(text).jsonObject).on(Stage(), null) {} as ArxToggleState
        assertEquals(listOf(true, false), listOf("""{"component":"toggle"}""", """{"component":"toggle","on":null}""").map { toggle(it).known })
    }

    @Test
    fun aStepperKeepsItsUnitWhileNobodyKnowsIt() {
        val units = listOf(StepperUnit("m"), StepperUnit("km", factor = 1000f))
        val way = put(ArxStepperState(5f), ArxStepperOptions("Way", units = units, min = 1f, onChange = { value, unit -> told += value to unit }))
        way.setUnknown()
        assertEquals(Triple(false, 1f, "Way: not known"), Triple(way.known, way.value, way.reads))
        way.setUnit("km")
        way.setValue(Float.NaN)
        assertEquals(false to "km", way.known to way.unit)
        assertEquals(emptyList<Any?>(), told)
        assertEquals(Outcome.Done, stage.registry.operate("way", Operation.Set(0f))) // Held at its lowest, which is told as well
        assertEquals(listOf<Any?>(1f to "km"), told)
    }

    // --- 152

    @Test
    fun anAppCanOnlyAskForMoreCare() {
        val heater = put(ArxDialState(), ArxDialOptions("Heater", value = 40f, pickup = 80f, takesHold = TakesHold.Scaled, mustReach = true, onChange = { told += it }), Values.Said)
        assertEquals(80f to true, one("heater").run { control to mustReach })
        assertEquals(JsonPrimitive("pickup"), stateOf("heater")["takes_hold"])
        heater.controlAt(60f)
        assertEquals(emptyList<Any?>(), told)
        heater.controlAt(39f)
        assertEquals(listOf<Any?>(39f), told)
        heater.mustReach = false // What it has it keeps
        heater.controlAt(38f)
        assertEquals(2, told.size)
        assertNull(stateOf("heater")["takes_hold"])
        // What the options said before is no news
        heater.take(ArxDialOptions("Heater", value = 38f, pickup = 38f, takesHold = TakesHold.Scaled, mustReach = true, unit = "%"), Values.Own)
        assertFalse(heater.mustReach)
        val strip = put(ArxMixerStripState(), ArxMixerStripOptions("Drums", takesHold = TakesHold.Jump, mustReach = true, onLevel = {}))
        assertEquals(true, one("drums-level").mustReach)
        strip.mustReach = false
        assertEquals(false, one("drums-level").mustReach)
    }
}
