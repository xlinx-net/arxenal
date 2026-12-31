package net.arxenal.a2ui

import kotlin.math.min
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive

// What stands for a component of A2UI's basic catalog: a2ui/basic.json in the catalogue, and README.md there, "The basic catalog"

internal fun Making.basic(one: Shown, depth: Int): List<Entry> = BasicOne(this, one, depth).make()

private class BasicOne(private val making: Making, private val one: Shown, private val depth: Int) {
    private val surface = making.surface
    private val hands = making.hands
    private val raw = one.said.raw
    private val id = one.said.id
    private val own = surface.own[one.key].orEmpty()
    private val variant = raw["variant"].asText

    private fun has(key: String) = raw[key].asYesNo == true

    private fun text(key: String): String? = making.text(raw[key], "$id.$key", one)

    // What a person made of it, or what the agent said
    private fun value(key: String, type: Type, sees: Sees = Sees.Nothing): JsonElement? =
        own[key] ?: making.value(raw[key], Property(key, type), "$id.$key", key, one, sees = sees)?.value

    // For a person who does something with it
    private fun then(does: (List<JsonElement>) -> Unit): Call = { given -> hands.person(one, surface) { does(given) } }

    private fun keeps(key: String): Call = then { put(key, it.firstOrNull() ?: JsonNull) }

    private fun put(key: String, value: JsonElement) = hands.keep(one, surface, key, raw[key], value)

    private fun make(
        component: String,
        options: Map<String, JsonElement?> = emptyMap(),
        part: String = "",
        call: Pair<String, Call>? = null,
        children: List<Entry>? = null,
        validate: ((String) -> net.arxenal.Verdict)? = null,
        isCalled: Boolean = false,
    ): Entry {
        val all = LinkedHashMap<String, JsonElement>()
        if (Tables.components[component]?.hasId == true) all["id"] = words(idOf(one) + if (part.isEmpty()) "" else "-$part")
        options.forEach { (name, value) -> if (value != null) all[name] = value }
        if (call != null) all[call.first] = Entry.YES
        if (isCalled) making.called(one)?.let { all["called"] = it }
        return Entry(if (part.isEmpty()) one.key else "${one.key}/$part", component, all, listOfNotNull(call).toMap(), validate, children)
    }

    private fun muted(text: String, part: String = "") = make("text", mapOf("text" to words(text), "muted" to Entry.YES), part)

    private fun child(key: String, from: JsonObject = raw) = making.build(from[key].asText.orEmpty(), one, depth + 1)

    private fun inside() = making.inside(raw["children"], one, depth, "$id.children")

    private fun checked(entries: List<Entry>): List<Entry> = entries + listOfNotNull(making.below(one, making.check(one)))

    fun make(): List<Entry> = when (one.said.name) {
        "Text" -> {
            val (words, isTitle) = withoutMarks(text("text").orEmpty())
            listOf(make("text", mapOf("text" to words(words), "muted" to Entry.YES.takeIf { variant == "caption" }, "title" to Entry.YES.takeIf { isTitle && variant != "caption" })))
        }
        "Icon" -> {
            val (icon, words) = icon()
            if (words.isEmpty()) emptyList() else listOf(make("avatar", mapOf("name" to words(words), "icon" to icon?.let(::words)), isCalled = true))
        }
        "Image" -> {
            val large = words("large").takeUnless { variant == "icon" || variant == "avatar" }
            listOf(make("avatar", mapOf("name" to words(text("description").orEmpty()), "picture" to value("url", Type.Picture), "size" to large), isCalled = true))
        }
        "Video" -> listOf(muted(making.says.words.getValue("no_video")))
        "AudioPlayer" -> listOfNotNull(text("description")?.takeIf(String::isNotEmpty)?.let { make("text", mapOf("text" to words(it)), "label") }, muted(making.says.words.getValue("no_sound")))
        "Divider" -> if (raw["axis"].asText == "vertical") emptyList() else listOf(make("divider"))
        "Row" -> listOf(make(Entry.ROW, children = inside()))
        "Column", "List" -> {
            val beside = raw["direction"].asText == "horizontal"
            listOf(make(if (beside) Entry.ROW else if (id == "root") "page" else Entry.COLUMN, children = inside()))
        }
        "Card" -> listOf(make("card", children = child("child")))
        "Tabs" -> tabs()
        "Modal" -> modal()
        "Button" -> listOf(button())
        "TextField" -> field()
        "CheckBox" -> checked(listOf(make("checkbox", mapOf("label" to text("label")?.let(::words), "on" to (value("value", Type.YesNo) ?: JsonPrimitive(false))), call = "on_change" to keeps("value"), isCalled = true)))
        "ChoicePicker" -> checked(picker())
        "Slider" -> {
            val least = raw["min"].asNumber ?: 0.0
            val most = raw["max"].asNumber ?: 100.0
            val step = raw["steps"].asNumber?.let { (most - least) / it } ?: 1.0
            val options = mapOf("label" to text("label")?.let(::words), "min" to number(least), "max" to number(most), "step" to number(step), "value" to (value("value", Type.Number) ?: JsonNull))
            checked(listOf(make("slider", options, call = "on_change" to keeps("value"), isCalled = true)))
        }
        "DateTimeInput" -> checked(moment())
        else -> emptyList()
    }

    private fun tabs(): List<Entry> {
        val all = raw["tabs"].all.map { it as JsonObject }
        val at = min(own["chosen"].asNumber?.toInt() ?: 0, all.lastIndex).coerceAtLeast(0)
        val choices = all.mapIndexed { i, tab -> JsonObject(mapOf("label" to words(making.text(tab["title"], "$id.tabs.$i.title", one).orEmpty()))) }
        val bar = make("tabs", mapOf("choices" to JsonArray(choices), "chosen" to number(at.toDouble())), "tabs", "on_change" to keeps("chosen"))
        return listOf(make(Entry.COLUMN, children = listOf(bar) + child("child", all[at])))
    }

    private fun modal(): List<Entry> {
        val opens = then { hands.keep(one, surface, OPEN, null, JsonPrimitive(true)) }
        val closes = then {
            hands.keep(one, surface, OPEN, null, JsonPrimitive(false))
            surface.close("${one.key}/sheet")
        }
        val trigger = child("trigger")
        val first = trigger.firstOrNull()?.let { opener(it, opens) }
        val sheet = if (own[OPEN].asYesNo == true) make("sheet", part = "sheet", call = "on_closed" to closes, children = child("content")) else null
        return listOfNotNull(first) + trigger.drop(1) + listOfNotNull(sheet)
    }

    // A button opens it after what else it does, and in place of anything else there is a button with its words
    private fun opener(first: Entry, opens: Call): Entry {
        if (first.component != "button" && first.component != "icon_button") {
            val inside = wordsIn(first)
            return make("button", mapOf("label" to words(inside.words), "icon" to inside.icon?.let(::words)) + PLAIN, "open", "on_press" to opens)
        }
        val pressed = first.calls["on_press"]
        return first.copy(calls = first.calls + ("on_press" to { given ->
            pressed?.invoke(given)
            opens(given) // If what the event led to left it there
        }))
    }

    private fun button(): Entry {
        val content = child("child").firstOrNull()
        val inside = wordsIn(content)
        val found = making.check(one)
        val look = when (variant) {
            "primary" -> mapOf("variant" to words("solid"), "primary" to Entry.YES)
            "borderless" -> PLAIN + ("variant" to words("ghost"))
            else -> PLAIN
        }
        val off = if (found.valid) emptyMap() else mapOf("disabled" to Entry.YES, "why_disabled" to words(found.why))
        val press = "on_press" to then { hands.act(one, surface, raw.getValue("action")) }
        val label = mapOf("label" to words(inside.words), "icon" to inside.icon?.let(::words))
        val isIcon = inside.icon != null && content?.component == "avatar"
        return make(if (isIcon) "icon_button" else "button", label + (if (isIcon) look - "primary" - "tone" else look) + off, call = press, isCalled = true)
    }

    private fun field(): List<Entry> {
        val isSecret = variant == "obscured"
        if (isSecret) making.bindSecret(raw["value"], one)
        val now = value("value", Type.Text, if (isSecret) Sees.All else Sees.Nothing) ?: words("")
        val name = if (isSecret) "secret_field" else "text_field"
        val options = mapOf("label" to text("label")?.let(::words), "value" to now, "placeholder" to text("placeholder")?.let(::words), "kind" to words("number").takeIf { variant == "number" })
        val entry = { validate: ((String) -> net.arxenal.Verdict)? -> make(name, options, call = "on_change" to keeps("value"), validate = validate, isCalled = true) }
        return if ("@checks" in raw) making.withChecks(one, name, entry) else listOf(entry(null))
    }

    private fun icon(): Pair<String?, String> {
        val said = raw["name"]
        val sight = making.working.sight(one)
        val name = if (said is JsonObject && "svgPath" in said) "" else textOf(making.attempt(sight.trace, "$id.name") { making.working.find(said, sight) })
        val words = name.replace(CAPITAL) { "${it.groupValues[1]} ${it.groupValues[2]}" }.lowercase()
        return Tables.basicIcons[name] to words.replaceFirstChar(Char::uppercaseChar)
    }

    private fun picker(): List<Entry> {
        val label = text("label")
        val chosen = value("value", Type.Texts).all.mapNotNull { it.asText }
        val all = raw["options"].all.mapIndexed { i, option -> (option as JsonObject)["value"].asText.orEmpty() to making.text(option["label"], "$id.options.$i.label", one).orEmpty() }
        val chips = raw["displayStyle"].asText == "chips"
        if (variant == "multipleSelection") {
            val each = all.mapIndexed { i, (value, name) ->
                val change = then { given ->
                    val on = given.firstOrNull().asYesNo == true
                    put("value", JsonArray(all.map { it.first }.filter { if (it == value) on else it in chosen }.map(::words)))
                }
                make(if (chips) "chip" else "checkbox", mapOf("label" to words(name), "on" to JsonPrimitive(value in chosen)), "${i + 1}", "on_change" to change)
            }
            return listOfNotNull(label?.takeIf(String::isNotEmpty)?.let { muted(it, "label") }) + if (chips) listOf(make(Entry.ROW, part = "row", children = each)) else each
        }
        val kind = when {
            has("filterable") -> "combo_box"
            chips || all.size <= 3 && all.all { lettersIn(it.second) <= 12 } -> "segmented"
            all.size <= 6 -> "radio"
            else -> "select"
        }
        val choices = all.map { (value, name) -> JsonObject(mapOf("id" to words(value), "label" to words(name))) }
        val change = then { given -> put("value", JsonArray(listOfNotNull(given.firstOrNull().asNumber?.toInt()?.let(all::getOrNull)?.first?.let(::words)))) }
        val options = mapOf("label" to label?.let(::words), "choices" to JsonArray(choices), "chosen" to number(all.indexOfFirst { it.first in chosen }.toDouble()))
        return listOf(make(kind, options, call = "on_change" to change, isCalled = true))
    }

    private fun moment(): List<Entry> {
        val time = has("enableTime")
        val date = has("enableDate") || !time
        val both = date && time
        val label = text("label")?.let(::words)
        if (!date) return listOf(time(label))
        val (day, hour, minute, after) = momentIn(textOf(value("value", Type.Text)))
        // What stood after the minutes stays there, such as a zone
        fun put(newDay: String, newTime: String) =
            put("value", words(if (!both) newDay else if (newDay.isEmpty()) "" else "${newDay}T${newTime.ifEmpty { "00:00" }}$after"))
        fun dayOf(key: String) = text(key)?.let(DAY::find)?.value?.let(::words)
        fun two(value: JsonElement?) = (value.asNumber?.toInt() ?: 0).toString().padStart(2, '0')
        fun numberIn(text: String) = number(text.toDoubleOrNull() ?: 0.0)
        val field = {
            val change = then { put(it.firstOrNull().asText.orEmpty(), if (hour.isEmpty()) "" else "$hour:$minute") }
            val options = mapOf("label" to label, "value" to words(day), "first" to dayOf("min"), "last" to dayOf("max"), "allow_empty" to Entry.YES)
            make("date_field", options, if (both) "date" else "", "on_change" to change, isCalled = true)
        }
        // A day without a time is no value of both, so there is always one, and a picker does
        val clock = {
            val change = then { put(day, "${two(it.getOrNull(0))}:${two(it.getOrNull(1))}") }
            val options = mapOf("label" to label, "hour" to numberIn(hour), "minute" to numberIn(minute), "step" to number(1.0))
            make("time_picker", options, "time", "on_change" to change)
        }
        return listOfNotNull(field(), if (both) clock() else null)
    }

    private fun momentIn(text: String) = (MOMENT.matchEntire(text) ?: MOMENT.matchEntire("")!!).destructured

    // A time by itself can be none, as a day can. Its seconds are seen if it has some, and what is after these stays where it was
    private fun time(label: JsonElement?): Entry {
        fun read(text: String): Pair<String, String> {
            val (_, hour, minute, after) = momentIn(text)
            val seconds = SECONDS.find(after)?.value.orEmpty()
            return (if (hour.isEmpty()) "" else "$hour:$minute$seconds") to after.removePrefix(seconds)
        }
        val (now, after) = read(textOf(value("value", Type.Text)))
        val first = read(text("min").orEmpty()).first
        val last = read(text("max").orEmpty()).first
        val isNight = first.isNotEmpty() && last.isNotEmpty() && first > last // Nothing of one day would do between these
        fun end(time: String) = words(time).takeIf { time.isNotEmpty() && !isNight }
        val change = then { given -> put("value", words(given.firstOrNull().asText.orEmpty().let { if (it.isEmpty()) it else it + after })) }
        return make("time_field", mapOf("label" to label, "value" to words(now), "first" to end(first), "last" to end(last), "allow_empty" to Entry.YES), "", "on_change" to change, isCalled = true)
    }

    private companion object {
        const val OPEN = "open"
        val PLAIN = mapOf("variant" to words("soft"), "tone" to words("neutral"))
        val CAPITAL = Regex("([a-z0-9])([A-Z])")
        val DAY = Regex("^[0-9]{4}-[0-9]{2}-[0-9]{2}")
        val SECONDS = Regex("^:[0-9]{2}")
        val MOMENT = Regex("([0-9]{4}-[0-9]{2}-[0-9]{2})?(?:[T ]?([0-9]{2}):([0-9]{2})(.*))?")
    }
}

private class Inside(val words: String, val icon: String?)

// The words in something, for a button that has only words, and its icon
private fun wordsIn(entry: Entry?): Inside {
    val words = mutableListOf<String>()
    val icons = mutableListOf<String>()
    val names = mutableListOf<String>()
    fun look(one: Entry) {
        val isAvatar = one.component == "avatar"
        val said = (if (isAvatar) one.options["name"] else one.options["text"] ?: one.options["label"]).asText.orEmpty()
        if (said.isNotEmpty()) (if (isAvatar) names else words) += said
        one.options["icon"].asText?.let { icons += it }
        one.children?.forEach(::look)
    }
    entry?.let(::look)
    return Inside(words.joinToString(" ").ifEmpty { names.joinToString(" ") }, icons.firstOrNull())
}

private val TITLE = Regex("^#{1,6} ")
private val HEADING = Regex("^#{1,6} +")
private val BULLET = Regex("^( {0,9})[-*+] +")

/** A text without the marks of Markdown, as the kit has one look for a text. And whether all of it was a heading. */
internal fun withoutMarks(text: String): Pair<String, Boolean> {
    val lines = text.split('\n')
    return lines.joinToString("\n") { plainOf(it.replace(HEADING, "").replace(BULLET) { found -> found.groupValues[1] + "\u2022 " }, 0) } to (lines.size == 1 && TITLE.containsMatchIn(text))
}

private val MARKS = listOf("**", "__", "*", "_", "`")

// A line without marks in it. From left to right, and each mark ends at the next one like it or is no mark, so it takes no longer for a text that means to make it long
private fun plainOf(line: String, depth: Int): String = buildString {
    val none = HashSet<String>() // Marks that don't come again
    fun isInWord(at: Int) = line.getOrNull(at)?.let { it.isLetterOrDigit() || it.isSurrogate() && Character.isLetterOrDigit(line.codePointAt(if (it.isLowSurrogate() && at > 0) at - 1 else at)) } == true
    var at = 0
    while (at < line.length) {
        val link = if (line.startsWith("![", at)) 2 else if (line[at] == '[') 1 else 0
        if (link > 0 && "](" !in none) {
            val middle = line.indexOf("](", at)
            val end = if (middle < 0) -1 else line.indexOf(')', middle)
            if (end < 0) {
                none += "]("
            } else if (middle == line.indexOf(']', at)) {
                append(line, at + link, middle)
                at = end + 1
                continue
            }
        }
        val mark = MARKS.find { line.startsWith(it, at) }
        if (mark != null && mark !in none) {
            val from = at + mark.length
            val end = line.indexOf(mark, from)
            if (end < 0) {
                none += mark
            } else if (end > from && line[from] != ' ' && line[end - 1] != ' ' && !(mark[0] == '_' && (isInWord(at - 1) || isInWord(end + mark.length)))) {
                val inside = line.substring(from, end)
                append(if (mark == "`" || depth > 3) inside else plainOf(inside, depth + 1))
                at = end + mark.length
                continue
            }
        }
        val step = mark?.length ?: 1
        append(line, at, at + step)
        at += step
    }
}
