package net.arxenal.a2ui

import kotlin.math.floor
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import net.arxenal.Verdict
import net.arxenal.idOf

/** What is told to the agent, once for as long as it is so. */
internal data class Fault(val code: String, val id: String, val values: Map<String, String>) {
    /** It is about one of these, or about something in it. */
    fun isAbout(names: Set<String>): Boolean = values["name"]?.let { name -> names.any { name == it || name.startsWith("$it.") } } == true
}

/** Does what a person did with something, and nothing if that isn't there any more. */
internal interface Hands {
    fun person(one: Shown, surface: A2uiSurface, does: () -> Unit)

    /** A callback of a component: it changes what it changes, and then tells what the agent wants to be told. */
    fun callback(one: Shown, surface: A2uiSurface, option: String, args: List<String>, action: JsonElement?): Call

    fun keep(one: Shown, surface: A2uiSurface, option: String, raw: JsonElement?, value: JsonElement)

    fun act(one: Shown, surface: A2uiSurface, action: JsonElement, more: Map<String, JsonElement> = emptyMap())
}

/** An option as the component takes it. [at]: where each record of a list was in what the agent said, as those that are none are left out. */
internal class Made(val value: JsonElement, val calls: Map<String, Call> = emptyMap(), val at: List<Int> = emptyList())

internal const val EXPRESSION_ERROR = "EXPRESSION_ERROR"
internal const val LIMIT_EXCEEDED = "LIMIT_EXCEEDED"

/** Puts together all that a surface shows, from its components and its data. It is made anew each time, so there is nothing else to get wrong. */
internal class Making(val surface: A2uiSurface, val says: Says, val hands: Hands) {
    val working = Working(surface, says)
    val shown = LinkedHashMap<String, Shown>()
    val lists = LinkedHashMap<String, Numbered>()
    val told = LinkedHashSet<Fault>()

    /** What is wrong as well, and the agent doesn't hear, as that goes by what a person typed. */
    val hushed = HashSet<Fault>()

    /** What goes by what a person typed, by the names that the agent is told, whether it is right now or not. */
    val byTyped = HashSet<String>()

    // Whether what is put together now is there at all goes by what a person typed
    private var isHushed = false
    private val over = mutableListOf<Entry>()
    private val limits: A2uiLimits get() = says.limits

    fun make(): List<Entry> {
        val root = build("root", Place.ROOT, 1)
        val alone = root.singleOrNull()?.takeIf { it.component in Tables.fillsTheScreen }
        val page = if (alone != null || root.isEmpty()) root else listOf(Entry("page", "page", children = root.singleOrNull()?.takeIf { it.component == Entry.COLUMN }?.children ?: root))
        return (page + over).mapNotNull(::pointed)
    }

    fun tell(trace: Trace, code: String, id: String, values: Map<String, String> = emptyMap()) {
        (if (trace.touched || isHushed) hushed else told) += Fault(code, id, values)
    }

    // Does it, and then the agent hears again of what is wrong
    private inline fun <T> hushing(does: () -> T): T {
        val before = isHushed
        try {
            return does()
        } finally {
            isHushed = before
        }
    }

    // Nothing of what was told from there on, nor of what comes
    private fun hush(from: Int) {
        isHushed = true
        val these = told.drop(from)
        told -= these.toSet()
        hushed += these
    }

    /** Does it, or tells the agent why not and gives nothing. */
    inline fun <T> attempt(trace: Trace, name: String, does: () -> T): T? = try {
        does()
    } catch (wrong: Wrong) {
        tell(trace, EXPRESSION_ERROR, "bound", mapOf("name" to name, "why" to says.error(wrong)))
        null
    }

    fun build(id: String, place: Place, depth: Int): List<Entry> {
        val said = surface.components[id] ?: return emptyList() // It may still come
        val key = if (place.ending.isEmpty()) id else "$id/${place.ending}"
        val none = Trace()
        when {
            depth > limits.depth -> tell(none, "RECURSION_LIMIT_EXCEEDED", "too_deep", mapOf("name" to id, "n" to "${limits.depth}"))
            key in shown -> tell(none, "INTEGRITY_ERROR", "twice", mapOf("name" to id))
            shown.size >= limits.drawn -> tell(none, LIMIT_EXCEEDED, "too_many_drawn", mapOf("n" to "${limits.drawn}"))
            else -> {
                val one = Shown(place, key, said).also { shown[key] = it }
                if (key in surface.closed) return emptyList()
                val (above, made) = (if (said.shape != null) arxenal(said.shape, one, depth) else basic(one, depth)).partition { Tables.components[it.component]?.isOver == true }
                over += above
                return made
            }
        }
        return emptyList()
    }

    /** What is in something: those that are named, or one for each thing in a list. */
    fun inside(raw: JsonElement?, place: Place, depth: Int, name: String): List<Entry> {
        if (raw !is JsonObject) return raw.all.flatMap { build(it.asText.orEmpty(), place, depth + 1) }
        val path = raw["path"].asText.orEmpty()
        val sight = working.sight(place)
        val found = attempt(sight.trace, name) { working.read(path, sight) }
        if (sight.trace.touched) byTyped += name
        if (found.isNothing) return emptyList()
        if (found !is JsonArray) {
            tell(sight.trace, EXPRESSION_ERROR, "bound_wrong", mapOf("name" to name, "what" to what("list")))
            return emptyList()
        }
        val at = wayTo(path, place.scope)
        val things = found.take(limits.drawn) // More are never shown
        val ids = ownIds(things) ?: numbered("$name/${place.ending}", things)
        return ids.flatMapIndexed { i, id -> build(raw["componentId"].asText.orEmpty(), Place(at + "$i", if (place.ending.isEmpty()) id else "${place.ending}-$id", i), depth + 1) }
    }

    // What the things of a list are known by: their own `id`, if all have one and no two the same
    private fun ownIds(things: List<JsonElement>): List<String>? {
        val ids = things.map { one -> (one as? JsonObject)?.get("id").let { id -> id.asText ?: id.asNumber?.let(::numberText) }.orEmpty() }
        return ids.takeIf { all -> all.toSet().size == all.size && all.all { it.length in 1..48 && it.all { letter -> letter < '\u0080' && letter.isLetterOrDigit() || letter == '-' || letter == '_' } } }
    }

    // As everything that data says anew: one that is the same in everything as one before is that one, wherever it is by now, and of the rest the first is the first that is left
    private fun numbered(list: String, things: List<JsonElement>): List<String> {
        val before = surface.lists[list] ?: Numbered(emptyList(), emptyList(), surface.floor)
        val left = HashMap<JsonElement, ArrayDeque<Int>>()
        before.things.forEachIndexed { i, one -> left.getOrPut(one, ::ArrayDeque) += before.numbers[i] }
        val same = things.map { left[it]?.removeFirstOrNull() }
        val others = ArrayDeque(before.numbers - same.filterNotNull().toSet())
        var last = before.last
        val now = same.map { it ?: others.removeFirstOrNull() ?: ++last }
        lists[list] = Numbered(things, now, last)
        return now.map(Int::toString)
    }

    // --- The kit's own components -----------------------------------------------------------------------------------------

    private fun arxenal(shape: Shape, one: Shown, depth: Int): List<Entry> = hushing { put(shape, one, depth) }

    private fun put(shape: Shape, one: Shown, depth: Int): List<Entry> {
        val from = told.size
        val raw = one.said.raw
        val id = one.said.id
        val own = surface.own[one.key].orEmpty()
        val options = LinkedHashMap<String, JsonElement>()
        val calls = LinkedHashMap<String, Call>()
        if (shape.hasId) options["id"] = words(idOf(one))
        called(one)?.let { options["called"] = it }
        val secret = Tables.secret[shape.name]
        fun give(option: String, property: Property, action: JsonElement?) {
            options[option] = Entry.YES
            calls[option] = hands.callback(one, surface, option, property.args, action)
        }
        for (property in shape.properties) {
            val option = property.option ?: continue // What is in it, and checks: below
            val given = raw[property.key]
            if (property.type == Type.Action) {
                if (given != null && option !in Tables.nobodyDid[shape.name].orEmpty()) give(option, property, given)
                continue
            }
            if (option == secret) bindSecret(given, one)
            val by = Trace()
            val said = own[option]?.let { Made(it) } ?: value(given, property, "$id.${property.key}", option, one, by = by, sees = if (option == secret) Sees.All else Sees.Nothing)
            val made = if (property.type == Type.Records && option !in own) withOwn(said, option, own) else said
            // That it is there would say what was typed
            if (property.required && by.touched && !isHushed) hush(from)
            when {
                made != null -> {
                    options[option] = made.value
                    made.calls.forEach { (at, call) -> calls["$option/$at"] = call }
                }
                property.required -> return emptyList() // It comes once what it is bound to is there
                property.nullable && given != null -> options[option] = JsonNull // Nobody knows it, which isn't the same as not having said it
            }
        }
        // What a person changes is told in any case, as somebody has to keep it
        for (write in Tables.writes[shape.name].orEmpty()) {
            val property = shape.of(write.on) ?: continue
            if (write.on !in options && (!write.onlyIfSaid || write.options.any { camel(it) in raw })) give(write.on, property, null)
        }
        Tables.closes[shape.name]?.let { option -> if (option !in options) shape.of(option)?.let { give(option, it, null) } }
        val children = shape.properties.find { it.type == Type.Children }?.let { inside(raw[it.key], one, depth, "$id.${it.key}") }
        val pages = shape.properties.find { it.key == "pages" }?.let {
            raw["pages"].all.map { page -> page as JsonObject }.mapIndexed { i, page ->
                Page(text(page["label"], "$id.pages.$i.label", one).orEmpty(), inside(page["children"], one, depth, "$id.pages.$i.children"))
            }
        }
        val entry = { validate: ((String) -> Verdict)? -> Entry(one.key, shape.name, options, calls, validate, children, pages) }
        return if (shape.isOver || "@checks" !in raw) listOf(entry(null)) else withChecks(one, shape.name, entry)
    }

    /** Whoever is bound there from now on, nobody reads what is there. */
    fun bindSecret(raw: JsonElement?, one: Shown) {
        val path = (raw as? JsonObject)?.get("@path").asText ?: return
        try {
            surface.secrets += wayTo(path, one.scope)
        } catch (_: Wrong) {
            return // No place, so nothing will ever be there. The agent hears of that when it is read
        }
    }

    /** What an agent calls it for who doesn't see it. */
    fun called(one: Shown): JsonElement? =
        (one.said.raw["@accessibility"] as? JsonObject)?.let { text(it["label"], "${one.said.id}.@accessibility.label", one) }?.takeIf(String::isNotEmpty)?.let(::words)

    /** Says what the checks find: where the component takes `validate` by that, and else in words below it. */
    fun withChecks(one: Shown, component: String, entry: (((String) -> Verdict)?) -> Entry): List<Entry> {
        val found = check(one) // Of any of them, as the agent is told by this what can't be worked out
        if (component !in JUDGED) return listOfNotNull(entry(null), below(one, found))
        val path = (one.said.raw["value"] as? JsonObject)?.get("@path").asText
        val way = try {
            path?.let { wayTo(it, one.scope) }
        } catch (_: Wrong) {
            null
        }
        return listOf(entry { text -> check(one, way?.let { it to words(text) }, asked = true) })
    }

    fun below(one: Shown, found: Verdict): Entry? =
        if (found.valid) null else Entry("${one.key}/check", "text", mapOf("text" to words(found.why), "muted" to Entry.YES))

    /** The first check that fails, or that all is well. With [instead], as it were with another text. When a field has [asked] nobody is told, and it has as much for patterns each time. */
    fun check(one: Shown, instead: Pair<Way, JsonElement>? = null, asked: Boolean = false): Verdict {
        val work = if (!asked) null else Work(says.limits.patternsWork) // Asked while somebody types, which is no message and nothing that they did yet
        for (each in one.said.raw["@checks"].all) {
            val (condition, own) = (each as JsonObject).let { it["condition"] to it["message"].asText.orEmpty() }
            val sight = working.sight(one, Sees.All).copy(instead = instead, work = work)
            try {
                val found = working.find(condition, sight)
                if (sight.trace.touched) byTyped += "${one.said.id}.@checks"
                if (isYes(found)) continue
                val theirs = (found as? JsonObject)?.get("message").asText.orEmpty()
                val message = if (isPath(condition)) theirs.ifEmpty { own } else own.ifEmpty { theirs }
                return Verdict(false, message.ifEmpty { says.words.getValue("check") })
            } catch (wrong: Wrong) {
                val why = says.error(wrong)
                if (!asked) tell(sight.trace, EXPRESSION_ERROR, "bound", mapOf("name" to "${one.said.id}.@checks", "why" to why))
                return Verdict(false, own.ifEmpty { why })
            }
        }
        return Verdict()
    }

    // --- Values -----------------------------------------------------------------------------------------------------------

    fun text(raw: JsonElement?, name: String, one: Shown): String? = value(raw, TEXT, name, "", one)?.value.asText

    /**
     * An option as the component takes it, or null where nobody said it.
     *
     * @param name what the agent is told that it is.
     * @param by says after that whether it goes by what a person typed.
     * @param plain where it comes out of the data, in which nothing is a path or a call: whether that was typed.
     */
    fun value(raw: JsonElement?, property: Property, name: String, option: String, one: Shown, plain: Trace? = null, by: Trace = Trace(), sees: Sees = Sees.Nothing): Made? {
        if (raw == null) return null
        when (property.type) {
            Type.Options -> return (raw as? JsonObject)?.let { nested(it, property, name, option, one) }
            // One that comes out of the data was never looked at
            Type.Action -> return if (raw is JsonObject && Checker(surface.catalogId).also { it.check(raw, property, "") }.problems.isEmpty()) {
                Made(Entry.YES, mapOf("" to hands.callback(one, surface, option, property.args, raw)))
            } else {
                null
            }
            else -> Unit
        }
        val sight = working.sight(one, sees, plain ?: by)
        val trace = sight.trace
        val bound = plain != null || isPath(raw) || isCall(raw)
        val found = (if (plain != null) raw else attempt(trace, name) { working.find(raw, sight) }).also { if (trace.touched) byTyped += name }.takeUnless { it.isNothing } ?: return null
        fun bad(id: String, values: Map<String, String> = emptyMap()): Made? {
            tell(trace, EXPRESSION_ERROR, "bound_wrong", mapOf("name" to name, "what" to what(id, values)))
            return null
        }
        fun wordsOf(value: JsonElement): JsonElement {
            val text = textOf(value)
            if (text.length <= limits.text || lettersIn(text) <= limits.text) return words(text)
            tell(trace, LIMIT_EXCEEDED, "too_long", mapOf("n" to "${limits.text}", "name" to name))
            return words(text.substring(0, text.offsetByCodePoints(0, limits.text)) + "\u2026")
        }
        // So many of them, and the agent hears that there were more
        fun some(all: List<JsonElement>): List<JsonElement> {
            if (all.size > limits.items) tell(trace, LIMIT_EXCEEDED, "too_many_items", mapOf("n" to "${limits.items}", "name" to name))
            return all.take(limits.items)
        }
        fun oneOf() = bad("one_of", mapOf("all" to property.values.joinToString()))
        if (property.canBeNone && found.asText == "") return Made(found) // There is none
        return when (property.type) {
            Type.Text -> Made(wordsOf(found))
            Type.Color -> if (isColor(found)) Made(found) else bad("color")
            Type.Picture -> {
                val address = textOf(found)
                if (Tables.isPicture(address) || says.allowsPicture(address)) return Made(words(address))
                tell(trace, "NOT_ALLOWED", "picture", mapOf("name" to name))
                null
            }
            Type.Number -> numberOf(found)?.let { Made(number(it)) } ?: bad("number")
            Type.Whole -> numberOf(found)?.let { Made(number(floor(it + 0.5))) } ?: bad("number")
            Type.YesNo -> Made(JsonPrimitive(isYes(found)))
            Type.Texts -> if (found is JsonArray) Made(JsonArray(some(found).map(::wordsOf))) else bad("strings")
            Type.Numbers, Type.Wholes -> if (found is JsonArray && found.all { it.asNumber != null || it === JsonNull && property.holes }) Made(found) else bad("list")
            Type.Rows -> if (found is JsonArray && found.all { it is JsonArray }) Made(JsonArray(some(found).map { row -> JsonArray(some(row.all).map(::wordsOf)) })) else bad("list")
            Type.Records -> if (found is JsonArray) records(some(found), property, name, option, one, trace.takeIf { bound }) else bad("list")
            Type.One -> if (!bound || found.asText in property.values) Made(found) else oneOf()
            Type.Several -> if (!bound || found is JsonArray && found.all { it.asText in property.values }) Made(found) else oneOf()
            Type.Icon -> if (isIcon(found)) Made(found) else bad("icon")
            Type.Scale -> if (isScale(found)) Made(found) else bad("scale")
            else -> Made(found) // A width and the id of another one: looked at when it came
        }
    }

    // One without something that it needs is left out, and what is none as well
    private fun records(all: List<JsonElement>, property: Property, name: String, option: String, one: Shown, plain: Trace?): Made {
        val values = mutableListOf<JsonElement>()
        val calls = LinkedHashMap<String, Call>()
        val at = mutableListOf<Int>()
        all.forEachIndexed { i, each ->
            if (each !is JsonObject) {
                tell(plain ?: Trace(), EXPRESSION_ERROR, "bound_wrong", mapOf("name" to "$name.$i", "what" to what("object")))
                return@forEachIndexed
            }
            val made = record(each, property.fields, "$name.$i", "$option/$i", one, plain)
            if (property.fields.any { it.required && it.option !in made.value as JsonObject }) return@forEachIndexed
            made.calls.forEach { (field, call) -> calls["${values.size}/$field"] = call }
            values += made.value
            at += i
        }
        return Made(JsonArray(values), calls, at)
    }

    private fun record(raw: JsonObject, fields: List<Property>, name: String, option: String, one: Shown, plain: Trace?): Made {
        val values = LinkedHashMap<String, JsonElement>()
        val calls = LinkedHashMap<String, Call>()
        for (field in fields) {
            val own = field.option ?: continue
            val given = raw[field.key]
            val made = value(given, field, "$name.${field.key}", "$option/$own", one, plain)
            if (made != null) {
                values[own] = made.value
                made.calls.forEach { (at, call) -> calls[if (at.isEmpty()) own else "$own/$at"] = call }
            } else if (field.nullable && given != null) {
                values[own] = JsonNull
            }
        }
        return Made(JsonObject(values), calls)
    }

    // The options of a component that is a part of another one, such as the buttons of what is playing. What a person changes there is kept as well
    private fun nested(raw: JsonObject, property: Property, name: String, option: String, one: Shown): Made {
        val shape = Tables.components.getValue(property.of)
        val made = record(raw, shape.properties, name, option, one, null)
        val values = LinkedHashMap(made.value as JsonObject)
        val calls = LinkedHashMap(made.calls)
        surface.own[one.key].orEmpty().forEach { (key, value) -> if (key.startsWith("$option/")) values[key.substring(option.length + 1)] = value }
        for (write in Tables.writes[property.of].orEmpty()) {
            val callback = shape.of(write.on) ?: continue
            if (write.on in values || write.options.none { camel(it) in raw }) continue
            values[write.on] = Entry.YES
            calls[write.on] = hands.callback(one, surface, "$option/${write.on}", callback.args, null)
        }
        return Made(JsonObject(values), calls)
    }

    // A list with what a person changed in it. `own` has option/2/field for one record, by its place in what the agent wrote and not in what is shown: one before it that was left out can still come. And option/+ for
    // those that are more, which have none of these places
    private fun withOwn(made: Made?, option: String, own: Map<String, JsonElement>): Made? {
        val mine = own.filterKeys { it.startsWith("$option/") }
        if (mine.isEmpty()) return made
        val all = (made?.value.all + mine["$option/+"].all).map { LinkedHashMap(it as JsonObject) }
        for ((key, value) in mine) {
            val (_, at, field) = "$key/".split('/')
            if (at != "+") made?.at?.indexOf(at.toInt())?.let { if (it >= 0) all[it][field] = value }
        }
        return Made(JsonArray(all.map(::JsonObject)), made?.calls.orEmpty(), made?.at.orEmpty())
    }

    /** What a list of a component is now, as it is shown. */
    fun now(one: Shown, option: String): Made {
        val own = surface.own[one.key].orEmpty()
        own[option]?.let { return Made(it) }
        val property = one.said.properties.find { it.option == option } ?: return NONE
        return withOwn(value(one.said.raw[property.key], property, "", option, one), option, own)?.takeIf { it.value is JsonArray } ?: NONE
    }

    // --- After all of it ---------------------------------------------------------------------------------------------------

    // Those that name another component get what that one is called here: the one in the same thing of a list if there is one. Null: one that has to have it waits for it
    private fun pointed(entry: Entry): Entry? {
        var options = entry.options
        val points = LinkedHashMap<String, String>()
        for (property in Tables.components[entry.component]?.properties.orEmpty()) {
            val option = property.option?.takeIf { property.type == Type.Component && it in options } ?: continue
            val id = options[option].asText.orEmpty()
            val ending = shown[entry.key]?.ending.orEmpty()
            val to = listOf(if (ending.isEmpty()) id else "$id/$ending", id).firstOrNull { it in shown && it !in surface.closed }
            options = options - option
            if (to != null) {
                options = options + (option to words(idOf(shown.getValue(to))))
                points[option] = to
            } else if (property.required) {
                return null
            }
        }
        val round = surface.rounds[entry.key] ?: 0
        val children = entry.children?.mapNotNull(::pointed)
        val pages = entry.pages?.map { Page(it.label, it.children.mapNotNull(::pointed)) }
        return entry.copy(options = options, children = children, pages = pages, points = points, round = round)
    }

    private companion object {
        val TEXT = Property("", Type.Text)

        /** Those that ask with each letter whether a text will do. */
        val JUDGED = setOf("text_field", "secret_field", "unseen_field")
        val NONE = Made(JsonArray(emptyList()))
    }
}

/** The id that something has on the screen. */
internal fun idOf(one: Shown): String = if (one.ending.isEmpty()) one.said.id else "${one.said.id}-${one.ending}"

/** The ids that things in a list have for others: their own, or from their words, or by their place, and no two the same. */
internal fun idsOf(all: List<JsonElement>, what: String = "item"): List<String> {
    val taken = HashSet<String>()
    return all.mapIndexed { i, one ->
        val base = (one as? JsonObject)?.let { it["id"].asText.orEmpty().ifEmpty { idOf(it["label"].asText.orEmpty()) } }.orEmpty().ifEmpty { "$what-${i + 1}" }
        generateSequence(1) { it + 1 }.map { if (it == 1) base else "$base-$it" }.first(taken::add)
    }
}
