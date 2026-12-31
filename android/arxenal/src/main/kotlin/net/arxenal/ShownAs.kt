package net.arxenal

import java.math.BigInteger
import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.min
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.jsonObject

/**
 * What an app may ask for when it wants a control on another device to look like one of the kit's components, several of them to be one, or a value of a type to be entered: `shown_as.json` of the catalogue, and what comes of
 * asking. An app that draws such controls holds to it, so that every device draws the same things alike. It is all or plain: whatever doesn't fit is drawn as the plain controls that it is.
 */
public object ShownAs {
    /** The file, as the catalogue has it. */
    public val table: JsonObject by lazy { Json.parseToJsonElement(SHOWN_AS).jsonObject }

    /** The catalogue that this kit has, for a device to say. */
    public val version: Int get() = ArxCatalogue.VERSION

    // Letters of a word, such as the name of a card
    private const val MOST_LETTERS = 32

    // Which numbers of two ranges have to be the same where one is on the way of the other
    private val OF_A_WAY = listOf("min", "max", "step", "steps", "scale", "unit")

    private val JsonElement?.of: JsonObject get() = this as? JsonObject ?: JsonObject(emptyMap())
    private val JsonElement?.list: List<JsonElement> get() = (this as? JsonArray).orEmpty()
    private val JsonElement?.text: String? get() = (this as? JsonPrimitive)?.takeIf { it.isString }?.content
    private val JsonElement?.number: Double? get() = (this as? JsonPrimitive)?.takeUnless { it.isString }?.doubleOrNull
    private val JsonElement?.flag: Boolean? get() = (this as? JsonPrimitive)?.takeUnless { it.isString }?.booleanOrNull

    private fun since(what: JsonElement?): Double = what.of["since"].number ?: Double.POSITIVE_INFINITY

    // Numbers are the same whatever they look like
    private fun same(one: JsonElement?, other: JsonElement?): Boolean = one == other || one.number.let { it != null && it == other.number }

    // --- One control

    private fun fits(option: JsonObject, value: JsonElement): Boolean {
        if (option["type"].text == "bool") return value.flag != null
        val word = value.text ?: return false
        return word.codePointCount(0, word.length) in 1..MOST_LETTERS && (option["type"].text == "word" || value in option["type"].list)
    }

    // Of what was asked for, what the component has as a look, and the device knows
    private fun known(asked: JsonObject, options: JsonObject, version: Double): JsonObject {
        val found = asked.filter { (name, value) -> name in options && since(options[name]) <= version && fits(options[name].of, value) }
        return JsonObject(if (asked["face_up"].flag == false) found - "card" else found) // Which one it is nobody says, also if the app did
    }

    /**
     * What a device is told of a control for which an app asked to be shown as a component.
     *
     * @param control its `kind`, what was asked for as `shown_as`, and of a list its `items`, what was asked for each, and `total`. Of a choice how many `options` it has, and which is
     * `selected`, null if none is or nobody knows it. One with more options than the component takes, or without any, is plain, and so is one of which none is chosen where the component can't show that.
     * Whether the names fit only the device knows: `fits()` of [ArxSegmentedOptions] and the others.
     * @param device the version of the catalogue that it has as `arxenal`, and the `components` that it draws, by name.
     * @return `shown_as`, null if it shows the plain kind, and of a list its `items` and how many can be shown `at_once`.
     */
    public fun ofControl(control: JsonObject, device: JsonObject): JsonObject {
        val asked = control["shown_as"].of
        val items = control["items"].list
        val name = asked["component"].text.orEmpty()
        val isList = control["kind"].text == "list"
        val version = device["arxenal"].number ?: 0.0
        val plain = JsonObject(mapOf("shown_as" to JsonNull) + if (isList) mapOf("items" to JsonArray(items.map { JsonNull })) else emptyMap())
        val one = table["components"].of[name] as? JsonObject ?: return plain
        val drawn = device["components"].of[name] ?: return plain
        if (one["kind"] != control["kind"]) return plain
        val most = one["most"].number ?: 0.0
        val room = min(drawn.of["items"].number ?: most, most)
        val total = control["total"].number ?: items.size.toDouble()
        if (isList && one["window"].flag != true && total > room) return plain
        if (one["kind"].text == "choice") {
            val options = control["options"].number
            if (options != null && !(options > 0 && options <= room) || control["selected"] == JsonNull && since(one["none"]) > version) return plain
        }
        val shown = "shown_as" to JsonObject(mapOf("component" to JsonPrimitive(name)) + known(asked, one["options"].of, version))
        if (!isList) return JsonObject(mapOf(shown))
        val looks = items.map { each -> known(each.of, one["item"].of, version).ifEmpty { null } ?: JsonNull }
        return JsonObject(mapOf(shown, "items" to JsonArray(looks), "at_once" to JsonPrimitive(min(total, room).toInt())))
    }

    // --- Several that are one

    // Whether steps so large go in there a whole number of times
    private fun goesIn(ends: Double, each: Double): Boolean {
        val times = if (each > 0) ends / each else 0.0
        return times >= 1 - 1e-6 && abs(times - floor(times + 0.5)) < 1e-6
    }

    /**
     * Whether a component can draw this range as that part, without writing a number that isn't so.
     *
     * @param way what the range says of itself: `min`, `max`, `step` or `steps`, `scale`, `unit`, and `has_says` if the app has words of its own for it.
     * @param part its name, such as `attack`.
     * @param component the name of the component.
     * @param others the ways of the other parts by their names, as one may have to be the same as another.
     * @param version the catalogue that the device has.
     */
    public fun fits(way: JsonObject, part: String, component: String, others: Map<String, JsonObject> = emptyMap(), version: Int = this.version): Boolean {
        val one = table["together"].of[component].of["parts"].of[part] as? JsonObject ?: return false
        return fits(way, one, others, version.toDouble())
    }

    private fun fits(way: JsonObject, part: JsonObject, others: Map<String, JsonObject>, version: Double): Boolean {
        val takesWords = since(part["says"]) <= version
        val other = part["same_as"].text?.let(others::get)
        if (other != null && OF_A_WAY.any { !same(way[it], other[it]) }) return false
        if (way["has_says"].flag == true) return takesWords // It is a place then, whatever its ends are
        val ends = part["ends"] ?: return "steps" !in way || takesWords // With a scale it is a place, and the device makes its words of the value and the unit
        if ("steps" in way || ends.list.none { same(it.list[0], way["min"]) && same(it.list[1], way["max"]) }) return false
        val unit = way["unit"].text.orEmpty()
        if (unit != (part["unit"].text ?: unit)) return false
        return part["takes_step"].flag == true || goesIn(part["step"].number ?: 0.0, way["step"].number ?: 1.0)
    }

    // Each of these is a part of it, of the right kind and once, none is missing that has to be there, all are in one section, and each range is one that it can draw. One alone isn't several
    private fun isWhole(one: JsonObject, its: List<JsonObject>, version: Double): Boolean {
        val parts = one["parts"].of
        val said = its.mapNotNull { it["part"].text }
        if (its.size < 2 || said.size != its.size || said.distinct().size != said.size || its.map { it["group"] ?: JsonNull }.distinct().size != 1) return false
        if (said.zip(its).any { (name, control) -> parts[name].of["kind"].text.let { it == null || it != control["kind"].text } || since(parts[name]) > version }) return false
        val ways = said.zip(its).mapNotNull { (name, control) -> (control["way"] as? JsonObject)?.let { name to it } }.toMap()
        if (ways.any { (name, way) -> !fits(way, parts[name].of, ways, version) }) return false
        return parts.all { (name, part) -> part.of["optional"].flag == true || name in said }
    }

    /**
     * What a device is told of a page on which several controls are one thing. Of one that it isn't told of it has the controls, as ever.
     *
     * @param page `together`, each with its `id` and what it asks for as `shown_as`, and the `controls`, each with its `id` and `kind`, and with `together`, `part`, `way`, `group` and `can_change` where it has them.
     * @param device as for [ofControl].
     * @return `together` with those that the device draws, and the `controls`. One that nobody can change now is `dim`.
     */
    public fun ofPage(page: JsonObject, device: JsonObject): JsonObject {
        val controls = page["controls"].list.map { it.of }
        val version = device["arxenal"].number ?: 0.0
        val told = controls.map { one -> mapOf("id" to (one["id"] ?: JsonNull)) + if (one["can_change"].flag == false) mapOf("dim" to JsonPrimitive(true)) else emptyMap() }.toMutableList()
        val found = page["together"].list.mapNotNull { whole ->
            val asked = whole.of["shown_as"].of
            val name = asked["component"].text.orEmpty()
            val id = whole.of["id"] ?: JsonNull
            val its = controls.indices.filter { controls[it]["together"] == id }
            val one = table["together"].of[name] as? JsonObject
            if (one == null || name !in device["components"].of || !isWhole(one, its.map(controls::get), version)) return@mapNotNull null
            for (at in its) told[at] = told[at] + mapOf("together" to id, "part" to controls[at].getValue("part"))
            JsonObject(mapOf("id" to id, "shown_as" to JsonObject(mapOf("component" to JsonPrimitive(name)) + known(asked, one["options"].of, version))))
        }
        return JsonObject(mapOf("together" to JsonArray(found), "controls" to JsonArray(told.map(::JsonObject))))
    }

    // --- A value that has a type. It is a text, always: on the wire, in the state, and in what somebody enters

    /** A length of time as it goes over the wire: `1:30:00`. The kit's own field has seconds, so who sends them writes them with this. */
    public fun lengthText(seconds: Int): String {
        require(seconds >= 0) { "$seconds seconds are no length of time" }
        fun two(number: Int) = number.toString().padStart(2, '0')
        return "${seconds / 3600}:${two(seconds / 60 % 60)}:${two(seconds % 60)}"
    }

    /** The seconds of a length of time that is written like that, for an [ArxDurationField]. Null if it isn't, or if there are more than an `Int` can have. */
    public fun secondsOf(text: String): Int? {
        if (!LENGTH.matches(text)) return null
        val (hours, minutes, seconds) = text.split(':').map { it.toLongOrNull() ?: return null }
        return (hours.takeIf { it <= Int.MAX_VALUE }?.let { it * 3600 + minutes * 60 + seconds } ?: return null).takeIf { it <= Int.MAX_VALUE }?.toInt()
    }

    // Those of the table that have this type
    private fun ofType(field: JsonObject): Map<String, JsonObject> = table["typed"].of.mapValues { it.value.of }.filterValues { it["type"] == field["type"] }

    // Whether it is written as a value of this type. Letters are code points
    private fun isWritten(one: JsonObject, value: JsonElement?, form: String? = one["form"].text): Boolean {
        val text = value.text ?: return false
        if (text.isEmpty()) return one["empty"].flag == true
        val count = text.codePointCount(0, text.length)
        return Regex(form.orEmpty()).matches(text) && count <= (one["most_letters"].number ?: Double.MAX_VALUE)
    }

    // Numbers by how large they are, also those of a time and of a length of time, and dates as they are written
    private fun compare(one: String, other: String): Int {
        fun numbers(text: String): List<BigInteger>? = text.split(':').takeIf { all -> all.all { part -> part.isNotEmpty() && part.all { it in '0'..'9' } } }?.map(String::toBigInteger)
        val a = numbers(one) ?: return one.compareTo(other)
        val b = numbers(other) ?: return one.compareTo(other)
        return a.zip(b).map { (x, y) -> x.compareTo(y) }.firstOrNull { it != 0 } ?: a.size.compareTo(b.size)
    }

    // Whether it goes by this word with what the field says of it, on a device of that round
    private fun takes(take: JsonObject, limit: JsonElement, version: Double): Boolean {
        if (since(take) > version) return false
        val some = take["type"] as? JsonArray ?: return true
        fun has(all: List<JsonElement>) = all.any { same(it, limit) }
        return has(some) || since(take["more"]) <= version && has(take["more"].of["type"].list)
    }

    // Of bytes there are always as many as the field says, or as its value has. Without either nobody knows how many to draw
    private fun hasAsMany(one: JsonObject, asked: Map<String, JsonElement>, value: String): Boolean {
        if (one["type"].text != "bytes") return true
        val has = (value.length / 2).toDouble()
        val said = asked["bytes"].number
        return (has > 0 || (said ?: 0.0) > 0) && (has == 0.0 || has == (said ?: has))
    }

    // Whether the component can show what this field has, and lets nobody enter what the field says won't do
    private fun canBe(one: JsonObject, field: JsonObject, version: Double): Boolean {
        // A private one says only that there is one, and no other component can show that
        if ((one["only_if"].text == "private") != (field["private"].flag == true)) return false
        val limits = if (one["edits"].flag == true) field["limits"].of else emptyMap() // One that only shows it goes by none
        val asked = limits + if (field["alpha"].flag == true) mapOf("alpha" to JsonPrimitive(true)) else emptyMap()
        for ((word, limit) in asked) {
            if (!takes(one["takes"].of[word].of, limit, version)) return false
        }
        // Whether it has a way to show it at all: a value, that there is none, or that nobody knows it
        val isThere = when (field["value"].text) {
            null -> (field["value"] ?: JsonNull) == JsonNull && since(one["unknown"]) <= version
            "" -> one["empty"].flag == true && since(one["takes"].of["empty"] ?: one) <= version
            else -> true
        }
        val value = field["value"].text.orEmpty()
        val ends = listOf("first", "last", "min", "max").mapNotNull(asked::get)
        val formOfEnds = one["ends"].text ?: one["form"].text
        if (ends.any { !isWritten(one, it, formOfEnds) } || !isThere && (field["mark"] ?: JsonNull) == JsonNull || value.isNotEmpty() && !isWritten(one, field["value"])) return false
        if (one["begins_with_one"].flag == true && !isWhatItShows(one, field, asked)) return false
        if (!hasAsMany(one, asked, value)) return false
        if (field["type"].text == "prefix" && value.isNotEmpty() && value.toInt() > if (asked["version"].number == 6.0) 128 else 32) return false
        val all = ends.mapNotNull { it.text } + listOf(value).filter(String::isNotEmpty)
        val step = asked["step"].number ?: 1.0
        if (field["type"].text == "duration" && all.any { (secondsOf(it) ?: return false) % step != 0.0 }) return false // It would be shown without its seconds
        if (field["type"].text == "time" && one["edits"].flag == true) {
            // Its seconds would go, or some would come
            val hasSeconds = value.count { it == ':' } == 2
            if (value.isNotEmpty() && "step" in asked && hasSeconds != (step < 60)) return false
            // A night, which isn't a time of one day: nothing would do
            fun end(name: String) = asked[name].text?.let { if (it.count { one -> one == ':' } == 2) it else "$it:00" }
            val (from, until) = end("first") to end("last")
            if (from != null && until != null && compare(until, from) < 0) return false
        }
        val (least, most) = one["least"].text to one["most"].text
        return all.all { (least == null || compare(least, it) <= 0) && (most == null || compare(it, most) <= 0) }
    }

    // A picker always shows something. Where there has to be a value and there is none it would be one of its own, and beyond an end the nearest that will do
    private fun isWhatItShows(one: JsonObject, field: JsonObject, asked: Map<String, JsonElement>): Boolean {
        val value = field["value"].text ?: return true
        if (value.isEmpty()) return asked["empty"].flag == true
        if (one["type"].text != "date") return true
        val first = asked["first"].text ?: one["without_first"].text ?: value
        val last = asked["last"].text ?: one["without_last"].text ?: value
        return value in first..last
    }

    // Whether rows of numbers have all of the value. A time with seconds needs one for them: none opens that would lose them
    private fun hasRows(one: JsonObject, field: JsonObject): Boolean {
        val rows = one["rows"].text ?: return false
        val withSeconds = field["type"].text == "time" && field["value"].text.orEmpty().count { it == ':' } == 2
        return !withSeconds || "second" in table["together"].of[rows].of["parts"].of
    }

    /**
     * What a device is told of a field: something that has one value of a type, such as an address or a day.
     *
     * @param field its `type` and its `value`, a text whatever the type is, and where it has them `alpha`, `limits` (`first`, `last`, `min`, `max` in the form of the value, `step`, `kind`, `empty`, `version`, `bytes`, `max_length`), `says`, which are the app's
     * words, `enabled`, and what was asked for as `shown_as`. With `private` its value never goes to a device, also if the app said it: only that there is one, and its `mark`.
     * @param device as for [ofControl], and the types that it `enters`, by their names.
     * @return `row`, the words in a plain row, null if there are none. `enter`, how somebody changes it there: `whole`, in `rows` of numbers, or null for not at all. `field`, its value and limits if the device takes or draws it. And `shown_as`.
     */
    public fun ofField(field: JsonObject, device: JsonObject): JsonObject {
        // An app that says it all the same is wrong, and nobody hears of it. That there is none may be known
        if (field["private"].flag == true && "value" in field && field["value"].text != "") return ofField(JsonObject(field - "value"), device)
        val those = ofType(field)
        val says = field["says"]?.takeUnless { it == JsonNull }
        // The value could be a secret for all that anybody here knows
        if (those.isEmpty()) return JsonObject(mapOf("row" to (says ?: JsonNull), "enter" to JsonNull, "field" to JsonNull, "shown_as" to JsonNull))
        val can = field["enabled"].flag != false
        val version = device["arxenal"].number ?: 0.0
        val whole = can && field["type"] in device["enters"].list
        val asked = field["shown_as"].of
        val name = asked["component"].text.orEmpty()
        val one = those[name]?.takeIf { name in device["components"].of && since(it) <= version && it[if (whole) "edits" else "shows"].flag == true && canBe(it, field, version) }
        val enter = if (whole) "whole" else if (can && field["private"].flag != true && those.values.any { hasRows(it, field) }) "rows" else null
        return JsonObject(
            mapOf(
                "row" to (says ?: field["value"]?.takeIf { it.text?.isNotEmpty() == true } ?: JsonNull),
                "enter" to (enter?.let(::JsonPrimitive) ?: JsonNull),
                "field" to if (whole || one != null) JsonObject(field.filterKeys { it in OF_A_FIELD }) else JsonNull,
                "shown_as" to if (one != null) JsonObject(mapOf("component" to JsonPrimitive(name)) + known(asked, one["options"].of, version)) else JsonNull,
            ),
        )
    }

    /**
     * What an engine makes of what somebody entered, before the app looks at it. Whether it is a value at all the component said, and says again to who asks it: [FieldState.whyNot].
     *
     * @param field as for [ofField]. With a `draft` it is in a form, which shows that and not what is so. `live`: each step of a turn is sent, for the view that it was seen in.
     * @param entered what was `typed`, and the value that it was begun `from`, which for a `private` one is its `mark`. `unchecked`: by a device that sends whatever was typed.
     * @param takes the value that the component makes of it, or null if it won't do.
     * @return null: it never leaves the device. Else `refused` with a reason, `so_already`, or `set` with the `value` and what it was `from`, `into` the `form` if there is one.
     */
    public fun entered(field: JsonObject, entered: JsonObject, takes: String?): JsonObject? {
        fun refused(why: String) = JsonObject(mapOf("refused" to JsonPrimitive(why)))
        val those = ofType(field)
        if (those.isEmpty()) return refused("op.unsupported")
        val value = if (entered["unchecked"].flag == true) {
            val typed = entered["typed"]
            val isNothing = typed.text.orEmpty().isEmpty() && field["limits"].of["empty"].flag != true
            if (takes == null || isNothing || those.values.any { !isWritten(it, typed) }) return refused("op.bad_args")
            typed.text
        } else {
            takes
        }
        val to = JsonPrimitive(value ?: return null)
        if (field["live"].flag == true) return JsonObject(mapOf("set" to JsonObject(mapOf("value" to to))))
        val here = field["draft"] ?: field["value"] ?: JsonNull
        // The mark stands for the value, which nobody has here. So nobody can tell whether it is so already
        val isHidden = field["private"].flag == true && here == JsonNull
        val isNow = if (isHidden) field["mark"] ?: JsonNull else here
        if (!isHidden && to == isNow) return JsonObject(mapOf("so_already" to JsonPrimitive(true)))
        val from = entered["from"] ?: JsonNull
        if (from != isNow) return refused("op.value_changed")
        return JsonObject(mapOf("set" to JsonObject(mapOf("value" to to, "from" to from))) + if ("draft" in field) mapOf("into" to JsonPrimitive("form")) else emptyMap())
    }

    private val LENGTH = Regex("(0|[1-9][0-9]*):[0-5][0-9]:[0-5][0-9]")
    private val OF_A_FIELD = setOf("type", "value", "alpha", "private", "mark", "limits")
}
