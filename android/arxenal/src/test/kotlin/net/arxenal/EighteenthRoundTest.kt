package net.arxenal

import java.time.LocalDate
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import net.arxenal.math.Lengths
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** The eighteenth round without a screen: where the dial stays, pickers that can have none, steps of a length of time, and who is done with half a value. */
class EighteenthRoundTest {
    private val stage = Stage()

    private fun <O : Any, S : ComponentState<O>> put(state: S, options: O, values: Values = Values.Own, on: Stage = stage): S = state.also {
        it.stage = on
        it.take(options, values)
        on.add(it)
    }

    private fun find(id: String) = stage.registry.list().first { it.id == id }

    // --- Where the dial stays

    // Whatever the app says while somebody is at a field, nobody is taken to its eye or to its place for none (310)
    @Test
    fun nobodyIsTakenToAnEyeOrToNone() {
        val name = put(ArxTextFieldState(), ArxTextFieldOptions("Name", allowEmpty = true))
        val code = put(ArxTextFieldState(), ArxTextFieldOptions("Code"))
        val password = put(ArxSecretFieldState(), ArxSecretFieldOptions("Password", allowEmpty = true))
        val all = listOf("", "a", "ab", "abc", "abcdef")
        for (field in listOf(name, code, password)) for (before in all) for (after in all) {
            val eye = if (field === password) 1 else 0
            field.holdValue(before)
            val letters = field.partCount - eye
            for (stop in 0 until field.stops) {
                field.holdValue(before)
                stage.focus(field, stop)
                field.holdValue(after)
                val now = field.partCount - eye
                val wanted = when {
                    stop < letters -> minOf(stop, now - 1)
                    eye == 1 && stop == letters -> now
                    else -> if (after.isEmpty()) now - 1 else now + eye
                }
                assertEquals("${field.name}, $before to $after at $stop", wanted, stage.focusedStop)
            }
        }
        // Also while something is open over it
        name.holdValue("abcdef")
        stage.focus(name, 5)
        val over = ArxSheetState(ArxSheetOptions("Over"), emptyList())
        stage.show(over)
        name.holdValue("a")
        over.close()
        assertTrue(stage.focused === name && stage.focusedStop == 1)
    }

    // A digit that is typed on the place for none of what nobody knows is the first of a number, and the next one goes after it
    @Test
    fun typingGoesOnWhereThePlacesChange() {
        val host = put(ArxIpv4FieldState(null), ArxIpv4FieldOptions("Host", value = null, allowEmpty = true))
        stage.turnTo(host, 1)
        stage.type("1")
        assertEquals("1.0.0.0" to 0, host.value to stage.focusedStop)
        stage.type("9")
        stage.type("2")
        assertEquals("192.0.0.0" to 1, host.value to stage.focusedStop)
    }

    // --- What the ports asked

    @Test
    fun thePartForHalfOfTheDayHasAName() {
        val wake = put(ArxTimeFieldState("18:45"), ArxTimeFieldOptions("Wake", value = "18:45", twelve = true))
        assertEquals("AM or PM", wake.partLabel(2))
        repeat(2) { wake.voice().actions.first().second() }
        assertEquals("18:45, AM or PM PM", wake.voice().state)
        assertEquals(listOf("wake", "wake-hour", "wake-minute"), wake.describe().map { it.id }) // Others have the hours of all of the day
    }

    @Test
    fun tagsAndAGradientAreAlwaysKnown() {
        val tags = put(ArxTagFieldState(listOf("Jazz", "Dub")), ArxTagFieldOptions("Genres"))
        tags.setUnknown()
        assertEquals(true to listOf("Jazz", "Dub"), tags.known to tags.tags)
        tags.clear()
        assertTrue(tags.known && tags.tags.isEmpty())
        val sky = put(ArxGradientFieldState("#f00 0%, #00f 100%"), ArxGradientFieldOptions("Sky"))
        val before = sky.value
        sky.setUnknown()
        sky.clear()
        assertEquals(true to before, sky.known to sky.value)
        assertEquals("required", sky.whyNot("")?.id)
    }

    // One function, one reason (317)
    @Test
    fun theEmptyTextHasOneReason() {
        val reasons = listOf(
            put(ArxColorFieldState(), ArxColorFieldOptions("A")).whyNot(""),
            put(ArxColorWellState(), ArxColorWellOptions("B")).whyNot(""),
            put(ArxChannelsState(), ArxChannelsOptions("C")).whyNot(""),
            put(ArxAlphaSliderState(), ArxAlphaSliderOptions("D")).whyNot(""),
            put(ArxDateFieldState(), ArxDateFieldOptions("E")).whyNot(""),
        )
        assertEquals(List(reasons.size) { "required" }, reasons.map { it?.id })
        assertNull(put(ArxColorWellState(), ArxColorWellOptions("F", allowEmpty = true)).whyNot(""))
    }

    // --- Three pickers

    @Test
    fun aWellWithoutAColour() {
        val told = mutableListOf<Any>()
        val well = put(ArxColorWellState(), ArxColorWellOptions("Lamp", onChange = { text, rgba -> told += text to rgba }, onDone = { text, _ -> told += "done $text" }))
        assertFalse(well.setValue(""))
        well.clear()
        assertEquals("#000000" to 1, well.value to well.stops)
        well.setUnknown()
        assertTrue(!well.known && !well.isEmpty && well.value.isEmpty() && well.rgba == 0L)
        assertEquals("Lamp: not known", find("lamp").label)
        well.allowEmpty = true
        assertEquals(false to 2, well.known to well.stops)
        assertTrue(told.isEmpty())
        // Its picker shows black, and black that somebody sets is a colour
        well.open()
        assertFalse(well.known)
        stage.back()
        stage.back()
        assertFalse("Nobody set anything", well.known)
        assertTrue(told.isEmpty())
        well.open()
        assertEquals(Outcome.Done, stage.registry.operate("lamp-picker-hue", Operation.Set(120f)))
        assertEquals("#000000", well.value) // A hue of black, and all the same somebody set it
        assertEquals(listOf<Any>("#000000" to 0xFFL), told)
        stage.back()
        stage.back()
        assertEquals("done #000000", told.last())
        // By a screen reader, and by others
        told.clear()
        val none = well.voices().single()
        assertEquals("Lamp, None", none.label)
        none.press!!()
        assertEquals(listOf<Any>("" to 0L, "done "), told)
        assertTrue(well.isEmpty && well.voices().isEmpty() && well.stops == 1)
        assertEquals("not set", well.voice().state)
        assertEquals(Outcome.BadArguments, stage.registry.operate("lamp", Operation.Set()))
        assertEquals(Outcome.Done, stage.registry.operate("lamp", Operation.Set("#369")))
        well.allowEmpty = false
        assertEquals("#336699", well.value)
        assertEquals(Outcome.BadArguments, stage.registry.operate("lamp", Operation.Set("")))
    }

    // Without being allowed it is what it begins with, as one that is made so
    @Test
    fun whatMayBeNoneNoMore() {
        val day = put(ArxDatePickerState(), ArxDatePickerOptions("Day", allowEmpty = true, today = "2027-01-05"))
        assertTrue(day.isEmpty && day.value.isEmpty())
        day.allowEmpty = false
        assertEquals("2027-01-05", day.value)
        assertFalse(day.setValue(""))
        val trip = put(ArxCalendarState(FieldDate.None), ArxCalendarOptions("Trip", date = FieldDate.None, today = "2027-02-05"))
        assertEquals("2027-02-05", trip.value)
        assertFalse(trip.set(FieldDate.None))
        assertTrue(trip.known)
        // Disabled, nobody takes it away
        val away = put(ArxCalendarState(), ArxCalendarOptions("Away", allowEmpty = true))
        away.enabled = false
        assertFalse(away.parts.single().enabled)
        away.parts.single().voice()!!.press!!()
        assertFalse(away.isEmpty)
    }

    // Each of them is said by the options, and by the state where that has the value. All three come back when the activity is made again
    @Test
    fun allThreeAreSaidAndKept() {
        fun <O : ArxValueOptions, S : PickedState<O>> look(make: () -> S, options: O, change: S.() -> Unit, wanted: Triple<Boolean, Boolean, String>) {
            val one = put(make(), options)
            one.change()
            val again = make().also {
                it.restore(one.save()!!)
                it.restored = true
                it.stage = Stage()
                it.take(options, Values.Own)
            }
            for (each in listOf(one, again)) assertEquals("${one.name}, ${if (each === one) "there" else "again"}", wanted, Triple(each.known, each.isEmpty, each.value))
        }
        val none = Triple(true, true, "")
        val lost = Triple(false, false, "")
        look({ ArxColorWellState("#123456") }, ArxColorWellOptions("A", allowEmpty = true), { clear() }, none)
        look({ ArxColorWellState("#123456") }, ArxColorWellOptions("A"), { setUnknown() }, lost)
        look({ ArxColorWellState("#123456") }, ArxColorWellOptions("A"), { setValue("#654321") }, Triple(true, false, "#654321"))
        look({ ArxDatePickerState("2027-03-31") }, ArxDatePickerOptions("B", allowEmpty = true), { clear() }, none)
        look({ ArxDatePickerState("2027-03-31") }, ArxDatePickerOptions("B"), { setUnknown() }, lost)
        look({ ArxDatePickerState("2027-03-31") }, ArxDatePickerOptions("B"), { setValue("2027-04-01") }, Triple(true, false, "2027-04-01"))
        look({ ArxCalendarState(LocalDate.of(2027, 3, 31)) }, ArxCalendarOptions("C", allowEmpty = true), { clear() }, none)
        look({ ArxCalendarState(LocalDate.of(2027, 3, 31)) }, ArxCalendarOptions("C"), { setUnknown() }, lost)
        look({ ArxCalendarState(LocalDate.of(2027, 3, 31)) }, ArxCalendarOptions("C"), { set(LocalDate.of(2027, 4, 1)) }, Triple(true, false, "2027-04-01"))
        assertTrue(put(ArxColorWellState(""), ArxColorWellOptions("D", allowEmpty = true)).isEmpty)
        assertFalse(put(ArxDatePickerState(null), ArxDatePickerOptions("E")).known)
        assertFalse(put(ArxCalendarState(FieldDate.Unknown), ArxCalendarOptions("F")).known)
    }

    // An app that has the value says it with its options, all three
    @Test
    fun theOptionsSayAllThree() {
        val day = put(ArxDatePickerState(), ArxDatePickerOptions("Day", value = "2027-03-31", allowEmpty = true, today = "2027-01-05"), Values.Said)
        day.take(day.options.copy(value = null))
        assertFalse(day.known)
        day.take(day.options.copy(value = ""))
        assertTrue(day.isEmpty)
        day.take(day.options.copy(value = "2027-03-31"))
        assertEquals("2027-03-31", day.value)
        val trip = put(ArxCalendarState(), ArxCalendarOptions("Trip", date = FieldDate(LocalDate.of(2027, 3, 31)), allowEmpty = true, last = "2027-04-20"), Values.Said)
        trip.take(trip.options.copy(date = FieldDate.Unknown))
        assertFalse(trip.known)
        trip.take(trip.options.copy(date = FieldDate.None))
        assertTrue(trip.isEmpty)
        trip.take(trip.options.copy(date = FieldDate(LocalDate.of(2027, 5, 5)))) // Beyond its end: that changes nothing
        assertTrue(trip.isEmpty)
        assertFalse(trip.canShow(trip.options))
        assertEquals("2027-04-20", put(ArxCalendarState(), trip.options.copy(label = "Other"), Values.Said).value) // And one that is made with it is on that end
    }

    // To a screen reader a wheel without a value has none either, and only what one step more would be is there to be said
    @Test
    fun wheelsWithoutAValue() {
        val day = put(ArxDatePickerState(null), ArxDatePickerOptions("Day", value = null, allowEmpty = true, today = "2027-01-05"))
        fun wheel() = (day.parts.first() as ArxWheelState).voice()
        assertEquals(listOf("not known", null, null), wheel().run { listOf(state, range, put) })
        assertEquals("not known", day.voice().state)
        day.clear()
        assertEquals("not set", wheel().state)
        assertEquals(4f, wheel().range?.value)
        wheel().put!!(4f) // The 5th, which is that of today, and now it is said
        assertEquals("2027-01-05", day.value)
        assertEquals("5", wheel().state)
        val none = day.parts.last().voice()!!
        assertEquals("Day, None", none.label)
        none.press!!()
        assertTrue(day.isEmpty)
        assertTrue(day.voice().write!!("2027-02-28"))
        assertEquals("2027-02-28", day.value)
    }

    // They go by the options, and never by the value (321)
    @Test
    fun yearsOfTheirOwn() {
        fun years(options: ArxDatePickerOptions): Pair<String, Int> {
            val on = Stage()
            put(ArxDatePickerState(), options.copy(label = "Day"), Values.Said, on)
            return on.registry.list().first { it.id == "day-year" }.let { "${it.items.first().id.toInt() - it.itemsStart}" to it.total }
        }
        val plain = "1900" to 200
        for (value in listOf("", "2090-01-01", "1850-01-01", null)) assertEquals(plain, years(ArxDatePickerOptions(value = value)))
        assertEquals("2150" to 200, years(ArxDatePickerOptions(first = "2150-06-01")))
        assertEquals("1651" to 200, years(ArxDatePickerOptions(last = "1850-06-01")))
        assertEquals("1800" to 300, years(ArxDatePickerOptions(first = "1800-01-01")))
        assertEquals("1" to 100, years(ArxDatePickerOptions(last = "0100-01-01")))
        assertEquals("9990" to 10, years(ArxDatePickerOptions(first = "9990-01-01")))
        assertEquals("1900-01-01", put(ArxDatePickerState("1850-01-01"), ArxDatePickerOptions("A")).value)
        assertFalse(put(ArxDatePickerState(), ArxDatePickerOptions("B")).setValue("2100-01-01"))
    }

    // --- A length of time in steps

    @Test
    fun stepsOfALengthOfTime() {
        for (step in -120..4000) {
            val isOne = step > 0 && if (step < 60) 60 % step == 0 else step % 60 == 0 && step < 3600 && 60 % (step / 60) == 0
            assertEquals("$step", isOne, Lengths.isStep(step))
        }
        val nap = put(ArxDurationFieldState(5400), ArxDurationFieldOptions("Nap", step = 900))
        val odd = put(ArxDurationFieldState(), ArxDurationFieldOptions("Odd", step = 7))
        val whole = put(ArxDurationFieldState(), ArxDurationFieldOptions("Whole", seconds = false, step = 15))
        assertEquals(listOf(2, 3, 2), listOf(nap, odd, whole).map { it.stops })
        assertNull(odd.whyNot("0:00:08"))
        assertNull(whole.whyNot("0:01"))
        assertEquals("between_steps", nap.whyNot("0:20")?.id)
        assertFalse(nap.setValue(1200))
        assertEquals(listOf(15f, 45f, 30f), find("nap-minutes").run { listOf(step, max, value) })
        // One beyond the last step is a value of its range all the same
        nap.holdValue("3540")
        assertEquals(59f to 59f, find("nap-minutes").run { max to value })
        assertEquals("Between two steps", nap.across)
        assertEquals(Outcome.Done, stage.registry.operate("nap-minutes", Operation.Nudge(1)))
        assertEquals(0, nap.value.number)
        // And back to the next one that way
        nap.holdValue("1200")
        stage.registry.operate("nap-minutes", Operation.Nudge(-1))
        assertEquals(900, nap.value.number)
        assertEquals(Outcome.NoEffect, stage.registry.operate("nap-minutes", Operation.Nudge(4))) // All the way around
        assertEquals(Outcome.BadArguments, stage.registry.operate("nap-minutes", Operation.Set(20f)))
        // A hand on a slider of a screen reader has no number, so it is the nearest step
        val voice = nap.voice().also { it.actions.first().second() }.let { nap.voice() }
        assertEquals(15f, voice.range!!.step)
        voice.put!!(28f)
        assertEquals(1800, nap.value.number)
        nap.holdValue("3540") // From beyond the last one to that, and not to an hour
        nap.voice().put!!(59f)
        assertEquals(2700, nap.value.number)
    }

    // --- Who is done with it

    // The kit's own key for it is Enter for bytes, too
    @Test
    fun doneWithBytesOnTheKeyboard() {
        val told = mutableListOf<String>()
        val key = put(ArxHexFieldState("c0"), ArxHexFieldOptions("Key", bytes = 1, value = "c0", onChange = { told += it }, onDone = { told += "done $it" }))
        key.voice().press!!()
        stage.registry.operate("key-keyboard", Operation.Select("d"))
        stage.registry.operate("key-keyboard", Operation.Select("done"))
        assertEquals(listOf("d0", "done d0"), told)
    }

    // What is only shown is given to nobody, and once it is whole it is (328)
    @Test
    fun halfAMask() {
        val told = mutableListOf<String>()
        val mask = put(ArxMaskFieldState(), ArxMaskFieldOptions("Mask", onDone = { told += it }))
        stage.focus(mask, 0, true)
        for (letter in "255.") stage.type("$letter")
        assertTrue(stage.enter())
        assertEquals("incomplete" to emptyList<String>(), mask.refused?.id to told)
        assertTrue(stage.held)
        for (letter in "0.0.0") stage.type("$letter")
        assertNull(mask.refused)
        assertTrue(stage.enter())
        assertEquals(listOf("255.0.0.0") to false, told to stage.held)
    }

    @Test
    fun aDayIsWhatAnAppOrDataHasOfIt() {
        assertEquals(listOf("2027-02-05", "", null), listOf(FieldDate(LocalDate.of(2027, 2, 5)), FieldDate.None, FieldDate.Unknown).map { it.text })
        assertEquals(FieldDate(LocalDate.of(2027, 2, 5)), FieldDate(LocalDate.of(2027, 2, 5)))
        assertTrue(FieldDate.None != FieldDate.Unknown && FieldDate.None.isKnown && FieldDate.None.isNone && !FieldDate.Unknown.isNone)
        val on = Stage()
        val sent = mutableListOf<Event>()
        val month = Blueprint.of(buildJsonObject {
            put("component", "calendar")
            put("date", "")
            put("allow_empty", true)
            put("today", "2027-02-05")
            put("on_change", true)
        }).on(on, null) { sent += it } as ArxCalendarState
        assertTrue(month.isEmpty)
        on.registry.operate("calendar", Operation.Move(1))
        on.registry.operate("calendar", Operation.Set(""))
        assertEquals(listOf(JsonPrimitive("2027-02-06"), JsonPrimitive("")), sent.map { it.args.single() })
    }
}
