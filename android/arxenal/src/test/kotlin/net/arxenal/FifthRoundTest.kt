package net.arxenal

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.unit.dp
import net.arxenal.math.LengthUnit
import net.arxenal.math.MassUnit
import net.arxenal.math.Measures.Sample
import net.arxenal.math.PlaceForm
import net.arxenal.math.PressureUnit
import net.arxenal.math.Quantity
import net.arxenal.math.SpeedUnit
import net.arxenal.math.TemperatureUnit
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.float
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** The decisions 57 to 68 on the classes that hold the state, without a composition. */
class FifthRoundTest {
    private val stage = Stage()
    private val told = mutableListOf<Any?>()

    private fun <O : Any, S : ComponentState<O>> put(state: S, options: O, values: Values = Values.Said): S {
        state.stage = stage
        state.take(options, values)
        stage.add(state)
        return state
    }

    // As it was laid out on a screen
    private fun <S : Component> laid(one: S, width: Float = 354f): S {
        val size = one.measure(width)
        one.wide = size.w
        one.tall = size.h
        return one
    }

    private fun JsonObject.number(name: String) = getValue(name).jsonPrimitive.float

    // --- 57, 58, 59: what every one of them has

    @Test
    fun d58_valuesAreWrittenAsTheCatalogueHasThem() {
        val file = Catalogue.read("cases/measures.json")
        for (one in file.records("shown")) {
            val unit = Quantity.entries.first { it.name.lowercase() == one.text("quantity") }.unit(one.text("unit"))
            assertEquals("$one", one.text("shows"), written(one.number("value"), unit))
        }
        val here = put(ArxSpinnerState(), ArxSpinnerOptions())
        for (one in file.records("ages")) assertEquals("$one", one.text("words"), here.ageWords(one.getValue("seconds").jsonPrimitive.int))
        assertEquals("just now", here.ageWords(-5))
        val names = Catalogue.read("cases/motion.json").records("names")
        names.forEachIndexed { i, one -> assertEquals(one.text("name") to one.text("letters"), here.pointName(i) to here.pointLetters(i)) }
    }

    @Test
    fun d59_zonesAreThoseOfTheCatalogue() {
        val given = mapOf(
            "hygrometer" to Zones.hygrometer,
            "barometer" to Zones.barometer,
            "wind" to Zones.wind,
            "battery" to Zones.battery,
            "air_quality co2" to Zones.airQualityCo2,
            "air_quality voc" to Zones.airQualityVoc,
            "air_quality particles" to Zones.airQualityParticles,
            "light_level lux" to Zones.lightLevelLux,
            "light_level uv" to Zones.lightLevelUv,
        )
        val wanted = Catalogue.read("cases/measures.json").getValue("zones").jsonObject
        assertEquals(wanted.keys, given.keys)
        val here = put(ArxSpinnerState(), ArxSpinnerOptions())
        for ((name, zones) in given) {
            val all = wanted.getValue(name).jsonArray.map { it.jsonObject }
            assertEquals(name, all.map { it.number("from") to it.number("to") }, zones.map { it.from to it.to })
            assertEquals(name, all.map { it["word"]?.jsonPrimitive?.content.orEmpty() }, zones.map { it.word })
            assertEquals(name, all.map { it["tone"]?.jsonPrimitive?.content ?: "neutral" }, zones.map { it.tone.name.lowercase() })
            // Each word is one that can be translated, and not only the id of one
            for (one in zones.filter { it.word.isNotEmpty() }) assertEquals(Word.entries.first { it.id == one.word }.english, here.wordsOf(one))
        }
        assertEquals("Too warm", here.wordsOf(Zone(word = "Too warm")))
    }

    // Null, and what isn't a number, is said as that, and not as 0
    @Test
    fun d57_whatIsNotKnownIsNever0() {
        for (one in Catalogue.built.filter { "sensor" in it["also"]?.jsonArray.orEmpty().map { group -> group.jsonPrimitive.content } }) {
            val name = one.text("name")
            val nothing = JsonObject(mapOf("component" to JsonPrimitive(name)))
            for (metrics in listOf(Metrics(466.dp, 466.dp, true), Metrics(128.dp, 64.dp))) {
                val drawn = mutableListOf<String>()
                val stage = Stage(metrics = metrics)
                stage.letters = Letters(Noted(20f, drawn), Noted(26f, drawn), Noted(34f, drawn), Noted(64f, drawn))
                val made = Blueprint.of(nothing).on(stage, null) {} as SensedState<*>
                val title = mapOf("air_quality" to "CO2: ", "light_level" to "Light: ")[name].orEmpty()
                val unknown = if (name == "pulse") "not known" else title + "not known"
                assertEquals(name, unknown, made.reads)
                made.body(300f)
                assertFalse("$name draws $drawn", drawn.any { text -> text.any(Char::isDigit) && text != "CO2" && "hPa" !in text })
                made.seconds = 61
                assertEquals(name, "$unknown, 1 minute ago", made.reads)
                made.seconds = null
                assertEquals(name, unknown, made.reads)
            }
        }
        val warm = put(ArxThermometerState(), ArxThermometerOptions("Outside", value = Float.NaN, feels = 3f))
        assertEquals("Outside: not known", warm.reads)
        warm.set(0f)
        assertEquals("Outside: 0.0\u00B0C", warm.reads)
        warm.set(null, 20f)
        assertEquals(null to "Outside: not known", warm.value to warm.reads)
        warm.age = 7200
        assertEquals("Outside: not known, 2 hours ago", warm.reads)
    }

    private class Noted(size: Float, private val all: MutableList<String>) : Face(size * 0.7f) {
        override fun width(text: String): Float = (text.length * cap).also { all += text }

        override fun DrawScope.write(
            text: String,
            left: Float,
            baseline: Float,
            color: Color,
            alpha: Float,
        ) = Unit
    }

    // --- 60: what a sensor can be told

    @Test
    fun d60_theButtonIsThereWhileTheAppWantsToHear() {
        val plain = ArxScaleOptions("Flour", weight = 200f)
        val scale = put(ArxScaleState(), plain)
        val other = put(ArxButtonState(), ArxButtonOptions("Flour tare")) // The scale keeps its id for that
        assertEquals(listOf("flour-tare-2"), stage.registry.list().map { it.id })
        assertEquals("flour-tare-2", other.id)
        scale.take(plain.copy(onTare = { told.add("a") }))
        assertEquals(listOf("flour-tare", "flour-tare-2"), stage.registry.list().map { it.id }.sorted())
        scale.take(plain.copy(onTare = { told.add("b") })) // Another function each time, as a composition gives it
        assertEquals(Outcome.Done, stage.registry.operate("flour-tare", Operation.Invoke()))
        assertEquals(listOf<Any?>("b"), told)
        assertEquals(200f to 0f, scale.weight to scale.tare) // It keeps nothing of it
        scale.enabled = false
        scale.whyDisabled = "Asleep"
        assertEquals("Asleep", stage.registry.list().first { it.id == "flour-tare" }.whyDisabled)
        assertEquals(Outcome.NoEffect, stage.registry.operate("flour-tare", Operation.Invoke()))
        scale.hidden = true
        assertEquals(listOf("flour-tare-2"), stage.registry.list().map { it.id })
        scale.hidden = false
        scale.take(plain)
        assertEquals(listOf("flour-tare-2"), stage.registry.list().map { it.id })
    }

    @Test
    fun d60_calibratingIsHeldAndConfirmed() {
        var now = 0L
        stage.clock = { now }
        val compass = put(ArxCompassState(), ArxCompassOptions("Course", heading = 90f, onCalibrate = { told.add("calibrate") }))
        val registry = stage.registry
        assertEquals(Outcome.Unsupported, registry.operate("course-calibrate", Operation.Invoke(), registry.key))
        assertEquals(Outcome.BadArguments, registry.operate("course-calibrate", Operation.Confirm))
        assertTrue(told.isEmpty())
        stage.turn(1)
        assertEquals(compass.parts.single(), stage.focused)
        stage.pressDown(now)
        now += 2000
        stage.pressUp(now)
        assertEquals(1, told.size)
        assertEquals(Outcome.Done, registry.operate("course-calibrate", Operation.Confirm, registry.key))
        assertEquals(2, told.size)
    }

    // --- Motion and orientation

    @Test
    fun aLevelSaysWhichSideIsHigher() {
        val one = put(ArxLevelState(), ArxLevelOptions("Table", x = 0.44f, twoAxes = true))
        assertFalse(one.known) // Both have to be
        assertEquals("Table: not known", one.reads)
        one.set(0.3f, -0.4f)
        assertTrue(one.known && one.isLevel) // Half a degree in all directions together
        one.set(0.4f, -0.4f)
        assertFalse(one.isLevel)
        assertEquals("Table: 0.4\u00B0 higher at the right, 0.4\u00B0 higher at the bottom", one.reads)
        assertEquals("0.4\u00B0 higher at the right\n0.4\u00B0 higher at the bottom", one.caption)
        one.set(-3f, 0.04f)
        assertEquals("Table: 3.0\u00B0 higher at the left", one.reads)
    }

    @Test
    fun anglesTurnTheShorterWay() {
        val way = Known(ArxSpinnerState())
        way.turn(350f, 0)
        way.turn(10f, 0)
        assertEquals(10f, way.now, 0f) // Through 0, and there it is what was said
        way.turn(350f, 0)
        assertEquals(350f, way.now, 0f)
        way.turn(null, 0)
        assertFalse(way.known)
        val boat = put(ArxAttitudeState(), ArxAttitudeOptions("Boat", pitch = -0.4f, roll = 359.6f))
        assertEquals("Boat: level", boat.reads)
        boat.set(-3f, 190f)
        assertEquals("Boat: nose down 3\u00B0, rolled left 170\u00B0", boat.reads)
        boat.set(3f, null)
        assertFalse(boat.known)
    }

    @Test
    fun aCompassWithoutAHeadingSaysNothingOfItsTarget() {
        val one = put(ArxCompassState(), ArxCompassOptions("Course", target = 90f, points = 4))
        assertEquals("Course: not known" to "Not known", one.reads to one.caption)
        one.set(-90f)
        assertEquals("Course: heading 270 degrees, west, target 90 degrees, 180\u00B0 to the right", one.reads)
        one.set(89.7f)
        assertEquals("Straight on", one.caption)
        one.target = null
        assertEquals("Course: heading 90 degrees, east" to "", one.reads to one.caption)
    }

    @Test
    fun threeAxesAreInTheUnitThatIsAsked() {
        val one = put(ArxAxesState(), ArxAxesOptions("Shaking", x = 0f, y = 9.80665f, z = 0f, unit = "g"))
        assertEquals("Shaking: x 0.00 g, y 1.00 g, z 0.00 g, in all 1.00 g", one.reads)
        one.set(null, 1f, 2f)
        assertNull(one.magnitude)
        assertEquals("Shaking: x not known, y 0.10 g, z 0.20 g", one.reads)
    }

    // --- Air and weather

    @Test
    fun whatAValueCountsAsGoesByWhatIsWritten() {
        assertEquals("CO2: 1000 ppm, fair", put(ArxAirQualityState(), ArxAirQualityOptions(value = 999.6f)).reads)
        assertEquals("CO2: 999 ppm, good", put(ArxAirQualityState(), ArxAirQualityOptions(value = 999.4f)).reads)
        assertEquals("UV index: 3, moderate", put(ArxLightLevelState(), ArxLightLevelOptions(LightKind.Uv, value = 2.5f)).reads)
        assertEquals("30%, comfortable", put(ArxHygrometerState(), ArxHygrometerOptions(value = 29.5f)).reads)
        val zones = listOf(Zone(0f, 30f, "good"), Zone(30f, 50f, "Hot"))
        assertEquals("30\u00B0C, Hot", put(ArxThermometerState(), ArxThermometerOptions(value = 29.6f, step = 1f, zones = zones)).reads)
        assertEquals("85\u00B0F, good", put(ArxThermometerState(), ArxThermometerOptions(value = 29.6f, unit = TemperatureUnit.F, step = 1f, zones = zones)).reads)
    }

    @Test
    fun aBarometerHasNoTrendWithoutThreeHours() {
        val samples = listOf(Sample(0, 1015.8f), Sample(5400, 1016.9f), Sample(10800, 1018f))
        val one = put(ArxBarometerState(), ArxBarometerOptions("Pressure", value = 1018f, samples = samples))
        assertEquals("Pressure: 1018 hPa, rising, 2.2 hPa in 3 hours", one.reads)
        one.setSamples(samples.drop(1))
        assertEquals(null to "Pressure: 1018 hPa", one.change to one.reads)
        one.setSamples(samples.map { Sample(it.at, 1018f) })
        assertEquals("Pressure: 1018 hPa, steady", one.reads)
        one.setSamples(samples)
        one.take(one.options.copy(unit = PressureUnit.Inhg))
        assertEquals("Pressure: 30.06 inHg, rising, 0.065 inHg in 3 hours", one.reads)
    }

    @Test
    fun d60_thePressureAtSeaLevelIsTheApps() {
        val options = ArxAltimeterOptions("Height", pressure = 954.6f, reference = 1021f, onReference = { told.add(it) })
        val one = put(ArxAltimeterState(), options)
        assertEquals("Height: 564 m, 1021 hPa at sea level", one.reads)
        val stepper = stage.find("height-reference") as ArxStepperState
        stage.focus(stepper, 0, true)
        stage.turn(1)
        assertEquals(listOf<Any?>(1022f), told)
        assertEquals(1022f to 1022f, one.reference to stepper.value)
        one.take(options) // The app doesn't take it over
        assertEquals(1021f to 1021f, one.reference to stepper.value)
        one.setReference(5000f)
        assertEquals(1085f to 1085f, one.reference to stepper.value)
        assertEquals(1, told.size)
        one.set(200f)
        assertNull(one.altitude) // Higher than the formula goes
        assertEquals("Height: not known", one.reads)
    }

    // --- Power and place, near and far, body

    @Test
    fun whatIsKnownOfABattery() {
        val one = put(ArxBatteryState(), ArxBatteryOptions("Boat", level = 104f))
        assertEquals("Boat: 100%", one.reads)
        one.set(20.6f, left = 59)
        assertEquals("Boat: 21%, 59 seconds left", one.reads)
        one.set(10f, true, 3570)
        assertEquals("Boat: 10%, nearly empty, charging, 1 hour until full", one.reads)
        one.set(null, true)
        assertEquals("Boat: not known, charging", one.reads)
    }

    // One of them can be known without the others, and none is worked out
    @Test
    fun whatIsKnownOfPower() {
        val one = put(ArxPowerMeterState(), ArxPowerMeterOptions("Sun", voltage = 0f))
        assertEquals("Sun: voltage 0.00 V, current not known, power not known", one.reads)
        one.set(12f, -1.234f, null, 0f)
        assertEquals("Sun: voltage 12.00 V, current -1.23 A, power not known, energy 0.00 kWh", one.reads)
        one.set(null, null, null, null)
        assertEquals("Sun: not known", one.reads)
    }

    @Test
    fun aPlaceCountsOnlyWithAFix() {
        val one = put(ArxPositionState(), ArxPositionOptions("Boat", latitude = 54.0, longitude = 10.0, speed = 3f))
        assertFalse(one.known)
        assertEquals("Boat: not known", one.reads)
        one.set(Fix.None, 54.0, 10.0)
        assertEquals("Boat: no fix", one.reads)
        one.set(Fix.Two, -33.99999999, 0.0)
        assertEquals("Boat: 2D fix, 34.00000\u00B0 S, 0.00000\u00B0 E, 11 km/h", one.reads)
        one.take(one.options.copy(form = PlaceForm.Seconds, speedUnit = SpeedUnit.Ms))
        assertEquals("Boat: 2D fix, 34\u00B0 00' 00.0\" S, 0\u00B0 00' 00.0\" E, 3.0 m/s", one.reads)
        one.set(Fix.Three, 91.0, 0.0)
        assertFalse(one.known)
    }

    @Test
    fun outOfRangeIsNotTheSameAsNotKnown() {
        val one = put(ArxDistanceState(), ArxDistanceOptions("Wall", value = 4.2f, min = 0.02f, nearAt = 0.5f))
        assertEquals("Wall: out of range" to "> 4.00 m", one.reads to one.valueText)
        one.set(0.01f)
        assertEquals("< 0.02 m" to false, one.valueText to one.isNear)
        one.set(0.5f)
        assertEquals("Wall: 0.50 m, near" to true, one.reads to one.isNear)
        one.set(null)
        assertEquals("Wall: not known" to false, one.reads to one.inRange)
        one.take(one.options.copy(unit = LengthUnit.In, value = 1f))
        assertEquals("Wall: 39.4 in", one.reads)
    }

    @Test
    fun nobodyIsNotTheSameAsNotKnown() {
        val one = put(ArxPresenceState(), ArxPresenceOptions("Hall", since = "9:00"))
        assertEquals("Hall: not known", one.reads)
        one.set(false, "9:00")
        assertEquals("Hall: nobody, since 9:00", one.reads)
    }

    @Test
    fun aScaleThatHasTooMuchOnItHasNoWeight() {
        val one = put(ArxScaleState(), ArxScaleOptions("Bag", weight = 900f, tare = 101f, capacity = 1000f, unit = MassUnit.Kg))
        assertTrue(one.tooHeavy)
        assertEquals("Bag: too heavy, tare 0.10 kg", one.reads)
        one.tare = 0f
        assertEquals("Bag: 0.90 kg, stable", one.reads)
        one.set(850f, false)
        assertEquals("Bag: 0.85 kg, settling", one.reads)
        assertEquals("63%, 76 of 120 l", put(ArxTankState(), ArxTankOptions(level = 63f, capacity = 120f)).reads)
    }

    @Test
    fun aPulseThatIsntWornIsntUnknown() {
        val one = put(ArxPulseState(), ArxPulseOptions("Pulse", worn = false, rate = 64f))
        assertEquals("Pulse: not on a finger", one.reads)
        one.worn = true
        assertNull(one.rate) // What was measured before is gone
        assertEquals("Pulse: not known", one.reads)
        one.set(null, 97.6f)
        assertEquals("Pulse: oxygen 98%", one.reads)
        one.set(1f)
        assertEquals("Pulse: 1 beat per minute", one.reads)
    }

    // --- Days, and times

    @Test
    fun aClockStandsStill() {
        val one = put(ArxClockState(), ArxClockOptions("Home", "00:05", twelve = true))
        assertEquals("Home: 12:05 AM", one.reads)
        assertTrue(one.set("13:00:07"))
        assertEquals("Home: 1:00:07 PM", one.reads)
        assertFalse(one.set("24:00"))
        assertEquals(false to "Home: not known", one.known to one.reads)
    }

    @Test
    fun d63_daysAreKnownByTheirIds() {
        val one = put(ArxWeekdaysState(), ArxWeekdaysOptions("Alarm", days = listOf("sunday", "funday", "monday"), firstWeekday = 6, onChange = { told.add(it) }))
        assertEquals(listOf("monday", "sunday"), one.days)
        assertEquals("alarm-saturday", one.describe().first().id)
        stage.words = { word, with -> if (word == Word.Friday) "Freitag" else word.inEnglish(with) }
        one.activate(6)
        assertEquals(listOf<Any?>(listOf("monday", "friday", "sunday")), told)
        assertEquals("Alarm Freitag" to "alarm-friday", one.describe().last().run { label.replace(",", "") to id })
    }

    @Test
    fun d64_aDateOnWheelsIsAlwaysOneThatThereIs() {
        val one = put(ArxDatePickerState(), ArxDatePickerOptions("Day", first = "2026-01-10", last = "2027-03-05", onChange = { told.add(it) }), Values.Own)
        assertEquals("2026-01-10", one.value) // The first that there is, as nobody said what it begins with
        assertFalse(one.setValue("2026-01-09"))
        assertFalse(one.setValue("2026-02-30"))
        assertTrue(one.setValue("2026-01-31"))
        assertTrue(told.isEmpty())
        val month = stage.find("day-month") as ArxWheelState
        month.turned(1)
        assertTrue(one.setValue("2026-02-28")) // The app says it again, and the 31st is still wanted
        month.turned(1)
        assertEquals(listOf<Any?>("2026-02-28", "2026-03-31"), told)
        assertEquals(30 to 31, (stage.find("day-day") as ArxWheelState).run { chosen to describe().single().total })
        assertEquals("2026-12-28", put(ArxDatePickerState(), ArxDatePickerOptions(today = "2026-12-28"), Values.Own).value)
    }

    // --- Moving and choosing

    @Test
    fun d65_theDialGoesWithWhatItMoves() {
        val items = listOf(Choice("Radio"), Choice("Phone"), Choice("Tape"))
        val options = ArxReorderListOptions("Sources", items = items, onChange = { told.add(it) })
        val one = put(ArxReorderListState(), options)
        stage.turnTo(one, 0)
        stage.press()
        stage.turn(1)
        assertEquals(listOf("phone", "radio", "tape") to 1, one.order to stage.focusedStop)
        one.take(options) // The app doesn't take it over: the item goes back, and the dial with it
        assertEquals(listOf("radio", "phone", "tape") to 0, one.order to stage.focusedStop)
        assertEquals(Outcome.UnknownOption, stage.registry.operate("sources-up", Operation.Invoke("fax")))
        assertEquals(Outcome.NoEffect, stage.registry.operate("sources-up", Operation.Invoke("radio")))
        assertEquals(Outcome.Unsupported, stage.registry.operate("sources", Operation.Select("radio")))
        val before = stage.registry.key
        one.take(options.copy(items = items.drop(1)))
        assertFalse(before == stage.registry.key) // What the dial was on is gone
        assertEquals(1, told.size)
    }

    @Test
    fun d65_anOrderOfItsOwnKeepsWhatAPersonMade() {
        val items = listOf(Choice("A"), Choice("B"), Choice("C"))
        val one = put(ArxReorderListState(), ArxReorderListOptions(items = items), Values.Own)
        one.perform("order-up", Operation.Invoke("c"))
        assertEquals(listOf("a", "c", "b"), one.order)
        one.take(ArxReorderListOptions(items = listOf(items[0], items[1], Choice("D"))), Values.Own)
        assertEquals(listOf("a", "b", "d"), one.order)
    }

    @Test
    fun d65_aFingerDragsItByItsHandle() {
        val one = laid(put(ArxReorderListState(), ArxReorderListOptions(items = listOf(Choice("A"), Choice("B"), Choice("C"))), Values.Own))
        val row = one.stopBox(0).h
        fun drag(x: Float, vararg to: Float) = to.map { y ->
            one.touch(Touch(Touch.Phase.Drag, x, y, 0f, y - row / 2, y != to[0]))
        }.also { one.touch(Touch(Touch.Phase.Up, x, to.last())) }
        assertEquals(listOf(false), drag(20f, row * 1.5f)) // Elsewhere it is for the page
        assertEquals(listOf(true, true), drag(one.wide - 10, row * 1.5f, row * 9))
        assertEquals(listOf("b", "c", "a"), one.order)
    }

    @Test
    fun d66_aPadIsTwoRanges() {
        val one = laid(put(ArxPadState(), ArxPadOptions("Camera", x = 0.25f, y = 60f, step = 10f, onChange = { x, y -> told.add(x to y) })), 240f)
        val button = put(ArxButtonState(), ArxButtonOptions("Next"))
        stage.turnTo(button)
        one.nudge(1, 0)
        one.nudge(0, -2)
        assertEquals(listOf<Any?>(10f to 60f, 10f to 40f), told)
        assertEquals(button, stage.focused) // Two dials have no use for a focus
        one.enabled = false
        one.nudge(1, 1)
        assertEquals(2, told.size)
        one.enabled = true
        val box = one.stopBox(0)
        one.tapped(box.right - 1, box.y)
        assertEquals(100f to 100f, one.x to one.y)
        assertEquals(one, stage.focused)
        one.touch(Touch(Touch.Phase.Drag, box.x, box.bottom, 5f - box.w, box.h - 5f, true))
        assertEquals(-100f to -100f, one.x to one.y)
        stage.turn(1)
        stage.press()
        stage.turn(2)
        assertEquals(-90f to -80f, one.x to one.y)
        stage.press()
        assertFalse(stage.held)
        // The one that nobody touched is told as the app gave it
        one.set(0.25f, 0f)
        one.perform("camera-y", Operation.Nudge(1))
        assertEquals(0.25f to 10f, told.last())
    }

    @Test
    fun d67_aDrawerClosesBeforeItSaysWhereSomebodyGoes() {
        val under = put(ArxButtonState(), ArxButtonOptions("Under"))
        val places = listOf(Choice("Kitchen"), Choice("Hall"))
        val open = ArxDrawerState(ArxDrawerOptions("House", choices = places, chosen = 1, onChange = { told.add(it to stage.contexts().size) }, onClosed = { told.add("closed") }))
        stage.show(open)
        assertEquals("drawer-list" to 1, stage.focused?.id to stage.focusedStop)
        stage.turn(5)
        assertEquals(1, stage.focusedStop) // It doesn't leave what is open
        assertEquals(listOf("drawer-list", "back"), stage.registry.list().map { it.id })
        assertFalse(under.usable)
        stage.press() // Where somebody is already, which is told, too
        assertEquals(listOf<Any?>("closed", 1 to 1), told)
        assertTrue(under.usable)
        stage.show(ArxDrawerState(ArxDrawerOptions(choices = places)))
        assertTrue(stage.back())
        assertTrue(under.usable)
    }

    @Test
    fun pagesAndPlaces() {
        val one = laid(put(ArxPagerState(), ArxPagerOptions(page = 1, count = 3, onChange = { told.add(it) })))
        one.tapped(one.wide - 5, 5f)
        one.tapped(one.wide - 5, 5f) // At the end
        one.tapped(one.wide / 2, 5f) // Only takes hold of it
        one.tapped(5f, 5f)
        assertEquals(listOf<Any?>(2, 1), told)
        assertEquals("Page", one.describe().single().label)
        one.set(8, 1)
        assertEquals(0 to 0, one.page to one.stops)
        val bar = put(ArxBottomBarState(), ArxBottomBarOptions(choices = listOf(Choice("A"), Choice("B")), onChange = { told.add("bar $it") }))
        bar.activate(0)
        assertEquals("bar 0", told.last()) // Also the one where somebody is
    }

    // --- Shares

    @Test
    fun aPartThatIsNothingHasNoPart() {
        val shares = listOf(Share("Sun", 30f), Share("Sun", -3f), Share("Wind", Float.NaN), Share("Rain", 10f))
        val one = put(ArxDonutState(), ArxDonutOptions("Week", shares, unit = "%"))
        assertEquals(listOf("sun", "sun-2", "wind", "rain"), one.shares.map { it.id })
        assertEquals("Week: Sun 30%, 75%, Sun 0%, 0%, Wind 0%, 0%, Rain 10%, 25%", one.reads)
        val bar = put(ArxUsageBarState(), ArxUsageBarOptions("Disk", shares, total = 100f))
        assertEquals("Disk: Sun 30, 30%, Sun 0, 0%, Wind 0, 0%, Rain 10, 10%", bar.reads)
    }

    // --- What grew

    @Test
    fun aSignalHasTheEndsOfItsRadio() {
        val one = put(ArxSignalState(), ArxSignalOptions(dbm = -112, noneAt = -120, bestAt = -40, showsDbm = true, label = "Shore"))
        assertEquals("Shore: 1 of 4 bars, -112 dBm", one.reads)
        one.setDbm(-40)
        assertEquals(4, one.bars)
        one.setShare(0.5f)
        assertEquals("Shore: 3 of 4 bars", one.reads)
        one.known = false
        assertEquals("Shore: not known", one.reads)
    }

    // What is chosen stays when its words are those of another language
    @Test
    fun d64_aWheelGoesByIds() {
        val ids = listOf("1", "2", "3")
        val one = put(ArxWheelState(), ArxWheelOptions("Month", items = listOf("May", "June", "July"), ids = ids, chosen = 1), Values.Start)
        val key = stage.registry.key
        one.take(ArxWheelOptions("Month", items = listOf("Mai", "Juni", "Juli"), ids = ids, chosen = 1), Values.Start)
        assertEquals(1 to key, one.chosen to stage.registry.key)
        one.take(ArxWheelOptions("Month", items = listOf("Juli", "Juni"), ids = listOf("3", "2"), chosen = 1), Values.Start)
        assertEquals(listOf("3", "2") to 1, one.describe().single().run { items.map { it.id } to focused })
    }
}
