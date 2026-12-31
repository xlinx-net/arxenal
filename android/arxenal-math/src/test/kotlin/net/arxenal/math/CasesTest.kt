package net.arxenal.math

import java.io.File
import kotlin.math.abs
import kotlin.math.max
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.double
import kotlinx.serialization.json.float
import kotlinx.serialization.json.long
import kotlinx.serialization.json.floatOrNull
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

private val directory = File(System.getProperty("arxenal.catalogue") ?: error("arxenal.catalogue isn't set"), "cases")

private fun cases(name: String) = Json.parseToJsonElement(File(directory, "$name.json").readText()).jsonObject

private fun JsonObject.text(name: String) = getValue(name).jsonPrimitive.content

private fun JsonObject.int(name: String) = getValue(name).jsonPrimitive.int

private fun JsonObject.all(name: String) = (get(name) as? JsonArray).orEmpty().map { it.jsonObject }

private fun JsonObject.texts(name: String) = (get(name) as? JsonArray).orEmpty().map { it.jsonPrimitive.content }

private fun rgb(text: String) = text.drop(1).toInt(16)

/** The arithmetic gives what the cases of the catalogue say. */
class CasesTest {
    private fun JsonObject.flag(name: String, otherwise: Boolean = false) = get(name)?.jsonPrimitive?.boolean ?: otherwise

    private fun partsOf(component: String, options: JsonObject): Parts<*> = when (component) {
        "ipv4_field" -> Ipv4Parts(
            Ipv4Kind.entries.first { it.name.lowercase() == (options["kind"]?.jsonPrimitive?.contentOrNull ?: "any") },
            options["prefix"]?.jsonPrimitive?.int ?: -1,
            options.flag("allow_empty"),
            options.flag("required"),
        )
        "ipv6_field" -> Ipv6Parts(options.flag("by_digit", true))
        "prefix_field" -> PrefixParts(if ("family" in options) Family.V6 else Family.V4)
        "mask_field" -> MaskParts()
        "cidr_field" -> CidrParts(options.flag("by_digit", true))
        "port_field" -> PortParts(options.flag("allow_zero"))
        "mac_field" -> MacParts(options["separator"]?.jsonPrimitive?.content ?: ":")
        "host_field" -> HostParts(options.flag("allow_empty"))
        else -> error("no parts for $component")
    }

    // What a stage does with one field and another control after it
    private fun <V : Any> dialled(parts: Parts<V>, start: String, steps: List<JsonObject>): String {
        var value = checkNotNull(parts.read(start)) { start }
        var on = 0
        var held = false
        var place = 0
        for (step in steps) {
            val turn = step["turn"]?.jsonPrimitive?.int
            when {
                turn != null && !held -> on = (on + turn).coerceIn(0, parts.count(value))
                turn != null -> value = parts.turned(value, on, turn, if (parts.places(value, on) > 0) place else -1)
                on >= parts.count(value) -> Unit // Beyond the field
                !held -> {
                    held = true
                    place = 0
                }
                place + 1 < parts.places(value, on) -> place++
                parts.goesOn && on + 1 < parts.count(value) -> on++
                else -> held = false
            }
        }
        return parts.write(value)
    }

    private fun <V : Any> check(name: String, parts: Parts<V>, some: JsonObject) {
        for (text in some.texts("valid")) assertEquals("$name takes $text", null, parts.whyNot(text))
        for (one in some.all("invalid")) assertEquals("$name ${one.text("value")}", one.text("why"), parts.whyNot(one.text("value")))
        for (one in some.all("shown")) {
            val slash = if (name == "prefix_field") "/" else ""
            assertEquals(name, one.text("shows"), slash + parts.write(parts.read(one.text("value"))!!))
        }
        for (one in some.all("dial")) assertEquals("$name $one", one.text("value"), dialled(parts, one.text("start"), one.all("steps")))
        for (one in some.all("holds")) {
            val before = checkNotNull(parts.hold(one.text("before"))) { "$name $one" }
            assertEquals("$name $one", one.text("has"), parts.kept(parts.hold(one.text("value")) ?: before))
        }
        // What is pasted is for whoever has the value
        for (one in some.all("typing")) if (one.all("keys").none { "paste" in it }) typed(name, parts, one)
    }

    private fun <V : Any> typed(name: String, parts: Parts<V>, one: JsonObject) {
        val typist = Typist()
        var now = Typist.After(checkNotNull(parts.hold(one.text("start"))), one.int("at"))
        for (key in one.all("keys")) {
            key["type"]?.let { for (letter in Letters.all(it.jsonPrimitive.content)) now = typist.type(parts, now.value, now.part, letter) }
            key["backspace"]?.let { repeat(it.jsonPrimitive.int) { now = typist.erase(parts, now.value, now.part) } }
        }
        assertEquals("$name $one", one.text("value") to one.int("on"), parts.kept(now.value) to now.part)
    }

    @Test
    fun addresses() {
        val none = JsonObject(emptyMap())
        val fields = listOf("ipv4", "ipv6", "prefix", "mask", "cidr", "port", "mac", "host").map { "${it}_field" }
        for (name in fields) {
            val file = cases(name)
            check(name, partsOf(name, none), file)
            for (more in file.all("with")) check(name, partsOf(name, more["options"]?.jsonObject ?: none), more)
            for (one in file.all("says")) {
                val value = one.text("value")
                val said: Map<String, JsonElement> = one - "value"
                for ((what, wanted) in said) assertEquals("$name $value $what", wanted.jsonPrimitive.content, "${says(name, value, what)}")
            }
        }
        for (one in cases("signal").all("says")) {
            val share = one["share"]?.jsonPrimitive?.float ?: Net.signalShare(one.int("dbm"))
            assertEquals("$one", one.int("bars"), Net.signalBars(share))
        }
    }

    private fun says(component: String, value: String, what: String): Any? = when (component) {
        "prefix_field" -> Net.v4Text(Net.maskOf(value.toInt()))
        "port_field" -> Net.portName(value.toInt())
        "host_field" -> Net.hostKind(value).name.lowercase()
        "mac_field" -> Net.parseMac(value)!!.let { if (what == "is_local") it[0] and 2 != 0 else it[0] and 1 != 0 }
        else -> Net.parseCidr(value)!!.let {
            when (what) {
                "network" -> Net.network(it)
                "first_host" -> Net.firstHost(it)
                "last_host" -> Net.lastHost(it)
                "broadcast" -> Net.broadcast(it)
                "hosts" -> Net.hosts(it)
                else -> it.prefix
            }
        }
    }

    @Test
    fun fieldsForTextAndColours() {
        val none = JsonObject(emptyMap())
        fun each(name: String, parts: (JsonObject) -> Parts<*>) {
            val file = cases(name)
            check(name, parts(file["options"]?.jsonObject ?: none), JsonObject(file.filterKeys { it != "shown" || name != "code_field" }))
            for (more in file.all("with")) check(name, parts(JsonObject(file["options"]?.jsonObject.orEmpty() + more["options"]!!.jsonObject)), JsonObject(more.filterKeys { it != "shown" || name != "code_field" }))
        }
        // That there has to be one the field says itself, as a well and the tracks go by the same colours and are never empty
        val colors = cases("color_field")
        fun JsonObject.written() = JsonObject(this + ("invalid" to JsonArray(all("invalid").filter { it.text("value").isNotEmpty() })))
        check("color_field", ColourParts(), colors.written())
        for (more in colors.all("with")) check("color_field", ColourParts(more.getValue("options").jsonObject.flag("alpha")), more.written())
        each("hex_field") {
            ByteParts(
                it["bytes"]?.jsonPrimitive?.int ?: 4,
                it["separator"]?.jsonPrimitive?.content.orEmpty(),
                it["group"]?.jsonPrimitive?.int ?: 1,
                it.flag("by_digit", true),
            )
        }
        each("text_field") {
            val kind = it["kind"]?.jsonPrimitive?.content ?: "text"
            val layout = KeyLayout.entries.first { one -> one.name.lowercase() == kind }
            LetterParts(it["max_length"]?.jsonPrimitive?.int ?: 0, layout.wheel, it.flag("required"))
        }
        each("code_field") { CodeParts(it.int("digits"), it["letters"]?.jsonPrimitive?.booleanOrNull ?: false) }
    }

    @Test
    fun fieldsForDatesAndLengthsOfTime() {
        fun JsonObject.words(name: String) = get(name)?.jsonPrimitive?.content.orEmpty()
        fun order(options: JsonObject) = DateOrder.entries.first { it.name.lowercase() == (options.words("order").ifEmpty { "day_month_year" }).replace("_", "") }
        fun each(name: String, parts: (JsonObject) -> Parts<*>) {
            val file = cases(name)
            check(name, parts(JsonObject(emptyMap())), file)
            for (more in file.all("with")) check("$name ${more["options"]}", parts(more["options"]!!.jsonObject), more)
        }
        for ((name, dates) in listOf("date_field" to 1, "date_range" to 2)) {
            each(name) { DateParts(dates, order(it), it.words("first"), it.words("last"), it.words("today"), it.flag("allow_empty"), it.flag("required")) }
        }
        // With a place for none it goes on beyond the last part, which is the field's own: SeventeenthRoundTest has that. Without a value it begins with what a hand goes on from
        val times = cases("time_field")
        for (some in listOf(times) + times.all("with").filter { "allow_empty" !in it.getValue("options").jsonObject }) {
            val it = some["options"]?.jsonObject ?: JsonObject(emptyMap())
            val parts = TimeParts(it["step"]?.jsonPrimitive?.int ?: 60, it.words("first"), it.words("last"), it.flag("twelve"))
            check("time_field $it", parts, some)
        }
        // A number of seconds is what an app has. The field writes it by its parts
        val file = cases("duration_field")
        for (some in listOf(file) + file.all("with")) {
            val it = some["options"]?.jsonObject ?: JsonObject(emptyMap())
            val parts = DurationParts(it.flag("days"), it.flag("seconds", true), it["min"]?.jsonPrimitive?.int ?: 0, it["max"]?.jsonPrimitive?.int ?: 0)
            fun written(text: String) = parts.write(parts.hold(text)!!)
            val same = some.mapValues { (name, all) ->
                if (name !in setOf("dial", "holds", "typing")) all else JsonArray(all.jsonArray.map { one ->
                    JsonObject(one.jsonObject.mapValues { (key, value) -> if (key == "has" || key == "value" && name != "holds") JsonPrimitive(written(value.jsonPrimitive.content)) else value })
                })
            }
            check("duration_field $it", parts, JsonObject(same))
        }
    }

    @Test
    fun dates() {
        val file = cases("dates")
        for (one in file.all("days")) {
            val day = Dates.parse(one.text("date"))!!
            assertEquals(one.int("weekday") to one.int("day_of_year"), Dates.weekdayOf(day) to Dates.dayOfYear(day))
            assertEquals(one.flag("leap_year"), Dates.isLeap(day.year))
            assertEquals("$one", one.getValue("week").jsonArray.map { it.jsonPrimitive.int }, Dates.weekOf(day).let { listOf(it.year, it.week) })
            assertEquals("$one", one.getValue("week_from_sunday").jsonArray.map { it.jsonPrimitive.int }, Dates.weekOf(day, 0).let { listOf(it.year, it.week) })
        }
        for (one in file.all("between")) {
            assertEquals("$one", one.int("days"), Dates.daysBetween(Dates.parse(one.text("from"))!!, Dates.parse(one.text("to"))!!))
        }
        for (one in file.all("months_after")) {
            assertEquals(one.text("gives"), "${Dates.monthsAfter(Dates.parse(one.text("from"))!!, one.int("months"))}")
        }
        for (one in file.all("shown")) {
            val ms = one.text("ms").toLong()
            assertEquals("$one", one.text("left"), Lengths.shown(ms, up = true))
            assertEquals("$one", one.text("gone"), Lengths.shown(ms))
            assertEquals("$one", one.text("gone_with_tenths"), Lengths.shown(ms, tenths = true))
        }
        assertEquals(setOf("about", "days", "between", "months_after", "shown"), file.keys)
    }

    private fun JsonObject.number(name: String) = getValue(name).jsonPrimitive.float

    @Test
    fun seriesAndUnits() {
        val series = cases("series")
        assertEquals(setOf("about", "scales", "summaries", "nearest", "spans", "pieces", "newest", "strokes"), series.keys)
        fun numbers(one: JsonObject, name: String) = one.getValue(name).jsonArray.map { it.jsonPrimitive.floatOrNull }
        fun values(one: JsonObject) = numbers(one, "values")
        for (one in series.all("scales")) {
            val wanted = Series.Scale(one.number("low"), one.number("high"), one.number("step"))
            assertEquals("$one", wanted, Series.scaleOf(values(one), one.flag("from_zero"), one.int("most")))
        }
        for (one in series.all("summaries")) {
            fun of(name: String) = one[name]?.jsonPrimitive?.float ?: 0f
            assertEquals("$one", Series.Summary(one.int("count"), of("low"), of("high"), of("last"), one.int("holes"), one.flag("ends_in_a_hole")), Series.summaryOf(values(one)))
        }
        assertEquals(Series.Summary(1, 2f, 2f, 2f, 2, true), Series.summaryOf(listOf(Float.NaN, 2f, Float.POSITIVE_INFINITY)))
        for (one in series.all("spans")) {
            val span = Series.spanOf(values(one), one.known("least_step"))
            near(one, one.known("low"), span?.low)
            near(one, one.known("high"), span?.high)
            val shares = values(one).map { value -> value?.let { Series.shareOf(it, span!!.low, span.high) } }
            for ((wanted, given) in numbers(one, "shares").zip(shares)) near(one, wanted, given)
        }
        assertEquals(Series.Span(1f, 2f), Series.spanOf(listOf(1f, 2f), Float.NaN))
        for (one in series.all("pieces")) assertEquals("$one", one.all("pieces").map { it.int("from")..it.int("to") }, Series.piecesOf(values(one)))
        for (one in series.all("newest")) assertEquals("$one", one.int("first"), Series.newest(one.int("count"), one.int("room"), one.int("each")))
        val strokes = series.all("strokes").map { one -> Triple(numbers(one, "lengths").map { it!!.toInt() }, numbers(one, "tiny").map { it!!.toInt() }, one.text("dot")) }
        assertEquals(strokes, Series.strokes.map { Triple(it.lengths, it.tiny, it.dot.name.lowercase()) })
        for (one in series.all("nearest")) assertEquals("$one", one.int("gives"), Series.nearest(one.number("share"), one.int("count")))
        val units = cases("units")
        for (one in units.all("converted")) {
            val shown = Units.fromBase(one.number("value"), one.number("factor"), one.number("offset"))
            assertEquals("$one", one.text("shows"), "${Math.round(shown * 10) / 10f}")
            assertEquals("$one", one.number("back"), Units.toBase(shown, one.number("factor"), one.number("offset")), 0.001f)
        }
        for (one in units.all("stepped")) {
            assertEquals("$one", one.number("gives"), Units.stepped(one.number("value"), one.number("step"), one.int("steps")), 0.0001f)
        }
    }

    @Test
    fun numbersAreWrittenAndComeBackAsTheyWere() {
        val units = cases("units")
        for (one in units.all("written")) assertEquals("$one", one.text("shows"), Units.text(one.number("value"), one.number("step"), one.text("unit")))
        for (one in units.all("told")) {
            val value = Units.toBase(one.number("shown"), one.number("factor"), one.number("offset"))
            assertEquals("$one", one.number("value"), value, 0f)
            val again = Units.fromBase(value, one.number("factor"), one.number("offset"))
            assertEquals("$one", one.text("shows"), Units.text(again, one.number("step")))
            assertEquals("$one", one.number("again"), Units.rounded(again, one.number("step")), 0f)
        }
        assertEquals("--", Units.text(Float.NaN, 1f, "%"))
        assertEquals("0", Units.text(-0.2f, 1f))
        assertEquals("16777216", Units.text(16777216f, 1f))
    }

    private fun scaleOf(one: JsonElement?): RangeScale? = when (one) {
        null -> null
        is JsonArray -> RangeScale.of(one.map { it.jsonObject }.map { ScalePoint(it.getValue("at").jsonPrimitive.double, it.getValue("value").jsonPrimitive.double) })
        else -> listOf(RangeScale.Even, RangeScale.Log).first { it.name == one.jsonPrimitive.content }
    }

    @Test
    fun scales() {
        val file = cases("scales")
        assertEquals(file.int("steps_if_nobody_says"), Scales.STEPS)
        for (scale in file.all("scales")) {
            fun way(steps: Int) = Travel(scale.number("min"), scale.number("max"), 1f, scaleOf(scale["scale"]), steps)
            val near = file.number("tolerance") * max(abs(scale.number("min")), abs(scale.number("max")))
            for (one in scale.all("ways")) {
                val steps = one.int("steps")
                val way = way(steps)
                val values = one.getValue("value_at").jsonArray.map { it.jsonPrimitive.float }
                assertEquals(steps + 1, values.size)
                values.forEachIndexed { at, value ->
                    assertEquals("$steps $at", value, way.value(at), near)
                    assertEquals("$steps $at", at, way.at(way.value(at)))
                    assertEquals("$steps $at", at, way.at(value))
                }
                for ((at, text) in one.texts("written").withIndex()) assertEquals("$steps $at", text, Units.text(way.value(at), way.exact(way.value(at)), scale.text("unit")))
            }
            val of = scale.getValue("at_of").jsonObject
            for (one in of.all("values")) assertEquals("${scale.text("why")} $one", one.int("at"), way(of.int("steps")).at(one.number("value")))
            val nudged = scale.getValue("nudged").jsonObject
            for (one in nudged.all("from")) assertEquals("$one", one.int("gives"), Scales.nudged(nudged.int("steps"), one.int("at"), one.int("by")))
        }
        for (one in file.all("not_a_scale")) {
            val way = Travel(one.number("min"), one.number("max"), 1f, scaleOf(one["scale"]))
            assertEquals("$one", RangeScale.Even, way.scale)
            assertEquals("$one", one.number("min") to one.number("max"), way.min to way.max)
        }
    }

    @Test
    fun ranges() {
        val file = cases("ranges")
        for (some in file.all("ways")) {
            val options = some.getValue("options").jsonObject
            fun marks(of: List<JsonObject>) = of.map { Mark(it.known("value"), it["word"]?.jsonPrimitive?.content.orEmpty(), it["at"]?.jsonPrimitive?.int) }
            val given = if ("marks" in options) marks(options.all("marks")) else emptyList()
            val way = Travel(options.number("min"), options.number("max"), options.number("step"), scaleOf(options["scale"]), options["steps"]?.jsonPrimitive?.int ?: 0, given)
            val why = some.text("why")
            fun same(what: String, wanted: JsonObject, value: Float) {
                near("$why $what", wanted.number("value"), value)
                wanted["at"]?.let { assertEquals("$why $what", it.jsonPrimitive.int, way.at(value)) }
            }
            val wanted = marks(some.all("marks"))
            assertEquals(why, wanted.map { it.word to it.at }, way.marks.map { it.word to it.at })
            wanted.zip(way.marks).forEach { (a, b) -> near(why, a.value, b.value) }
            for (one in some.all("turned")) {
                var now = Travel.Turned(way.taken(one.getValue("from").jsonObject.number("value"), 0f), 0)
                one.getValue("turns").jsonArray.map { it.jsonPrimitive.int }.zip(one.all("gives")).forEach { (steps, gives) ->
                    now = way.turned(now.value, steps, now.leaving)
                    same("$one", gives, now.value)
                }
            }
            for (one in some.all("under")) same("$one", one.getValue("gives").jsonObject, way.under(one.number("share")))
            for (one in some.all("lit")) {
                val fill = FillFrom.entries.first { it.name.lowercase() == one.text("fill") }
                val (from, to) = way.lit(way.place(one.number("value")), fill, one.known("fill_from"))
                near("$why $one", one.number("from"), from)
                near("$why $one", one.number("to"), to)
            }
            val ruled = some.getValue("ruled").jsonObject
            assertEquals(why, ruled.getValue("gives").jsonArray.map { it.jsonPrimitive.float }, way.ruled(ruled.int("most")))
        }
    }

    @Test
    fun music() {
        val file = cases("music")
        for (one in file.all("notes")) {
            val note = one.int("note")
            near(one, one.known("hz"), Music.frequency(note.toFloat()))
            near(one, one.known("at_442"), Music.frequency(note.toFloat(), 442f))
            assertEquals(one.text("c3"), Music.nameOf(note))
            assertEquals(one.text("c4"), Music.nameOf(note, MiddleC.C4))
            assertEquals(one.text("flat"), Music.nameOf(note, flats = true))
            assertEquals(one.flag("black"), Music.isBlack(note))
        }
        for (one in file.all("parsed")) {
            val given = MiddleC.entries.map { Music.parseNote(one.text("text"), it) }
            assertEquals("$one", listOf("c3", "c4").map { one[it]?.jsonPrimitive?.contentOrNull?.toInt() }, given)
        }
        for (text in file.texts("not_a_note")) assertEquals(text, null, Music.parseNote(text))
        for (one in file.all("nearest")) {
            val near = Music.nearestNote(one.number("hz"))
            assertEquals("$one", one["note"]?.jsonPrimitive?.contentOrNull?.toInt(), near?.note)
            if (near != null) near(one, one.known("cents"), near.cents, 0.01f)
        }
        for (one in file.all("cents")) near(one, one.known("cents"), Music.cents(one.number("from"), one.number("to")), 0.01f)
        val modes = file.all("modes")
        assertEquals(modes.map { it.text("id") }, Mode.entries.map { it.id })
        for ((one, mode) in modes.zip(Mode.entries)) {
            fun of(name: String) = one.getValue(name).jsonArray.map { it.jsonPrimitive.int }
            assertEquals(of("notes") to of("on_d"), mode.notes to mode.on(2))
        }
        for (one in file.all("levels")) {
            near(one, one.known("gain"), Music.gain(one.number("db")), 1e-5f)
            near(one, one.known("db"), Music.decibels(Music.gain(one.number("db"))))
        }
        assertEquals(Float.NEGATIVE_INFINITY, Music.decibels(0f), 0f)
        for (one in file.all("lengths")) {
            val quarters = Music.quarters(one.int("part"), one.int("dots"), one.flag("triplet"))
            near(one, one.known("quarters"), quarters.toFloat())
            val ms = Music.msOf(quarters, one.number("tempo").toDouble())
            near(one, one.known("ms"), ms.toFloat())
            near(one, one.known("quarters"), Music.quartersOf(ms, one.number("tempo").toDouble()).toFloat())
        }
        for (one in file.all("places")) {
            val signature = Music.Signature(one.int("beats"), one.int("unit"))
            val place = Music.placeOf(one.int("ticks").toLong(), signature, one.int("resolution"))
            assertEquals("$one", Music.Place(one.int("bar").toLong(), one.int("beat"), one.int("tick")), place)
            assertEquals("$one", one.text("text"), place.text())
            assertEquals("$one", one.int("ticks").toLong(), Music.ticksOf(place, signature, one.int("resolution")))
            near(one, one.known("ms_at_120"), Music.msOfTicks(one.int("ticks").toLong(), 120.0, one.int("resolution")).toFloat())
        }
        val taps = file.getValue("taps").jsonObject
        assertEquals(taps.int("most") to taps.int("pause"), Taps.MOST to Taps.PAUSE.toInt())
        for (one in taps.all("each")) {
            val each = Taps()
            for ((at, gives) in one.getValue("at").jsonArray.zip(one.getValue("gives").jsonArray)) {
                near("$one $at", gives.jsonPrimitive.floatOrNull, each.tap(at.jsonPrimitive.int.toLong()))
            }
        }
        for (one in file.all("scaled")) {
            assertEquals("$one", one.text("gives").toLong(), Music.scaled(one.text("value").toLong(), one.int("from_bits"), one.int("to_bits")))
        }
        assertEquals(listOf(10, 1, null, null), listOf("Bb", "c\u266F", "H", "C3").map(Music::parseRoot))
    }

    private fun JsonObject.ints(name: String) = getValue(name).jsonArray.map { it.jsonPrimitive.int }

    @Test
    fun boards() {
        val all = cases("music").all("boards")
        assertTrue(all.size > 2)
        for (one in all) {
            val board = Board(one.int("from"), one.int("to"))
            assertEquals(listOf(one.int("has_from"), one.int("has_to"), one.int("whites"), one.all("keys").size), listOf(board.from, board.to, board.whites, board.keys))
            for (key in one.all("keys")) near(key, key.known("middle"), board.middle(key.int("note")), 0.00001f)
            for (at in one.all("at")) {
                val x = at.number("x")
                near(at, at.known("pitch"), board.pitch(x), 0.0051f)
                assertEquals("$at", at.int("low") to at.int("high"), board.under(x, 0.1f) to board.under(x, 0.9f))
            }
        }
    }

    @Test
    fun polyphonicExpression() {
        val file = cases("music").getValue("mpe").jsonObject
        assertEquals(listOf("bend_range", "manager_bend_range", "slide_controller").map(file::int), listOf(Mpe.BEND, Mpe.MANAGER_BEND, Mpe.SLIDE))
        for (one in file.all("zones")) {
            var zones = Mpe.Zones(0, 0)
            for (step in one.all("steps")) {
                val zone = Mpe.Zone.entries.first { it.name.lowercase() == step.text("zone") }
                assertEquals("$one", step.ints("bytes"), Mpe.configuration(zone, step.int("members")))
                zones = zones.configured(zone, step.int("members"))
                assertEquals("$one", step.ints("lower") to step.ints("upper"), zones.members(Mpe.Zone.Lower) to zones.members(Mpe.Zone.Upper))
            }
        }
        for (one in file.all("bends")) {
            val semitones = one.number("semitones")
            assertEquals("$one", one.int("bend"), Mpe.bendOf(semitones, one.int("range")))
            assertEquals("$one", one.ints("bytes_on_channel_3"), Mpe.bend(3, semitones, one.int("range")))
        }
        assertEquals(file.ints("set_bend_range"), Mpe.bendRange(3, 48))
        assertEquals(1f, Mpe.semitonesOf(8363, 48), 0.01f)
        assertEquals(listOf(listOf(0x91, 60, 1), listOf(0x81, 60, 64), listOf(0xD1, 127), listOf(0xB1, 74, 64)), listOf(Mpe.noteOn(2, 60, 0), Mpe.noteOff(2, 60), Mpe.pressure(2, 1f), Mpe.slide(2, 0.5f)))
        val some = file.getValue("channels").jsonObject
        val channels = Mpe.Channels(some.ints("members"))
        for (step in some.all("steps")) if ("begins" in step) assertEquals("$step", step.int("gets"), channels.take(step.int("begins"))) else channels.giveBack(step.int("on"), step.int("ends"))
        assertEquals(0, Mpe.Channels(emptyList()).take(60))
        val fingers = file.getValue("fingers").jsonObject
        val board = Board(fingers.int("from"), fingers.int("to"))
        for (one in fingers.all("bends")) near(one, one.known("bend"), Mpe.bendAt(board, one.int("note"), one.number("began"), one.number("x")), 0.0011f)
        for (one in fingers.all("slides")) {
            for ((name, relative) in listOf("absolute" to false, "relative" to true)) near(one, one.known(name), Mpe.slideAt(one.number("began"), one.number("up"), relative))
        }
    }

    @Test
    fun playingCards() {
        val file = cases("cards")
        val cards = file.all("cards")
        val deck = Decks.deck(2)
        assertEquals(cards.map { it.text("code") }, deck.map { it.code })
        for ((one, card) in cards.zip(deck)) {
            assertEquals(one.flag("red"), card.isRed)
            if ("suit" in one) assertEquals("$one", one.text("suit") to one.text("rank"), card.suit.id to card.rankId)
            assertEquals(card.code, Decks.parse(one.text("code"))?.code)
            assertEquals(card.code, Decks.parse(one.text("code").lowercase())?.code)
        }
        for (text in file.texts("not_a_card")) assertEquals("\"$text\"", null, Decks.parse(text))
        fun JsonObject.seed(name: String = "seed") = text(name).toUInt()
        val dice = file.getValue("dice").jsonObject
        val one = Decks.Dice(dice.seed())
        for (gives in dice.texts("gives")) assertEquals(gives.toUInt(), one.next())
        assertEquals(dice.seed("in_place_of_0"), Decks.Dice.IN_PLACE_OF_0)
        val below = dice.getValue("below").jsonObject
        val other = Decks.Dice(below.seed())
        for (each in below.all("each")) assertEquals("$each", each.int("gives"), other.below(each.int("count")))
        for (some in file.all("shuffled")) assertEquals(some.text("seed"), some.ints("from"), Decks.shuffled(some.int("count"), some.seed()))
        assertEquals(Decks.shuffled(52, 7u).map(deck::get), Decks.shuffle(Decks.deck(), 7u))
        val signs = file.getValue("signs").jsonObject
        val places = listOf(Decks.LEFT, Decks.RIGHT, Decks.TOP, Decks.LOW, Decks.INDEX_X, Decks.INDEX_Y, Decks.INDEX_SUIT)
        assertEquals(listOf("left", "right", "top", "low", "index_x", "index_y", "index_suit").map { signs.number(it) }, places)
        for (each in signs.all("each")) {
            val rank = (1..13).first { CardFace(rank = it).rankId == each.text("rank") }
            val given = Decks.pips(rank)
            assertEquals("$each", each.all("signs").size, given.size)
            for ((wanted, pip) in each.all("signs").zip(given)) {
                near(each, wanted.known("x"), pip.x)
                near(each, wanted.known("y"), pip.y)
                assertEquals("$each", wanted.flag("turned"), pip.turned)
            }
        }
    }

    private fun stagesOf(one: JsonObject) = one.all("stages").map {
        EnvelopeStage(it.text("id"), "", it.known("time"), it.known("level"), it.flag("fixed"), it.known("curve") ?: 0f, place = it.known("place"))
    }

    @Test
    fun shapes() {
        val file = cases("shapes")
        assertEquals(file.number("least") to file.number("held"), Envelopes.LEAST to Envelopes.HELD)
        val times = Travel(1f, 10000f, 1f, RangeScale.Log)
        for (one in file.all("envelopes")) {
            val stages = stagesOf(one)
            val given = Envelopes.pictureOf(stages, times)
            val timed = stages.count { !it.lasts }
            one.all("spans").zip(given).forEachIndexed { i, (wanted, span) ->
                near(one, wanted.known("from_x"), span.fromX)
                near(one, wanted.known("from_y"), span.fromY)
                near(one, wanted.known("to_x"), span.toX)
                near(one, wanted.known("to_y"), span.toY)
                // And back
                val stage = stages[i]
                (stage.place ?: stage.time?.let(times::share))?.let { near(one, it, Envelopes.timeShare(span.toX - span.fromX, timed, stages.size - timed)) }
            }
            assertEquals(one.all("spans").size, given.size)
        }
        for (one in file.all("bends")) {
            one.getValue("at_quarters").jsonArray.forEachIndexed { i, wanted -> near(one, wanted.jsonPrimitive.float, Envelopes.bend(i / 4f, one.number("curve"))) }
        }
        for (one in file.all("times")) assertEquals(one.text("shows"), Envelopes.timeText(one.number("ms")))
        for (one in file.all("waves")) {
            val shape = WaveShape.entries.first { it.name.lowercase() == one.text("shape").replace("_", "") }
            one.getValue("at_eighths").jsonArray.forEachIndexed { i, wanted -> near(one, wanted.jsonPrimitive.float, Waves.at(shape, i / 8f)) }
            assertEquals(one.getValue("at_eighths").jsonArray.size, Waves.samplesOf(shape, 8).size)
        }
        fun columns(one: JsonObject) = one.all("gives").map { it.number("low") to it.number("high") }
        fun same(what: JsonObject, given: List<Waves.Column>) {
            assertEquals("$what", columns(what).size, given.size)
            columns(what).zip(given).forEach { (wanted, column) ->
                near(what, wanted.first, column.low, 0.01f)
                near(what, wanted.second, column.high, 0.01f)
            }
        }
        for (one in file.all("columns")) {
            val samples = one.getValue("samples").jsonArray.map { it.jsonPrimitive.floatOrNull ?: Float.NaN }
            same(one, Waves.columnsOf(samples, one.number("from"), one.number("to"), max(1, one.all("gives").size)))
        }
        for (one in file.all("spectra")) {
            val levels = one.getValue("levels").jsonArray.map { it.jsonPrimitive.float }
            same(one, Waves.spectrumOf(levels, one.flag("even"), one.number("low"), one.number("high"), one.all("gives").size))
            one.getValue("hz").jsonArray.forEachIndexed { i, hz ->
                near(one, hz.jsonPrimitive.float, Waves.hzOf(i, levels.size, one.flag("even"), one.number("low"), one.number("high")))
            }
        }
        assertEquals(2, Waves.firstRise(listOf(1f, -1f, 0f, 1f), 0f))
        assertEquals("440 Hz" to "1.2 kHz", Waves.hzText(440f) to Waves.hzText(1234f))
    }

    // 108: 0 is 0, whatever comes of adding
    @Test
    fun aValueIsExactlyOnItsStep() {
        val bend = Travel(-2f, 2f, 0.1f)
        assertEquals(0f, bend.fit(0.02f), 0f)
        assertEquals(0f, bend.moved(-2f, 20), 0f)
        assertEquals("0.0", "${bend.moved(0.1f, -1)}")
        assertEquals(0.3f, Travel(0f, 1f, 0.1f).moved(0.2f, 1), 0f)
        assertEquals(12345678f, Travel(0f, 2e7f, 1f).fit(12345678f), 0f)
        assertEquals(listOf(5f, 5f, 7f), listOf(Float.NaN, Float.NEGATIVE_INFINITY, 7f).map { Travel(5f, 30f, 1f).taken(it, 5f) })
        assertEquals("440 is between two steps, and stays", 440f, Travel(20f, 20000f, 1f, RangeScale.Log, 30).taken(440f, 0f), 0f)
    }

    // A control in the hand, told one thing after the other
    @Test
    fun hands() {
        val file = cases("ranges")
        assertEquals(file.number("touch"), Pickup.TOUCH)
        val all = file.all("hands")
        assertEquals(16, all.size)
        fun takesHold(name: String) = TakesHold.entries.first { it.name.lowercase() == name }
        for (some in all) {
            val options = some.getValue("options").jsonObject
            val way = Travel(options.number("min"), options.number("max"), options.number("step"), scaleOf(options["scale"]), options["steps"]?.jsonPrimitive?.int ?: 0)
            var value = some.known("value")
            var how = takesHold(some.text("takes_hold"))
            var hand: Pickup? = null
            for ((i, step) in some.all("told").withIndex()) {
                var sets = false
                val what = "${some.text("why")} $i $step"
                when {
                    "at" in step -> {
                        val before = hand
                        val now = Pickup.moved(before, way, step.number("at"), value, how)!!
                        hand = now
                        if (now.sets(before, way, value)) {
                            sets = true
                            value = now.means
                            hand = now.valueIs(way, value)
                        }
                    }
                    "value" in step -> {
                        value = step.known("value")
                        hand = hand?.valueIs(way, value)
                    }
                    "takes_hold" in step -> how = takesHold(step.text("takes_hold"))
                    else -> hand = Pickup.lies(hand, way, step.number("only_moved_to"), value)
                }
                near(what, step.known("is"), value)
                assertEquals(what, step.flag("sets"), sets)
                assertEquals(what, step.flag("has"), hand!!.has)
                assertEquals(what, step.getValue("shows").jsonPrimitive.contentOrNull, listOf("down", null, "up")[1 + hand.way(way, value, how)])
            }
        }
    }

    // Wherever it was taken, and whatever the way is like
    @Test
    fun aShareOfTheWayHasOneBend() {
        for (way in listOf(Travel(0f, 100f, 0.1f), Travel(20f, 20_000f, 1f, RangeScale.Log, 1000), Travel(-60f, 6f, 0.1f, RangeScale.of(0.0 to -60.0, 0.8 to 0.0, 1.0 to 6.0), 660))) {
            for (from in listOf(0f, 0.3f, 0.5f, 1f)) for (there in listOf(0f, 0.2f, 0.9f, 1f)) {
                val value = way.under(there)
                fun at(share: Float) = way.valueAt(share)
                val start = Pickup.moved(null, way, at(from), value, TakesHold.Scaled)
                val shares = listOf(0.4f, 0.7f, 0.1f, 0.9f, 0.6f)
                var hand = start
                val means = (shares + shares.reversed()).map { share ->
                    hand = Pickup.moved(hand, way, at(share), hand?.takeIf { it.has }?.means ?: value, TakesHold.Scaled)
                    share to hand!!.means
                }
                // The same place is the same value, and further is never less
                for ((_, same) in means.groupBy { it.first }) assertEquals("$from $there", 1, same.map { it.second }.distinct().size)
                means.distinct().sortedBy { it.first }.zipWithNext().forEach { (a, b) -> assertTrue("$from $there $a $b", a.second <= b.second) }
                for (end in listOf(0f, 1f)) if (end != from) {
                    val both = Pickup.moved(hand, way, at(end), hand?.means, TakesHold.Scaled)
                    assertEquals(way.under(end), both?.means)
                    assertEquals(way.fit(at(0.5f)), Pickup.moved(both, way, at(0.5f), both?.means, TakesHold.Scaled)?.means)
                }
            }
        }
    }

    @Test
    fun aControlPicksTheValueUp() {
        val way = Travel(0f, 100f, 1f)
        var now = Pickup.moved(null, way, 25f, 70f)
        assertEquals(1, now?.way(way, 70f))
        now = Pickup.moved(now, way, 60f, 70f)
        assertEquals(false, now?.has)
        now = Pickup.moved(now, way, 80f, 70f)
        assertEquals(true, now?.has)
        assertEquals(-1, now?.valueIs(way, 20f)?.way(way, 20f))
        assertEquals(now, Pickup.moved(now, way, Float.NaN, 20f))
    }

    @Test
    fun gradients() {
        val file = cases("gradients")
        for (one in file.all("at")) {
            assertEquals("$one", one.text("color"), Colour.rgbaText(Gradient.at(Gradient.parse(one.text("gradient"))!!, one.number("place"))))
        }
        for (one in file.all("between")) {
            val between = Gradient.between(Gradient.parse(one.text("gradient"))!!)
            assertEquals("$one", one.number("place") to one.text("color"), between.at to Colour.rgbaText(between.rgba))
        }
        // But for those that add one, which takes a dial that goes there
        val field = cases("gradient_field")
        for (some in listOf(field) + field.all("with")) {
            val parts = GradientParts(some["options"]?.jsonObject?.flag("alpha") ?: false)
            val dial = some.all("dial").filter { one ->
                val colors = parts.read(one.text("start"))!!.size
                one.all("steps").first()["turn"]?.jsonPrimitive?.int.let { it == null || it < colors }
            }
            check("gradient_field", parts, JsonObject(some + ("dial" to JsonArray(dial))))
        }
    }

    // To the dot
    @Test
    fun qrCodes() {
        val file = cases("qr")
        fun level(name: String) = QrLevel.entries.first { it.name.lowercase() == name }
        for ((name, most) in file.getValue("most_bytes").jsonObject) {
            assertEquals(name, most.jsonArray.map { it.jsonPrimitive.int }, (1..Qr.LARGEST).map { Qr.mostBytes(it, level(name)) })
        }
        for ((name, bits) in file.getValue("format_bits").jsonObject) {
            assertEquals(name, bits.jsonArray.map { it.jsonPrimitive.int }, (0..7).map { Qr.formatBits(level(name), it) })
        }
        for (one in file.all("version_bits")) assertEquals(one.int("bits"), Qr.versionBits(one.int("version")))
        for (one in file.all("correction")) {
            fun of(name: String) = one.getValue(name).jsonArray.map { it.jsonPrimitive.int }
            assertEquals(of("gives"), Qr.correction(of("data"), one.int("count")))
        }
        for (one in file.all("codes")) {
            val made = Qr.encode(one.text("text"), level(one.text("level")), one["ask_version"]?.jsonPrimitive?.int ?: 0, one["ask_mask"]?.jsonPrimitive?.int ?: -1)
            assertEquals("$one", "why" in one, made == null)
            val code = made ?: continue
            assertEquals("$one", one.int("version") to one.int("mask"), code.version to code.mask)
            assertEquals("$one", one.texts("rows"), code.dots.chunked(code.size).map { row -> row.joinToString("") { if (it == 1) "#" else "." } })
        }
        assertEquals(null, Qr.encode("x".repeat(272), QrLevel.Low))
        assertEquals(Qr.LARGEST, Qr.encode("x".repeat(271), QrLevel.Low)?.version)
    }

    @Test
    fun letters() {
        val file = cases("letters")
        for (one in file.all("says")) {
            val text = one.text("text")
            assertEquals(text, one.int("count"), Letters.count(text))
            assertEquals(one.texts("letters"), Letters.all(text))
            assertEquals(one.text("without_last"), Letters.remove(text, Letters.count(text) - 1))
        }
        for (one in file.all("turned")) {
            val given = Letters.turned(one.text("text"), one.int("place"), one.int("steps"), file.text("wheel"), one.int("most"))
            assertEquals("$one", one.text("gives"), given)
        }
        for (one in file.all("found")) {
            assertEquals("$one", one.getValue("found").jsonPrimitive.boolean, Letters.found(one.text("text"), one.text("wanted")))
        }
    }

    @Test
    fun keys() {
        for (one in cases("keyboard").all("layouts")) {
            val layout = KeyLayout.entries.first { it.name.lowercase() == one.text("layout") }
            assertEquals(one.text("wheel"), layout.wheel)
            for (shape in KeyShape.entries) {
                for ((page, rows) in one.getValue(shape.name.lowercase()).jsonObject) {
                    val wanted = rows.jsonArray.map { row -> row.jsonArray.map { it.jsonPrimitive.content } }
                    val now = KeyPage.entries.first { it.name.lowercase() == page }
                    assertEquals("$layout $shape $page", wanted, Keys.of(layout, now, shape).map { row -> row.map { it.id() } })
                }
            }
        }
    }

    @Test
    fun colours() {
        val file = cases("colour")
        for (one in file.all("valid")) {
            val (rgba, form) = checkNotNull(Colour.parse(one.text("text"))) { one.text("text") }
            assertEquals(one.text("form"), form.name.lowercase())
            assertEquals(one.text("rgb"), Colour.rgbText(Colour.rgbOf(rgba)))
            assertEquals(one.int("alpha"), Colour.alphaOf(rgba))
            for ((written, text) in one.getValue("written").jsonObject) {
                val to = ColourForm.entries.first { it.name.lowercase() == written }
                assertEquals("$rgba as $written", text.jsonPrimitive.content, Colour.text(rgba, to))
            }
        }
        for (one in file.all("invalid")) {
            assertEquals(null, Colour.parse(one.text("value")))
            assertEquals(one.text("why"), ColourParts(true).whyNot(one.text("value")))
        }
        fun near(wanted: JsonElement, now: Hues) = wanted.jsonArray.map { it.jsonPrimitive.float }
            .zip(listOf(now.hue, now.saturation, now.third)).forEach { (a, b) -> assertEquals("$wanted", a, b, 0.00051f) }
        for (one in file.all("spaces")) {
            near(one.getValue("hsv"), Colour.toHsv(rgb(one.text("rgb"))))
            near(one.getValue("hsl"), Colour.toHsl(rgb(one.text("rgb"))))
        }
        for (one in file.all("from")) {
            val (hue, saturation, third) = one.getValue("parts").jsonArray.map { it.jsonPrimitive.float }
            assertEquals("$one", one.text("hsv"), Colour.rgbText(Colour.fromHsv(Hues(hue, saturation, third))))
            assertEquals("$one", one.text("hsl"), Colour.rgbText(Colour.fromHsl(Hues(hue, saturation, third))))
        }
        for (one in file.all("over")) {
            assertEquals("$one", one.text("seen"), Colour.rgbText(Colour.over(Colour.parse(one.text("color"))!!.first, rgb(one.text("ground")))))
        }
        for (one in file.all("ink_on")) assertEquals("$one", one.text("ink"), Colour.rgbText(Colour.inkOn(rgb(one.text("rgb")))))
        for (one in file.all("percent")) {
            assertEquals(one.int("alpha"), Colour.alphaAt(one.int("percent")))
            assertEquals(one.int("percent"), Colour.percentOf(one.int("alpha")))
        }
        val slider = cases("alpha_slider")
        assertTrue(slider.texts("valid").all { Colour.parsePercent(it) != null })
        assertTrue(slider.all("invalid").all { Colour.parsePercent(it.text("value")) == null })
    }

    private fun JsonObject.known(name: String): Float? = (get(name) as? JsonPrimitive)?.floatOrNull

    private fun JsonObject.three(name: String) = getValue(name).jsonArray.map { it.jsonPrimitive.float }.let { (x, y, z) -> Orientation.Three(x, y, z) }

    // To a thousandth, or what the case says. Null is nothing, and never 0
    private fun near(what: Any, wanted: Float?, given: Float?, least: Float = 0.001f) {
        if (wanted == null || given == null) return assertEquals("$what", wanted, given)
        assertEquals("$what", wanted, given, max(least, abs(wanted) / 1000))
    }

    @Test
    fun whatSensorsMeasure() {
        val file = cases("measures")
        val quantities = file.getValue("quantities").jsonObject
        assertEquals(quantities.keys.toList(), Quantity.entries.map { it.name.lowercase() })
        for (quantity in Quantity.entries) {
            val wanted = quantities.getValue(quantity.name.lowercase()).jsonArray.map { it.jsonObject }
            assertEquals(wanted.map { it.text("id") to it.text("label") }, quantity.units.map { it.id to it.label })
            for ((one, unit) in wanted.zip(quantity.units)) {
                near(one, one.known("factor"), unit.factor, 1e-6f)
                near(one, one.known("offset"), unit.offset, 1e-6f)
                near(one, one.known("step"), unit.step, 1e-6f)
            }
        }
        val named = listOf(
            Quantity.Temperature to TemperatureUnit.entries.map { it.name to it.measured },
            Quantity.Pressure to PressureUnit.entries.map { it.name to it.measured },
            Quantity.Length to LengthUnit.entries.map { it.name to it.measured },
            Quantity.Speed to SpeedUnit.entries.map { it.name to it.measured },
            Quantity.Mass to MassUnit.entries.map { it.name to it.measured },
            Quantity.Volume to VolumeUnit.entries.map { it.name to it.measured },
            Quantity.Energy to EnergyUnit.entries.map { it.name to it.measured },
        )
        for ((quantity, units) in named) assertEquals(quantity.units.map { it.id to it }, units.map { (name, unit) -> name.lowercase() to unit })
        for (one in file.all("rounded")) near(one, one.known("gives"), Measures.rounded(one.known("value")!!, one.known("step")!!))
        assertEquals("0.0", "${Measures.rounded(-0.04f, 0.1f)}")
        val spans = file.all("spans").map { Measures.Span(it.known("from")!!, it.known("to")!!) }
        for (one in file.all("among")) assertEquals("$one", one.int("gives"), Measures.among(spans, one.known("value")!!))
        assertEquals(-1, Measures.among(spans, Float.NaN))
        for (one in file.all("changes")) {
            val samples = one.all("samples").map { Measures.Sample(it.int("at").toLong(), it.known("value")!!) }
            near(one, one.known("gives"), Measures.change(samples, one.int("seconds").toLong()))
        }
    }

    // What the kit works out, and what somebody else says of the same
    private fun formula(name: String, published: Float, given: (JsonObject) -> Float?) {
        val all = cases("air").all(name)
        assertTrue(all.size > 3)
        for (one in all) {
            near(one, one.known("gives"), given(one), 0.051f.takeIf { name == "altitude" } ?: 0.0051f)
            one.known("published")?.let { assertEquals("$one", it, given(one)!!, published) }
        }
    }

    @Test
    fun theAir() {
        formula("altitude", 1f) { Air.altitude(it.known("pressure")!!, it.known("reference")!!) }
        formula("at_sea_level", 0f) { Air.atSeaLevel(it.known("pressure")!!, it.known("altitude")!!) }
        formula("dew_point", 0.1f) { Air.dewPoint(it.known("temperature")!!, it.known("humidity")!!) }
        formula("heat_index", 0.8f) { Air.heatIndex(it.known("temperature")!!, it.known("humidity")!!) }
        formula("wind_chill", 0.5f) { Air.windChill(it.known("temperature")!!, it.known("wind")!!) }
        near("back", 954.6f, Air.pressureAt(Air.altitude(954.6f, 1021f)!!, 1021f))
        for (none in listOf(Float.NaN, Float.POSITIVE_INFINITY)) {
            assertEquals(listOf(null, null, null, null), listOf(Air.altitude(none), Air.dewPoint(none, 50f), Air.heatIndex(30f, none), Air.windChill(none, 5f)))
        }
    }

    @Test
    fun howSomethingLies() {
        val file = cases("motion")
        for (one in file.all("tilt")) {
            val tilt = Orientation.tiltOf(one.three("gravity"))
            near(one, one.known("pitch"), tilt?.pitch, 0.0051f)
            near(one, one.known("roll"), tilt?.roll, 0.0051f)
            if ("off_level" in one) near(one, one.known("off_level"), Orientation.offLevel(tilt!!), 0.0051f)
        }
        for (one in file.all("heading")) {
            val given = Orientation.heading(one.three("gravity"), one.three("field"))
            val wanted = one.known("gives")
            if (wanted == null) assertEquals("$one", null, given) else near(one, 0f, Orientation.turn(wanted, given!!), 0.01f)
        }
        for (one in file.all("points")) {
            for (count in listOf(4, 8, 16)) assertEquals("$one", one.int("of_$count"), Orientation.pointOf(one.known("degrees")!!, count))
        }
        for (one in file.all("turn")) near(one, one.known("gives"), Orientation.turn(one.known("from")!!, one.known("to")!!))
        val gone = file.all("gone_by")
        assertTrue(gone.isNotEmpty())
        for (one in gone) assertEquals("$one", one.int("gives"), Marquees.goneBy(one.getValue("after").jsonPrimitive.long, one.int("words"), one.int("gap"), one.int("each")))
        assertEquals("0.0", "${Orientation.around(-360f)}")
        assertEquals(0f, Orientation.around(-1e-9f), 0f)
    }

    @Test
    fun placesAndClocks() {
        for (one in cases("places").all("written")) {
            val degrees = one.getValue("degrees").jsonPrimitive.double
            for (form in PlaceForm.entries) assertEquals("$one", one.text(form.name.lowercase()), Places.textOf(degrees, form))
            assertEquals("$one", one.getValue("negative").jsonPrimitive.boolean, Places.partsOf(degrees, PlaceForm.Decimal).negative)
        }
        assertTrue(Places.isPlace(-90.0, 180.0))
        assertFalse(Places.isPlace(90.1, 0.0) || Places.isPlace(0.0, -180.1) || Places.isPlace(Double.NaN, 0.0))
        assertEquals("", Places.textOf(Double.NaN, PlaceForm.Seconds))
        for (one in cases("clocks").all("hands")) {
            val time = checkNotNull(Clocks.parse(one.text("time"))) { "$one" }
            val hands = Clocks.handsOf(time)
            near(one, one.known("hour"), hands.hour, 0.0051f)
            near(one, one.known("minute"), hands.minute, 0.0051f)
            near(one, one.known("second"), hands.second.takeIf { time.second != null }, 0.0051f)
            assertEquals("$one", one.int("of_twelve"), Clocks.hourOfTwelve(time.hour))
        }
        for (text in cases("clocks").texts("invalid")) assertEquals(text, null, Clocks.parse(text))
    }
}
