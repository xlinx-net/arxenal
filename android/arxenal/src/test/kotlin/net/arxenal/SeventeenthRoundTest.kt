package net.arxenal

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import net.arxenal.math.Clocks
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** The seventeenth round without a screen: none and what nobody knows, a time of a day, and a text that is kept elsewhere. */
class SeventeenthRoundTest {
    private val stage = Stage()

    private fun <O : Any, S : ComponentState<O>> put(state: S, options: O, values: Values = Values.Own): S = state.also {
        it.stage = stage
        it.take(options, values)
        stage.add(it)
    }

    /** `cases/none.json`: 28 cases for each of 19 fields. */
    @Test
    fun aValueNoneAndWhatNobodyKnows() {
        val tally = Tally("a value, none, and what nobody knows")
        for (field in Catalogue.read("cases/none.json").records("fields")) {
            val name = field.text("component")
            val base = field.getValue("options").jsonObject
            val isNumber = (base.getValue("value") as JsonPrimitive).isString.not()
            for (one in field.records("cases")) {
                val start = one.getValue("start").let { if (isNumber && it != JsonNull && it.jsonPrimitive.content.isNotEmpty()) JsonPrimitive(it.jsonPrimitive.int) else it }
                val said = buildJsonObject {
                    put("component", name)
                    one["allow_empty"]?.let { put("allow_empty", it) }
                    one["required"]?.let { put("required", it) }
                    put("on_change", true)
                    if (Others.optionsOf(name).any { it.text("name") == "on_done" }) put("on_done", true)
                }
                val on = Stage()
                val told = mutableListOf<String>()
                val it = Blueprint.of(JsonObject(base + said + ("value" to start))).on(on, null) { event -> told += event.option } as FieldState<*, *>
                Blueprint.of(JsonObject(mapOf("component" to JsonPrimitive("button"), "label" to JsonPrimitive("Next")))).on(on, null) {}
                val places = it.stops
                val (does, with) = one.getValue("do").jsonObject.entries.single()
                when (does) {
                    "press_on_the_last" -> {
                        on.turnTo(it, it.stops - 1)
                        on.press()
                    }
                    "operate" -> on.registry.operate(it.id, with.jsonObject)
                    "is" -> if (with == JsonNull) it.setUnknown() else it.holdValue(with.jsonPrimitive.content)
                    else -> {
                        on.focus(it, 0, true)
                        if (does == "turn") on.turn(with.jsonPrimitive.int) else if (does == "type") on.type(with.jsonPrimitive.content) else on.erase()
                    }
                }
                // A number is a text in there as well
                val has: JsonElement = if (!it.known) JsonNull else JsonPrimitive(when (it) {
                    is ArxNoteFieldState -> it.value.text
                    is ArxDurationFieldState -> it.value.text
                    else -> it.text
                })
                val heard = on.registry.list().first()
                tally.check(
                    "$name $one",
                    listOf(one.getValue("places").jsonPrimitive.int, one["has"], one["why"]?.jsonPrimitive?.content, one.getValue("told").let { all -> (all as JsonArray).map { it.jsonPrimitive.content } }, one.text("heard"), one["says"]?.jsonPrimitive?.content),
                    listOf(places, has, it.whyNot()?.id, told, heard.label, heard.says),
                )
            }
        }
        tally.done()
    }

    /** `cases/unseen_field.json`: marks, texts and Enter in turn. */
    @Test
    fun anotherOneByNow() {
        val tally = Tally("unseen field")
        for (one in Catalogue.read("cases/unseen_field.json").records("says")) {
            val on = Stage()
            val from = mutableListOf<String>()
            val field = Blueprint.of(buildJsonObject {
                put("component", "unseen_field")
                put("entered", one.getValue("entered"))
                put("mark", one.getValue("mark"))
                put("on_done", true)
            }).on(on, null) { from += it.args[1].jsonPrimitive.content } as ArxUnseenFieldState
            val another = one.records("steps").map { step ->
                step["mark"]?.let { field.setMark(it.jsonPrimitive.content) }
                step["value"]?.let { field.setValue(it.jsonPrimitive.content) }
                if ("enter" in step) {
                    on.focus(field, 0, true)
                    on.enter()
                }
                field.another()
            }
            tally.check("$one", one.records("steps").map { it.text("another") == "true" } to (one.getValue("from") as JsonArray).map { it.jsonPrimitive.content }, another to from)
        }
        tally.done()
    }

    // What there is never comes, and neither the mark nor what is typed is anywhere that others, a screen reader or a log could find it
    @Test
    fun nobodyHearsWhatIsKeptElsewhere() {
        val field = put(ArxUnseenFieldState("horse"), ArxUnseenFieldOptions("Search", entered = true, mark = "m-4711", value = "horse", allowEmpty = true, placeholder = "Any"))
        fun all() = "${field.describe()} ${field.voice()} ${field.voices()} ${field.options} ${stage.registry.document(About("x"))} ${field.across} ${field.save()}"
        assertFalse(all(), "4711" in all() || "horse" in all())
        assertEquals("Search: Entered", field.describe().single().label)
        field.setMark("m-4712")
        assertTrue(field.another())
        assertFalse(all(), "4712" in all() || "horse" in all())
        assertEquals("There is another one by now", field.nowWords)
        assertEquals("", field.describe().single().now)
        // How many letters were typed is nobody's business either
        val before = stage.registry.seq
        field.edit("horses")
        assertEquals(before, stage.registry.seq)
        assertEquals(Outcome.Unsupported, stage.registry.operate(field.id, Operation.Set("cat")))
        field.wasTaken("m-4713")
        assertEquals("" to false, field.value to field.another())
        assertEquals(true, field.entered)
        field.setUnknown()
        assertEquals("Search: not known", field.describe().single().label)
        assertEquals("not_known", field.whyNot()?.id)
    }

    // A prompt comes after the name and the value, as what the system has for that, and only while there is nothing
    @Test
    fun aPromptIsAHint() {
        val name = put(ArxTextFieldState(), ArxTextFieldOptions("Name", placeholder = "As on the door"))
        assertEquals(listOf("Name", "not set", "As on the door"), name.voice().run { listOf(label, state, hint) })
        name.setValue("Ada")
        assertEquals(listOf("Name", "Ada", ""), name.voice().run { listOf(label, state, hint) })
        name.setUnknown()
        assertEquals(listOf("Name", "not known", ""), name.voice().run { listOf(label, state, hint) })
        assertFalse("As on the door" in "${name.describe()}")
        assertEquals("", put(ArxSearchFieldState(), ArxSearchFieldOptions()).voice().hint) // Its name says it already
        assertEquals("Search", put(ArxSearchFieldState(), ArxSearchFieldOptions("Songs")).voice().hint)
        assertEquals("Any", put(ArxUnseenFieldState(), ArxUnseenFieldOptions("Greeting", placeholder = "Any")).voice().hint)
        assertEquals("", put(ArxUnseenFieldState(), ArxUnseenFieldOptions("Greeting", entered = true, placeholder = "Any")).voice().hint)
    }

    // A screen reader has the place for none as a button, and it is gone with what there was
    @Test
    fun noneIsAButtonForAScreenReader() {
        val told = mutableListOf<Any>()
        val port = put(ArxPortFieldState(8080), ArxPortFieldOptions("Port", value = FieldNumber(8080), allowEmpty = true, onChange = { told += it }, onDone = { told += "done $it" }))
        val none = port.voices().single()
        assertEquals("Port, None", none.label)
        none.press!!()
        assertEquals(listOf<Any>(FieldNumber.None, "done none"), told)
        assertTrue(port.isEmpty && port.known && port.voices().isEmpty())
        assertEquals("not set", port.voice().state)
        port.setUnknown()
        assertEquals("not known" to null, port.voice().run { state to range })
        assertEquals(FieldNumber.Unknown, port.value)
        assertEquals(1, port.voices().size)
        assertTrue(put(ArxPortFieldState(), ArxPortFieldOptions("Other")).voices().isEmpty())
    }

    // An operation that says nothing isn't one that says none
    @Test
    fun nothingSaidIsNotNone() {
        val day = put(ArxDateFieldState("2026-12-28"), ArxDateFieldOptions("Day", value = "2026-12-28", allowEmpty = true))
        for (nothing in listOf(Operation.Set(), Operation.Set(3f))) assertEquals(Outcome.BadArguments, stage.registry.operate(day.id, nothing))
        assertEquals(Outcome.BadArguments, stage.registry.operate(day.id, buildJsonObject { put("op", "set") }))
        assertEquals("2026-12-28", day.value)
        assertEquals(Outcome.Done, stage.registry.operate(day.id, Operation.Set("")))
        assertTrue(day.isEmpty)
        assertEquals(Operation.Set(""), Operation.of(buildJsonObject { put("op", "set"); put("option", "") }))
        assertEquals(Operation.Invoke(), Operation.of(buildJsonObject { put("op", "invoke") }))
        assertEquals(Operation.Invoke(none = true), Operation.of(buildJsonObject { put("op", "invoke"); put("option", "") }))
        assertEquals(Operation.Set(3f), Operation.of(buildJsonObject { put("op", "set"); put("value", 3); put("option", "") })) // It says a number
    }

    // The three of them come back when the activity is made again
    @Test
    fun allThreeAreKept() {
        fun again(first: ArxDateFieldState, options: ArxDateFieldOptions) = ArxDateFieldState().also {
            it.restore(first.save()!!)
            it.restored = true
            it.stage = stage
            it.take(options, Values.Own)
        }
        val options = ArxDateFieldOptions("Day", value = "2026-12-28", allowEmpty = true)
        val day = put(ArxDateFieldState("2026-12-28"), options)
        assertEquals("2026-12-28", again(day, options).value)
        day.clear()
        assertTrue(again(day, options).run { known && isEmpty })
        day.setUnknown()
        assertFalse(again(day, options).known)
        val text = ArxTextFieldState(null).also { it.stage = stage; it.take(ArxTextFieldOptions("Name"), Values.Own) }
        assertFalse(text.known)
    }

    // What the options say goes before what somebody did, and `allow_empty` alone says whether there may be none
    @Test
    fun whatMayBeNoneIsSaidInOneWord() {
        fun port(options: ArxPortFieldOptions) = put(ArxPortFieldState(), options, Values.Said)
        val port = port(ArxPortFieldOptions("Port", value = FieldNumber.None, allowEmpty = true))
        assertTrue(port.isEmpty && port.isValid)
        port.take(port.options.copy(allowEmpty = false))
        assertEquals(80, port.value.number) // As one that is made so
        port.take(port.options.copy(required = true))
        assertEquals("required", port.whyNot()?.id)
        assertFalse(port.hasNonePlace)
        port.take(port.options.copy(allowEmpty = true)) // The mark of a form counts first
        assertEquals("required", port.whyNot()?.id)
        assertEquals("not_known", port(ArxPortFieldOptions("Port", value = FieldNumber.Unknown, allowEmpty = true)).whyNot()?.id)
        // A text could always be empty, and has the place only if somebody says the word
        for ((allow, places, why) in listOf(Triple(null, 4, null), Triple(true, 5, null), Triple(false, 4, "required"))) {
            val name = put(ArxTextFieldState(), ArxTextFieldOptions("Name", value = "Ada", allowEmpty = allow), Values.Said)
            assertEquals(places, name.stops)
            assertEquals(why, name.whyNot("")?.id)
        }
    }

    // What a component can't show at all changes nothing where an app says it, and data that says it has made another one
    @Test
    fun whatCantBeShown() {
        val note = put(ArxNoteFieldState(57), ArxNoteFieldOptions("Root", value = FieldNumber(57)))
        note.holdValue("100000")
        assertEquals(57, note.value.number)
        assertFalse(note.setValue(100000))
        assertFalse(note.canShow(note.options.copy(value = FieldNumber(100000))))
        assertTrue(note.canShow(note.options.copy(value = FieldNumber(100), max = 72)))
        val day = put(ArxDatePickerState(), ArxDatePickerOptions("Day", value = "2026-12-28", last = "2026-12-31"))
        assertFalse(day.canShow(day.options.copy(value = "2027-01-01")))
        assertFalse(put(ArxChannelsState(), ArxChannelsOptions("Lamp")).run { canShow(options.copy(value = "red")) })
        assertFalse(put(ArxColorWellState(), ArxColorWellOptions("Lamp")).run { canShow(options.copy(value = "red")) })
    }

    @Test
    fun aTimeInTheWordsOfItsReader() {
        stage.words = { word, with -> if (word == Word.Am) "vorm." else if (word == Word.Pm) "nachm." else word.inEnglish(with) }
        val time = put(ArxTimeFieldState("06:45"), ArxTimeFieldOptions("Wake", value = "06:45", twelve = true))
        assertTrue(time.setValue("7:15 nachm."))
        assertEquals("19:15", time.value)
        assertTrue(time.setValue("7:15 am")) // And in those letters
        stage.focus(time, 0, true)
        stage.type("n") // Only one of the two begins with it
        assertEquals("19:15", time.value)
        stage.type("v")
        assertEquals("07:15" to 2, time.value to stage.focusedStop)
        assertEquals(listOf("7", ":", "15", "vorm."), time.pieces(true).map { it.text })
        assertNull(time.amountOf(2).end) // Others have the hours of all of the day
        assertEquals(Clocks.Time(7, 15), Clocks.parse(time.value))
    }

    // An app that takes a change, says so, and later says the old one (303)
    @Test
    fun anOldValueIsNoOldNews() {
        val port = put(ArxPortFieldState(), ArxPortFieldOptions("Port", value = FieldNumber(80)), Values.Said)
        stage.registry.operate(port.id, Operation.Set(443f))
        port.take(port.options.copy(value = FieldNumber(443)))
        port.take(port.options.copy(value = FieldNumber(80)))
        assertEquals(80, port.value.number)
        assertEquals(Outcome.Done, stage.registry.operate(port.id, Operation.Nudge(1)))
        assertEquals(81, port.value.number)
    }

    @Test
    fun theLineAboveTheKeysIsCalledAsItsField() {
        fun line(open: () -> Unit): String {
            open()
            return stage.registry.list().first { it.id.endsWith("-text") }.label.also { stage.back() }
        }
        val host = put(ArxHostFieldState("nas"), ArxHostFieldOptions("", id = "server", value = "nas"))
        assertEquals("Host: nas", line { host.type() })
        val songs = put(ArxSearchFieldState(), ArxSearchFieldOptions("Songs"))
        assertEquals("Songs: not set", line { songs.type() })
        // And of what is kept elsewhere nobody gets it
        val kept = put(ArxUnseenFieldState(), ArxUnseenFieldOptions("Greeting", entered = true))
        kept.type()
        assertEquals(listOf("back"), stage.registry.list().map { it.id })
    }
}

