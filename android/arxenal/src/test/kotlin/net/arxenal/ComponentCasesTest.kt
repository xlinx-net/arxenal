package net.arxenal

import net.arxenal.math.Colour
import net.arxenal.math.Letters
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.float
import kotlinx.serialization.json.int
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import org.junit.Assert.assertEquals
import org.junit.Test

/** The files in `cases/` about one component each, on the classes that hold the state, with a dial. */
class ComponentCasesTest {
    // One of them on a stage, with another control after it so that the dial has somewhere else to go
    private class Made(private val name: String, private val options: JsonObject) {
        val stage = Stage()
        val told = mutableListOf<Event>()
        val one: ComponentState<*>

        init {
            val data = JsonObject(mapOf("component" to JsonPrimitive(name)) + options)
            one = Blueprint.of(data).on(stage, null, told::add) as ComponentState<*>
            Blueprint.of(buildJsonObject {
                put("component", "button")
                put("label", "Next")
            }).on(stage, null) {}
        }

        // The app says what is in it, as each composition does
        @Suppress("UNCHECKED_CAST")
        fun say(value: String) {
            if (name in NUMBERS && value.toIntOrNull() == null) return (one as FieldState<*, *>).holdValue(value) // No app can say this as an option here
            val said = if (name in NUMBERS) JsonPrimitive(value.toInt()) else JsonPrimitive(value)
            val data = JsonObject(mapOf("component" to JsonPrimitive(name)) + options + ("value" to said))
            val other = Blueprint.of(data).on(Stage(), null, told::add) as ComponentState<*>
            (one as ComponentState<Any>).take(other.options)
        }

        fun set(text: String): Boolean = when (one) {
            is DaysState<*> -> one.setValue(text)
            is ArxGradientFieldState -> one.setValue(text)
            is ArxTimeFieldState -> one.setValue(text)
            is ArxDurationFieldState -> if (':' in text || text.toIntOrNull() == null) one.whyNot(text) == null && one.put(text) else one.setValue(text.toInt())
            is ArxIpv4FieldState -> one.setValue(text)
            is ArxIpv6FieldState -> one.setValue(text)
            is ArxPrefixFieldState -> one.setText(text)
            is ArxMaskFieldState -> one.setValue(text)
            is ArxCidrFieldState -> one.setValue(text)
            is ArxPortFieldState -> one.setText(text)
            is ArxNoteFieldState -> one.whyNot(text) == null && one.put(text)
            is ArxMacFieldState -> one.setValue(text)
            is ArxColorFieldState -> one.setValue(text)
            is ArxCodeFieldState -> one.setValue(text)
            is ArxHexFieldState -> one.setValue(text)
            is LetterFieldState<*> -> one.setValue(text)
            is ArxChannelsState -> one.setValue(text)
            is ArxColorWellState -> one.setValue(text)
            is ArxSwatchesState -> one.choose(text)
            is ArxAlphaSliderState -> (one.whyNot(text) == null).also { if (it) one.setValue(text.removeSuffix("%").toInt()) }
            is ArxColorPickerState -> (Colour.parse(text) != null).also { if (it) one.setRgba(Colour.parse(text)!!.first) }
            else -> error("$one")
        }

        fun whyNot(text: String): Reason? = when (one) {
            is FieldState<*, *> -> one.whyNot(text)
            is ArxChannelsState -> one.whyNot(text)
            is ArxColorWellState -> one.whyNot(text)
            is ArxSwatchesState -> one.whyNot(text)
            is ArxAlphaSliderState -> one.whyNot(text)
            else -> null
        }

        val value: String
            get() = when (one) {
                is ArxCodeFieldState -> one.value
                is ArxDurationFieldState -> one.value.text.orEmpty()
                is ArxNoteFieldState -> one.value.text.orEmpty()
                is FieldState<*, *> -> one.text
                is ArxChannelsState -> one.value
                is ArxColorWellState -> one.value
                is ArxSwatchesState -> one.value
                is ArxAlphaSliderState -> "${one.value}"
                is ArxColorPickerState -> Colour.rgbaText(one.rgba)
                else -> error("$one")
            }

        val shown: String
            get() = when (one) {
                is ArxPrefixFieldState -> "/${one.value.number}"
                is ArxDurationFieldState -> one.text
                is ArxNoteFieldState -> one.text
                is ArxAlphaSliderState -> "${one.value}%"
                is ArxCodeFieldState, is ArxSecretFieldState -> stage.registry.list().first().label
                else -> value
            }

        // What an app keeps of it
        val has: String get() = if (one is ArxCodeFieldState) one.entered else value

        fun dial(steps: List<JsonObject>) {
            stage.turnTo(one)
            for (step in steps) step["turn"]?.jsonPrimitive?.int?.let { stage.turn(it) } ?: stage.press()
        }
    }

    // What README.md calls "what follows from a value"
    private fun says(name: String, options: JsonObject, one: JsonObject): Map<String, Pair<JsonElement, Any?>> {
        val made = Made(name, if (name == "search_field") JsonObject(emptyMap()) else options)
        val it = made.one
        when {
            it is ArxSignalState -> one["dbm"]?.let { dbm -> it.setDbm(dbm.jsonPrimitive.int) } ?: it.setShare(one.getValue("share").jsonPrimitive.float)
            "use" in one || it is ArxKeyboardState || it is ArxSearchFieldState -> Unit
            "start" in one -> {
                made.set(one.text("start"))
                made.dial(one.records("steps"))
            }
            else -> assertEquals("$name $one", true, made.set(one.text("value")))
        }
        return (one - setOf("dbm", "share", "use", "start", "steps", "keys")).mapValues { (what, wanted) ->
            wanted to when {
                what == "value" -> if ("start" in one || "use" in one) made.value else one.text("value")
                what == "done" -> made.told.filter { event -> event.option == "on_done" }.map { event -> event.args.single() }.let(::JsonArray)
                what == "ranges" -> null
                it is ArxSignalState -> it.bars
                it is ArxPrefixFieldState -> it.note
                it is ArxNoteFieldState -> if (what == "text") it.text else it.note
                it is ArxDateRangeState -> it.days
                it is ArxPortFieldState -> it.note
                it is ArxHostFieldState -> it.kind.name.lowercase()
                it is ArxMacFieldState -> if (what == "is_local") it.isLocal else it.isMulticast
                it is ArxChannelsState -> JsonArray((0 until it.stops).map { track -> JsonPrimitive(it.channel(track)) })
                it is ArxCidrFieldState -> when (what) {
                    "network" -> it.network
                    "first_host" -> it.firstHost
                    "last_host" -> it.lastHost
                    "broadcast" -> it.broadcast
                    "hosts" -> it.hosts
                    else -> it.prefix
                }
                else -> null
            }
        }
    }

    // The cases of a file, and those with other options besides the ones of the file
    private fun parts(file: JsonObject): List<JsonObject> {
        val own = file["options"]?.jsonObject.orEmpty()
        return listOf(file) + file.some("with").map { JsonObject(it + ("options" to JsonObject(own + it.getValue("options").jsonObject))) }
    }

    private fun check(tally: Tally, name: String, some: JsonObject) {
        val options = some["options"]?.jsonObject ?: JsonObject(emptyMap())
        val called = if (name == "color_picker" || name == "swatches" || options.isEmpty()) name else "$name $options"
        for (text in some["valid"]?.jsonArray.orEmpty().map { it.jsonPrimitive.content }) {
            val made = Made(name, options)
            tally.check("$called takes \"$text\"", true to null, made.set(text) to made.whyNot(text))
        }
        for (one in some.some("invalid")) {
            val made = Made(name, options)
            val before = made.value
            val text = one.text("value")
            tally.check("$called refuses \"$text\"", Triple(false, one.text("why"), before), Triple(made.set(text), made.whyNot(text)?.id, made.value))
        }
        for (one in some.some("shown")) {
            val made = Made(name, options)
            made.set(one.text("value"))
            tally.check("$called shows \"${one.text("value")}\"", one.text("shows"), made.shown)
        }
        for (one in some.some("dial")) {
            val made = Made(name, options)
            if (made.one is FieldState<*, *>) made.say(one.text("start")) else made.set(one.text("start"))
            made.dial(one.records("steps"))
            tally.check("$called by dial $one", one.text("value"), made.value)
        }
        for (one in some.some("holds")) {
            val made = Made(name, options)
            made.say(one.text("before"))
            made.say(one.text("value"))
            val field = made.one as FieldState<*, *>
            tally.check("$called holds $one", one.text("has") to one["why"]?.jsonPrimitive?.content, made.has to field.whyNot()?.id)
            // The same if it starts with that
            if (one.text("has") == one.text("before")) continue
            val start = Made(name, JsonObject(options + ("value" to if (name in NUMBERS) JsonPrimitive(one.text("value").toIntOrNull() ?: continue) else one.getValue("value"))))
            tally.check("$called starts with $one", one.text("has") to one["why"]?.jsonPrimitive?.content, start.has to (start.one as FieldState<*, *>).whyNot()?.id)
        }
        for (one in some.some("asides")) {
            val made = Made(name, JsonObject(options + one["options"]?.jsonObject.orEmpty()))
            made.say(one.text("value"))
            one["on"]?.jsonPrimitive?.int?.let { made.stage.turnTo(made.one, it) }
            tally.check("$called says beside it $one", one.text("words"), (made.one as FieldState<*, *>).across)
        }
    }

    @Test
    fun everythingTypedAndPastedDoesWhatItShould() {
        val tally = Tally("typing cases")
        for (name in Catalogue.cases - Catalogue.missing.keys) {
            val file = Catalogue.read("cases/$name.json")
            for (some in parts(file)) {
                val options = some["options"]?.jsonObject ?: JsonObject(emptyMap())
                for (one in some.some("typing")) {
                    val made = Made(name, JsonObject(options + ("on_done" to JsonPrimitive(true)).takeIf { "done" in one }.let(::listOfNotNull)))
                    made.say(one.text("start"))
                    val stage = made.stage
                    val field = made.one as FieldState<*, *>
                    stage.focus(field, one.getValue("at").jsonPrimitive.int, true)
                    for (key in one.records("keys")) {
                        key["type"]?.let { text -> Letters.all(text.jsonPrimitive.content).forEach { stage.type(it) } }
                        key["backspace"]?.let { times -> repeat(times.jsonPrimitive.int) { stage.erase() } }
                        key["paste"]?.let { stage.paste(it.jsonPrimitive.content) }
                    }
                    val wanted = listOf(one.text("value"), one.text("on"), one["done"]?.toString(), one["why"]?.jsonPrimitive?.content, true)
                    val done = made.told.filter { it.option == "on_done" }.map { it.args.single() }
                    val given = listOf(made.has, "${stage.focusedStop}", if ("done" in one) JsonArray(done).toString() else null, field.refused?.id, stage.held)
                    tally.check("$name $options $one", wanted, given)
                }
            }
        }
        tally.done()
    }

    @Test
    fun rowsOfNetworksAreWhatTheyShouldBe() {
        val tally = Tally("network rows")
        for (one in Catalogue.read("cases/network_row.json").records("says")) {
            val made = Made("network_row", one.getValue("options").jsonObject)
            val row = made.one as ArxNetworkRowState
            val offered = made.stage.registry.list().find { it.id == row.id }?.let(::offer) ?: JsonNull
            val given = listOf(row.bars, row.inUse, row.stops, offered)
            val wanted = listOf(one.text("bars").toInt(), one.text("in_use").toBoolean(), one.text("stops").toInt(), one.getValue("offers"))
            tally.check("$one", wanted, given)
        }
        tally.done()
    }

    @Test
    fun everyCaseOfAComponent() {
        val tally = Tally("component cases")
        val done = setOf("stage", "ids", "reasons", "colour", "letters", "keyboard", "search_field", "words", "network_row", "dates", "series", "units", "gradients", "qr", "measures", "air", "motion", "places", "clocks", "none", "unseen_field")
        for (name in Catalogue.cases - done - Catalogue.missing.keys) {
            val file = Catalogue.read("cases/$name.json")
            for (each in parts(file)) {
                check(tally, name, each)
                val options = each["options"]?.jsonObject ?: JsonObject(emptyMap())
                for (one in each.some("says")) {
                    if (name == "color_picker") {
                        val made = Made(name, options)
                        made.set(one.text("value"))
                        val ranges = made.stage.registry.list().filter { it.kind == Kind.Range }.map { Triple(it.id, it.value.toInt(), it.max.toInt()) }
                        tally.check("$name $one", one.records("ranges").map { Triple(it.text("id"), it.text("value").toInt(), it.text("max").toInt()) }, ranges)
                    } else if ("use" !in one) {
                        val more = if (name == "port_field") JsonObject(mapOf("names" to JsonPrimitive(true))) else options
                        val callback = if ("done" in one) mapOf("on_done" to JsonPrimitive(true)) else emptyMap()
                        for ((what, pair) in says(name, JsonObject(more + callback), one)) {
                            val (wanted, given) = pair
                            val as0 = if (given is JsonElement) wanted.toString() to given.toString() else wanted.jsonPrimitive.contentOrNull to "$given"
                            tally.check("$name $one: $what", as0.first, as0.second)
                        }
                    }
                }
            }
        }
        // These are one after the other, on one of them
        val file = Catalogue.read("cases/swatches.json")
        val made = Made("swatches", file.getValue("options").jsonObject)
        val swatches = made.one as ArxSwatchesState
        for (one in file.records("says")) {
            swatches.use(one.text("use"))
            tally.check("swatches $one", one.text("value") to one.getValue("remembered").jsonArray.map { it.jsonPrimitive.content }, swatches.value to swatches.remembered)
        }
        search(tally)
        keyboard(tally)
        tally.done()
    }

    private fun search(tally: Tally) {
        val file = Catalogue.read("cases/search_field.json")
        for (one in file.records("says")) {
            val stage = Stage()
            val list = Blueprint.of(JsonObject(mapOf("component" to JsonPrimitive("list"), "title" to JsonPrimitive("Rooms"), "items" to file.getValue("items")))).on(stage, null) {}
            val field = Blueprint.of(buildJsonObject {
                put("component", "search_field")
                put("list", "rooms")
            }).on(stage, null) {} as ArxSearchFieldState
            field.setValue(one.text("value"))
            val shown = list.describe().single().items.map { JsonPrimitive(it.label) }
            tally.check("search_field $one", one.getValue("shows").toString(), JsonArray(shown).toString())
        }
    }

    private fun keyboard(tally: Tally) {
        val file = Catalogue.read("cases/keyboard.json")
        for (one in file.records("says")) {
            val made = Made("keyboard", buildJsonObject { put("on_key", true) })
            for (key in one.getValue("keys").jsonArray) made.stage.registry.operate("keyboard", Operation.Select(key.jsonPrimitive.content))
            tally.check("keyboard $one", one.getValue("typed").toString(), JsonArray(made.told.map { it.args.single() }).toString())
        }
        val shapes = mapOf(
            "round" to Metrics(ROUND, ROUND, round = true),
            "wide" to Metrics(ROUND, ROUND),
            "tiny" to Metrics(ROUND / 4, ROUND / 8),
        )
        for (layout in file.records("layouts")) {
            for ((shape, metrics) in shapes) {
                for ((page, rows) in layout.getValue(shape).jsonObject) {
                    val stage = Stage(metrics = metrics)
                    Blueprint.of(buildJsonObject {
                        put("component", "keyboard")
                        put("layout", layout.text("layout"))
                        put("page", page)
                    }).on(stage, null) {}
                    val wanted = rows.jsonArray.flatMap { it.jsonArray }.map { it.jsonPrimitive.content }
                    // One that is there twice has another id the second time
                    tally.check("keyboard ${layout.text("layout")} $shape $page", unique(wanted), stage.registry.list().single().items.map { it.id })
                }
            }
        }
    }

    // --- What each answers to others

    @Test
    fun everyOperationAnswersWhatItShould() {
        val tally = Tally("operations")
        for (one in Catalogue.built) {
            val name = one.text("name")
            for (affordance in one.records("operations")) {
                val tried = affordance.getValue("tried").jsonObject
                for ((op, answers) in affordance.getValue("takes").jsonObject) {
                    for ((what, wanted) in answers.jsonObject) {
                        val stage = Stage()
                        // What a popover is about
                        if (name == "popover") Blueprint.of(buildJsonObject {
                            put("component", "badge")
                            put("text", "One")
                        }).on(stage, null) {}
                        val made = Blueprint.of(affordance.getValue("entry").jsonObject).on(stage, null) {}
                        val id = affordance.text("of").replace("<id>", made.id).replace("<transport.id>", (made as? ArxNowPlayingState)?.transport?.id.orEmpty())
                        if (stage.registry.list().none { it.id == id }) {
                            tally.check("$name $id $op $what", listOf("isn't offered, but ${stage.registry.list().map { it.id }}"))
                            continue
                        }
                        val with = tried.getValue(op).jsonObject.getValue(what).jsonObject
                        with["from"]?.let { stage.registry.operate(id, Operation.Set(it.jsonPrimitive.float)) }
                        val key = if (with["key"]?.jsonPrimitive?.content == "now") mapOf("key" to JsonPrimitive(stage.registry.key)) else emptyMap()
                        val operation = JsonObject(with - "from" + ("op" to JsonPrimitive(op)) + key)
                        tally.check("$name $id $op $what $with", wanted.jsonPrimitive.content, stage.registry.operate(id, operation).word)
                    }
                }
            }
        }
        tally.done()
    }

    // --- Ids

    @Test
    fun idsComeAboutAsTheyShould() {
        val tally = Tally("ids")
        val file = Catalogue.read("cases/ids.json")
        for (one in file.records("from_label")) tally.check(one.text("label"), one.text("id"), idOf(one.text("label")))
        for (one in file.records("on_a_stage")) {
            val stage = Stage()
            one.records("options").forEach { Blueprint.of(it).on(stage, null) {} }
            tally.check(one.text("why"), one.getValue("ids").jsonArray.map { it.jsonPrimitive.content }, stage.inOrder(true).drop(1).map { it.id })
        }
        for (one in file.records("items")) {
            val wanted = one.getValue("ids").jsonArray.map { it.jsonPrimitive.content }
            for (component in listOf("list", "segmented", "menu", "radial")) {
                val stage = Stage()
                Blueprint.of(buildJsonObject {
                    put("component", component)
                    put(if (component == "segmented") "choices" else "items", one.getValue("items"))
                }).on(stage, null) {}
                val ids = stage.registry.list().first { it.kind == Kind.List || it.kind == Kind.Choice }.items.map { it.id }
                tally.check("$component $one", wanted, ids)
            }
        }
        for ((name, id) in file.getValue("fixed").jsonObject) {
            val component = Catalogue.built.find { it.text("name") == name } ?: continue
            // Without anything that would give it one
            val data = JsonObject(Catalogue.least(component).mapValues { (key, value) -> if (key == "label") JsonPrimitive("") else value })
            tally.check("$name without a label", id.jsonPrimitive.content, Blueprint.of(data).on(Stage(), null) {}.id)
        }
        for ((name, ends) in file.getValue("endings").jsonObject) {
            val component = Catalogue.built.find { it.text("name") == name } ?: continue
            // Those of a grid and the like are made of what is in it, as in the entry for the dial
            val entry = if (name in setOf("transport")) Catalogue.least(component) else component.getValue("dial").jsonObject.getValue("entry").jsonObject
            val made = Blueprint.of(entry).on(Stage(), null) {}
            tally.check("what $name adds", ends.jsonArray.map { it.jsonPrimitive.content }.toSet(), made.idEnds.toSet())
        }
        tally.done()
    }

    // --- Reasons, and parts

    @Test
    fun reasonsHaveTheWordsOfTheCatalogue() {
        val wanted = Catalogue.read("cases/reasons.json").records("reasons").associate { it.text("id") to it.text("words") }
        assertEquals(wanted, Reasons.english)
        assertEquals(wanted.keys, Reasons.resources.keys)
        // One of an app's own, without words
        assertEquals(Reason("odd", "Not valid"), Stage().because("odd"))
        assertEquals(Reason("odd", "Is odd"), Stage().because("odd", "Is odd"))
    }

    @Test
    fun fieldsHaveThePartsOfTheCatalogue() {
        for (one in Catalogue.built.filter { "parts" in it && it["parts"] != JsonNull }) {
            val name = one.text("name")
            for (parts in one.records("parts")) {
                if ("repeats" in parts) continue // One for each letter: the cases have what turning gives
                val given = parts["when"]?.jsonObject.orEmpty().mapValues { (_, value) ->
                    when (value) {
                        JsonPrimitive("IPv6") -> JsonPrimitive("2001:db8::1/64")
                        JsonPrimitive("IPv4") -> JsonPrimitive("10.0.0.1/8")
                        else -> value
                    }
                }
                // The octaves that it says are those of a B
                val value = if (name == "note_field") mapOf("value" to JsonPrimitive(71)) else emptyMap()
                val field = Made(name, JsonObject(given + value)).one as FieldState<*, *>
                val each = parts.records("each")
                assertEquals(name, each.size, field.stops)
                each.forEachIndexed { i, part ->
                    assertEquals("$name $given", part.text("label"), field.partLabel(i))
                    val word = Word.entries.first { it.id == part.text("word") }
                    val with = part["with"]?.jsonObject.orEmpty()
                    // What goes into it is a text, or another word
                    val into = word.values.map { value ->
                        with.getValue(value).let { it as? JsonPrimitive }?.content
                            ?: Word.entries.first { it.id == with.getValue(value).jsonObject.text("word") }.english
                    }
                    assertEquals("$name $given", word.inEnglish(into), field.partLabel(i))
                    if ("min" !in part) return@forEachIndexed
                    val amount = field.amountOf(i)!!
                    assertEquals("$name ${field.partLabel(i)}", part.text("min").toInt() to part.text("max").toInt(), amount.min to amount.max)
                    part["choices"]?.jsonArray?.let { assertEquals(it[amount.value].jsonPrimitive.content, amount.words) }
                }
            }
        }
    }

    private companion object {
        // Their values are numbers
        val NUMBERS = setOf("prefix_field", "port_field", "duration_field", "note_field")
        val ROUND = androidx.compose.ui.unit.Dp(466f)
    }
}

private val JsonElement.whole: Int? get() = jsonPrimitive.intOrNull
